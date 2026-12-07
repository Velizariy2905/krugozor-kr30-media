---
name: cld-mobile
description: Responsive and mobile apps: breakpoints, touch targets, PWA/Expo/React Native concerns, device testing.
---

# CLD01 · MOBILE

**Core agent:** designer (`.claude/agents/designer.md`)

## Purpose
Ensure excellent behavior on phones and tablets.

## Activation conditions
- Mobile layout bugs
- PWA or native mobile app work

## Required inputs
- Target devices
- Existing layout

## Execution workflow
1. Audit at 360, 390, 768, 1024px via Playwright device emulation
2. Fix layout with fluid units and container queries
3. Ensure 44x44px touch targets
4. Test offline/slow-3G where relevant

## Validation procedures
- No horizontal scroll at 360px
- Lighthouse mobile run reviewed

## Quality standards
- Mobile-first CSS
- Avoid hover-only interactions
- Do not claim success without verification evidence

## Security restrictions
- Do not request device permissions not needed
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Fix the KR30 landing page overflowing on iPhone SE.

## Expected output format
Before/after screenshots per breakpoint. Owner-facing summary in Bulgarian; code and technical docs in English.
