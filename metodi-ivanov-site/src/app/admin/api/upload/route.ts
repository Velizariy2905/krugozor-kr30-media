import { getSessionUser, sameOrigin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ingestPhoto, MAX_UPLOAD_BYTES, UploadError } from "@/lib/image-pipeline";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { toPublicImage } from "@/lib/queries";

export const runtime = "nodejs";
export const maxDuration = 120;

/** One file per request (the client uploads batches sequentially with progress). */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Неоторизиран достъп" }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: "Невалиден произход на заявката" }, { status: 403 });
  if (!rateLimit(`upload:${user.id}`, 300, 60 * 60_000).ok) return Response.json({ error: "Твърде много качвания. Изчакайте малко." }, { status: 429 });
  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_UPLOAD_BYTES + 1024 * 1024) return Response.json({ error: "Файлът е твърде голям (макс. 40 MB)." }, { status: 413 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "Невалидна заявка" }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Липсва файл" }, { status: 400 });
  const purpose = form.get("purpose") === "SITE" ? "SITE" : "PORTFOLIO";
  const projectId = typeof form.get("projectId") === "string" ? String(form.get("projectId")) : "";
  if (purpose === "PORTFOLIO" && projectId) {
    const exists = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
    if (!exists) return Response.json({ error: "Проектът не съществува" }, { status: 400 });
  }
  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const photo = await ingestPhoto({
      buffer: buf,
      originalName: file.name,
      projectId: purpose === "PORTFOLIO" ? projectId || null : null,
      purpose,
    });
    await audit(user.id, "photo.upload", "Photograph", photo.id, { name: photo.originalName, status: photo.status });
    const full = await prisma.photograph.findUniqueOrThrow({ where: { id: photo.id }, include: { derivatives: true } });
    const pub = toPublicImage(full);
    // never return private storage keys
    return Response.json({
      id: photo.id,
      status: photo.status,
      error: photo.errorMessage,
      thumb: pub ? pub.srcSet.split(", ")[0].split(" ")[0] : null,
      width: photo.width,
      height: photo.height,
    }, { status: photo.status === "READY" ? 201 : 422 });
  } catch (e) {
    if (e instanceof UploadError) return Response.json({ error: e.message }, { status: 415 });
    console.error("upload failed", e);
    return Response.json({ error: "Грешка при обработката на файла." }, { status: 500 });
  }
}
