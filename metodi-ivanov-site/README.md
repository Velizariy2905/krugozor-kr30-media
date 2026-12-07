# METODI IVANOV — photography website

This is the website and administration panel for the **Metodi Ivanov** photography brand. The public site is in Bulgarian. Uploaded photographs are watermarked automatically on the server, and the untouched originals are kept in private storage.

> This project lives in its own folder (`metodi-ivanov-site/`). It is independent of the Krugozor KR30 campaign files in the rest of the repository.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15.5 (App Router), React 19, TypeScript |
| Styling | Own CSS design system (`src/app/globals.css`, `src/app/admin/admin.css`), no UI framework |
| Fonts | Cormorant Garamond + Manrope, self-hosted `woff2` with Latin + Cyrillic subsets (SIL OFL, licences in `src/app/fonts/`) |
| Database | PostgreSQL + Prisma 6 (`prisma/schema.prisma`, migrations in `prisma/migrations/`) |
| Images | sharp (libvips): server-side watermark compositing and responsive WebP/JPEG derivatives |
| Auth | Own session auth: scrypt password hashes, random 256-bit session tokens stored as SHA-256, `httpOnly` `SameSite=Lax` cookie (`__Host-` prefix + `Secure` on HTTPS) |
| Email | nodemailer. Optional; without SMTP, inquiries are only stored in the panel. |

## Quick start (local)

```bash
cp .env.example .env            # fill DATABASE_URL, APP_SECRET, SITE_URL
npm install
npx prisma migrate deploy       # create tables
npm run db:seed                 # categories, services, watermark defaults (idempotent)
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-unique-password' npm run admin:create
npm run seed:demo               # OPTIONAL: labelled demo projects (remove: npm run seed:demo -- --remove)
npm run build && npm start      # http://localhost:3000 , admin: /admin
```

`npm run brand:prepare` regenerates the derived brand files from `brand/source/`. The original source files are never modified.

## Routes

The public routes are `/`, `/portfolio`, `/portfolio/[category]`, `/project/[slug]`, `/services`, `/about`, `/contact`, `/privacy` and `/cookies`. The site also serves `/sitemap.xml` and `/robots.txt`.

`/media/...` serves only the public watermarked derivatives. The admin panel is at `/admin`. Its admin-only APIs are under `/admin/api/*`.

## Brand assets

| File | Use |
|---|---|
| `brand/source/1000027402.png` | Approved mockup (1448×1086 as received). This is a reference only and is never used as a page background. |
| `brand/source/1000027487.png` | Official logo (2172×724 as received, black and gold on white). |
| `brand/source/1000027486.png` | Official watermark (1122×1402, RGBA). |
| `brand/derived/watermark-trimmed.png` | Watermark with its transparent padding removed and alpha preserved. The engine uses this copy. |
| `public/brand/logo-dark.png`, `monogram-dark.png`, `wordmark-dark.png` | Transparent dark-background variant of the logo (see the note below). |

**Dark-background logo (needs owner approval).** Alpha is derived from the white paper. Only the neutral black ink is recoloured to ivory `#F5F1E8`; gold keeps its original colour. The image is *not* inverted, and the artwork and typography are unchanged. The header follows the approved mockup: MI monogram, thin divider, `METODI IVANOV` set in the serif. The full logo appears in the footer.

## Watermark engine (`src/lib/image-pipeline.ts`, `src/lib/watermark.ts`)

1. **Validation.** The file signature (magic bytes) is checked and the client MIME type is ignored. Accepted formats are JPEG, PNG and WebP; HEIC is rejected with an explanation. Limits: 40 MB, 120 MP (guards against decompression bombs), at least 320 px on the short side. The image is fully decoded, so truncated or corrupt files are rejected.
2. **Private original.** The original is stored byte-for-byte under `storage/private/originals/<uuid>.<ext>`. It is never overwritten and never served publicly.
3. **Derivatives.** Orientation is normalised, then WebP is generated at **480 / 768 / 1200 / 1920 / 2560** px. Only widths no larger than the original are produced, so nothing is upscaled. A JPEG of at most 1200 px is added for Open Graph. Metadata is stripped, so derivatives carry no EXIF or GPS data.
4. **Compositing.** The official watermark is physically composited into every derivative. It keeps its alpha channel and its original silver, white and gold colours. Defaults: bottom-right, 12 % of the width, 65 % opacity, 2.5 % margin (margins are measured against the shorter side).
5. **Adaptive contrast** (on by default). On bright areas, a soft dark shadow is added *behind* the mark. The mark's colours are untouched, and it stays readable on light photographs.
6. **Publishing.** A photo is published only after all derivatives succeed (status `READY`). Failures are shown in the admin and can be retried.
7. **Regeneration.** Derivatives are always rebuilt from the private original, so a watermark cannot be applied twice. File names are versioned (`v{n}-{width}.webp`) and served with `immutable` caching. Superseded files are deleted, which handles cache invalidation.
8. **Admin controls.** Global settings, per-image overrides and a live server-side preview are available. Batch regeneration runs in small client-driven chunks with progress, and can target only photos whose settings are out of date.

A watermark discourages unauthorised reuse, but it is **not** a guarantee of copyright protection.

## Security

- Every admin page, server action and admin route checks the session on the server. Middleware also turns away cookieless requests early.
- **CSRF.** Next.js server actions check the request origin. The upload and preview routes require a same-origin `Origin` header. Cookies are `SameSite=Lax`.
- **Rate limiting** (in memory): login (10/15 min per IP, 5/15 min per email), inquiries (5/15 min per IP), uploads, preview.
  - In-memory limits hold only within one Node process. **If you run several instances, move them to a shared store such as Redis.**
- **Contact form spam protection:** a honeypot field plus a minimum fill time. IP addresses are stored only as HMAC hashes.
- **Headers:** CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, and HSTS when on HTTPS. The admin panel and `/admin/api` are `noindex` and `no-store`.
  - The CSP currently allows `'unsafe-inline'` scripts, because Next.js injects inline bootstrap scripts. A nonce-based CSP via middleware is a possible later hardening step.
- **Audit log** (`AuditLog` table) records logins, failed logins, uploads, deletions, publishing, settings changes and original downloads.
- **Secrets** live only in environment variables. `.env` is git-ignored, and `.env.example` contains no values.

## SEO

Each page gets its own title, description, canonical URL and Open Graph/Twitter metadata, all editable in Admin → SEO. The site also provides JSON-LD (`Person`, `WebSite`, `Service`, `ImageGallery`/`ImageObject`), `sitemap.xml` with image entries, and `lang="bg"`.

**Indexing is off unless `SITE_INDEXING=true`.** Without it, the site sends `noindex` and `robots.txt` disallows everything. Set it only on the production domain.

No locations, reviews, ratings or awards are invented anywhere on the site.

## Tests

```bash
npm run test:unit                                   # watermark engine + pipeline (needs DATABASE_URL)
BASE_URL=http://localhost:3000 ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run test:e2e   # acceptance T01–T25
```

Results of the last run are in `docs/QA-REPORT.md`.

## Owner decisions / content still required

See the checklist on the Admin dashboard (Табло) and `docs/QA-REPORT.md` → "Remaining owner decisions".
