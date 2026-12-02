/**
 * Photo API for Community Adventure Passport.
 * Sits between the app and a PRIVATE R2 bucket so storage keys never reach the browser.
 */

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB, matches client-side validation

/** File "magic numbers": we trust the bytes, not the file name. */
export const IMAGE_SIGNATURES = {
  'image/jpeg': { ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/png': { ext: 'png', test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  'image/webp': { ext: 'webp', test: (b) => String.fromCharCode(...b.slice(8, 12)) === 'WEBP' },
};

export default {
  /** Cron trigger: one tiny read keeps the free Supabase project from pausing. */
  async scheduled(_event, env) {
    if (!isConfigured(env)) return;
    await fetch(`${env.SUPABASE_URL}/rest/v1/faq?select=id&limit=1`, {
      headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` },
    });
  },

  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    try {
      const url = new URL(request.url);
      if (url.pathname === '/api/health') return json({ ok: true, configured: isConfigured(env) }, cors);
      if (!isConfigured(env)) throw httpError(503, 'Photo service is not configured yet');
      const key = decodeURIComponent(url.pathname.replace(/^\/api\/photos\/?/, ''));

      // Public destination images need no login
      if (request.method === 'GET' && key.startsWith('public/') && !key.includes('..')) {
        return await streamObject(env, key, cors, 'public, max-age=86400');
      }

      const userId = await getUserId(request, env);

      if (request.method === 'POST' && key === '') return await uploadPhoto(request, env, userId, cors);

      assertOwner(key, userId);
      if (request.method === 'GET') return await streamObject(env, key, cors, 'private, max-age=3600');
      if (request.method === 'DELETE') {
        await env.PHOTOS.delete(key);
        return json({ ok: true }, cors);
      }

      return json({ error: 'Not found' }, cors, 404);
    } catch (err) {
      return json({ error: err.message }, cors, err.status ?? 500);
    }
  },
};

/** True once the Supabase URL and anon key have been filled in wrangler.toml. */
function isConfigured(env) {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY);
}

/** Asks Supabase who owns this access token. Throws 401 if the session is invalid. */
async function getUserId(request, env) {
  const auth = request.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) throw httpError(401, 'Please sign in first');

  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: env.SUPABASE_ANON_KEY },
  });
  if (!res.ok) throw httpError(401, 'Your session has expired. Please sign in again');
  const user = await res.json();
  return user.id;
}

/** Validates size + real file type, then stores under users/<id>/. */
async function uploadPhoto(request, env, userId, cors) {
  const declared = Number(request.headers.get('Content-Length') ?? 0);
  if (declared > MAX_BYTES) throw httpError(413, 'Photo must be 2 MB or smaller');

  const type = request.headers.get('Content-Type');
  const rule = IMAGE_SIGNATURES[type];
  if (!rule) throw httpError(415, 'Only JPEG, PNG or WebP images are allowed');

  const body = new Uint8Array(await request.arrayBuffer());
  if (body.byteLength === 0) throw httpError(400, 'The photo is empty');
  if (body.byteLength > MAX_BYTES) throw httpError(413, 'Photo must be 2 MB or smaller');
  if (!rule.test(body)) throw httpError(415, 'File contents do not match an image type');

  const key = `users/${userId}/${crypto.randomUUID()}.${rule.ext}`;
  await env.PHOTOS.put(key, body, { httpMetadata: { contentType: type } });
  return json({ key }, cors, 201);
}

async function streamObject(env, key, cors, cacheControl) {
  const obj = await env.PHOTOS.get(key);
  if (!obj) throw httpError(404, 'Photo not found');
  return new Response(obj.body, {
    headers: {
      ...cors,
      'Content-Type': obj.httpMetadata?.contentType ?? 'application/octet-stream',
      'Cache-Control': cacheControl,
      ETag: obj.httpEtag,
    },
  });
}

/** Users may only touch keys under their own folder. */
function assertOwner(key, userId) {
  if (!key.startsWith(`users/${userId}/`) || key.includes('..')) {
    throw httpError(403, 'You can only access your own photos');
  }
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') ?? '';
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim()).includes(origin) ? origin : '';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    Vary: 'Origin',
  };
}

function json(data, cors, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}
