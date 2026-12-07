---
name: cld-pcsys
description: Computer and environment diagnostics: OS, runtimes, disk, network/proxy, toolchain versions, Claude Code config.
---

# CLD01 · PCSYS

**Core agent:** engineer (`.claude/agents/engineer.md`)

## Purpose
Diagnose and fix environment problems quickly.

## Activation conditions
- Tool missing, install fails, network denied, disk full

## Required inputs
- Error output

## Execution workflow
1. Collect: uname, versions, df, proxy errors, claude --version, claude mcp list
2. Read /root/.ccr/README.md for proxy issues in cloud
3. Use read_documentation for environment settings
4. Apply reversible fix

## Validation procedures
- Failing command now succeeds

## Quality standards
- Never disable TLS verification
- Do not claim success without verification evidence

## Security restrictions
- No root/admin escalation on owner machines without approval
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
context7 MCP blocked: proxy 403 -> owner must allow mcp.context7.com.

## Expected output format
Diagnosis + fix + evidence. Owner-facing summary in Bulgarian; code and technical docs in English.
