/**
 * End-to-end acceptance tests (T01–T25) against a running server.
 *   BASE_URL=http://localhost:3000 ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run test:e2e
 * Uses the Playwright library (pre-installed globally or as a dependency). Creates a temporary
 * draft project "E2E …" and removes it at the end.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = require("/opt/node22/lib/node_modules/playwright"); }
const sharp = require("sharp");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const EMAIL = process.env.ADMIN_EMAIL;
const PASSWORD = process.env.ADMIN_PASSWORD;
if (!EMAIL || !PASSWORD) { console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD"); process.exit(2); }

const results = [];
async function t(id, name, fn) {
  try { await fn(); results.push([id, name, "PASS", ""]); console.log(`PASS ${id} ${name}`); }
  catch (e) { results.push([id, name, "FAIL", e.message]); console.log(`FAIL ${id} ${name}: ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

const PUBLIC = ["/", "/portfolio", "/services", "/about", "/contact", "/privacy", "/cookies"];
const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440, 1920];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mi-e2e-"));

const browser = await playwright.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const consoleErrors = [];
page.on("console", (m) => m.type() === "error" && consoleErrors.push(`${page.url()}: ${m.text()}`));
page.on("pageerror", (e) => consoleErrors.push(`${page.url()}: ${e.message}`));

const firstProject = async () => {
  await page.goto(`${BASE}/portfolio`);
  return page.locator(".project-card").first().getAttribute("href");
};

await t("T01", "Official brand name on all pages, no wrong variants", async () => {
  const proj = await firstProject();
  for (const p of [...PUBLIC, proj].filter(Boolean)) {
    const r = await page.goto(BASE + p);
    assert(r.status() === 200, `${p} → ${r.status()}`);
    const html = await page.content();
    assert(/METODI IVANOV/.test(html), `${p}: brand missing`);
    assert(!/Ivanoph|Ivanovph|Metodi Photography/i.test(html), `${p}: forbidden brand variant`);
  }
});

await t("T02/T03", "Homepage structure on desktop and mobile", async () => {
  for (const w of [1440, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    for (const sel of [".site-header", ".hero-title", ".hero-actions .btn-gold", ".services-grid .service-card", ".featured-grid .project-card", ".about-preview", ".contact-preview", ".site-footer"]) {
      assert(await page.locator(sel).first().isVisible(), `${w}px: ${sel} not visible`);
    }
    assert((await page.locator(".service-card").count()) === 3, "3 service cards");
    const txt = await page.locator("main").innerText();
    for (const s of ["Какво предлагам", "Избрани проекти", "Кой съм аз", "Нека създадем нещо запомнящо се", "Визуални истории, които остават."]) assert(txt.includes(s), `missing "${s}"`);
    if (w === 390) {
      assert(await page.locator(".menu-toggle").first().isVisible(), "hamburger visible on mobile");
      await page.locator(".menu-toggle").first().click();
      await page.waitForSelector("#site-nav.is-open", { timeout: 5000 });
      assert(await page.locator('#site-nav a[href="/portfolio"]').isVisible(), "mobile menu opens");
      await page.keyboard.press("Escape");
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
});

await t("T04", "Logo assets load and render with size", async () => {
  await page.goto(BASE + "/");
  for (const sel of [".brand img", ".footer-logo img"]) {
    const ok = await page.locator(sel).evaluate((img) => img.complete && img.naturalWidth > 0 && img.getBoundingClientRect().height >= 30);
    assert(ok, `${sel} not rendered`);
  }
});

await t("T05", "Portfolio category filtering", async () => {
  await page.goto(BASE + "/portfolio");
  const all = await page.locator(".portfolio-grid .project-card").count();
  const links = await page.locator(".filters a").evaluateAll((as) => as.map((a) => a.getAttribute("href")).filter((h) => h !== "/portfolio"));
  assert(links.length >= 1, "no categories");
  let sum = 0;
  for (const l of links) {
    await page.goto(BASE + l);
    assert((await page.locator('.filters a[aria-current="page"]').getAttribute("href")) === l, "active filter");
    sum += await page.locator(".portfolio-grid .project-card").count();
  }
  assert(sum <= all, "category counts exceed total");
  assert((await page.goto(BASE + "/portfolio/does-not-exist")).status() === 404, "unknown category 404");
});

await t("T06/T07", "Project page and lightbox (keyboard + swipe)", async () => {
  const proj = await firstProject();
  await page.goto(BASE + proj);
  const n = await page.locator(".gallery figure").count();
  assert(n >= 2, "gallery needs 2+ images");
  await page.locator(".gallery button").first().click();
  await page.waitForSelector(".lightbox");
  assert((await page.locator(".lightbox-bar span").innerText()).startsWith("1 /"), "starts at 1");
  await page.keyboard.press("ArrowRight");
  assert((await page.locator(".lightbox-bar span").innerText()).startsWith("2 /"), "ArrowRight → 2");
  assert(page.url().endsWith("#photo-2"), "shareable hash");
  await page.keyboard.press("ArrowLeft");
  assert((await page.locator(".lightbox-bar span").innerText()).startsWith("1 /"), "ArrowLeft → 1");
  // swipe
  await page.locator(".lightbox").dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: 300, clientY: 300 }] });
  await page.locator(".lightbox").dispatchEvent("touchend", { changedTouches: [{ identifier: 1, clientX: 150, clientY: 300 }] });
  assert((await page.locator(".lightbox-bar span").innerText()).startsWith("2 /"), "swipe left → 2");
  const src = await page.locator(".lightbox-stage img").getAttribute("src");
  assert(src.startsWith("/media/p/"), "lightbox serves public derivative");
  await page.keyboard.press("Escape");
  assert((await page.locator(".lightbox").count()) === 0, "Escape closes");
});

await t("T09", "Unauthorised users cannot access administration", async () => {
  const anon = await browser.newContext();
  const p = await anon.newPage();
  for (const path of ["/admin", "/admin/projects", "/admin/watermark", "/admin/inquiries"]) {
    await p.goto(BASE + path);
    assert(new URL(p.url()).pathname === "/admin/login", `${path} not protected`);
  }
  const r = await anon.request.post(BASE + "/admin/api/upload", { multipart: { file: { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") } } });
  assert(r.status() === 401, `upload API → ${r.status()}`);
  const r2 = await anon.request.get(BASE + "/admin/api/photos/anything/original");
  assert(r2.status() === 401, `original API → ${r2.status()}`);
  // forged session cookie
  await anon.addCookies([{ name: "mi_session", value: "forged-token", url: BASE }]);
  await p.goto(BASE + "/admin");
  assert(new URL(p.url()).pathname === "/admin/login", "forged cookie rejected");
  await anon.close();
});

await t("T08", "Administrator authentication", async () => {
  await page.goto(BASE + "/admin/login", { waitUntil: "networkidle" });
  await page.fill("#email", EMAIL);
  await page.fill("#password", "wrong-password-123");
  await page.click("button[type=submit]");
  await page.waitForSelector(".alert-err");
  await page.fill("#password", PASSWORD);
  await page.click("button[type=submit]");
  await page.waitForURL(BASE + "/admin");
  assert(await page.locator("h1", { hasText: "Табло" }).isVisible(), "dashboard");
});

// fixtures
const light = path.join(tmp, "light-e2e.jpg");
const dark = path.join(tmp, "dark-e2e.jpg");
const bad = path.join(tmp, "not-an-image.jpg");
await sharp({ create: { width: 2400, height: 1600, channels: 3, background: "#f2efe8" } }).jpeg().toFile(light);
await sharp({ create: { width: 2400, height: 1600, channels: 3, background: "#0f0f11" } }).jpeg().toFile(dark);
fs.writeFileSync(bad, "<html>definitely not a jpeg</html>".repeat(10));

let projectUrl = "";
await t("T10", "Single image upload", async () => {
  await page.goto(BASE + "/admin/projects");
  await page.fill('input[name="title"]', `E2E тест ${Date.now()}`);
  await page.click("text=+ Създай проект");
  await page.waitForURL(/\/admin\/projects\/.+/);
  projectUrl = page.url();
  await page.setInputFiles('[data-testid="file-input"]', light);
  await page.waitForSelector("text=Готово – воден знак приложен", { timeout: 60000 });
  assert((await page.locator(".photo-tile").count()) === 1, "one tile");
});

await t("T11", "Batch image upload", async () => {
  await page.setInputFiles('[data-testid="file-input"]', [dark, light]);
  await page.waitForFunction(() => document.querySelectorAll(".photo-tile").length === 3, null, { timeout: 90000 });
});

await t("T20", "Invalid uploads are rejected", async () => {
  await page.setInputFiles('[data-testid="file-input"]', bad);
  await page.waitForSelector("text=Неподдържан формат", { timeout: 30000 });
  assert((await page.locator(".photo-tile").count()) === 3, "rejected file not added");
});

let derivUrls = [];
await t("T12/T13/T14/T25", "Watermark applied; public URLs serve watermarked images", async () => {
  const thumbs = await page.locator(".photo-tile .thumb img").evaluateAll((imgs) => imgs.map((i) => i.getAttribute("src")));
  assert(thumbs.length === 3, "3 thumbs");
  derivUrls = thumbs;
  for (const [u, color] of [[thumbs[0], [0xf2, 0xef, 0xe8]], [thumbs[1], [0x0f, 0x0f, 0x11]]]) {
    const r = await page.request.get(BASE + u);
    assert(r.status() === 200 && r.headers()["content-type"] === "image/webp", "derivative served");
    const { data, info } = await sharp(await r.body()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    // compare bottom-right corner to the flat source colour
    let diff = 0, n = 0;
    for (let y = Math.floor(info.height * 0.75); y < info.height - 5; y++) for (let x = Math.floor(info.width * 0.8); x < info.width - 5; x++) {
      const i = (y * info.width + x) * 3; diff += Math.abs(data[i] - color[0]) + Math.abs(data[i + 1] - color[1]) + Math.abs(data[i + 2] - color[2]); n++;
    }
    assert(diff / n > 6, `watermark not detected in ${u} (${(diff / n).toFixed(1)})`);
  }
});

await t("T15/T16", "Original unchanged & never publicly accessible", async () => {
  const id = await page.locator(".photo-tile").first().getAttribute("data-photo-id");
  const anon = await browser.newContext();
  for (const u of [`/media/originals/${id}.jpg`, `/media/../private/originals/${id}.jpg`, `/media/%2e%2e/private/originals/${id}.jpg`, `/storage/private/originals/${id}.jpg`]) {
    const r = await anon.request.get(BASE + u);
    assert(r.status() === 404, `${u} → ${r.status()}`);
  }
  await anon.close();
  const r = await page.request.get(`${BASE}/admin/api/photos/${id}/original`);
  assert(r.status() === 200, "admin download");
  const body = await r.body();
  const orig = fs.readFileSync(light);
  assert(Buffer.compare(body, orig) === 0, "original byte-identical to the upload");
  const html = await (await page.request.get(BASE + "/")).text();
  assert(!html.includes("originals/"), "no original paths in public HTML");
});

await t("T17/T18", "Regeneration with new settings, no duplicates", async () => {
  const id = await page.locator(".photo-tile").first().getAttribute("data-photo-id");
  await page.goto(`${BASE}/admin/photos/${id}`);
  await page.check('input[name="override"]');
  await page.check('input[value="BOTTOM_LEFT"]');
  await page.locator("#wm-opacity").fill("100");
  await page.waitForSelector('.wm-preview img[src^="blob:"]', { timeout: 20000 });
  await page.click("text=Запази и регенерирай");
  await page.waitForSelector("text=Запазено и регенерирано", { timeout: 60000 });
  const rows = await page.locator("table.table tbody tr").count();
  assert(rows >= 2 && rows <= 7, `derivative rows ${rows}`);
  const url = await page.locator("table.table tbody tr a").first().getAttribute("href");
  assert(/\/v2-/.test(url), "new version file name");
  const old = await page.request.get(BASE + derivUrls[0]);
  assert(old.status() === 404, "superseded derivative removed");
  const r = await page.request.get(BASE + url);
  const { data, info } = await sharp(await r.body()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const region = (x0, x1) => { let d = 0, n = 0; for (let y = Math.floor(info.height * 0.7); y < info.height - 4; y++) for (let x = Math.floor(info.width * x0); x < Math.floor(info.width * x1); x++) { const i = (y * info.width + x) * 3; d += Math.abs(data[i] - 0xf2); n++; } return d / n; };
  assert(region(0.02, 0.2) > 6, "mark now bottom-left");
  assert(region(0.8, 0.98) < 1.5, "bottom-right clean (no duplicate mark)");
});

await t("T19", "Contact form persists valid inquiries; validates invalid ones", async () => {
  const anon = await browser.newContext();
  const p = await anon.newPage();
  await p.goto(BASE + "/contact", { waitUntil: "networkidle" });
  await p.waitForTimeout(2800); // human fill-time guard
  await p.fill("#name", "E2E Тест");
  await p.fill("#email", "invalid-email");
  await p.selectOption("#serviceType", { index: 1 });
  await p.fill("#message", "Кратко");
  await p.click("button[type=submit]");
  await p.waitForSelector(".alert-err");
  assert(await p.locator("#email-err").isVisible(), "email error shown");
  await p.fill("#email", "e2e@example.test");
  await p.fill("#message", "Здравейте, интересувам се от портретна фотосесия през пролетта.");
  await p.check('input[name="privacy"]');
  await p.click("button[type=submit]");
  await p.waitForSelector(".alert-ok", { timeout: 15000 });
  const t = await p.locator(".alert-ok").innerText();
  assert(/получено и записано/.test(t) && !/имейлът е изпратен/i.test(t), "honest success message");
  await anon.close();
  await page.goto(BASE + "/admin/inquiries");
  assert(await page.locator("text=E2E Тест").first().isVisible(), "inquiry visible in admin");
});

await t("T21", "No horizontal overflow at required widths", async () => {
  const proj = await firstProject();
  const p = await browser.newPage();
  const bad = [];
  for (const w of WIDTHS) {
    await p.setViewportSize({ width: w, height: 900 });
    for (const path of [...PUBLIC, proj]) {
      await p.goto(BASE + path, { waitUntil: "load" });
      const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (o > 0) bad.push(`${path}@${w}: +${o}px`);
    }
  }
  await p.close();
  assert(!bad.length, bad.join(", "));
});

await t("T21b", "Admin panel has no horizontal overflow on mobile", async () => {
  await page.setViewportSize({ width: 375, height: 800 });
  const bad = [];
  for (const path of ["/admin", "/admin/projects", "/admin/watermark", "/admin/inquiries", "/admin/settings", projectUrl.replace(BASE, "")]) {
    await page.goto(BASE + path);
    const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (o > 0) bad.push(`${path}: +${o}px`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  assert(!bad.length, bad.join(", "));
});

await t("T22", "SEO metadata present and unique", async () => {
  const titles = new Set();
  for (const path of PUBLIC) {
    await page.goto(BASE + path);
    const title = await page.title();
    const desc = await page.locator('meta[name="description"]').getAttribute("content");
    const canon = await page.locator('link[rel="canonical"]').getAttribute("href");
    const og = await page.locator('meta[property="og:title"]').getAttribute("content");
    assert(title && desc && canon && og, `${path}: missing meta`);
    assert(!titles.has(title), `${path}: duplicate title`);
    titles.add(title);
    assert((await page.locator("html").getAttribute("lang")) === "bg", "lang=bg");
  }
  await page.goto(BASE + "/");
  assert((await page.locator('script[type="application/ld+json"]').count()) >= 1, "JSON-LD");
  const robots = await (await page.request.get(BASE + "/robots.txt")).text();
  assert(/User-Agent: \*/i.test(robots), "robots.txt");
  const sm = await page.request.get(BASE + "/sitemap.xml");
  assert(sm.status() === 200 && (await sm.text()).includes("<urlset"), "sitemap");
});

await t("T24", "No critical browser console errors", async () => {
  const relevant = consoleErrors.filter((e) => !/status of (40[134]|415)|ERR_ABORTED/.test(e));
  assert(!relevant.length, relevant.slice(0, 5).join(" | "));
});

// cleanup temporary project
if (projectUrl) {
  await page.goto(projectUrl);
  const title = (await page.locator("h1").innerText()).trim();
  await page.fill('input[name="confirm"]', title);
  await page.click("text=Изтрий окончателно");
  await page.waitForURL(/deleted=1/);
}

await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });
const failed = results.filter((r) => r[2] === "FAIL");
console.log(`\n${results.length - failed.length}/${results.length} passed`);
fs.writeFileSync(path.join(process.cwd(), "tests/e2e/last-run.json"), JSON.stringify({ at: new Date().toISOString(), base: BASE, results }, null, 2));
process.exit(failed.length ? 1 : 0);
