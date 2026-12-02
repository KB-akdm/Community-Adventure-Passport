/** Unit tests for the pure logic: validation, CSV, reports, recommender, help assistant, badges. */
import { describe, it, expect } from 'vitest';
import { checkInSchema, validatePhoto, reportConfigSchema, suggestionSchema, todayString } from '../src/lib/schemas';
import { toCsv, escapeCell } from '../src/lib/csv';
import { filterVisits, summarize, byCategory, overTime, topRated } from '../src/lib/reportBuilder';
import { recommend } from '../src/lib/recommend';
import { ask, normalize } from '../src/lib/helpAssistant';
import { earnedBadges } from '../src/data/badges';
import { destinations } from '../src/data/destinations';

const destMap = new Map(destinations.map((d) => [d.id, d]));
const good = { destinationId: 'd-riverside-park', visitDate: '2026-01-05', rating: 4, notes: 'Fun' };

describe('checkInSchema', () => {
  it('accepts a valid check-in', () => expect(checkInSchema.safeParse(good).success).toBe(true));
  it('rejects a future date', () => {
    const r = checkInSchema.safeParse({ ...good, visitDate: '2999-01-01' });
    expect(r.success).toBe(false);
    expect(r.error.issues[0].message).toMatch(/future/);
  });
  it('rejects rating out of range and non-integers', () => {
    expect(checkInSchema.safeParse({ ...good, rating: 0 }).success).toBe(false);
    expect(checkInSchema.safeParse({ ...good, rating: 6 }).success).toBe(false);
    expect(checkInSchema.safeParse({ ...good, rating: 2.5 }).success).toBe(false);
  });
  it('rejects notes over 500 characters', () => expect(checkInSchema.safeParse({ ...good, notes: 'x'.repeat(501) }).success).toBe(false));
  it('allows today', () => expect(checkInSchema.safeParse({ ...good, visitDate: todayString() }).success).toBe(true));
});

describe('validatePhoto', () => {
  it('rejects wrong type and oversize', () => {
    expect(validatePhoto({ type: 'image/gif', size: 10 })).toMatch(/JPEG/);
    expect(validatePhoto({ type: 'image/png', size: 3 * 1024 * 1024 })).toMatch(/2 MB/);
    expect(validatePhoto({ type: 'image/png', size: 100 })).toBeNull();
    expect(validatePhoto(null)).toBeNull();
  });
});

describe('other schemas', () => {
  it('report end must not precede start', () => {
    const base = { categories: [], sections: ['summary'], sort: 'date-desc' };
    expect(reportConfigSchema.safeParse({ ...base, start: '2026-02-01', end: '2026-01-01' }).success).toBe(false);
    expect(reportConfigSchema.safeParse({ ...base, start: '2026-01-01', end: '2026-02-01' }).success).toBe(true);
  });
  it('suggestion needs a reason', () => {
    expect(suggestionSchema.safeParse({ name: 'New Park', category: 'park', address: '1 Main St', reason: 'short' }).success).toBe(false);
  });
});

describe('csv', () => {
  it('escapes commas, quotes and newlines', () => {
    expect(escapeCell('a,b')).toBe('"a,b"');
    expect(escapeCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCell('line\nbreak')).toBe('"line\nbreak"');
  });
  it('neutralises formulas', () => expect(escapeCell('=SUM(A1)')).toBe("'=SUM(A1)"));
  it('builds rows', () => expect(toCsv(['a', 'b'], [[1, 'x,y']])).toBe('a,b\r\n1,"x,y"'));
});

const visits = [
  { id: '1', destinationId: 'd-riverside-park', visitDate: '2026-01-05', rating: 5, notes: '' },
  { id: '2', destinationId: 'd-oak-grove', visitDate: '2026-01-20', rating: 3, notes: '' },
  { id: '3', destinationId: 'd-public-library', visitDate: '2026-02-02', rating: 4, notes: '' },
];
const cfg = { start: '2026-01-01', end: '2026-12-31', categories: [], sort: 'date-desc' };

describe('reportBuilder', () => {
  it('filters by date and category, sorts', () => {
    expect(filterVisits(visits, destMap, { ...cfg, end: '2026-01-31' })).toHaveLength(2);
    expect(filterVisits(visits, destMap, { ...cfg, categories: ['library'] })).toHaveLength(1);
    expect(filterVisits(visits, destMap, cfg)[0].id).toBe('3');
  });
  it('summarizes', () => {
    const s = summarize(filterVisits(visits, destMap, cfg), destinations.length);
    expect(s.totalVisits).toBe(3);
    expect(s.uniquePlaces).toBe(3);
    expect(s.avgRating).toBe(4);
  });
  it('groups by category and month', () => {
    const v = filterVisits(visits, destMap, cfg);
    expect(byCategory(v)[0]).toMatchObject({ category: 'park', visits: 2 });
    expect(overTime(v)).toEqual([{ month: '2026-01', count: 2 }, { month: '2026-02', count: 1 }]);
    expect(topRated(v)[0].name).toBe('Riverside Park');
  });
});

describe('recommend', () => {
  const now = new Date('2026-03-04T12:00:00'); // Wednesday
  it('never suggests visited places and returns at most 3', () => {
    const r = recommend(destinations, visits, { now });
    expect(r.length).toBeLessThanOrEqual(3);
    expect(r.every((x) => !visits.some((v) => v.destinationId === x.dest.id))).toBe(true);
  });
  it('prefers the least-visited category and explains why', () => {
    const r = recommend(destinations, visits, { now });
    expect(r[0].reasons.join(' ')).toMatch(/fewest/);
  });
  it('rewards joined challenge categories', () => {
    const r = recommend(destinations, [], { now, challengeCategories: ['trail'] });
    expect(r[0].dest.category).toBe('trail');
  });
});

describe('help assistant', () => {
  it('normalizes', () => expect(normalize('How do I get a Badge?')).toBe('get badge'));
  it('answers a known question', () => {
    const r = ask('How do I earn a badge?');
    expect(r.type).toBe('answer');
    expect(r.item.route).toBe('/passport');
  });
  it('understands synonyms', () => expect(ask('does it work without wifi').item.q).toMatch(/internet/));
  it('is unsure about nonsense and handles empty', () => {
    expect(ask('zzzz qqqq').type).toBe('unsure');
    expect(ask('   ').type).toBe('empty');
  });
});

describe('badges', () => {
  it('awards by category counts', () => {
    const v = [
      { destinationId: 'd-public-library' },
      { destinationId: 'd-branch-library' },
    ];
    const ids = earnedBadges(v, destMap).map((b) => b.id);
    expect(ids).toContain('bookworm');
    expect(ids).toContain('first-stamp');
    expect(ids).not.toContain('local-legend');
  });
});
