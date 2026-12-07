import sharp from "sharp";
import crypto from "node:crypto";
import { prisma } from "./db";
import { putObject, getObject, deleteObject } from "./storage";
import {
  compositeWatermark, mergeOverride, normalizeSettings, settingsSignature,
  type WatermarkSettings,
} from "./watermark";
import type { PhotoPurpose, Prisma } from "@prisma/client";

export const MAX_UPLOAD_BYTES = 40 * 1024 * 1024; // 40 MB
export const MAX_INPUT_PIXELS = 120_000_000; // decompression-bomb guard (~120 MP)
export const MIN_DIMENSION = 320;
export const DERIVATIVE_WIDTHS = [480, 768, 1200, 1920, 2560];
const WEBP_QUALITY = 82;

sharp.cache(false);
sharp.concurrency(2);

export class UploadError extends Error {}

type Sniffed = { mime: "image/jpeg" | "image/png" | "image/webp" | "image/heic"; ext: string };

/** File-signature (magic byte) detection. The client-declared MIME type is never trusted. */
export function sniffImage(buf: Buffer): Sniffed | null {
  if (buf.length < 16) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
  if (buf.toString("ascii", 4, 8) === "ftyp") {
    const brand = buf.toString("ascii", 8, 12);
    if (["heic", "heix", "heim", "heis", "mif1", "msf1", "hevc"].includes(brand)) return { mime: "image/heic", ext: "heic" };
  }
  return null;
}

export function heicSupported(): boolean {
  const f = (sharp.format as unknown as Record<string, { input?: { buffer?: boolean } }>).heif;
  return Boolean(f?.input?.buffer) && process.env.ENABLE_HEIC === "true";
}

export async function validateUpload(buf: Buffer) {
  if (buf.length === 0) throw new UploadError("Файлът е празен.");
  if (buf.length > MAX_UPLOAD_BYTES) throw new UploadError(`Файлът е по-голям от ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`);
  const sniff = sniffImage(buf);
  if (!sniff) throw new UploadError("Неподдържан формат. Разрешени са JPEG, PNG и WebP.");
  if (sniff.mime === "image/heic" && !heicSupported()) {
    throw new UploadError("HEIC не се поддържа на този сървър. Моля, експортирайте снимката като JPEG.");
  }
  let meta: sharp.Metadata;
  try {
    meta = await sharp(buf, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" }).metadata();
  } catch {
    throw new UploadError("Файлът не може да бъде прочетен като изображение или е повреден.");
  }
  if (!meta.width || !meta.height) throw new UploadError("Липсват размери на изображението.");
  if (meta.width * meta.height > MAX_INPUT_PIXELS) throw new UploadError("Изображението е твърде голямо (над 120 мегапиксела).");
  // full decode: rejects truncated/corrupt files whose header alone looks valid
  try {
    await sharp(buf, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "truncated" }).resize(32, 32, { fit: "inside" }).raw().toBuffer();
  } catch {
    throw new UploadError("Файлът е непълен или повреден.");
  }
  const rotated = (meta.orientation ?? 1) >= 5;
  const width = rotated ? meta.height : meta.width;
  const height = rotated ? meta.width : meta.height;
  if (Math.min(width, height) < MIN_DIMENSION) throw new UploadError(`Минималният размер е ${MIN_DIMENSION} px по късата страна.`);
  return { ...sniff, width, height };
}

export async function getGlobalWatermark(): Promise<WatermarkSettings> {
  const row = await prisma.watermarkConfiguration.upsert({ where: { id: "global" }, update: {}, create: { id: "global" } });
  return normalizeSettings(row);
}

export function safeOriginalName(name: string) {
  return (name || "image").replace(/[^\p{L}\p{N}._\- ]/gu, "_").slice(0, 120);
}

/** Stores the untouched original privately, creates the record and generates public derivatives. */
export async function ingestPhoto(opts: {
  buffer: Buffer;
  originalName: string;
  projectId?: string | null;
  purpose?: PhotoPurpose;
  alt?: string;
  title?: string;
  isDemo?: boolean;
}) {
  const v = await validateUpload(opts.buffer);
  const sha256 = crypto.createHash("sha256").update(opts.buffer).digest("hex");
  const id = crypto.randomUUID();
  const originalKey = `originals/${id}.${v.ext}`;
  await putObject("private", originalKey, opts.buffer);
  const purpose = opts.purpose ?? "PORTFOLIO";
  const maxOrder = opts.projectId
    ? (await prisma.photograph.aggregate({ where: { projectId: opts.projectId }, _max: { order: true } }))._max.order ?? -1
    : -1;
  const photo = await prisma.photograph.create({
    data: {
      id,
      purpose,
      projectId: opts.projectId ?? null,
      originalKey,
      originalName: safeOriginalName(opts.originalName),
      mimeType: v.mime,
      sizeBytes: opts.buffer.length,
      sha256,
      width: v.width,
      height: v.height,
      alt: opts.alt ?? "",
      title: opts.title ?? null,
      order: maxOrder + 1,
      status: "PROCESSING",
      // site images (hero/portrait) are not watermarked by default; portfolio images always are
      watermarkEnabled: purpose === "PORTFOLIO",
      isDemo: opts.isDemo ?? false,
    },
  });
  await processPhoto(photo.id);
  return prisma.photograph.findUniqueOrThrow({ where: { id: photo.id } });
}

