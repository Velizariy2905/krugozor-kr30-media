import Link from "next/link";
import { prisma } from "@/lib/db";
import { areaSize } from "@/lib/storage";
import { getContent } from "@/lib/settings";
import { mailConfigured } from "@/lib/mail";

const fmt = (b: number) => (b > 1e9 ? `${(b / 1e9).toFixed(2)} GB` : `${(b / 1e6).toFixed(1)} MB`);
const STATUS: Record<string, string> = { NEW: "Ново", REVIEWED: "Прегледано", REPLIED: "Отговорено", CONFIRMED: "Потвърдено", CLOSED: "Приключено", ARCHIVED: "Архивирано" };

export default async function Dashboard() {
  const [total, published, drafts, photos, failed, demo, inquiries, uploads, priv, pub, c, socials] = await Promise.all([
    prisma.project.count(),
    prisma.project.count({ where: { status: "PUBLISHED" } }),
    prisma.project.count({ where: { status: "DRAFT" } }),
    prisma.photograph.count({ where: { purpose: "PORTFOLIO" } }),
    prisma.photograph.count({ where: { status: "FAILED" } }),
    prisma.project.count({ where: { isDemo: true } }),
    prisma.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.photograph.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { project: { select: { title: true, id: true } } } }),
    areaSize("private"),
    areaSize("public"),
    getContent(),
    prisma.socialLink.count({ where: { enabled: true } }),
  ]);

  const todo: { text: string; href: string }[] = [];
  if (!c.hero.imageId) todo.push({ text: "Липсва оригинален портрет за началната страница (сега се показва монограмът).", href: "/admin/home" });
  if (!c.about.portraitId) todo.push({ text: "Липсва портрет за секция „За мен“.", href: "/admin/about" });
  if (c.about.body.includes("[Тук собственикът")) todo.push({ text: "Биографията съдържа текст-заместител.", href: "/admin/about" });
  if (!c.contact.email && !c.contact.phone) todo.push({ text: "Няма потвърдени данни за контакт (имейл/телефон).", href: "/admin/settings" });
  if (!socials) todo.push({ text: "Няма добавен Instagram профил или други социални мрежи.", href: "/admin/settings" });
  if (demo) todo.push({ text: `${demo} демонстрационни проекта – заменете ги с оригинални снимки.`, href: "/admin/projects" });
  if (!mailConfigured()) todo.push({ text: "Имейл известията не са конфигурирани (SMTP) – запитванията се пазят само в панела.", href: "/admin/inquiries" });
  if (failed) todo.push({ text: `${failed} снимки с неуспешна обработка.`, href: "/admin/photos?status=FAILED" });

  return (
    <>
      <div className="admin-head"><div><h1>Табло</h1><p>Преглед на сайта и съдържанието.</p></div>
        <Link href="/admin/projects" className="btn btn-gold btn-sm">+ Нов проект</Link></div>
      <div className="stats">
        <div className="stat"><b>{total}</b><span>Проекти общо</span></div>
        <div className="stat"><b>{published}</b><span>Публикувани</span></div>
        <div className="stat"><b>{drafts}</b><span>Чернови</span></div>
        <div className="stat"><b>{photos}</b><span>Качени снимки</span></div>
        <div className="stat"><b>{fmt(priv)}</b><span>Оригинали (частно)</span></div>
        <div className="stat"><b>{fmt(pub)}</b><span>Публични версии</span></div>
      </div>
      {todo.length > 0 && (
        <section className="panel panel-warn">
          <h2>Решения и съдържание от собственика</h2>
          <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6 }}>
            {todo.map((t) => <li key={t.text}><Link href={t.href}>{t.text}</Link></li>)}
          </ul>
        </section>
      )}
      <div className="grid-2">
        <section className="panel">
          <h2>Последни запитвания</h2>
          {inquiries.length ? (
            <table className="table"><tbody>
              {inquiries.map((i) => (
                <tr key={i.id}>
                  <td><Link href={`/admin/inquiries/${i.id}`}>{i.name}</Link><div className="hint">{i.serviceType}</div></td>
                  <td><span className={`pill${i.status === "NEW" ? " pill-warn" : ""}`}>{STATUS[i.status]}</span></td>
                  <td className="hint">{i.createdAt.toLocaleDateString("bg-BG")}</td>
                </tr>
              ))}
            </tbody></table>
          ) : <p className="hint">Все още няма запитвания.</p>}
        </section>
        <section className="panel">
          <h2>Последни качвания</h2>
          {uploads.length ? (
            <table className="table"><tbody>
              {uploads.map((u) => (
                <tr key={u.id}>
                  <td><Link href={`/admin/photos/${u.id}`}>{u.originalName}</Link><div className="hint">{u.project?.title ?? (u.purpose === "SITE" ? "Изображение за сайта" : "Без проект")}</div></td>
                  <td><span className={`pill ${u.status === "READY" ? "pill-ok" : u.status === "FAILED" ? "pill-err" : "pill-warn"}`}>{u.status === "READY" ? "Готова" : u.status === "FAILED" ? "Грешка" : "Обработва се"}</span></td>
                </tr>
              ))}
            </tbody></table>
          ) : <p className="hint">Все още няма качени снимки.</p>}
        </section>
      </div>
    </>
  );
}
