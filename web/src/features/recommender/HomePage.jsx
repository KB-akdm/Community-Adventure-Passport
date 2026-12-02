/** HomePage.jsx - hero landing page, live progress, the three pillars and "Plan My Next Adventure". */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCheckIns, useDestinations, useChallenges } from '../../hooks/useData';
import { useMeta } from '../../hooks/useMeta';
import { recommend } from '../../lib/recommend';
import { earnedBadges } from '../../data/badges';
import { categories } from '../../data/categories';
import PlaceArt from '../../components/PlaceArt';

export default function HomePage() {
  const { checkIns, visitedIds } = useCheckIns();
  const { destinations, destMap } = useDestinations();
  const challenges = useChallenges();
  const [joined] = useMeta('joinedChallenges', []);
  const [filters, setFilters] = useState({ free: false, indoor: false });

  const picks = useMemo(() => {
    if (!destinations.length) return [];
    const challengeCategories = challenges.filter((c) => joined.includes(c.id)).flatMap((c) => [].concat(c.category));
    return recommend(destinations, checkIns, { filters, challengeCategories });
  }, [destinations, checkIns, filters, joined, challenges]);

  const badgeCount = earnedBadges(checkIns, destMap).length;

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">Community Adventure Passport</p>
          <h1>Adventure awaits <span aria-hidden="true">🧭</span></h1>
          <p className="lead">How many places in your town have you never visited? Explore, collect stamps, earn badges and turn local trips into memories.</p>
          <div className="row">
            <Link className="btn big-btn" to="/explore">Start exploring</Link>
            <Link className="btn ghost big-btn on-dark" to="/passport">Open my passport</Link>
          </div>
          <ul className="hero-stats" aria-label="Your progress">
            <li><strong>{visitedIds.size}</strong><span>stamps</span></li>
            <li><strong>{destinations.length}</strong><span>places</span></li>
            <li><strong>{badgeCount}</strong><span>badges</span></li>
          </ul>
        </div>
        <div className="hero-art" aria-hidden="true">
          <PlaceArt category="trail" className="hero-svg a" />
          <PlaceArt category="museum" className="hero-svg b" />
          <PlaceArt category="park" className="hero-svg c" />
        </div>
      </section>

      <ul className="cat-strip" aria-label="Place categories">
        {categories.map((c) => (
          <li key={c.id}>
            <Link to="/explore" style={{ '--c': c.color }}>
              <span aria-hidden="true">{c.icon}</span> {c.label}
            </Link>
          </li>
        ))}
      </ul>

      <ul className="grid pillars">
        <li className="card pillar p1"><span className="big" aria-hidden="true">🔎</span><h2>Discover</h2><p>Find parks, museums, libraries, historic sites and trails near you.</p><Link to="/explore">Explore places →</Link></li>
        <li className="card pillar p2"><span className="big" aria-hidden="true">🎟️</span><h2>Track</h2><p>Stamp your passport, rate visits and keep a photo journal.</p><Link to="/passport">My passport →</Link></li>
        <li className="card pillar p3"><span className="big" aria-hidden="true">🤝</span><h2>Engage</h2><p>Join challenges, RSVP to events and suggest new places.</p><Link to="/community">Community →</Link></li>
      </ul>

      <section aria-labelledby="plan">
        <h2 id="plan">Plan my next adventure</h2>
        <p className="muted">We score places you have not visited yet and explain every pick.</p>
        <label className="check"><input type="checkbox" checked={filters.free} onChange={() => setFilters((f) => ({ ...f, free: !f.free }))} /> Free only</label>
        <label className="check"><input type="checkbox" checked={filters.indoor} onChange={() => setFilters((f) => ({ ...f, indoor: !f.indoor }))} /> Indoor only</label>
        {picks.length === 0 ? (
          <p>You have visited every place. Amazing! Suggest a new one on the Community page.</p>
        ) : (
          <ol className="picks">
            {picks.map(({ dest, reasons }, i) => (
              <li key={dest.id} className="card pick">
                <PlaceArt category={dest.category} className="pick-art" />
                <div>
                  <span className="rank">#{i + 1}</span>
                  <h3><Link to={`/place/${dest.id}`}>{dest.name}</Link></h3>
                  <small className="muted">Why this? {reasons.length ? reasons.join(', ') : 'it is a new place to explore'}.</small>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
