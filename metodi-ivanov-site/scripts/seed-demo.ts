/**
 * DEMONSTRATION CONTENT ONLY.
 * Generates procedural placeholder images (no real people, no third-party photos) and runs them through
 * the real upload + watermark pipeline. All projects/photos are flagged isDemo and titled "[Демо] …";
 * the public site shows a "Демо" badge. Remove with:  npm run seed:demo -- --remove
 */
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";
import { ingestPhoto, deletePhotoFiles } from "../src/lib/image-pipeline";

const prisma = new PrismaClient();

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function ridge(r: () => number, W: number, base: number, amp: number, steps: number) {
  let d = `M0 ${base}`;
  let y = base;
  for (let i = 1; i <= steps; i++) {
    y = Math.max(base - amp, Math.min(base + amp * 0.4, y + (r() - 0.5) * amp * 0.9));
    d += ` L${Math.round((W / steps) * i)} ${Math.round(y)}`;
  }
  return d;
}

const grain = `<filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.10 0"/></filter>`;

function mountains(seed: number, W: number, H: number, sky: [string, string, string], layers: string[], sunX: number) {
  const r = rng(seed);
  const paths = layers.map((c, i) => {
    const base = H * (0.42 + i * 0.12);
    return `<path d="${ridge(r, W, base, H * (0.22 - i * 0.03), 22 + i * 6)} L${W} ${H} L0 ${H} Z" fill="${c}"/>` +
      `<rect y="${base - H * 0.05}" width="${W}" height="${H * 0.12}" fill="url(#haze)" opacity="${0.35 - i * 0.06}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".55" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>
<radialGradient id="sun" cx="${sunX}" cy=".42" r=".35"><stop offset="0" stop-color="#fff3d6" stop-opacity=".95"/><stop offset=".25" stop-color="#f3c983" stop-opacity=".5"/><stop offset="1" stop-color="#f3c983" stop-opacity="0"/></radialGradient>
<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dcb0" stop-opacity="0"/><stop offset=".5" stop-color="#f6dcb0" stop-opacity=".6"/><stop offset="1" stop-color="#f6dcb0" stop-opacity="0"/></linearGradient>${grain}</defs>
<rect width="100%" height="100%" fill="url(#sky)"/><rect width="100%" height="100%" fill="url(#sun)"/>${paths.join("")}
<rect width="100%" height="100%" filter="url(#g)"/></svg>`;
}

function coast(seed: number, W: number, H: number) {
  const r = rng(seed);
  const lights = Array.from({ length: 140 }, () => {
    const x = W * (0.35 + r() * 0.5), y = H * (0.42 + r() * 0.2), s = 2 + r() * 6;
    return `<circle cx="${x}" cy="${y}" r="${s}" fill="#ffd79a" opacity="${0.4 + r() * 0.6}"/><circle cx="${x}" cy="${y}" r="${s * 5}" fill="#ffb85c" opacity="0.06"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2740"/><stop offset=".45" stop-color="#c9875a"/><stop offset=".5" stop-color="#e9b77c"/></linearGradient>
<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3c55"/><stop offset="1" stop-color="#0d141f"/></linearGradient>${grain}</defs>
<rect width="100%" height="55%" fill="url(#s)"/><rect y="${H * 0.5}" width="100%" height="50%" fill="url(#sea)"/>
<path d="M${W * 0.3} ${H * 0.62} C ${W * 0.45} ${H * 0.4}, ${W * 0.7} ${H * 0.38}, ${W} ${H * 0.4} L${W} ${H * 0.8} L${W * 0.3} ${H * 0.8} Z" fill="#1a1a1f"/>
${lights}<rect y="${H * 0.62}" width="100%" height="2" fill="#f4c98c" opacity=".25"/>
<rect width="100%" height="100%" filter="url(#g)"/></svg>`;
}

function night(seed: number, W: number, H: number) {
  const r = rng(seed);
  const streaks = Array.from({ length: 18 }, () => {
    const y = H * (0.45 + r() * 0.25), w = W * (0.2 + r() * 0.5), x = r() * W * 0.6;
    return `<rect x="${x}" y="${y}" width="${w}" height="${2 + r() * 5}" rx="3" fill="${r() > 0.5 ? "#ffe2b0" : "#d94a3a"}" opacity="${0.3 + r() * 0.6}"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><radialGradient id="h" cx=".7" cy=".55" r=".5"><stop offset="0" stop-color="#3a3b40"/><stop offset="1" stop-color="#070708"/></radialGradient>
<radialGradient id="lamp" cx=".72" cy=".5" r=".08"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#cfe3ff" stop-opacity="0"/></radialGradient>
<filter id="b"><feGaussianBlur stdDeviation="6"/></filter>${grain}</defs>
<rect width="100%" height="100%" fill="url(#h)"/><g filter="url(#b)">${streaks}</g>
<path d="M${W * 0.18} ${H * 0.72} Q ${W * 0.45} ${H * 0.42} ${W * 0.95} ${H * 0.5} L${W} ${H * 0.75} Z" fill="#0d0d10"/>
<rect width="100%" height="100%" fill="url(#lamp)"/><rect width="100%" height="100%" filter="url(#g)"/></svg>`;
}

function bokeh(seed: number, W: number, H: number, warm: boolean) {
  const r = rng(seed);
  const dots = Array.from({ length: 60 }, () => {
    const x = r() * W, y = r() * H, s = 20 + r() * 120;
    return `<circle cx="${x}" cy="${y}" r="${s}" fill="${warm ? (r() > 0.5 ? "#f2c58a" : "#d58b5c") : "#e8e2d6"}" opacity="${0.08 + r() * 0.3}"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${warm ? "#3b2a22" : "#f1ede6"}"/><stop offset="1" stop-color="${warm ? "#120d0b" : "#cfc8bd"}"/></linearGradient>
<filter id="b"><feGaussianBlur stdDeviation="18"/></filter>${grain}</defs>
<rect width="100%" height="100%" fill="url(#bg)"/><g filter="url(#b)">${dots}</g><rect width="100%" height="100%" filter="url(#g)"/></svg>`;
}

function fog(seed: number, W: number, H: number) {
  // bright, high-key image – used to verify watermark visibility on light photographs
  return mountains(seed, W, H, ["#fbfaf7", "#f1ede5", "#e7e1d6"], ["#d9d3c8", "#cbc4b7", "#bdb5a6"], 0.3);
}

const PROJECTS = [
  {
    title: "[Демо] Златен час в планината", slug: "demo-zlaten-chas", category: "peyzazhi", featured: true,
    description: "Демонстрационен проект с процедурно генерирани изображения. Заменете го с оригинални снимки от администрацията.",
    images: [
      () => mountains(11, 2400, 1600, ["#3d3346", "#c98a5e", "#f2c98f"], ["#4a3a3f", "#33282e", "#1f1a1f", "#121014"], 0.68),
      () => mountains(23, 2400, 1600, ["#28304a", "#a7705a", "#e8b77e"], ["#3c3641", "#2a2530", "#1a171d"], 0.25),
      () => fog(7, 2400, 1600),
      () => mountains(31, 1600, 2400, ["#2c2838", "#b47a58", "#f0c48c"], ["#45373d", "#2e252b", "#1b171b"], 0.5),
    ],
  },
  {
    title: "[Демо] Светлина и сянка", slug: "demo-svetlina-i-syanka", category: "portreti", featured: true,
    description: "Демонстрационен проект. Тук ще бъдат портретите – добавят се само с разрешение на заснетите хора.",
    images: [() => bokeh(5, 1600, 2200, true), () => bokeh(9, 2200, 1600, false), () => bokeh(13, 1600, 2200, true)],
  },
  {
    title: "[Демо] Крайбрежни светлини", slug: "demo-kraybrezhni-svetlini", category: "patuvaniya", featured: true,
    description: "Демонстрационен проект за категория „Пътувания“.",
    images: [() => coast(3, 2400, 1600), () => coast(17, 2400, 1600)],
  },
  {
    title: "[Демо] Нощни линии", slug: "demo-noshtni-linii", category: "avtomobili", featured: true,
    description: "Демонстрационен проект за категория „Автомобили“ – тъмни кадри за проверка на водния знак.",
    images: [() => night(2, 2400, 1600), () => night(8, 2400, 1600), () => night(21, 1600, 2000)],
  },
];

async function remove() {
  const photos = await prisma.photograph.findMany({ where: { isDemo: true }, select: { id: true } });
  for (const p of photos) await deletePhotoFiles(p.id);
  await prisma.project.updateMany({ where: { isDemo: true }, data: { coverPhotoId: null } });
  await prisma.photograph.deleteMany({ where: { isDemo: true } });
  const r = await prisma.project.deleteMany({ where: { isDemo: true } });
  console.log(`Removed ${r.count} demo projects and ${photos.length} demo photos.`);
}

async function main() {
  if (process.argv.includes("--remove")) return remove();
  for (const [order, def] of PROJECTS.entries()) {
    if (await prisma.project.findUnique({ where: { slug: def.slug } })) {
      console.log(`skip ${def.slug} (exists)`);
      continue;
    }
    const cat = await prisma.category.findUnique({ where: { slug: def.category } });
    const project = await prisma.project.create({
      data: {
        title: def.title, slug: def.slug, description: def.description, categoryId: cat?.id,
        status: "PUBLISHED", featured: def.featured, order, isDemo: true, publishedAt: new Date(),
      },
    });
    let first: string | null = null;
    for (const [i, make] of def.images.entries()) {
      const buf = await sharp(Buffer.from(make())).jpeg({ quality: 92 }).toBuffer();
      const photo = await ingestPhoto({
        buffer: buf, originalName: `demo-${def.slug}-${i + 1}.jpg`, projectId: project.id,
        alt: `${def.title.replace("[Демо] ", "")} – демонстрационно изображение ${i + 1}`, isDemo: true,
      });
      first ??= photo.id;
      console.log(`  ${def.slug} #${i + 1}: ${photo.status}`);
    }
    if (first) await prisma.project.update({ where: { id: project.id }, data: { coverPhotoId: first } });
  }
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
