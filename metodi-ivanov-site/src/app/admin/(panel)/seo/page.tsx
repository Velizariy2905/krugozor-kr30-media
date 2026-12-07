import { getContent } from "@/lib/settings";
import { saveSeo } from "../../actions";
import { SITE_INDEXING, SITE_URL } from "@/lib/env";

const PAGES: [string, string][] = [
  ["home", "Начало"], ["portfolio", "Портфолио"], ["services", "Услуги"], ["about", "За мен"], ["contact", "Контакт"], ["privacy", "Поверителност"], ["cookies", "Бисквитки"],
];

export default async function SeoAdmin({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const c = await getContent();
  return (
    <>
      <div className="admin-head"><div><h1>SEO</h1><p>Заглавия и описания за търсачки и споделяне. Проектите имат свои SEO полета.</p></div></div>
      {saved && <div className="alert alert-ok flash" role="status">Запазено.</div>}
      <div className={`panel${SITE_INDEXING ? "" : " panel-warn"}`}>
        <p className="hint" style={{ margin: 0 }}>
          Адрес на сайта: <b>{SITE_URL}</b> · Индексиране от търсачки: <b>{SITE_INDEXING ? "включено" : "изключено (noindex)"}</b>.
          {!SITE_INDEXING && " Включва се само на продукционния домейн чрез SITE_INDEXING=true."}
        </p>
      </div>
      <form action={saveSeo} className="panel form">
        <div className="field"><label>Заглавие на сайта (начална страница)</label><input name="siteTitle" className="input" defaultValue={c.seo.siteTitle} maxLength={160} /></div>
        <div className="field"><label>Шаблон за заглавия (%s = заглавие на страницата)</label><input name="titleTemplate" className="input" defaultValue={c.seo.titleTemplate} maxLength={120} /></div>
        <div className="field"><label>Описание по подразбиране</label><textarea name="defaultDescription" className="textarea" style={{ minHeight: 80 }} defaultValue={c.seo.defaultDescription} maxLength={300} /></div>
        <h2 style={{ marginTop: 10 }}>Отделни страници</h2>
        {PAGES.map(([k, label]) => (
          <div className="grid-2" key={k}>
            <div className="field"><label>{label} – заглавие</label><input name={`${k}_title`} className="input" defaultValue={c.seo.pages[k]?.title ?? ""} maxLength={160} placeholder="по подразбиране" /></div>
            <div className="field"><label>{label} – описание</label><input name={`${k}_description`} className="input" defaultValue={c.seo.pages[k]?.description ?? ""} maxLength={300} placeholder="по подразбиране" /></div>
          </div>
        ))}
        <div><button className="btn btn-gold btn-sm" type="submit">Запази</button></div>
      </form>
    </>
  );
}
