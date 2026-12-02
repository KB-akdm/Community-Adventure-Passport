/**
 * useData.js - destinations and check-ins, always read from IndexedDB first.
 * Writes go to IndexedDB, then into the outbox for Supabase.
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '../lib/db';
import { destinations as seed } from '../data/destinations';
import { checkInSchema, validatePhoto } from '../lib/schemas';
import { compressPhoto } from '../lib/photos';
import { queueCheckIn, queueDelete, flushOutbox } from '../lib/sync';
import { challenges as localChallenges, events as localEvents } from '../data/community';

/** Loads the bundled destinations into IndexedDB (first run / data updates). */
export async function initData() {
  const count = await db.destinations.count();
  if (count === 0) await db.destinations.bulkPut(seed); // later, the cloud sync replaces these
}

/** Challenges: from Supabase when synced, otherwise the bundled copy. */
export function useChallenges() {
  const row = useLiveQuery(() => db.meta.get('cloudChallenges'), []);
  return row?.value?.length ? row.value : localChallenges;
}

/** Events: from Supabase when synced, otherwise the bundled copy. */
export function useEvents() {
  const row = useLiveQuery(() => db.meta.get('cloudEvents'), []);
  return row?.value?.length ? row.value : localEvents;
}

// Last known results, so a page that mounts again shows data immediately
// instead of flashing empty while IndexedDB answers (this removed the "glitch" on tab switches).
let lastDestinations = seed;
let lastCheckIns = [];

/** @returns {{destinations:Array, destMap:Map<string,object>, ready:boolean}} */
export function useDestinations() {
  const live = useLiveQuery(() => db.destinations.toArray(), []);
  if (live) lastDestinations = live;
  const list = lastDestinations;
  const destMap = useMemo(() => new Map(list.map((d) => [d.id, d])), [list]);
  return { destinations: list, destMap, ready: true };
}

/** @returns {{checkIns:Array, visitedIds:Set<string>}} newest first */
export function useCheckIns() {
  const live = useLiveQuery(() => db.checkIns.orderBy('visitDate').reverse().toArray(), []);
  if (live) lastCheckIns = live;
  const checkIns = lastCheckIns;
  const visitedIds = useMemo(() => new Set(checkIns.map((c) => c.destinationId)), [checkIns]);
  return { checkIns, visitedIds };
}

/** Number of changes waiting to sync. */
export function usePendingCount() {
  return useLiveQuery(() => db.outbox.count(), [], 0);
}

/**
 * Validates and saves a check-in.
 * @returns {Promise<{ok:true,id:string}|{ok:false,errors:Record<string,string>}>}
 */
export async function addCheckIn(input, photoFile) {
  const parsed = checkInSchema.safeParse(input);
  const errors = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) errors[issue.path[0] ?? 'form'] ??= issue.message;
  }
  const photoError = validatePhoto(photoFile);
  if (photoError) errors.photo = photoError;
  if (!Object.keys(errors).length) {
    // Semantic check: one stamp per place per day
    const dup = await db.checkIns
      .where('destinationId')
      .equals(parsed.data.destinationId)
      .and((c) => c.visitDate === parsed.data.visitDate)
      .count();
    if (dup) errors.visitDate = 'You already stamped this place on that day';
  }
  if (Object.keys(errors).length) return { ok: false, errors };

  const id = crypto.randomUUID();
  const record = { id, ...parsed.data, photoKey: null, createdAt: Date.now() };
  await db.transaction('rw', db.checkIns, db.photos, db.outbox, async () => {
    await db.checkIns.add(record);
    if (photoFile) await db.photos.put({ checkInId: id, blob: await compressPhoto(photoFile) });
    await queueCheckIn(record);
  });
  flushOutbox();
  return { ok: true, id };
}

/** Deletes a check-in (and its local photo). */
export async function removeCheckIn(id) {
  await db.transaction('rw', db.checkIns, db.photos, db.outbox, async () => {
    const existing = await db.checkIns.get(id);
    await db.checkIns.delete(id);
    await db.photos.delete(id);
    await queueDelete(id, existing?.photoKey ?? null);
  });
  flushOutbox();
}

/** Replaces local check-ins (used by backup import). Skips ids that already exist. */
export async function importCheckIns(items) {
  const existing = new Set((await db.checkIns.toArray()).map((c) => c.id));
  const fresh = items.filter((c) => !existing.has(c.id));
  for (const c of fresh) {
    const record = { ...c, photoKey: null, createdAt: Date.now() };
    await db.checkIns.add(record);
    await queueCheckIn(record);
  }
  flushOutbox();
  return fresh.length;
}
