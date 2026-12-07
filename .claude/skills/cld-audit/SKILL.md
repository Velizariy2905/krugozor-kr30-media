---
name: cld-audit
description: Comprehensive technical audit of a repo or site: code quality, security, performance, accessibility, SEO, ops.
---

# CLD01 · AUDIT

**Core agent:** auditor (`.claude/agents/auditor.md`)

## Purpose
Produce a prioritised, evidence-backed health report.

## Activation conditions
- "audit", "health check", "review the whole project"

## Required inputs
- Repo or URL
- Scope and depth

## Execution workflow
1. Inventory stack and entry points
2. Run linters, type checks, tests, detect-secrets, bandit, pip-audit/npm audit
3. Run Lighthouse/Playwright for web targets
4. Classify findings: critical/high/medium/low
5. Recommend fixes with effort estimate

## Validation procedures
- Every finding has file:line or URL and reproduction
- False positives verified and dropped

## Quality standards
- Read-only by default
- Do not claim success without verification evidence

## Security restrictions
- Never exploit findings against production
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Audit krugozor-kr30-media: tests 27/27 pass, 3 bandit HIGH reviewed, secrets none.

## Expected output format
AUDIT.md with scorecard and ranked findings. Owner-facing summary in Bulgarian; code and technical docs in English.
