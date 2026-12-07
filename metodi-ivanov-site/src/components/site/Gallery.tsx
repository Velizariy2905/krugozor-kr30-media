"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Close } from "../icons";
import type { PublicImage } from "@/lib/queries";

export default function Gallery({ images, title }: { images: PublicImage[]; title: string }) {
  const [index, setIndex] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const n = images.length;

  const open = (i: number) => {
    lastFocus.current = document.activeElement as HTMLElement;
    setIndex(i);
  };
  const close = useCallback(() => {
    setIndex(null);
    requestAnimationFrame(() => lastFocus.current?.focus());
  }, []);
  const go = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + n) % n)), [n]);

  // shareable deep link: /project/slug#photo-3
  useEffect(() => {
    const m = /^#photo-(\d+)$/.exec(window.location.hash);
    if (m) {
      const i = Number(m[1]) - 1;
      if (i >= 0 && i < n) setIndex(i);
    }
  }, [n]);

  useEffect(() => {
    if (index === null) {
      if (window.location.hash.startsWith("#photo-")) history.replaceState(null, "", window.location.pathname);
      document.body.style.overflow = "";
      return;
    }
    history.replaceState(null, "", `#photo-${index + 1}`);
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Tab" && dialogRef.current) {
        // focus trap
        const f = dialogRef.current.querySelectorAll<HTMLElement>("button");
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    // preload neighbours
    [1, -1].forEach((d) => { const img = new Image(); const t = images[(index + d + n) % n]; img.srcset = t.srcSet; img.sizes = "100vw"; img.src = t.src; });
    return () => window.removeEventListener("keydown", onKey);
  }, [index, close, go, images, n]);

  const cur = index !== null ? images[index] : null;

  return (
    <>
      <div className="gallery">
        {images.map((img, i) => (
          <figure key={img.id} data-reveal>
            <button type="button" onClick={() => open(i)} aria-label={`Отвори снимка ${i + 1} от ${n}${img.alt ? `: ${img.alt}` : ""}`}>
              <img
                src={img.src}
                srcSet={img.srcSet}
                sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw"
                width={img.width}
                height={img.height}
                alt={img.alt || `${title} — снимка ${i + 1}`}
                loading={i < 3 ? "eager" : "lazy"}
                decoding="async"
              />
            </button>
            {img.caption && <figcaption>{img.caption}</figcaption>}
          </figure>
        ))}
      </div>

      {cur && index !== null && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} — снимка ${index + 1} от ${n}`}
          tabIndex={-1}
          ref={dialogRef}
          onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
            touchX.current = null;
          }}
        >
          <div className="lightbox-bar">
            <span aria-live="polite">{index + 1} / {n}</span>
            <button type="button" className="icon-btn" onClick={close} aria-label="Затвори (Esc)"><Close /></button>
          </div>
          <div className="lightbox-stage" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
            <img key={cur.id} src={cur.src} srcSet={cur.srcSet} sizes="100vw" alt={cur.alt || `${title} — снимка ${index + 1}`} width={cur.width} height={cur.height} draggable={false} onContextMenu={(e) => e.preventDefault()} />
            {n > 1 && (
              <>
                <button type="button" className="icon-btn lightbox-prev" onClick={() => go(-1)} aria-label="Предишна снимка"><ArrowLeft /></button>
                <button type="button" className="icon-btn lightbox-next" onClick={() => go(1)} aria-label="Следваща снимка"><ArrowRight /></button>
              </>
            )}
          </div>
          <div className="lightbox-caption">{cur.caption || cur.title || ""}</div>
        </div>
      )}
    </>
  );
}
