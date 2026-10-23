# With AI — Interview Practice

An AI-assisted coding interview practice platform under development. Candidates choose a problem and framework, work with repository files, and run tests.

## Current implementation

- React and TypeScript frontend using Fluent UI and Monaco Editor, with light, dark, and system appearance.
- Searchable practice catalog, framework selection, and workspace preparation.
- ASP.NET Core API that creates attempt workspaces, reads and saves files, and runs tests in Docker.
- File explorer, editor tabs, unsaved-change protection, and test results.

The runnable challenge is **Fix the Orders API / ASP.NET Core**. Other catalog variants are previews. AI integration and session timing are not implemented yet.

## Run locally

Prerequisites: Node.js compatible with the frontend's Vite version, .NET 10 SDK, and Docker Desktop running.

From the repository root, build the challenge image:

```sh
docker build -t with-ai-orders-aspnet challenges/orders-api/aspnet
```

Start the API:

```sh
ASPNETCORE_ENVIRONMENT=Development dotnet watch --no-hot-reload --project backend/WithAI.Api/WithAI.Api.csproj run --no-launch-profile --urls http://localhost:5080
```

In another terminal, start the frontend:

```sh
cd frontend
npm ci
npm run dev
```

Open the URL Vite prints. Development CORS allows ports 5173 and 5174. The frontend currently connects to the API at `http://localhost:5080`.

## Validation

```sh
dotnet build backend/WithAI.Api/WithAI.Api.csproj
cd frontend
npm run lint
npm run build
```

The Orders API challenge deliberately contains a bug: its starter test run is expected to report **7 passed and 1 failed**. Fixing that bug is the candidate's task.

## Project structure

- `frontend/`: candidate application.
- `backend/WithAI.Api/`: attempt and workspace API.
- `challenges/`: original challenge source and tests.
- `PROJECT_BRIEF.md`: product context and launch decisions.
- `attempts/`: generated local workspaces and test results, excluded from Git.

## Development scope

Attempt metadata and files are stored locally. Authentication, ownership checks, and production execution isolation are not implemented. The Docker runner is for local development; editable challenge tests are not a trusted grading boundary. Do not expose this development API publicly.

Practice has a recommended target of 45 minutes, with continued practice allowed afterward. Timing must start only when the workspace is ready and remain separate from environment expiration.
