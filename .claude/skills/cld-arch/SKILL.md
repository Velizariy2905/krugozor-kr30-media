---
name: cld-arch
description: Software architecture: choose stack, boundaries, data flow and trade-offs; write ADRs before large builds.
---

# CLD01 · ARCH

**Core agent:** architect (`.claude/agents/architect.md`)

## Purpose
Produce a sound, minimal architecture and record the decisions.

## Activation conditions
- New application or service
- Major refactor or cross-cutting change
- Choosing frameworks, hosting, databases

## Required inputs
- Functional and non-functional requirements
- Existing code and constraints
- Budget and hosting limits

## Execution workflow
1. Read existing code and docs; list constraints
2. Sketch 2 options max with trade-offs
3. Pick one; define modules, interfaces, data model
4. Write ADR to docs/adr/NNNN-title.md (CLD01/templates/ADR.md)
5. Define test and deployment strategy

## Validation procedures
- ADR states context, decision, consequences
- Each module has an owner and interface
- Plan reviewed by cld-review

## Quality standards
- Boring, proven technology first
- Explicit boundaries; no premature microservices
- Do not claim success without verification evidence

## Security restrictions
- Threat-model data flows handling personal data or credentials
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Choose Next.js static export + Cloudflare Pages for a photography portfolio; ADR-0001 records why not WordPress.

## Expected output format
ADR file + component diagram (Mermaid) + task list. Owner-facing summary in Bulgarian; code and technical docs in English.
