'use strict';
/* Película de un personaje: formulario, reproducción, video, enlace con botones y tarjeta interactiva.
   Sirve para todos: cada personaje define PERSONAJE al final de su carpeta (ver sofia/sofia.js). */
const PELI = (() => {
  const R = PERSONAJE.id + '/', guarda = new Map();
  const una = (k, f) => { if (!guarda.has(k)) guarda.set(k, f().catch(e => { guarda.delete(k); throw e; })); return guarda.get(k); };
  const pide = async u => { const r = await fetch(u); if (!r.ok) throw Error('No se pudo cargar la película. Revisa tu internet.'); return r; };
  const json = u => una(u, async () => (await pide(u)).json());
  const imagen = u => una(u, () => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(Error('No se pudo cargar la imagen.')); i.src = u; }));
  const sonar = b => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100).decodeAudioData(b);
  const audio = u => una(u, async () => sonar(await (await pide(u)).arrayBuffer()));

  /* ---- el nombre hablado ---- */
  const llano = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  async function buscarNombre(nombre) { // {ids, dice, completo}
    const idx = await json(R + 'nombres/indice.json'), ver = t => idx[t.toLowerCase()] || idx[llano(t)], n = nombre.trim().replace(/\s+/g, ' ');
    if (!n) return { ids: [], dice: '', completo: true };
    if (ver(n)) return { ids: [ver(n)], dice: n, completo: true };
    const ps = n.split(' '), ids = []; for (const p of ps.slice(0, 2)) { if (!ver(p)) break; ids.push(ver(p)); }
    return { ids, dice: ps.slice(0, ids.length).join(' '), completo: ids.length === ps.length };
  }
  async function vozNombre(nombre) {
    const q = await buscarNombre(nombre); if (!q.ids.length) return null;
    const bs = await Promise.all(q.ids.map(i => audio(`${R}nombres/${String(i).padStart(4, '0')}.mp3`)));
    const sr = bs[0].sampleRate, junta = Math.round(sr * .12), tot = bs.reduce((s, b) => s + b.length, 0) - junta * (bs.length - 1), x = new Float32Array(Math.max(1, tot)); let p = 0;
    for (const b of bs) { const d = b.getChannelData(0); for (let i = 0; i < d.length && p + i < x.length; i++) x[p + i] += d[i]; p += d.length - junta; }
    return { x, sr };
  }
  function volumen({ x, sr }) { // fuerza de la voz (0..1) cada 1/24 s: mueve la boca
    const r = []; for (let i = 0; i / 24 < x.length / sr + .2; i++) { let s = 0, n = 0; for (let k = Math.max(0, Math.floor((i / 24 - .01) * sr)); k < Math.min(x.length, (i / 24 + .045) * sr); k++) { s += x[k] * x[k]; n++; } r.push(n ? Math.sqrt(s / n) : 0); }
    const v = r.map((q, i) => { const pico = Math.max(...r.slice(Math.max(0, i - 14), i + 15)); return pico > .01 ? Math.max(0, Math.min(1, (q / Math.max(pico, .05) - .1) / .75)) ** .8 : 0; });
    return v.map((q, i) => ((v[i - 1] || 0) + 2 * q + (v[i + 1] || 0)) / 4);
  }

  /* ---- música que sube el cliente ---- */
  async function abrirMusica(archivo) {
    if (archivo.size > 40e6) throw Error('Esa canción pesa demasiado. Usa una de menos de 40 MB.');
    try { return await sonar(await archivo.arrayBuffer()); } catch { throw Error('Esa canción no se pudo abrir. Prueba con un MP3 o WAV.'); }
  }
  async function conMusica(ac, sal, t0, b, desde) { // se repite si es corta, se empareja su volumen y baja cuando habla el personaje
    const { nivel, baja } = await json(R + 'musica.json'), x = b.getChannelData(0), i0 = Math.floor(desde * b.sampleRate), i1 = Math.min(x.length, i0 + PERSONAJE.eng.total * b.sampleRate); let s = 0, n = 0; for (let i = i0; i < i1; i += 7) { s += x[i] * x[i]; n++; }
    const f = ac.createBufferSource(), k = ac.createGain(), pl = ac.createGain(), vol = Math.min(6, nivel / Math.max(.002, Math.sqrt(s / Math.max(1, n)))), T = PERSONAJE.eng.total;
    f.buffer = b; f.loop = true; pl.gain.value = vol; k.gain.value = 0; k.gain.setValueCurveAtTime(Float32Array.from(baja, (g, i) => g * Math.min(1, i / 10, Math.max(0, (T - i / 10) / 2.5))), t0(), T); f.connect(pl); pl.connect(k); k.connect(sal); f.start(t0(), desde); f.stop(t0() + T);
  }
  function tope(ac) { // evita que el sonido se sature
    const a = ac.createGain(), w = ac.createWaveShaper(); a.gain.value = .5; w.curve = Float32Array.from({ length: 4097 }, (_, i) => { const v = (i / 2048 - 1) * 2, m = Math.abs(v); return m <= .75 ? v : Math.sign(v) * (.75 + .17 * Math.tanh((m - .75) / .17)); }); a.connect(w); return [a, w];
  }

  /* ---- video base ---- */
  const base = avance => una('base', async () => { // se baja entero: así avanza y retrocede sin cortes
    const r = await pide(R + 'base.mp4'), tot = +r.headers.get('Content-Length') || 0, l = r.body.getReader(), ps = []; let n = 0;
    for (;;) { const { done, value } = await l.read(); if (done) break; ps.push(value); n += value.length; if (tot) avance?.(Math.min(1, n / tot)); }
    return new Blob(ps, { type: 'video/mp4' });
  });
  let video = null;
  function elemento() { // un solo <video>, dentro de la página: Safari lo necesita
    if (!video) { video = document.createElement('video'); video.muted = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true'); video.preload = 'auto'; video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; document.body.append(video); }
    return video;
  }
  const llega = (v, ev) => new Promise((ok, mal) => { const fin = () => { v.removeEventListener(ev, bien); v.removeEventListener('error', error); }, bien = () => { fin(); ok(); }, error = () => { fin(); mal(Error('Este navegador no pudo abrir la película.')); }; v.addEventListener(ev, bien); v.addEventListener('error', error); });
  function inicial(nombre) { // sin foto: la inicial en oro dentro del aro
    const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = 420; const g = c.createRadialGradient(210, 170, 20, 210, 210, 230); g.addColorStop(0, '#8a4fd0'); g.addColorStop(1, '#2a1466'); c.fillStyle = g; c.fillRect(0, 0, 420, 420);
    for (let i = 0; i < 26; i++) estrella(c, azar(i) * 420, azar(i + 50) * 420, 5 + azar(i + 90) * 9, .8);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '250px Swash,serif'; c.lineJoin = 'round'; c.lineWidth = 20; c.strokeStyle = 'rgba(74,28,6,.85)'; const l = ([...nombre.trim()][0] || '★').toUpperCase(); c.strokeText(l, 210, 222); c.fillStyle = ORO(c, 290, 220); c.fillText(l, 210, 222); return cv;
  }
  async function preparar(d, avance) {
    const v = elemento(), [b, fondo, bocas, nom, foto] = await Promise.all([base(avance), imagen(R + 'fondo.jpg'), json(R + 'bocas.json'), d.nombre ? vozNombre(d.nombre) : null, d.foto ? cargarFoto(d.foto) : null, ...(PERSONAJE.fuentes || []).map(f => document.fonts.load(f, '¿Ñá?')), document.fonts.load('40px Swash', '¿Ñá?'), document.fonts.load('600 40px Burbuja', 'Ñá')]);
    if (!v.src) { v.src = URL.createObjectURL(b); v.load(); }
    if (v.readyState < 2) await llega(v, 'loadeddata');
    const lienzo = document.createElement('canvas'); lienzo.width = 720; lienzo.height = 1280; const f = fechaDe(d);
    return { nom, medios: { base: v, cuadro: null, fondo, bocas, lienzo, volNombre: nom ? volumen(nom) : null },
      datos: { nombre: d.nombre || 'Nombre', edad: d.edad, foto: foto || inicial(d.nombre || ''), fecha: f ? fechaTexto(f) : '', hora: d.hora ? horaTexto(d) : '', lugar: d.lugar, direccion: d.direccion, pie: d.pie } };
  }
  async function prepararTarjeta(d) { // liviana: no baja la película
    const [img, foto] = await Promise.all([imagen(R + 'tarjeta.jpg'), d.foto ? cargarFoto(d.foto) : null, ...(PERSONAJE.fuentes || []).map(f => document.fonts.load(f, '¿Ñá?')), document.fonts.load('40px Swash', '¿Ñá?'), document.fonts.load('600 40px Burbuja', 'Ñá')]); const f = fechaDe(d);
    return { img, d: { ...d, foto, fecha: f ? fechaTexto(f) : '', hora: d.hora ? horaTexto(d) : '' } };
  }
  function pintaTarjeta(c, W, H, t, { img, d }) {
    if (PERSONAJE.tarjeta) return PERSONAJE.tarjeta(c, W, H, t, img, d);
    c.globalAlpha = 1; cubre(c, img, W, H, 1.03 + .02 * Math.sin(t * .4)); const x = W / 2, tono = PERSONAJE.tono || '26,14,70', g = c.createLinearGradient(0, H * .34, 0, H * .53); g.addColorStop(0, `rgba(${tono},0)`); g.addColorStop(1, `rgba(${tono},.93)`); c.fillStyle = g; c.fillRect(0, H * .34, W, H * .66); luciernagas(c, W, H, t + 5, 30, .9);
    if (d.foto) { c.save(); c.translate(W * .79, H * .125); c.scale(.46, .46); c.translate(-W * .5, -H * .215); fotoCielo(c, d.foto, W, H, t, 0, 1e9); c.restore(); }
    linea(c, 'Estás invitado al cumpleaños de', x, H * .487, W * .052, W, paso(t, .3, .9), '#fff3d6'); escribe(c, d.nombre, x, H * .59, W * .19, W, t, .7, .9);
    if (d.edad) linea(c, +d.edad === 1 ? 'Cumple 1 añito' : `Cumple ${d.edad} años`, x, H * .638, W * .056, W, paso(t, 1.5, 2.1), '#ffd1e6');
    linea(c, d.fecha, x, H * .698, W * .07, W, paso(t, 1.9, 2.5), '#ffe08a'); linea(c, d.hora, x, H * .738, W * .058, W, paso(t, 2.2, 2.8)); linea(c, d.lugar, x, H * .79, W * .064, W, paso(t, 2.5, 3.1), '#ffe08a'); linea(c, d.direccion, x, H * .824, W * .044, W, paso(t, 2.8, 3.4));
  }
  async function cuadroEn(e, cv, t) { // una sola imagen, para la barra
    const v = e.medios.base; if (t < PERSONAJE.eng.datos + 1) { const q = Math.min(t, v.duration - .05); if (Math.abs(v.currentTime - q) > .02) { const s = llega(v, 'seeked'); v.currentTime = q; await s; } e.medios.cuadro = q; }
    PERSONAJE.pinta(cv.getContext('2d'), cv.width, cv.height, t, e.medios, e.datos);
  }
  const formato = () => window.MediaRecorder && ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
  function sonido() { const ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); return ac; } // se crea al tocar el botón
  async function pasar(d, cv, { ac, avance, senal, grabar, carga, mudo, musica, desde = 0 }) {
    const mime = formato(); if (grabar && (!mime || !HTMLCanvasElement.prototype.captureStream)) throw Error('Este navegador no puede crear videos. Usa Edge o Chrome actualizado.');
    const v = elemento(); let pistas = [], g = null; const trozos = [];
    try {
      const [e, son] = await Promise.all([preparar(d, carga), audio(R + (musica ? 'voces.mp3' : 'sonido.mp3')), json(R + 'musica.json')]); if (senal.cancelado) throw Error('Cancelado.');
      v.pause(); if (v.currentTime > .01) { const s = llega(v, 'seeked'); v.currentTime = 0; await s; }
      const [sal, lim2] = tope(ac), cinta = ac.createMediaStreamDestination(); lim2.connect(cinta); const oir = ac.createGain(); lim2.connect(oir); oir.connect(ac.destination); if (mudo) oir.gain.value = 0; senal.volumen = q => { oir.gain.value = q; };
      const t0 = ac.currentTime + .25, pon = (b, t, vol = 1) => { const s = ac.createBufferSource(), k = ac.createGain(); s.buffer = b; k.gain.value = vol; s.connect(k); k.connect(sal); s.start(t0 + t); };
      pon(son, 0); if (musica) await conMusica(ac, sal, () => t0, musica, Math.min(desde, Math.max(0, musica.duration - 1))); if (e.nom) { const b = ac.createBuffer(1, e.nom.x.length, e.nom.sr); b.copyToChannel(e.nom.x, 0); PERSONAJE.eng.nombre.forEach(t => pon(b, t + .15, 1.12)); }
      e.medios.cuadro = 0; PERSONAJE.pinta(cv.getContext('2d'), cv.width, cv.height, 0, e.medios, e.datos);
      if (grabar) { pistas = [...cv.captureStream(30).getTracks(), ...cinta.stream.getTracks()]; g = new MediaRecorder(new MediaStream(pistas), { mimeType: mime, videoBitsPerSecond: 5e6 }); g.ondataavailable = q => { if (q.data.size) trozos.push(q.data); }; }
      let visto = null; const mira = (_, m) => { visto = m.mediaTime; if (!senal.fin) v.requestVideoFrameCallback(mira); }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(mira);
      return await new Promise((ok, mal) => {
        let id, anda = false; const cierra = err => { if (senal.fin) return; senal.fin = true; clearInterval(id); cancelAnimationFrame(id); v.pause(); if (g && g.state !== 'inactive') { g.onstop = () => err ? mal(err) : ok(new Blob(trozos, { type: mime.split(';')[0] })); g.stop(); } else if (err) mal(err); else ok(null); };
        const paso = () => {
          if (senal.cancelado) return cierra(Error('Cancelado.'));
          const t = Math.max(0, ac.currentTime - t0);
          try {
            if (t > 0 && t < v.duration - .1) { if (!anda) { anda = true; v.play().catch(() => {}); } const dif = t - v.currentTime; if (Math.abs(dif) > .3) v.currentTime = t; else v.playbackRate = 1 + Math.max(-.1, Math.min(.1, dif * .8)); } else if (anda && !v.paused) v.pause();
            e.medios.cuadro = visto ?? v.currentTime; PERSONAJE.pinta(cv.getContext('2d'), cv.width, cv.height, t, e.medios, e.datos); avance?.(t);
          } catch (x) { return cierra(x); }
          if (t >= PERSONAJE.eng.total) return cierra();
          if (!grabar) id = requestAnimationFrame(paso);
        };
        if (g) { g.onerror = () => cierra(Error('No se pudo crear el video.')); g.start(1000); id = setInterval(paso, 1000 / 30); } else id = requestAnimationFrame(paso);
      });
    } finally { senal.fin = true; v.pause(); pistas.forEach(p => p.stop()); ac.close().catch(() => {}); }
  }
  return { prepararTarjeta, pintaTarjeta, abrirMusica, buscarNombre, vozNombre, preparar, cuadroEn, pasar, sonido };
})();

