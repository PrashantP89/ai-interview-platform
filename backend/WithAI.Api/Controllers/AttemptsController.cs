using Microsoft.AspNetCore.Mvc;
using WithAI.Api.Contracts;
using WithAI.Api.Services;

namespace WithAI.Api.Controllers;

[ApiController]
[Route("api/attempts")]
public sealed class AttemptsController(
    AttemptService attempts,
    DockerTestRunner testRunner,
    IWebHostEnvironment environment)
    : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<AttemptResponse>> Create(
        CreateAttemptRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.ProblemId) ||
            string.IsNullOrWhiteSpace(request.Framework))
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid attempt request",
                Detail = "ProblemId and Framework are required.",
                Status = StatusCodes.Status400BadRequest
            });
        }

        try
        {
            var attempt = await attempts.CreateAsync(
                request,
                cancellationToken);
          return CreatedAtAction(
                nameof(Get),
                new { id = attempt.Id },
                attempt);
        }
        catch (ArgumentException)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Unsupported challenge variant",
                Detail = "Only Orders API with ASP.NET Core is available.",
                Status = StatusCodes.Status400BadRequest
            });
        }
    }

    [HttpGet("{id:guid}/files")]
    public async Task<ActionResult<IReadOnlyList<AttemptFileResponse>>> GetFiles(
        Guid id,
        CancellationToken cancellationToken)
    {
        var files = await attempts.GetFilesAsync(id, cancellationToken);
        if (files is null)
        {
            return NotFound();
        }

        return Ok(files);
    }

    [HttpGet("{id:guid}/files/content")]
    public async Task<ActionResult<AttemptFileContentResponse>> GetFile(
        Guid id,
        [FromQuery] string path,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(path))
        {
            return BadRequest("A file path is required.");
        }

        var file = await attempts.GetFileAsync(id, path, cancellationToken);
        if (file is null)
        {
            return NotFound();
        }

        return Ok(file);
    }

    [HttpPut("{id:guid}/files/content")]
    [RequestSizeLimit(8 * 1024 * 1024)]
    public async Task<ActionResult<AttemptFileContentResponse>> SaveFile(
        Guid id,
        SaveAttemptFileRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Path) || request.Content is null)
        {
            return BadRequest("Path and Content are required. Empty file content is allowed.");
        }

        if (System.Text.Encoding.UTF8.GetByteCount(request.Content) > AttemptService.MaxFileContentBytes)
        {
            return Problem(statusCode: StatusCodes.Status413PayloadTooLarge,
                title: "File content exceeds the 1 MiB limit.");
        }

        var file = await attempts.SaveFileAsync(id, request, cancellationToken);
        if (file is null)
        {
            return NotFound();
        }

        return Ok(file);
    }

    [HttpPost("{id:guid}/test-runs")]
    public async Task<ActionResult<TestRunResponse>> RunTests(Guid id, CancellationToken cancellationToken)
    {
        // This local Docker runner is not a public multi-user execution service.
        if (!environment.IsDevelopment()) return NotFound();
        var result = await testRunner.RunAsync(id, cancellationToken);
        if (result is null) return NotFound();
        if (result.Status == "Busy") return Conflict(result);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AttemptResponse>> Get(
    Guid id,
    CancellationToken cancellationToken)
    {
        var attempt = await attempts.GetAsync(id, cancellationToken);

        if (attempt is null)
        {
            return NotFound();
        }

        return Ok(attempt);
    }
}
