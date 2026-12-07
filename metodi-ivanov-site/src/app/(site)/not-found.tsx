import Link from "next/link";

export default function NotFound() {
  return (
    <section className="page-hero" style={{ minHeight: "70vh" }}>
      <div className="container">
        <p className="eyebrow">404</p>
        <h1 className="gold-text">Страницата не е намерена</h1>
        <p className="lead">Възможно е проектът да е преместен или все още да не е публикуван.</p>
        <hr className="rule" />
        <Link href="/portfolio" className="btn btn-gold">Към портфолиото</Link>
      </div>
    </section>
  );
}
