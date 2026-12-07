---
name: cld-test
description: Automated testing: unit, integration, e2e (Playwright), mocks, coverage, flaky-test triage.
---

# CLD01 · TEST

**Core agent:** auditor (`.claude/agents/auditor.md`)

## Purpose
Create fast, deterministic tests that guard behavior.

## Activation conditions
- New feature or bug fix
- Missing or flaky tests

## Required inputs
- Code under test
- Expected behavior

## Execution workflow
1. Find existing test harness (e.g. publisher/test_*_mock.py takes the publisher dir as argv[1])
2. Write failing test reproducing the behavior
3. Implement/fix until green
4. Run the full suite; pass --trace off for Playwright

## Validation procedures
- Test fails before fix, passes after
- Whole suite green

## Quality standards
- No network in unit tests; mock HTTP
- Never skip or delete tests to get green
- Do not claim success without verification evidence

## Security restrictions
- Mocks use fake tokens only
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
python3 publisher/test_publisher_mock.py "$PWD/publisher" -> SUMMARY 17 / 17 (run on a copy).

## Expected output format
Test diff + suite summary. Owner-facing summary in Bulgarian; code and technical docs in English.
