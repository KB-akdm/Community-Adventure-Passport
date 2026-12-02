/** PassportPage.jsx - Track: stamp grid, progress, badges, journal, and shareable card PNG. */
import { Link } from 'react-router-dom';
import { useCheckIns, useDestinations, removeCheckIn } from '../../hooks/useData';
import { badges, earnedBadges } from '../../data/badges';
import { EmptyState, Stars } from '../../components/UI';
import PageHeader from '../../components/PageHeader';
import PhotoThumb from './PhotoThumb';
import Stamp from '../../components/Stamp';

/** Draws a summary card to a canvas and downloads it as PNG. */
function exportCard(stamps, total, earned) {
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 500;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4eb';
  g.fillRect(0, 0, 900, 500);
  g.fillStyle = '#294b39';
  g.fillRect(0, 0, 900, 90);
  g.fillStyle = '#fff';
  g.font = 'bold 36px sans-serif';
  g.fillText('Community Adventure Passport', 30, 58);
  g.fillStyle = '#26372e';
  g.font = '28px sans-serif';
  g.fillText(`${stamps} of ${total} places explored`, 30, 150);
  g.font = '26px sans-serif';
  g.fillText(earned.length ? `Badges: ${earned.map((b) => b.name).join(', ')}` : 'Badges: none yet', 30, 210, 840);
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = 'my-passport.png';
  a.click();
}

export default function PassportPage() {
  const { checkIns, visitedIds } = useCheckIns();
  const { destinations, destMap } = useDestinations();
  const earned = earnedBadges(checkIns, destMap);
  const pct = destinations.length ? Math.round((visitedIds.size / destinations.length) * 100) : 0;

  return (
    <>
      <PageHeader icon="passport" title="My Passport" pillar="Track" tone="rose">
        Every stamp records a real visit, so you can see how much of your community you have explored.
      </PageHeader>

      <section className="passport-cover">
        <h2>
          {visitedIds.size} of {destinations.length} places explored ({pct}%)
        </h2>
        <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Places explored">
          <div style={{ width: `${pct}%` }} />
        </div>
        <button className="btn ghost" onClick={() => exportCard(visitedIds.size, destinations.length, earned)}>
          Download passport card (PNG)
        </button>
      </section>

      <section aria-labelledby="stamps">
        <h2 id="stamps">Stamps</h2>
        <ul className="stamps">
          {destinations.map((d) => {
            const got = visitedIds.has(d.id);
            const last = checkIns.find((c) => c.destinationId === d.id);
            return (
              <li key={d.id} className={got ? 'stamp got' : 'stamp'} style={{ '--tilt': `${((d.id.length * 7) % 9) - 4}deg` }}>
                <Link to={`/place/${d.id}`}>
                  <Stamp dest={d} visited={got} date={last?.visitDate} />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="badges">
        <h2 id="badges">Badges</h2>
        <ul className="grid">
          {badges.map((b) => {
            const got = earned.some((e) => e.id === b.id);
            return (
              <li key={b.id} className={got ? 'card badge got' : 'card badge'}>
                <span aria-hidden="true" className="big">
                  {got ? b.icon : '🔒'}
                </span>
                <strong>{b.name}</strong>
                <small>{b.description}</small>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="journal">
        <h2 id="journal">Journal</h2>
        {checkIns.length === 0 ? (
          <EmptyState title="Your journal is empty">
            Pick a place on <Link to="/explore">Explore</Link> and make your first check-in.
          </EmptyState>
        ) : (
          <ul className="journal">
            {checkIns.map((c) => (
              <li key={c.id} className="card">
                <strong>{destMap.get(c.destinationId)?.name ?? 'Unknown place'}</strong> · {c.visitDate} · <Stars value={c.rating} />
                {c.notes && <p>{c.notes}</p>}
                <PhotoThumb checkIn={c} />
                <button
                  className="btn danger"
                  onClick={() => {
                    if (window.confirm('Delete this check-in? This cannot be undone.')) removeCheckIn(c.id);
                  }}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
