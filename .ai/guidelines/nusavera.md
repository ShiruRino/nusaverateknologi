# AGENTS — Nusavera CMS (project-specific instructions)

## 1. Project context and source of truth

Nusavera is an existing company profile being migrated to a Laravel + Inertia + React modern monolith with a structured CMS. Preserve the public identity and three public pages while allowing approved improvements. Read `docs/scope.md`, `docs/architecture.md`, `docs/database.md` and `docs/checkpoint.md` before implementation. Actual source, runtime behavior and verified test results take precedence over outdated documentation. Pending design proposals are not authorization to implement them.

## 2. Git and branch safety

Authorized branch: `feat/cms-development` in `ShiruRino/nusaverateknologi`. Before editing run `git branch --show-current` and `git status --short`. Stop on a wrong branch; do not switch automatically. Preserve unrelated changes. Do not modify `main`, create branches or worktrees, commit, push, create PRs, merge, rebase, reset, cherry-pick, delete branches or force-push without explicit approval. Never overwrite the existing `.git` or discard legacy source without approval. Git branches do not isolate databases or uncommitted changes.

## 3. Engineering principles

- Use Laravel conventions and the installed React starter kit; preserve Inertia routing, session authentication and typed page props.
- Prefer the smallest maintainable solution, focused diffs, and reuse existing components. No speculative abstractions, unnecessary packages, REST layer, separate SPA router or additional apps.
- Server-backed search on admin data management pages and pickers must use **explicit submit-based search** (Search/Cari button + Enter via form submit), not debounced auto-search on keystroke: keep displayed data visible while typing, trigger loading only on submitted queries, reset pagination to page 1 on new search, and keep filters and pagination bound to the last applied search keyword.
- Keep public legacy styling isolated from admin Tailwind/shadcn styling; audit DOM-mutating jQuery plugins before migrating them. Preserve branding and responsive behavior.
- Follow version lockfiles. Do not upgrade framework/dependencies, change architecture or add features outside scope without approval.

## 4. Task execution and learning boundary

Audit-only means reading and reporting; no intentional source/config changes, package installs or database writes. For authorized implementation: inspect affected code, establish relevant baseline, implement only approved scope, run relevant checks, review diff and report. Do not automatically start another batch.

The user is learning backend database configuration, migrations, Eloquent, seeders and admin credential provisioning. During the guided-learning stage, the agent explains the purpose, commands, expected results and risks, then waits for the user to run them. Do not edit database configuration, create/alter migration or seeder files, run migrations/seeders, create admin accounts or write to the database unless separately authorized by the user. Read-only checks are allowed only within the requested task. This applies to MCP tools too. Do not mark the learning stage complete without the user's confirmation.

## 5. High-risk areas

- Authentication, CSRF, session cookies, authorization and admin routes: enforce access on Laravel, not just React. No public registration. One admin role; no complex RBAC.
- Draft and published content must remain isolated. Preview is authenticated. Publish must be atomic; media referenced by published or draft content must not be removed accidentally.
- Validate inputs and uploads; escape output and sanitize permitted rich text. Protect inquiry forms against spam/rate abuse. Never expose inquiries, secrets, password hashes or private data in public props or logs.
- Local MySQL only during development. Do not connect to central/production databases, run destructive operations (`migrate:fresh`, `db:wipe`, `DROP`, `TRUNCATE`, etc.), modify real credentials or deploy without explicit approval. Never commit `.env`, secrets or real user data.
- Laravel Boost is a dev dependency. Do not expose development MCP or dev routes in production.

## 6. Baseline and validation

See `docs/baseline.md` for observed versions and current evidence. Do not treat successful temporary starter build as proof that the integrated repository works. Run relevant targeted Pest tests, Pint check, TypeScript checks and frontend build; inspect actual `package.json`/`composer.json` scripts before running checks. Do not run database-affecting tests until the test connection is verified isolated and permission granted when needed. Report skipped checks and actual failures; no invented results.

## 7. Documentation and changelog

Keep one consolidated `docs/changelog.md` for verified changes. Update `docs/checkpoint.md` with actual status and next authorized task. Update other canonical docs only for meaningful changes. A changelog entry includes date, phase, changes, purpose, check results, remaining risks and commit reference if available. Do not invent commits, mark plans complete, or create separate handoff/report files for each batch.

Project-specific guidelines live in `.ai/guidelines/nusavera.md`; Boost may regenerate `AGENTS.md`. Do not overwrite generated framework guidance or manually edit generated skill files as the canonical source. Review generated diffs after Boost updates.

## 8. Skills, Communication & Agent Collaboration

### Communication — concise by default (Caveman principles)

- Default to **concise, answer-first responses**: give the result, blocker, or next action before optional details.
- Avoid repeated explanations, excessive status narration, filler, and verbose restatements of tool output.
- Prefer short paragraphs and compact summaries; expand when the user asks for detail or complexity requires it.
- Apply Caveman's communication principles by default; explicitly load/invoke the `caveman` skill when requested or genuinely useful. Do not repeatedly invoke skills merely to enforce brevity.
- Use Bahasa Indonesia for user-facing responses and reports.
  Keep code identifiers and technical commands unchanged.
- **Token efficiency must not reduce technical accuracy, required safety checks, test coverage, actionable errors, or the Completion Gate in Section 9.**

### Brainstorming — Grill Me on request

- Use `grill-me` / `grilling` when the user explicitly asks to brainstorm, stress-test an idea, or invokes `/grill-me`.
- Challenge assumptions constructively; focus on decisions, trade-offs, and the smallest viable approach.
- Ask **one high-impact question at a time** when input is needed; avoid long questionnaires and unnecessary back-and-forth.
- Do not modify source, execute an implementation plan, or expand scope during brainstorming without explicit authorization.
- Summarize the agreed decision briefly before switching from discussion to implementation.

### Coding, debugging & tool skills

Use the following skills and plugins when installed and verified:

- **Karpathy Guidelines:** simple, focused, verifiable code changes; avoid speculative abstractions.
- **Ponytail:** favor concise, practical solutions and minimal diffs. Never use an `ultra` mode to skip meaningful tests or error handling, especially in high-risk areas.
- **Superpowers:** selectively use systematic debugging, TDD, planning, code review, and verification when the task warrants them.
- **RTK:** use the installed terminal-output optimization hook transparently. If filtering conceals needed diagnostics, inspect the original/raw output using the supported bypass mechanism.
- **Caveman:** concise communication, as defined above.
- **Grill Me:** deliberate brainstorming, as defined above.

Use skills selectively according to the task. **Availability does not mean every skill must run on every request.**

Do not invoke unnecessary subagents, elaborate planning workflows, or generate additional documentation for straightforward changes.

No skill or plugin may override project Sections 2–5, 7, or 9. In particular, do not create Git worktrees or branches, commit, push, merge, skip high-risk verification, or shorten required completion reports without authorization.

### Collaboration model

- **Laravel Boost:** Use version-matched Laravel guidance, relevant skills and read-only MCP inspection; respect the learning and database boundaries.
- **AGY:** Primary source investigation and implementation agent; Codex may be used when the user chooses it.
- **ChatGPT:** Brainstorming, independent review, and technical decision support.
- **User:** Final authority for scope, architectural decisions, and Git operations.

Avoid multiple agents editing the same files concurrently.

## 9. Completion Gate

Before reporting an implementation batch complete: summarize actual changes and purpose; relevant baseline and final test, lint, type-check and build results; Git diff summary; untested areas, risks and manual checks; changelog entry if verified. Never claim success for unexecuted checks. Complete only authorized scope, then wait for the next instruction.
