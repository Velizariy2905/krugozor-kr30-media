import Link from "next/link";
import { prisma } from "@/lib/db";
import { getContent } from "@/lib/settings";
import { getSiteImage } from "@/lib/queries";
import { saveHome, toggleFeatured } from "../../actions";
import SiteImagePicker from "../SiteImagePicker";

const SECTION_LABELS: Record<string, string> = {
  servicesEyebrow: "Услуги – надзаглавие", servicesTitle: "Услуги – заглавие", portfolioEyebrow: "Портфолио – надзаглавие",
  portfolioTitle: "Портфолио – заглавие", aboutEyebrow: "За мен – надзаглавие", aboutTitle: "За мен – заглавие",
  contactEyebrow: "Контакт – надзаглавие", contactTitle: "Контакт – заглавие", contactCta: "Контакт – бутон",
};

export default async function HomeAdmin({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const c = await getContent();
  const hero = await getSiteImage(c.hero.imageId);
  const projects = await prisma.project.findMany({ where: { status: "PUBLISHED" }, orderBy: { order: "asc" } });
  return (
    <>
      <div className="admin-head"><div><h1>Начална страница</h1><p>Заглавия, текстове, портрет и избрани проекти.</p></div><Link href="/" target="_blank" className="btn btn-ghost btn-sm">Виж ↗</Link></div>
      {saved && <div className="alert alert-ok flash" role="status">Запазено.</div>}
      <section className="panel">
        <h2>Портрет в началото (hero)</h2>
        <SiteImagePicker slot="hero" current={hero ? hero.srcSet.split(", ")[0].split(" ")[0] : null}
          note="Качете оригинален портрет на Metodi Ivanov с фотоапарат. Най-добре вертикален или 4:3 кадър с тъмен фон, поне 1600 px. Не използвайте генерирани изображения или снимки на други хора." />
      </section>
      <form action={saveHome} className="panel form">
        <h2>Текстове</h2>
        <div className="field"><label>Професии (разделени с •)</label><input name="eyebrow" className="input" defaultValue={c.hero.eyebrow} maxLength={160} /></div>
        <div className="grid-2">
          <div className="field"><label>Голямо заглавие</label><input name="title" className="input" defaultValue={c.hero.title} maxLength={80} /></div>
          <div className="field"><label>Слоган</label><input name="slogan" className="input" defaultValue={c.hero.slogan} maxLength={200} /></div>
          <div className="field"><label>Основен бутон</label><input name="primaryCta" className="input" defaultValue={c.hero.primaryCta} maxLength={40} /></div>
          <div className="field"><label>Втори бутон</label><input name="secondaryCta" className="input" defaultValue={c.hero.secondaryCta} maxLength={40} /></div>
        </div>
        <div className="field"><label>Алтернативен текст на портрета</label><input name="imageAlt" className="input" defaultValue={c.hero.imageAlt} maxLength={200} /></div>
        <h2 style={{ marginTop: 10 }}>Заглавия на секциите</h2>
        <div className="grid-3">
          {Object.entries(c.sections).map(([k, v]) => (
            <div className="field" key={k}><label>{SECTION_LABELS[k] ?? k}</label><input name={`s_${k}`} className="input" defaultValue={v} maxLength={160} /></div>
          ))}
        </div>
        <div><button className="btn btn-gold btn-sm" type="submit">Запази</button></div>
      </form>
      <section className="panel table-wrap">
        <h2>Избрани проекти</h2>
        <p className="hint">На началната страница се показват до 4 избрани проекта (по подредба). Ако са по-малко, се допълват с последните публикувани.</p>
        <table className="table"><tbody>
          {projects.map((p) => (
            <tr key={p.id}><td>{p.title}</td><td>
              <form action={toggleFeatured.bind(null, p.id)}><button className="btn btn-ghost btn-sm" type="submit" aria-pressed={p.featured}>{p.featured ? "★ Избран" : "☆ Не е избран"}</button></form>
            </td></tr>
          ))}
        </tbody></table>
      </section>
    </>
  );
}
