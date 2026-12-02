/**
 * useMeta - small key/value state stored in IndexedDB (the `meta` table).
 * Unlike localStorage it can be replaced by the cloud sync, and every component using
 * the same key updates live.
 */
import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';

const cache = new Map(); // last known values, so remounting a page never flashes the default

/** @template T @param {string} key @param {T} initial @returns {[T,(next:T|((prev:T)=>T))=>Promise<void>]} */
export function useMeta(key, initial) {
  const row = useLiveQuery(() => db.meta.get(key), [key]);
  if (row) cache.set(key, row.value);
  const value = cache.has(key) ? cache.get(key) : initial;

  const set = useCallback(
    async (next) => {
      const current = (await db.meta.get(key))?.value ?? initial;
      const v = typeof next === 'function' ? next(current) : next;
      cache.set(key, v);
      await db.meta.put({ key, value: v });
    },
    [key, initial],
  );
  return [value, set];
}
