import { getContent } from "@/lib/settings";
import { getSiteImage } from "@/lib/queries";
import { saveAbout } from "../../actions";
import SiteImagePicker from "../SiteImagePicker";

export default async function AboutAdmin({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const c = await getContent();
  const portrait = await getSiteImage(c.about.portraitId);
  return (
    <>
      <div className="admin-head"><div><h1>За мен</h1><p>Биография и портрет. Публикувайте само проверени факти.</p></div></div>
      {saved && <div className="alert alert-ok flash" role="status">Запазено.</div>}
      <section className="panel">
        <h2>Портрет</h2>
        <SiteImagePicker slot="portrait" current={portrait ? portrait.srcSet.split(", ")[0].split(" ")[0] : null}
          note="Оригинален портрет (на сайта се показва черно-бял). Вертикален кадър 4:5 изглежда най-добре." />
      </section>
      <form action={saveAbout} className="panel form">
        <div className="field"><label htmlFor="intro">Кратко представяне (начална страница)</label><textarea id="intro" name="intro" className="textarea" style={{ minHeight: 90 }} defaultValue={c.about.intro} maxLength={600} /></div>
        <div className="field"><label htmlFor="body">Пълна биография (абзаците се разделят с празен ред)</label><textarea id="body" name="body" className="textarea" style={{ minHeight: 260 }} defaultValue={c.about.body} maxLength={12000} /></div>
        <div className="field"><label htmlFor="portraitAlt">Алтернативен текст на портрета</label><input id="portraitAlt" name="portraitAlt" className="input" defaultValue={c.about.portraitAlt} maxLength={200} /></div>
        <div><button className="btn btn-gold btn-sm" type="submit">Запази</button></div>
      </form>
    </>
  );
}
