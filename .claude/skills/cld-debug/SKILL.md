---
name: cld-debug
description: Root-cause analysis: reproduce, isolate, hypothesise, prove, fix, and prevent recurrence.
---

# CLD01 · DEBUG

**Core agent:** engineer (`.claude/agents/engineer.md`)

## Purpose
Fix the cause, not the symptom.

## Activation conditions
- Error, crash, wrong output, regression

## Required inputs
- Symptom, logs, steps to reproduce

## Execution workflow
1. Reproduce reliably
2. Bisect (git bisect / minimal case)
3. Form one hypothesis at a time and test it
4. Fix; add regression test
5. Write a known-issue entry if systemic

## Validation procedures
- Repro now passes; regression test added

## Quality standards
- Evidence over guesses
- Do not claim success without verification evidence

## Security restrictions
- For campaign publish errors follow HANDOFF stop rules: never retry blindly
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Test harness IndexError -> missing argv[1] publisher dir.

## Expected output format
Root cause, fix diff, regression test. Owner-facing summary in Bulgarian; code and technical docs in English.
