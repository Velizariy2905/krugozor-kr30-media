---
name: cld-seo
description: Technical SEO: metadata, structured data, sitemaps, canonical URLs, Core Web Vitals, crawlability, multilingual hreflang.
---

# CLD01 · SEO

**Core agent:** auditor (`.claude/agents/auditor.md`)

## Purpose
Make sites discoverable and correctly indexed.

## Activation conditions
- Public website launch or audit
- Ranking, indexing or rich-result issues

## Required inputs
- Site URL or build
- Target keywords and languages (bg/en/nl/fr)

## Execution workflow
1. Crawl pages (Playwright) and collect title/description/h1/canonical
2. Validate JSON-LD (LocalBusiness, Person, Article)
3. Check robots.txt, sitemap.xml, hreflang
4. Run Lighthouse SEO + performance
5. Prioritise fixes by impact

## Validation procedures
- Every indexable page has unique title and description
- Structured data parses
- Lighthouse SEO >= 95

## Quality standards
- No keyword stuffing
- Honest metadata matching content
- Do not claim success without verification evidence

## Security restrictions
- Do not submit to Search Console or change DNS without owner approval
- Never print, log, commit or ask for tokens, passwords or API keys; secrets live only in the environment's network secrets.
- Never touch KR30/KR32 campaign state (`state/`, `publisher/manifest_*.json`) or publish anything unless the task is an authorized campaign run (see HANDOFF.md).
- No paid API calls, purchases, production deploys, external messages or account/security changes without owner approval (CLD01/APPROVALS.md).

## Practical example
Add LocalBusiness JSON-LD and hreflang bg/en to a Belgian business site.

## Expected output format
Findings table (page, issue, impact, fix) + diff. Owner-facing summary in Bulgarian; code and technical docs in English.
