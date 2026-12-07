"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type InquiryStatus, type PublicationStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/slug";
import { deletePhotoFiles, getGlobalWatermark, processPhoto } from "@/lib/image-pipeline";
import { normalizeSettings, settingsSignature, mergeOverride, type WatermarkOverride } from "@/lib/watermark";
import { getContent, saveContentSection, type SiteContent } from "@/lib/settings";
import { hashPassword, verifyPassword } from "@/lib/password";

/* ---------- helpers ---------- */
const str = (fd: FormData, k: string, max = 500) =>
  String(fd.get(k) ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
const int = (fd: FormData, k: string, d = 0) => {
  const n = parseInt(String(fd.get(k) ?? ""), 10);
  return Number.isFinite(n) ? n : d;
};
const num = (fd: FormData, k: string) => {
  const n = parseFloat(String(fd.get(k) ?? ""));
  return Number.isFinite(n) ? n : undefined;
};
function refresh(...paths: string[]) {
  revalidatePath("/", "layout");
  paths.forEach((p) => revalidatePath(p));
}
async function uniqueSlug(model: "project" | "category", base: string, excludeId?: string) {
  const root = slugify(base);
  let slug = root;
  for (let i = 2; i < 200; i++) {
    const hit = model === "project"
      ? await prisma.project.findUnique({ where: { slug } })
      : await prisma.category.findUnique({ where: { slug } });
    if (!hit || hit.id === excludeId) return slug;
    slug = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}
function isSafeUrl(u: string) {
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/* ---------- projects ---------- */
export async function createProject(fd: FormData) {
  const user = await requireAdmin();
  const title = str(fd, "title", 160) || "Нов проект";
  const max = (await prisma.project.aggregate({ _max: { order: true } }))._max.order ?? -1;
  const p = await prisma.project.create({
    data: { title, slug: await uniqueSlug("project", title), status: "DRAFT", order: max + 1, categoryId: str(fd, "categoryId", 40) || null },
  });
  await audit(user.id, "project.create", "Project", p.id, { title });
  redirect(`/admin/projects/${p.id}`);
}

export async function updateProject(id: string, fd: FormData) {
  const user = await requireAdmin();
  const title = str(fd, "title", 160);
  if (!title) return;
  const slugIn = str(fd, "slug", 90);
  const slug = await uniqueSlug("project", slugIn || title, id);
  await prisma.project.update({
    where: { id },
    data: {
      title,
      slug,
      description: str(fd, "description", 5000) || null,
      categoryId: str(fd, "categoryId", 40) || null,
      featured: bool(fd, "featured"),
      order: int(fd, "order"),
      seoTitle: str(fd, "seoTitle", 160) || null,
      seoDescription: str(fd, "seoDescription", 300) || null,
    },
  });
  await audit(user.id, "project.update", "Project", id, { title, slug });
  refresh("/admin/projects");
}

export async function setProjectStatus(id: string, status: PublicationStatus) {
  const user = await requireAdmin();
  if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(status)) return;
  const p = await prisma.project.findUniqueOrThrow({ where: { id } });
  await prisma.project.update({
    where: { id },
    data: { status, publishedAt: status === "PUBLISHED" ? p.publishedAt ?? new Date() : p.publishedAt, isDemo: p.isDemo },
  });
  await audit(user.id, `project.${status.toLowerCase()}`, "Project", id);
  refresh("/admin/projects", `/admin/projects/${id}`);
}

export async function toggleFeatured(id: string) {
  const user = await requireAdmin();
  const p = await prisma.project.findUniqueOrThrow({ where: { id } });
  await prisma.project.update({ where: { id }, data: { featured: !p.featured } });
  await audit(user.id, "project.featured", "Project", id, { featured: !p.featured });
  refresh("/admin/projects", "/admin/home");
}

export async function deleteProject(id: string, fd: FormData) {
  const user = await requireAdmin();
  const p = await prisma.project.findUnique({ where: { id }, include: { photos: true } });
  if (!p) redirect("/admin/projects");
  if (str(fd, "confirm", 200) !== p.title) {
    redirect(`/admin/projects/${id}?error=confirm`);
  }
  await prisma.project.update({ where: { id }, data: { coverPhotoId: null } });
  for (const ph of p.photos) await deletePhotoFiles(ph.id);
  await prisma.photograph.deleteMany({ where: { projectId: id } });
  await prisma.project.delete({ where: { id } });
  await audit(user.id, "project.delete", "Project", id, { title: p.title, photos: p.photos.length });
  refresh("/admin/projects");
  redirect("/admin/projects?deleted=1");
}

/* ---------- photos ---------- */
export async function updatePhotoMeta(id: string, data: { alt?: string; caption?: string; title?: string }) {
  const user = await requireAdmin();
  const clean = (s?: string, m = 300) => (s === undefined ? undefined : s.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, m));
  await prisma.photograph.update({
    where: { id },
    data: { alt: clean(data.alt), caption: clean(data.caption, 500) || (data.caption === undefined ? undefined : null), title: clean(data.title, 160) || (data.title === undefined ? undefined : null) },
  });
  await audit(user.id, "photo.update", "Photograph", id);
  return { ok: true };
}

export async function reorderPhotos(projectId: string, ids: string[]) {
  const user = await requireAdmin();
  const photos = await prisma.photograph.findMany({ where: { projectId }, select: { id: true } });
  const valid = new Set(photos.map((p) => p.id));
  const list = ids.filter((i) => valid.has(i));
  await prisma.$transaction(list.map((id, order) => prisma.photograph.update({ where: { id }, data: { order } })));
  await audit(user.id, "photo.reorder", "Project", projectId);
  return { ok: true };
}

export async function setCover(projectId: string, photoId: string) {
  const user = await requireAdmin();
  const ph = await prisma.photograph.findUnique({ where: { id: photoId } });
  if (!ph || ph.projectId !== projectId) return { ok: false };
  await prisma.project.updateMany({ where: { coverPhotoId: photoId, NOT: { id: projectId } }, data: { coverPhotoId: null } });
  await prisma.project.update({ where: { id: projectId }, data: { coverPhotoId: photoId } });
  await audit(user.id, "project.cover", "Project", projectId, { photoId });
  return { ok: true };
}

export async function deletePhoto(id: string) {
  const user = await requireAdmin();
  const ph = await prisma.photograph.findUnique({ where: { id } });
  if (!ph) return { ok: true };
  await prisma.project.updateMany({ where: { coverPhotoId: id }, data: { coverPhotoId: null } });
  await deletePhotoFiles(id);
  await prisma.photograph.delete({ where: { id } });
  await audit(user.id, "photo.delete", "Photograph", id, { name: ph.originalName });
  return { ok: true };
}

export async function reprocessPhoto(id: string) {
  const user = await requireAdmin();
  const r = await processPhoto(id);
  await audit(user.id, "photo.regenerate", "Photograph", id, { ok: r.ok });
  return r;
}

export async function savePhotoWatermark(id: string, fd: FormData) {
  const user = await requireAdmin();
  const useOverride = bool(fd, "override");
  let override: Prisma.InputJsonValue | typeof Prisma.DbNull | undefined;
  if (useOverride) {
    const o: WatermarkOverride = {
      position: str(fd, "position", 20) as WatermarkOverride["position"],
      scale: (num(fd, "scale") ?? 12) / 100,
      opacity: (num(fd, "opacity") ?? 65) / 100,
      marginX: (num(fd, "marginX") ?? 2.5) / 100,
      marginY: (num(fd, "marginY") ?? 2.5) / 100,
    };
    const n = normalizeSettings(o);
    override = { position: n.position, scale: n.scale, opacity: n.opacity, marginX: n.marginX, marginY: n.marginY };
  }
  await prisma.photograph.update({
    where: { id },
    data: { watermarkEnabled: bool(fd, "watermarkEnabled"), watermarkOverride: useOverride ? override : Prisma.DbNull },
  });
  const r = await processPhoto(id);
  await audit(user.id, "photo.watermark", "Photograph", id, { override: useOverride, ok: r.ok });
  refresh(`/admin/photos/${id}`);
  redirect(`/admin/photos/${id}?${r.ok ? "saved=1" : "error=process"}`);
}

/* ---------- categories ---------- */
export async function saveCategory(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id", 40);
  const name = str(fd, "name", 80);
  if (!name) return;
  const data = { name, description: str(fd, "description", 500) || null, order: int(fd, "order") };
  const slugIn = str(fd, "slug", 90);
  if (id) {
    await prisma.category.update({ where: { id }, data: { ...data, slug: await uniqueSlug("category", slugIn || name, id) } });
  } else {
    await prisma.category.create({ data: { ...data, slug: await uniqueSlug("category", slugIn || name) } });
  }
  await audit(user.id, id ? "category.update" : "category.create", "Category", id || undefined, { name });
  refresh("/admin/categories");
}

export async function deleteCategory(id: string) {
  const user = await requireAdmin();
  await prisma.category.delete({ where: { id } });
  await audit(user.id, "category.delete", "Category", id);
  refresh("/admin/categories");
}

/* ---------- services ---------- */
export async function saveService(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id", 40);
  const title = str(fd, "title", 80);
  if (!title) return;
  const icon = ["camera", "video", "layers"].includes(str(fd, "icon", 20)) ? str(fd, "icon", 20) : "camera";
  const data = {
    title,
    shortDescription: str(fd, "shortDescription", 300),
    description: str(fd, "description", 5000),
    icon,
    order: int(fd, "order"),
    published: bool(fd, "published"),
  };
  if (id) await prisma.service.update({ where: { id }, data });
  else await prisma.service.create({ data: { ...data, slug: slugify(title) + "-" + Date.now().toString(36).slice(-4) } });
  await audit(user.id, id ? "service.update" : "service.create", "Service", id || undefined, { title });
  refresh("/admin/services");
}

export async function deleteService(id: string) {
  const user = await requireAdmin();
  await prisma.service.delete({ where: { id } });
  await audit(user.id, "service.delete", "Service", id);
  refresh("/admin/services");
}

/* ---------- inquiries ---------- */
const INQ: InquiryStatus[] = ["NEW", "REVIEWED", "REPLIED", "CONFIRMED", "CLOSED", "ARCHIVED"];
export async function updateInquiry(id: string, fd: FormData) {
  const user = await requireAdmin();
  const status = str(fd, "status", 20) as InquiryStatus;
  await prisma.inquiry.update({
    where: { id },
    data: { ...(INQ.includes(status) ? { status } : {}), adminNotes: str(fd, "adminNotes", 5000) || null },
  });
  await audit(user.id, "inquiry.update", "Inquiry", id, { status });
  refresh("/admin/inquiries", `/admin/inquiries/${id}`);
  redirect(`/admin/inquiries/${id}?saved=1`);
}

/* ---------- site content ---------- */
export async function saveHome(fd: FormData) {
  const user = await requireAdmin();
  const c = await getContent();
  const hero: SiteContent["hero"] = {
    ...c.hero,
    eyebrow: str(fd, "eyebrow", 160) || c.hero.eyebrow,
    title: str(fd, "title", 80) || c.hero.title,
    slogan: str(fd, "slogan", 200),
    primaryCta: str(fd, "primaryCta", 40) || c.hero.primaryCta,
    secondaryCta: str(fd, "secondaryCta", 40) || c.hero.secondaryCta,
    imageAlt: str(fd, "imageAlt", 200),
  };
  const sections: SiteContent["sections"] = { ...c.sections };
  for (const k of Object.keys(sections) as (keyof SiteContent["sections"])[]) {
    const v = str(fd, `s_${k}`, 160);
    if (v) sections[k] = v;
  }
  await saveContentSection("hero", hero);
  await saveContentSection("sections", sections);
  await audit(user.id, "content.home", "SiteSettings", "hero");
  refresh("/admin/home");
  redirect("/admin/home?saved=1");
}

export async function setSiteImage(slot: "hero" | "portrait", photoId: string | null) {
  const user = await requireAdmin();
  const c = await getContent();
  if (photoId) {
    const p = await prisma.photograph.findUnique({ where: { id: photoId } });
    if (!p || p.purpose !== "SITE") return { ok: false };
  }
  if (slot === "hero") await saveContentSection("hero", { ...c.hero, imageId: photoId ?? "" });
  else await saveContentSection("about", { ...c.about, portraitId: photoId ?? "" });
  await audit(user.id, `content.${slot}_image`, "SiteSettings", slot, { photoId });
  refresh("/admin/home", "/admin/about");
  return { ok: true };
}

export async function saveAbout(fd: FormData) {
  const user = await requireAdmin();
  const c = await getContent();
  await saveContentSection("about", {
    ...c.about,
    intro: str(fd, "intro", 600),
    body: str(fd, "body", 12000),
    portraitAlt: str(fd, "portraitAlt", 200),
  });
  await audit(user.id, "content.about", "SiteSettings", "about");
  refresh("/admin/about");
  redirect("/admin/about?saved=1");
}

export async function saveContact(fd: FormData) {
  const user = await requireAdmin();
  const email = str(fd, "email", 200);
  const phone = str(fd, "phone", 40);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect("/admin/settings?error=email");
  if (phone && !/^[+()\d\s.\-]+$/.test(phone)) redirect("/admin/settings?error=phone");
  await saveContentSection("contact", { email, phone, city: str(fd, "city", 120), responseNote: str(fd, "responseNote", 200) });
  await audit(user.id, "content.contact", "SiteSettings", "contact");
  refresh("/admin/settings");
  redirect("/admin/settings?saved=1");
}

export async function saveSeo(fd: FormData) {
  const user = await requireAdmin();
  const c = await getContent();
  const pages: SiteContent["seo"]["pages"] = {};
  for (const key of ["home", "portfolio", "services", "about", "contact", "privacy", "cookies"]) {
    const title = str(fd, `${key}_title`, 160);
    const description = str(fd, `${key}_description`, 300);
    if (title || description) pages[key] = { ...(title ? { title } : {}), ...(description ? { description } : {}) };
  }
  const tpl = str(fd, "titleTemplate", 120);
  await saveContentSection("seo", {
    siteTitle: str(fd, "siteTitle", 160) || c.seo.siteTitle,
    titleTemplate: tpl.includes("%s") ? tpl : c.seo.titleTemplate,
    defaultDescription: str(fd, "defaultDescription", 300) || c.seo.defaultDescription,
    pages: { ...c.seo.pages, ...pages },
  });
  await audit(user.id, "content.seo", "SiteSettings", "seo");
  refresh("/admin/seo");
  redirect("/admin/seo?saved=1");
}

/* ---------- social links ---------- */
export async function saveSocial(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id", 40);
  const url = str(fd, "url", 300);
  if (!isSafeUrl(url)) redirect("/admin/settings?error=url");
  const platform = str(fd, "platform", 30).toLowerCase() || "website";
  const data = { platform, label: str(fd, "label", 60) || platform, url, order: int(fd, "order"), enabled: bool(fd, "enabled") };
  if (id) await prisma.socialLink.update({ where: { id }, data });
  else await prisma.socialLink.create({ data });
  await audit(user.id, id ? "social.update" : "social.create", "SocialLink", id || undefined, { platform });
  refresh("/admin/settings");
  redirect("/admin/settings?saved=1");
}

export async function deleteSocial(id: string) {
  const user = await requireAdmin();
  await prisma.socialLink.delete({ where: { id } });
  await audit(user.id, "social.delete", "SocialLink", id);
  refresh("/admin/settings");
}

/* ---------- watermark ---------- */
export async function saveWatermark(fd: FormData) {
  const user = await requireAdmin();
  const s = normalizeSettings({
    enabled: bool(fd, "enabled"),
    position: str(fd, "position", 20) as never,
    scale: (num(fd, "scale") ?? 12) / 100,
    opacity: (num(fd, "opacity") ?? 65) / 100,
    marginX: (num(fd, "marginX") ?? 2.5) / 100,
    marginY: (num(fd, "marginY") ?? 2.5) / 100,
    adaptiveContrast: bool(fd, "adaptiveContrast"),
  });
  await prisma.watermarkConfiguration.upsert({ where: { id: "global" }, update: s, create: { id: "global", ...s } });
  await audit(user.id, "watermark.settings", "WatermarkConfiguration", "global", { ...s });
  refresh("/admin/watermark");
  return { ok: true };
}

/** Counts photos whose derivatives were generated with different watermark settings. */
export async function staleCount() {
  await requireAdmin();
  const global = await getGlobalWatermark();
  const photos = await prisma.photograph.findMany({ select: { id: true, watermarkOverride: true, watermarkEnabled: true, derivativeSignature: true, status: true } });
  let stale = 0;
  for (const p of photos) {
    const sig = await settingsSignature(mergeOverride(global, p.watermarkOverride), global.enabled && p.watermarkEnabled);
    if (sig !== p.derivativeSignature || p.status !== "READY") stale++;
  }
  return { stale, total: photos.length };
}

/**
 * Batch regeneration, processed in small chunks driven by the client so that long libraries never time out.
 * Every derivative is rebuilt from the private original — watermarks can never stack.
 */
export async function regenerateChunk(cursor: string | null, onlyStale: boolean) {
  const user = await requireAdmin();
  const global = await getGlobalWatermark();
  const batch = await prisma.photograph.findMany({
    orderBy: { id: "asc" },
    take: 4,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { id: true, watermarkOverride: true, watermarkEnabled: true, derivativeSignature: true, status: true },
  });
  let done = 0, failed = 0;
  for (const p of batch) {
    if (onlyStale) {
      const sig = await settingsSignature(mergeOverride(global, p.watermarkOverride), global.enabled && p.watermarkEnabled);
      if (sig === p.derivativeSignature && p.status === "READY") continue;
    }
    const r = await processPhoto(p.id, global);
    if (r.ok) done++; else failed++;
  }
  if (!cursor) await audit(user.id, "watermark.regenerate_start", "WatermarkConfiguration", "global", { onlyStale });
  return { next: batch.length === 4 ? batch[batch.length - 1].id : null, processed: batch.length, done, failed };
}

/* ---------- account ---------- */
export async function changePassword(fd: FormData) {
  const user = await requireAdmin();
  const current = String(fd.get("current") || "");
  const next = String(fd.get("next") || "");
  const confirm = String(fd.get("confirm") || "");
  const u = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!verifyPassword(current, u.passwordHash)) redirect("/admin/settings?error=password");
  if (next.length < 12 || next !== confirm) redirect("/admin/settings?error=newpassword");
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: hashPassword(next) } });
  await prisma.session.deleteMany({ where: { userId: user.id } });
  await audit(user.id, "auth.password_changed", "User", user.id);
  redirect("/admin/login");
}
