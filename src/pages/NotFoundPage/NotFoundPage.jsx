import { Link } from "react-router-dom";
import "./NotFoundPage.css";

export default function NotFoundPage() {
  return (
    <section className="not-found-page page-section">
      <div className="container">
        <div className="surface-card not-found-page__card">
          <p className="eyebrow">404</p>
          <h1 className="page-heading">The page you are looking for does not exist.</h1>
          <p className="page-copy">
            The routing structure is ready, but this path is not connected to a page yet.
          </p>
          <Link to="/" className="primary-button">
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
