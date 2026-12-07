import type { Metadata } from "next";
import { getContent } from "./settings";
import { SITE_URL } from "./env";

/** Builds unique page metadata; titles/descriptions can be overridden in Admin → SEO. */
export async function pageMetadata(key: string, path: string, fallback: { title: string; description: string; image?: string | null }): Promise<Metadata> {
  const c = await getContent();
  const o = c.seo.pages[key] || {};
  const rawTitle = o.title || fallback.title;
  const title = key === "home" ? c.seo.siteTitle : c.seo.titleTemplate.replace("%s", rawTitle);
  let description = (o.description || fallback.description || c.seo.defaultDescription).replace(/\s+/g, " ").trim();
  if (description.length > 160) description = description.slice(0, 157).replace(/\s+\S*$/, "") + "…";
  const image = fallback.image || "/brand/og-default.jpg";
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${SITE_URL}${path}` },
    openGraph: {
      type: "website",
      locale: "bg_BG",
      siteName: "Metodi Ivanov",
      url: `${SITE_URL}${path}`,
      title,
      description,
      images: [{ url: image }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export function JsonLd({ data }: { data: unknown }) {
  // JSON.stringify + escaping "<" prevents breaking out of the script element
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
