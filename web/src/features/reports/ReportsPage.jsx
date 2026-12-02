/** ReportsPage.jsx - customizable report: range, categories, sections, sort; CSV and print export. */
import { useMemo, useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { useCheckIns, useDestinations } from '../../hooks/useData';
import { useMeta } from '../../hooks/useMeta';
import { enqueue, flushOutbox } from '../../lib/sync';
import { categories } from '../../data/categories';
import { earnedBadges } from '../../data/badges';
import { reportConfigSchema } from '../../lib/schemas';
import { presetRange, filterVisits, summarize, byCategory, overTime, topRated } from '../../lib/reportBuilder';
import { toCsv, downloadText } from '../../lib/csv';
import { EmptyState, Field, Stars } from '../../components/UI';
import PageHeader from '../../components/PageHeader';

const SECTIONS = [
  ['summary', 'Summary stats'],
  ['category', 'Visits by category'],
  ['time', 'Visits over time'],
  ['top', 'Top-rated places'],
  ['log', 'Full visit log'],
];

export default function ReportsPage() {
  const { checkIns } = useCheckIns();
  const { destinations, destMap } = useDestinations();
  const [initialStart, initialEnd] = presetRange('year');
  const [cfg, setCfg] = useState({ start: initialStart, end: initialEnd, categories: [], sections: ['summary', 'category', 'time', 'top', 'log'], sort: 'date-desc' });
  const [presets, setPresets] = useMeta('reportPresets', []);
  const [presetName, setPresetName] = useState('');

  const check = reportConfigSchema.safeParse(cfg);
  const error = check.success ? null : check.error.issues[0].message;

  const visits = useMemo(() => (check.success ? filterVisits(checkIns, destMap, cfg) : []), [check.success, checkIns, destMap, cfg]);
  const summary = summarize(visits, destinations.length);
  const has = (s) => cfg.sections.includes(s);
  const toggleIn = (key, v) => setCfg((c) => ({ ...c, [key]: c[key].includes(v) ? c[key].filter((x) => x !== v) : [...c[key], v] }));
  const setRange = (p) => {
    const [start, end] = presetRange(p);
    setCfg((c) => ({ ...c, start, end }));
  };

  async function savePreset() {
    const name = presetName.trim();
    const existing = presets.find((p) => p.name === name);
    const id = existing?.id ?? crypto.randomUUID();
    await setPresets((p) => [...p.filter((x) => x.name !== name), { id, name, cfg }]);
    await enqueue('preset', { id, name, config: cfg });
    flushOutbox();
    setPresetName('');
  }

  function exportCsv() {
    const rows = visits.map((v) => [v.visitDate, v.dest.name, v.dest.category, v.rating, v.notes]);
    downloadText('passport-report.csv', toCsv(['Date', 'Place', 'Category', 'Rating', 'Notes'], rows));
  }

  return (
    <>
      <PageHeader icon="reports" title="Reports" pillar="Track" tone="gold">
        Turn your visits into a report you can customize, print, or export.
      </PageHeader>

      <form className="card no-print" onSubmit={(e) => e.preventDefault()}>
        <div className="row">
          <button type="button" className="btn ghost" onClick={() => setRange('month')}>This month</button>
          <button type="button" className="btn ghost" onClick={() => setRange('3months')}>Last 3 months</button>
          <button type="button" className="btn ghost" onClick={() => setRange('year')}>This year</button>
        </div>
        <div className="row">
          <Field id="r-start" label="Start date">
            <input id="r-start" type="date" value={cfg.start} onChange={(e) => setCfg({ ...cfg, start: e.target.value })} />
          </Field>
          <Field id="r-end" label="End date" error={error}>
            <input id="r-end" type="date" value={cfg.end} onChange={(e) => setCfg({ ...cfg, end: e.target.value })} aria-invalid={Boolean(error)} />
          </Field>
        </div>
        <fieldset>
          <legend>Categories (none selected = all)</legend>
          {categories.map((c) => (
            <label key={c.id} className="check">
              <input type="checkbox" checked={cfg.categories.includes(c.id)} onChange={() => toggleIn('categories', c.id)} /> {c.label}
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Sections</legend>
          {SECTIONS.map(([k, label]) => (
            <label key={k} className="check">
              <input type="checkbox" checked={has(k)} onChange={() => toggleIn('sections', k)} /> {label}
            </label>
          ))}
        </fieldset>
        <Field id="r-sort" label="Sort visit log by">
          <select id="r-sort" value={cfg.sort} onChange={(e) => setCfg({ ...cfg, sort: e.target.value })}>
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
            <option value="rating-desc">Highest rated</option>
            <option value="name">Place name</option>
          </select>
        </Field>
        <div className="row">
          <button type="button" className="btn" disabled={!check.success} onClick={exportCsv}>Download CSV</button>
          <button type="button" className="btn" disabled={!check.success} onClick={() => window.print()}>Print / Save as PDF</button>
        </div>
        <div className="row">
          <input aria-label="Preset name" placeholder="Preset name" value={presetName} maxLength={40} onChange={(e) => setPresetName(e.target.value)} />
          <button type="button" className="btn ghost" disabled={presetName.trim().length < 2} onClick={savePreset}>
            Save preset
          </button>
          {presets.map((p) => (
            <button key={p.name} type="button" className="btn ghost" onClick={() => setCfg(p.cfg)}>
              Load “{p.name}”
            </button>
          ))}
        </div>
      </form>

      <article className="report" aria-label="Report preview">
        <h2>Adventure report</h2>
        <p className="muted">
          {cfg.start} to {cfg.end} · generated {new Date().toLocaleDateString()}
        </p>
        {!check.success ? (
          <EmptyState title="Fix the settings above">{error}</EmptyState>
        ) : visits.length === 0 ? (
          <EmptyState title="No visits in this range">Try a wider date range, or check in at a place first.</EmptyState>
        ) : (
          <>
            {has('summary') && (
              <section className="stats">
                <div className="card"><strong>{summary.totalVisits}</strong> visits</div>
                <div className="card"><strong>{summary.uniquePlaces}</strong> unique places</div>
                <div className="card"><strong>{summary.percentExplored}%</strong> explored</div>
                <div className="card"><strong>{summary.avgRating}</strong> avg rating</div>
                <div className="card"><strong>{earnedBadges(checkIns, destMap).length}</strong> badges</div>
              </section>
            )}
            {has('category') && (
              <section>
                <h3>Visits by category</h3>
                <div className="chart" role="img" aria-label="Bar chart of visits by category">
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={byCategory(visits)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="category" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="visits" fill="#294b39" isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
            {has('time') && (
              <section>
                <h3>Visits over time</h3>
                <div className="chart" role="img" aria-label="Line chart of visits per month">
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={overTime(visits)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Line dataKey="count" stroke="#b58b4c" isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
            {has('top') && (
              <section>
                <h3>Top-rated places</h3>
                <table>
                  <thead><tr><th>Place</th><th>Avg rating</th><th>Visits</th></tr></thead>
                  <tbody>
                    {topRated(visits).map((t) => (
                      <tr key={t.name}><td>{t.name}</td><td>{t.avg}</td><td>{t.visits}</td></tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
            {has('log') && (
              <section>
                <h3>Visit log</h3>
                <table>
                  <thead><tr><th>Date</th><th>Place</th><th>Category</th><th>Rating</th></tr></thead>
                  <tbody>
                    {visits.map((v) => (
                      <tr key={v.id}><td>{v.visitDate}</td><td>{v.dest.name}</td><td>{v.dest.category}</td><td><Stars value={v.rating} /></td></tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </>
        )}
      </article>
    </>
  );
}
