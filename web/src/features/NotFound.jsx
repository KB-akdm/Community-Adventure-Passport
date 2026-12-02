/** NotFound.jsx - 404 page with links back. */
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="card">
      <h1>Page not found</h1>
      <p>That trail does not lead anywhere. Try one of these instead:</p>
      <p>
        <Link to="/">Home</Link> · <Link to="/explore">Explore places</Link> · <Link to="/help">Help</Link>
      </p>
    </section>
  );
}
