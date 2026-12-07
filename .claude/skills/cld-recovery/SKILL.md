---
name: cld-recovery
description: Backup and rollback procedures: config backups, git revert plans, restore drills, disaster recovery.
---

# CLD01 · RECOVERY

**Core agent:** manager (`.claude/agents/manager.md`)

## Purpose
Make every change reversible.

## Activation conditions
- Before risky changes
- Something broke

## Required inputs
- What to protect
- Change plan

## Execution workflow
1. Back up configs (CLD01/backups/ or scratch)
2. Record the rollback command before acting
3. After incident: restore, verify, write post-mortem

## Validation procedures
- Rollback tested or dry-run

## Quality standards
- Prefer git revert over reset on shared branches
- Do not claim success without verification evidence

## Security restrictions
- Backups must not contain secrets in git
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Rollback CLD01: git revert <commit>; claude plugin uninstall ... (CLD01/ROLLBACK.md).

## Expected output format
Rollback plan + verification. Owner-facing summary in Bulgarian; code and technical docs in English.
