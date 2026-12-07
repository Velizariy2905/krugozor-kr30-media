import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getGlobalWatermark } from "@/lib/image-pipeline";
import { mergeOverride } from "@/lib/watermark";
import { savePhotoWatermark } from "../../../actions";
import WatermarkControls from "../../WatermarkControls";
import PhotoMetaForm from "./PhotoMetaForm";

export default async function PhotoDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { id } = await params;
  const { saved, error } = await searchParams;
  const p = await prisma.photograph.findUnique({ where: { id }, include: { derivatives: { orderBy: { width: "asc" } }, project: { select: { id: true, title: true } } } });
  if (!p) notFound();
  const global = await getGlobalWatermark();
  const eff = mergeOverride(global, p.watermarkOverride);
  return (
    <>
      <div className="admin-head">
        <div>
          <p>{p.project ? <Link href={`/admin/projects/${p.project.id}`}>← {p.project.title}</Link> : <Link href="/admin/photos">← Снимки</Link>}</p>
          <h1 style={{ overflowWrap: "anywhere" }}>{p.originalName}</h1>
          <p>{p.width}×{p.height} px · {(p.sizeBytes / 1e6).toFixed(1)} MB · {p.mimeType} · версия {p.derivativeVersion}</p>
        </div>
        <a className="btn btn-ghost btn-sm" href={`/admin/api/photos/${p.id}/original`}>Изтегли оригинала</a>
      </div>
      {saved && <div className="alert alert-ok flash" role="status">Запазено и регенерирано от оригинала.</div>}
      {(error || p.errorMessage) && <div className="alert alert-err flash" role="alert">{p.errorMessage || "Обработката не успя."}</div>}

      <PhotoMetaForm id={p.id} alt={p.alt} caption={p.caption ?? ""} title={p.title ?? ""} />

      <form action={savePhotoWatermark.bind(null, p.id)} className="panel">
        <h2>Воден знак за тази снимка</h2>
        <div className="row" style={{ marginBottom: 10 }}>
          <label className="toggle"><input type="checkbox" name="watermarkEnabled" defaultChecked={p.watermarkEnabled} /> Воден знак включен</label>
          <label className="toggle"><input type="checkbox" name="override" defaultChecked={Boolean(p.watermarkOverride)} /> Индивидуални настройки (иначе – глобалните)</label>
        </div>
        {p.purpose === "PORTFOLIO" && !p.watermarkEnabled && <p className="field-error">Внимание: снимка от портфолиото без воден знак.</p>}
        <WatermarkControls
          fixedPhotoId={p.id}
          initial={{ enabled: true, adaptiveContrast: global.adaptiveContrast, position: eff.position, scale: +(eff.scale * 100).toFixed(1), opacity: Math.round(eff.opacity * 100), marginX: +(eff.marginX * 100).toFixed(1), marginY: +(eff.marginY * 100).toFixed(1) }}
        />
        <div style={{ marginTop: 14 }}><button className="btn btn-gold btn-sm" type="submit">Запази и регенерирай</button></div>
      </form>

      <section className="panel table-wrap">
        <h2>Публични версии</h2>
        <table className="table">
          <thead><tr><th>Ширина</th><th>Формат</th><th>Размер</th><th>Воден знак</th><th>URL</th></tr></thead>
          <tbody>
            {p.derivatives.map((d) => (
              <tr key={d.id}><td>{d.width}×{d.height}</td><td>{d.format}</td><td>{(d.sizeBytes / 1024).toFixed(0)} KB</td><td>{d.watermarked ? "да" : "не"}</td><td><a href={`/media/${d.key}`} target="_blank" rel="noreferrer">отвори ↗</a></td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
