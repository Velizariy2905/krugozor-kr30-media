import Link from "next/link";
import { getContent } from "@/lib/settings";
import { getSiteImage } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";
import { ArrowRight } from "@/components/icons";

export async function generateMetadata() {
  const c = await getContent();
  const portrait = await getSiteImage(c.about.portraitId);
  return pageMetadata("about", "/about", {
    title: "За мен",
    description: c.about.intro,
    image: portrait?.ogSrc,
  });
}

export default async function AboutPage() {
  const c = await getContent();
  const portrait = await getSiteImage(c.about.portraitId);
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">{c.sections.aboutEyebrow}</p>
          <h1 className="gold-text">{c.sections.aboutTitle}</h1>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container about-full">
          <div className="portrait-frame">
            {portrait ? (
              <img src={portrait.src} srcSet={portrait.srcSet} sizes="(max-width: 900px) 360px, 40vw" width={portrait.width} height={portrait.height} alt={c.about.portraitAlt} />
            ) : (
              <div className="portrait-placeholder" data-placeholder="about-portrait"><img src="/brand/watermark-mark.webp" alt="" width={640} height={623} /></div>
            )}
          </div>
          <div className="prose">
            {c.about.body.split(/\n{2,}/).map((t, i) => <p key={i}>{t}</p>)}
            <hr className="rule" />
            <Link href="/contact" className="btn btn-gold">{c.sections.contactCta} <ArrowRight /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
