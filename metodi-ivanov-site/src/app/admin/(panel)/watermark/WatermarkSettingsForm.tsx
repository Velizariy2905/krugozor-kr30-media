"use client";

import { useEffect, useState, useTransition } from "react";
import WatermarkControls, { type WmValues } from "../WatermarkControls";
import { regenerateChunk, saveWatermark, staleCount } from "../../actions";

export default function WatermarkSettingsForm({ initial, photos }: { initial: WmValues; photos: { id: string; label: string }[] }) {
  const [saved, setSaved] = useState("");
  const [pending, start] = useTransition();
  const [stale, setStale] = useState<{ stale: number; total: number } | null>(null);
  const [run, setRun] = useState<{ processed: number; done: number; failed: number; running: boolean } | null>(null);

  const refreshStale = () => staleCount().then(setStale);
  useEffect(() => { refreshStale(); }, []);

  async function regenerate(onlyStale: boolean) {
    if (!confirm(onlyStale ? "Да регенерирам ли снимките с остарели настройки?" : "Да регенерирам ли ВСИЧКИ публични версии от оригиналите?")) return;
    let cursor: string | null = null;
    const acc = { processed: 0, done: 0, failed: 0, running: true };
    setRun({ ...acc });
    do {
      const r: Awaited<ReturnType<typeof regenerateChunk>> = await regenerateChunk(cursor, onlyStale);
      acc.processed += r.processed; acc.done += r.done; acc.failed += r.failed;
      setRun({ ...acc });
      cursor = r.next;
    } while (cursor);
    setRun({ ...acc, running: false });
    refreshStale();
  }

  return (
    <>
      <form
        className="panel"
        action={(fd) => start(async () => { await saveWatermark(fd); setSaved("Настройките са запазени. Регенерирайте снимките, за да ги приложите към вече качените."); refreshStale(); })}
      >
        <WatermarkControls initial={initial} photos={photos} showGlobalToggles />
        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn btn-gold btn-sm" type="submit" disabled={pending}>{pending ? "Запазване…" : "Запази глобалните настройки"}</button>
          {saved && <span className="hint" role="status">{saved}</span>}
        </div>
      </form>
      <section className="panel">
        <h2>Пакетно регенериране</h2>
        <p className="hint">
          {stale ? <>Снимки с остарели настройки: <b>{stale.stale}</b> от {stale.total}.</> : "Проверка…"}
        </p>
        <div className="row">
          <button type="button" className="btn btn-gold btn-sm" disabled={run?.running} onClick={() => regenerate(true)}>Регенерирай остарелите</button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={run?.running} onClick={() => regenerate(false)}>Регенерирай всички</button>
        </div>
        {run && (
          <p className="hint" role="status" style={{ marginTop: 10 }}>
            {run.running ? "В процес… " : "Завършено. "}Прегледани: {run.processed} · обновени: {run.done}{run.failed ? ` · неуспешни: ${run.failed}` : ""}
          </p>
        )}
      </section>
    </>
  );
}
