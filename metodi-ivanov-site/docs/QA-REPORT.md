# QA report — METODI IVANOV website

Run on 2026-12-07 against a local production build (`next build && next start`) with PostgreSQL 16, in a Linux container with headless Chromium. All numbers below were measured in that run; none are estimates.

## Phase A — discovery findings

- **Repository.** The repository held only the Krugozor KR30 Instagram campaign: media, a publisher and state. It had no prior Metodi Ivanov project, so the site was built from scratch in `metodi-ivanov-site/` without touching any campaign files.
- **Asset dimensions differ from the brief.**
  - Logo `1000027487.png`: **2172×724 RGB** (the brief said 1536×512).
  - Mockup `1000027402.png`: **1448×1086** (the brief said 1536×1152).
  - Watermark `1000027486.png`: 1122×1402 RGBA, as stated in the brief. It had transparent padding, trimmed in a derived copy to 937×912.
- **The logo has no transparency.** It is black and gold ink on a white textured background, so a dark-background variant was derived (see the README).
- **Missing content:**
  - an original portrait of Metodi (the face in the mockup is not used anywhere);
  - original portfolio photographs;
  - a verified email and phone number;
  - a verified Instagram link and other social links;
  - the biography;
  - the legal identity details for the privacy policy.

## Automated tests

### Unit tests (`npm run test:unit`): 5/5 pass

