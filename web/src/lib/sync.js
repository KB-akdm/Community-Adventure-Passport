/**
 * sync.js - the outbox queue. Every change is written to IndexedDB first, then queued here
 * and pushed to Supabase when the device is online and signed in.
 * Every write is an upsert/delete keyed by a client UUID, so retrying can never create duplicates.
 */
import { db } from './db';
import { supabase } from './supabase';
import { uploadPhoto, deletePhoto, photosEnabled } from './photos';

/** Error codes that will never succeed on retry (constraint / validation failures). */
const PERMANENT = ['23505', '23514', '23503', '22P02', 'P0001', '42501'];

/** Adds a job to the outbox. @param {string} type @param {object} payload */
export async function enqueue(type, payload) {
  await db.outbox.add({ type, payload, createdAt: Date.now(), attempts: 0 });
}

export const queueCheckIn = (checkIn) => enqueue('checkIn', checkIn);
export const queueDelete = (id, photoKey = null) => enqueue('deleteCheckIn', { id, photoKey });

/** Runs one job against Supabase. Throws on failure. */
async function runJob(job) {
  const p = job.payload;
  switch (job.type) {
    case 'checkIn': {
      let photoKey = p.photoKey ?? null;
      const photo = await db.photos.get(p.id);
      if (photo && !photoKey && photosEnabled) {
        photoKey = await uploadPhoto(photo.blob);
        await db.checkIns.update(p.id, { photoKey });
      }
      const { error } = await supabase.from('check_ins').upsert({
        id: p.id,
        destination_id: p.destinationId,
        visit_date: p.visitDate,
        rating: p.rating,
        notes: p.notes || null,
        photo_key: photoKey,
      });
      if (error) throw error;
      break;
    }
    case 'deleteCheckIn': {
      if (p.photoKey && photosEnabled) await deletePhoto(p.photoKey).catch(() => {});
      const { error } = await supabase.from('check_ins').delete().eq('id', p.id);
      if (error) throw error;
      break;
    }
    case 'challengeJoin': {
      const q = supabase.from('challenge_joins');
      const { error } = p.join
        ? await q.upsert({ challenge_id: p.challengeId })
        : await q.delete().eq('challenge_id', p.challengeId);
      if (error) throw error;
      break;
    }
    case 'rsvp': {
      const q = supabase.from('event_rsvps');
      const { error } = p.going ? await q.upsert({ event_id: p.eventId }) : await q.delete().eq('event_id', p.eventId);
      if (error) throw error;
      break;
    }
    case 'suggestion': {
      const { error } = await supabase.from('suggestions').upsert({
        id: p.id,
        name: p.name,
        category: p.category,
        address: p.address,
        reason: p.reason,
      });
      if (error) throw error;
      break;
    }
    case 'preset': {
      const { error } = await supabase.from('saved_reports').upsert({ id: p.id, name: p.name, config: p.config });
      if (error) throw error;
      break;
    }
    case 'deletePreset': {
      const { error } = await supabase.from('saved_reports').delete().eq('id', p.id);
      if (error) throw error;
      break;
    }
    default:
      break; // unknown job types are dropped
  }
}

let flushing = false;

/** Sends queued changes oldest-first. Stops at the first temporary failure to keep order. */
export async function flushOutbox() {
  if (!supabase || !navigator.onLine || flushing) return;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  flushing = true;
  try {
    const jobs = await db.outbox.orderBy('createdAt').toArray();
    for (const job of jobs) {
      try {
        await runJob(job);
        await db.outbox.delete(job.id);
      } catch (err) {
        if (PERMANENT.includes(err.code)) {
          // The server rejected this change for good (for example a duplicate stamp). Roll back locally.
          if (job.type === 'checkIn') await db.checkIns.delete(job.payload.id);
          await db.outbox.delete(job.id);
          continue;
        }
        await db.outbox.update(job.id, { attempts: job.attempts + 1, lastError: err.message });
        break;
      }
    }
  } finally {
    flushing = false;
  }
}

if (typeof window !== 'undefined') window.addEventListener('online', flushOutbox);
