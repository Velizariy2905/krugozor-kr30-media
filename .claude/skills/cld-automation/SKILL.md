---
name: cld-automation
description: Workflow automation: scheduled tasks, scripts, webhooks, CI jobs, hooks; safe and idempotent.
---

# CLD01 · AUTOMATION

**Core agent:** engineer (`.claude/agents/engineer.md`)

## Purpose
Automate repeatable work without surprises.

## Activation conditions
- "every day", "automatically", recurring tasks

## Required inputs
- Trigger
- Action
- Failure policy

## Execution workflow
1. Define idempotent action and stop rule
2. Dry-run
3. Schedule (scheduled tasks / cron / CI)
4. Log outcomes to a state file and commit

## Validation procedures
- Dry-run output reviewed
- Kill switch documented (e.g. state/STOP)

## Quality standards
- Every automation has a stop switch
- Do not claim success without verification evidence

## Security restrictions
- Automations that publish or send require owner approval
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
KR30 run-slot scheduled tasks with state/STOP kill switch.

## Expected output format
Automation spec + verification. Owner-facing summary in Bulgarian; code and technical docs in English.
