import Link from "next/link";
import { preload } from "react-dom";
import { getContent } from "@/lib/settings";
import { getPublishedProjects, getServices, getSiteImage, getSocialLinks } from "@/lib/queries";
import { pageMetadata, JsonLd } from "@/lib/seo";
import { SITE_URL } from "@/lib/env";
import ProjectCard from "@/components/site/ProjectCard";
import { ArrowRight, Mail, Phone, MapPin, ServiceIcon } from "@/components/icons";

export async function generateMetadata() {
  const c = await getContent();
  const hero = await getSiteImage(c.hero.imageId);
  return pageMetadata("home", "/", { title: c.seo.siteTitle, description: c.seo.defaultDescription, image: hero?.ogSrc });
}

function Ridge() {
  return (
    <svg className="hero-ridge" viewBox="0 0 1440 420" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="r1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2a2e" /><stop offset="1" stopColor="#121214" /></linearGradient>
        <linearGradient id="r2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b1b1e" /><stop offset="1" stopColor="#0c0c0e" /></linearGradient>
      </defs>
      <path fill="url(#r1)" opacity=".55" d="M0 230 L120 170 L210 205 L330 120 L430 180 L560 95 L690 175 L790 140 L900 200 L1010 130 L1130 190 L1260 150 L1440 210 V420 H0Z" />
      <path fill="url(#r2)" d="M0 300 L150 240 L260 275 L400 215 L520 270 L640 230 L760 290 L880 250 L1000 300 L1140 245 L1280 290 L1440 260 V420 H0Z" />
      <rect y="380" width="1440" height="40" fill="#0c0c0e" />
    </svg>
  );
}

