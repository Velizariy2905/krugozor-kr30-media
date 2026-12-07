import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getObject } from "@/lib/storage";
import { audit } from "@/lib/audit";

/** Authenticated download of the untouched original. Never cached, never public. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const photo = await prisma.photograph.findUnique({ where: { id } });
  if (!photo) return new Response("Not found", { status: 404 });
  const buf = await getObject("private", photo.originalKey);
  await audit(user.id, "photo.download_original", "Photograph", id);
  const ascii = photo.originalName.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": photo.mimeType,
      "Content-Length": String(buf.length),
      "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(photo.originalName)}`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
