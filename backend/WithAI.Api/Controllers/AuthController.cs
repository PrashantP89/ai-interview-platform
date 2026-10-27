using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using WithAI.Api.Contracts;
using WithAI.Api.Data;

namespace WithAI.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    IAntiforgery antiforgery,
    UserManager<ApplicationUser> userManager,
    SignInManager<ApplicationUser> signInManager)
    : ControllerBase
{
    [AllowAnonymous]
    [HttpGet("csrf")]
    [ResponseCache(
        NoStore = true,
        Location = ResponseCacheLocation.None)]
    public IActionResult GetCsrfToken()
    {
        var tokens = antiforgery.GetAndStoreTokens(HttpContext);

        return Ok(new
        {
            token = tokens.RequestToken
        });
    }

    [AllowAnonymous]
    [HttpPost("register")]
    [ValidateAntiForgeryToken]
    public async Task<ActionResult<AuthUserResponse>> Register(
        RegisterRequest request)
    {
        var email = request.Email.Trim();

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            DisplayName = request.DisplayName?.Trim(),
            LockoutEnabled = true
        };

        var result = await userManager.CreateAsync(
            user,
            request.Password);

        if (!result.Succeeded)
        {
            foreach (var error in result.Errors)
            {
                ModelState.AddModelError(
                    error.Code,
                    error.Description);
            }

            return ValidationProblem(ModelState);
        }

        return StatusCode(
            StatusCodes.Status201Created,
            new AuthUserResponse(
                user.Id,
                user.Email!,
                user.DisplayName));
    }

    [AllowAnonymous]
[HttpPost("login")]
[ValidateAntiForgeryToken]
public async Task<ActionResult<AuthUserResponse>> Login(
    LoginRequest request)
{
    var user = await userManager.FindByEmailAsync(
        request.Email.Trim());

    if (user is null)
    {
        return Unauthorized(new
        {
            message = "Unable to sign in with those credentials."
        });
    }

    var result = await signInManager.PasswordSignInAsync(
        user,
        request.Password,
        isPersistent: false,
        lockoutOnFailure: true);

    if (!result.Succeeded)
    {
        return Unauthorized(new
        {
            message = "Unable to sign in with those credentials."
        });
    }

    return Ok(new AuthUserResponse(
        user.Id,
        user.Email!,
        user.DisplayName));
}

[Authorize]
[HttpGet("me")]
public async Task<ActionResult<AuthUserResponse>> Me()
{
    var user = await userManager.GetUserAsync(User);

    if (user is null)
    {
        return Unauthorized();
    }

    return Ok(new AuthUserResponse(
        user.Id,
        user.Email!,
        user.DisplayName));
}

[Authorize]
[HttpPost("logout")]
[ValidateAntiForgeryToken]
public async Task<IActionResult> Logout()
{
    await signInManager.SignOutAsync();

    return NoContent();
}
}