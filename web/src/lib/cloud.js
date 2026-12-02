/**
 * cloud.js - everything that reads from Supabase: row mappers, the pull/sync routine,
 * profile + community queries, and account deletion.
 * All functions are safe to call without Supabase configured (they do nothing).
 */
import { db } from './db';
import { supabase } from './supabase';
import { flushOutbox } from './sync';
import { deletePhoto, photosEnabled } from './photos';

// ---------- Row mappers: database snake_case -> app camelCase ----------
export const mapDestination = (r) => ({
  id: r.id,
  name: r.name,
  category: r.category,
  description: r.description,
  address: r.address,
  lat: r.lat,
  lng: r.lng,
  isFree: r.is_free,
  isIndoor: r.is_indoor,
  accessibility: r.accessibility_notes,
  hours: r.hours,
  imageKey: r.image_key,
  sourceName: r.source_name,
  sourceUrl: r.source_url,
});

export const mapChallenge = (r) => ({
  id: r.id,
  title: r.title,
  description: r.description,
  category: r.rule?.categories ?? [],
  target: r.rule?.target ?? 1,
  startsOn: r.starts_on,
  endsOn: r.ends_on,
});

export const mapEvent = (r) => ({
  id: r.id,
  destinationId: r.destination_id,
  title: r.title,
  description: r.description ?? '',
  date: r.starts_at.slice(0, 10),
});

export const mapCheckIn = (r) => ({
  id: r.id,
  destinationId: r.destination_id,
  visitDate: r.visit_date,
  rating: r.rating,
  notes: r.notes ?? '',
  photoKey: r.photo_key,
  createdAt: Date.parse(r.created_at),
});

export const mapProfile = (r) => ({ displayName: r.display_name, showOnLeaderboard: r.show_on_leaderboard, role: r.role });

const setMeta = (key, value) => db.meta.put({ key, value });

/** Keys in the meta table that belong to one user and must not leak to the next. */
const USER_META = ['joinedChallenges', 'rsvps', 'suggestions', 'reportPresets', 'profile'];

/** Wipes everything that belongs to the signed-in user from this device. */
export async function clearUserData() {
  await db.transaction('rw', db.checkIns, db.photos, db.outbox, db.meta, async () => {
    await db.checkIns.clear();
    await db.photos.clear();
    await db.outbox.clear();
    await db.meta.bulkDelete([...USER_META, 'owner']);
  });
}

// ---------- Pull ----------

/** Public content: destinations, challenges, events (works signed out too). */
async function pullPublic() {
  const [dest, ch, ev] = await Promise.all([
    supabase.from('destinations').select('*'),
    supabase.from('challenges').select('*'),
    supabase.from('events').select('*').order('starts_at'),
  ]);
  if (dest.data?.length) {
    const rows = dest.data.map(mapDestination);
    await db.transaction('rw', db.destinations, async () => {
      await db.destinations.clear();
      await db.destinations.bulkPut(rows);
    });
  }
  if (ch.data) await setMeta('cloudChallenges', ch.data.map(mapChallenge));
  if (ev.data) await setMeta('cloudEvents', ev.data.map(mapEvent));
}

/** The signed-in user's own data. Only replaces local data when nothing is waiting to upload. */
async function pullUser(user) {
  const owner = (await db.meta.get('owner'))?.value;
  if (owner && owner !== user.id) await clearUserData(); // a different person used this device
  await setMeta('owner', user.id);

  await flushOutbox(); // guest data made before signing in is uploaded here
  if ((await db.outbox.count()) > 0) return; // do not overwrite unsynced work

  const [ci, joins, rsvps, sug, presets, prof] = await Promise.all([
    supabase.from('check_ins').select('*'),
    supabase.from('challenge_joins').select('challenge_id'),
    supabase.from('event_rsvps').select('event_id'),
    supabase.from('suggestions').select('name,status').order('created_at'),
    supabase.from('saved_reports').select('id,name,config').order('created_at'),
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
  ]);

  if (ci.data) {
    await db.transaction('rw', db.checkIns, async () => {
      await db.checkIns.clear();
      await db.checkIns.bulkPut(ci.data.map(mapCheckIn));
    });
  }
  if (joins.data) await setMeta('joinedChallenges', joins.data.map((r) => r.challenge_id));
  if (rsvps.data) await setMeta('rsvps', rsvps.data.map((r) => r.event_id));
  if (sug.data) await setMeta('suggestions', sug.data);
  if (presets.data) await setMeta('reportPresets', presets.data.map((p) => ({ id: p.id, name: p.name, cfg: p.config })));
  if (prof.data) await setMeta('profile', mapProfile(prof.data));
}

let syncing = null;

/**
 * Full two-way sync: push the outbox, then pull fresh data. Safe to call often;
 * overlapping calls share one run. Never throws (offline errors are expected).
 */
export function syncNow() {
  if (!supabase || !navigator.onLine) return Promise.resolve();
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      await pullPublic();
      const { data } = await supabase.auth.getSession();
      if (data.session) await pullUser(data.session.user);
    } catch (err) {
      console.warn('Sync skipped:', err.message);
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => syncNow());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncNow();
  });
}

// ---------- Community + profile queries ----------

/** @returns {Promise<Array<{display_name:string,stamps:number}>|null>} null when unavailable */
export async function fetchLeaderboard() {
  if (!supabase || !navigator.onLine) return null;
  const { data, error } = await supabase.rpc('leaderboard');
  return error ? null : data;
}

/** @returns {Promise<Array<{destination_id:string,name:string,visits:number,avg_rating:number}>|null>} */
export async function fetchPopularPlaces(limit = 5) {
  if (!supabase || !navigator.onLine) return null;
  const { data, error } = await supabase.rpc('community_popular_places', { p_limit: limit });
  return error ? null : data;
}

/** Updates the display name / leaderboard opt-in. Returns an error message or null. */
export async function updateProfile(userId, changes) {
  const patch = {};
  if ('displayName' in changes) patch.display_name = changes.displayName;
  if ('showOnLeaderboard' in changes) patch.show_on_leaderboard = changes.showOnLeaderboard;
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', userId).select().single();
  if (error) return error.message;
  await setMeta('profile', mapProfile(data));
  return null;
}

/** Sends a password-reset email. Returns an error message or null. */
export async function sendPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/account' });
  return error?.message ?? null;
}

/**
 * Deletes the account: private photos (through the Worker), then the user row
 * (RPC delete_my_account cascades to every table), then local data.
 * Returns an error message or null.
 */
export async function deleteAccount() {
  try {
    if (photosEnabled) {
      const { data } = await supabase.from('check_ins').select('photo_key').not('photo_key', 'is', null);
      for (const row of data ?? []) await deletePhoto(row.photo_key).catch(() => {});
    }
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return error.message;
    await supabase.auth.signOut();
    await clearUserData();
    return null;
  } catch (err) {
    return err.message;
  }
}
