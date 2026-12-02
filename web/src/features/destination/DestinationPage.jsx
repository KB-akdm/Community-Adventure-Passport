/** DestinationPage.jsx - place details, hours, upcoming events and the check-in form. */
import { useParams, Link } from 'react-router-dom';
import { useDestinations, useCheckIns, useEvents } from '../../hooks/useData';
import { categoryById } from '../../data/categories';
import { DAY_ORDER, DAY_LABELS, isOpenNow } from '../../lib/hours';
import { Stars } from '../../components/UI';
import PlaceImage from '../../components/PlaceImage';
import CheckInForm from './CheckInForm';

export default function DestinationPage() {
  const { id } = useParams();
  const { destMap, ready } = useDestinations();
  const { checkIns } = useCheckIns();
  const events = useEvents();
  const d = destMap.get(id);

  if (!ready) return <p>Loading…</p>;
  if (!d)
    return (
      <section className="card">
        <h1>Place not found</h1>
        <Link to="/explore">Back to Explore</Link>
      </section>
    );

  const cat = categoryById[d.category];
  const visits = checkIns.filter((c) => c.destinationId === d.id);
  const upcoming = events.filter((e) => e.destinationId === d.id);
  const open = isOpenNow(d.hours);

  return (
    <>
      <p>
        <Link to="/explore">← Back to Explore</Link>
      </p>
      <div className="banner">
        <PlaceImage dest={d} className="banner-art" />
        <h1>{d.name}</h1>
      </div>
      <p>
        <span className="pill" style={{ background: cat.color }}>
          {cat.icon} {cat.label}
        </span>{' '}
        <span className={open ? 'pill open' : 'pill closed'}>{open ? 'Open now' : 'Closed now'}</span>
      </p>
      <section className="card">
        <p>{d.description}</p>
        <p>
          <strong>Address:</strong> {d.address}
          <br />
          <strong>Cost:</strong> {d.isFree ? 'Free' : 'Paid'} · <strong>Setting:</strong> {d.isIndoor ? 'Indoor' : 'Outdoor'}
          <br />
          <strong>Accessibility:</strong> {d.accessibility || 'No notes yet'}
        </p>
        <h2>Hours</h2>
        {d.hours ? (
          <table>
            <tbody>
              {DAY_ORDER.map((k) => (
                <tr key={k}>
                  <th scope="row">{DAY_LABELS[k]}</th>
                  <td>{d.hours[k] ?? 'Closed'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Always open.</p>
        )}
        <small className="muted">
          Source: {d.sourceName} ({d.sourceUrl})
        </small>
      </section>

      {upcoming.length > 0 && (
        <section className="card">
          <h2>Upcoming events</h2>
          <ul>
            {upcoming.map((e) => (
              <li key={e.id}>
                {e.date}: {e.title}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <h2>Your visits</h2>
        {visits.length === 0 ? (
          <p>No stamps here yet. Be the first one below!</p>
        ) : (
          <ul>
            {visits.map((v) => (
              <li key={v.id}>
                {v.visitDate} <Stars value={v.rating} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <CheckInForm destination={d} />
    </>
  );
}
