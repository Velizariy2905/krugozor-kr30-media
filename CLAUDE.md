# CLAUDE.md: krugozor-kr30-media (KRUGOZOR.EU)

This repository runs the **live KR30/KR32 Instagram campaign** of Krugozor. Read `HANDOFF.md` before any campaign work.

## Hard rules (production)
- Do not change `publisher/`, `publisher/manifest_*.json` or `state/` unless running an authorized campaign task (HANDOFF.md) or the owner explicitly asks.
- Publish only exact manifest items through the official API. No ads, spending, follows, likes, comments, DMs, extra posts, profile/security changes, scraping or Facebook crossposting.
- "KR30 STOP" → create `state/STOP`, commit and push, then disable the KR30 scheduled tasks.
- The Instagram token is proxy-injected for `graph.facebook.com`. Never ask for it, print it or write it.
- Ambiguous publish result, account mismatch, expired token or repeated failures: stop and report. Never retry blindly.

## Working conventions
- Owner reports in **Bulgarian**. Code, technical docs and agent instructions in **English**.
- Tests: `python3 publisher/test_publisher_mock.py <publisher_dir>` and `python3 publisher/test_kr32_mock.py <publisher_dir>`. Run them on a copy (they need the publisher dir as argv[1]). Expected results: 17/17 and 10/10.
- Media in `media/` is approved and hash-pinned. Never modify it in place.

## CLD01 environment
- Skills: `.claude/skills/cld-*` (30, on demand). Agents: `.claude/agents/` (architect, engineer, designer, auditor, manager).
- Hooks: `.claude/hooks/` give report-only quality checks after edits and block force-push, recursive deletion of campaign data, and secrets in commits.
- Package, approvals and rollback: `CLD01/` (start with `CLD01/REPORT.md`, `CLD01/APPROVALS.md`).
- Other projects (METODI IVANOV PHOTOGRAPHY, LOCAL BUSINESS BELGIUM, CHOCHI OS, HERMES AGENT, future apps) must live in their own repositories. Templates are in `CLD01/projects/`. Never mix their credentials, brands or data with this repo.
