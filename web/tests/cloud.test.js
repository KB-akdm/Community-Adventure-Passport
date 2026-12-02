/** Cloud tests with a fake Supabase client: outbox flush, permanent-error rollback, pull + owner switch. */
import { describe, it, expect, beforeEach, vi } from 'vitest';

const calls = [];
let failWith = null;
let tables = {};

/** Minimal chainable fake of the supabase-js query builder. */
function builder(table) {
  const b = {
    upsert: async (row) => (calls.push(['upsert', table, row]), { error: failWith }),
    delete: () => ({ eq: async (col, val) => (calls.push(['delete', table, col, val]), { error: failWith }) }),
    select: () => {
      const q = { data: tables[table] ?? [], error: null };
      const chain = Object.assign(Promise.resolve(q), {
        order: () => chain,
        not: () => chain,
        eq: () => chain,
        maybeSingle: async () => ({ data: (tables[table] ?? [])[0] ?? null }),
      });
      return chain;
    },
  };
  return b;
}

vi.mock('../src/lib/supabase', () => ({
  PHOTO_API: '',
  supabase: {
    auth: { getSession: async () => ({ data: { session: { access_token: 't', user: { id: 'u1' } } } }) },
    from: (t) => builder(t),
  },
}));

const { db } = await import('../src/lib/db');
const { enqueue, flushOutbox } = await import('../src/lib/sync');
const { syncNow, mapChallenge, mapDestination, mapEvent, mapCheckIn } = await import('../src/lib/cloud');

beforeEach(async () => {
  calls.length = 0;
  failWith = null;
  tables = {};
  await db.checkIns.clear();
  await db.outbox.clear();
  await db.meta.clear();
});

describe('mappers', () => {
  it('maps database rows to app objects', () => {
    expect(mapDestination({ id: 'a', name: 'A', category: 'park', is_free: true, is_indoor: false, accessibility_notes: 'x', image_key: 'public/a.webp' })).toMatchObject({ isFree: true, accessibility: 'x', imageKey: 'public/a.webp' });
    expect(mapChallenge({ id: 'c', title: 'T', description: 'D', rule: { categories: ['park'], target: 2 }, starts_on: '2026-01-01', ends_on: '2026-01-31' })).toMatchObject({ category: ['park'], target: 2 });
    expect(mapEvent({ id: 'e', destination_id: 'a', title: 'E', starts_at: '2026-03-04T10:00:00Z' }).date).toBe('2026-03-04');
    expect(mapCheckIn({ id: 'i', destination_id: 'a', visit_date: '2026-01-05', rating: 4, notes: null, photo_key: null, created_at: '2026-01-05T00:00:00Z' }).notes).toBe('');
  });
});

describe('flushOutbox', () => {
  it('uploads queued jobs in order and clears the queue', async () => {
    await enqueue('checkIn', { id: 'i1', destinationId: 'd-riverside-park', visitDate: '2026-01-05', rating: 5, notes: '' });
    await enqueue('challengeJoin', { challengeId: 'ch-parks', join: true });
    await enqueue('rsvp', { eventId: 'ev-1', going: true });
    await flushOutbox();
    expect(calls.map((c) => c[1])).toEqual(['check_ins', 'challenge_joins', 'event_rsvps']);
    expect(await db.outbox.count()).toBe(0);
  });

  it('keeps jobs queued on a temporary failure', async () => {
    failWith = { code: '08006', message: 'network' };
    await enqueue('rsvp', { eventId: 'ev-1', going: true });
    await flushOutbox();
    expect(await db.outbox.count()).toBe(1);
  });

  it('rolls back a check-in the server rejects for good (duplicate stamp)', async () => {
    await db.checkIns.add({ id: 'dup', destinationId: 'd-riverside-park', visitDate: '2026-01-05', rating: 5 });
    failWith = { code: '23505', message: 'duplicate' };
    await enqueue('checkIn', { id: 'dup', destinationId: 'd-riverside-park', visitDate: '2026-01-05', rating: 5 });
    await flushOutbox();
    expect(await db.outbox.count()).toBe(0);
    expect(await db.checkIns.count()).toBe(0);
  });
});

describe('syncNow', () => {
  it('pulls the signed-in users check-ins and profile', async () => {
    tables = {
      check_ins: [{ id: 'srv', destination_id: 'd-oak-grove', visit_date: '2026-02-02', rating: 3, notes: 'hi', photo_key: null, created_at: '2026-02-02T00:00:00Z' }],
      challenge_joins: [{ challenge_id: 'ch-parks' }],
      profiles: [{ display_name: 'Keya', show_on_leaderboard: true, role: 'explorer' }],
    };
    await syncNow();
    expect((await db.checkIns.toArray()).map((c) => c.id)).toEqual(['srv']);
    expect((await db.meta.get('joinedChallenges')).value).toEqual(['ch-parks']);
    expect((await db.meta.get('profile')).value.displayName).toBe('Keya');
    expect((await db.meta.get('owner')).value).toBe('u1');
  });

  it('wipes data left on the device by a different user', async () => {
    await db.meta.put({ key: 'owner', value: 'someone-else' });
    await db.checkIns.add({ id: 'old', destinationId: 'd-oak-grove', visitDate: '2026-02-02', rating: 3 });
    await syncNow();
    expect(await db.checkIns.count()).toBe(0);
  });

  it('does not overwrite local work that has not uploaded yet', async () => {
    failWith = { code: '08006', message: 'network' };
    await db.checkIns.add({ id: 'mine', destinationId: 'd-oak-grove', visitDate: '2026-02-02', rating: 3 });
    await enqueue('checkIn', { id: 'mine', destinationId: 'd-oak-grove', visitDate: '2026-02-02', rating: 3 });
    tables = { check_ins: [] };
    await syncNow();
    expect((await db.checkIns.toArray()).map((c) => c.id)).toEqual(['mine']);
  });
});
