"use client";

import { useRef, useState } from "react";

export type UploadResult = { id: string; status: string; thumb: string | null; error?: string | null; width: number; height: number };
type Item = { key: string; name: string; progress: number; state: "queued" | "uploading" | "processing" | "done" | "error"; message?: string };

const ACCEPT = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

function uploadOne(file: File, extra: Record<string, string>, onProgress: (p: number) => void): Promise<{ ok: boolean; data: UploadResult & { error?: string } }> {
  return new Promise((resolve) => {
    const fd = new FormData();
    fd.append("file", file);
    Object.entries(extra).forEach(([k, v]) => fd.append(k, v));
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/admin/api/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let data: UploadResult & { error?: string };
      try { data = JSON.parse(xhr.responseText); } catch { data = { error: "Неочакван отговор от сървъра" } as never; }
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, data });
    };
    xhr.onerror = () => resolve({ ok: false, data: { error: "Мрежова грешка" } as never });
    xhr.send(fd);
  });
}

/** Drag-and-drop batch uploader. Files are uploaded one after another with per-file progress. */
export default function Uploader({
  extra, multiple = true, onUploaded, label,
}: { extra: Record<string, string>; multiple?: boolean; onUploaded: (r: UploadResult) => void; label?: string }) {
  const [items, setItems] = useState<Item[]>([]);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const busy = items.some((i) => i.state === "uploading" || i.state === "processing" || i.state === "queued");

  const patch = (key: string, p: Partial<Item>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)));

  async function handle(files: FileList | File[]) {
    const arr = Array.from(files).slice(0, multiple ? 100 : 1);
    const queued = arr.map((f, i) => ({ key: `${Date.now()}-${i}-${f.name}`, name: f.name, progress: 0, state: "queued" as const }));
    setItems((l) => [...l.filter((x) => x.state !== "done"), ...queued]);
    for (let i = 0; i < arr.length; i++) {
      const it = queued[i];
      if (arr[i].size > 40 * 1024 * 1024) { patch(it.key, { state: "error", message: "Файлът е по-голям от 40 MB." }); continue; }
      patch(it.key, { state: "uploading" });
      const r = await uploadOne(arr[i], extra, (p) => patch(it.key, { progress: p, state: p >= 1 ? "processing" : "uploading" }));
      if (r.ok) {
        patch(it.key, { state: "done", progress: 1, message: "Готово – воден знак приложен" });
        onUploaded(r.data);
      } else {
        patch(it.key, { state: "error", message: r.data.error || "Неуспешно качване" });
        if (r.data.id) onUploaded(r.data);
      }
    }
  }

  return (
    <div>
      <div
        className={`dropzone${over ? " is-over" : ""}`}
        role="button"
        tabIndex={0}
        aria-label={label || "Качи снимки"}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), input.current?.click())}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files.length) handle(e.dataTransfer.files); }}
      >
        <strong>{label || "Пуснете снимки тук"}</strong> или натиснете, за да изберете.<br />
        <span className="hint">JPEG, PNG или WebP · до 40 MB · {multiple ? "може няколко наведнъж" : "един файл"}</span>
        <input ref={input} type="file" accept={ACCEPT} multiple={multiple} hidden data-testid="file-input"
          onChange={(e) => { if (e.target.files?.length) handle(e.target.files); e.target.value = ""; }} />
      </div>
      {items.length > 0 && (
        <div className="uploads" aria-live="polite">
          {items.map((i) => (
            <div key={i.key} className="upload-item">
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i.name}</span>
              <span className={i.state === "error" ? "field-error" : "hint"}>
                {i.state === "queued" && "в опашката"}
                {i.state === "uploading" && `${Math.round(i.progress * 100)}%`}
                {i.state === "processing" && "обработка и воден знак…"}
                {(i.state === "done" || i.state === "error") && i.message}
              </span>
              <div className="progress"><span style={{ width: `${Math.round(i.progress * 100)}%` }} /></div>
            </div>
          ))}
          {!busy && <button type="button" className="btn btn-ghost btn-sm" style={{ justifySelf: "start" }} onClick={() => setItems([])}>Изчисти списъка</button>}
        </div>
      )}
    </div>
  );
}
