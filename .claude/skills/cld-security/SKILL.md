---
name: cld-security
description: Security engineering: secret hygiene, dependency CVEs, SAST, authz, OWASP Top 10, threat modelling.
---

# CLD01 · SECURITY

**Core agent:** auditor (`.claude/agents/auditor.md`)

## Purpose
Find and fix vulnerabilities safely.

## Activation conditions
- Code handling auth, tokens, uploads, payments, personal data
- Pre-release security pass

## Required inputs
- Code diff or repo
- Data classification

## Execution workflow
1. detect-secrets scan (exclude media, disable hex-entropy for hash manifests)
2. bandit -r / semgrep where available; npm audit / pip-audit
3. Review authn/authz and input validation
4. Fix or document with severity and owner action

## Validation procedures
- No secrets in git history of changed files
- Each HIGH finding fixed or justified

## Quality standards
- Use /security-review for branch diffs
- Do not claim success without verification evidence

## Security restrictions
- Never test against third-party systems without authorization
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Verify the KR publisher sends only a placeholder bearer token that the proxy replaces.

## Expected output format
SECURITY findings table + fixes. Owner-facing summary in Bulgarian; code and technical docs in English.
