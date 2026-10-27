using System.ComponentModel.DataAnnotations;

namespace WithAI.Api.Contracts;

public sealed record RegisterRequest(
    [Required, EmailAddress, StringLength(254)]
    string Email,

    [Required, StringLength(128, MinimumLength = 12)]
    string Password,

    [StringLength(80)]
    string? DisplayName);