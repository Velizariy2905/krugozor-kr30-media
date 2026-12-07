/**
 * Creates (or resets the password of) an administrator.
 * Usage:  ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='long-unique-password' npm run admin:create
 * The password is read from the environment so it never appears in shell history arguments or logs.
 */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  const name = process.env.ADMIN_NAME || "Metodi Ivanov";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Set ADMIN_EMAIL to a valid email address.");
  if (password.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
  const passwordHash = hashPassword(password);
  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash },
    create: { email, name, passwordHash, role: "ADMIN" },
  });
  await prisma.session.deleteMany({ where: { userId: user.id } });
  console.log(`Administrator ready: ${email} (all existing sessions revoked)`);
}

main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => prisma.$disconnect());
