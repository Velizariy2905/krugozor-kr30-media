import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { updateInquiry } from "../../../actions";
import type { InquiryStatus } from "@prisma/client";

const LABELS: Record<InquiryStatus, string> = {
  NEW: "Ново", REVIEWED: "Прегледано", REPLIED: "Отговорено", CONFIRMED: "Потвърдено", CLOSED: "Приключено", ARCHIVED: "Архивирано",
};

export default async function InquiryDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  let i = await prisma.inquiry.findUnique({ where: { id } });
  if (!i) notFound();
  if (i.status === "NEW") i = await prisma.inquiry.update({ where: { id }, data: { status: "REVIEWED" } });
  const rows: [string, string | null][] = [
    ["Имейл", i.email], ["Телефон", i.phone], ["Вид услуга", i.serviceType], ["Предпочитана дата", i.preferredDate],
    ["Местоположение", i.location], ["Бюджет", i.budget], ["Получено", i.createdAt.toLocaleString("bg-BG")],
    ["Имейл известие", i.notificationSent ? "изпратено" : `не е изпратено${i.notificationError ? ` (${i.notificationError})` : ""}`],
  ];
  return (
    <>
      <div className="admin-head"><div><p><Link href="/admin/inquiries">← Запитвания</Link></p><h1>{i.name}</h1></div>
        <a className="btn btn-gold btn-sm" href={`mailto:${encodeURIComponent(i.email)}?subject=${encodeURIComponent("Re: " + i.serviceType)}`}>Отговори по имейл</a></div>
      {saved && <div className="alert alert-ok flash" role="status">Запазено.</div>}
      <section className="panel">
        <dl className="kv">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <h2 style={{ marginTop: 18 }}>Съобщение</h2>
        <div className="inquiry-msg">{i.message}</div>
      </section>
      <form action={updateInquiry.bind(null, i.id)} className="panel form">
        <div className="field"><label htmlFor="status">Статус</label>
          <select id="status" name="status" className="select" defaultValue={i.status}>
            {(Object.keys(LABELS) as InquiryStatus[]).map((k) => <option key={k} value={k}>{LABELS[k]}</option>)}
          </select></div>
        <div className="field"><label htmlFor="adminNotes">Вътрешни бележки</label><textarea id="adminNotes" name="adminNotes" className="textarea" defaultValue={i.adminNotes ?? ""} maxLength={5000} /></div>
        <div><button className="btn btn-gold btn-sm" type="submit">Запази</button></div>
      </form>
    </>
  );
}
