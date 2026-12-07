import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";
import PortfolioView from "../PortfolioView";

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props) {
  const { category } = await params;
  const c = await prisma.category.findUnique({ where: { slug: category } });
  if (!c) return {};
  return pageMetadata(`category:${c.slug}`, `/portfolio/${c.slug}`, {
    title: `${c.name} — портфолио`,
    description: c.description || `${c.name} – фотографски проекти на Metodi Ivanov.`,
  });
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const c = await prisma.category.findUnique({ where: { slug: category } });
  if (!c) notFound();
  return <PortfolioView categorySlug={c.slug} />;
}