(() => {
  const DURA = PERSONAJE.eng.total < 60 ? `${Math.round(PERSONAJE.eng.total)} segundos` : `${Math.floor(PERSONAJE.eng.total / 60)} min ${Math.round(PERSONAJE.eng.total % 60)} s`;
  const CAMPOS_L = ['nombre', 'edad', 'fecha', 'hora', 'lugar', 'direccion', 'mapa', 'telefono'], TOPE = { nombre: 30, edad: 3, fecha: 10, hora: 5, lugar: 60, direccion: 120, mapa: 500, telefono: 19 };
  const aTexto = d => { const b = new TextEncoder().encode(JSON.stringify(CAMPOS_L.map(c => d[c] || ''))); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  function deTexto(t) {
    try {
      const v = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); if (!Array.isArray(v)) return null;
      const d = { tipo: 'cumple' }; CAMPOS_L.forEach((c, i) => { d[c] = String(v[i] ?? '').slice(0, TOPE[c]); }); d.telefono = d.telefono.replace(/\D/g, ''); d.edad = d.edad.replace(/\D/g, ''); return d.nombre && fechaDe(d) ? d : null;
    } catch { return null; }
  }
  async function fotoCorta(foto) { // viaja dentro del enlace: tiene que ser liviana
    if (!foto) return ''; const img = await cargarFoto(foto);
    for (const lado of [300, 260, 220, 180, 150]) for (const q of [.65, .5, .35]) { const u = encoger(img, lado, 'image/webp', q, 1), b = (u.startsWith('data:image/webp') ? u : encoger(img, lado, 'image/jpeg', q, 1)).split(',')[1]; if (b.length <= 6500) return '.' + b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
    return '';
  }

  /* ---------- lo que ve el invitado ---------- */
  function invitado(d, soloTarjeta) {
    document.title = `Invitación de ${d.nombre}`; const inv = $('invitacion'), peli = el('div'), marco = el('div', 'cuadro'), cv = el('canvas'), arriba = el('div', 'arribaPeli'), esferas = el('div', 'esferas'), tapa = el('button', 'tapa'), carga = el('div', 'cargando');
    peli.id = 'peli'; inv.hidden = false; cv.width = 720; cv.height = 1280; marco.append(cv, esferas); const detras = el('div', 'detras'); detras.style.backgroundImage = `url(${PERSONAJE.id}/tarjeta.jpg)`; peli.append(detras, marco, arriba); inv.append(peli);
    if (d.telefono) { const b = esfera('button', 'conf', 'Confirmar', 'Confirmar asistencia'); b.type = 'button'; b.onclick = () => confirmar(d); esferas.append(b); }
    const enlace = (u, c, t, largo) => { const a = esfera('a', c, t, largo); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; esferas.append(a); };
    if (urlMapa(d)) enlace(urlMapa(d), 'mapa', 'Cómo llegar', 'Cómo llegar'); enlace(urlCalendario(d), 'cal', 'Calendario', 'Guardar en mi calendario');
    const boton = (t, largo, f) => { const b = el('button', '', t); b.type = 'button'; if (largo) b.setAttribute('aria-label', largo); b.onclick = f; arriba.append(b); return b; };
    let s = null, mudo = false;
    const botones = si => { peli.classList.toggle('botones', si); esferas.inert = !si; }; botones(false);
    let gira = 0; const parar = () => { cancelAnimationFrame(gira); gira = 0; };
    const tarjeta = async () => { // sigue viva: brillos, foto y botones
      saltar.hidden = son.hidden = true; otra.hidden = false; try { const e = await PELI.prepararTarjeta(d), t0 = performance.now(), c = cv.getContext('2d'); parar(); const da = () => { PELI.pintaTarjeta(c, cv.width, cv.height, (performance.now() - t0) / 1000, e); gira = requestAnimationFrame(da); }; da(); } catch { /* queda el último cuadro */ } botones(true); };
    const correr = async () => {
      parar(); const ac = PELI.sonido(); s = { cancelado: false }; const mio = s; botones(false); saltar.hidden = son.hidden = false; otra.hidden = true; carga.textContent = 'Preparando la película…'; peli.append(carga); tapa.disabled = true;
      let abierta = false; const abrir = () => { if (abierta) return; abierta = true; carga.remove(); tapa.classList.add('fuera'); setTimeout(() => tapa.remove(), 650); };
      try { await PELI.pasar(d, cv, { ac, senal: s, mudo, carga: v => { carga.textContent = `Preparando la película… ${Math.round(v * 100)} %`; }, avance: t => { if (t > 0) abrir(); const si = t > PERSONAJE.eng.datos + 4.6 && t < PERSONAJE.eng.cierre; if (si !== peli.classList.contains('botones')) botones(si); } }); }
      catch (e) { if (!mio.cancelado) { abrir(); carga.textContent = e.message; peli.append(carga); } }
      abrir(); await tarjeta();
    };
    const son = boton('🔊', 'Apagar o encender el sonido', () => { mudo = !mudo; s?.volumen?.(mudo ? 0 : 1); son.textContent = mudo ? '🔇' : '🔊'; }), saltar = boton('Ver invitación ⏭', '', () => { if (s) s.cancelado = true; }), otra = boton('▶ Ver la película', '', correr);
    saltar.hidden = son.hidden = otra.hidden = true; const pantalla = PANTALLA(peli, marco, cv, otra, () => {}); peli.addEventListener('click', x => { if (x.target.closest('.tapa,.e-peli')) pantalla.abrir(); }, true);
    tapa.type = 'button'; tapa.append(el('i', '', PERSONAJE.emoji), el('b', '', soloTarjeta ? PERSONAJE.trae : PERSONAJE.mensaje), el('span', '', soloTarjeta ? 'Toca para abrir' : 'Toca para ver')); tapa.onclick = soloTarjeta ? async () => { tapa.disabled = true; await tarjeta(); tapa.classList.add('fuera'); setTimeout(() => tapa.remove(), 650); } : correr; peli.append(tapa);
    (soloTarjeta ? PELI.prepararTarjeta(d) : PELI.preparar(d)).catch(() => {}); // va bajando mientras el invitado lee
  }

  /* ---------- lo que ve quien la crea ---------- */
  function creador() {
    $('linea').max = Math.floor(PERSONAJE.eng.total); $('linea').value = PERSONAJE.ver.foto; $('estado').textContent = `El video dura ${DURA} y tarda lo mismo en crearse.`;
    $('creador').hidden = false; let foto = '', musica = null, s = null, hecho = null, espera, vez = 0, e = null; const propios = CAMPOS_L.filter(c => c !== 'telefono');
    $('edad').replaceChildren(new Option('Elige la edad', ''), ...Array.from({ length: 100 }, (_, i) => new Option(i ? `${i + 1} años` : '1 añito', i + 1)));
    try { const g = JSON.parse(guardado.leer(PERSONAJE.id)); propios.forEach(c => { $(c).value = g.d[c] || ''; }); $('pais').value = g.pais || '51'; $('telefono').value = g.tel || ''; } catch { /* primera vez */ }
    foto = /^data:image\//.test(guardado.leer(PERSONAJE.id + '-foto')) ? guardado.leer(PERSONAJE.id + '-foto') : '';
    const datosL = () => { const d = { tipo: 'cumple' }; propios.forEach(c => { d[c] = $(c).value.trim(); }); const n = $('telefono').value.replace(/\D/g, ''); d.telefono = n ? $('pais').value.replace(/\D/g, '') + n : ''; d.foto = foto; return d; };
    const conPie = d => ({ ...d, pie: d.telefono ? `Confirma por WhatsApp: +${d.telefono}` : '' }), estado = t => { $('estado').textContent = t; };
    const falta = d => { const r = revisar(d); if (r?.[0] === 'nombre') return r; return !d.edad ? ['edad', 'Falta elegir la edad.'] : r; };
    const valido = () => { const d = datosL(), mal = falta(d); $('error').hidden = !mal; if (!mal) return d; $('error').textContent = mal[1]; $(mal[0]).focus(); return null; };
    const nota = async () => { if (PERSONAJE.sinVoz) { $('oir').hidden = true; $('notaNombre').textContent = PERSONAJE.notaNombre || 'Sale escrito en letras de neón.'; return; } const n = $('nombre').value.trim(); let q; try { q = await PELI.buscarNombre(n); } catch { return; } if (n !== $('nombre').value.trim()) return; $('oir').hidden = !q.ids.length; $('notaNombre').textContent = !n ? `${PERSONAJE.quien} lo dirá dos veces.` : q.completo ? `${PERSONAJE.quien} dirá: «${q.dice}».` : q.ids.length ? `${PERSONAJE.quien} dirá solo «${q.dice}». El nombre completo saldrá escrito.` : 'Este nombre aún no está grabado: saldrá escrito, pero no hablado.'; };
    async function mostrar() { const yo = ++vez; if (s) return; try { const n = await PELI.preparar(conPie(datosL()), v => { if (!e) estado(`Cargando la película… ${Math.round(v * 100)} %`); }); if (yo !== vez || s) return; if (!e) estado(`El video dura ${DURA} y tarda lo mismo en crearse.`); e = n; await PELI.cuadroEn(e, $('vista'), +$('linea').value); } catch (x) { estado(x.message); } }
    function cambio() {
      if (s) s.cancelado = true; hecho = null; $('bajar').disabled = $('compartir').disabled = true; const r = $('resultado'); if (r.src) { URL.revokeObjectURL(r.src); r.removeAttribute('src'); } r.hidden = true; $('listo').hidden = $('error').hidden = true;
      $('marco').style.backgroundImage = foto ? `url("${foto}")` : ''; $('marco').firstChild.textContent = foto ? 'Cambiar' : '📷 Subir foto'; $('quitarFoto').hidden = !foto;
      const d = datosL(); guardado.poner(PERSONAJE.id, JSON.stringify({ d: Object.fromEntries(propios.map(c => [c, d[c]])), pais: $('pais').value, tel: $('telefono').value })); guardado.poner(PERSONAJE.id + '-foto', foto); nota(); clearTimeout(espera); espera = setTimeout(mostrar, 350);
    }
    for (const f of ['form', 'form2']) { $(f).onsubmit = x => x.preventDefault(); $(f).addEventListener('input', x => { if (!['foto', 'cancion', 'desde'].includes(x.target.id)) cambio(); }); }
    const ir = (id, t) => { $(id).addEventListener('focus', () => { if (!s) { $('linea').value = t; mostrar(); } }); }; ir('nombre', PERSONAJE.ver.nombre); ir('edad', PERSONAJE.ver.foto); ['fecha', 'hora', 'lugar', 'direccion', 'telefono'].forEach(c => ir(c, PERSONAJE.ver.datos));
    $('foto').onchange = async x => { const a = x.target.files[0]; x.target.value = ''; if (!a) return; const u = URL.createObjectURL(a); try { foto = encoger(await cargarFoto(u), 900, 'image/jpeg', .87); $('notaFoto').textContent = PERSONAJE.notaFoto || 'Así se verá en el cielo. En el enlace va más liviana; en el video, en buena calidad.'; $('linea').value = PERSONAJE.ver.foto; } catch (q) { $('notaFoto').textContent = q.message; } URL.revokeObjectURL(u); cambio(); };
    const ponMusica = (b, n) => { musica = b; $('notaMusica').textContent = b ? `«${n}» sonará de fondo${PERSONAJE.sinVoz ? '' : ` y bajará sola cuando hable ${PERSONAJE.quien}`}.` : PERSONAJE.sinVoz ? 'Ahora suena la música que ya trae el video. Puedes cambiarla por la tuya (MP3 o WAV).' : 'Ahora suena la canción de cuna que ya trae. Puedes cambiarla por la tuya (MP3 o WAV).'; $('conMusica').hidden = $('avisoMusica').hidden = !b; if (b) preparaOnda(); cambio(); };
    /* recortador: la ventana clara mide lo mismo que la película */
    let picos = []; const reloj = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
    function preparaOnda() {
      const x = musica.getChannelData(0), n = 180, p = x.length / n; picos = Array.from({ length: n }, (_, i) => { let s = 0, k = 0; for (let j = Math.floor(i * p); j < (i + 1) * p; j += 23) { s += x[j] * x[j]; k++; } return Math.sqrt(s / Math.max(1, k)); }); const m = Math.max(...picos, .001); picos = picos.map(v => v / m);
      const sobra = Math.max(0, musica.duration - PERSONAJE.eng.total); $('desde').max = Math.floor(sobra * 2) / 2; $('desde').value = 0; $('recorte').hidden = sobra < .5; pintaOnda();
    }
    function pintaOnda() {
      const cv = $('onda'), c = cv.getContext('2d'), W = cv.width, H = cv.height, a = inicio(), b = Math.min(musica.duration, a + PERSONAJE.eng.total), xa = a / musica.duration * W, xb = b / musica.duration * W; c.clearRect(0, 0, W, H); c.fillStyle = '#ffe9b0'; c.fillRect(xa, 0, xb - xa, H);
      picos.forEach((v, i) => { const x = i * W / picos.length, h = Math.max(4, v * H * .86); c.fillStyle = x >= xa && x < xb ? '#d98407' : '#cfc3c8'; c.fillRect(x + 1, (H - h) / 2, W / picos.length - 2, h); }); c.strokeStyle = '#a35c00'; c.lineWidth = 4; c.strokeRect(xa + 2, 2, xb - xa - 4, H - 4);
      $('tramo').textContent = $('recorte').hidden ? (musica.duration < PERSONAJE.eng.total - .5 ? `La canción dura ${reloj(musica.duration)}: se repetirá hasta terminar la película.` : 'La canción entra completa.') : `Sonará del ${reloj(a)} al ${reloj(b)}: lo mismo que dura la película. Al final baja suave.`;
    }
    let prueba = null; const callar = () => { prueba?.close().catch(() => {}); prueba = null; $('oirMusica').textContent = '🔊 Oír esta parte'; };
    const inicio = () => Math.max(0, Math.min(+$('desde').value || 0, musica ? musica.duration - 1 : 0));
    $('cancion').onchange = async x => { const a = x.target.files[0]; x.target.value = ''; if (!a) return; callar(); $('notaMusica').textContent = 'Abriendo la canción…'; try { const b = await PELI.abrirMusica(a); ponMusica(b, a.name); } catch (q) { if (!musica) ponMusica(null); $('notaMusica').textContent = q.message; } };
    $('quitarMusica').onclick = () => { callar(); ponMusica(null); }; $('desde').oninput = () => { callar(); pintaOnda(); }; $('desde').onchange = () => cambio(); $('onda').onpointerdown = $('onda').onpointermove = x => { if (x.type === 'pointermove' && !x.buttons) return; const r = $('onda').getBoundingClientRect(); $('desde').value = (x.clientX - r.left) / r.width * musica.duration - PERSONAJE.eng.total / 2; $('desde').oninput(); if (x.type === 'pointerdown') $('onda').setPointerCapture(x.pointerId); }; $('onda').onpointerup = () => cambio();
    $('oirMusica').onclick = () => { if (prueba) return callar(); const ac = prueba = PELI.sonido(), f = ac.createBufferSource(); f.buffer = musica; f.connect(ac.destination); f.onended = () => { if (prueba === ac) callar(); }; f.start(0, inicio(), PERSONAJE.eng.total); $('oirMusica').textContent = '⏹ Parar'; };
    $('quitarFoto').onclick = () => { foto = ''; cambio(); };
    $('limpiar').onclick = () => { if (!confirm('¿Borrar los datos escritos?')) return; $('form').reset(); $('form2').reset(); foto = ''; callar(); ponMusica(null); };
    $('probarMapa').onclick = () => { const u = urlMapa(datosL()); if (u) open(u, '_blank', 'noopener'); else { $('error').hidden = false; $('error').textContent = 'Escribe la dirección o pega el enlace de Maps.'; } };
    $('oir').onclick = async () => { const ac = PELI.sonido(); try { const v = await PELI.vozNombre($('nombre').value); if (v) { const b = ac.createBuffer(1, v.x.length, v.sr), f = ac.createBufferSource(); b.copyToChannel(v.x, 0); f.buffer = b; f.connect(ac.destination); f.onended = () => ac.close(); f.start(); return; } } catch (x) { estado(x.message); } ac.close(); };
    $('linea').oninput = () => { clearTimeout(espera); espera = setTimeout(mostrar, 40); };
    async function correr(grabar, boton, texto) {
      if (s) { s.cancelado = true; return; } const d = grabar ? valido() : datosL(); if (!d) return; callar(); const ac = PELI.sonido(), mio = s = { cancelado: false }, otro = grabar ? $('ver') : $('crear'); senal = mio; boton.textContent = 'Detener'; otro.disabled = true; $('barra').hidden = false; $('barra').value = 0; estado('Preparando…');
      try {
        const b = await PELI.pasar(conPie(d), $('vista'), { ac, senal: mio, grabar, musica, desde: inicio(), avance: t => { $('barra').value = t / PERSONAJE.eng.total; $('linea').value = t; estado(grabar ? `Creando tu video: faltan ${Math.max(0, Math.ceil(PERSONAJE.eng.total - t))} segundos. No cambies de pestaña.` : 'Reproduciendo…'); } });
        if (grabar) { hecho = { b, n: `${PERSONAJE.id}-${d.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'video'}.${b.type.includes('mp4') ? 'mp4' : 'webm'}` }; $('resultado').src = URL.createObjectURL(b); $('resultado').hidden = false; $('bajar').disabled = $('compartir').disabled = false; estado('¡Tu película está lista!'); } else estado(`El video dura ${DURA} y tarda lo mismo en crearse.`);
      } catch (x) { estado(x.message); }
      s = null; senal = null; $('barra').hidden = true; boton.textContent = texto; otro.disabled = false; if (!grabar) mostrar();
    }
    $('ver').onclick = () => correr(false, $('ver'), '▶ Ver la película'); $('crear').onclick = () => correr(true, $('crear'), '✨ Crear mi video');
    $('bajar').onclick = () => VIDEO.bajar(hecho.b, hecho.n);
    $('compartir').onclick = async () => { const f = new File([hecho.b], hecho.n, { type: hecho.b.type }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* cerró el menú */ } } else { VIDEO.bajar(hecho.b, hecho.n); estado('Se descargó el video: adjúntalo en WhatsApp, TikTok o Facebook.'); } };
    const pagina = () => { const b = basePublica(); return LOCAL && b !== location.origin + location.pathname ? new URL(PERSONAJE.id + '.html', b).href : location.origin + location.pathname; };
    $('crearEnlace').onclick = $('crearTarjeta').onclick = async x => { const t = x.currentTarget.id === 'crearTarjeta', d = valido(); if (!d) return; $('quees').textContent = t ? 'Tarjeta interactiva para tus invitados' : 'Enlace para tus invitados'; $('enlace').value = pagina() + (t ? '#t=' : '#i=') + aTexto(d) + await fotoCorta(foto).catch(() => ''); $('notaQR').hidden = !foto; $('listo').hidden = false; };
    $('copiar').onclick = async () => { try { await navigator.clipboard.writeText($('enlace').value); } catch { $('enlace').select(); document.execCommand('copy'); } $('copiar').textContent = '¡Copiado!'; setTimeout(() => { $('copiar').textContent = 'Copiar'; }, 1500); };
    $('abrir').onclick = () => open(location.pathname + $('enlace').value.slice($('enlace').value.indexOf('#')), '_blank', 'noopener');
    $('enviar').onclick = () => open('https://wa.me/?text=' + encodeURIComponent(`${PERSONAJE.emoji} ¡${PERSONAJE.trae} al cumpleaños de ${datosL().nombre}!\n${$('enlace').value}`), '_blank', 'noopener');
    $('bajarQR').onclick = async () => VIDEO.bajar(await VIDEO.tarjetaQR(datosL(), $('enlace').value.replace(/(#[it]=[\w-]+)\..*/, '$1')), PERSONAJE.id + '-qr.png');
    $('local').hidden = !LOCAL; $('publica').value = guardado.leer('publica'); notaLocal(); $('publica').oninput = () => { guardado.poner('publica', $('publica').value.trim()); $('listo').hidden = true; notaLocal(); };
    cambio();
  }

  const m = /^#[it]=([\w-]+)(?:\.([\w-]+))?/.exec(location.hash); if (!m) return creador();
  const d = deTexto(m[1]); if (!d) { $('invitacion').hidden = false; const p = el('p', '', 'Este enlace está incompleto. Pide que te lo envíen de nuevo.'); p.style.cssText = 'padding:40px 20px;text-align:center;font-size:18px'; $('invitacion').append(p); return; }
  d.foto = fotoDeEnlace(m[2]); invitado(d, location.hash[1] === 't');
})();