| Test | Result |
|---|---|
| T20 File-signature validation: text, HEIC, tiny and truncated files are rejected | PASS |
| T13/T14 Watermark is visible on a light (#F4F1EA), dark (#0E0E10) and mid-tone image; the rest of the image is untouched | PASS |
| T18 Position and opacity settings are honoured | PASS |
| T12/T15/T17 Derivatives are watermarked and never upscaled; the original stays byte-identical in private storage; regenerating twice gives a pixel-identical result (no stacking); old files are deleted | PASS |
| EXIF orientation is normalised and no EXIF/GPS appears in the public files | PASS |

### End-to-end acceptance tests (`npm run test:e2e`): 18/18 pass

| ID | Check | Result |
|---|---|---|
| T01 | `METODI IVANOV` appears on every page; "Ivanoph", "Ivanovph" and "Metodi Photography" never appear | PASS |
| T02/T03 | Home page structure at 1440 px and 390 px; hamburger menu works | PASS |
| T04 | Header and footer logos load and render | PASS |
| T05 | Category filters work; an unknown category returns 404 | PASS |
| T06/T07 | Project page; lightbox navigates with arrow keys and swipe, closes with Esc; `#photo-n` deep links work | PASS |
| T08 | Login rejects a wrong password and accepts the right one | PASS |
| T09 | Admin pages redirect to login; the upload and original-download APIs return 401; a forged cookie is rejected | PASS |
| T10 / T11 | Single and batch uploads through the real UI | PASS |
| T20 | A non-image upload is rejected with a message and not added | PASS |
| T12–T14, T25 | Public `/media/` WebP files carry the watermark on light and dark uploads | PASS |
| T15/T16 | The admin download is byte-identical to the uploaded original; four public URL patterns (including path traversal) return 404; no `originals/` paths appear in public HTML | PASS |
| T17/T18 | Per-image override to bottom-left at 100 %; new versioned file; the old file returns 404; the bottom-right corner is clean (no duplicate mark) | PASS |
| T19 | Invalid inquiry shows field errors; the valid one is saved and appears in the admin; the success message claims no email delivery | PASS |
| T21 | No horizontal overflow on 7 public pages plus a project page at 320, 375, 390, 430, 768, 1024, 1440 and 1920 px | PASS |
| T21b | Admin panel has no horizontal overflow at 375 px | PASS |
| T22 | Every public page has a unique title plus description, canonical and `og:title`; `lang="bg"`; JSON-LD, `robots.txt` and `sitemap.xml` are present | PASS |
| T23 | Production build (`next build`) and `tsc --noEmit` succeed | PASS |
| T24 | No browser console errors during the run, apart from the intentional 415 from the T20 upload | PASS |

## Lighthouse 12 (default simulated throttling, measured)

These runs used `SITE_INDEXING=true` so that the SEO score reflects production. With indexing off, the SEO score is 69 by design, because the page is deliberately `noindex`.

| Page | Device | Perf | A11y | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| / | desktop | 99 | 100 | 100 | 100 | 0.9 s | 0 | 0 ms |
| / | mobile | **85–86** | 100 | 100 | 100 | **4.1 s** | 0 | 100–140 ms |
| /portfolio | desktop | 100 | 100 | 100 | 100 | 0.6 s | 0 | 0 ms |
| /portfolio | mobile | 97 | 100 | 100 | 100 | 2.5 s | 0 | 80 ms |
| /project/… | desktop / mobile | 100 / 95 | 100 | 100 | 100 | 0.7 / 2.9 s | 0 | 10 / 60 ms |
| /contact | desktop / mobile | 100 / 95 | 100 | 100 | 100 | 0.6 / 2.9 s | ≤0.013 | 0 / 50 ms |
| /about | desktop / mobile | 100 / 95 | 100 | 100 | 100 | 0.6 / 2.9 s | 0 | 0 / 80 ms |
| /services | desktop / mobile | 100 / 96 | 100 | 100 | 100 | 0.6 / 2.7 s | 0 | 0 / 60 ms |

**Known gap: home page on mobile.** This is the only result below the targets of Performance ≥ 90 and LCP < 2.5 s.

- The LCP element is the hero image: the brand mark, which stands in until the portrait is uploaded.
- It finishes downloading at about 1.2 s. Lighthouse's simulated 4× CPU then delays its paint until the framework's hydration JavaScript (about 100 KB, the Next.js baseline) has run.
- Unthrottled, the observed LCP is 0.25 s. With DevTools-style throttling it is 3.7 s.
- The hero will change once the real portrait is uploaded. Re-measure then, on the production host with a CDN.

## Security review (summary)

- Originals can be reached only through an authenticated route that sends `no-store` and records the download in the audit log. Storage keys are checked against an allow-list pattern and resolved inside their area root, which blocks path traversal.
- Uploads: content is checked by magic bytes, then fully decoded. Pixel and file-size limits apply. File names on disk are server-generated UUIDs; the user's file name is stored only as display text.
- Passwords are hashed with scrypt (N=16384) and compared in constant time. When an email does not exist, the server still checks a dummy hash, so response timing does not reveal which emails exist. Changing the password revokes all sessions.
- All output goes through React escaping; the only raw HTML is the JSON-LD block, which escapes `<`. Notification emails are HTML-escaped.
- **Open items:**
  - The CSP still allows inline scripts (a Next.js constraint without nonces).
  - The rate limiter is per process.
  - No 2FA.
  - `npm audit` reports advisories in transitive dependencies; review them before going live.

## Remaining owner decisions

1. **Original portrait.** Upload it in Admin → Начална страница and Admin → За мен. Until then the brand mark is shown; this is a documented placeholder.
2. **Original portfolio photographs.** Replace the four `[Демо]` projects, which use procedurally generated images and carry a "Демо" badge. Remove them with `npm run seed:demo -- --remove`.
3. **Contact details.** Enter a verified email, phone and city, plus the verified Instagram URL, in Admin → Настройки.
4. **Biography.** Write it in Admin → За мен. It currently contains a placeholder line.
5. **Dark-background logo variant.** Approve or reject it (see the README).
6. **Privacy and cookie policies.** Review with a lawyer and fill in the bracketed placeholders (legal entity, address, retention period, processors).
7. **Hosting.** Choose the host, PostgreSQL provider and storage (local disk or S3-compatible), and the production domain. Then set `SITE_URL`, `SITE_INDEXING=true` and SMTP.
8. **Analytics.** None are installed. If wanted, choose a privacy-friendly tool and add consent handling.
