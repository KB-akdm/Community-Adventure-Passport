/** Worker tests using node:test with a fake R2 bucket and a stubbed Supabase auth call. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const store = new Map();
const env = {
  SUPABASE_URL: 'https://x.supabase.co',
  SUPABASE_ANON_KEY: 'k',
  ALLOWED_ORIGINS: 'http://localhost:5173',
  PHOTOS: {
    put: async (k, v) => store.set(k, v),
    get: async (k) => (store.has(k) ? { body: store.get(k), httpMetadata: { contentType: 'image/png' }, httpEtag: 'e' } : null),
    delete: async (k) => store.delete(k),
  },
};
globalThis.fetch = async (url, init) =>
  init.headers.Authorization === 'Bearer good' ? Response.json({ id: 'user-1' }) : new Response('no', { status: 401 });

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5, 6, 7, 8]);
const req = (method, path, opts = {}) =>
  worker.fetch(new Request(`https://w.test${path}`, { method, ...opts }), env);
const auth = { Authorization: 'Bearer good' };

test('rejects upload without a session', async () => {
  assert.equal((await req('POST', '/api/photos', { body: png, headers: { 'Content-Type': 'image/png' } })).status, 401);
});

test('accepts a real PNG and stores under the user folder', async () => {
  const res = await req('POST', '/api/photos', { body: png, headers: { ...auth, 'Content-Type': 'image/png' } });
  assert.equal(res.status, 201);
  assert.match((await res.json()).key, /^users\/user-1\/.+\.png$/);
});

test('rejects a file whose bytes are not an image', async () => {
  const res = await req('POST', '/api/photos', { body: new Uint8Array(20), headers: { ...auth, 'Content-Type': 'image/png' } });
  assert.equal(res.status, 415);
});

test('rejects wrong content type and oversize files', async () => {
  assert.equal((await req('POST', '/api/photos', { body: png, headers: { ...auth, 'Content-Type': 'text/html' } })).status, 415);
  const big = new Uint8Array(2 * 1024 * 1024 + 1);
  big.set(png);
  assert.equal((await req('POST', '/api/photos', { body: big, headers: { ...auth, 'Content-Type': 'image/png' } })).status, 413);
});

test("blocks reading another user's photo", async () => {
  assert.equal((await req('GET', '/api/photos/users/user-2/a.png', { headers: auth })).status, 403);
});

test('health endpoint reports configuration', async () => {
  const res = await req('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, configured: true });
});

test('returns 503 when Supabase values are not filled in', async () => {
  const bare = { ...env, SUPABASE_URL: '', SUPABASE_ANON_KEY: '' };
  const res = await worker.fetch(new Request('https://w.test/api/photos', { method: 'POST' }), bare);
  assert.equal(res.status, 503);
});

test('cron keep-alive pings Supabase', async () => {
  let pinged = '';
  const old = globalThis.fetch;
  globalThis.fetch = async (url) => ((pinged = String(url)), new Response('[]'));
  await worker.scheduled({}, env);
  globalThis.fetch = old;
  assert.match(pinged, /rest\/v1\/faq/);
});

test('deletes own photo', async () => {
  store.set('users/user-1/x.png', png);
  assert.equal((await req('DELETE', '/api/photos/users/user-1/x.png', { headers: auth })).status, 200);
  assert.equal(store.has('users/user-1/x.png'), false);
});
