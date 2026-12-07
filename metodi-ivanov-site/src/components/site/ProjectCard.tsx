import Link from "next/link";
import type { PublicImage } from "@/lib/queries";

export default function ProjectCard({
  slug, title, category, cover, isDemo, sizes, priority,
}: {
  slug: string;
  title: string;
  category?: string | null;
  cover: PublicImage;
  isDemo?: boolean;
  sizes: string;
  priority?: boolean;
}) {
  return (
    <Link href={`/project/${slug}`} className="project-card" data-reveal>
      {isDemo && <span className="badge-demo">Демо</span>}
      <div className="media">
        <img
          src={cover.src}
          srcSet={cover.srcSet}
          sizes={sizes}
          width={cover.width}
          height={cover.height}
          alt={cover.alt || title}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
        />
      </div>
      <div className="meta">
        {category && <span className="cat">{category}</span>}
        <span className="title">{title}</span>
      </div>
    </Link>
  );
}
