namespace WithAI.Api.Contracts;

public sealed record AssistantMessage(string Role, string Content);

public sealed record AskAssistantRequest(
    string Message,
    string? FilePath,
    List<AssistantMessage>? History = null);
