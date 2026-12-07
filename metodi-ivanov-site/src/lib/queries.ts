import { prisma } from "./db";
import type { ImageDerivative, Photograph } from "@prisma/client";
import { publicUrl } from "./storage";

export type PublicImage = {
  id: string;
  src: string;
  srcSet: string;
  ogSrc: string | null;
  width: number;
  height: number;
  alt: string;
  caption: string | null;
  title: string | null;
};

/** Converts a READY photograph into public, watermarked derivative URLs. Never exposes originals. */
export function toPublicImage(p: Photograph & { derivatives: ImageDerivative[] }): PublicImage | null {
  if (p.status !== "READY") return null;
  const webp = p.derivatives.filter((d) => d.format === "webp").sort((a, b) => a.width - b.width);
  if (!webp.length) return null;
  const mid = webp.find((d) => d.width >= 1200) ?? webp[webp.length - 1];
  const jpg = p.derivatives.find((d) => d.format === "jpeg");
  return {
    id: p.id,
    src: publicUrl(mid.key),
    srcSet: webp.map((d) => `${publicUrl(d.key)} ${d.width}w`).join(", "),
    ogSrc: jpg ? publicUrl(jpg.key) : null,
    width: mid.width,
    height: mid.height,
    alt: p.alt || p.title || "",
    caption: p.caption,
    title: p.title,
  };
}

const readyPhotos = { where: { status: "READY" as const }, orderBy: { order: "asc" as const }, include: { derivatives: true } };

export async function getCategories() {
  return prisma.category.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }] });
}

export async function getPublishedProjects(opts: { categorySlug?: string; featured?: boolean; take?: number } = {}) {
  const projects = await prisma.project.findMany({
    where: {
      status: "PUBLISHED",
      ...(opts.featured ? { featured: true } : {}),
      ...(opts.categorySlug ? { category: { slug: opts.categorySlug } } : {}),
    },
    orderBy: [{ order: "asc" }, { publishedAt: "desc" }],
    take: opts.take,
    include: {
      category: true,
      coverPhoto: { include: { derivatives: true } },
      photos: { ...readyPhotos, take: 1 },
    },
  });
  return projects
    .map((p) => {
      const cover = (p.coverPhoto && toPublicImage(p.coverPhoto)) || (p.photos[0] ? toPublicImage(p.photos[0]) : null);
      return { ...p, cover };
    })
    .filter((p) => p.cover);
}

export async function getProjectBySlug(slug: string) {
  const p = await prisma.project.findUnique({
    where: { slug },
    include: { category: true, photos: readyPhotos, coverPhoto: { include: { derivatives: true } } },
  });
  if (!p || p.status !== "PUBLISHED") return null;
  const images = p.photos.map(toPublicImage).filter((x): x is PublicImage => Boolean(x));
  const cover = (p.coverPhoto && toPublicImage(p.coverPhoto)) || images[0] || null;
  return { ...p, images, cover };
}

export async function getSiteImage(id: string) {
  if (!id) return null;
  const p = await prisma.photograph.findUnique({ where: { id }, include: { derivatives: true } });
  return p ? toPublicImage(p) : null;
}

export async function getServices() {
  return prisma.service.findMany({ where: { published: true }, orderBy: { order: "asc" } });
}

export async function getSocialLinks() {
  return prisma.socialLink.findMany({ where: { enabled: true }, orderBy: { order: "asc" } });
}
