import Link from "next/link";
import { prisma } from "@/lib/db";
import type { InquiryStatus } from "@prisma/client";
import { mailConfigured } from "@/lib/mail";

const STATUS_LABELS: Record<InquiryStatus, string> = {
  NEW: "Ново", REVIEWED: "Прегледано", REPLIED: "Отговорено", CONFIRMED: "Потвърдено", CLOSED: "Приключено", ARCHIVED: "Архивирано",
};

export default async function InquiriesAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const st = status && status in STATUS_LABELS ? (status as InquiryStatus) : undefined;
  const list = await prisma.inquiry.findMany({
    where: st ? { status: st } : { status: { not: "ARCHIVED" } },
    orderBy: { createdAt: "desc" },
    take: 300,
  });
  return (
    <>
      <div className="admin-head"><div><h1>Запитвания</h1><p>{mailConfigured() ? "Имейл известията са включени." : "Имейл известията не са конфигурирани – новите запитвания се виждат само тук."}</p></div></div>
      <nav className="filters" aria-label="Статус">
        <Link href="/admin/inquiries" aria-current={!st ? "page" : undefined}>Активни</Link>
        {(Object.keys(STATUS_LABELS) as InquiryStatus[]).map((k) => (
          <Link key={k} href={`/admin/inquiries?status=${k}`} aria-current={st === k ? "page" : undefined}>{STATUS_LABELS[k]}</Link>
        ))}
      </nav>
      <div className="panel table-wrap">
        <table className="table">
          <thead><tr><th>Дата</th><th>Име</th><th className="hide-sm">Услуга</th><th>Статус</th><th className="hide-sm">Известие</th></tr></thead>
          <tbody>
            {list.map((i) => (
              <tr key={i.id}>
                <td className="hint">{i.createdAt.toLocaleString("bg-BG", { dateStyle: "short", timeStyle: "short" })}</td>
                <td><Link href={`/admin/inquiries/${i.id}`}><b>{i.name}</b></Link><div className="hint">{i.email}</div></td>
                <td className="hide-sm">{i.serviceType}</td>
                <td><span className={`pill${i.status === "NEW" ? " pill-warn" : i.status === "CONFIRMED" ? " pill-ok" : ""}`}>{STATUS_LABELS[i.status]}</span></td>
                <td className="hide-sm hint">{i.notificationSent ? "изпратено" : "не е изпратено"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="hint">Няма запитвания.</p>}
      </div>
    </>
  );
}
