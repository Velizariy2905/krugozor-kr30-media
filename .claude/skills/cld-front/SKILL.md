---
name: cld-front
description: Frontend engineering: React/Next.js/TypeScript UI implementation, state, routing, forms, build tooling.
---

# CLD01 · FRONT

**Core agent:** engineer (`.claude/agents/engineer.md`)

## Purpose
Implement accessible, performant, typed frontend code.

## Activation conditions
- Building or fixing UI components or pages
- React/Next.js/TS/CSS work

## Required inputs
- Design or wireframe (cld-design)
- API contract (cld-api)
- Target browsers/devices

## Execution workflow
1. Read existing components and conventions
2. Implement with TypeScript strict types
3. Use semantic HTML; wire states: loading/empty/error
4. Run typecheck, lint, unit tests
5. Verify in browser via Playwright MCP screenshot (desktop + mobile)

## Validation procedures
- tsc --noEmit clean
- eslint clean
- Playwright screenshot at 390px and 1440px reviewed

## Quality standards
- No any without justification
- Components small and pure
- CSS via the project's existing system
- Do not claim success without verification evidence

## Security restrictions
- Escape user content; no dangerouslySetInnerHTML with untrusted data
- No secrets in client bundles
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Add a gallery grid with lazy-loaded images and keyboard lightbox for METODI IVANOV PHOTOGRAPHY.

## Expected output format
Diff + check outputs + screenshots. Owner-facing summary in Bulgarian; code and technical docs in English.
