namespace WithAI.Api.Contracts;

public sealed record AuthUserResponse(
    string Id,
    string Email,
    string? DisplayName);