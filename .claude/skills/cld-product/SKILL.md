---
name: cld-product
description: Product development: problem framing, user stories, MVP scope, roadmap, success metrics.
---

# CLD01 · PRODUCT

**Core agent:** architect (`.claude/agents/architect.md`)

## Purpose
Build the right thing at the right scope.

## Activation conditions
- New product/feature ideas
- Prioritisation

## Required inputs
- Problem
- Users
- Constraints

## Execution workflow
1. Define problem and user
2. Write user stories with acceptance criteria
3. Cut to MVP
4. Define metrics

## Validation procedures
- Each story testable

## Quality standards
- Outcome over output
- Do not claim success without verification evidence

## Security restrictions
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
MVP for CHOCHI OS dashboard.

## Expected output format
PRD (CLD01/templates/PRD.md). Owner-facing summary in Bulgarian; code and technical docs in English.
