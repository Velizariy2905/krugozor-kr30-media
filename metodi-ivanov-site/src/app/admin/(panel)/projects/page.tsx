import Link from "next/link";
import { prisma } from "@/lib/db";
import { createProject, setProjectStatus, toggleFeatured } from "../../actions";
import { toPublicImage } from "@/lib/queries";

const ST: Record<string, [string, string]> = { DRAFT: ["Чернова", "pill-warn"], PUBLISHED: ["Публикуван", "pill-ok"], ARCHIVED: ["Архивиран", ""] };

export default async function ProjectsAdmin({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const [projects, categories] = await Promise.all([
    prisma.project.findMany({
      orderBy: [{ status: "asc" }, { order: "asc" }],
      include: { category: true, coverPhoto: { include: { derivatives: true } }, _count: { select: { photos: true } } },
    }),
    prisma.category.findMany({ orderBy: { order: "asc" } }),
  ]);
  return (
    <>
      <div className="admin-head"><div><h1>Проекти</h1><p>Създаване, подреждане и публикуване на проекти.</p></div></div>
      {deleted && <div className="alert alert-ok flash" role="status">Проектът беше изтрит.</div>}
      <form action={createProject} className="panel row">
        <input name="title" className="input" placeholder="Заглавие на новия проект" required maxLength={160} style={{ flex: "1 1 240px", width: "auto" }} aria-label="Заглавие" />
        <select name="categoryId" className="select" style={{ flex: "0 1 200px", width: "auto" }} aria-label="Категория">
          <option value="">Без категория</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="btn btn-gold btn-sm" type="submit">+ Създай проект</button>
      </form>
      <div className="panel table-wrap">
        <table className="table">
          <thead><tr><th></th><th>Проект</th><th className="hide-sm">Категория</th><th>Снимки</th><th>Статус</th><th className="hide-sm">Избран</th><th></th></tr></thead>
          <tbody>
            {projects.map((p) => {
              const cover = p.coverPhoto ? toPublicImage(p.coverPhoto) : null;
              const thumb = cover?.srcSet.split(", ")[0].split(" ")[0];
              return (
                <tr key={p.id}>
                  <td>{thumb ? <img src={thumb} alt="" /> : <span className="hint">—</span>}</td>
                  <td><Link href={`/admin/projects/${p.id}`}><b>{p.title}</b></Link>{p.isDemo && <> <span className="pill pill-warn">Демо</span></>}<div className="hint">/project/{p.slug}</div></td>
                  <td className="hide-sm">{p.category?.name ?? "—"}</td>
                  <td>{p._count.photos}</td>
                  <td><span className={`pill ${ST[p.status][1]}`}>{ST[p.status][0]}</span></td>
                  <td className="hide-sm">
                    <form action={toggleFeatured.bind(null, p.id)}><button className="btn btn-ghost btn-sm" type="submit" aria-pressed={p.featured}>{p.featured ? "★ Да" : "☆ Не"}</button></form>
                  </td>
                  <td>
                    <div className="row">
                      <Link href={`/admin/projects/${p.id}`} className="btn btn-ghost btn-sm">Редакция</Link>
                      {p.status !== "PUBLISHED"
                        ? <form action={setProjectStatus.bind(null, p.id, "PUBLISHED")}><button className="btn btn-ghost btn-sm" type="submit">Публикувай</button></form>
                        : <form action={setProjectStatus.bind(null, p.id, "DRAFT")}><button className="btn btn-ghost btn-sm" type="submit">Скрий</button></form>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!projects.length && <p className="hint">Все още няма проекти.</p>}
      </div>
    </>
  );
}
