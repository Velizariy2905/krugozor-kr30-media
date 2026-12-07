import { prisma } from "./db";
import type { Prisma } from "@prisma/client";

/** All editable site content. Defaults contain no invented facts: unknown contact data is empty. */
export interface SiteContent {
  hero: {
    eyebrow: string;
    title: string;
    slogan: string;
    primaryCta: string;
    secondaryCta: string;
    /** Photograph id (purpose SITE). Empty = documented brand-mark placeholder is shown. */
    imageId: string;
    imageAlt: string;
  };
  sections: {
    servicesEyebrow: string;
    servicesTitle: string;
    portfolioEyebrow: string;
    portfolioTitle: string;
    aboutEyebrow: string;
    aboutTitle: string;
    contactEyebrow: string;
    contactTitle: string;
    contactCta: string;
  };
  about: {
    /** short teaser shown on the home page */
    intro: string;
    /** full biography (paragraphs separated by blank lines) */
    body: string;
    portraitId: string;
    portraitAlt: string;
  };
  contact: {
    email: string;
    phone: string;
    city: string;
    responseNote: string;
  };
  seo: {
    siteTitle: string;
    titleTemplate: string;
    defaultDescription: string;
    pages: Record<string, { title?: string; description?: string }>;
  };
}

export const BRAND = "METODI IVANOV";
export const BRAND_NAME = "Metodi Ivanov";

export const DEFAULT_CONTENT: SiteContent = {
  hero: {
    eyebrow: "Фотограф • Видеотворец • Контент създател",
    title: "METODI IVANOV",
    slogan: "Визуални истории, които остават.",
    primaryCta: "Виж портфолио",
    secondaryCta: "Запитване",
    imageId: "",
    imageAlt: "Metodi Ivanov с фотоапарат",
  },
  sections: {
    servicesEyebrow: "Услуги",
    servicesTitle: "Какво предлагам",
    portfolioEyebrow: "Портфолио",
    portfolioTitle: "Избрани проекти",
    aboutEyebrow: "За мен",
    aboutTitle: "Кой съм аз",
    contactEyebrow: "Контакт",
    contactTitle: "Нека създадем нещо запомнящо се",
    contactCta: "Свържи се с мен",
  },
  about: {
    intro:
      "Казвам се Metodi Ivanov – фотограф, видеотворец и създател на визуално съдържание. Вярвам, че силните кадри не просто се гледат – те се усещат и остават във времето.",
    body:
      "Казвам се Metodi Ivanov – фотограф, видеотворец и създател на визуално съдържание.\n\nВярвам, че силните кадри не просто се гледат – те се усещат и остават във времето.\n\n[Тук собственикът добавя своята биография от администрацията → „За мен“.]",
    portraitId: "",
    portraitAlt: "Портрет на Metodi Ivanov",
  },
  contact: { email: "", phone: "", city: "", responseNote: "Отговарям на запитвания възможно най-скоро." },
  seo: {
    siteTitle: "Metodi Ivanov — Фотограф, видеотворец и контент създател",
    titleTemplate: "%s | Metodi Ivanov",
    defaultDescription:
      "Metodi Ivanov – фотограф, видеотворец и контент създател. Портрети, пейзажи, пътувания и бранд съдържание. Визуални истории, които остават.",
    pages: {},
  },
};

function deepMerge<T>(base: T, over: unknown): T {
  if (!over || typeof over !== "object" || Array.isArray(over)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    const b = (base as Record<string, unknown>)[k];
    if (b && typeof b === "object" && !Array.isArray(b)) out[k] = deepMerge(b, v);
    else if (v !== undefined && v !== null && typeof v === typeof b) out[k] = v;
    else if (b === undefined) out[k] = v;
  }
  return out as T;
}

export async function getContent(): Promise<SiteContent> {
  const rows = await prisma.siteSettings.findMany();
  const raw: Record<string, unknown> = {};
  for (const r of rows) raw[r.key] = r.value;
  return deepMerge(DEFAULT_CONTENT, raw);
}

export async function saveContentSection<K extends keyof SiteContent>(key: K, value: SiteContent[K]) {
  await prisma.siteSettings.upsert({
    where: { key },
    update: { value: value as unknown as Prisma.InputJsonValue },
    create: { key, value: value as unknown as Prisma.InputJsonValue },
  });
}
