namespace WithAI.Api.Data;

public sealed class PracticeAttempt
{
    public Guid Id { get; set; }

    public string UserId { get; set; } = string.Empty;

    public ApplicationUser User { get; set; } = null!;

    public string ProblemId { get; set; } = string.Empty;

    public string Framework { get; set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }
}