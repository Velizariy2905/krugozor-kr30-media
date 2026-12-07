---
name: cld-memory
description: Project knowledge management: CLAUDE.md, AGENTS.md, memory notes, decision records, known-issue registers.
---

# CLD01 · MEMORY

**Core agent:** manager (`.claude/agents/manager.md`)

## Purpose
Persist the right knowledge so future sessions start informed.

## Activation conditions
- Decision made, lesson learned, preference stated

## Required inputs
- Fact, decision or preference

## Execution workflow
1. Check existing notes for duplicates
2. Write facts to the right place: CLAUDE.md (rules), docs/adr (decisions), CLD01/KNOWN_ISSUES.md, memory tool (preferences)
3. Keep entries short and dated

## Validation procedures
- No duplicates; no secrets

## Quality standards
- Absolute dates
- Do not claim success without verification evidence

## Security restrictions
- Never store credentials in memory
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Record: owner reports in Bulgarian; technical docs in English.

## Expected output format
Updated knowledge file paths. Owner-facing summary in Bulgarian; code and technical docs in English.
