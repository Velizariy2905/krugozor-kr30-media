"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { clientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { notifyInquiry } from "@/lib/mail";

export type InquiryState = {
  status: "idle" | "ok" | "error";
  message?: string;
  errors?: Partial<Record<string, string>>;
  values?: Record<string, string>;
  /** changes on every response so the form remounts with the returned values */
  ts?: number;
};

const clean = (max: number) =>
  z.string().transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim()).pipe(z.string().max(max, `Максимум ${max} символа.`));

const schema = z.object({
  name: clean(120).pipe(z.string().min(2, "Моля, въведете име.")),
  email: clean(200).pipe(z.string().email("Невалиден имейл адрес.")),
  phone: clean(40).pipe(z.string().regex(/^[+()\d\s.\-]*$/, "Невалиден телефонен номер.")),
  serviceType: clean(80).pipe(z.string().min(1, "Изберете вид услуга.")),
  preferredDate: clean(40),
  location: clean(160),
  budget: clean(80),
  message: clean(5000).pipe(z.string().min(10, "Съобщението трябва да е поне 10 символа.")),
  privacy: z.literal("on", { errorMap: () => ({ message: "Необходимо е да потвърдите политиката за поверителност." }) }),
});

export async function submitInquiry(_prev: InquiryState, fd: FormData): Promise<InquiryState> {
  const raw: Record<string, string> = {};
  for (const k of ["name", "email", "phone", "serviceType", "preferredDate", "location", "budget", "message", "privacy"]) {
    const v = fd.get(k);
    raw[k] = typeof v === "string" ? v : "";
  }
  const values = { ...raw };

  // spam protection: honeypot + minimum fill time
  const honeypot = String(fd.get("website") || "");
  const startedAt = Number(fd.get("t") || 0);
  if (honeypot || !startedAt || Date.now() - startedAt < 2500) {
    return { status: "error", message: "Запитването не беше прието. Моля, опитайте отново.", values, ts: Date.now() };
  }

  const h = await headers();
  const ip = clientIp(h);
  const rl = rateLimit(`inquiry:${ip}`, 5, 15 * 60_000);
  if (!rl.ok) return { status: "error", message: `Твърде много запитвания. Опитайте отново след ${Math.ceil(rl.retryAfter / 60)} мин.`, values, ts: Date.now() };

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Моля, коригирайте отбелязаните полета.", errors, values, ts: Date.now() };
  }
  const d = parsed.data;
  let inquiryId: string;
  try {
    const inq = await prisma.inquiry.create({
      data: {
        name: d.name, email: d.email, phone: d.phone || null, serviceType: d.serviceType,
        preferredDate: d.preferredDate || null, location: d.location || null, budget: d.budget || null,
        message: d.message, privacyAccepted: true, ipHash: hashIp(ip),
      },
    });
    inquiryId = inq.id;
  } catch {
    return { status: "error", message: "Възникна техническа грешка. Запитването не е записано — моля, опитайте отново.", values, ts: Date.now() };
  }

  const n = await notifyInquiry({ id: inquiryId, ...d });
  await prisma.inquiry.update({
    where: { id: inquiryId },
    data: { notificationSent: n.delivered, notificationError: n.delivered ? null : n.error ?? null },
  });

  // Honest message: we confirm the inquiry was saved, not that an email was delivered.
  return { status: "ok", message: "Благодаря! Запитването ви е получено и записано. Ще се свържа с вас възможно най-скоро." };
}
