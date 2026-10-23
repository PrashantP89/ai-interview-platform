# AI-Assisted Coding Practice Platform

Context handoff for Codex in VS Code. Prepared October 20, 2026.

## Product goal

Build a public web platform where software engineers practice AI-assisted coding interviews. The immediate goal is a smooth, usable product people can try, rather than an extensive question bank. This is a candidate practice product; employer assessment tooling is outside the initial scope.

## Established direction and preferences

- AI-assisted practice rounds are the primary MVP direction.
- Support realistic repository-based tasks, not only single-function algorithm questions.
- Let users select a problem and then choose a supported framework variant. Approved launch frameworks: Node.js/MERN, Django, and ASP.NET Core. These are planned, not implemented yet.
- The user prefers an elegant, calm, attractive interface with easy navigation, rather than shiny or visually busy styling.
- A user dashboard is needed in the proposed experience.
- Approved Figma design: [AI Interview Platform — MVP](https://www.figma.com/design/XA0ZAYqg3BtAsJi4VDTDFU). Designs may evolve as implementation needs emerge.
- Approved designs include System/Light/Dark appearance and independent editor theme preferences (follow appearance, light, or dark).
- Fluent UI was considered, but no final component-library decision is established here.
- Public preview was discussed for roughly 1.5–2 months from planning; there is no confirmed calendar launch date.

## Builder context

The founder is strongest in C# and has Microsoft engineering experience. They are building TypeScript/React skills and prefer not to learn Python themselves. Keep the implementation maintainable for a small team. This project is separate from ChildLens AI.

## Approved launch scope

Four repository challenges with Node.js/MERN, Django, and ASP.NET Core variants:

- Fix the Orders API.
- Duplicate payment requests.
- Improve product search.
- Fix task creation.

The approved desktop designs cover home, sign-in, dashboard, catalog, framework selection, repository workspaces, AI change review, session results, account/settings, session history, and theme variants. The framework is fixed for an attempt; another framework requires a new session. AI edits stay pending until reviewed and applied or discarded.

Design review accessed the full page layer metadata and visually inspected ten screens. Figma's Starter-plan tool limit prevented screenshot inspection of sign-in, the MERN workspace, the light workspace, and the profile menu. Do not claim those four were visually verified. No application code exists as of this context review.

One free challenge remains a proposal; pricing and allowances are not finalized. Sample usage counts in designs are illustrative.

Primary flow:

1. Landing page explains the practice format and shows a sample.
2. Problem catalog lists available challenges with skill, difficulty, duration, and framework availability.
3. Problem detail explains requirements and lets the user select an available framework.
4. Practice workspace provides requirements, repository/file navigation, editor, AI assistance, and test results.
5. Submission report explains correctness, testing, and improvement areas.
6. Dashboard shows previous attempts and lets users resume work.

These are product areas, not a fixed route count. Keep the first implementation focused on one working end-to-end journey before broadening the catalog.

## Approved session timing

- Before starting, show: “Recommended duration: 45 minutes. You can continue afterward.”
- Start the timer only when the workspace is ready.
- At 45 minutes, show a nonblocking notice: “You’ve reached the interview target. Submit now or keep practicing.”
- Continue counting elapsed time after 45 minutes. Preserve code and AI access within the usage allowance; do not automatically submit or end practice at the target.
- Results show total time and whether submission exceeded the target.
- Session timing is separate from environment expiration. Before stopping an environment for inactivity or resource limits, warn the user and save work so the attempt can be resumed.
- A hard-limit Interview Simulation mode is deferred. It must be explicitly selected and explain automatic submission before starting.

## Required launch flow coverage

- Workspace preparation: progress, startup failure, retry, and expired environments.
- Submission: confirmation, handling tests still running, and progress while results are prepared.
- AI assistance: proposals becoming outdated after manual edits, failed requests, and usage limits.
- Saving and recovery: saving failures, reconnect behavior, refresh recovery, autosave, and resumable work.
- First-time experience: an empty dashboard with a clear first challenge and a short workspace introduction.
- Timing and environment lifecycle behavior as specified above.

## Practice and feedback

Potential exercises include debugging a recommendation API, adding pagination, implementing caching, fixing a concurrency issue, or implementing rolling-window traffic analysis. These are original exercise ideas, not existing completed content.

Feedback could cover:

- Requirement understanding and functional correctness.
- Whether AI-generated changes were checked.
- Test coverage and edge-case reasoning.
- Maintainability and explanation of decisions.

Use deterministic tests for correctness. Clearly distinguish AI-generated coaching from measured results; do not fabricate interview readiness scores, hiring predictions, or successful executions.

Grade only against stated requirements. Label improvements beyond those requirements as optional. In particular, correct the sample Orders API report: idempotency is an optional improvement unless the problem explicitly requires it; do not penalize duplicate requests against the currently displayed validation/missing-product criteria.

## Technical direction — confirm against the repository

No final stack is recorded in the available conversation. TypeScript/React frontend and ASP.NET Core backend are a reasonable proposal given the founder's experience. PostgreSQL and graph databases were discussed, but no database choice was confirmed. Do not describe these proposals as prior agreements.

Inspect the existing repository before introducing a new framework or replacing working infrastructure. Separate platform services from the language/framework used by exercise repositories.

For a real public practice environment:

- Run untrusted exercise code in an isolated execution service, separate from the application server.
- Apply execution time, memory, network, and session limits; expose no application secrets to exercise environments.
- Keep AI provider credentials server-side and track usage per session.
- Persist users, framework variants, attempts, and results as needed.
- If execution or AI integrations are mocked initially, label them clearly and document what remains before public release.

Exact editor, execution provider, AI provider/model, authentication, hosting, payments, and database remain implementation decisions. Prefer a minimal solution that supports the first complete flow.

## Content sourcing

Create original problem statements, examples, starter repositories, solutions, tests, and evaluation rubrics. Familiar algorithmic concepts can inspire original exercises; do not copy or scrape LeetCode or another platform's content, or assume AI paraphrasing clears rights. Review licenses before using third-party repositories. Check applicable terms and confidentiality obligations; attribution alone is not permission. This is a sourcing policy for the project, not a legal determination about a particular exercise.

## Commercial ideas — unvalidated

$29/month and three paid months per customer were hypothetical modeling assumptions, not approved pricing or observed retention. First validate willingness to pay and the cost of AI plus code execution. A suggested early milestone is 100 paying customers; it is a goal, not a forecast.

Later expansion ideas: hard-limit Interview Simulation, additional code review exercises, guided learning, and group access for bootcamps. Full-stack task creation is already in approved launch scope.

## Instructions for the next Codex session

1. Read this brief, the repository README, and applicable AGENTS.md instructions.
2. Inspect current code and report what already exists and what is missing.
3. Preserve established repository choices unless a concrete issue warrants a change.
4. Treat confirmed preferences separately from the proposals above. Do not claim to have seen missing Figma screens or prior conversations.
5. Propose a small implementation sequence, then build the first working vertical slice within the user's requested scope.
6. Verify the primary user flow and report working behavior, validation performed, and material limitations.
7. Keep durable decisions and setup instructions in the repository so future sessions can continue reliably.

## Missing inputs to resolve when relevant

- Product name and branding.
- Final stack and component library, if already chosen elsewhere.
- Actual execution and AI integration requirements for the first release.
- Usage allowances, environment inactivity/resource limits, and precise timer behavior while an environment is suspended.

Do not block repository inspection or other independent work while gathering these inputs.
