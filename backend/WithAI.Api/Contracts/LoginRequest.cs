using System.ComponentModel.DataAnnotations;

namespace WithAI.Api.Contracts;

public sealed record LoginRequest(
    [ Required, EmailAddress]
    string Email,

    [ Required, StringLength(128)]
    string Password);