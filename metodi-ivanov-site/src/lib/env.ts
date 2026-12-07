import path from "node:path";

export const SITE_URL = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const SITE_INDEXING = process.env.SITE_INDEXING === "true";
export const STORAGE_DIR = path.resolve(process.cwd(), process.env.STORAGE_DIR || "./storage");
export const APP_SECRET = process.env.APP_SECRET || "dev-only-insecure-secret";
export const IS_PROD = process.env.NODE_ENV === "production";
/** Cookies get the Secure flag only when the site is served over HTTPS. */
export const SECURE_COOKIES = SITE_URL.startsWith("https://");
