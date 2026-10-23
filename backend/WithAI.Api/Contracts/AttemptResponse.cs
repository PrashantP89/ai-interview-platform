namespace WithAI.Api.Contracts;

public sealed record AttemptResponse(
    Guid Id,
    string ProblemId,
    string Framework,
    DateTimeOffset CreatedAt);