import { getSessionUser, sameOrigin } from "@/lib/auth";
import { renderPreview } from "@/lib/image-pipeline";
import { normalizeSettings } from "@/lib/watermark";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** Live preview: renders (but never stores) a watermarked image from the private original. */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!sameOrigin(req)) return new Response("Forbidden", { status: 403 });
  if (!rateLimit(`preview:${user.id}`, 240, 60_000).ok) return new Response("Too many requests", { status: 429 });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const s = normalizeSettings({
    enabled: body.enabled !== false,
    position: body.position as never,
    scale: Number(body.scale) / 100,
    opacity: Number(body.opacity) / 100,
    marginX: Number(body.marginX) / 100,
    marginY: Number(body.marginY) / 100,
    adaptiveContrast: body.adaptiveContrast !== false,
  });
  const photoId = typeof body.photoId === "string" && body.photoId ? body.photoId : null;
  try {
    const img = await renderPreview(photoId, s, 1000);
    return new Response(new Uint8Array(img), { headers: { "Content-Type": "image/webp", "Cache-Control": "no-store" } });
  } catch {
    return new Response("Preview failed", { status: 500 });
  }
}
