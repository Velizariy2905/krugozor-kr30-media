/**
 * Idempotent base seed: categories, services, watermark defaults. Never overwrites existing rows.
 * Usage: npm run db:seed
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: "Пейзажи", slug: "peyzazhi", order: 0 },
  { name: "Портрети", slug: "portreti", order: 1 },
  { name: "Пътувания", slug: "patuvaniya", order: 2 },
  { name: "Автомобили", slug: "avtomobili", order: 3 },
];

const SERVICES = [
  {
    slug: "fotografiya", title: "Фотография", icon: "camera", order: 0,
    shortDescription: "Професионални фотосесии, които разказват истински истории.",
    description: "Портретни, лайфстайл, пейзажни и събитийни фотосесии – с внимание към светлината, емоцията и детайла.\n\nВсяка сесия започва с разговор за идеята и атмосферата, която искате да постигнем.",
  },
  {
    slug: "videozasnemane", title: "Видеозаснемане", icon: "video", order: 1,
    shortDescription: "Кинематографично видео съдържание за бизнес, лични и бранд проекти.",
    description: "Видео с кинематографичен подход – от идея и сценарий до заснемане и монтаж.\n\nПодходящо за брандове, събития, лични истории и социални мрежи.",
  },
  {
    slug: "kontent-sazdavane", title: "Контент създаване", icon: "layers", order: 2,
    shortDescription: "Визуално съдържание с идея, стил и въздействие.",
    description: "Визуално съдържание за онлайн и офлайн присъствие – последователен стил, ясна идея и въздействие.\n\nСнимки и кратки видеа, създадени специално за вашия бранд и канали.",
  },
];

async function main() {
  for (const c of CATEGORIES) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
  }
  for (const s of SERVICES) {
    await prisma.service.upsert({ where: { slug: s.slug }, update: {}, create: s });
  }
  await prisma.watermarkConfiguration.upsert({ where: { id: "global" }, update: {}, create: { id: "global" } });
  console.log("Seed complete: categories, services, watermark defaults.");
  console.log("No contact data or social links were created – add verified ones in Admin → Настройки.");
}

main().finally(() => prisma.$disconnect());
