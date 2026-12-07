"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Uploader, { type UploadResult } from "./Uploader";
import { deletePhoto, reorderPhotos, reprocessPhoto, setCover, updatePhotoMeta } from "../actions";

type Photo = { id: string; alt: string; caption: string; status: string; error: string | null; thumb: string | null; name: string; width: number; height: number };

export default function PhotoManager({ projectId, coverId, initial }: { projectId: string; coverId: string | null; initial: Photo[] }) {
  const [photos, setPhotos] = useState(initial);
  const [cover, setCoverState] = useState(coverId);
  const [drag, setDrag] = useState<string | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  function onUploaded(r: UploadResult) {
    setPhotos((l) => [...l, { id: r.id, alt: "", caption: "", status: r.status, error: r.error ?? null, thumb: r.thumb, name: "Нова снимка", width: r.width, height: r.height }]);
    if (!cover && r.status === "READY") setCoverState(r.id);
    router.refresh();
  }

  function persistOrder(list: Photo[]) {
    setPhotos(list);
    start(async () => { await reorderPhotos(projectId, list.map((p) => p.id)); setMsg("Подредбата е запазена."); });
  }
  function move(id: string, d: number) {
    const i = photos.findIndex((p) => p.id === id);
    const j = i + d;
    if (j < 0 || j >= photos.length) return;
    const list = [...photos];
    [list[i], list[j]] = [list[j], list[i]];
    persistOrder(list);
  }
  function dropOn(id: string) {
    if (!drag || drag === id) return;
    const list = photos.filter((p) => p.id !== drag);
    const idx = list.findIndex((p) => p.id === id);
    list.splice(idx, 0, photos.find((p) => p.id === drag)!);
    setDrag(null); setTarget(null);
    persistOrder(list);
  }

  return (
    <div>
      <Uploader extra={{ projectId, purpose: "PORTFOLIO" }} onUploaded={onUploaded} />
      <p className="hint" aria-live="polite" style={{ minHeight: 20, marginTop: 8 }}>{pending ? "Запазване…" : msg}</p>
      <div className="photo-grid">
        {photos.map((p, i) => (
          <div
            key={p.id}
            className={`photo-tile${drag === p.id ? " is-dragging" : ""}${target === p.id ? " is-target" : ""}`}
            draggable
            onDragStart={() => setDrag(p.id)}
            onDragEnd={() => { setDrag(null); setTarget(null); }}
            onDragOver={(e) => { e.preventDefault(); setTarget(p.id); }}
            onDrop={(e) => { e.preventDefault(); dropOn(p.id); }}
            data-photo-id={p.id}
          >
            <div className="thumb">
              {p.thumb ? <img src={p.thumb} alt={p.alt || ""} loading="lazy" /> : <span className="hint">няма преглед</span>}
              <span className={`pill ${p.status === "READY" ? "pill-ok" : p.status === "FAILED" ? "pill-err" : "pill-warn"}`}>
                {p.status === "READY" ? "С воден знак" : p.status === "FAILED" ? "Грешка" : "Обработка"}
              </span>
              {cover === p.id && <span className="cover-badge">Корица</span>}
            </div>
            <div className="body">
              {p.error && <span className="field-error">{p.error}</span>}
              <input className="input" placeholder="Алтернативен текст" defaultValue={p.alt} aria-label={`Алтернативен текст за снимка ${i + 1}`} maxLength={300}
                onBlur={(e) => e.target.value !== p.alt && start(async () => { await updatePhotoMeta(p.id, { alt: e.target.value }); setMsg("Алт. текст е запазен."); setPhotos((l) => l.map((x) => x.id === p.id ? { ...x, alt: e.target.value } : x)); })} />
              <input className="input" placeholder="Надпис (по избор)" defaultValue={p.caption} aria-label={`Надпис за снимка ${i + 1}`} maxLength={500}
                onBlur={(e) => e.target.value !== p.caption && start(async () => { await updatePhotoMeta(p.id, { caption: e.target.value }); setMsg("Надписът е запазен."); setPhotos((l) => l.map((x) => x.id === p.id ? { ...x, caption: e.target.value } : x)); })} />
              <div className="actions">
                <button type="button" className="btn btn-ghost" onClick={() => move(p.id, -1)} disabled={i === 0} aria-label="Премести наляво">←</button>
                <button type="button" className="btn btn-ghost" onClick={() => move(p.id, 1)} disabled={i === photos.length - 1} aria-label="Премести надясно">→</button>
                {cover !== p.id && p.status === "READY" && (
                  <button type="button" className="btn btn-ghost" onClick={() => start(async () => { await setCover(projectId, p.id); setCoverState(p.id); setMsg("Корицата е сменена."); })}>Корица</button>
                )}
                {p.status === "FAILED" && (
                  <button type="button" className="btn btn-ghost" onClick={() => start(async () => { const r = await reprocessPhoto(p.id); setMsg(r.ok ? "Обработено успешно." : `Неуспешно: ${r.error}`); router.refresh(); if (r.ok) setPhotos((l) => l.map((x) => x.id === p.id ? { ...x, status: "READY", error: null } : x)); })}>Опитай пак</button>
                )}
                <Link href={`/admin/photos/${p.id}`} className="btn btn-ghost">Детайли</Link>
                <button type="button" className="btn btn-danger" onClick={() => {
                  if (!confirm("Да изтрия ли тази снимка и нейния оригинал? Действието е необратимо.")) return;
                  start(async () => { await deletePhoto(p.id); setPhotos((l) => l.filter((x) => x.id !== p.id)); if (cover === p.id) setCoverState(null); setMsg("Снимката е изтрита."); });
                }}>Изтрий</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {!photos.length && <p className="hint" style={{ marginTop: 12 }}>Проектът още няма снимки.</p>}
    </div>
  );
}
