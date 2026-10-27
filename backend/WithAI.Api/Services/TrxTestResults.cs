using System.Globalization;
using System.Text.RegularExpressions;
using System.Xml.Linq;
using WithAI.Api.Contracts;

namespace WithAI.Api.Services;

public static class TrxTestResults
{
    // Source locations are optional: TRX commonly includes them only for failures.
    public static IReadOnlyList<TestCaseResult> Read(XDocument document)
    {
        return document.Descendants().Where(element => element.Name.LocalName == "UnitTestResult")
            .Select((result, index) =>
            {
                var error = result.Descendants().FirstOrDefault(element => element.Name.LocalName == "ErrorInfo");
                var message = error?.Elements().FirstOrDefault(element => element.Name.LocalName == "Message")?.Value;
                var stack = error?.Elements().FirstOrDefault(element => element.Name.LocalName == "StackTrace")?.Value;
                double? duration = TimeSpan.TryParse((string?)result.Attribute("duration"), CultureInfo.InvariantCulture, out var time) && time >= TimeSpan.Zero
                    ? time.TotalMilliseconds : null;
                var location = Regex.Match(stack ?? "", @" in /challenge/(?<path>[^\r\n]+?):line (?<line>\d+)", RegexOptions.CultureInvariant);
                var path = location.Success ? location.Groups["path"].Value.Replace('\\', '/') : null;
                // Never expose a report-provided absolute/traversal path as a workspace location.
                if (path is not null && (path.StartsWith('/') || path.Split('/').Any(segment => segment is ".." or "."))) path = null;
                int? line = path is not null && int.TryParse(location.Groups["line"].Value, out var number) && number > 0 ? number : null;
                return new TestCaseResult(
                    (string?)result.Attribute("executionId") ?? $"test-{index}",
                    (string?)result.Attribute("testName") ?? "Unnamed test",
                    (string?)result.Attribute("outcome") ?? "Unknown",
                    duration, message, stack, path, line);
            }).ToArray();
    }
}
