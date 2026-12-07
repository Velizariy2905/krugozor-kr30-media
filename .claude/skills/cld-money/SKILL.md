---
name: cld-money
description: Cost and revenue analysis: tool/API costs, pricing models, ROI, campaign spend forecasts.
---

# CLD01 · MONEY

**Core agent:** manager (`.claude/agents/manager.md`)

## Purpose
Quantify money impact before decisions.

## Activation conditions
- "how much will it cost", pricing, budget, ROI

## Required inputs
- Cost items
- Volumes
- Prices with source and date

## Execution workflow
1. List cost drivers
2. Build simple model (spreadsheet or Python)
3. Scenario: low/base/high
4. Recommend

## Validation procedures
- Every price sourced and dated

## Quality standards
- Show formulas
- Do not claim success without verification evidence

## Security restrictions
- No purchases or subscriptions without approval
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Monthly cost of hosting 3 static sites on Cloudflare Pages vs Netlify.

## Expected output format
Cost table + recommendation. Owner-facing summary in Bulgarian; code and technical docs in English.
