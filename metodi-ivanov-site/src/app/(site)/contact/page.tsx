import { getContent } from "@/lib/settings";
import { getServices, getSocialLinks } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";
import ContactForm from "@/components/site/ContactForm";
import { Mail, MapPin, Phone, SocialIcon } from "@/components/icons";

export function generateMetadata() {
  return pageMetadata("contact", "/contact", {
    title: "Контакт",
    description: "Изпратете запитване за фотосесия, видеозаснемане или създаване на съдържание.",
  });
}

type Props = { searchParams: Promise<{ service?: string }> };

export default async function ContactPage({ searchParams }: Props) {
  const [{ service }, c, services, socials] = await Promise.all([searchParams, getContent(), getServices(), getSocialLinks()]);
  const titles = services.map((s) => s.title);
  const preselect = service && titles.includes(service) ? service : undefined;
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">{c.sections.contactEyebrow}</p>
          <h1 className="gold-text">{c.sections.contactTitle}</h1>
          <p className="lead">Разкажете ми за вашата идея. {c.contact.responseNote}</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container contact-layout">
          <ContactForm services={titles} preselect={preselect} />
          <aside className="aside-card">
            <h2 style={{ fontSize: 26, marginBottom: 12 }}>Директен контакт</h2>
            {c.contact.email || c.contact.phone || c.contact.city ? (
              <ul className="contact-lines">
                {c.contact.email && <li><Mail /><a href={`mailto:${c.contact.email}`}>{c.contact.email}</a></li>}
                {c.contact.phone && <li><Phone /><a href={`tel:${c.contact.phone.replace(/\s/g, "")}`}>{c.contact.phone}</a></li>}
                {c.contact.city && <li><MapPin />{c.contact.city}</li>}
              </ul>
            ) : (
              <p className="muted" style={{ fontSize: 15 }}>Използвайте формата – всяко запитване достига директно до мен.</p>
            )}
            {socials.length > 0 && (
              <div className="socials" style={{ marginTop: 18 }}>
                {socials.map((s) => (
                  <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer me" aria-label={s.label}><SocialIcon platform={s.platform} /></a>
                ))}
              </div>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
