import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
  ...p,
});

export const ArrowRight = (p: P) => (
  <svg {...base(p)}><path d="M4 12h15M14 6.5 19.5 12 14 17.5" /></svg>
);
export const ArrowLeft = (p: P) => (
  <svg {...base(p)}><path d="M20 12H5M10 6.5 4.5 12 10 17.5" /></svg>
);
export const Camera = (p: P) => (
  <svg {...base(p)}><path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.6l1.5-2h6.8l1.5 2h2.6A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5z" /><circle cx="12" cy="13" r="3.6" /><path d="M17.5 9.8h.01" /></svg>
);
export const Video = (p: P) => (
  <svg {...base(p)}><rect x="2.5" y="6" width="13.5" height="12" rx="1.5" /><path d="m16 10.2 5.5-3v9.6l-5.5-3z" /></svg>
);
export const Layers = (p: P) => (
  <svg {...base(p)}><path d="M12 3.5 21 8l-9 4.5L3 8z" /><path d="m3 12 9 4.5 9-4.5" /><path d="m3 16 9 4.5 9-4.5" /></svg>
);
export const Mail = (p: P) => (
  <svg {...base(p)}><rect x="3" y="5.5" width="18" height="13" rx="1.5" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></svg>
);
export const Phone = (p: P) => (
  <svg {...base(p)}><path d="M5 3.5h3.2l1.6 4.2-2 1.3a11 11 0 0 0 5.2 5.2l1.3-2 4.2 1.6V17a2 2 0 0 1-2 2A15.5 15.5 0 0 1 3 5.5a2 2 0 0 1 2-2" /></svg>
);
export const MapPin = (p: P) => (
  <svg {...base(p)}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></svg>
);
export const Menu = (p: P) => (
  <svg {...base(p)}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
export const Close = (p: P) => (
  <svg {...base(p)}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const Instagram = (p: P) => (
  <svg {...base(p)}><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="12" cy="12" r="3.8" /><path d="M17.2 6.8h.01" /></svg>
);
export const Youtube = (p: P) => (
  <svg {...base(p)}><path d="M21 8.2a2.6 2.6 0 0 0-1.8-1.9C17.6 6 12 6 12 6s-5.6 0-7.2.3A2.6 2.6 0 0 0 3 8.2 27 27 0 0 0 2.7 12c0 1.3.1 2.6.3 3.8a2.6 2.6 0 0 0 1.8 1.9C6.4 18 12 18 12 18s5.6 0 7.2-.3a2.6 2.6 0 0 0 1.8-1.9c.2-1.2.3-2.5.3-3.8s-.1-2.6-.3-3.8z" /><path d="m10 9.5 4.5 2.5-4.5 2.5z" /></svg>
);
export const Facebook = (p: P) => (
  <svg {...base(p)}><path d="M14.5 8.5H17V5h-2.5A3.5 3.5 0 0 0 11 8.5V11H8.5v3.5H11V21h3.5v-6.5H17l.5-3.5h-3V9a.5.5 0 0 1 .5-.5z" /></svg>
);
export const Linkedin = (p: P) => (
  <svg {...base(p)}><rect x="3.5" y="3.5" width="17" height="17" rx="2" /><path d="M8 10.5V16M8 7.8v.01M11.5 16v-5.5M11.5 13c0-1.5 1-2.6 2.4-2.6S16 11.3 16 13v3" /></svg>
);
export const Tiktok = (p: P) => (
  <svg {...base(p)}><path d="M14 3.5v11a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 3.5c.4 2.6 2.2 4.3 5 4.5" /></svg>
);
export const Vimeo = (p: P) => (
  <svg {...base(p)}><path d="M3 8.5 4.2 10c1.5-1.2 2.2-1 2.7.6l2 6.8c.6 1.9 1.5 2.4 2.8 1.2 2.5-2.3 6.3-6.9 7.6-10.4.9-2.6-.4-4.2-2.6-3.9-1.6.2-3 1.3-3.8 3.7 1.6-.7 2.8-.4 2 1.6-.6 1.5-2.4 4.3-3.2 4.3-.9 0-1.6-5.2-2.3-7.6-.6-1.8-2.2-1.9-4.4.1z" /></svg>
);
export const Globe = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5s1.1-6.1 3.4-8.5z" /></svg>
);

export function ServiceIcon({ name, ...p }: P & { name: string }) {
  if (name === "video") return <Video {...p} />;
  if (name === "layers") return <Layers {...p} />;
  return <Camera {...p} />;
}

export function SocialIcon({ platform, ...p }: P & { platform: string }) {
  switch (platform.toLowerCase()) {
    case "instagram": return <Instagram {...p} />;
    case "youtube": return <Youtube {...p} />;
    case "facebook": return <Facebook {...p} />;
    case "linkedin": return <Linkedin {...p} />;
    case "tiktok": return <Tiktok {...p} />;
    case "vimeo": return <Vimeo {...p} />;
    default: return <Globe {...p} />;
  }
}
