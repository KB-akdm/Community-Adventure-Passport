/**
 * db.js - Dexie (IndexedDB) schema: offline cache, outbox queue and photo blobs.
 */
import Dexie from 'dexie';

export const db = new Dexie('adventure-passport');

db.version(1).stores({
  destinations: 'id, category',
  checkIns: 'id, destinationId, visitDate',
  outbox: '++id, createdAt',
  photos: 'checkInId',
  meta: 'key',
});
