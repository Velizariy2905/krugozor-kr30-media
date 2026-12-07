import { getObject, statObject } from "@/lib/storage";

/**
 * Serves ONLY the public (watermarked) derivative area. Originals live in a separate private area
 * that this route cannot reach (keys are resolved against the public root only).
 */
const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", avif: "image/avif" };

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const k = key.join("/");
  const ext = k.split(".").pop()?.toLowerCase() || "";
  if (!TYPES[ext]) return new Response("Not found", { status: 404 });
  let st;
  try {
    st = await statObject("public", k);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  if (!st || !st.isFile()) return new Response("Not found", { status: 404 });
  const body = await getObject("public", k);
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": TYPES[ext],
      "Content-Length": String(body.length),
      // file names are versioned (v{n}-{width}), so they can be cached forever
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
    },
  });
}
