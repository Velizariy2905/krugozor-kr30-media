/**
 * Builds DERIVED brand assets from the untouched originals in brand/source/.
 * The originals are never modified. Outputs:
 *   brand/derived/watermark-trimmed.png  – watermark with transparent padding removed (alpha preserved)
 *   public/brand/logo-dark.png            – transparent logo variant for dark backgrounds
 *   public/brand/monogram-dark.png        – MI monogram only (header)
 *   public/brand/watermark-mark.png       – web-size copy of the watermark artwork (hero placeholder art)
 *   public/brand/og-default.jpg, favicon assets
 *
 * Dark-background logo: alpha is derived from the distance to the paper white; neutral (black) ink is
 * mapped to ivory #F5F1E8 while gold/coloured ink keeps its original hue. This is a selective
 * recolour of the neutral ink only – the image is NOT inverted. Owner approval is still required.
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "brand/source");
const OUT_PRIV = path.join(ROOT, "brand/derived");
const OUT_PUB = path.join(ROOT, "public/brand");
fs.mkdirSync(OUT_PRIV, { recursive: true });
fs.mkdirSync(OUT_PUB, { recursive: true });

function bboxFromAlpha(data: Buffer, w: number, h: number, ch: number, thr: number) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * ch + (ch - 1)] > thr) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

async function watermark() {
  const src = path.join(SRC, "1000027486.png");
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const bb = bboxFromAlpha(data, info.width, info.height, 4, 6);
  const pad = 4;
  const box = {
    left: Math.max(0, bb.left - pad), top: Math.max(0, bb.top - pad),
    width: Math.min(info.width - Math.max(0, bb.left - pad), bb.width + pad * 2),
    height: Math.min(info.height - Math.max(0, bb.top - pad), bb.height + pad * 2),
  };
  await sharp(src).extract(box).png({ compressionLevel: 9 }).toFile(path.join(OUT_PRIV, "watermark-trimmed.png"));
  await sharp(src).extract(box).resize({ width: 640 }).png({ compressionLevel: 9 }).toFile(path.join(OUT_PUB, "watermark-mark.png"));
  await sharp(src).extract(box).resize({ width: 640 }).webp({ quality: 78, alphaQuality: 80 }).toFile(path.join(OUT_PUB, "watermark-mark.webp"));
  await sharp(src).extract(box).resize({ width: 420 }).webp({ quality: 78, alphaQuality: 80 }).toFile(path.join(OUT_PUB, "watermark-mark-420.webp"));
  console.log("watermark source", info.width, info.height, "-> trimmed", box);
}

async function logoDark() {
  const src = path.join(SRC, "1000027487.png");
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const out = Buffer.alloc(w * h * 4);
  const IVORY = [245, 241, 232];
  const FLOOR = 50, FULL = 150; // ink strength range (255 - min channel)
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    const mn = Math.min(r, g, b), mx = Math.max(r, g, b);
    const ink = 255 - mn;
    let a = (ink - FLOOR) / (FULL - FLOOR);
    a = Math.max(0, Math.min(1, a));
    // un-premultiply against white paper
    const un = (c: number) => (a > 0.01 ? Math.max(0, Math.min(255, (c - (1 - a) * 255) / a)) : 0);
    const ur = un(r), ug = un(g), ub = un(b);
    const sat = mx > 0 ? (mx - mn) / mx : 0;
    // neutral weight: 1 for black/grey ink, 0 for saturated gold
    const neutral = Math.max(0, Math.min(1, 1 - (sat - 0.18) / 0.22));
    const lum = (ur * 0.299 + ug * 0.587 + ub * 0.114) / 255; // 0 = black ink
    // neutral ink -> ivory (darker ink = brighter ivory); slight texture retained
    const iv = (k: number) => IVORY[k] * (0.82 + 0.18 * (1 - lum));
    out[i * 4] = Math.round(neutral * iv(0) + (1 - neutral) * ur);
    out[i * 4 + 1] = Math.round(neutral * iv(1) + (1 - neutral) * ug);
    out[i * 4 + 2] = Math.round(neutral * iv(2) + (1 - neutral) * ub);
    out[i * 4 + 3] = Math.round(a * 255);
  }
  const raw = { raw: { width: w, height: h, channels: 4 as const } };
  const bb = bboxFromAlpha(out, w, h, 4, 40);
  const full = sharp(out, raw).extract(bb);
  await full.clone().png({ compressionLevel: 9 }).toFile(path.join(OUT_PRIV, "logo-dark-full.png"));
  await full.clone().resize({ width: 900 }).png({ compressionLevel: 9 }).toFile(path.join(OUT_PUB, "logo-dark.png"));
  // monogram = left part of the artwork (circle + MI) – everything left of the wordmark
  const splitX = Math.round(w * 0.485);
  const monoSrc = await sharp(out, raw).extract({ left: 0, top: 0, width: splitX, height: h }).raw().toBuffer();
  const mb = bboxFromAlpha(monoSrc, splitX, h, 4, 40);
  await sharp(monoSrc, { raw: { width: splitX, height: h, channels: 4 } }).extract(mb).resize({ height: 220 })
    .png({ compressionLevel: 9 }).toFile(path.join(OUT_PUB, "monogram-dark.png"));
  // wordmark (right part)
  const wordW = w - splitX;
  const wordSrc = await sharp(out, raw).extract({ left: splitX, top: 0, width: wordW, height: h }).raw().toBuffer();
  const wb = bboxFromAlpha(wordSrc, wordW, h, 4, 60);
  await sharp(wordSrc, { raw: { width: wordW, height: h, channels: 4 } }).extract(wb).resize({ height: 200 })
    .png({ compressionLevel: 9 }).toFile(path.join(OUT_PUB, "wordmark-dark.png"));
  console.log("logo", w, h, "bbox", bb, "mono", mb, "word", wb);

  // favicon / app icon from monogram on brand black
  const mono = await sharp(path.join(OUT_PUB, "monogram-dark.png")).resize({ width: 400, height: 400, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  const icon = sharp({ create: { width: 512, height: 512, channels: 4, background: "#0C0C0E" } }).composite([{ input: mono, gravity: "center" }]);
  const iconBuf = await icon.png().toBuffer();
  await sharp(iconBuf).toFile(path.join(ROOT, "src/app/icon.png"));
  await sharp(iconBuf).resize(180).png().toFile(path.join(ROOT, "src/app/apple-icon.png"));

  // default social image 1200x630
  const logo = await sharp(path.join(OUT_PRIV, "logo-dark-full.png")).resize({ width: 900 }).toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 4, background: "#0C0C0E" } })
    .composite([{ input: logo, gravity: "center" }]).jpeg({ quality: 88 }).toFile(path.join(OUT_PUB, "og-default.jpg"));
}

(async () => {
  fs.mkdirSync(path.join(ROOT, "src/app"), { recursive: true });
  await watermark();
  await logoDark();
})();
