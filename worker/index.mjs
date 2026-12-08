// La aldea mágica · Cloudflare Worker
// - Sirve la web (archivos estáticos de la raíz, binding ASSETS).
// - /api/llamadas/*: llamadas reales a celulares con Twilio.
//   La llamada reproduce siempre: duende → Santa 1 → Santa 2 (call-sequence.mjs).
//
// Variables secretas (Cloudflare → tu Worker → Settings → Variables and Secrets → tipo "Secret"):
//   TWILIO_ACCOUNT_SID   Account SID de Twilio (empieza con AC…)
//   TWILIO_AUTH_TOKEN    Auth Token de Twilio
//   TWILIO_PHONE_NUMBER  Tu número de Twilio en formato E.164, por ejemplo +15551234567
//   CALL_ACCESS_CODE     Código de 16+ caracteres que se pide en la web antes de llamar
//   YT_API_KEY           Clave de la «YouTube Data API v3» (Google Cloud) para leer el chat de los quizzes en vivo
// Variables opcionales (texto normal):
//   ALLOWED_ORIGINS      Otros dominios que pueden pedir llamadas (p. ej. tu web de Vercel), separados por comas
//   PUBLIC_ORIGIN        Dominio público desde donde Twilio descarga los audios (por defecto, este mismo)
//   MAX_CALL_SECONDS     Duración máxima de cada llamada (por defecto 180)
import * as phone from '../vendor/libphonenumber-max.js';
import { CALL_SEQUENCE } from '../call-sequence.mjs';

const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json;charset=utf-8', 'Cache-Control': 'no-store', ...extra }
});
const xmlEscape = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
const fromNumber = env => env.TWILIO_PHONE_NUMBER || env.TWILIO_FROM_NUMBER || '';
const enabled = env => !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && /^\+\d{8,15}$/.test(fromNumber(env)) && (env.CALL_ACCESS_CODE || '').length >= 16);

async function sameSecret(a, b) {
  const digest = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  let n = 0; for (let i = 0; i < x.length; i++) n |= x[i] ^ y[i];
  return n === 0;
}
const authorized = (request, env) => sameSecret(request.headers.get('Authorization') || '', 'Bearer ' + (env.CALL_ACCESS_CODE || ''));

function cors(request, env, url) {
  const origin = request.headers.get('Origin');
  if (!origin || origin === url.origin) return { ok: true, headers: {} };
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
  if (!allowed.includes(origin)) return { ok: false, headers: {} };
  return { ok: true, headers: { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization,Content-Type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', Vary: 'Origin' } };
}

/* TwiML: el duende y los dos audios de Santa, en orden, y luego cuelga. */
export function callTwiml(base) {
  const plays = CALL_SEQUENCE.map(step => `<Play>${xmlEscape(new URL(step.src, base + '/').href)}</Play><Pause length="1"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${plays}<Hangup/></Response>`;
}

async function twilio(env, path, init = {}) {
  return fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.TWILIO_ACCOUNT_SID)}${path}`, {
    ...init,
    headers: { Authorization: 'Basic ' + btoa(env.TWILIO_ACCOUNT_SID + ':' + env.TWILIO_AUTH_TOKEN), 'Content-Type': 'application/x-www-form-urlencoded', ...(init.headers || {}) },
    signal: AbortSignal.timeout(15000)
  });
}

/* Chat de YouTube para los quizzes en vivo (yt-chat.js). Usa la API oficial de YouTube con la clave YT_API_KEY
   (Secret en Cloudflare). GET /api/yt-chat?video=<ID de 11 letras>[&chat=<liveChatId>][&page=<pageToken>] */
export async function ytChat(env, url) {
  const key = env.YT_API_KEY;
  if (!key) return [{ error: 'Falta la clave YT_API_KEY en Cloudflare (Settings → Variables and Secrets).', reason: 'noKey' }, 503];
  const video = url.searchParams.get('video') || '', page = url.searchParams.get('page') || '';
  let chat = url.searchParams.get('chat') || '';
  if (!/^[\w-]{11}$/.test(video)) return [{ error: 'El enlace o ID del video de YouTube no es válido.', reason: 'badVideo' }, 400];
  if (chat && !/^[\w-]{10,200}$/.test(chat)) chat = '';
  if (page && !/^[\w-]{1,300}$/.test(page)) return [{ error: 'Página no válida.' }, 400];
  const get = async u => {
    const r = await fetch(u, { signal: AbortSignal.timeout(10000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error('YouTube ' + r.status), { status: r.status, reason: j?.error?.errors?.[0]?.reason || '' });
    return j;
  };
  try {
    if (!chat) {
      const v = await get(`https://www.googleapis.com/youtube/v3/videos?part=liveStreamingDetails&id=${video}&key=${encodeURIComponent(key)}`);
      if (!v.items?.length) return [{ error: 'No encuentro ese video en YouTube (¿es público o no listado?).', reason: 'noVideo' }, 404];
      chat = v.items[0].liveStreamingDetails?.activeLiveChatId || '';
      if (!chat) return [{ error: 'Ese video no tiene un chat en vivo activo. Empieza la transmisión y vuelve a probar.', reason: 'noChat' }, 404];
    }
    const q = new URLSearchParams({ liveChatId: chat, part: 'snippet,authorDetails', maxResults: '200', key });
    if (page) q.set('pageToken', page);
    const m = await get('https://www.googleapis.com/youtube/v3/liveChat/messages?' + q);
    const msgs = (m.items || []).filter(i => i.snippet?.type === 'textMessageEvent').map(i => ({
      a: i.authorDetails?.channelId || '', n: String(i.authorDetails?.displayName || '').slice(0, 40),
      x: String(i.snippet.displayMessage || '').slice(0, 120), t: Date.parse(i.snippet.publishedAt) || Date.now()
    }));
    return [{ chat, next: m.nextPageToken || '', wait: m.pollingIntervalMillis || 5000, msgs }, 200];
  } catch (e) {
    const r = e.reason || '';
    const error = r === 'quotaExceeded' ? 'Se acabó la cuota diaria de la API de YouTube (se renueva a medianoche, hora del Pacífico).'
      : r === 'liveChatEnded' ? 'El chat de ese en vivo ya terminó.'
      : r === 'liveChatDisabled' ? 'Ese en vivo tiene el chat desactivado.'
      : /keyInvalid|badRequest/.test(r) || e.status === 400 ? 'La clave YT_API_KEY no es válida o no tiene activada la «YouTube Data API v3».'
      : r === 'forbidden' || e.status === 403 ? 'YouTube no permitió leer ese chat (revisa la clave y que el en vivo sea público).'
      : 'No se pudo leer el chat de YouTube. Se reintentará.';
    return [{ error, reason: r }, r === 'quotaExceeded' ? 429 : e.status === 404 ? 404 : 502];
  }
}

