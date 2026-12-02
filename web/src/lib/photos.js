/**
 * photos.js - compress photos, and talk to the Cloudflare Worker (upload / fetch / delete).
 * The Worker holds the R2 binding, so no storage keys ever reach the browser.
 */
import { PHOTO_API, supabase } from './supabase';

/** @param {File} file @returns {Promise<Blob>} compressed image */
export async function compressPhoto(file, maxEdge = 1600) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', 0.82));
    return blob || file;
  } catch {
    return file; // fall back to the original if the browser cannot decode it
  }
}

/** True when both Supabase (for the session) and the Worker URL are configured. */
export const photosEnabled = Boolean(supabase && PHOTO_API);

async function authHeader() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in to use photos');
  return { Authorization: `Bearer ${token}` };
}

/** Uploads a blob through the Worker. Returns the R2 key. */
export async function uploadPhoto(blob) {
  const res = await fetch(`${PHOTO_API}/api/photos`, {
    method: 'POST',
    headers: { ...(await authHeader()), 'Content-Type': blob.type },
    body: blob,
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || 'Upload failed');
  return body.key;
}

/** Downloads one of the user's private photos as a Blob. */
export async function fetchPhoto(key) {
  const res = await fetch(`${PHOTO_API}/api/photos/${key}`, { headers: await authHeader() });
  if (!res.ok) throw new Error('Photo not available');
  return res.blob();
}

/** Deletes a private photo. A missing photo (404) counts as success. */
export async function deletePhoto(key) {
  const res = await fetch(`${PHOTO_API}/api/photos/${key}`, { method: 'DELETE', headers: await authHeader() });
  if (!res.ok && res.status !== 404) throw new Error('Could not delete photo');
}

/** Public URL for a destination image stored under public/ in R2 (no login needed). */
export function publicImageUrl(imageKey) {
  return PHOTO_API && imageKey ? `${PHOTO_API}/api/photos/${imageKey}` : null;
}
