---
name: cld-design
description: Professional UI/UX: layout, typography, colour, hierarchy, interaction design, design-system consistency.
---

# CLD01 · DESIGN

**Core agent:** designer (`.claude/agents/designer.md`)

## Purpose
Deliver distinctive, coherent, usable interfaces true to each brand.

## Activation conditions
- New screen, page or visual refresh
- Design critique or consistency pass

## Required inputs
- Brand identity for the specific project (never mix brands)
- User goals
- Content

## Execution workflow
1. Load the project's brand tokens from its context file
2. Define hierarchy and grid; pick type scale
3. Mock in code or Figma (if connected)
4. Check contrast and states (cld-access)
5. Screenshot and critique against the goal

## Validation procedures
- WCAG AA contrast
- Consistent spacing scale
- Screenshot review on mobile and desktop

## Quality standards
- Use the frontend-design plugin skill for production UI
- One clear primary action per view
- Do not claim success without verification evidence

## Security restrictions
- Do not use another project's logos, fonts or imagery
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Redesign the KRUGOZOR.EU homepage hero with the existing brand palette.

## Expected output format
Design rationale + tokens + screenshots. Owner-facing summary in Bulgarian; code and technical docs in English.
