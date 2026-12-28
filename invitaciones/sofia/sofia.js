// Película de Sofía. Usa las piezas de dibujo de leoncito/leoncito.js (se carga antes).
const SOFIA = {
  total: 86.6, datos: 71.5, cierre: 80.3, foto: 22.9, finFoto: 32.4, edad: 29.0, soplo: 54.6,
  // [escena, empieza, termina]
  escenas: [['1', 0, 7.4], ['2', 7.4, 14.8], ['A', 14.8, 22.8], ['3', 22.8, 32.2], ['4', 32.2, 39.6], ['B', 39.6, 51.7], ['5', 51.7, 62.7], ['C', 62.7, 71.5]],
  // trozos de voz-sofia.mp3: [desde, hasta, segundo del video]
  voz: [
    [0, 0.60, 8.0],        // ¡Hola!
    [0.80, 1.78, 11.0],    // ¡Soy Sofía!
    [2.10, 4.25, 12.3],    // ¡Y hoy es un día muy especial!
    [4.50, 6.00, 15.3],    // ¡Feliz cumpleaños!
    [6.38, 11.45, 17.3],   // Que este día esté lleno de magia...
    [11.95, 13.27, 24.2],  // ¡Mira qué linda sonrisa!
    [13.30, 16.95, 26.4],  // Brilla más que todas las estrellas de mi reino.
    [17.28, 19.60, 32.8],  // Te deseo un año lleno de alegría,
    [19.78, 20.88, 35.5],  // de amigos buenos
    [20.94, 23.05, 37.0],  // y de sueños que se hagan realidad.
    [23.34, 24.60, 40.1],  // Y nunca lo olvides:
    [25.04, 27.90, 41.8],  // no hace falta una corona para ser de la realeza.
    [28.18, 30.00, 45.1],  // Basta con un corazón bueno,
    [30.10, 30.95, 47.1],  // como el tuyo.
    [31.28, 34.25, 48.5],  // Ahora cierra los ojos y pide un deseo.
    [34.65, 37.00, 52.2],  // ¡Uno, dos, tres!
    [37.17, 39.30, 57.8],  // ¡Que se cumpla todo lo que sueñas!
    [39.72, 41.30, 63.2],  // Y para celebrarlo juntos,
    [41.46, 43.90, 65.0],  // ¡están todos invitados a la fiesta!
    [44.10, 47.25, 67.9],  // Habrá juegos, risas y mucha magia.
    [47.44, 48.50, 76.2]   // ¡Los esperamos!
  ],
  nombre: [8.85, 60.15], ventanas: [], // la boca es la natural de los videos: base.mp4 ya viene acomodado a la voz
  cuadro(id, t) { // segundo del video que toca en cada momento
    const q = Math.max(0, t - this.escenas.find(x => x[0] === id)[1]);
    if (id === '5') return q < 2.9 ? q * .53 : q < 6.2 ? 1.537 + (q - 2.9) : Math.min(7.95, 4.837 + (q - 6.2) * .62);
    return Math.min(id === 'A' || id === 'B' || id === 'C' ? 8.98 : 7.95, q * ({ '1': 1.06, 'B': .74 }[id] || 1));
  }
};

