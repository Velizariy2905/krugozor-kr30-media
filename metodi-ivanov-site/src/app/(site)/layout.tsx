import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import RevealObserver from "@/components/site/RevealObserver";
import { getSocialLinks } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const socials = await getSocialLinks();
  return (
    <>
      <a className="skip-link" href="#main">Към съдържанието</a>
      <Header />
      <main id="main">{children}</main>
      <Footer socials={socials.map(({ id, platform, label, url }) => ({ id, platform, label, url }))} />
      <RevealObserver />
    </>
  );
}