/**
 * (Re)generates public derivatives for a photograph. Always starts from the private original,
 * so a watermark can never be applied twice. On failure the photo is marked FAILED and the
 * previous public derivatives (if any) stay untouched.
 */
export async function processPhoto(photoId: string, globalSettings?: WatermarkSettings) {
  const photo = await prisma.photograph.findUniqueOrThrow({ where: { id: photoId }, include: { derivatives: true } });
  const global = globalSettings ?? (await getGlobalWatermark());
  const settings = mergeOverride(global, photo.watermarkOverride);
  const watermarkOn = global.enabled && photo.watermarkEnabled;
  const version = photo.derivativeVersion + 1;
  const created: { key: string }[] = [];
  try {
    await prisma.photograph.update({ where: { id: photoId }, data: { status: "PROCESSING", errorMessage: null } });
    const original = await getObject("private", photo.originalKey);
    // orientation normalised; output carries no EXIF/GPS (sharp strips metadata unless asked)
    const oriented = await sharp(original, { limitInputPixels: MAX_INPUT_PIXELS }).rotate().toColourspace("srgb").png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
    const W = oriented.info.width;
    const widths = DERIVATIVE_WIDTHS.filter((w) => w <= W);
    if (widths.length === 0) widths.push(W);
    else if (W < 2560 && W > widths[widths.length - 1] * 1.15) widths.push(W); // native size, never upscaled
    const records: Prisma.ImageDerivativeCreateManyInput[] = [];

    async function render(w: number) {
      const resized = await sharp(oriented.data).resize({ width: w, withoutEnlargement: true }).png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
      const { width, height } = resized.info;
      const composed = watermarkOn ? await compositeWatermark(resized.data, width, height, settings) : resized.data;
      return { composed, width, height };
    }

    for (const w of widths) {
      const { composed, width, height } = await render(w);
      const out = await sharp(composed).webp({ quality: WEBP_QUALITY, effort: 4 }).toBuffer();
      const key = `p/${photo.id}/v${version}-${width}.webp`;
      await putObject("public", key, out);
      created.push({ key });
      records.push({ photographId: photo.id, width, height, format: "webp", key, sizeBytes: out.length, version, watermarked: watermarkOn });
    }
    // JPEG for social sharing (Open Graph) – max 1200 px wide
    const ogW = widths.filter((w) => w <= 1200).pop() ?? widths[0];
    {
      const { composed, width, height } = await render(ogW);
      const out = await sharp(composed).flatten({ background: "#0C0C0E" }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
      const key = `p/${photo.id}/v${version}-${width}.jpg`;
      await putObject("public", key, out);
      created.push({ key });
      records.push({ photographId: photo.id, width, height, format: "jpeg", key, sizeBytes: out.length, version, watermarked: watermarkOn });
    }

    const signature = await settingsSignature(settings, watermarkOn);
    await prisma.$transaction([
      prisma.imageDerivative.deleteMany({ where: { photographId: photo.id } }),
      prisma.imageDerivative.createMany({ data: records }),
      prisma.photograph.update({
        where: { id: photo.id },
        data: { status: "READY", derivativeVersion: version, derivativeSignature: signature, errorMessage: null, width: W, height: oriented.info.height },
      }),
    ]);
    // remove superseded public files (cache-busting: new versions get new URLs)
    for (const d of photo.derivatives) await deleteObject("public", d.key);
    return { ok: true as const, version };
  } catch (e) {
    for (const c of created) await deleteObject("public", c.key);
    const msg = e instanceof Error ? e.message : String(e);
    await prisma.photograph.update({
      where: { id: photoId },
      // keep READY if an older valid version is still published; the error is shown either way
      data: { status: photo.derivatives.length ? "READY" : "FAILED", errorMessage: `Обработката неуспешна: ${msg}`.slice(0, 500) },
    });
    return { ok: false as const, error: msg };
  }
}

/** Renders a single preview (not stored) for the admin live preview. */
export async function renderPreview(photoId: string | null, settings: WatermarkSettings, width = 1200): Promise<Buffer> {
  let base: Buffer;
  if (photoId) {
    const photo = await prisma.photograph.findUniqueOrThrow({ where: { id: photoId } });
    const original = await getObject("private", photo.originalKey);
    base = await sharp(original, { limitInputPixels: MAX_INPUT_PIXELS }).rotate().resize({ width, withoutEnlargement: true }).png({ compressionLevel: 1 }).toBuffer();
  } else {
    base = await sharp({ create: { width, height: Math.round(width * 0.66), channels: 3, background: "#6b6f75" } }).png().toBuffer();
  }
  const meta = await sharp(base).metadata();
  const composed = settings.enabled ? await compositeWatermark(base, meta.width!, meta.height!, settings) : base;
  return sharp(composed).webp({ quality: 80 }).toBuffer();
}

export async function deletePhotoFiles(photoId: string) {
  const photo = await prisma.photograph.findUnique({ where: { id: photoId }, include: { derivatives: true } });
  if (!photo) return;
  for (const d of photo.derivatives) await deleteObject("public", d.key);
  await deleteObject("private", photo.originalKey);
}
