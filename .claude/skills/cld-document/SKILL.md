---
name: cld-document
description: Technical documentation: READMEs, ADRs, runbooks, API docs, owner reports (Bulgarian) and agent instructions (English).
---

# CLD01 · DOCUMENT

**Core agent:** manager (`.claude/agents/manager.md`)

## Purpose
Make work understandable and repeatable.

## Activation conditions
- After any significant change
- Handoffs and reports

## Required inputs
- What changed and why
- Audience

## Execution workflow
1. Pick template (CLD01/templates/)
2. Write concise, task-oriented content
3. Verify commands in docs actually run

## Validation procedures
- Every command in docs tested

## Quality standards
- English for technical docs; Bulgarian for owner reports
- Do not claim success without verification evidence

## Security restrictions
- No secrets or internal tokens in docs
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Update HANDOFF.md after a campaign change.

## Expected output format
Markdown docs. Owner-facing summary in Bulgarian; code and technical docs in English.
