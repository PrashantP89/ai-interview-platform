using System.Text;
using System.Text.Json;
using WithAI.Api.Contracts;
using WithAI.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace WithAI.Api.Services;

public sealed class AttemptService(
    IWebHostEnvironment environment,
    ApplicationDbContext db)
{
    public const int MaxFileContentBytes = 1024 * 1024;

    private static readonly HashSet<string> ExcludedDirectories = new(
        ["bin", "obj", "TestResults", ".git"],
        StringComparer.OrdinalIgnoreCase);

    // Local development layout: backend/WithAI.Api is two levels below the root.
    private readonly string projectRoot = Path.GetFullPath(
        Path.Combine(environment.ContentRootPath, "..", ".."));

    public async Task<AttemptResponse> CreateAsync(
        CreateAttemptRequest request,
        string userId,
        CancellationToken cancellationToken)
    {
        // Only this variant has a runnable starter so far.
        if (request.ProblemId != "orders-api" ||
            request.Framework != "ASP.NET Core")
        {
            throw new ArgumentException(
                "This problem/framework variant is not available yet.");
        }

        var source = Path.Combine(
            projectRoot, "challenges", "orders-api", "aspnet");

        if (!Directory.Exists(source))
        {
            throw new DirectoryNotFoundException(
                "Challenge starter repository was not found.");
        }

        var attempt = new AttemptResponse(
            Guid.NewGuid(),
            request.ProblemId,
            request.Framework,
            DateTimeOffset.UtcNow);

        var attemptRoot = Path.Combine(
            projectRoot, "attempts", attempt.Id.ToString());

        var workspace = Path.Combine(attemptRoot, "workspace");

        try
        {
            Directory.CreateDirectory(workspace);

            var enumerationOptions = new EnumerationOptions
            {
                RecurseSubdirectories = true,
                AttributesToSkip = FileAttributes.ReparsePoint,
                IgnoreInaccessible = false
            };

            foreach (var file in Directory.EnumerateFiles(
                source, "*", enumerationOptions))
            {
                cancellationToken.ThrowIfCancellationRequested();

                var relativePath = Path.GetRelativePath(source, file);
                var segments = relativePath.Split(
                    Path.DirectorySeparatorChar);

                if (segments.Any(segment =>
                    segment is "bin" or "obj" or "TestResults" or ".git"))
                {
                    continue;
                }

                var destination = Path.Combine(workspace, relativePath);

                Directory.CreateDirectory(
                    Path.GetDirectoryName(destination)!);

                File.Copy(file, destination);
            }

            var metadata = JsonSerializer.Serialize(attempt);

            await File.WriteAllTextAsync(
                Path.Combine(attemptRoot, "attempt.json"),
                metadata,
                cancellationToken);

            db.PracticeAttempts.Add(new PracticeAttempt
            {
                Id = attempt.Id,
                UserId = userId,
                ProblemId = attempt.ProblemId,
                Framework = attempt.Framework,
                CreatedAt = attempt.CreatedAt,
                UpdatedAt = attempt.CreatedAt
            });

            await db.SaveChangesAsync(cancellationToken);
            return attempt;
        }
        catch
        {
            if (Directory.Exists(attemptRoot))
            {
                Directory.Delete(attemptRoot, recursive: true);
            }

            throw;
        }
    }

    public async Task<IReadOnlyList<AttemptFileResponse>?> GetFilesAsync(
        Guid id,
        CancellationToken cancellationToken)
    {
        var attemptDirectory = new DirectoryInfo(Path.Combine(
            projectRoot, "attempts", id.ToString()));

        if (!attemptDirectory.Exists ||
            (attemptDirectory.Attributes & FileAttributes.ReparsePoint) != 0)
        {
            return null;
        }

        if (await GetAsync(id, cancellationToken) is null)
        {
            return null;
        }

        var workspace = new DirectoryInfo(Path.Combine(attemptDirectory.FullName, "workspace"));
        if (!workspace.Exists || (workspace.Attributes & FileAttributes.ReparsePoint) != 0)
        {
            throw new InvalidDataException("Attempt workspace is missing or invalid.");
        }

        var files = new List<AttemptFileResponse>();
        var pending = new Stack<DirectoryInfo>();
        pending.Push(workspace);

        while (pending.TryPop(out var directory))
        {
            cancellationToken.ThrowIfCancellationRequested();

            foreach (var entry in directory.EnumerateFileSystemInfos())
            {
                cancellationToken.ThrowIfCancellationRequested();

                if ((entry.Attributes & FileAttributes.ReparsePoint) != 0)
                {
                    continue;
                }

                if (entry is DirectoryInfo child)
                {
                    if (!ExcludedDirectories.Contains(child.Name))
                    {
                        pending.Push(child);
                    }
                }
                else if (entry is FileInfo)
                {
                    var relativePath = Path.GetRelativePath(workspace.FullName, entry.FullName)
                        .Replace(Path.DirectorySeparatorChar, '/');
                    files.Add(new AttemptFileResponse(relativePath));
                }
            }
        }

        return files.OrderBy(file => file.Path, StringComparer.Ordinal).ToArray();
    }

    public async Task<AttemptFileContentResponse?> GetFileAsync(
        Guid id,
        string path,
        CancellationToken cancellationToken)
    {
        var files = await GetFilesAsync(id, cancellationToken);

        // Only exact paths from the workspace listing are accepted.
        // Absolute paths, traversal paths, excluded folders, and symlinks won't match.
        var file = files?.FirstOrDefault(item =>
            string.Equals(item.Path, path, StringComparison.Ordinal));

        if (file is null)
        {
            return null;
        }

        var fullPath = Path.Combine(
            projectRoot, "attempts", id.ToString(), "workspace", file.Path);

        try
        {
            var content = await File.ReadAllTextAsync(fullPath, cancellationToken);
            return new AttemptFileContentResponse(file.Path, content);
        }
        catch (FileNotFoundException)
        {
            return null;
        }
        catch (DirectoryNotFoundException)
        {
            return null;
        }
    }

    public async Task<AttemptFileContentResponse?> SaveFileAsync(
        Guid id,
        SaveAttemptFileRequest request,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request.Content);
        if (Encoding.UTF8.GetByteCount(request.Content) > MaxFileContentBytes)
        {
            throw new ArgumentException("File content exceeds the 1 MiB limit.");
        }

        var files = await GetFilesAsync(id, cancellationToken);
        var file = files?.FirstOrDefault(item =>
            string.Equals(item.Path, request.Path, StringComparison.Ordinal));
        if (file is null)
        {
            return null;
        }

        var attemptRoot = Path.Combine(projectRoot, "attempts", id.ToString());
        var destination = Path.Combine(attemptRoot, "workspace", file.Path);
        // The temporary file stays outside the candidate's visible workspace.
        var temporaryPath = Path.Combine(attemptRoot, $".save-{Guid.NewGuid():N}.tmp");

        try
        {
            await File.WriteAllTextAsync(temporaryPath, request.Content, cancellationToken);
            cancellationToken.ThrowIfCancellationRequested();

            // Recheck the allowed listing before replacing the file.
            var currentFiles = await GetFilesAsync(id, cancellationToken);
            if (currentFiles?.Any(item => item.Path == file.Path) != true)
            {
                return null;
            }

            File.Move(temporaryPath, destination, overwrite: true);
            return new AttemptFileContentResponse(file.Path, request.Content);
        }
        finally
        {
            if (File.Exists(temporaryPath)) File.Delete(temporaryPath);
        }
    }

    public async Task<AttemptResponse?> GetAsync(
    Guid id,
    CancellationToken cancellationToken)
    {
        var metadataPath = Path.Combine(
            projectRoot,
            "attempts",
            id.ToString(),
            "attempt.json");

        if (!File.Exists(metadataPath))
        {
            return null;
        }

        var json = await File.ReadAllTextAsync(
            metadataPath,
            cancellationToken);

        return JsonSerializer.Deserialize<AttemptResponse>(json)
            ?? throw new InvalidDataException("Invalid attempt metadata.");
    }

    public async Task<AttemptResponse?> GetOwnedAsync(
    Guid id,
    string userId,
    CancellationToken cancellationToken)
{
    return await db.PracticeAttempts
        .AsNoTracking()
        .Where(attempt =>
            attempt.Id == id &&
            attempt.UserId == userId)
        .Select(attempt => new AttemptResponse(
            attempt.Id,
            attempt.ProblemId,
            attempt.Framework,
            attempt.CreatedAt))
        .SingleOrDefaultAsync(cancellationToken);
}

    public async Task<IReadOnlyList<AttemptResponse>> GetLatestPerProblemOwnedAsync(
        string userId,
        CancellationToken cancellationToken)
    {
        return await db.PracticeAttempts
            .AsNoTracking()
            .Where(attempt => attempt.UserId == userId)
            .GroupBy(attempt => attempt.ProblemId)
            .Select(group => group
                .OrderByDescending(attempt => attempt.CreatedAt)
                .ThenByDescending(attempt => attempt.Id)
                .Select(attempt => new AttemptResponse(
                    attempt.Id,
                    attempt.ProblemId,
                    attempt.Framework,
                    attempt.CreatedAt))
                .First())
            .ToListAsync(cancellationToken);
    }

    // Resume uses the newest created attempt, independent of its framework.
    public async Task<AttemptResponse?> GetLatestOwnedAsync(
        string problemId,
        string userId,
        CancellationToken cancellationToken)
    {
        return await db.PracticeAttempts
            .AsNoTracking()
            .Where(attempt =>
                attempt.ProblemId == problemId &&
                attempt.UserId == userId)
            .OrderByDescending(attempt => attempt.CreatedAt)
            .ThenByDescending(attempt => attempt.Id)
            .Select(attempt => new AttemptResponse(
                attempt.Id,
                attempt.ProblemId,
                attempt.Framework,
                attempt.CreatedAt))
            .FirstOrDefaultAsync(cancellationToken);
    }
}
