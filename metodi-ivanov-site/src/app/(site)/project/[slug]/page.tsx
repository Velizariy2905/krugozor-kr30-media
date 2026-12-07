import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectBySlug, getPublishedProjects } from "@/lib/queries";
import { pageMetadata, JsonLd } from "@/lib/seo";
import { SITE_URL } from "@/lib/env";
import Gallery from "@/components/site/Gallery";
import ProjectCard from "@/components/site/ProjectCard";
import { ArrowLeft, ArrowRight } from "@/components/icons";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = await getProjectBySlug(slug);
  if (!p) return {};
  return pageMetadata(`project:${p.slug}`, `/project/${p.slug}`, {
    title: p.seoTitle || p.title,
    description: p.seoDescription || p.description?.slice(0, 160) || `${p.title} – проект на Metodi Ivanov.`,
    image: p.cover?.ogSrc,
  });
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const p = await getProjectBySlug(slug);
  if (!p) notFound();
  const related = (await getPublishedProjects({ categorySlug: p.category?.slug, take: 4 })).filter((r) => r.id !== p.id).slice(0, 3);

  const ld = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: p.title,
    description: p.description || undefined,
    url: `${SITE_URL}/project/${p.slug}`,
    inLanguage: "bg",
    author: { "@type": "Person", name: "Metodi Ivanov", "@id": `${SITE_URL}/#person` },
    image: p.images.slice(0, 20).map((i) => ({
      "@type": "ImageObject",
      contentUrl: `${SITE_URL}${i.src}`,
      description: i.alt || undefined,
      creator: { "@type": "Person", name: "Metodi Ivanov" },
      copyrightNotice: `© Metodi Ivanov`,
    })),
  };

  return (
    <>
      <JsonLd data={ld} />
      <section className="page-hero">
        <div className="container">
          <div className="project-head">
            <div>
              <p className="eyebrow">
                {p.category ? <Link href={`/portfolio/${p.category.slug}`}>{p.category.name}</Link> : "Проект"}
              </p>
              <h1 className="gold-text">{p.title}</h1>
            </div>
            <Link href="/portfolio" className="link-arrow"><ArrowLeft /> Към портфолиото</Link>
          </div>
          {p.isDemo && <p className="notice" style={{ marginTop: 20 }}>Демонстрационно съдържание – ще бъде заменено с оригинални снимки.</p>}
          {p.description && <div className="lead" style={{ marginTop: 18 }}>{p.description.split(/\n{2,}/).map((t, i) => <p key={i}>{t}</p>)}</div>}
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          {p.images.length ? <Gallery images={p.images} title={p.title} /> : <p className="empty-state">Снимките се подготвят.</p>}
        </div>
      </section>
      {related.length > 0 && (
        <section className="section divider-top">
          <div className="container">
            <div className="section-head">
              <h2 className="section-title">Още проекти</h2>
              <Link href="/portfolio" className="link-arrow">Цялото портфолио <ArrowRight /></Link>
            </div>
            <div className="portfolio-grid">
              {related.map((r) => (
                <ProjectCard key={r.id} slug={r.slug} title={r.title} category={r.category?.name} cover={r.cover!} isDemo={r.isDemo}
                  sizes="(max-width: 560px) 100vw, (max-width: 1000px) 50vw, 33vw" />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
