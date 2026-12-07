import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export type WatermarkPosition = "BOTTOM_RIGHT" | "BOTTOM_LEFT" | "CENTER" | "TOP_RIGHT" | "TOP_LEFT";

export interface WatermarkSettings {
  enabled: boolean;
  position: WatermarkPosition;
  /** watermark width as a fraction of the photograph width (0.03–0.6) */
  scale: number;
  /** 0.05–1 */
  opacity: number;
  /** margins as a fraction of the photograph's shorter side */
  marginX: number;
  marginY: number;
  /** add a soft dark shadow behind the mark on bright areas (keeps original colours) */
  adaptiveContrast: boolean;
}

export type WatermarkOverride = Partial<Omit<WatermarkSettings, "enabled" | "adaptiveContrast">>;

export const DEFAULT_WATERMARK: WatermarkSettings = {
  enabled: true,
  position: "BOTTOM_RIGHT",
  scale: 0.12,
  opacity: 0.65,
  marginX: 0.025,
  marginY: 0.025,
  adaptiveContrast: true,
};

const POSITIONS: WatermarkPosition[] = ["BOTTOM_RIGHT", "BOTTOM_LEFT", "CENTER", "TOP_RIGHT", "TOP_LEFT"];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function normalizeSettings(s: Partial<WatermarkSettings>, base: WatermarkSettings = DEFAULT_WATERMARK): WatermarkSettings {
  const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
  return {
    enabled: typeof s.enabled === "boolean" ? s.enabled : base.enabled,
    position: POSITIONS.includes(s.position as WatermarkPosition) ? (s.position as WatermarkPosition) : base.position,
    scale: clamp(num(s.scale, base.scale), 0.03, 0.6),
    opacity: clamp(num(s.opacity, base.opacity), 0.05, 1),
    marginX: clamp(num(s.marginX, base.marginX), 0, 0.25),
    marginY: clamp(num(s.marginY, base.marginY), 0, 0.25),
    adaptiveContrast: typeof s.adaptiveContrast === "boolean" ? s.adaptiveContrast : base.adaptiveContrast,
  };
}

export function mergeOverride(global: WatermarkSettings, override: unknown): WatermarkSettings {
  if (!override || typeof override !== "object") return global;
  return normalizeSettings({ ...global, ...(override as WatermarkOverride), enabled: global.enabled, adaptiveContrast: global.adaptiveContrast }, global);
}

const WM_DERIVED = path.join(process.cwd(), "brand/derived/watermark-trimmed.png");
const WM_SOURCE = path.join(process.cwd(), "brand/source/1000027486.png");

let cached: { buf: Buffer; hash: string } | null = null;

/** The official watermark (derived copy with transparent padding trimmed; original untouched). */
export async function loadWatermark(): Promise<{ buf: Buffer; hash: string }> {
  if (cached) return cached;
  let buf: Buffer;
  if (fs.existsSync(WM_DERIVED)) buf = fs.readFileSync(WM_DERIVED);
  else buf = await sharp(fs.readFileSync(WM_SOURCE)).trim({ threshold: 1 }).png().toBuffer();
  cached = { buf, hash: crypto.createHash("sha256").update(buf).digest("hex").slice(0, 16) };
  return cached;
}

export async function settingsSignature(s: WatermarkSettings, watermarkOn: boolean): Promise<string> {
  const { hash } = await loadWatermark();
  const payload = watermarkOn ? JSON.stringify({ ...s, wm: hash }) : "none";
  return crypto.createHash("sha256").update(payload).digest("hex").slice(0, 24);
}

/**
 * Composites the official watermark onto an image buffer of known size.
 * `base` must be the clean (never-watermarked) image at its final output size.
 */
export async function compositeWatermark(base: Buffer, width: number, height: number, s: WatermarkSettings): Promise<Buffer> {
  const { buf } = await loadWatermark();
  const short = Math.min(width, height);
  const wmW = Math.max(24, Math.round(width * s.scale));
  const wmResized = await sharp(buf).resize({ width: wmW }).ensureAlpha().png().toBuffer({ resolveWithObject: true });
  let wmH = wmResized.info.height;
  let wmInput = wmResized.data;
  let finalW = wmW;
  // never let the mark exceed the image (e.g. very wide panoramas with large scale)
  if (wmH > height * 0.9) {
    const r = await sharp(buf).resize({ height: Math.round(height * 0.9) }).ensureAlpha().png().toBuffer({ resolveWithObject: true });
    wmInput = r.data; wmH = r.info.height; finalW = r.info.width;
  }
  // apply opacity by multiplying the alpha channel
  const alphaMask = Buffer.from([255, 255, 255, Math.round(255 * s.opacity)]);
  const wm = await sharp(wmInput)
    .composite([{ input: alphaMask, raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: "dest-in" }])
    .png()
    .toBuffer();

  const mX = Math.round(short * s.marginX);
  const mY = Math.round(short * s.marginY);
  let left: number, top: number;
  switch (s.position) {
    case "BOTTOM_LEFT": left = mX; top = height - wmH - mY; break;
    case "TOP_LEFT": left = mX; top = mY; break;
    case "TOP_RIGHT": left = width - finalW - mX; top = mY; break;
    case "CENTER": left = Math.round((width - finalW) / 2); top = Math.round((height - wmH) / 2); break;
    default: left = width - finalW - mX; top = height - wmH - mY;
  }
  left = clamp(left, 0, Math.max(0, width - finalW));
  top = clamp(top, 0, Math.max(0, height - wmH));

  const layers: sharp.OverlayOptions[] = [];
  if (s.adaptiveContrast) {
    // measure brightness under the mark
    const stats = await sharp(base).extract({ left, top, width: finalW, height: wmH }).greyscale().stats();
    const mean = stats.channels[0].mean / 255;
    if (mean > 0.45) {
      const strength = clamp((mean - 0.45) / 0.35, 0, 1) * 0.75 * Math.max(s.opacity, 0.5) + 0.15;
      const pad = Math.round(finalW * 0.08);
      const shadowAlpha = await sharp(wmInput).extractChannel(3).toBuffer();
      const joined = await sharp({ create: { width: finalW, height: wmH, channels: 3, background: { r: 8, g: 7, b: 6 } } })
        .joinChannel(shadowAlpha)
        .png()
        .toBuffer();
      const blurred = await sharp(joined)
        .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .blur(Math.max(1, finalW * 0.018))
        .png()
        .toBuffer();
      const shadow = await sharp(blurred)
        .composite([{ input: Buffer.from([255, 255, 255, Math.round(255 * clamp(strength, 0, 0.85))]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: "dest-in" }])
        .png()
        .toBuffer();
      // crop the padded shadow to the image bounds
      let sl = left - pad, st = top - pad;
      const sw = finalW + pad * 2, sh = wmH + pad * 2;
      let cropL = 0, cropT = 0;
      if (sl < 0) { cropL = -sl; sl = 0; }
      if (st < 0) { cropT = -st; st = 0; }
      const cw = Math.min(sw - cropL, width - sl);
      const chh = Math.min(sh - cropT, height - st);
      if (cw > 0 && chh > 0) {
        const s2 = await sharp(shadow).extract({ left: cropL, top: cropT, width: cw, height: chh }).png().toBuffer();
        layers.push({ input: s2, left: sl, top: st });
      }
    }
  }
  layers.push({ input: wm, left, top });
  return sharp(base).composite(layers).toBuffer();
}
