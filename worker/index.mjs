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
//   RT_APP_ID            📻 Radio en vivo: «App ID» de tu aplicación Cloudflare Realtime SFU
//   RT_APP_TOKEN         📻 Radio en vivo: «App Token» (API token) de esa misma aplicación
// Variables opcionales (texto normal):
//   ALLOWED_ORIGINS      Otros dominios que pueden pedir llamadas (p. ej. tu web de Vercel), separados por comas
//   PUBLIC_ORIGIN        Dominio público desde donde Twilio descarga los audios (por defecto, este mismo)
//   MAX_CALL_SECONDS     Duración máxima de cada llamada (por defecto 180)
import * as phone from '../vendor/libphonenumber-max.js';
import { CALL_SEQUENCE } from '../call-sequence.mjs';
import { RadioFlujo as Flujo } from './flujo.mjs';

const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json;charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra }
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

/* ---------- 📻 Radio en vivo (Cloudflare Realtime SFU) ----------
   La consola del creador envía UNA señal de audio (su música + su voz) y Cloudflare la reparte a cada oyente.
   Nada se guarda: Realtime solo reenvía el audio en el momento.
   - POST /api/radio/publicar  {sdp, tracks:[{mid,name:'radio'|'video'}]} → el creador o un locutor (Supabase es_locutor()). Devuelve {sesion, sdp}.
   - POST /api/radio/escuchar  {sesion, video?} → cualquiera que esté en la página En vivo. Devuelve {sesion, sdp (oferta)}.
   - POST /api/radio/responder {sesion, sdp} → el oyente responde la oferta. */