export async function handleApi(request, env, url) {
  const c = cors(request, env, url);
  if (!c.ok) return json({ error: 'Origen no autorizado.' }, 403);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: c.headers });
  const reply = (data, status) => json(data, status, c.headers);
  const path = url.pathname.replace(/\/+$/, '');

  if (path === '/api/yt-chat' && request.method === 'GET') { const [data, status] = await ytChat(env, url); return reply(data, status); }

  if (path === '/api/llamadas/ready' && request.method === 'GET')
    return reply({ enabled: enabled(env), requiresAccessCode: true, sequence: CALL_SEQUENCE.map(s => s.label) });
  if (!enabled(env)) return reply({ error: 'El servicio telefónico está pendiente de activación.' }, 503);

  if (path === '/api/llamadas' && request.method === 'POST') {
    if (!await authorized(request, env)) return reply({ error: 'Código de llamada no válido.' }, 401);
    const body = await request.text();
    if (body.length > 2048) return reply({ error: 'Solicitud demasiado grande.' }, 413);
    let data; try { data = JSON.parse(body); } catch { return reply({ error: 'Datos no válidos.' }, 400); }
    const parsed = phone.parsePhoneNumberFromString(String(data.to || ''));
    if (!parsed?.isValid() || parsed.number !== data.to || data.consent !== true) return reply({ error: 'Número o autorización no válidos.' }, 400);
    const base = (env.PUBLIC_ORIGIN || url.origin).replace(/\/$/, '');
    const params = new URLSearchParams({
      To: parsed.number, From: fromNumber(env), Twiml: callTwiml(base),
      Timeout: '25', TimeLimit: String(Math.min(600, Number(env.MAX_CALL_SECONDS) || 180))
    });
    let result;
    try { result = await twilio(env, '/Calls.json', { method: 'POST', body: params.toString() }); }
    catch { return reply({ error: 'No se pudo contactar al operador. No vuelvas a marcar hasta revisar el estado.' }, 502); }
    if (!result.ok) return reply({ error: 'El operador rechazó la llamada. Revisa el número emisor, el saldo y los países habilitados en Twilio.' }, 502);
    const value = await result.json();
    return reply({ id: value.sid, status: value.status || 'queued' }, 202);
  }

  const m = path.match(/^\/api\/llamadas\/(CA[a-f0-9]{32})$/);
  if (m && request.method === 'GET') {
    if (!await authorized(request, env)) return reply({ error: 'No autorizado.' }, 401);
    const r = await twilio(env, `/Calls/${m[1]}.json`).catch(() => null);
    if (!r?.ok) return reply({ error: 'Llamada no encontrada.' }, 404);
    const v = await r.json();
    return reply({ status: v.status === 'in-progress' ? 'answered' : v.status });
  }
  return reply({ error: 'Ruta no encontrada.' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await handleApi(request, env, url); }
      catch { return json({ error: 'El servicio no pudo completar esta solicitud.' }, 500); }
    }
    return env.ASSETS.fetch(request);
  }
};
