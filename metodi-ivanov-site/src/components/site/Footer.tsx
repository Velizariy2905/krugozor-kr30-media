import Link from "next/link";
import { SocialIcon } from "../icons";
import { NAV } from "./nav";

type Social = { id: string; platform: string; label: string; url: string };

export default function Footer({ socials }: { socials: Social[] }) {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <Link href="/" className="footer-logo" aria-label="METODI IVANOV — начало">
            <img src="/brand/logo-dark.png" alt="METODI IVANOV лого" width={194} height={64} loading="lazy" />
          </Link>
          <nav className="footer-nav" aria-label="Навигация в долната част">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href}>{n.label}</Link>
            ))}
          </nav>
          {socials.length > 0 && (
            <div className="socials">
              {socials.map((s) => (
                <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer me" aria-label={s.label}>
                  <SocialIcon platform={s.platform} />
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="footer-bottom">
          <span>© {year} Metodi Ivanov. Всички права запазени.</span>
          <nav aria-label="Правна информация">
            <Link href="/privacy">Политика за поверителност</Link>
            <Link href="/cookies">Политика за бисквитки</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
