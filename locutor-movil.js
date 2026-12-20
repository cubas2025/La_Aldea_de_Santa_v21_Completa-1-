/* 📻 CUBAS TV · Radio desde el celular (locutor.html)
   Para el creador o un locutor (Pase Mágico de regalo). Mezcla en el celular las canciones que el locutor elige
   (se quedan en el celular) con el micrófono del celular, y envía ese sonido en vivo a Cloudflare Realtime por
   /api/radio/publicar, igual que la consola de la laptop. Usa el mismo mando (radio_tomar / radio_estado):
   si otro locutor está al aire, avisa y no lo pisa. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem('cubastv-loc-' + k); localStorage.setItem('cubastv-loc-' + k, v); } catch {} };
const st = (t, bad) => { const e = $('#st'); e.textContent = t; e.classList.toggle('bad', !!bad); };
const R = { on: false, pc: null, ac: null, mic: null, micG: null, musG: null, monG: null, dest: null, an: null, sesion: '', hb: 0, raf: 0, t0: 0, wl: null };
const Q = []; let cur = -1, talking = false;
const audio = new Audio(); audio.preload = 'auto'; audio.crossOrigin = 'anonymous';
let srcNode = null;

/* ---------- Cuenta ---------- */
let client = null;
async function cuenta() {
  const db = window.ALDEA_DB;
  if (!db?.configured) { $('#accSt').textContent = '⚠️ Supabase no está conectado.'; return; }
  try {
    client = await db.locutorClient();
    const who = await db.locutorName();
    $('#accSt').innerHTML = `✅ Entraste como <b>${String(who).replace(/[<>&]/g, '')}</b>. Ya puedes transmitir.`;
    $('#accLogin').hidden = true;
  } catch (e) { client = null; $('#accSt').textContent = '🔒 ' + (e.message || 'Necesitas entrar con tu correo de locutor.'); $('#accLogin').hidden = false; }
}

/* ---------- Música ---------- */
const name = f => f.name.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_]+/g, ' ').trim();
function paintQ() {
  $('#q').innerHTML = Q.map((x, i) => `<li class="${i === cur ? 'now' : ''}" data-i="${i}"><b>${i === cur ? '▶' : i + 1}</b><span>${x.n.replace(/[<>&]/g, '')}</span><button type="button" data-a="play" aria-label="Poner ahora">▶</button><button type="button" data-a="del" aria-label="Quitar">×</button></li>`).join('');
  $('#song').textContent = cur >= 0 && Q[cur] ? Q[cur].n : '—';
  $('#play').textContent = audio.paused ? '▶' : '⏸';
}
$('#files').addEventListener('change', e => {
  for (const f of e.target.files) if (/^audio\//.test(f.type) || /\.(mp3|m4a|aac|wav|ogg|opus|flac)$/i.test(f.name)) Q.push({ n: name(f), u: URL.createObjectURL(f) });
  e.target.value = ''; if (cur < 0 && Q.length) load(0, false); paintQ();
});
function load(i, playNow = true) {
  if (!Q.length) { cur = -1; audio.removeAttribute('src'); paintQ(); return; }
  cur = (i + Q.length) % Q.length; audio.src = Q[cur].u;
  if (playNow) audio.play().catch(() => {});
  paintQ(); upNow();
}
audio.addEventListener('ended', () => { if (cur < Q.length - 1 || Q.length > 1) load(cur + 1); else paintQ(); });
audio.addEventListener('play', paintQ); audio.addEventListener('pause', paintQ);
$('#play').addEventListener('click', () => { if (cur < 0) { if (Q.length) load(0); return; } audio.paused ? audio.play().catch(() => {}) : audio.pause(); });
$('#next').addEventListener('click', () => Q.length && load(cur + 1));
$('#prev').addEventListener('click', () => Q.length && (audio.currentTime > 4 ? (audio.currentTime = 0) : load(cur - 1)));
$('#q').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const i = +b.closest('li').dataset.i;
  if (b.dataset.a === 'play') load(i);
  else { URL.revokeObjectURL(Q[i].u); Q.splice(i, 1); if (i === cur) { audio.pause(); cur = -1; if (Q.length) load(Math.min(i, Q.length - 1), false); } else if (i < cur) cur--; paintQ(); }
});
$('#vol').value = LS('vol') || '85';
const musLevel = () => (+$('#vol').value / 100) * (talking && $('#duck').checked ? 0.25 : 1);
const applyGains = () => {
  if (!R.ac) { audio.volume = +$('#vol').value / 100; return; }
  const t = R.ac.currentTime;
  R.musG?.gain.setTargetAtTime(musLevel(), t, 0.15);
  R.monG?.gain.setTargetAtTime($('#mon').checked ? 1 : 0, t, 0.05);
  R.micG?.gain.setTargetAtTime(talking && R.mic ? 1 : 0, t, 0.03);
};
$('#vol').addEventListener('input', e => { LS('vol', e.target.value); applyGains(); });
$('#mon').checked = LS('mon') !== '0'; $('#mon').addEventListener('change', e => { LS('mon', e.target.checked ? '1' : '0'); applyGains(); });
$('#duck').checked = LS('duck') !== '0'; $('#duck').addEventListener('change', e => { LS('duck', e.target.checked ? '1' : '0'); applyGains(); });
$('#micOn').checked = LS('mic') !== '0'; $('#micOn').addEventListener('change', e => { LS('mic', e.target.checked ? '1' : '0'); });

