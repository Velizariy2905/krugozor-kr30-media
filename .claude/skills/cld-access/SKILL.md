---
name: cld-access
description: Accessibility compliance: WCAG 2.2 AA, semantic HTML, keyboard, screen readers, contrast, axe checks.
---

# CLD01 · ACCESS

**Core agent:** auditor (`.claude/agents/auditor.md`)

## Purpose
Make interfaces usable by everyone and compliant (EU Accessibility Act).

## Activation conditions
- Any UI work or audit

## Required inputs
- Pages or components

## Execution workflow
1. Run axe-core via Playwright (inject from npm)
2. Keyboard-only walkthrough
3. Check landmarks, labels, alt text, focus order, contrast
4. Fix and re-test

## Validation procedures
- axe: zero serious/critical
- Keyboard path complete

## Quality standards
- WCAG 2.2 AA
- Do not claim success without verification evidence

## Security restrictions
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Fix missing form labels and focus traps in a booking modal.

## Expected output format
Violation table before/after. Owner-facing summary in Bulgarian; code and technical docs in English.
