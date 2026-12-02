/** SettingsPage.jsx - theme, text size, backup export/import, and clearing local data. */
import { useState } from 'react';
import { useLocalState } from '../../hooks/useLocalState';
import { useCheckIns, importCheckIns } from '../../hooks/useData';
import { backupSchema } from '../../lib/schemas';
import { downloadText } from '../../lib/csv';
import { db } from '../../lib/db';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';

export default function SettingsPage() {
  const [theme, setTheme] = useLocalState('theme', 'light');
  const [fontSize, setFontSize] = useLocalState('fontSize', 100);
  const { checkIns } = useCheckIns();
  const [msg, setMsg] = useState('');

  function exportData() {
    const data = {
      app: 'adventure-passport',
      version: 1,
      checkIns: checkIns.map(({ id, destinationId, visitDate, rating, notes }) => ({ id, destinationId, visitDate, rating, notes: notes ?? '' })),
    };
    downloadText('adventure-passport-backup.json', JSON.stringify(data, null, 2), 'application/json');
  }

  async function importData(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const parsed = backupSchema.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) {
        setMsg(`That file is not a valid backup: ${parsed.error.issues[0].message}`);
        return;
      }
      const n = await importCheckIns(parsed.data.checkIns);
      setMsg(`Imported ${n} check-in${n === 1 ? '' : 's'}.`);
    } catch {
      setMsg('That file could not be read as JSON.');
    }
  }

  async function clearAll() {
    if (!window.confirm('Delete ALL data on this device? This cannot be undone.')) return;
    await db.transaction('rw', db.checkIns, db.photos, db.outbox, async () => {
      await db.checkIns.clear();
      await db.photos.clear();
      await db.outbox.clear();
    });
    setMsg('All local check-ins were deleted.');
  }

  return (
    <>
      <PageHeader icon="settings" title="Settings" tone="orange">
        Make the app yours: theme, text size and your data.
      </PageHeader>
      <section className="card">
        <h2>Appearance</h2>
        <div className="swatches" role="radiogroup" aria-label="Theme">
          {[
            ['light', 'Light', '☀️'],
            ['dark', 'Dark', '🌙'],
            ['contrast', 'High contrast', '👁️'],
          ].map(([id, label, icon]) => (
            <button key={id} type="button" role="radio" aria-checked={theme === id} className={`swatch sw-${id}${theme === id ? ' on' : ''}`} onClick={() => setTheme(id)}>
              <span aria-hidden="true">{icon}</span>
              {label}
            </button>
          ))}
        </div>
        <label htmlFor="fs">Text size ({fontSize}%)</label>
        <input id="fs" type="range" min="90" max="150" step="10" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
      </section>
      <section className="card">
        <h2>Your data</h2>
        <p>Account: <Link to="/account">sign in or manage account</Link></p>
        <button className="btn" onClick={exportData}>Export my data (JSON)</button>
        <label htmlFor="imp">Import a backup</label>
        <input id="imp" type="file" accept="application/json" onChange={importData} />
        <button className="btn danger" onClick={clearAll}>Delete all data on this device</button>
        {msg && <p role="status">{msg}</p>}
      </section>
    </>
  );
}
