import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="empty-state">
      <h1>Page not found</h1>
      <p>The page you requested does not exist in this automation workspace.</p>
      <Link to="/" className="primary-button">
        Go home
      </Link>
    </section>
  );
}
