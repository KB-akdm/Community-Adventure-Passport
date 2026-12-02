/** Integration test: check-ins saved in IndexedDB, duplicates blocked, outbox queued. */
import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../src/lib/db';
import { addCheckIn, removeCheckIn, initData } from '../src/hooks/useData';

beforeEach(async () => {
  await initData();
  await db.checkIns.clear();
  await db.outbox.clear();
});

describe('addCheckIn', () => {
  const input = { destinationId: 'd-riverside-park', visitDate: '2026-01-05', rating: 5, notes: '' };

  it('saves and queues for sync', async () => {
    const res = await addCheckIn(input);
    expect(res.ok).toBe(true);
    expect(await db.checkIns.count()).toBe(1);
    expect(await db.outbox.count()).toBe(1);
  });

  it('blocks a duplicate stamp for the same place and day', async () => {
    await addCheckIn(input);
    const res = await addCheckIn(input);
    expect(res.ok).toBe(false);
    expect(res.errors.visitDate).toMatch(/already/);
  });

  it('returns field errors for bad input', async () => {
    const res = await addCheckIn({ ...input, visitDate: '2999-01-01', rating: 9 });
    expect(res.ok).toBe(false);
    expect(Object.keys(res.errors)).toEqual(expect.arrayContaining(['visitDate', 'rating']));
  });

  it('removes a check-in', async () => {
    const { id } = await addCheckIn(input);
    await removeCheckIn(id);
    expect(await db.checkIns.count()).toBe(0);
  });
});
