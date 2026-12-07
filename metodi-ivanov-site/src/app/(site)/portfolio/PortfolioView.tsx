import Link from "next/link";
import { getCategories, getPublishedProjects } from "@/lib/queries";
import ProjectCard from "@/components/site/ProjectCard";

export default async function PortfolioView({ categorySlug }: { categorySlug?: string }) {
  const [categories, projects] = await Promise.all([getCategories(), getPublishedProjects({ categorySlug })]);
  const active = categories.find((c) => c.slug === categorySlug);
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Портфолио</p>
          <h1 className="gold-text">{active ? active.name : "Избрани проекти"}</h1>
          <p className="lead">{active?.description || "Пейзажи, портрети, пътувания и истории, разказани чрез светлина."}</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <nav className="filters" aria-label="Категории">
            <Link href="/portfolio" aria-current={!categorySlug ? "page" : undefined}>Всички</Link>
            {categories.map((c) => (
              <Link key={c.id} href={`/portfolio/${c.slug}`} aria-current={c.slug === categorySlug ? "page" : undefined}>{c.name}</Link>
            ))}
          </nav>
          {projects.length ? (
            <div className="portfolio-grid">
              {projects.map((p, i) => (
                <ProjectCard key={p.id} slug={p.slug} title={p.title} category={p.category?.name} cover={p.cover!} isDemo={p.isDemo}
                  sizes="(max-width: 560px) 100vw, (max-width: 1000px) 50vw, 33vw" priority={i < 3} />
              ))}
            </div>
          ) : (
            <p className="empty-state">В тази категория все още няма публикувани проекти.</p>
          )}
        </div>
      </section>
    </>
  );
}
