---
name: cld-data
description: Database and data engineering: schemas, migrations, SQL, PostgreSQL/SQLite/Redis, ETL, data quality.
---

# CLD01 · DATA

**Core agent:** engineer (`.claude/agents/engineer.md`)

## Purpose
Design and evolve data safely.

## Activation conditions
- Schema design, migrations, queries, data pipelines

## Required inputs
- Data model
- Access patterns
- Environment (never production without approval)

## Execution workflow
1. Inspect current schema
2. Write reversible migration (up/down)
3. Test on local/ephemeral DB (docker)
4. Check indexes with EXPLAIN

## Validation procedures
- Migration up+down tested
- Query plans reviewed

## Quality standards
- Parameterised queries
- Backups before migrations
- Do not claim success without verification evidence

## Security restrictions
- Production DB changes require owner approval
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Add bookings table to a local Postgres container for LOCAL BUSINESS BELGIUM.

## Expected output format
Migration files + test log. Owner-facing summary in Bulgarian; code and technical docs in English.
