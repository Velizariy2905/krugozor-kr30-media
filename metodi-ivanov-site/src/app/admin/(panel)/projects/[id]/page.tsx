import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { deleteProject, setProjectStatus, updateProject } from "../../../actions";
import { toPublicImage } from "@/lib/queries";
import PhotoManager from "../../PhotoManager";

export default async function ProjectEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const { error } = await searchParams;
  const [p, categories] = await Promise.all([
    prisma.project.findUnique({ where: { id }, include: { photos: { orderBy: { order: "asc" }, include: { derivatives: true } } } }),
    prisma.category.findMany({ orderBy: { order: "asc" } }),
  ]);
  if (!p) notFound();
  const photos = p.photos.map((ph) => {
    const pub = toPublicImage(ph);
    return {
      id: ph.id, alt: ph.alt, caption: ph.caption ?? "", status: ph.status, error: ph.errorMessage,
      thumb: pub ? pub.srcSet.split(", ")[0].split(" ")[0] : null, name: ph.originalName, width: ph.width, height: ph.height,
    };
  });
  const status = { DRAFT: "Чернова", PUBLISHED: "Публикуван", ARCHIVED: "Архивиран" }[p.status];

  return (
    <>
      <div className="admin-head">
        <div>
          <p><Link href="/admin/projects">← Проекти</Link></p>
          <h1>{p.title}</h1>
          <p>Статус: <b>{status}</b>{p.status === "PUBLISHED" && <> · <Link href={`/project/${p.slug}`} target="_blank">Виж на сайта ↗</Link></>}</p>
        </div>
        <div className="row">
          {p.status !== "PUBLISHED" && <form action={setProjectStatus.bind(null, p.id, "PUBLISHED")}><button className="btn btn-gold btn-sm">Публикувай</button></form>}
          {p.status === "PUBLISHED" && <form action={setProjectStatus.bind(null, p.id, "DRAFT")}><button className="btn btn-ghost btn-sm">Свали от сайта</button></form>}
          {p.status !== "ARCHIVED" && <form action={setProjectStatus.bind(null, p.id, "ARCHIVED")}><button className="btn btn-ghost btn-sm">Архивирай</button></form>}
        </div>
      </div>

      <section className="panel">
        <h2>Снимки</h2>
        <p className="hint">Всяка качена снимка получава автоматично официалния воден знак. Оригиналът се пази в частно хранилище. Плъзнете снимките, за да ги подредите.</p>
        <PhotoManager projectId={p.id} coverId={p.coverPhotoId} initial={photos} />
      </section>

      <form action={updateProject.bind(null, p.id)} className="panel form">
        <h2>Данни за проекта</h2>
        <div className="grid-2">
          <div className="field"><label htmlFor="title">Заглавие</label><input id="title" name="title" className="input" defaultValue={p.title} required maxLength={160} /></div>
          <div className="field"><label htmlFor="slug">Адрес (slug)</label><input id="slug" name="slug" className="input" defaultValue={p.slug} maxLength={90} /><span className="hint">/project/{p.slug}</span></div>
        </div>
        <div className="grid-3">
          <div className="field"><label htmlFor="categoryId">Категория</label>
            <select id="categoryId" name="categoryId" className="select" defaultValue={p.categoryId ?? ""}>
              <option value="">Без категория</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          <div className="field"><label htmlFor="order">Подредба</label><input id="order" name="order" type="number" className="input" defaultValue={p.order} /></div>
          <div className="field"><span className="label">Начална страница</span><label className="toggle"><input type="checkbox" name="featured" defaultChecked={p.featured} /> Избран проект</label></div>
        </div>
        <div className="field"><label htmlFor="description">Описание</label><textarea id="description" name="description" className="textarea" defaultValue={p.description ?? ""} maxLength={5000} /></div>
        <div className="grid-2">
          <div className="field"><label htmlFor="seoTitle">SEO заглавие</label><input id="seoTitle" name="seoTitle" className="input" defaultValue={p.seoTitle ?? ""} maxLength={160} /></div>
          <div className="field"><label htmlFor="seoDescription">SEO описание</label><input id="seoDescription" name="seoDescription" className="input" defaultValue={p.seoDescription ?? ""} maxLength={300} /></div>
        </div>
        <div><button className="btn btn-gold btn-sm" type="submit">Запази</button></div>
      </form>

      <form action={deleteProject.bind(null, p.id)} className="panel form" style={{ borderColor: "rgba(224,122,107,.4)" }}>
        <h2>Изтриване</h2>
        <p className="hint">Изтриването премахва проекта, всички негови снимки и оригиналите им. Действието е необратимо. За потвърждение въведете точното заглавие: <b>{p.title}</b></p>
        {error === "confirm" && <div className="alert alert-err" role="alert">Заглавието не съвпада – проектът не е изтрит.</div>}
        <div className="row">
          <input name="confirm" className="input" placeholder="Заглавие на проекта" aria-label="Потвърждение" style={{ flex: "1 1 240px", width: "auto" }} autoComplete="off" />
          <button className="btn btn-danger btn-sm" type="submit">Изтрий окончателно</button>
        </div>
      </form>
    </>
  );
}
