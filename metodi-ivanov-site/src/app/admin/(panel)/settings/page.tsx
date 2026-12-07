import { prisma } from "@/lib/db";
import { getContent } from "@/lib/settings";
import { changePassword, deleteSocial, saveContact, saveSocial } from "../../actions";
import ConfirmSubmit from "../ConfirmSubmit";

const ERRORS: Record<string, string> = {
  email: "Невалиден имейл адрес.", phone: "Невалиден телефон.", url: "Невалиден адрес – използвайте пълен https:// линк.",
  password: "Текущата парола е грешна.", newpassword: "Новата парола трябва да е поне 12 символа и да съвпада с потвърждението.",
};
const PLATFORMS = ["instagram", "facebook", "youtube", "tiktok", "vimeo", "linkedin", "website"];

export default async function SettingsAdmin({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { saved, error } = await searchParams;
  const [c, socials] = await Promise.all([getContent(), prisma.socialLink.findMany({ orderBy: { order: "asc" } })]);
  return (
    <>
      <div className="admin-head"><div><h1>Настройки</h1><p>Контакти, социални мрежи и профил.</p></div></div>
      {saved && <div className="alert alert-ok flash" role="status">Запазено.</div>}
      {error && <div className="alert alert-err flash" role="alert">{ERRORS[error] ?? "Грешка."}</div>}

      <form action={saveContact} className="panel form">
        <h2>Контактна информация</h2>
        <p className="hint">Публикувайте само проверени данни. Празните полета не се показват на сайта.</p>
        <div className="grid-3">
          <div className="field"><label>Имейл</label><input name="email" type="email" className="input" defaultValue={c.contact.email} maxLength={200} /></div>
          <div className="field"><label>Телефон</label><input name="phone" className="input" defaultValue={c.contact.phone} maxLength={40} /></div>
          <div className="field"><label>Град / регион</label><input name="city" className="input" defaultValue={c.contact.city} maxLength={120} /></div>
        </div>
        <div className="field"><label>Бележка за отговор</label><input name="responseNote" className="input" defaultValue={c.contact.responseNote} maxLength={200} /></div>
        <div><button className="btn btn-gold btn-sm" type="submit">Запази</button></div>
      </form>

      <section className="panel">
        <h2>Социални мрежи</h2>
        <p className="hint">Добавете потвърдения Instagram профил и други мрежи. Показват се в долната част на сайта.</p>
        {socials.map((s) => (
          <form key={s.id} action={saveSocial} className="row" style={{ marginBottom: 10 }}>
            <input type="hidden" name="id" value={s.id} />
            <select name="platform" className="select" defaultValue={s.platform} style={{ width: 140 }} aria-label="Мрежа">{PLATFORMS.map((p) => <option key={p}>{p}</option>)}</select>
            <input name="label" className="input" defaultValue={s.label} style={{ width: 160 }} aria-label="Етикет" maxLength={60} />
            <input name="url" className="input" defaultValue={s.url} style={{ flex: "1 1 240px", width: "auto" }} aria-label="URL" required maxLength={300} />
            <input name="order" type="number" className="input" defaultValue={s.order} style={{ width: 80 }} aria-label="Подредба" />
            <label className="toggle"><input type="checkbox" name="enabled" defaultChecked={s.enabled} /> видим</label>
            <button className="btn btn-gold btn-sm" type="submit">Запази</button>
            <ConfirmSubmit formAction={deleteSocial.bind(null, s.id)} message="Да изтрия ли тази връзка?">Изтрий</ConfirmSubmit>
          </form>
        ))}
        <form action={saveSocial} className="row" style={{ marginTop: 14 }}>
          <select name="platform" className="select" defaultValue="instagram" style={{ width: 140 }} aria-label="Мрежа">{PLATFORMS.map((p) => <option key={p}>{p}</option>)}</select>
          <input name="label" className="input" placeholder="Instagram" style={{ width: 160 }} aria-label="Етикет" maxLength={60} />
          <input name="url" className="input" placeholder="https://www.instagram.com/…" style={{ flex: "1 1 240px", width: "auto" }} aria-label="URL" required maxLength={300} />
          <input name="order" type="number" className="input" defaultValue={socials.length} style={{ width: 80 }} aria-label="Подредба" />
          <input type="hidden" name="enabled" value="on" />
          <button className="btn btn-gold btn-sm" type="submit">+ Добави</button>
        </form>
      </section>

      <form action={changePassword} className="panel form">
        <h2>Смяна на паролата</h2>
        <div className="grid-3">
          <div className="field"><label>Текуща парола</label><input name="current" type="password" className="input" required autoComplete="current-password" /></div>
          <div className="field"><label>Нова парола (мин. 12 символа)</label><input name="next" type="password" className="input" required minLength={12} autoComplete="new-password" /></div>
          <div className="field"><label>Потвърждение</label><input name="confirm" type="password" className="input" required minLength={12} autoComplete="new-password" /></div>
        </div>
        <p className="hint">След смяна всички активни сесии се прекратяват.</p>
        <div><button className="btn btn-gold btn-sm" type="submit">Смени паролата</button></div>
      </form>
    </>
  );
}
