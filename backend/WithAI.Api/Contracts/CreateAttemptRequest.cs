namespace WithAI.Api.Contracts;

public sealed record CreateAttemptRequest(
    string ProblemId,
    string Framework
    );