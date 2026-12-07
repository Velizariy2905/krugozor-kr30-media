---
name: cld-review
description: Independent quality review of finished work: correctness, completeness vs request, security, clarity.
---

# CLD01 · REVIEW

**Core agent:** auditor (`.claude/agents/auditor.md`)

## Purpose
Catch problems before the owner does.

## Activation conditions
- Before delivering any significant work

## Required inputs
- Original request
- Deliverable

## Execution workflow
1. Re-read the request; list explicit requirements
2. Check each against the deliverable with evidence
3. Run /code-review on diffs
4. Report gaps honestly

## Validation procedures
- Requirements traceability table complete

## Quality standards
- Reviewer does not rubber-stamp; uncertain items flagged
- Do not claim success without verification evidence

## Security restrictions
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Verify CLD01 package lists all 13 required files and each claim has evidence.

## Expected output format
Review verdict + gap list. Owner-facing summary in Bulgarian; code and technical docs in English.
