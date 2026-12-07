"use client";

import { useEffect, useRef, useState } from "react";

export type WmValues = { position: string; scale: number; opacity: number; marginX: number; marginY: number; enabled: boolean; adaptiveContrast: boolean };

const POS: [string, string][] = [
  ["BOTTOM_RIGHT", "Долу вдясно"], ["BOTTOM_LEFT", "Долу вляво"], ["CENTER", "Център"], ["TOP_RIGHT", "Горе вдясно"], ["TOP_LEFT", "Горе вляво"],
];

/** Controls (named form inputs, values in %) + live server-rendered preview from the private original. */
export default function WatermarkControls({
  initial, photos, fixedPhotoId, showGlobalToggles,
}: { initial: WmValues; photos?: { id: string; label: string }[]; fixedPhotoId?: string; showGlobalToggles?: boolean }) {
  const [v, setV] = useState(initial);
  const [photoId, setPhotoId] = useState(fixedPhotoId || photos?.[0]?.id || "");
  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastUrl = useRef<string | null>(null);

  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await fetch("/admin/api/watermark/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...v, photoId }),
        });
        if (!r.ok) throw new Error();
        const url = URL.createObjectURL(await r.blob());
        if (lastUrl.current) URL.revokeObjectURL(lastUrl.current);
        lastUrl.current = url;
        setSrc(url);
        setErr("");
      } catch {
        setErr("Прегледът не можа да се генерира.");
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer.current);
  }, [v, photoId]);

  const set = <K extends keyof WmValues>(k: K, val: WmValues[K]) => setV((s) => ({ ...s, [k]: val }));
  const range = (k: "scale" | "opacity" | "marginX" | "marginY", label: string, min: number, max: number, step: number) => (
    <div className="field">
      <label htmlFor={`wm-${k}`}>{label}: <b>{v[k]}%</b></label>
      <input id={`wm-${k}`} name={k} type="range" className="range" min={min} max={max} step={step} value={v[k]} onChange={(e) => set(k, Number(e.target.value))} />
    </div>
  );

  return (
    <div className="wm-layout">
      <div className="form">
        {showGlobalToggles && (
          <>
            <label className="toggle"><input type="checkbox" name="enabled" checked={v.enabled} onChange={(e) => set("enabled", e.target.checked)} /> Автоматичен воден знак за всички снимки от портфолиото</label>
            <label className="toggle"><input type="checkbox" name="adaptiveContrast" checked={v.adaptiveContrast} onChange={(e) => set("adaptiveContrast", e.target.checked)} /> Адаптивен контраст (лека сянка върху светли участъци)</label>
          </>
        )}
        <div className="field">
          <span className="label">Позиция</span>
          <div className="seg" role="radiogroup" aria-label="Позиция">
            {POS.map(([val, label]) => (
              <label key={val}><input type="radio" name="position" value={val} checked={v.position === val} onChange={() => set("position", val)} />{label}</label>
            ))}
          </div>
        </div>
        {range("scale", "Размер (% от ширината)", 4, 40, 0.5)}
        {range("opacity", "Непрозрачност", 10, 100, 1)}
        {range("marginX", "Хоризонтален отстъп", 0, 12, 0.5)}
        {range("marginY", "Вертикален отстъп", 0, 12, 0.5)}
        {!fixedPhotoId && photos && photos.length > 0 && (
          <div className="field">
            <label htmlFor="wm-photo">Снимка за преглед</label>
            <select id="wm-photo" className="select" value={photoId} onChange={(e) => setPhotoId(e.target.value)}>
              {photos.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </div>
        )}
      </div>
      <div>
        <div className="wm-preview" aria-live="polite">
          {src ? <img src={src} alt="Преглед на водния знак" /> : <span className="hint">Генериране на преглед…</span>}
          {loading && <span className="loading">обновяване…</span>}
        </div>
        {err && <p className="field-error">{err}</p>}
        <p className="hint">Прегледът се генерира на сървъра от частния оригинал със същия алгоритъм като публичните версии.</p>
      </div>
    </div>
  );
}
