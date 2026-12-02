/** CommunityPage.jsx - Engage: challenges, events + RSVP, suggest a place, leaderboard. */
import { useEffect, useState } from 'react';
import Fuse from 'fuse.js';
import { useCheckIns, useDestinations, useChallenges, useEvents } from '../../hooks/useData';
import { useMeta } from '../../hooks/useMeta';
import { enqueue, flushOutbox } from '../../lib/sync';
import { fetchLeaderboard, fetchPopularPlaces } from '../../lib/cloud';
import { useAuth } from '../../hooks/useAuth';
import { categories } from '../../data/categories';
import { suggestionSchema } from '../../lib/schemas';
import { EmptyState, Field } from '../../components/UI';
import PageHeader from '../../components/PageHeader';
import PlaceArt from '../../components/PlaceArt';

/** Counts distinct places visited within the challenge's date range and category. */
function progress(ch, checkIns, destMap) {
  const cats = [].concat(ch.category);
  const ids = new Set(
    checkIns
      .filter((c) => c.visitDate >= ch.startsOn && c.visitDate <= ch.endsOn && cats.includes(destMap.get(c.destinationId)?.category))
      .map((c) => c.destinationId),
  );
  return ids.size;
}

function Challenges() {
  const { checkIns } = useCheckIns();
  const { destMap } = useDestinations();
  const challenges = useChallenges();
  const [joined, setJoined] = useMeta('joinedChallenges', []);
  const join = async (id) => {
    await setJoined((j) => [...j, id]);
    await enqueue('challengeJoin', { challengeId: id, join: true });
    flushOutbox();
  };
  return (
    <section aria-labelledby="ch">
      <h2 id="ch">Monthly challenges</h2>
      <ul className="grid">
        {challenges.map((ch) => {
          const isJoined = joined.includes(ch.id);
          const done = Math.min(progress(ch, checkIns, destMap), ch.target);
          return (
            <li key={ch.id} className="card challenge">
              <PlaceArt category={[].concat(ch.category)[0]} className="challenge-art" />
              <div className="challenge-body">
                <h3>{ch.title}</h3>
                <p>{ch.description}</p>
                {isJoined ? (
                  <>
                    <div className="bar" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={ch.target} aria-label={`${ch.title} progress`}>
                      <div style={{ width: `${(done / ch.target) * 100}%` }} />
                    </div>
                    <p>
                      {done} / {ch.target} {done >= ch.target && '🎉 Complete!'}
                    </p>
                  </>
                ) : (
                  <button className="btn" onClick={() => join(ch.id)}>
                    Join challenge
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Events() {
  const { destMap } = useDestinations();
  const events = useEvents();
  const [rsvps, setRsvps] = useMeta('rsvps', []);
  const toggle = async (id, going) => {
    await setRsvps((r) => (going ? r.filter((x) => x !== id) : [...r, id]));
    await enqueue('rsvp', { eventId: id, going: !going });
    flushOutbox();
  };
  return (
    <section aria-labelledby="ev">
      <h2 id="ev">Community events</h2>
      <ul className="tickets">
        {events.map((e) => {
          const going = rsvps.includes(e.id);
          const [, mm, dd] = e.date.split('-');
          const month = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][Number(mm) - 1];
          return (
            <li key={e.id} className="card ticket">
              <div className="ticket-date" aria-hidden="true">
                <small>{month}</small>
                <strong>{dd}</strong>
              </div>
              <div className="ticket-body">
              <strong>{e.title}</strong>
              <br />
              <small className="muted">📍 {destMap.get(e.destinationId)?.name} · {e.date}</small>
              <p>{e.description}</p>
              <button className={going ? 'btn ghost' : 'btn'} aria-pressed={going} onClick={() => toggle(e.id, going)}>
                {going ? '✔ Going (tap to cancel)' : 'RSVP'}
              </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Suggest() {
  const { destinations } = useDestinations();
  const [list, setList] = useMeta('suggestions', []);
  const [form, setForm] = useState({ name: '', category: 'park', address: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [ok, setOk] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const parsed = suggestionSchema.safeParse(form);
    const errs = {};
    if (!parsed.success) for (const i of parsed.error.issues) errs[i.path[0]] ??= i.message;
    else {
      // Semantic check: not already in the passport (fuzzy match)
      const hit = new Fuse(destinations, { keys: ['name'], threshold: 0.2 }).search(parsed.data.name)[0];
      if (hit) errs.name = `"${hit.item.name}" is already in the passport`;
    }
    setErrors(errs);
    setOk(false);
    if (Object.keys(errs).length) return;
    await setList((l) => [...l, { name: parsed.data.name, status: 'pending' }]);
    await enqueue('suggestion', { id: crypto.randomUUID(), ...parsed.data }); // uploaded when signed in
    flushOutbox();
    setForm({ name: '', category: 'park', address: '', reason: '' });
    setOk(true);
  }

  return (
    <section aria-labelledby="sg">
      <h2 id="sg">Suggest a place</h2>
      <form className="card" onSubmit={submit} noValidate>
        {ok && <p role="status">Thanks! An admin will review your suggestion.</p>}
        <Field id="sg-name" label="Place name" error={errors.name}>
          <input id="sg-name" value={form.name} onChange={set('name')} maxLength={80} />
        </Field>
        <Field id="sg-cat" label="Category">
          <select id="sg-cat" value={form.category} onChange={set('category')}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="sg-addr" label="Address" error={errors.address}>
          <input id="sg-addr" value={form.address} onChange={set('address')} maxLength={120} />
        </Field>
        <Field id="sg-reason" label="Why should it be added?" error={errors.reason}>
          <textarea id="sg-reason" rows={3} value={form.reason} onChange={set('reason')} maxLength={300} />
        </Field>
        <button className="btn" type="submit">
          Submit suggestion
        </button>
      </form>
      {list.length > 0 && (
        <p className="muted">
          Your suggestions: {list.map((s) => `${s.name} (${s.status})`).join(', ')}
        </p>
      )}
    </section>
  );
}

function Leaderboard() {
  const { cloudEnabled, user } = useAuth();
  const [rows, setRows] = useState(null);
  const [popular, setPopular] = useState(null);
  useEffect(() => {
    fetchLeaderboard().then(setRows);
    fetchPopularPlaces().then(setPopular);
  }, [user]);
  return (
    <>
      <section aria-labelledby="pop">
        <h2 id="pop">Most-visited places in town</h2>
        {!popular ? (
          <EmptyState title="Community stats need internet and a cloud account">
            {cloudEnabled ? 'Connect to the internet to see what everyone is exploring.' : 'Cloud features are not set up in this copy of the app.'}
          </EmptyState>
        ) : (
          <ol className="rank-list">
            {popular.map((p) => (
              <li key={p.destination_id}>
                <strong>{p.name}</strong> <span className="muted">{p.visits} visits{p.avg_rating ? ` · ★ ${p.avg_rating}` : ''}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section aria-labelledby="lb">
        <h2 id="lb">Leaderboard</h2>
        {!rows ? (
          <EmptyState title="Leaderboard needs an account and internet">
            {user ? 'Connect to the internet to load it.' : 'Sign in, then opt in from Account to appear. Only display names are shown.'}
          </EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState title="Nobody has opted in yet">Be the first! Turn it on from your Account page.</EmptyState>
        ) : (
          <ol className="rank-list">
            {rows.map((r, i) => (
              <li key={r.display_name + i}>
                <span className="medal" aria-hidden="true">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span> <strong>{r.display_name}</strong> <span className="muted">{r.stamps} stamps</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

export default function CommunityPage() {
  return (
    <>
      <PageHeader icon="community" title="Community" pillar="Engage" tone="violet">
        Join challenges, go to local events and help your community grow the passport.
      </PageHeader>
      <Challenges />
      <Events />
      <Suggest />
      <Leaderboard />
    </>
  );
}