/* ---------- Hablar ---------- */
function setTalk(v) {
  talking = !!v && !!R.mic; const b = $('#talk');
  b.setAttribute('aria-pressed', String(talking)); b.textContent = talking ? '🔴 Hablando… toca para cerrar' : '🎙 Tocar para hablar';
  $('#micSt').textContent = !R.mic ? (R.on ? 'Sin micrófono: sale solo la música.' : 'Micrófono cerrado: solo sale la música.') : talking ? '🔴 Micrófono ABIERTO: te escuchan.' : '🔇 Micrófono cerrado: solo sale la música.';
  applyGains(); upNow();
}
$('#talk').addEventListener('click', () => setTalk(!talking));

/* ---------- Al aire ---------- */
const prog = () => $('#prog').value.trim().slice(0, 60), host = () => $('#host').value.trim().slice(0, 40);
const toTv = () => $('#toTv').checked, toMusic = () => $('#toMusic').checked;
$('#toTv').checked = LS('toTv') !== '0'; $('#toMusic').checked = LS('toMusic') !== '0';
['toTv', 'toMusic'].forEach(k => $('#' + k).addEventListener('change', e => {
  if (R.on && !toTv() && !toMusic()) { e.target.checked = true; st('Al aire tiene que quedar al menos un destino.', true); return; }
  LS(k, e.target.checked ? '1' : '0'); upNow();
}));
const info = () => JSON.stringify({ c: (cur >= 0 && Q[cur] ? Q[cur].n : 'CUBAS TV Radio').slice(0, 140), p: prog() || 'Radio CUBAS TV', l: host() || 'cubas.ia', m: talking, t: toTv(), u: toMusic(), f: 0 });
const stereo = sdp => sdp.replace(/a=fmtp:(\d+) (.*)\r\n/g, (m, pt, p) => /opus/i.test((sdp.match(new RegExp('a=rtpmap:' + pt + ' ([^/]+)')) || [])[1] || '') ? `a=fmtp:${pt} ${p.replace(/;?(stereo|sprop-stereo|maxaveragebitrate)=[^;]*/g, '')};stereo=1;sprop-stereo=1;maxaveragebitrate=128000\r\n` : m);
async function setRow(on) {
  const r = await client.rpc('radio_estado', { p_sesion: R.sesion, p_titulo: on ? info() : '', p_hasta: on ? new Date(Date.now() + 60000).toISOString() : null, p_video: false });
  if (r.error) throw r.error;
}
async function tomar() {
  const r = await client.rpc('radio_tomar', { p_sesion: R.sesion, p_titulo: info(), p_video: false, p_forzar: false });
  if (r.error) { if (r.error.code === 'PGRST202') return null; throw r.error; } return r.data;
}
let upT = 0;
function upNow() { if (upT || !R.on) return; upT = setTimeout(() => { upT = 0; if (R.on) setRow(true).catch(latido); }, 700); }
const latido = e => { if (/OCUPADO/.test(e?.message || '')) { stop(true); st('🤝 Otro locutor tomó el mando: saliste del aire.', true); } };
const paint = () => {
  document.body.classList.toggle('live', R.on); $('#go').hidden = R.on; $('#stop').hidden = !R.on;
  $('#talk').disabled = !R.on || !R.mic; ['#prog', '#host'].forEach(q => $(q).disabled = false);
};

