---
name: cld-perf
description: Performance optimisation: Core Web Vitals, bundle size, images/video, queries, profiling.
---

# CLD01 · PERF

**Core agent:** auditor (`.claude/agents/auditor.md`)

## Purpose
Make things measurably faster.

## Activation conditions
- Slow pages, large bundles, slow queries, heavy media

## Required inputs
- Baseline metric
- Target

## Execution workflow
1. Measure baseline (Lighthouse, profiler, EXPLAIN)
2. Find the biggest bottleneck
3. Optimise one thing; re-measure
4. Keep only changes that improve the metric

## Validation procedures
- Before/after numbers recorded

## Quality standards
- Use ffmpeg for media re-encoding; keep originals
- Do not claim success without verification evidence

## Security restrictions
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Re-encode a 12 MB reel to H.264 CRF 23 under 8 MB without changing approved campaign files.

## Expected output format
Benchmark table before/after. Owner-facing summary in Bulgarian; code and technical docs in English.
