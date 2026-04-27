import "./SiteFooter.css";

export default function SiteFooter() {
  return (
    <footer className="site-footer" data-testid="site-footer">
      <div className="container site-footer__inner">
        <div>
          <p className="site-footer__eyebrow">INR 2 USD Exchange</p>
          <h2 className="site-footer__title">Built for clarity, speed, and trusted exchange operations.</h2>
        </div>
        <p className="site-footer__copy">Copyright 2026. Crafted with a scalable React structure.</p>
      </div>
    </footer>
  );
}
