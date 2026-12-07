---
name: cld-api
description: API development: REST/GraphQL design, OpenAPI contracts, versioning, auth, rate limits, client integrations (e.g. Instagram Graph API).
---

# CLD01 · API

**Core agent:** engineer (`.claude/agents/engineer.md`)

## Purpose
Build and consume APIs correctly and safely.

## Activation conditions
- Designing endpoints
- Integrating a third-party API

## Required inputs
- Use cases
- Auth model
- Official API docs

## Execution workflow
1. Write/obtain the contract (OpenAPI)
2. Implement with validation and consistent errors
3. Mock the API in tests
4. Handle rate limits and retries idempotently

## Validation procedures
- Contract tests pass
- Errors documented

## Quality standards
- Use official APIs only; no scraping or private endpoints
- Do not claim success without verification evidence

## Security restrictions
- Tokens via proxy/env only; never in URLs or logs
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Read Instagram insights through graph.facebook.com using the proxy-injected token.

## Expected output format
Contract + implementation + tests. Owner-facing summary in Bulgarian; code and technical docs in English.