const RT_BASE = 'https://rtc.live.cloudflare.com/v1/apps/';
const rtReady = env => !!(env.RT_APP_ID && env.RT_APP_TOKEN);
let sbCfg = null;
async function supabaseCfg(env, url) {
  if (sbCfg) return sbCfg;
  if (env.SUPABASE_URL && env.SUPABASE_ANON_KEY) return (sbCfg = { url: env.SUPABASE_URL.replace(/\/$/, ''), key: env.SUPABASE_ANON_KEY });
  const r = await env.ASSETS.fetch(new Request(url.origin + '/supabase-config.js'));
  const t = await r.text();
  // Solo el objeto real (el comentario de arriba también dice «url:» y «anonKey:»).
  const obj = (t.match(/ALDEA_SUPABASE\s*=\s*\{([\s\S]*?)\}/) || [])[1] || '';
  const u = (obj.match(/url:\s*['"](https:\/\/[^'"\s]+)['"]/) || [])[1], k = (obj.match(/anonKey:\s*['"]([^'"\s]{20,})['"]/) || [])[1];
  if (!u || !k) throw new Error('supabase');
  return (sbCfg = { url: u.replace(/\/$/, ''), key: k });
}
const bearer = request => ((request.headers.get('Authorization') || '').match(/^Bearer\s+(\S{20,4096})$/) || [])[1] || '';
async function sbUser(env, url, token) {
  if (!token) return null;
  const c = await supabaseCfg(env, url);
  const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.key, Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!r?.ok) return null;
  const u = await r.json().catch(() => null);
  return u?.id ? u : null;
}
async function sbIsAdmin(env, url, token) {
  const c = await supabaseCfg(env, url);
  const r = await fetch(c.url + '/rest/v1/rpc/es_admin', { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(8000) }).catch(() => null);
  return !!r?.ok && (await r.json().catch(() => false)) === true;
}
/* 🎙 Creador o locutor (Pase Mágico de regalo). Sin el SQL de locutores, solo el creador. */
async function sbIsLocutor(env, url, token) {
  const c = await supabaseCfg(env, url);
  const r = await fetch(c.url + '/rest/v1/rpc/es_locutor', { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (r?.ok) return (await r.json().catch(() => false)) === true;
  return sbIsAdmin(env, url, token);
}
async function rt(env, path, method = 'POST', body) {
  const r = await fetch(RT_BASE + encodeURIComponent(env.RT_APP_ID) + path, {
    method, headers: { Authorization: 'Bearer ' + env.RT_APP_TOKEN, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(15000)
  });
  const v = await r.json().catch(() => ({}));
  if (!r.ok || v.errorCode) { const e = new Error(v.errorDescription || 'realtime'); e.status = r.status; throw e; }
  return v;
}
async function readJson(request, max) {
  const t = await request.text();
  if (t.length > max) return null;
  try { return JSON.parse(t); } catch { return null; }
}
const SID = /^[A-Za-z0-9_-]{8,128}$/;
/* 🔒 Firma de cada oyente: solo quien abrió la conexión con /escuchar puede completarla con /responder
   (así nadie puede tocar la sesión del locutor, cuyo número es público). */
async function firmaOyente(env, sesion) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('oyente|' + (env.RT_APP_TOKEN || '')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(String(sesion)));
  return [...new Uint8Array(s)].slice(0, 24).map(b => b.toString(16).padStart(2, '0')).join('');
}
/* Sesión de la radio que está al aire ahora ('' si no hay). */
async function sesionAlAire(env, url) {
  const c = await supabaseCfg(env, url);
  const r = await fetch(c.url + '/rest/v1/transmision?id=eq.1&select=radio_sesion,radio_hasta', { headers: { apikey: c.key, Authorization: 'Bearer ' + c.key }, signal: AbortSignal.timeout(8000) });
  const row = r.ok ? (await r.json())[0] : null;
  return row?.radio_hasta && Date.parse(row.radio_hasta) > Date.now() ? String(row.radio_sesion || '') : '';
}
/* GET /api/radio/estado → ¿está la radio al aire? (lo usa CUBASTV Music, que no carga la base de datos de la aldea) */
async function radioEstado(env, url) {
  const c = await supabaseCfg(env, url);
  const r = await fetch(c.url + '/rest/v1/transmision?id=eq.1&select=radio_sesion,radio_titulo,radio_hasta', { headers: { apikey: c.key, Authorization: 'Bearer ' + c.key }, signal: AbortSignal.timeout(8000) }).catch(() => null);
  const row = r?.ok ? ((await r.json().catch(() => []))[0] || null) : null;
  const on = !!(row?.radio_sesion && row?.radio_hasta && Date.parse(row.radio_hasta) > Date.now());
  if (!on) return [{ on: false }, 200];
  let info = {}; try { info = JSON.parse(row.radio_titulo || '{}') || {}; } catch { info = { c: String(row.radio_titulo || '') }; }
  if (info.u === false) return [{ on: false }, 200];   // la consola transmite solo al en vivo
  return [{ on: true, f: +info.f || 0, sesion: row.radio_sesion, c: String(info.c || '').slice(0, 120), p: String(info.p || '').slice(0, 60), l: String(info.l || '').slice(0, 40), m: !!info.m, t: info.t !== false }, 200];
}
/* 📻 Transmisión continua para los oyentes (worker/flujo.mjs): /api/radio/subir (consola) y /api/radio/flujo (oyentes) */
export class RadioFlujo extends Flujo {
  constructor(state, env) {
    super(state, env, {
      esLocutor: async (e, url, token) => !!await sbUser(e, url, token) && await sbIsLocutor(e, url, token),
      sesionAlAire: (e, url) => sesionAlAire(e, url)
    });
  }
}
/* POST /api/radio/mensaje {nombre, texto, origen} → 💬 mensaje del público a la radio (web o CUBASTV Music).
   Filtra enlaces y groserías; los límites (30 s por persona, 40 por minuto, bloqueados) los aplica Supabase. */
const MALAS = ['mierda','puta','puto','pendejo','pendeja','cabron','cabrón','verga','huevon','huevón','cojud','imbecil','imbécil','idiota','estupid','estúpid','maric','perra','chucha','carajo','joder','coño','fuck','shit','bitch','sexo','porno','xxx'];
const limpio = t => String(t || '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
async function radioMensaje(request, env, url) {
  const body = await readJson(request, 4000);
  const nombre = limpio(body?.nombre).slice(0, 30), texto = limpio(body?.texto).slice(0, 150);
  if (!nombre || !texto) return [{ error: 'Escribe tu nombre y tu mensaje.' }, 400];
  const todo = (nombre + ' ' + texto).toLowerCase();
  if (/https?:|www\.|\.com\b|\.net\b|\.pe\b|@\w/.test(todo)) return [{ error: 'Por seguridad no se permiten enlaces ni correos en los mensajes.' }, 400];
  // Groserías al inicio de palabra: «computadora» o «disputa» sí pasan.
  if (MALAS.some(w => new RegExp('(^|[^a-záéíóúüñ])' + w).test(todo))) return [{ error: 'Tu mensaje tiene palabras que no se pueden enviar. Escríbelo de otra forma, por favor.' }, 400];
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const dig = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cubastv-radio|' + ip + '|' + (env.RT_APP_TOKEN || '')));
  const clave = [...new Uint8Array(dig)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
  const c = await supabaseCfg(env, url);
  const token = bearer(request);
  const auth = token && await sbUser(env, url, token) ? token : c.key;
  const r = await fetch(c.url + '/rest/v1/rpc/enviar_mensaje_radio', { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_nombre: nombre, p_texto: texto, p_origen: body?.origen === 'music' ? 'music' : 'web', p_clave: clave }), signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!r) return [{ error: 'No se pudo enviar. Inténtalo otra vez.' }, 502];
  if (!r.ok) return [{ error: r.status === 404 ? 'Los mensajes a la radio todavía no están activados.' : 'No se pudo enviar. Inténtalo otra vez.' }, r.status === 404 ? 503 : 502];
  const v = await r.json().catch(() => '');
  const M = { ok: [{ ok: true }, 200], off: [{ error: 'La radio no está al aire en este momento.' }, 409], espera: [{ error: 'Espera unos segundos antes de enviar otro mensaje.' }, 429],
    lleno: [{ error: 'Están llegando muchos mensajes. Inténtalo en un minuto.' }, 429], bloqueado: [{ error: 'No puedes enviar mensajes a esta radio.' }, 403], vacio: [{ error: 'Escribe tu nombre y tu mensaje.' }, 400] };
  return M[v] || [{ error: 'No se pudo enviar. Inténtalo otra vez.' }, 502];
}
export async function radioApi(request, env, url, path) {
  if (path === '/api/radio/mensaje' && request.method === 'POST') { try { return await radioMensaje(request, env, url); } catch { return [{ error: 'No se pudo enviar. Inténtalo otra vez.' }, 502]; } }
  if (path === '/api/radio/estado' && request.method === 'GET') { try { return await radioEstado(env, url); } catch { return [{ on: false }, 200]; } }
  if (request.method !== 'POST') return [{ error: 'Método no permitido.' }, 405];
  if (!rtReady(env)) return [{ error: 'La radio aún no está activada: falta crear la aplicación Cloudflare Realtime y guardar RT_APP_ID y RT_APP_TOKEN en el Worker.', reason: 'noKey' }, 503];
  const token = bearer(request);
  const body = await readJson(request, 40000);
  if (!body) return [{ error: 'Datos no válidos.' }, 400];
  try {
    if (path === '/api/radio/publicar') {
      // Escuchar no pide cuenta (a la página En vivo ya se entra con el correo); transmitir, el creador o un locutor (Pase Mágico de regalo).
      if (!await sbUser(env, url, token)) return [{ error: 'Tu sesión venció: entra otra vez con tu correo y vuelve a abrir la consola.', reason: 'login' }, 401];
      if (!await sbIsLocutor(env, url, token)) return [{ error: 'Solo el creador o un locutor con Pase Mágico puede transmitir la radio.' }, 403];
      const list = Array.isArray(body.tracks) ? body.tracks : [{ mid: body.mid, name: 'radio' }];
      if (typeof body.sdp !== 'string' || !body.sdp.startsWith('v=0') || !list.length || list.length > 2
        || list.some(x => !/^[\w-]{1,16}$/.test(String(x?.mid ?? '')) || !['radio', 'video'].includes(x?.name))) return [{ error: 'Datos no válidos.' }, 400];
      const s = await rt(env, '/sessions/new');
      const t = await rt(env, `/sessions/${s.sessionId}/tracks/new`, 'POST', {
        sessionDescription: { type: 'offer', sdp: body.sdp }, tracks: list.map(x => ({ location: 'local', mid: String(x.mid), trackName: x.name }))
      });
      if (t.tracks?.some(x => x.errorCode)) return [{ error: 'Cloudflare no aceptó la señal de la radio.' }, 502];
      return [{ sesion: s.sessionId, sdp: t.sessionDescription.sdp }, 200];
    }
    if (path === '/api/radio/escuchar') {
      if (!SID.test(String(body.sesion || ''))) return [{ error: 'Datos no válidos.' }, 400];
      // 🔒 Solo se puede escuchar la radio que está al aire ahora mismo.
      if (String(body.sesion) !== await sesionAlAire(env, url)) return [{ error: 'La radio no está al aire en este momento.', reason: 'off' }, 404];
      const s = await rt(env, '/sessions/new');
      const names = body.video === true ? ['radio', 'video'] : ['radio'];
      const t = await rt(env, `/sessions/${s.sessionId}/tracks/new`, 'POST', { tracks: names.map(n => ({ location: 'remote', sessionId: body.sesion, trackName: n })) });
      if (!t.sessionDescription || t.tracks?.some(x => x.errorCode)) return [{ error: 'La radio no está al aire en este momento.', reason: 'off' }, 404];
      return [{ sesion: s.sessionId, firma: await firmaOyente(env, s.sessionId), sdp: t.sessionDescription.sdp, tipo: t.sessionDescription.type }, 200];
    }
    if (path === '/api/radio/responder') {
      if (!SID.test(String(body.sesion || '')) || typeof body.sdp !== 'string' || !body.sdp.startsWith('v=0') || body.sdp.length > 20000) return [{ error: 'Datos no válidos.' }, 400];
      if (!await sameSecret(String(body.firma || ''), await firmaOyente(env, body.sesion))) return [{ error: 'Conexión no autorizada. Recarga la página.' }, 403];
      await rt(env, `/sessions/${body.sesion}/renegotiate`, 'PUT', { sessionDescription: { type: 'answer', sdp: body.sdp } });
      return [{ ok: true }, 200];
    }
  } catch (e) {
    return [{ error: e.status === 401 || e.status === 403 ? 'Cloudflare rechazó la clave de la radio: revisa RT_APP_ID y RT_APP_TOKEN.' : 'No se pudo conectar con la radio. Se reintentará.' }, 502];
  }
  return [{ error: 'Ruta no encontrada.' }, 404];
}

export async function handleApi(request, env, url) {
  const c = cors(request, env, url);
  if (!c.ok) return json({ error: 'Origen no autorizado.' }, 403);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: c.headers });
  const reply = (data, status) => json(data, status, c.headers);
  const path = url.pathname.replace(/\/+$/, '');

  if (path === '/api/yt-chat' && request.method === 'GET') { const [data, status] = await ytChat(env, url); return reply(data, status); }
  if ((path === '/api/radio/flujo' || path === '/api/radio/subir') && request.method === 'GET') {
    if (!env.RADIO_FLUJO) return reply({ error: 'La transmisión continua no está activada.' }, 503);
    return env.RADIO_FLUJO.get(env.RADIO_FLUJO.idFromName('radio')).fetch(request);
  }
  if (path.startsWith('/api/radio/')) { const [data, status] = await radioApi(request, env, url, path); return reply(data, status); }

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
