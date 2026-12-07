import localFont from "next/font/local";

/**
 * Self-hosted fonts (SIL Open Font License 1.1, see fonts/LICENSE-*). Latin and Cyrillic subsets are
 * separate @font-face families combined in the CSS stack (unicode-range), so a page downloads only the
 * glyph ranges it uses. Only the four critical files are preloaded; next/font adds metric-adjusted
 * fallbacks so late fonts do not shift the layout.
 */
export const serifLatin = localFont({
  src: [{ path: "./fonts/cormorant-garamond-latin-500-normal.woff2", weight: "500", style: "normal" }],
  variable: "--f-serif-latin",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

export const serifCyr = localFont({
  src: [{ path: "./fonts/cormorant-garamond-cyrillic-500-normal.woff2", weight: "500", style: "normal" }],
  variable: "--f-serif-cyr",
  display: "swap",
  fallback: ["Georgia", "serif"],
  declarations: [{ prop: "unicode-range", value: "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" }],
});

export const serifItalic = localFont({
  src: [
    { path: "./fonts/cormorant-garamond-cyrillic-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--f-serif-italic-cyr",
  display: "swap",
  preload: false,
  fallback: ["Georgia", "serif"],
  declarations: [{ prop: "unicode-range", value: "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" }],
});

export const serifItalicLatin = localFont({
  src: [{ path: "./fonts/cormorant-garamond-latin-400-italic.woff2", weight: "400", style: "italic" }],
  variable: "--f-serif-italic-latin",
  display: "swap",
  preload: false,
  fallback: ["Georgia", "serif"],
});

export const sansLatin = localFont({
  src: [
    { path: "./fonts/manrope-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/manrope-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--f-sans-latin",
  display: "swap",
  preload: false,
  fallback: ["system-ui", "Segoe UI", "Roboto", "sans-serif"],
});

export const sansCyr = localFont({
  src: [
    { path: "./fonts/manrope-cyrillic-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/manrope-cyrillic-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--f-sans-cyr",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "Roboto", "sans-serif"],
  declarations: [{ prop: "unicode-range", value: "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" }],
});

export const fontVars = [serifLatin, serifCyr, serifItalic, serifItalicLatin, sansLatin, sansCyr].map((f) => f.variable).join(" ");