function contornoSofia(id, t) {
  if (id === '3') { const p = SOFIA.boca['3_0']; return { q: p.q[2], w: p.w }; }
  const n = SOFIA.cuadro(id, t) * 24, b = Object.entries(SOFIA.boca).find(([k, x]) => k[0] === id && n >= x.i0 - .5 && n <= x.i0 + x.q.length - .5); if (!b) return null;
  const p = b[1], a = lim(n - p.i0, 0, p.q.length - 1), i = Math.floor(a), f = a - i, A = p.q[i], B = p.q[Math.min(i + 1, p.q.length - 1)];
  // al borde de un tramo medido entra y sale suave
  let fuerza = 1; if (id === '5' && p.i0 < 10) fuerza = 1 - paso(n, 30, 34); if (id === '5' && p.i0 > 10) fuerza = paso(n, p.i0, p.i0 + 6); if (id === 'C') fuerza = p.i0 < 10 ? 1 - paso(n, 32, 38) : paso(n, p.i0, p.i0 + 8);
  return { q: A.map((x, k) => x + (B[k] - x) * f), w: 0, fuerza };
}
// Abre o cierra la boca con el volumen (0..1). Los dientes no se estiran: se baja el labio y el menton.
function mueveLabios(c, m, W, H, b, vol) {
  if (!b) return; const [cx, hw, a2, a1, a0, z2, z1, z0] = b.q, ancho = hw * 2, h = z0 - a0, d0 = (ancho * (.03 + .34 * vol) - h) * (b.fuerza ?? 1); if (Math.abs(d0) < .5) return;
  const vw = m.videoWidth || m.naturalWidth || m.width, vh = m.videoHeight || m.naturalHeight || m.height, e = Math.max(W / vw, H / vh), ox = (W - vw * e) / 2, oy = (H - vh * e) / 2, S = vw / 720, E = e * S, lado = hw * 1.9, baja = ancho * .95, gr0 = Math.max(1, .8);
  for (let x = Math.ceil(cx - lado); x < cx + lado; x += gr0) {
    if (x < 0 || x > 718) continue; const u = (x - cx) / hw, uu = lim(u, -1, 1), perfil = Math.pow(Math.cos(Math.abs(x - cx) / lado * Math.PI / 2), 2.6); if (perfil < .01) continue;
    const yt = a2 * uu * uu + a1 * uu + a0, yb = Math.max(yt + 1, z2 * uu * uu + z1 * uu + z0), hh = yb - yt, X = ox + x * E, Aw = gr0 * E + .6;
    let d = Math.max(d0 * perfil, -hh * .85);
    // labio y menton: se corren y se acomodan hacia el cuello
    c.drawImage(m, x * S, yb * S, gr0 * S, baja * S, X, oy + (yb + d) * E, Aw, (baja - d) * E);
    if (d < 0) { c.drawImage(m, x * S, yt * S, gr0 * S, hh * S, X, oy + yt * E, Aw, (hh + d) * E + .6); continue; }
    const borde = lim((1 - Math.abs(u)) * 4); // en las comisuras no hay hueco: la piel se estira
    c.drawImage(m, x * S, (yb - 1.5) * S, gr0 * S, 1.5 * S, X, oy + (yb - 1) * E, Aw, (d + 1.6) * E);
    if (borde > 0) { const y = oy + (yb - .5) * E, al = (d + .8) * E, g = c.createLinearGradient(0, y, 0, y + al); g.addColorStop(0, '#3a0d12'); g.addColorStop(.45, '#5c161c'); g.addColorStop(.8, '#b9505a'); g.addColorStop(1, '#8c2f38'); const ga = c.globalAlpha; c.globalAlpha = ga * borde; c.fillStyle = g; c.fillRect(X, y, Aw, al); c.globalAlpha = ga; }
  }
}
// Escenas sin textos. Con esto se arma base.mp4
function pintaEscenasSofia(c, W, H, t, medios) {
  SOFIA.escenas.forEach(([id, a, b]) => {
    if (t < a - .01 || t > b + .8) return; const m = medios[id]; if (!m) return;
    c.save(); c.globalAlpha = a ? paso(t, a, a + .45) : 1;
    if (id === '3') { const z = 1.02 + .05 * lim((t - a) / (b - a)); c.translate(W * .5, H * .25); c.scale(z, z); c.translate(-W * .5, -H * .25); }
    cubre(c, m, W, H); if (SOFIA.boca && !SOFIA.ventanas.some(v => t >= v[0] && t <= v[1])) mueveLabios(c, m, W, H, contornoSofia(id, t), volumenEn(SOFIA.volumen, t * 24)); c.restore();
  });
}
function petalos(c, W, H, t, n, a) {
  for (let i = 0; i < n; i++) { const v = .05 + azar(i) * .05, y = ((azar(i + 9) + t * v) % 1.1) - .05, x = azar(i + 30) + Math.sin(t * .9 + i * 2) * .05; c.save(); c.globalAlpha *= a; c.translate(x * W, y * H); c.rotate(t * .8 + i); c.scale(1, .55 + .4 * Math.sin(t * 2 + i)); c.fillStyle = i % 3 ? '#ffb3d1' : '#fff0f6'; c.beginPath(); c.ellipse(0, 0, W * .012, W * .007, 0, 0, 7); c.fill(); c.restore(); }
}
function pintaSofia(c, W, H, t, medios, d) {
  const P = SOFIA; c.globalAlpha = 1; c.fillStyle = '#141040'; c.fillRect(0, 0, W, H);
  if (t < P.datos + 1 && medios.base) {
    const i = P.ventanas.findIndex(v => t >= v[0] && t <= v[1]), s = medios.cuadro ?? t; let m = medios.base;
    if (i >= 0) { medios.lienzo.getContext('2d').drawImage(m, 0, 0, 720, 1280); m = medios.lienzo; }
    cubre(c, m, W, H); if (i >= 0) { const l = medios.bocas[i], b = l[Math.round(lim((s - P.ventanas[i][0]) * 24, 0, l.length - 1))]; mueveLabios(c, m, W, H, b && { q: b.slice(1), fuerza: b[0] }, medios.volNombre ? volumenEn(medios.volNombre, (t - P.nombre[i] - .15) * 24) : 0); }
  }
  if (t < P.datos + 1) luciernagas(c, W, H, t, 16, .5);
  escribe(c, '¡' + d.nombre + '!', W / 2, H * .90, W * .18, W, t, P.nombre[0], .8, 'Swash', 14.3);
  fotoCielo(c, d.foto, W, H, t, P.foto, P.finFoto);
  if (d.edad) { escribe(c, String(d.edad), W * .80, H * .47, W * .25, W, t, P.edad, .5, 'Swash', P.finFoto); linea(c, +d.edad === 1 ? 'añito' : 'años', W * .80, H * .522, W * .065, W, paso(t, P.edad + .4, P.edad + .8) * (1 - paso(t, P.finFoto - .5, P.finFoto)), '#ffe9a6'); }
  // al soplar, la estrella estalla en luz
  const r = (t - P.soplo - .5) / 2.2; if (r > 0 && r < 1) for (let k = 0; k < 46; k++) { const g = azar(k) * 6.283, v = .15 + azar(k + 70) * .5, u = paso(r, 0, 1) * v; estrella(c, W * .5 + Math.cos(g) * u * W, H * .22 + Math.sin(g) * u * W * 1.2, W * (.012 + azar(k + 20) * .025), (1 - r) * .95); }
  if (t < P.datos) escribe(c, '¡' + d.nombre + '!', W / 2, H * .915, W * .19, W, t, P.nombre[1], .7, 'Swash', 63.6);
  // invitación
  const v = paso(t, P.datos, P.datos + .9);
  if (v > 0 && t < P.cierre + .9) {
    c.save(); c.globalAlpha = v; cubre(c, medios.fondo, W, H); c.fillStyle = 'rgba(40,22,96,.56)'; c.fillRect(0, 0, W, H); petalos(c, W, H, t, 22, .85); luciernagas(c, W, H, t, 26, .9);
    const i = P.datos, x = W / 2;
    linea(c, 'Estás invitado al cumpleaños de', x, H * .20, W * .055, W, paso(t, i + .6, i + 1.2), '#fff3d6'); escribe(c, d.nombre, x, H * .31, W * .20, W, t, i + 1, .9);
    linea(c, d.fecha, x, H * .44, W * .075, W, paso(t, i + 1.9, i + 2.5), '#ffe08a'); linea(c, d.hora, x, H * .495, W * .065, W, paso(t, i + 2.4, i + 3));
    linea(c, d.lugar, x, H * .60, W * .075, W, paso(t, i + 3, i + 3.6), '#ffe08a'); linea(c, d.direccion, x, H * .65, W * .05, W, paso(t, i + 3.4, i + 4));
    escribe(c, '¡Los esperamos!', x, H * .79, W * .12, W, t, i + 4.6, .9); if (d.pie) linea(c, d.pie, x, H * .885, W * .046, W, paso(t, i + 5.2, i + 5.8), '#ffe9a6'); c.restore();
  }
  cierre(c, W, H, t, P.cierre);
  const n = Math.max(1 - paso(t, 0, .8), paso(t, P.total - .5, P.total)); if (n > 0) { c.globalAlpha = n; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
const PERSONAJE = { id: 'sofia', eng: SOFIA, pinta: pintaSofia, quien: 'Sofía', emoji: '👑', tono: '34,18,86',
  mensaje: 'La princesa Sofía trae un mensaje para ti', trae: 'La princesa Sofía te trae una invitación', ver: { nombre: 10.4, foto: 30.6, datos: 78 } };
if (typeof module !== 'undefined') module.exports = SOFIA;
