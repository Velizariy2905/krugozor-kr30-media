import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { SITE_URL } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, categories] = await Promise.all([
    prisma.project.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, updatedAt: true, photos: { where: { status: "READY" }, select: { derivatives: { where: { format: "jpeg" }, select: { key: true } } }, take: 30 } },
    }),
    prisma.category.findMany({ select: { slug: true, updatedAt: true } }),
  ]);
  const now = new Date();
  const statics = ["", "/portfolio", "/services", "/about", "/contact", "/privacy", "/cookies"].map((p) => ({
    url: `${SITE_URL}${p}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: p === "" ? 1 : 0.7,
  }));
  return [
    ...statics,
    ...categories.map((c) => ({ url: `${SITE_URL}/portfolio/${c.slug}`, lastModified: c.updatedAt, priority: 0.6 })),
    ...projects.map((p) => ({
      url: `${SITE_URL}/project/${p.slug}`,
      lastModified: p.updatedAt,
      priority: 0.8,
      images: p.photos.flatMap((ph) => ph.derivatives.map((d) => `${SITE_URL}/media/${d.key}`)),
    })),
  ];
}
