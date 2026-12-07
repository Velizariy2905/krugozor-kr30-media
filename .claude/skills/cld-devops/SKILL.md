---
name: cld-devops
description: Infrastructure and deployment: Docker, CI (GitHub Actions), environments, setup scripts, monitoring.
---

# CLD01 · DEVOPS

**Core agent:** engineer (`.claude/agents/engineer.md`)

## Purpose
Reproducible builds and safe deployments.

## Activation conditions
- Dockerfiles, CI pipelines, environment setup, deploy config

## Required inputs
- App runtime needs
- Target platform

## Execution workflow
1. Containerise with minimal base image
2. Add CI: lint, type, test, secret scan
3. Document env vars (no values)
4. Stage deploy; production only with approval

## Validation procedures
- CI green on a branch
- Container builds locally

## Quality standards
- Pin versions
- Idempotent setup scripts
- Do not claim success without verification evidence

## Security restrictions
- Production deployments require owner approval
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Add CLD01/scripts/bootstrap.sh as the cloud environment setup script (owner action).

## Expected output format
Config diff + CI run link. Owner-facing summary in Bulgarian; code and technical docs in English.
