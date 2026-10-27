namespace WithAI.Api.Contracts;

public sealed record TestCaseResult(
    string Id,
    string Name,
    string Outcome,
    double? DurationMilliseconds,
    string? ErrorMessage,
    string? StackTrace,
    string? SourceFile,
    int? SourceLine);
