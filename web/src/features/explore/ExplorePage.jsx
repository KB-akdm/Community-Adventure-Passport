/** ExplorePage.jsx - Discover: fuzzy search, filters, list/map views (list when offline). */
import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Fuse from 'fuse.js';
import { useDestinations, useCheckIns } from '../../hooks/useData';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { categories, categoryById } from '../../data/categories';
import { isOpenToday } from '../../lib/hours';
import { EmptyState } from '../../components/UI';
import PageHeader from '../../components/PageHeader';
import PlaceImage from '../../components/PlaceImage';

const MapView = lazy(() => import('./MapView'));

export default function ExplorePage() {
  const { destinations } = useDestinations();
  const { visitedIds } = useCheckIns();
  const online = useOnlineStatus();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [flags, setFlags] = useState({ free: false, indoor: false, open: false, accessible: false, unvisited: false });
  const [view, setView] = useState('list');

  const fuse = useMemo(() => new Fuse(destinations, { keys: ['name', 'description', 'category'], threshold: 0.35 }), [destinations]);

  const results = useMemo(() => {
    const q = query.trim();
    const base = q ? fuse.search(q).map((r) => r.item) : destinations;
    return base.filter(
      (d) =>
        (category === 'all' || d.category === category) &&
        (!flags.free || d.isFree) &&
        (!flags.indoor || d.isIndoor) &&
        (!flags.open || isOpenToday(d.hours)) &&
        (!flags.accessible || /accessible|ramp|paved|elevator/i.test(d.accessibility ?? '')) &&
        (!flags.unvisited || !visitedIds.has(d.id)),
    );
  }, [query, category, flags, fuse, destinations, visitedIds]);

  const toggle = (k) => setFlags((f) => ({ ...f, [k]: !f[k] }));
  const showMap = view === 'map' && online;

  return (
    <>
      <PageHeader icon="explore" title="Explore your community" pillar="Discover" tone="teal">
        Find parks, museums, libraries, historic sites and trails you have never visited.
      </PageHeader>

      <div className="card filters">
        <label htmlFor="search">Search places</label>
        <input id="search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try “library” or “trail”" maxLength={60} />
        <div className="row">
          <label htmlFor="cat">Category</label>
          <select id="cat" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="row">
          <legend className="sr-only">Filters</legend>
          {[
            ['free', 'Free'],
            ['indoor', 'Indoor'],
            ['open', 'Open today'],
            ['accessible', 'Accessible'],
            ['unvisited', 'Not visited yet'],
          ].map(([k, label]) => (
            <label key={k} className="check">
              <input type="checkbox" checked={flags[k]} onChange={() => toggle(k)} /> {label}
            </label>
          ))}
        </fieldset>
        <div className="row" role="group" aria-label="View">
          <button className={view === 'list' ? 'btn' : 'btn ghost'} onClick={() => setView('list')} aria-pressed={view === 'list'}>
            List
          </button>
          <button className={view === 'map' ? 'btn' : 'btn ghost'} onClick={() => setView('map')} aria-pressed={view === 'map'}>
            Map
          </button>
          {view === 'map' && !online && <small className="muted">Map needs internet. Showing the list.</small>}
        </div>
      </div>

      <p aria-live="polite" className="muted">
        {results.length} place{results.length === 1 ? '' : 's'} found
      </p>

      {results.length === 0 ? (
        <EmptyState title="No places match">Try removing a filter or searching for something else.</EmptyState>
      ) : showMap ? (
        <Suspense fallback={<p>Loading map…</p>}>
          <MapView places={results} visitedIds={visitedIds} />
        </Suspense>
      ) : (
        <ul className="grid">
          {results.map((d) => (
            <li key={d.id} className="card place">
              <Link to={`/place/${d.id}`} tabIndex={-1} aria-hidden="true">
                <PlaceImage dest={d} className="card-art" />
              </Link>
              <div className="place-body">
                <span className="pill" style={{ background: categoryById[d.category].color }}>
                  {categoryById[d.category].icon} {categoryById[d.category].label}
                </span>
                {visitedIds.has(d.id) && <span className="pill visited">✔ Visited</span>}
                <h2>
                  <Link to={`/place/${d.id}`}>{d.name}</Link>
                </h2>
                <p>{d.description}</p>
                <small className="muted">
                  {d.isFree ? '🆓 Free' : '💲 Paid'} · {d.isIndoor ? '🏠 Indoor' : '☀️ Outdoor'}
                </small>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
