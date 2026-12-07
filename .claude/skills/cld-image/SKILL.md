---
name: cld-image
description: Visual asset workflows: resizing, format conversion, compression, video re-encode (ffmpeg), alt text, checksums.
---

# CLD01 · IMAGE

**Core agent:** designer (`.claude/agents/designer.md`)

## Purpose
Produce correct, optimised media without damaging originals.

## Activation conditions
- Image/video preparation, social media formats

## Required inputs
- Source files
- Target specs (e.g. IG reel 1080x1920 H.264)

## Execution workflow
1. Copy originals; never modify approved campaign media in place
2. Convert with ffmpeg/Pillow
3. Verify dimensions, codec, size (ffprobe)
4. Record SHA-256

## Validation procedures
- ffprobe output matches spec
- Hashes recorded

## Quality standards
- Keep originals; descriptive alt text
- Do not claim success without verification evidence

## Security restrictions
- Respect copyright and model releases
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Make 1080x1350 crops for a carousel and log their hashes.

## Expected output format
Files + spec table. Owner-facing summary in Bulgarian; code and technical docs in English.
