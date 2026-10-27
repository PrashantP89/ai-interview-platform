namespace WithAI.Api.Contracts;

public sealed record TestRunResponse(
    Guid Id,
    Guid AttemptId,
    string Status,
    int? Passed,
    int? Failed,
    int? Total,
    string Output,
    IReadOnlyList<TestCaseResult>? Tests = null);
