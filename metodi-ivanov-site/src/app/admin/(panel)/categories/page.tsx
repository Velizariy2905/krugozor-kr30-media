import { prisma } from "@/lib/db";
import { deleteCategory, saveCategory } from "../../actions";
import ConfirmSubmit from "../ConfirmSubmit";

export default async function CategoriesAdmin() {
  const cats = await prisma.category.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { projects: true } } } });
  return (
    <>
      <div className="admin-head"><div><h1>Категории</h1><p>Категориите се показват като филтри в портфолиото.</p></div></div>
      {cats.map((c) => (
        <form key={c.id} action={saveCategory} className="panel form">
          <input type="hidden" name="id" value={c.id} />
          <div className="grid-3">
            <div className="field"><label>Име</label><input name="name" className="input" defaultValue={c.name} required maxLength={80} /></div>
            <div className="field"><label>Адрес (slug)</label><input name="slug" className="input" defaultValue={c.slug} maxLength={90} /></div>
            <div className="field"><label>Подредба</label><input name="order" type="number" className="input" defaultValue={c.order} /></div>
          </div>
          <div className="field"><label>Описание</label><input name="description" className="input" defaultValue={c.description ?? ""} maxLength={500} /></div>
          <div className="row">
            <button className="btn btn-gold btn-sm" type="submit">Запази</button>
            <span className="hint">{c._count.projects} проекта</span>
            <ConfirmSubmit formAction={deleteCategory.bind(null, c.id)} message={`Да изтрия ли категория „${c.name}“? Проектите в нея остават без категория.`}>Изтрий</ConfirmSubmit>
          </div>
        </form>
      ))}
      <form action={saveCategory} className="panel form">
        <h2>Нова категория</h2>
        <div className="grid-3">
          <div className="field"><label>Име</label><input name="name" className="input" required maxLength={80} /></div>
          <div className="field"><label>Адрес (по избор)</label><input name="slug" className="input" maxLength={90} /></div>
          <div className="field"><label>Подредба</label><input name="order" type="number" className="input" defaultValue={cats.length} /></div>
        </div>
        <div className="field"><label>Описание</label><input name="description" className="input" maxLength={500} /></div>
        <div><button className="btn btn-gold btn-sm" type="submit">+ Добави</button></div>
      </form>
    </>
  );
}
