"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Close, Menu } from "@/components/icons";

const ITEMS = [
  { href: "/admin", label: "Табло" },
  { href: "/admin/projects", label: "Проекти" },
  { href: "/admin/photos", label: "Снимки" },
  { href: "/admin/categories", label: "Категории" },
  { href: "/admin/services", label: "Услуги" },
  { href: "/admin/inquiries", label: "Запитвания", badge: "inquiries" },
  { href: "/admin/home", label: "Начална страница" },
  { href: "/admin/about", label: "За мен" },
  { href: "/admin/watermark", label: "Воден знак" },
  { href: "/admin/seo", label: "SEO" },
  { href: "/admin/settings", label: "Настройки" },
];

export default function AdminShell({
  children, userName, newInquiries, logoutAction,
}: { children: React.ReactNode; userName: string; newInquiries: number; logoutAction: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <div className="admin">
      <div className="admin-top">
        <button type="button" className="icon-btn" aria-label="Меню" aria-expanded={open} onClick={() => setOpen(true)}><Menu /></button>
        <img src="/brand/monogram-dark.png" alt="METODI IVANOV" width={46} height={30} />
        <Link href="/" className="btn btn-ghost btn-sm" target="_blank">Сайт</Link>
      </div>
      <aside className={`admin-side${open ? " is-open" : ""}`} aria-label="Администрация">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <Link href="/admin" className="logo"><img src="/brand/monogram-dark.png" alt="" width={52} height={34} />АДМИН</Link>
          {open && <button type="button" className="icon-btn" aria-label="Затвори менюто" onClick={() => setOpen(false)}><Close /></button>}
        </div>
        <nav className="admin-nav">
          {ITEMS.map((i) => (
            <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined}>
              {i.label}
              {i.badge && newInquiries > 0 && <span className="count" aria-label={`${newInquiries} нови`}>{newInquiries}</span>}
            </Link>
          ))}
        </nav>
        <div className="foot">
          <span>Влязъл: {userName}</span>
          <Link href="/" target="_blank">Виж сайта ↗</Link>
          <form action={logoutAction}><button className="btn btn-ghost btn-sm" type="submit" style={{ width: "100%" }}>Изход</button></form>
        </div>
      </aside>
      <main className="admin-main" id="main">{children}</main>
    </div>
  );
}
