import Link from "next/link";
import { getServices } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";
import { ArrowRight, ServiceIcon } from "@/components/icons";

export function generateMetadata() {
  return pageMetadata("services", "/services", {
    title: "Услуги",
    description: "Фотография, видеозаснемане и създаване на визуално съдържание за лични, бизнес и бранд проекти.",
  });
}

export default async function ServicesPage() {
  const services = await getServices();
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Услуги</p>
          <h1 className="gold-text">Какво предлагам</h1>
          <p className="lead">Всеки проект започва с разговор – за идеята, атмосферата и историята, която искате да разкажете.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          {services.map((s) => (
            <article key={s.id} id={s.slug} className="service-detail" data-reveal>
              <ServiceIcon name={s.icon} />
              <div>
                <h2>{s.title}</h2>
                <p className="lead" style={{ color: "var(--text)" }}>{s.shortDescription}</p>
                <div className="prose muted">{s.description.split(/\n{2,}/).map((t, i) => <p key={i}>{t}</p>)}</div>
                <Link href={`/contact?service=${encodeURIComponent(s.title)}`} className="btn btn-ghost btn-sm">Запитване за {s.title.toLowerCase()} <ArrowRight /></Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
