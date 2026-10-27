using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WithAI.Api.Contracts;
using WithAI.Api.Services;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace WithAI.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/attempts/{id:guid}/assistant")]
public sealed class AssistantController(
    AttemptService attempts,
    ClaudeAssistantService assistant,
    IWebHostEnvironment environment,
    ILogger<AssistantController> logger)
    : ControllerBase
{
    [HttpPost]
    [RequestSizeLimit(262_144)]
    public async Task<ActionResult<AskAssistantResponse>> Ask(
        Guid id,
        AskAssistantRequest request,
        CancellationToken cancellationToken)
    {
        // Our API has no user authentication yet.
        if (!environment.IsDevelopment())
        {
            return NotFound();
        }

        if (string.IsNullOrWhiteSpace(request.Message) ||
            request.Message.Length > 4000)
        {
            return BadRequest(
                "Enter a question between 1 and 4,000 characters.");
        }

        var history = request.History ?? [];
        if (history.Count > 12 || history.Count % 2 != 0 ||
            history.Where((item, index) => item is null ||
                item.Role != (index % 2 == 0 ? "user" : "assistant") ||
                string.IsNullOrWhiteSpace(item.Content)).Any() ||
            history.Sum(item => (long)item.Content.Length) > 24_000)
        {
            return BadRequest("History must contain up to six complete user/assistant exchanges and at most 24,000 characters.");
        }

        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized();
        }

        var attempt = await attempts.GetOwnedAsync(
            id,
            userId,
            cancellationToken);

        if (attempt is null)
        {
            return NotFound();
        }

        if (attempt.ProblemId != "orders-api" ||
            attempt.Framework != "ASP.NET Core")
        {
            return BadRequest("This challenge is not supported yet.");
        }

        var context = """
            Challenge: Fix the Orders API using ASP.NET Core.
            Reject zero or negative quantities with HTTP 400.
            A missing product returns HTTP 404.
            Valid orders return HTTP 201 and the created order.
            Rejected requests must not create an order.
            Add regression tests and preserve successful behavior.
            Products 1 and 2 exist. Storage is in memory.
            Idempotency is optional.
            """;

        if (!string.IsNullOrWhiteSpace(request.FilePath))
        {
            var file = await attempts.GetFileAsync(
                id, request.FilePath, cancellationToken);

            if (file is null)
            {
                return NotFound("The selected file was not found.");
            }

            if (file.Content.Length > 24_000)
            {
                return BadRequest(
                    "This file is too large to share with the assistant.");
            }

            context += $"\n\nSaved file: {file.Path}\n{file.Content}";
        }

        try
        {
            var reply = await assistant.AskAsync(
                request.Message, context, history, cancellationToken);

            return Ok(new AskAssistantResponse(reply));
        }
        catch (HttpRequestException ex)
        {
            logger.LogError(ex, "Claude request failed");
            return Problem(
                title: "Claude request failed",
                detail: "Check API billing, model access, and key configuration.",
                statusCode: 502);
        }
        catch (OperationCanceledException)
            when (!cancellationToken.IsCancellationRequested)
        {
            return Problem(
                title: "Claude took too long to respond",
                statusCode: 504);
        }
        catch (InvalidOperationException)
        {
            return Problem(
                title: "Assistant unavailable",
                detail: "Check the backend API key configuration.",
                statusCode: 503);
        }
    }
}