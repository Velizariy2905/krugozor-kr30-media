import { prisma } from "@/lib/db";
import { deleteService, saveService } from "../../actions";
import ConfirmSubmit from "../ConfirmSubmit";

const ICONS = [["camera", "Фотоапарат"], ["video", "Видеокамера"], ["layers", "Слоеве"]];

function Fields({ s }: { s?: { title: string; shortDescription: string; description: string; icon: string; order: number; published: boolean } }) {
  return (
    <>
      <div className="grid-3">
        <div className="field"><label>Заглавие</label><input name="title" className="input" defaultValue={s?.title} required maxLength={80} /></div>
        <div className="field"><label>Икона</label>
          <select name="icon" className="select" defaultValue={s?.icon ?? "camera"}>{ICONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div className="field"><label>Подредба</label><input name="order" type="number" className="input" defaultValue={s?.order ?? 0} /></div>
      </div>
      <div className="field"><label>Кратко описание (карта на началната страница)</label><input name="shortDescription" className="input" defaultValue={s?.shortDescription} maxLength={300} /></div>
      <div className="field"><label>Подробно описание (страница „Услуги“)</label><textarea name="description" className="textarea" defaultValue={s?.description} maxLength={5000} /></div>
      <label className="toggle"><input type="checkbox" name="published" defaultChecked={s?.published ?? true} /> Видима на сайта</label>
    </>
  );
}

export default async function ServicesAdmin() {
  const services = await prisma.service.findMany({ orderBy: { order: "asc" } });
  return (
    <>
      <div className="admin-head"><div><h1>Услуги</h1><p>Карти „Какво предлагам“ и страница „Услуги“.</p></div></div>
      {services.map((s) => (
        <form key={s.id} action={saveService} className="panel form">
          <input type="hidden" name="id" value={s.id} />
          <Fields s={s} />
          <div className="row">
            <button className="btn btn-gold btn-sm" type="submit">Запази</button>
            <ConfirmSubmit formAction={deleteService.bind(null, s.id)} message={`Да изтрия ли услугата „${s.title}“?`}>Изтрий</ConfirmSubmit>
          </div>
        </form>
      ))}
      <form action={saveService} className="panel form">
        <h2>Нова услуга</h2>
        <Fields />
        <div><button className="btn btn-gold btn-sm" type="submit">+ Добави</button></div>
      </form>
    </>
  );
}
