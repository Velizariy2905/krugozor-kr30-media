---
name: cld-qa
description: Quality assurance: acceptance criteria, exploratory testing, regression checklists, release readiness.
---

# CLD01 · QA

**Core agent:** auditor (`.claude/agents/auditor.md`)

## Purpose
Confirm the product does what was promised before release.

## Activation conditions
- Before any release or handoff
- Bug report verification

## Required inputs
- Acceptance criteria
- Build or URL

## Execution workflow
1. Turn criteria into a checklist
2. Exercise happy path, edge cases, error states
3. Cross-browser/device spot checks via Playwright
4. Log defects with repro steps

## Validation procedures
- Every criterion has pass/fail evidence

## Quality standards
- Reproducible defect reports
- Do not claim success without verification evidence

## Security restrictions
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
QA a contact form: validation, success, server error, spam honeypot.

## Expected output format
QA checklist with pass/fail and evidence. Owner-facing summary in Bulgarian; code and technical docs in English.
