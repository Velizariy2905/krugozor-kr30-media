"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Uploader from "./Uploader";
import { setSiteImage } from "../actions";

/** Upload / replace / remove the hero portrait or the About portrait (site images are not watermarked by default). */
export default function SiteImagePicker({ slot, current, note }: { slot: "hero" | "portrait"; current: string | null; note: string }) {
  const [thumb, setThumb] = useState(current);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="grid-2">
      <div className="wm-preview" style={{ minHeight: 200 }}>
        {thumb ? <img src={thumb} alt="Текущо изображение" /> : <span className="hint" style={{ padding: 16, textAlign: "center" }}>Няма качено изображение – показва се документираният заместител (монограм).</span>}
      </div>
      <div className="form">
        <p className="hint">{note}</p>
        <Uploader
          extra={{ purpose: "SITE" }}
          multiple={false}
          label="Качи оригинален портрет"
          onUploaded={(r) => {
            if (r.status !== "READY") return;
            start(async () => { await setSiteImage(slot, r.id); setThumb(r.thumb); router.refresh(); });
          }}
        />
        {thumb && (
          <button type="button" className="btn btn-danger btn-sm" disabled={pending} style={{ justifySelf: "start" }}
            onClick={() => confirm("Да премахна ли изображението от сайта?") && start(async () => { await setSiteImage(slot, null); setThumb(null); router.refresh(); })}>
            Премахни от сайта
          </button>
        )}
      </div>
    </div>
  );
}