export default async function HomePage() {
  const [c, services, featured, socials] = await Promise.all([
    getContent(),
    getServices(),
    getPublishedProjects({ featured: true, take: 4 }),
    getSocialLinks(),
  ]);
  let projects = featured;
  if (projects.length < 4) {
    const more = await getPublishedProjects({ take: 8 });
    projects = [...featured, ...more.filter((m) => !featured.some((f) => f.id === m.id))].slice(0, 4);
  }
  const [hero, portrait] = await Promise.all([getSiteImage(c.hero.imageId), getSiteImage(c.about.portraitId)]);
  if (hero) preload(hero.src, { as: "image", imageSrcSet: hero.srcSet, imageSizes: "(max-width: 900px) 100vw, 55vw", fetchPriority: "high" });
  else preload("/brand/watermark-mark.webp", { as: "image", imageSrcSet: "/brand/watermark-mark-420.webp 420w, /brand/watermark-mark.webp 640w", imageSizes: "(max-width: 900px) 64vw, 480px", fetchPriority: "high" });
  const titleWords = c.hero.title.trim().split(/\s+/);
  const eyebrow = c.hero.eyebrow.split("•").map((s) => s.trim()).filter(Boolean);

  const sameAs = socials.map((s) => s.url);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Person", "@id": `${SITE_URL}/#person`, name: "Metodi Ivanov", jobTitle: "Фотограф, видеотворец и контент създател", url: SITE_URL, ...(sameAs.length ? { sameAs } : {}) },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: "Metodi Ivanov", inLanguage: "bg", publisher: { "@id": `${SITE_URL}/#person` } },
      ...services.map((s) => ({ "@type": "Service", name: s.title, description: s.shortDescription, provider: { "@id": `${SITE_URL}/#person` }, url: `${SITE_URL}/services#${s.slug}` })),
    ],
  };

  return (
    <>
      <JsonLd data={ld} />
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-sky" aria-hidden="true" />
        <Ridge />
        <div className="container">
          <div className="hero-copy">
            <p className="eyebrow hero-eyebrow">{eyebrow.map((e) => <span key={e}>{e}</span>)}</p>
            <h1 id="hero-title" className="hero-title gold-text">
              {titleWords.map((w, i) => <span key={i}>{w}</span>)}
            </h1>
            <p className="hero-slogan">{c.hero.slogan}</p>
            <hr className="rule" />
            <div className="hero-actions">
              <Link href="/portfolio" className="btn btn-gold">{c.hero.primaryCta} <ArrowRight /></Link>
              <Link href="/contact" className="btn btn-outline">{c.hero.secondaryCta}</Link>
            </div>
          </div>
          <div className="hero-visual">
            {hero ? (
              <div className="hero-photo">
                <img src={hero.src} srcSet={hero.srcSet} sizes="(max-width: 900px) 100vw, 55vw" width={hero.width} height={hero.height} alt={c.hero.imageAlt} fetchPriority="high" />
              </div>
            ) : (
              // Documented placeholder slot: shown until the owner uploads an original portrait (Admin → Начална страница).
              <div className="hero-mark" data-placeholder="hero-portrait">
                <img src="/brand/watermark-mark.webp" srcSet="/brand/watermark-mark-420.webp 420w, /brand/watermark-mark.webp 640w" sizes="(max-width: 900px) 64vw, 480px" alt="" width={640} height={623} fetchPriority="high" />
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section-tight" aria-labelledby="services-title">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">{c.sections.servicesEyebrow}</p>
              <h2 id="services-title" className="section-title">{c.sections.servicesTitle}</h2>
            </div>
          </div>
          <div className="services-grid">
            {services.map((s) => (
              <Link key={s.id} href={`/services#${s.slug}`} className="service-card" data-reveal>
                <h3><ServiceIcon name={s.icon} />{s.title}</h3>
                <p>{s.shortDescription}</p>
                <ArrowRight className="arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight" aria-labelledby="featured-title">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">{c.sections.portfolioEyebrow}</p>
              <h2 id="featured-title" className="section-title">{c.sections.portfolioTitle}</h2>
            </div>
            <Link href="/portfolio" className="link-arrow">Разгледай цялото портфолио <ArrowRight /></Link>
          </div>
          {projects.length ? (
            <div className="featured-grid">
              {projects.map((p) => (
                <ProjectCard key={p.id} slug={p.slug} title={p.title} category={p.category?.name} cover={p.cover!} isDemo={p.isDemo}
                  sizes="(max-width: 900px) 50vw, 25vw" />
              ))}
            </div>
          ) : (
            <p className="empty-state">Скоро тук ще бъдат публикувани избрани проекти.</p>
          )}
        </div>
      </section>

      <section className="section-tight" aria-label="За мен и контакт">
        <div className="container">
          <div className="split">
            <div data-reveal>
              <div className="about-preview">
                <div className="portrait-frame">
                  {portrait ? (
                    <img src={portrait.src} srcSet={portrait.srcSet} sizes="180px" width={portrait.width} height={portrait.height} alt={c.about.portraitAlt} loading="lazy" />
                  ) : (
                    <div className="portrait-placeholder" data-placeholder="about-portrait"><img src="/brand/monogram-dark.png" alt="" width={140} height={92} loading="lazy" /></div>
                  )}
                </div>
                <div>
                  <p className="eyebrow">{c.sections.aboutEyebrow}</p>
                  <h2 className="section-title" style={{ marginBottom: 16 }}>{c.sections.aboutTitle}</h2>
                  <p className="muted">{c.about.intro}</p>
                  <Link href="/about" className="link-arrow">Още за мен <ArrowRight /></Link>
                </div>
              </div>
            </div>
            <div className="contact-preview" data-reveal>
              <p className="eyebrow">{c.sections.contactEyebrow}</p>
              <h2>{c.sections.contactTitle}</h2>
              <Link href="/contact" className="btn btn-gold">{c.sections.contactCta} <ArrowRight /></Link>
              {(c.contact.email || c.contact.phone || c.contact.city) && (
                <ul className="contact-lines">
                  {c.contact.email && <li><Mail /><a href={`mailto:${c.contact.email}`}>{c.contact.email}</a></li>}
                  {c.contact.phone && <li><Phone /><a href={`tel:${c.contact.phone.replace(/\s/g, "")}`}>{c.contact.phone}</a></li>}
                  {c.contact.city && <li><MapPin />{c.contact.city}</li>}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
