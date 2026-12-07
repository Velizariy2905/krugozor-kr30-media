"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { DUMMY_HASH, verifyPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

export async function login(_prev: { error?: string; email?: string }, fd: FormData): Promise<{ error?: string; email?: string }> {
  const email = String(fd.get("email") || "").trim().toLowerCase().slice(0, 200);
  const password = String(fd.get("password") || "").slice(0, 200);
  const ip = clientIp(await headers());
  const a = rateLimit(`login:ip:${ip}`, 10, 15 * 60_000);
  const b = rateLimit(`login:email:${email}`, 5, 15 * 60_000);
  if (!a.ok || !b.ok) return { error: "Твърде много опити. Опитайте отново след няколко минути.", email };
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = verifyPassword(password, user?.passwordHash ?? DUMMY_HASH) && Boolean(user);
  if (!ok || !user) {
    await audit(null, "auth.login_failed", "User", undefined, { email: email.slice(0, 3) + "***" });
    return { error: "Невалиден имейл или парола.", email };
  }
  await createSession(user.id);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit(user.id, "auth.login", "User", user.id);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
