import nodemailer from "nodemailer";

export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM && process.env.NOTIFY_EMAIL);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Sends an inquiry notification. Returns delivered=true only when the SMTP server accepted the message. */
export async function notifyInquiry(i: {
  id: string; name: string; email: string; phone?: string | null; serviceType: string;
  preferredDate?: string | null; location?: string | null; budget?: string | null; message: string;
}): Promise<{ delivered: boolean; error?: string }> {
  if (!mailConfigured()) return { delivered: false, error: "SMTP не е конфигуриран" };
  try {
    const t = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    const rows: [string, string | null | undefined][] = [
      ["Име", i.name], ["Имейл", i.email], ["Телефон", i.phone], ["Услуга", i.serviceType],
      ["Дата", i.preferredDate], ["Място", i.location], ["Бюджет", i.budget],
    ];
    const info = await t.sendMail({
      from: process.env.SMTP_FROM,
      to: process.env.NOTIFY_EMAIL,
      replyTo: i.email,
      subject: `Ново запитване: ${i.serviceType} — ${i.name}`.slice(0, 180),
      text: rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n") + `\n\n${i.message}`,
      html:
        `<table>${rows.filter(([, v]) => v).map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(String(v))}</td></tr>`).join("")}</table>` +
        `<p style="white-space:pre-wrap">${esc(i.message)}</p>`,
    });
    return { delivered: Array.isArray(info.accepted) && info.accepted.length > 0 };
  } catch (e) {
    return { delivered: false, error: (e as Error).message.slice(0, 300) };
  }
}
