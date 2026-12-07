---
name: cld-git
description: Repository management: branching, commits, PRs, history hygiene, conflict resolution.
---

# CLD01 · GIT

**Core agent:** manager (`.claude/agents/manager.md`)

## Purpose
Keep history clean and work recoverable.

## Activation conditions
- Commit, branch, merge, PR tasks

## Required inputs
- Target branch
- Change set

## Execution workflow
1. git status/diff review
2. Atomic commits with clear messages
3. Push to the assigned branch only
4. PR only when asked; mirror PR template

## Validation procedures
- Pre-bash guard passed (no secrets)
- Branch pushed

## Quality standards
- Never force-push shared branches
- Never rewrite others' history
- Do not claim success without verification evidence

## Security restrictions
- Never commit .env or credentials
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Commit CLD01 package on claude/<branch> without touching state/.

## Expected output format
Commit hashes + push result. Owner-facing summary in Bulgarian; code and technical docs in English.
