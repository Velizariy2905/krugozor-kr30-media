---
name: cld-back
description: Backend engineering: Python/Node services, business logic, jobs, integrations, error handling.
---

# CLD01 · BACK

**Core agent:** engineer (`.claude/agents/engineer.md`)

## Purpose
Build reliable server-side logic with clear errors and tests.

## Activation conditions
- Server code, scripts, workers, integrations
- Python or Node backend changes

## Required inputs
- Requirements and API contract
- Data model
- Runtime constraints

## Execution workflow
1. Read existing modules and tests
2. Write/extend tests first for behavior changes
3. Implement with explicit error handling and timeouts
4. Run tests, ruff/eslint, pyright/tsc
5. Document config and failure modes

## Validation procedures
- Tests pass; new behavior covered
- Lint and type checks clean on changed files

## Quality standards
- Idempotent operations and safe retries
- Structured logs without secrets
- Do not claim success without verification evidence

## Security restrictions
- Validate all input; parameterized queries only
- Least-privilege credentials
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Add a retry-with-backoff wrapper to the KR publisher's HTTP client, covered by a new mock test (owner approval required before changing production publisher).

## Expected output format
Diff + test output. Owner-facing summary in Bulgarian; code and technical docs in English.
