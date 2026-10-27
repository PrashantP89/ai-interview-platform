# Authentication and cookies in With AI

A plain-language reference for learning how our React frontend and ASP.NET Core backend identify users and protect their work.

Reviewed against the project on October 26, 2026. Examples labeled **planned** explain the design; those endpoints or checks are not implemented yet.

The main idea: **the server checks a user's login once, issues a protected cookie, and validates that cookie on later requests. Permission checks still decide which attempts that user can access.**

## Contents

1. [The words we use](#1-the-words-we-use)
2. [The approach in this project](#2-the-approach-in-this-project)
3. [Registration and login are different](#3-registration-and-login-are-different)
4. [Where the cookie comes from](#4-where-the-cookie-comes-from)
5. [How the server validates the cookie](#5-how-the-server-validates-the-cookie)
6. [An example of saving code](#6-an-example-of-saving-code)
7. [The code in Program cs](#7-the-code-in-program-cs)
8. [How the browser sends cookies](#8-how-the-browser-sends-cookies)
9. [Why we also need CSRF protection](#9-why-we-also-need-csrf-protection)
10. [The database and other secrets](#10-the-database-and-other-secrets)
11. [Expiration logout and account changes](#11-expiration-logout-and-account-changes)
12. [How Google sign in would fit](#12-how-google-sign-in-would-fit)
13. [What exists and what is still planned](#13-what-exists-and-what-is-still-planned)
14. [Questions to revisit later](#14-questions-to-revisit-later)
15. [Code map and further reading](#15-code-map-and-further-reading)

## 1 The words we use

### Authentication means identifying someone

Authentication asks: **Who are you?**

Example: Prashant enters his email and password. The server checks them and identifies his account.

### Authorization means checking permission

Authorization asks: **Are you allowed to do this?**

Example: Prashant is logged in, but the attempt he wants to edit belongs to Maya. He must not be allowed to edit it.

These are two separate checks. A valid login does not grant access to every user's files.

### A cookie is a value the browser stores

A server can ask the browser to store a cookie and include it in later requests that match its rules. Not every cookie is a login cookie; websites also use cookies for preferences and other purposes.

Our login cookie is named `WithAI.Session`. Think of it as a temporary login pass. That analogy has a limit: the server must still check permission for every protected operation.

### Middleware is code that runs along the request path

Before a request reaches a controller, middleware can inspect it. Authentication middleware checks the login cookie. Authorization middleware enforces configured access rules.

### A claim is a fact about an identity

A claim might contain a user's internal ID or an assigned role. `HttpContext.User` contains the identity and claims recognized for the current request. It is not the entire database user record.

## 2 The approach in this project

| Part | Our current choice | Purpose |
|---|---|---|
| Frontend | React | Displays login screens and sends requests |
| Account system | ASP.NET Core Identity | Manages accounts, password verification, and login |
| Account storage | PostgreSQL through EF Core | Stores account records and password hashes |
| Initial login method | Email and password | Proves control of a local account |
| Login session | Protected HTTP-only cookie | Identifies the account on later requests |
| Google sign in | Discussed but not configured | A possible additional way to log in |

Identity is the account system. Email/password is a login method. A cookie is how the browser carries the resulting login session. These are related ideas, not competing alternatives.

## 3 Registration and login are different

### Registration creates an account

**Planned flow**

1. The candidate enters an email and a new password.
2. The backend checks the account rules.
3. Identity creates a salted password hash.
4. The account and hash are saved in PostgreSQL.
5. Outside Development, our current settings require email confirmation before sign in.

Registration does not have to log the candidate in. We will choose that behavior when building the endpoint and verification flow.

### Login checks an existing account

**Planned flow**

```text
Candidate enters email and password
                 |
                 v
React sends a login request to our backend
                 |
                 v
Identity finds the account in PostgreSQL
and checks the password using the stored hash
                 |
          +------+------+
          |             |
       Incorrect      Correct
          |             |
     Login fails    Check account restrictions
                        |
                   Issue login cookie
```

The server does not decrypt a stored password. Password hashing is designed to support verification without storing a recoverable password.

## 4 Where the cookie comes from

**The server creates the login cookie. The browser stores it.**

After a successful login, the server builds an authentication ticket. It contains identity information, an issue time, and an expiration time. ASP.NET Core Data Protection encrypts and protects the ticket against tampering.

The server sends the protected value using an HTTP response header. This is an illustrative production response, not a real cookie:

```http
HTTP/1.1 200 OK
Set-Cookie: WithAI.Session=<protected-value>; Path=/; HttpOnly; Secure; SameSite=Lax
```

The browser handles `Set-Cookie`. Our React code does not need to read that header or copy the cookie into local storage.

The value is not the user's password, our Claude API key, or our database password. It is also not a JWT in our current design.

### The planned login call

Inside a future login endpoint, we will use Identity rather than create a cookie manually:

```csharp
var result = await signInManager.PasswordSignInAsync(
    user,
    request.Password,
    isPersistent: false,
    lockoutOnFailure: true);
```

Here, `user` is the account the endpoint looked up. `request.Password` is the submitted password. The method checks the credentials and account restrictions, then issues the application cookie on success. The endpoint must inspect `result` and handle failure.

`isPersistent: false` requests a browser-session cookie. `lockoutOnFailure: true` enables counting failed attempts for accounts with lockout enabled.

This snippet is an explanation, not a complete login endpoint. It still needs request validation, CSRF validation, appropriate errors, and rate limiting.

## 5 How the server validates the cookie

When the candidate makes a later request, the browser includes the stored cookie:

```http
GET /api/attempts/<attempt-id> HTTP/1.1
Cookie: WithAI.Session=<protected-value>
```

ASP.NET Core's cookie authentication handler then:

1. Finds the cookie for the configured authentication scheme.
2. Uses Data Protection to verify and decrypt the protected ticket.
3. Checks the ticket's expiration.
4. Runs configured validation events, including Identity's periodic account checks when due.
5. Makes the accepted identity available through `HttpContext.User`.

If the cookie cannot be accepted, the request is treated as unauthenticated. A protected endpoint normally responds with 401. A public endpoint can still run without a logged-in user.

### What if someone changes the cookie

Changing the protected content breaks its integrity validation. The attacker cannot simply edit a user ID inside the cookie and become another user.

A **stolen, unchanged cookie** is a different problem. It may be usable until expiry or invalidation. That is why HTTPS, careful session handling, and protection against script injection still matter.

### Does PostgreSQL get queried on every request

Not necessarily for cookie authentication itself. The protected ticket carries identity information, so validating it does not require finding a matching cookie row in PostgreSQL.

Identity periodically checks the account's security stamp. Other operations, such as checking attempt ownership or loading a file record, may still query storage on that same request.

### Which secret validates the cookie

The Data Protection key ring supplies the protection keys. It is separate from all of these:

- The candidate's password.
- The PostgreSQL connection password.
- `ANTHROPIC_API_KEY`.
- A Google client secret.

In production, we must persist and protect the key ring. Multiple backend instances serving the same application need compatible cookie settings, a shared application identity for Data Protection, and access to the same appropriate key ring. Losing the keys can invalidate existing login cookies.

## 6 An example of saving code

This is the **target protected flow**, not the current protection status of every endpoint.

Prashant owns attempt A. Maya owns attempt B.

```text
Prashant clicks Save for attempt A
                 |
                 v
React sends file contents and a CSRF request token
Browser includes Prashant's login cookie
                 |
                 v
Authentication validates the cookie
                 |
                 v
Authorization requires a signed-in user
                 |
                 v
CSRF validation checks the request token and antiforgery cookie
                 |
                 v
Application checks that Prashant owns attempt A
                 |
                 v
Save the file and return success
```

The exact order of request filters depends on the endpoint implementation. All required checks must pass before the save happens.

| Situation | Intended behavior |
|---|---|
| Valid login and Prashant owns A | Allow saving A |
| Missing, invalid, or expired login on a protected endpoint | Return 401 |
| Prashant tries to open Maya's B | Deny access; often return 404 to avoid revealing it exists |
| Valid login but invalid CSRF token on a protected write | Reject the request, normally with 400 |
| Logged in but a role or policy forbids the operation | Normally return 403 |

`[Authorize]` alone only requires the configured authorization policy, usually a signed-in user. It does not automatically know which attempt belongs to that user. We must implement ownership checks too.

## 7 The code in Program cs

### Register the account system

Our code registers Identity with:

```csharp
builder.Services
    .AddIdentity<ApplicationUser, IdentityRole>(options =>
    {
        // Our account rules are configured here.
    })
    .AddEntityFrameworkStores<ApplicationDbContext>()
    .AddDefaultTokenProviders();
```

- `ApplicationUser` is our account class.
- `IdentityRole` supports roles. Registering it does not create any roles yet.
- `AddEntityFrameworkStores` connects Identity to our database context.
- `AddDefaultTokenProviders` supports operations such as password reset and email confirmation. These tokens are different from the application login cookie.

Identity also registers the cookie authentication handlers and services such as `UserManager` and `SignInManager`.

Our configured account rules require unique email addresses and at least 12 password characters. Identity's other password defaults still apply. We allow up to five counted failed login attempts before a 15-minute lockout. Lockout must be enabled for the account and failure counting enabled in the login call.

Email confirmation is currently required outside Development. Email delivery and confirmation endpoints are still unfinished, so this setting alone does not produce a complete verification feature.

### Configure the login cookie

```csharp
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "WithAI.Session";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;

    options.Cookie.SecurePolicy =
        builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;

    options.ExpireTimeSpan = TimeSpan.FromHours(8);
    options.SlidingExpiration = true;
});
```

| Setting | Simple meaning |
|---|---|
| `Name` | The browser stores this cookie under `WithAI.Session` |
| `HttpOnly` | Browser JavaScript cannot read its value through `document.cookie` |
| `SameSite=Lax` | Restricts sending the cookie in some cross-site situations |
| `SameAsRequest` in Development | Allows our current local HTTP setup |
| `Always` outside Development | Marks the cookie Secure so browsers send it over HTTPS only |
| Eight-hour lifetime | Sets the authentication ticket validity period |
| Sliding expiration | Allows eligible active sessions to receive a renewed ticket |

These options do not send a cookie by themselves. A successful sign-in operation is still needed.

Our redirect handlers also return 401 and 403 instead of sending React to a backend HTML login page.

### Activate authentication and authorization

```csharp
app.UseAuthentication();
app.UseAuthorization();
```

Authentication runs first so authorization can use the identified user. Configuring this pipeline does not protect every controller automatically. We still need `[Authorize]` or another explicit policy on protected endpoints.

### Where the actual cryptography code is

We do not write decryption or signature checks in our controllers. They are inside ASP.NET Core's cookie handler and Data Protection implementation. `UseAuthentication` causes the registered handler to participate in the request pipeline.

## 8 How the browser sends cookies

Typing, resizing a panel, and switching editor tabs happen inside React. They do not require an API request and do not trigger server-side cookie validation.

Opening an attempt, saving code, asking Claude, and running tests do call the API. Once protected, these requests need the appropriate login session and permissions.

Our development addresses have different ports:

```text
Frontend: http://localhost:5173 or http://localhost:5174
Backend:  http://localhost:5080
```

Different ports make these different **origins**, even though they are normally the same **site** for SameSite cookie rules when their schemes match. Cookies are not isolated by port.

The browser's `fetch` needs this setting for our cross-origin API calls:

```typescript
credentials: 'include'
```

Our current shared API client does **not** have that setting yet. Adding it is a planned integration step. The backend already lists the permitted development origins and enables `.AllowCredentials()` in its development CORS policy.

CORS controls which browser origins can read permitted responses and make credentialed requests. It is not proof of who the user is and does not replace ownership or CSRF checks. Cookie domain, path, SameSite, Secure, and browser privacy rules also affect whether a cookie is sent.

## 9 Why we also need CSRF protection

CSRF stands for cross-site request forgery. The basic concern is that another website may cause a user's browser to send a request to our backend while the browser still has a login cookie.

We must not assume that a cookie means the user intentionally initiated an action through our UI.

We have configured a second cookie and a request header:

```csharp
options.Cookie.Name = "WithAI.Antiforgery";
options.HeaderName = "X-CSRF-TOKEN";
```

### The two cookies have different jobs

| Item | Purpose | How it travels |
|---|---|---|
| `WithAI.Session` | Carries the login ticket | Browser sends it as a cookie |
| `WithAI.Antiforgery` | Cookie part of the antiforgery system | Browser sends it as a cookie |
| CSRF request token | Must be supplied explicitly for protected actions | React sends it in `X-CSRF-TOKEN` |

The two antiforgery parts are related, not simply identical strings that we compare manually. ASP.NET Core performs their validation and ties the request token to identity when applicable.

### Our existing token endpoint

`AuthController` currently contains:

```csharp
[AllowAnonymous]
[HttpGet("csrf")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public IActionResult GetCsrfToken()
{
    var tokens = antiforgery.GetAndStoreTokens(HttpContext);
    return Ok(new { token = tokens.RequestToken });
}
```

The full route is `GET /api/auth/csrf`. The server creates the tokens. It stores the cookie part through the response and returns the request token in JSON.

React can keep the returned request token in memory. It does not need to read the HTTP-only antiforgery cookie. Obtain a fresh request token after login or logout because the identity has changed.

### Planned frontend request example

```typescript
const tokenResponse = await fetch(
  'http://localhost:5080/api/auth/csrf',
  { credentials: 'include' },
)

if (!tokenResponse.ok) throw new Error('Could not obtain CSRF token')
const { token } = await tokenResponse.json()

const saveResponse = await fetch(
  `http://localhost:5080/api/attempts/${attemptId}/files/content`,
  {
    method: 'PUT',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': token,
    },
    body: JSON.stringify({ path: filePath, content: editedCode }),
  },
)

if (!saveResponse.ok) throw new Error('Saving failed')
```

Here, `attemptId`, `filePath`, and `editedCode` represent values held by the workspace. This simplified example shows the request shape, not a replacement for our API client.

**Issuing tokens does not enforce them.** We still need explicit validation, for example `[ValidateAntiForgeryToken]` on the relevant controller actions or a suitable global MVC filter. We will connect frontend headers and backend validation together.

## 10 The database and other secrets

`ApplicationUser` inherits from Identity's existing user class:

```csharp
public sealed class ApplicationUser : IdentityUser
{
    public string? DisplayName { get; set; }
}
```

It already has an internal ID, email, password hash, and other account fields. We added an optional display name.

`ApplicationDbContext` inherits from `IdentityDbContext<ApplicationUser>`. The Identity migrations create account-related tables in PostgreSQL. Creating tables does not create a user account or implement login.

Our PostgreSQL connection string is read through:

```csharp
builder.Configuration.GetConnectionString("Platform")
```

For local Development, we store that connection string with .NET user-secrets. The Docker PostgreSQL password, read from the root `.env` during initialization, must match the password used in that connection string. Avoid displaying or committing either value. Development user-secrets are local configuration storage, not an encrypted production vault.

The database password lets our backend connect to PostgreSQL. Candidate passwords identify candidate accounts. These are not the same credentials.

## 11 Expiration logout and account changes

### Expired login ticket

Once a ticket expires without renewal, it is not accepted as a valid login. A protected endpoint returns 401, and React should ask the user to log in again.

### Sliding expiration

Our setting allows active sessions to be renewed when eligible. It does not renew on every single request and does not establish a strict eight-hour maximum measured from the very first login.

### Closing the browser

Whether a cookie is persistent is chosen during sign in. Browser session-restore behavior varies, so closing a browser is not a dependable substitute for explicit logout.

### Logout

The planned logout endpoint will call `SignInManager.SignOutAsync()` and instruct the browser to remove the login cookies. It should be a CSRF-protected POST operation.

Deleting the browser's cookie does not automatically revoke every copied cookie on every device. Immediate session revocation requires an explicit design; Identity's security-stamp checks can invalidate sessions when appropriate, with their configured checking interval.

### Changed passwords or account restrictions

Some Identity account operations update the security stamp. Periodic stamp validation can then reject older sessions. Custom account disablement needs to be enforced deliberately; it is not enough to assume a new database field will automatically be checked on every request.

## 12 How Google sign in would fit

Google would provide another way to prove identity. Our backend would still create or find an internal user account and issue our application cookie.

```text
Continue with Google
        |
Google authenticates the person
        |
Backend validates the provider response
        |
Find or create the linked internal user
        |
Issue WithAI.Session
        |
Later requests follow the same cookie and permission checks
```

We do not receive the user's Google password. A Google sign-in flow does not mean our API should accept arbitrary Google tokens without validation. Linking an existing local account to Google also needs a verified, intentional account-linking flow.

## 13 What exists and what is still planned

Status as reviewed on October 26, 2026:

| Item | Status |
|---|---|
| `ApplicationUser` and Identity database context | Present |
| PostgreSQL provider and Identity EF packages | Present |
| Initial Identity migration | Created and reported applied during setup |
| Identity and application-cookie settings | Configured in `Program.cs` |
| Authentication and authorization middleware | Configured |
| Antiforgery settings and `GET /api/auth/csrf` | Present |
| Registration, login, and logout endpoints | Not implemented |
| Login/register screens and cookie-aware API client | Not implemented |
| Authentication and ownership on existing attempt endpoints | Not implemented |
| CSRF validation on existing write actions | Not implemented |
| Google sign in | Not configured |
| Verification emails and password recovery | Not implemented |
| Durable attempt and conversation records linked to users | Still planned |

Do not interpret the configured middleware as meaning the existing application is fully protected. The unfinished endpoint checks and frontend integration are part of the work ahead.

## 14 Questions to revisit later

**Does the browser create the login cookie?** No. The backend creates and protects the login ticket. The browser stores and returns the cookie.

**Does JavaScript validate it?** No. The backend is authoritative. Hiding a button in React does not protect an API endpoint.

**Is the password sent with every action?** No. After login, matching requests carry the cookie, not the password.

**Can the server trust a user ID sent in the JSON body?** Not as proof of identity. Use the authenticated user identity and verify ownership in backend storage.

**Is the cookie compared with a record in PostgreSQL?** Normally not as a matching cookie string. ASP.NET Core unprotects the ticket. Identity may separately query account state when validation is due.

**Does an invalid cookie always cause an error?** A protected endpoint requires authentication and normally returns 401. A public endpoint may proceed as an anonymous request.

**Is cookie validation performed while I type?** Not if typing only changes React state. It happens when a request with the cookie reaches the backend.

**Will a valid cookie let me access another candidate's attempt?** It must not. Ownership checks are separate and still need implementing.

**Does HttpOnly prevent every attack?** No. It blocks JavaScript from directly reading the cookie; malicious script can still perform actions in the page. We still need other protections.

**Does the antiforgery cookie replace the login cookie?** No. They serve different purposes and are validated separately.

**Will login work across production servers?** Only with compatible deployment settings and correctly managed shared protection keys. PostgreSQL alone does not solve cookie key management.

## 15 Code map and further reading

### Files in this repository

- [`backend/WithAI.Api/Program.cs`](../backend/WithAI.Api/Program.cs): service registration, database connection, cookie settings, antiforgery, CORS, and middleware order.
- [`backend/WithAI.Api/Data/ApplicationUser.cs`](../backend/WithAI.Api/Data/ApplicationUser.cs): our account type.
- [`backend/WithAI.Api/Data/ApplicationDbContext.cs`](../backend/WithAI.Api/Data/ApplicationDbContext.cs): EF Core context for Identity storage.
- [`backend/WithAI.Api/Controllers/AuthController.cs`](../backend/WithAI.Api/Controllers/AuthController.cs): the current CSRF-token endpoint.
- [`frontend/src/api/client.ts`](../frontend/src/api/client.ts): shared frontend request function; cookie and CSRF integration is still planned.

### Official documentation

These links explain the framework behavior behind the examples. The project files above are the authority for what we have actually configured.

- [ASP.NET Core Identity](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/identity?view=aspnetcore-10.0)
- [Cookie authentication and ticket validation](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/cookie?view=aspnetcore-10.0)
- [Configuring Data Protection](https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/configuration/overview?view=aspnetcore-10.0)
- [ASP.NET Core antiforgery](https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery?view=aspnetcore-10.0)
