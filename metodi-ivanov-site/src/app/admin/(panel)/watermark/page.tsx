import { prisma } from "@/lib/db";
import { getGlobalWatermark } from "@/lib/image-pipeline";
import WatermarkSettingsForm from "./WatermarkSettingsForm";

export default async function WatermarkAdmin() {
  const s = await getGlobalWatermark();
  const photos = await prisma.photograph.findMany({
    where: { status: "READY", purpose: "PORTFOLIO" },
    orderBy: { createdAt: "desc" },
    take: 40,
    select: { id: true, originalName: true, alt: true, project: { select: { title: true } } },
  });
  return (
    <>
      <div className="admin-head"><div><h1>Воден знак</h1><p>Официалният воден знак се вгражда във всяка публична версия на снимките от портфолиото.</p></div></div>
      <div className="panel panel-warn">
        <p style={{ margin: 0 }} className="hint">Водният знак затруднява неразрешеното използване, но не гарантира авторскоправна защита. Оригиналите никога не се променят – при всяка промяна публичните версии се генерират наново от тях, така че знакът не може да се приложи два пъти.</p>
      </div>
      <WatermarkSettingsForm
        initial={{
          enabled: s.enabled, adaptiveContrast: s.adaptiveContrast, position: s.position,
          scale: +(s.scale * 100).toFixed(1), opacity: Math.round(s.opacity * 100),
          marginX: +(s.marginX * 100).toFixed(1), marginY: +(s.marginY * 100).toFixed(1),
        }}
        photos={photos.map((p) => ({ id: p.id, label: `${p.project?.title ?? "—"} · ${p.alt || p.originalName}`.slice(0, 90) }))}
      />
    </>
  );
}
