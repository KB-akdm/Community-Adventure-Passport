/**
 * community.js - local copies of challenges and events so Engage works offline.
 * In production these come from the Supabase `challenges` and `events` tables.
 * Dates are generated relative to today so the demo never looks stale.
 */
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const now = new Date();
const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
const inDays = (n) => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));

export const challenges = [
  { id: 'ch-parks', title: 'Park Hopper', description: 'Visit 2 different parks this month.', category: 'park', target: 2, startsOn: iso(monthStart), endsOn: iso(monthEnd) },
  { id: 'ch-culture', title: 'Culture Crawl', description: 'Visit 2 museums or historic sites this month.', category: ['museum', 'historic_site'], target: 2, startsOn: iso(monthStart), endsOn: iso(monthEnd) },
  { id: 'ch-trails', title: 'Trail Explorer', description: 'Walk 1 trail this month.', category: 'trail', target: 1, startsOn: iso(monthStart), endsOn: iso(monthEnd) },
];

export const events = [
  { id: 'ev-1', destinationId: 'd-farmers-market', title: 'Harvest Tasting Day (sample)', date: inDays(4), description: 'Sample event: taste local produce.' },
  { id: 'ev-2', destinationId: 'd-public-library', title: 'Story Hour (sample)', date: inDays(2), description: 'Sample event: stories for all ages.' },
  { id: 'ev-3', destinationId: 'd-creek-trail', title: 'Guided Nature Walk (sample)', date: inDays(9), description: 'Sample event: ranger-led walk.' },
];
