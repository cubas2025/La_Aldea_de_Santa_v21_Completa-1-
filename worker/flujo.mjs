/* 📻 Transmisión continua de la radio (Durable Object de Cloudflare, incluido en el plan gratuito)
   La consola sube su sonido ya comprimido (AAC, 128 kbps) por un WebSocket y aquí se reparte como una radio por internet:
   cada oyente hace UNA sola petición que no termina y recibe de golpe los últimos 12 s. Esa reserva queda en su celular,
   así los baches de internet o la pantalla apagada no se notan. Nada se guarda en disco: solo los últimos 45 s en memoria.

   - subir (WebSocket)  la consola: 1.º texto {t:'hola',token,sesion} · luego {t:'aire'} y mensajes binarios con tramas ADTS
                        respuestas: {t:'ok'} {t:'aire'} {t:'baja'} (otro locutor entra: apágate suave) {t:'fuera'} {t:'no',error}
   - flujo?k=&t=        el oyente: k = número al azar de su reproductor; t = segundos ya escuchados (al reconectar sigue
                        exactamente donde iba: no repite ni salta) */
const FPS = 48000 / 1024, RESERVA = Math.round(12 * FPS), GUARDA = Math.round(45 * FPS), TOPE = 1_200_000;
const K = /^[a-z0-9]{6,32}$/;
const largo = (b, p) => ((b[p + 3] & 3) << 11) | (b[p + 4] << 3) | (b[p + 5] >> 5);   // bytes de una trama ADTS
const corta = (b, n) => { let p = 0; while (n-- > 0) p += largo(b, p); return b.subarray(p); };

export class RadioFlujo {
  constructor(state, env, dep = {}) {
    this.env = env; this.dep = dep;
    this.trozos = [];                              // {i: número de la primera trama, n: tramas, b: bytes}
    this.n = Math.floor(Date.now() / 1000 * FPS);  // crece siempre, aunque este objeto se reinicie
    this.fuente = null; this.entra = null; this.oyentes = new Set(); this.inicio = new Map();
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/subir')) return this.subir(request, url);
    return this.flujo(url);
  }

  /* ---------- oyentes ---------- */
  flujo(url) {
    const ult = this.trozos.at(-1);
    if (!this.fuente && (!ult || Date.now() - ult.h > 30000)) return new Response('La radio no está al aire.', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    const k = url.searchParams.get('k') || '', t = Number(url.searchParams.get('t') || 0), vivo = Math.max(this.trozos[0]?.i ?? this.n, this.n - RESERVA);
    let desde = vivo;
    if (K.test(k)) {
      const i = this.inicio.get(k);
      if (i !== undefined && t > 0 && t < 86400) { const p = Math.round(i + t * FPS); if (p >= (this.trozos[0]?.i ?? this.n) && p <= this.n) desde = p; }
      this.inicio.delete(k); this.inicio.set(k, desde - Math.round((t > 0 ? t : 0) * FPS));
      if (this.inicio.size > 5000) this.inicio.delete(this.inicio.keys().next().value);
    }
    const previo = this.trozos.filter(x => x.i + x.n > desde).map(x => x.i >= desde ? x.b : corta(x.b, desde - x.i));
    const todos = this.oyentes; let yo;
    const body = new ReadableStream({
      start(c) { yo = { c }; for (const b of previo) c.enqueue(b); todos.add(yo); },
      cancel() { todos.delete(yo); }
    }, new ByteLengthQueuingStrategy({ highWaterMark: 65536 }));
    return new Response(body, { headers: { 'Content-Type': 'audio/aac', 'Cache-Control': 'no-store, no-transform', 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'none' } });
  }

  reparte(b) {
    let n = 0; for (let p = 0; p + 7 <= b.length;) { if (b[p] !== 0xff || (b[p + 1] & 0xf0) !== 0xf0) return; const l = largo(b, p); if (l < 7 || p + l > b.length) return; p += l; n++; }
    if (!n) return;
    this.trozos.push({ i: this.n, n, b, h: Date.now() }); this.n += n;
    while (this.trozos.length && this.trozos[0].i < this.n - GUARDA) this.trozos.shift();
    for (const o of this.oyentes) {
      try { if (o.c.desiredSize < -TOPE) { this.oyentes.delete(o); o.c.error(new Error('lento')); } else o.c.enqueue(b); }   // se fue, o su internet no alcanza
      catch { this.oyentes.delete(o); }
    }
  }

  /* ---------- la consola que transmite ---------- */
  subir(request, url) {
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('Se esperaba WebSocket.', { status: 426 });
    const [cliente, ws] = Object.values(new WebSocketPair());
    try { ws.binaryType = 'arraybuffer'; } catch {}
    ws.accept();
    const s = { ws, ok: false, sesion: '', quiere: false };
    const di = o => { try { ws.send(JSON.stringify(o)); } catch {} }; s.di = di;
    const lim = setTimeout(() => { if (!s.ok) ws.close(1008, 'sin permiso'); }, 15000);
    const fuera = () => { clearTimeout(lim); if (this.fuente === s) { this.fuente = null; if (this.entra) this.cambia(this.entra); else this.apaga(); } if (this.entra === s) this.entra = null; };
    ws.addEventListener('close', fuera); ws.addEventListener('error', fuera);
    ws.addEventListener('message', e => {
      if (typeof e.data !== 'string') { if (this.fuente === s && e.data.byteLength <= 65536) this.reparte(new Uint8Array(e.data)); return; }
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'hola' && !s.ok) this.hola(s, m, url).catch(() => di({ t: 'no', error: 'permiso' }));
      else if (m.t === 'aire' && s.ok) this.aire(s, url).catch(() => di({ t: 'no', error: 'aire' }));
      else if (m.t === 'fin' && (this.fuente === s)) { this.fuente = null; if (this.entra) this.cambia(this.entra); else this.apaga(); }
    });
    return new Response(null, { status: 101, webSocket: cliente });
  }
  async hola(s, m, url) {
    if (!/^[A-Za-z0-9_-]{8,128}$/.test(String(m.sesion || '')) || !await this.dep.esLocutor(this.env, url, String(m.token || ''))) { s.di({ t: 'no', error: 'permiso' }); s.ws.close(1008, 'sin permiso'); return; }
    s.sesion = m.sesion; s.ok = true; s.di({ t: 'ok' });
  }
  /* Solo suena quien tiene el mando (la sesión que dice Supabase). El que sale se apaga suave antes del cambio. */
  async aire(s, url) {
    for (let i = 0; i < 4; i++) {
      if (await this.dep.sesionAlAire(this.env, url) === s.sesion) {
        if (this.fuente === s) return;
        const a = this.fuente; if (!a || a.sesion === s.sesion) { this.cambia(s); return; }
        this.entra = s; a.di({ t: 'baja' }); setTimeout(() => { if (this.entra === s) this.cambia(s); }, 3500); return;
      }
      await new Promise(r => setTimeout(r, 700));
    }
    s.di({ t: 'no', error: 'mando' });
  }
  cambia(s) { const a = this.fuente; this.entra = null; this.fuente = s; if (a && a !== s) a.di({ t: 'fuera' }); s.di({ t: 'aire' }); }
  /* Se quedó sin locutor: espera 40 s por si vuelve su internet; si no, despide a los oyentes */
  apaga() { const n = this.n; setTimeout(() => { if (this.fuente || this.n !== n) return; for (const o of this.oyentes) try { o.c.close(); } catch {} this.oyentes.clear(); this.trozos = []; }, 40000); }
}
