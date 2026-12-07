import fs from "node:fs/promises";
import path from "node:path";
import { STORAGE_DIR } from "./env";

/**
 * Storage abstraction. Two strictly separated areas:
 *   private/  – untouched originals. Never served by any public route.
 *   public/   – watermarked derivatives, served read-only under /media/.
 * The local-disk driver below can be swapped for an S3-compatible driver implementing the same
 * functions (keep the private bucket private and serve the public one through a CDN).
 */
export type Area = "private" | "public";

const ROOTS: Record<Area, string> = {
  private: path.join(STORAGE_DIR, "private"),
  public: path.join(STORAGE_DIR, "public"),
};

const KEY_RE = /^[a-zA-Z0-9][a-zA-Z0-9._\-/]{0,200}$/;

export function resolveKey(area: Area, key: string): string {
  if (!KEY_RE.test(key) || key.includes("..") || key.includes("//")) throw new Error("Invalid storage key");
  const root = ROOTS[area];
  const full = path.resolve(root, key);
  if (!full.startsWith(root + path.sep)) throw new Error("Invalid storage key");
  return full;
}

export async function putObject(area: Area, key: string, data: Buffer) {
  const full = resolveKey(area, key);
  await fs.mkdir(path.dirname(full), { recursive: true });
  const tmp = `${full}.${process.pid}.${Date.now()}.part`;
  await fs.writeFile(tmp, data, { mode: 0o640 });
  await fs.rename(tmp, full);
}

export async function getObject(area: Area, key: string): Promise<Buffer> {
  return fs.readFile(resolveKey(area, key));
}

export async function statObject(area: Area, key: string) {
  try {
    return await fs.stat(resolveKey(area, key));
  } catch {
    return null;
  }
}

export async function deleteObject(area: Area, key: string) {
  try {
    await fs.unlink(resolveKey(area, key));
  } catch {
    /* already gone */
  }
}

/** Total bytes stored in an area (for the dashboard). */
export async function areaSize(area: Area): Promise<number> {
  let total = 0;
  async function walk(dir: string) {
    let entries: import("node:fs").Dirent[] = [];
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) await walk(p);
      else total += (await fs.stat(p)).size;
    }
  }
  await walk(ROOTS[area]);
  return total;
}

export function publicUrl(key: string) {
  return `/media/${key}`;
}
