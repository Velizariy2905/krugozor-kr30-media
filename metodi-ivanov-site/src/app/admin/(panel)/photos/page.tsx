import Link from "next/link";
import { prisma } from "@/lib/db";
import { toPublicImage } from "@/lib/queries";
import type { PhotoStatus } from "@prisma/client";

export default async function PhotosAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const st = ["READY", "FAILED", "PROCESSING"].includes(status || "") ? (status as PhotoStatus) : undefined;
  const photos = await prisma.photograph.findMany({
    where: st ? { status: st } : {},
    orderBy: { createdAt: "desc" },
    take: 300,
    include: { derivatives: true, project: { select: { id: true, title: true } } },
  });
  return (
    <>
      <div className="admin-head"><div><h1>Снимки</h1><p>Всички качени снимки. Качването става от страницата на проекта.</p></div></div>
      <nav className="filters" aria-label="Филтър">
        <Link href="/admin/photos" aria-current={!st ? "page" : undefined}>Всички</Link>
        <Link href="/admin/photos?status=READY" aria-current={st === "READY" ? "page" : undefined}>Готови</Link>
        <Link href="/admin/photos?status=FAILED" aria-current={st === "FAILED" ? "page" : undefined}>С грешка</Link>
      </nav>
      <div className="panel table-wrap">
        <table className="table">
          <thead><tr><th></th><th>Файл</th><th className="hide-sm">Проект</th><th className="hide-sm">Размер</th><th>Статус</th><th className="hide-sm">Алт. текст</th></tr></thead>
          <tbody>
            {photos.map((p) => {
              const pub = toPublicImage(p);
              return (
                <tr key={p.id}>
                  <td>{pub ? <img src={pub.srcSet.split(", ")[0].split(" ")[0]} alt="" /> : "—"}</td>
                  <td><Link href={`/admin/photos/${p.id}`}>{p.originalName}</Link>{p.isDemo && <> <span className="pill pill-warn">Демо</span></>}</td>
                  <td className="hide-sm">{p.project ? <Link href={`/admin/projects/${p.project.id}`}>{p.project.title}</Link> : p.purpose === "SITE" ? "Сайт" : "—"}</td>
                  <td className="hide-sm">{p.width}×{p.height}</td>
                  <td><span className={`pill ${p.status === "READY" ? "pill-ok" : p.status === "FAILED" ? "pill-err" : "pill-warn"}`}>{p.status === "READY" ? (p.watermarkEnabled ? "С воден знак" : "Без воден знак") : p.status === "FAILED" ? "Грешка" : "Обработка"}</span></td>
                  <td className="hide-sm">{p.alt ? "✓" : <span className="field-error">липсва</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!photos.length && <p className="hint">Няма снимки.</p>}
      </div>
    </>
  );
}
