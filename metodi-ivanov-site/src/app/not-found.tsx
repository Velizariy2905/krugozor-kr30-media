import Link from "next/link";

export default function RootNotFound() {
  return (
    <main className="page-hero" style={{ minHeight: "100svh", paddingTop: 120 }}>
      <div className="container">
        <p className="eyebrow">404</p>
        <h1 className="gold-text">Страницата не е намерена</h1>
        <hr className="rule" />
        <Link href="/" className="btn btn-gold">Към началото</Link>
      </div>
    </main>
  );
}
