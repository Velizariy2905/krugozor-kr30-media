/**
 * Watermark engine + media pipeline tests (T12–T18, T20). Requires DATABASE_URL (uses a test storage dir).
 * Run: npm run test:unit
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "mi-test-"));
process.env.STORAGE_DIR = TMP;

// eslint-disable-next-line @typescript-eslint/no-require-imports
const sharp = require("sharp") as typeof import("sharp");

async function load() {
  const wm = await import("../../src/lib/watermark");
  const pipe = await import("../../src/lib/image-pipeline");
  const storage = await import("../../src/lib/storage");
  const { prisma } = await import("../../src/lib/db");
  return { ...wm, ...pipe, ...storage, prisma };
}

async function solid(color: string, w = 1600, h = 1066, fmt: "png" | "jpeg" = "png") {
  const s = sharp({ create: { width: w, height: h, channels: 3, background: color } });
  return fmt === "png" ? s.png().toBuffer() : s.jpeg({ quality: 92 }).toBuffer();
}

/** mean absolute RGB difference inside a region */
async function regionDiff(a: Buffer, b: Buffer, r: { left: number; top: number; width: number; height: number }) {
  const [x, y] = await Promise.all([
    sharp(a).removeAlpha().extract(r).raw().toBuffer(),
    sharp(b).removeAlpha().extract(r).raw().toBuffer(),
  ]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d += Math.abs(x[i] - y[i]);
  return d / x.length;
}

const createdIds: string[] = [];
after(async () => {
  const { prisma, deletePhotoFiles } = await load();
  for (const id of createdIds) {
    await deletePhotoFiles(id);
    await prisma.photograph.delete({ where: { id } }).catch(() => {});
  }
  await prisma.$disconnect();
  fs.rmSync(TMP, { recursive: true, force: true });
});

test("T20: file-signature validation rejects non-images, HEIC and tiny images", async () => {
  const { validateUpload, sniffImage } = await load();
  await assert.rejects(validateUpload(Buffer.from("this is not an image at all, just text")), /Неподдържан/);
  const fakeHeic = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic"), Buffer.alloc(32)]);
  assert.equal(sniffImage(fakeHeic)?.mime, "image/heic");
  await assert.rejects(validateUpload(fakeHeic), /HEIC/);
  await assert.rejects(validateUpload(await solid("#888", 200, 150)), /Минималният размер/);
  const truncated = (await solid("#888", 800, 600, "jpeg")).subarray(0, 300);
  await assert.rejects(validateUpload(truncated));
  const ok = await validateUpload(await solid("#888", 800, 600, "jpeg"));
  assert.equal(ok.mime, "image/jpeg");
});

test("T13/T14: watermark is visible on light and dark photographs", async () => {
  const { compositeWatermark, DEFAULT_WATERMARK } = await load();
  for (const color of ["#f4f1ea", "#0e0e10", "#7a6a55"]) {
    const base = await solid(color);
    const out = await compositeWatermark(base, 1600, 1066, DEFAULT_WATERMARK);
    const wmW = Math.round(1600 * 0.12);
    const corner = { left: 1600 - wmW - 30, top: 1066 - wmW - 30, width: wmW, height: wmW };
    const d = await regionDiff(base, out, corner);
    assert.ok(d > 8, `watermark not visible enough on ${color} (mean diff ${d.toFixed(2)})`);
    const untouched = await regionDiff(base, out, { left: 0, top: 0, width: 400, height: 300 });
    assert.equal(untouched, 0, "top-left region must stay untouched");
  }
});

test("T18: position and opacity settings are honoured", async () => {
  const { compositeWatermark, DEFAULT_WATERMARK } = await load();
  const base = await solid("#3a3a3e");
  const bl = await compositeWatermark(base, 1600, 1066, { ...DEFAULT_WATERMARK, position: "BOTTOM_LEFT" });
  const left = { left: 30, top: 1066 - 240, width: 200, height: 200 };
  const right = { left: 1600 - 230, top: 1066 - 240, width: 200, height: 200 };
  assert.ok((await regionDiff(base, bl, left)) > 5);
  assert.equal(await regionDiff(base, bl, right), 0);
  const lo = await compositeWatermark(base, 1600, 1066, { ...DEFAULT_WATERMARK, opacity: 0.2, adaptiveContrast: false });
  const hi = await compositeWatermark(base, 1600, 1066, { ...DEFAULT_WATERMARK, opacity: 1, adaptiveContrast: false });
  assert.ok((await regionDiff(base, hi, right)) > (await regionDiff(base, lo, right)) * 2, "higher opacity must be stronger");
});

test("T12/T15/T17: pipeline watermarks derivatives, keeps original untouched, regeneration never stacks", async () => {
  const { ingestPhoto, processPhoto, prisma, getObject, resolveKey } = await load();
  const original = await solid("#d8d2c6", 2000, 1333, "jpeg");
  const sha = crypto.createHash("sha256").update(original).digest("hex");
  const photo = await ingestPhoto({ buffer: original, originalName: "test.jpg" });
  createdIds.push(photo.id);
  assert.equal(photo.status, "READY");
  assert.equal(photo.sha256, sha);

  // original stored byte-for-byte in PRIVATE storage, not under the public root
  const stored = await getObject("private", photo.originalKey);
  assert.equal(crypto.createHash("sha256").update(stored).digest("hex"), sha);
  assert.ok(!resolveKey("private", photo.originalKey).startsWith(path.join(TMP, "public")));
  assert.throws(() => resolveKey("public", `../private/${photo.originalKey}`));

  const d1 = await prisma.imageDerivative.findMany({ where: { photographId: photo.id }, orderBy: { width: "asc" } });
  assert.deepEqual(d1.filter((d) => d.format === "webp").map((d) => d.width), [480, 768, 1200, 1920]);
  assert.ok(d1.every((d) => d.watermarked && d.width <= 2000), "all derivatives watermarked, never upscaled");
  const pub1 = await getObject("public", d1.find((d) => d.width === 1200 && d.format === "webp")!.key);
  const clean = await sharp(original).resize(1200).png().toBuffer();
  const meta = await sharp(pub1).metadata();
  assert.equal(meta.exif, undefined, "no EXIF in public derivative");
  const corner = { left: 1200 - 200, top: meta.height! - 200, width: 180, height: 180 };
  assert.ok((await regionDiff(clean, pub1, corner)) > 5, "public derivative carries the watermark");

  // regenerate twice: output must be identical (rebuilt from original, no double watermark)
  await processPhoto(photo.id);
  await processPhoto(photo.id);
  const d3 = await prisma.imageDerivative.findMany({ where: { photographId: photo.id, width: 1200, format: "webp" } });
  assert.equal(d3.length, 1);
  assert.equal(d3[0].version, 3);
  const pub3 = await getObject("public", d3[0].key);
  assert.equal(await regionDiff(pub1, pub3, corner), 0, "regeneration must not stack watermarks");
  // superseded files removed
  await assert.rejects(getObject("public", d1[0].key));
  // original still untouched
  const stored2 = await getObject("private", photo.originalKey);
  assert.equal(crypto.createHash("sha256").update(stored2).digest("hex"), sha);
});

test("EXIF orientation is normalised and GPS is not published", async () => {
  const { ingestPhoto, prisma, getObject } = await load();
  // 1200x800 stored, orientation 6 => displayed 800x1200
  const buf = await sharp({ create: { width: 1200, height: 800, channels: 3, background: "#556" } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const photo = await ingestPhoto({ buffer: buf, originalName: "rot.jpg" });
  createdIds.push(photo.id);
  assert.equal(photo.width, 800);
  assert.equal(photo.height, 1200);
  const d = await prisma.imageDerivative.findFirstOrThrow({ where: { photographId: photo.id, format: "webp", width: 768 } });
  const m = await sharp(await getObject("public", d.key)).metadata();
  assert.ok(m.height! > m.width!, "portrait after orientation normalisation");
  assert.equal(m.exif, undefined);
});
