using System.Collections.Concurrent;
using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Xml;
using System.Xml.Linq;
using WithAI.Api.Contracts;

namespace WithAI.Api.Services;

// Local-development runner. Public execution needs a dedicated sandbox service.
public sealed class DockerTestRunner(
    AttemptService attempts,
    IWebHostEnvironment environment,
    ILogger<DockerTestRunner> logger)
{
    private static readonly ConcurrentDictionary<Guid, byte> ActiveAttempts = new();
    private static readonly TimeSpan RunTimeout = TimeSpan.FromSeconds(120);
    private const int MaxOutputCharacters = 64 * 1024;
    private const string TestProject = "tests/Orders.Api.Tests/Orders.Api.Tests.csproj";
    private readonly string projectRoot = Path.GetFullPath(
        Path.Combine(environment.ContentRootPath, "..", ".."));

    public async Task<TestRunResponse?> RunAsync(Guid attemptId, CancellationToken cancellationToken)
    {
        var attempt = await attempts.GetAsync(attemptId, cancellationToken);
        if (attempt is null) return null;

        var runId = Guid.NewGuid();
        if (!ActiveAttempts.TryAdd(attemptId, 0))
        {
            return new(runId, attemptId, "Busy", null, null, null,
                "A test run is already in progress for this attempt.");
        }

        var runRoot = Path.Combine(projectRoot, "attempts", attemptId.ToString(), "test-runs", runId.ToString());
        var snapshot = Path.Combine(runRoot, "workspace");
        var results = Path.Combine(runRoot, "results");
        var containerName = $"withai-tests-{runId:N}";
        var output = "";
        TestRunResponse response;
        var dockerStarted = false;
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(RunTimeout);

        try
        {
            if (attempt.ProblemId != "orders-api" || attempt.Framework != "ASP.NET Core")
                throw new InvalidOperationException("This runner supports only Orders API / ASP.NET Core.");

            // Take a fresh source-only snapshot. A run never uses stale build output or reports.
            var files = await attempts.GetFilesAsync(attemptId, timeout.Token)
                ?? throw new InvalidOperationException("Attempt was not found.");
            Directory.CreateDirectory(snapshot);
            Directory.CreateDirectory(results);
            foreach (var file in files)
            {
                timeout.Token.ThrowIfCancellationRequested();
                var source = Path.Combine(projectRoot, "attempts", attemptId.ToString(), "workspace", file.Path);
                var destination = Path.Combine(snapshot, file.Path);
                Directory.CreateDirectory(Path.GetDirectoryName(destination)!);
                File.Copy(source, destination);
            }

            var script = $"dotnet restore {TestProject} --ignore-failed-sources -p:NuGetAudit=false && " +
                $"dotnet test {TestProject} --no-restore --logger 'trx;LogFileName=results.trx' --results-directory /results";
            string[] arguments = [
                "run", "--rm", "--pull", "never", "--name", containerName,
                "--network", "none", "--cpus", "1", "--memory", "768m", "--pids-limit", "256",
                "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
                "--mount", $"type=bind,source={snapshot},target=/challenge",
                "--mount", $"type=bind,source={results},target=/results",
                "--workdir", "/challenge", "with-ai-orders-aspnet", "sh", "-c", script
            ];

            using var process = CreateDockerProcess(arguments);
            process.Start();
            dockerStarted = true;
            var stdout = ReadBoundedAsync(process.StandardOutput);
            var stderr = ReadBoundedAsync(process.StandardError);
            try
            {
                await process.WaitForExitAsync(timeout.Token);
            }
            catch (OperationCanceledException)
            {
                if (!process.HasExited) process.Kill(entireProcessTree: true);
                await process.WaitForExitAsync(CancellationToken.None);
                output = CombineOutput(await stdout, await stderr);
                throw;
            }

            output = CombineOutput(await stdout, await stderr);
            response = ReadResult(runId, attemptId, process.ExitCode, results, output);
        }
        catch (OperationCanceledException)
        {
            response = new(runId, attemptId, cancellationToken.IsCancellationRequested ? "Canceled" : "TimedOut",
                null, null, null, output + "\nRun canceled or exceeded the 120-second limit.");
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "Test run {RunId} failed for attempt {AttemptId}", runId, attemptId);
            response = new(runId, attemptId, "RunnerError", null, null, null,
                output + "\nCould not run tests. Check Docker, the local challenge image, and backend logs.");
        }
        finally
        {
            try
            {
                if (dockerStarted) await RemoveContainerAsync(containerName);
            }
            finally
            {
                ActiveAttempts.TryRemove(attemptId, out _);
            }
        }

        Directory.CreateDirectory(runRoot);
        await File.WriteAllTextAsync(Path.Combine(runRoot, "result.json"),
            JsonSerializer.Serialize(response), CancellationToken.None);
        return response;
    }

    private static TestRunResponse ReadResult(Guid runId, Guid attemptId, int exitCode, string results, string output)
    {
        var report = new FileInfo(Path.Combine(results, "results.trx"));
        if (!report.Exists)
        {
            var status = Regex.IsMatch(output, @"\berror (?:CS\d+|MSB\d+|NETSDK\d+)\b") ? "BuildFailed" : "RunnerError";
            return new(runId, attemptId, status, null, null, null, output + "\nNo test report was produced.");
        }

        if ((report.Attributes & FileAttributes.ReparsePoint) != 0 || report.Length > 2 * 1024 * 1024)
            throw new InvalidDataException("Invalid test report.");

        using var reader = XmlReader.Create(report.FullName, new XmlReaderSettings
        {
            DtdProcessing = DtdProcessing.Prohibit,
            XmlResolver = null,
            MaxCharactersInDocument = 2 * 1024 * 1024
        });
        var document = XDocument.Load(reader);
        if (document.Root?.Name.LocalName != "TestRun") throw new InvalidDataException("Invalid TRX root.");
        var counters = document.Descendants().Single(element => element.Name.LocalName == "Counters");
        int Count(string name) => int.Parse(counters.Attribute(name)?.Value
            ?? throw new InvalidDataException("Missing test counter."), CultureInfo.InvariantCulture);
        var total = Count("total");
        var passed = Count("passed");
        var failed = Count("failed");
        if (total < 0 || passed < 0 || failed < 0 || (long)passed + failed > total)
            throw new InvalidDataException("Inconsistent test counters.");

        var statusFromReport = failed > 0 ? "Failed" : exitCode != 0 ? "RunnerError" : total == 0 ? "NoTests" : "Passed";
        return new(runId, attemptId, statusFromReport, passed, failed, total, output, TrxTestResults.Read(document));
    }

    private static Process CreateDockerProcess(IEnumerable<string> arguments)
    {
        var start = new ProcessStartInfo("docker")
        {
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            CreateNoWindow = true
        };
        foreach (var argument in arguments) start.ArgumentList.Add(argument);
        return new Process { StartInfo = start };
    }

    private static async Task<string> ReadBoundedAsync(StreamReader reader)
    {
        var output = new StringBuilder();
        var buffer = new char[4096];
        var truncated = false;
        int count;
        while ((count = await reader.ReadAsync(buffer)) != 0)
        {
            var keep = Math.Min(count, MaxOutputCharacters - output.Length);
            output.Append(buffer, 0, keep);
            truncated |= keep < count;
        }
        if (truncated) output.Append("\n[Output truncated]");
        return output.ToString();
    }

    private static string CombineOutput(string stdout, string stderr) =>
        stdout + (string.IsNullOrEmpty(stderr) ? "" : "\n" + stderr);

    private async Task RemoveContainerAsync(string name)
    {
        try
        {
            using var cleanup = CreateDockerProcess(["rm", "--force", name]);
            cleanup.Start();
            var stdout = ReadBoundedAsync(cleanup.StandardOutput);
            var stderr = ReadBoundedAsync(cleanup.StandardError);
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(10));
            try { await cleanup.WaitForExitAsync(timeout.Token); }
            catch (OperationCanceledException)
            {
                if (!cleanup.HasExited) cleanup.Kill(entireProcessTree: true);
                logger.LogWarning("Container cleanup timed out for {Container}", name);
            }
            await Task.WhenAll(stdout, stderr);
        }
        catch (Exception exception)
        {
            logger.LogWarning(exception, "Could not clean up container {Container}", name);
        }
    }
}
