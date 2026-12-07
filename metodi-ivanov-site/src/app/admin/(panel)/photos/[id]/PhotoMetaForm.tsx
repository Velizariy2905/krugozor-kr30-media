"use client";

import { useState, useTransition } from "react";
import { updatePhotoMeta } from "../../../actions";

export default function PhotoMetaForm({ id, alt, caption, title }: { id: string; alt: string; caption: string; title: string }) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="panel form"
      action={(fd) => start(async () => {
        await updatePhotoMeta(id, { alt: String(fd.get("alt") || ""), caption: String(fd.get("caption") || ""), title: String(fd.get("title") || "") });
        setMsg("Запазено.");
      })}
    >
      <h2>Метаданни</h2>
      <div className="grid-2">
        <div className="field"><label htmlFor="m-title">Заглавие</label><input id="m-title" name="title" className="input" defaultValue={title} maxLength={160} /></div>
        <div className="field"><label htmlFor="m-alt">Алтернативен текст (достъпност и SEO)</label><input id="m-alt" name="alt" className="input" defaultValue={alt} maxLength={300} /></div>
      </div>
      <div className="field"><label htmlFor="m-caption">Надпис</label><input id="m-caption" name="caption" className="input" defaultValue={caption} maxLength={500} /></div>
      <div className="row"><button className="btn btn-gold btn-sm" type="submit" disabled={pending}>Запази</button><span className="hint" role="status">{msg}</span></div>
    </form>
  );
}