async function start() {
  if (R.on) return;
  const miss = ['#prog', '#host'].filter(q => !$(q).value.trim());
  document.querySelectorAll('#prog,#host').forEach(x => x.classList.toggle('need', miss.includes('#' + x.id)));
  if (miss.length) { st('✍️ Escribe el nombre del programa y tu nombre antes de salir al aire.', true); $(miss[0]).focus(); return; }
  if (!toTv() && !toMusic()) { st('📡 Marca a dónde transmitir: En vivo, App Music o los dos.', true); return; }
  if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) { st('Este navegador no puede transmitir. Abre esta página en Chrome (Android) o Safari (iPhone).', true); return; }
  $('#go').disabled = true;
  // El mezclador se crea con el toque: si no, el celular lo deja en pausa y saldría silencio.
  if (!R.ac) { try { R.ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); } catch { R.ac = null; } }
  R.ac?.resume().catch(() => {});
  try {
    if (!client) await cuenta();
    if (!client) throw new Error('Primero entra con tu correo de locutor (botón de arriba).');
    const tok = (await client.auth.getSession()).data.session?.access_token;
    if (!tok) throw new Error('Tu sesión venció: entra otra vez con tu correo.');
    if (!R.ac) throw new Error('Este navegador no puede mezclar el sonido. Usa Chrome o Safari.');
    const ac = R.ac;
    if ($('#micOn').checked) {
      st('1/2 · Permite el micrófono para hablar al aire.');
      try { R.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
      catch { R.mic = null; st('⚠️ Sin micrófono: la radio sale solo con la música. Revisa el permiso del micrófono.', true); }
    }
    try { await ac.resume(); } catch {}
    const dest = ac.createMediaStreamDestination(); dest.channelCount = 2;
    R.an = ac.createAnalyser(); R.an.fftSize = 512;
    // El reproductor se une al mezclador una sola vez (y queda unido): la lista sigue sonando al terminar la radio.
    if (!srcNode) { srcNode = ac.createMediaElementSource(audio); R.musG = ac.createGain(); R.monG = ac.createGain(); srcNode.connect(R.musG); R.musG.connect(R.monG); R.monG.connect(ac.destination); }
    R.dest = dest; R.musG.connect(dest); R.musG.connect(R.an);
    R.micG = ac.createGain(); R.micG.gain.value = 0;
    if (R.mic) { const ms = ac.createMediaStreamSource(R.mic); ms.connect(R.micG); R.micG.connect(dest); R.micG.connect(R.an); }
    audio.volume = 1; applyGains();
    st('2/2 · Conectando con Cloudflare…');
    const pc = R.pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }], bundlePolicy: 'max-bundle' });
    const tr = pc.addTransceiver(dest.stream.getAudioTracks()[0], { direction: 'sendonly' });
    await pc.setLocalDescription(await pc.createOffer());
    const r = await fetch('/api/radio/publicar', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ sdp: pc.localDescription.sdp, tracks: [{ mid: tr.mid, name: 'radio' }] }) });
    const v = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(v.reason === 'noKey' ? '📻 La radio todavía no está activada en Cloudflare.' : v.error || 'No se pudo salir al aire.');
    await pc.setRemoteDescription({ type: 'answer', sdp: stereo(v.sdp) });
    R.sesion = v.sesion;
    await new Promise((ok, ko) => {
      const t = setTimeout(() => ko(new Error('Cloudflare no respondió. Revisa tu internet y vuelve a intentar.')), 15000);
      const chk = () => { if (pc.connectionState === 'connected') { clearTimeout(t); ok(); } else if (pc.connectionState === 'failed') { clearTimeout(t); ko(new Error('No se pudo conectar el audio.')); } };
      pc.addEventListener('connectionstatechange', chk); chk();
    });
    pc.addEventListener('connectionstatechange', () => { if (R.on && pc.connectionState === 'failed') { stop(true); st('⚠️ Se cortó la conexión: la radio salió del aire. Toca «Salir al aire» para volver.', true); } });
    const tm = await tomar();
    if (tm && !tm.ok) throw new Error(`🟡 ${tm.nombre || 'Otro locutor'} está al aire ahora. Espera a que termine o pídele que te pase el mando desde su consola.`);
    if (!tm) await setRow(true);
    R.on = true; R.t0 = Date.now();
    R.hb = setInterval(() => { if (R.on) setRow(true).catch(latido); }, 20000);
    try { R.wl = await navigator.wakeLock?.request('screen'); } catch {}
    st('🔴 AL AIRE · te escuchan en «📻 Radio en vivo». Toca «Tocar para hablar» cuando quieras hablar.');
    if (cur < 0 && Q.length) load(0); else if (cur >= 0 && audio.paused) audio.play().catch(() => {});
    meter(); setTalk(false);
  } catch (e) { cleanup(); st(e.name === 'NotAllowedError' ? 'No diste permiso al micrófono. Toca «Salir al aire» para intentarlo otra vez.' : (e.message || String(e)), true); }
  finally { $('#go').disabled = false; paint(); }
}
function cleanup() {
  clearInterval(R.hb); cancelAnimationFrame(R.raf); try { R.pc?.close(); } catch {}
  R.mic?.getTracks().forEach(t => t.stop()); try { R.wl?.release(); } catch {}
  try { if (R.dest) R.musG?.disconnect(R.dest); } catch {} try { if (R.an) R.musG?.disconnect(R.an); } catch {} try { R.micG?.disconnect(); } catch {}
  talking = false;
  Object.assign(R, { on: false, pc: null, mic: null, micG: null, dest: null, an: null, wl: null });
  if (R.monG && R.ac) R.monG.gain.setTargetAtTime(1, R.ac.currentTime, 0.05);   // fuera del aire la música se sigue oyendo aquí
  $('#lvl').style.width = '0%'; $('#time').textContent = '';
}
async function stop(ya = false) {
  const was = R.on; cleanup(); paint(); setTalk(false);
  if (!was) return;
  if (!ya) st('⏹ Saliste del aire. La web vuelve a la programación automática.');
  try { await setRow(false); } catch {}
}
function meter() {
  const a = R.an; if (!a) return; const d = new Uint8Array(a.fftSize);
  const f = () => {
    if (!R.an) return; a.getByteTimeDomainData(d); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x - 128));
    $('#lvl').style.width = Math.min(100, m / 1.1) + '%';
    const s = Math.floor((Date.now() - R.t0) / 1000); $('#time').textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    R.raf = requestAnimationFrame(f);
  };
  f();
}
$('#prog').addEventListener('input', e => { e.target.classList.remove('need'); upNow(); });
$('#host').addEventListener('input', e => { e.target.classList.remove('need'); upNow(); });
$('#go').addEventListener('click', start);
$('#stop').addEventListener('click', () => { if (confirm('¿Terminar la radio?')) stop(); });
document.addEventListener('visibilitychange', async () => { if (R.on && document.visibilityState === 'visible') { try { R.wl = await navigator.wakeLock?.request('screen'); } catch {} try { await R.ac?.resume(); } catch {} } });
addEventListener('pagehide', () => { if (R.on) client?.rpc('radio_estado', { p_sesion: R.sesion, p_titulo: '', p_hasta: null, p_video: false }).then(() => {}, () => {}); });
addEventListener('beforeunload', e => { if (R.on) { e.preventDefault(); e.returnValue = ''; } });
paint(); paintQ(); cuenta();
})();
