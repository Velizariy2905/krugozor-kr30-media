import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import LoginForm from "./LoginForm";
import "../admin.css";

export const metadata: Metadata = { title: "Вход — Администрация", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/admin");
  return (
    <main className="admin-login">
      <div className="admin-login-card">
        <img src="/brand/logo-dark.png" alt="METODI IVANOV" width={240} height={83} />
        <h1>Администрация</h1>
        <LoginForm />
      </div>
    </main>
  );
}
