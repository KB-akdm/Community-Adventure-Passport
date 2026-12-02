/**
 * reportBuilder.js - pure functions that turn check-ins into report data.
 * Works fully offline from IndexedDB data; unit tested.
 */

/** Returns [start, end] ISO dates for a preset range. */
export function presetRange(preset, today = new Date()) {
  const iso = (d) => d.toISOString().slice(0, 10);
  const end = new Date(today);
  const start = new Date(today);
  if (preset === 'month') start.setDate(1);
  else if (preset === '3months') start.setMonth(start.getMonth() - 3);
  else if (preset === 'year') start.setMonth(0, 1);
  return [iso(start), iso(end)];
}

/**
 * Filters and sorts visits for a report.
 * @param {Array} checkIns
 * @param {Map<string,object>} destMap destination id -> destination
 * @param {{start:string,end:string,categories:string[],sort:string}} cfg
 */
export function filterVisits(checkIns, destMap, cfg) {
  const rows = checkIns
    .filter((c) => c.visitDate >= cfg.start && c.visitDate <= cfg.end)
    .map((c) => ({ ...c, dest: destMap.get(c.destinationId) }))
    .filter((r) => r.dest && (!cfg.categories?.length || cfg.categories.includes(r.dest.category)));
  const sorters = {
    'date-desc': (a, b) => b.visitDate.localeCompare(a.visitDate),
    'date-asc': (a, b) => a.visitDate.localeCompare(b.visitDate),
    'rating-desc': (a, b) => b.rating - a.rating,
    name: (a, b) => a.dest.name.localeCompare(b.dest.name),
  };
  return rows.sort(sorters[cfg.sort] ?? sorters['date-desc']);
}

/** Summary numbers; mirrors the report_summary() SQL function. */
export function summarize(visits, totalDestinations) {
  const unique = new Set(visits.map((v) => v.destinationId));
  const avg = visits.length ? visits.reduce((s, v) => s + v.rating, 0) / visits.length : 0;
  return {
    totalVisits: visits.length,
    uniquePlaces: unique.size,
    percentExplored: totalDestinations ? Math.round((unique.size / totalDestinations) * 100) : 0,
    avgRating: Math.round(avg * 100) / 100,
  };
}

/** @returns {Array<{category:string,visits:number,uniquePlaces:number,avgRating:number}>} */
export function byCategory(visits) {
  const groups = new Map();
  for (const v of visits) {
    const g = groups.get(v.dest.category) ?? { category: v.dest.category, visits: 0, ids: new Set(), sum: 0 };
    g.visits += 1;
    g.ids.add(v.destinationId);
    g.sum += v.rating;
    groups.set(v.dest.category, g);
  }
  return [...groups.values()]
    .map((g) => ({
      category: g.category,
      visits: g.visits,
      uniquePlaces: g.ids.size,
      avgRating: Math.round((g.sum / g.visits) * 100) / 100,
    }))
    .sort((a, b) => b.visits - a.visits);
}

/** Visits per month (YYYY-MM), sorted ascending. */
export function overTime(visits) {
  const m = new Map();
  for (const v of visits) {
    const k = v.visitDate.slice(0, 7);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].sort().map(([month, count]) => ({ month, count }));
}

/** Best-rated places (average of ratings), top n. */
export function topRated(visits, n = 5) {
  const m = new Map();
  for (const v of visits) {
    const e = m.get(v.destinationId) ?? { name: v.dest.name, sum: 0, count: 0 };
    e.sum += v.rating;
    e.count += 1;
    m.set(v.destinationId, e);
  }
  return [...m.values()]
    .map((e) => ({ name: e.name, avg: Math.round((e.sum / e.count) * 10) / 10, visits: e.count }))
    .sort((a, b) => b.avg - a.avg || b.visits - a.visits)
    .slice(0, n);
}
