import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logout } from "../login/actions";
import AdminShell from "./AdminShell";
import "../admin.css";

export const metadata: Metadata = { title: "Администрация — Metodi Ivanov", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const newInquiries = await prisma.inquiry.count({ where: { status: "NEW" } });
  return (
    <AdminShell userName={user.name} newInquiries={newInquiries} logoutAction={logout}>
      {children}
    </AdminShell>
  );
}
