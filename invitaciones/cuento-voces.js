'use strict';
/* Voces del quiz para los cuentos: todas las voces en español del navegador (en Edge: Jorge, Dalia, Camila, Álvaro…).
   Al escuchar, la voz habla en vivo. Para que quede DENTRO del video, el navegador debe dejar grabar el sonido de la PC:
   se pide permiso una vez, se graba cada página y el video se arma igual que con el Clonador. */
const VOCES_NAV = (() => {
  const S = window.speechSynthesis, ritmo = {}; let turno = 0;
  const lista = () => (S?.getVoices?.() || []).filter(v => /^es([-_]|$)/i.test(v.lang));
  const natural = v => /natural|online|neural/i.test(v.name);
  const pais = v => { const p = (/^es[-_]([a-z]{2})\b/i.exec(v.lang) || [])[1]; try { return p ? new Intl.DisplayNames('es', { type: 'region' }).of(p.toUpperCase()) : 'Español'; } catch { return 'Español'; } };
  const nombre = v => /google/i.test(v.name) ? 'Google' : v.name.replace(/^Microsoft\s+/i, '').replace(/\s*(Online|Desktop|Mobile)?\s*(\(Natural\))?\s*-\s.*$/i, '').trim();
  const opciones = () => lista().map(v => ({ id: 'nav:' + v.voiceURI, n: `${nombre(v)} · ${pais(v)}${natural(v) ? ' ⭐' : ''}`, o: natural(v) ? 0 : 1 })).sort((a, b) => a.o - b.o || a.n.localeCompare(b.n, 'es'));
  const cual = id => lista().find(v => 'nav:' + v.voiceURI === id);
  const callar = () => { turno++; S?.cancel(); };
  function hablar(texto, id) { // se cumple cuando termina de decirlo
    const yo = ++turno, v = cual(id), partes = /google/i.test(v?.name || '') ? texto.match(/[^.!?;]+[.!?;]*\s*/g) || [texto] : [texto], ini = performance.now(); S.cancel();
    return new Promise(ok => { let k = 0, fin = false; const cerrar = () => { if (fin) return; fin = true; clearTimeout(tope); ok(); }, tope = setTimeout(cerrar, 9000 + texto.length * 160);
      const sigue = () => { if (yo !== turno) return cerrar(); if (k >= partes.length) { const s = (performance.now() - ini) / 1000; if (s > 1) ritmo[id] = Math.min(22, Math.max(7, texto.length / s)); return cerrar(); } const u = new SpeechSynthesisUtterance(partes[k++]); if (v) u.voice = v; u.lang = v?.lang || 'es-MX'; u.rate = .95; u.onend = sigue; u.onerror = sigue; VOCES_NAV.actual = u; S.speak(u); }; sigue(); });
  }
  const enVivo = (textos, id) => textos.map(t => t ? { habla: t, id, duration: t.length / (ritmo[id] || 13) * 1.08 + .5 } : null);
  const puede = () => !!navigator.mediaDevices?.getDisplayMedia && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  async function permiso() {
    if (!puede()) throw Error('En el celular o la tableta estas voces solo se pueden escuchar. Para que el video lleve voz, créalo en una computadora con Edge o sube tu propia grabación.');
    let f; try { f = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'monitor' }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false }, systemAudio: 'include', monitorTypeSurfaces: 'include', selfBrowserSurface: 'exclude' }); } catch { throw Error('Para que el video lleve esta voz, elige «Pantalla completa», activa «Compartir audio del sistema» y toca Compartir.'); }
    if (!f.getAudioTracks().length) { f.getTracks().forEach(t => t.stop()); throw Error('Faltó el sonido. Toca otra vez «Crear mi video», elige «Pantalla completa» y activa «Compartir audio del sistema».'); }
    return f;
  }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  async function grabar(textos, id, avance, flujo, senal) {
    const pista = new MediaStream(flujo.getAudioTracks()), ac = new (window.AudioContext || window.webkitAudioContext)(), r = [];
    try { for (const [i, t] of textos.entries()) {
      avance(i, textos.length); if (!t) { r.push(null); continue; }
      const g = new MediaRecorder(pista), trozos = []; g.ondataavailable = q => { if (q.data.size) trozos.push(q.data); }; const alto = new Promise(ok => { g.onstop = ok; });
      g.start(); await espera(250); await hablar(t, id); await espera(450); if (g.state !== 'inactive') g.stop(); await alto; if (senal.cancelado) throw Error('Cancelado.');
      r.push(recorta(ac, await ac.decodeAudioData(await new Blob(trozos, { type: g.mimeType }).arrayBuffer())));
    } } finally { callar(); ac.close(); }
    return r;
  }
  function recorta(ac, b) { // quita el silencio de las puntas y empareja el volumen
    const n = b.length, m = new Float32Array(n); for (let c = 0; c < b.numberOfChannels; c++) { const q = b.getChannelData(c); for (let i = 0; i < n; i++) m[i] += q[i] / b.numberOfChannels; }
    let pico = 0; for (const x of m) pico = Math.max(pico, Math.abs(x)); if (pico < .01) throw Error('No se escuchó la voz. Sube el volumen de la PC, toca otra vez «Crear mi video» y activa «Compartir audio del sistema».');
    const u = Math.max(.006, pico * .03); let a = 0, z = n - 1; while (a < z && Math.abs(m[a]) < u) a++; while (z > a && Math.abs(m[z]) < u) z--; a = Math.max(0, a - b.sampleRate * .05 | 0); z = Math.min(n, z + b.sampleRate * .12 | 0);
    const s = ac.createBuffer(1, Math.max(1, z - a), b.sampleRate), d = s.getChannelData(0), k = Math.min(6, .85 / pico); for (let i = 0; i < d.length; i++) d[i] = m[a + i] * k; return s;
  }
  return { opciones, hablar, callar, enVivo, permiso, grabar, puede, hay: () => !!S, avisa: f => S?.addEventListener?.('voiceschanged', f) };
})();
