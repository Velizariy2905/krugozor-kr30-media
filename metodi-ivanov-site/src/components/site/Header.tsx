"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Close, Menu } from "../icons";
import { NAV } from "./nav";


function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/portfolio") return pathname.startsWith("/portfolio") || pathname.startsWith("/project");
  return pathname.startsWith(href);
}

export default function Header() {
  const pathname = usePathname() || "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
      <div className="container">
        <Link href="/" className="brand" aria-label="METODI IVANOV — начало">
          <img src="/brand/monogram-dark.png" alt="" width={70} height={46} />
          <span className="brand-divider" aria-hidden="true" />
          <span className="brand-name">METODI IVANOV</span>
        </Link>
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          aria-label="Отвори менюто"
          onClick={() => setOpen(true)}
        >
          <Menu />
        </button>
        <nav id="site-nav" className={`nav${open ? " is-open" : ""}`} aria-label="Основна навигация">
          <button type="button" className="menu-toggle menu-close" aria-label="Затвори менюто" onClick={() => setOpen(false)}>
            <Close />
          </button>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isActive(pathname, n.href) ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
