// Película del leoncito: tiempos y dibujo. Cada escena puede ser una imagen o un video.
const LEON = {
  total: 64, ritmo: .88,  // ritmo: la voz y los nombres van 12 % mas lentos
  enlace: 'la-aldea-magica.cubas26.workers.dev',
  // [escena, empieza, termina]
  escenas: [['1', 0, 8], ['2', 8, 17.2], ['3', 17.2, 26], ['4', 26, 35.9], ['5', 35.9, 47.2]],
  // trozos de voz-leoncito.mp3: [desde, hasta, segundo del video]
  voz: [
    [0, 1.30, 6.1],        // ¡Uf, llegué!
    [1.88, 3.86, 8.3],     // Corrí toda la sabana para encontrarte.
    [4.20, 5.66, 12.7],    // ¡Sí, eres tú!
    [5.98, 7.70, 14.9],    // Qué ganas tenía de conocerte.
    [8.04, 9.28, 19.0],    // ¡Mira esa sonrisa!
    [9.60, 11.32, 21.1],   // Con razón todos te quieren tanto.
    [11.70, 13.28, 23.7],  // ¡Y ya vas a soplar otra velita!
    [13.63, 15.53, 26.4],  // Ojalá nunca pierdas esa risa.
    [16.02, 18.03, 29.2],  // Y si un día tienes miedo, acuérdate:
    [18.51, 19.47, 31.8],  // los leones también,
    [19.77, 21.24, 33.1],  // y aun así rugimos.
    [21.56, 22.43, 34.95],  // ¿Rugimos juntos?
    [22.80, 24.33, 36.3],  // ¡Uno, dos, tres!
    [24.62, 25.85, 43.1],  // ¡Feliz cumpleaños!
    [26.14, 28.14, 48.9],  // Y a ustedes, los esperamos en la fiesta.
    [28.40, 29.31, 52.2]   // ¡No falten!
  ],
  nombre: [10.75, 44.75],    // ¿Nombre? y ¡Nombre!
  foto: 18.0, edad: 24.2, rugido: 38.4, datos: 47.2, cierre: 57.2,
  ventanas: [],  // la boca es la natural de los videos; ya viene acomodada a la voz en base.mp4
  sol: 5.5,  // se enciende el sol de su frente
  // segundo del video que toca en cada momento
  cuadro(id, t) {
    const e = this.escenas.find(x => x[0] === id), q = Math.max(0, t - e[1]);
    if (id === '5') { if (q < 2.4) return q * .84; const r = q - .384; return r < 7 ? r : 7.45 - .45 * Math.cos((r - 7) * 1.1); }
    return Math.min(7.95, q * ({ '2': .86, '3': .9, '4': .8 }[id] || 1));
  }
};
if (typeof module !== 'undefined') module.exports = LEON;

const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const paso = (t, a, b) => { const x = lim((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const azar = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function cubre(c, m, W, H, zoom = 1, dx = 0, dy = 0) {
  const w = m.videoWidth || m.naturalWidth || m.width, h = m.videoHeight || m.naturalHeight || m.height;
  const e = Math.max(W / w, H / h) * zoom;
  c.drawImage(m, (W - w * e) / 2 + dx * W, (H - h * e) / 2 + dy * H, w * e, h * e);
}
function brillo(c, x, y, r, a, tono = '255,226,140') {
  if (a <= 0 || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.25, `rgba(${tono},${a * .75})`); g.addColorStop(1, `rgba(${tono},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
function estrella(c, x, y, r, a) {
  brillo(c, x, y, r * 2.2, a * .7);
  c.save(); c.globalAlpha *= lim(a); c.fillStyle = '#fffbe6'; c.beginPath();
  for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, s = i % 2 ? r * .16 : r; c.lineTo(x + Math.cos(q) * s, y + Math.sin(q) * s); }
  c.fill(); c.restore();
}
const ORO = (c, y, h) => { const g = c.createLinearGradient(0, y - h * .8, 0, y + h * .25); g.addColorStop(0, '#fffbe0'); g.addColorStop(.45, '#ffd95e'); g.addColorStop(.6, '#f2a81d'); g.addColorStop(1, '#fff0a8'); return g; };

// Escribe letra por letra con una estrella en la punta
function escribe(c, texto, x, y, tam, W, t, ini, dur, letra = 'Swash', fin = 1e9) {
  if (t < ini || t > fin) return;
  c.save(); c.globalAlpha *= 1 - paso(t, fin - .6, fin);
  c.font = `${tam}px ${letra}`; const largo = c.measureText(texto).width;
  if (largo > W * .88) { tam *= W * .88 / largo; c.font = `${tam}px ${letra}`; }
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.lineJoin = 'round';
  const n = [...texto], tot = c.measureText(texto).width, x0 = x - tot / 2, va = lim((t - ini) / dur) * n.length;
  let previo = '';
  n.forEach((l, i) => {
    const a = lim(va - i), px = x0 + c.measureText(previo).width; previo += l;
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a; c.translate(0, (1 - a) * tam * .25);
    c.lineWidth = tam * .13; c.strokeStyle = 'rgba(74,28,6,.85)'; c.shadowColor = 'rgba(255,190,60,.9)'; c.shadowBlur = tam * .3; c.strokeText(l, px, y);
    c.shadowBlur = 0; c.fillStyle = ORO(c, y, tam); c.fillText(l, px, y); c.restore();
  });
  const punta = x0 + tot * lim((t - ini) / dur);
  if (t < ini + dur + .3) {
    const a = 1 - paso(t, ini + dur, ini + dur + .3); estrella(c, punta, y - tam * .35, tam * .45, a);
    for (let i = 0; i < 14; i++) { const v = azar(i + 3), e = ((t * 1.6 + v) % 1); brillo(c, punta - e * tam * 1.6 * v, y - tam * .35 + (azar(i + 40) - .3) * e * tam * 1.4, tam * .1 * (1 - e) + 1, a * (1 - e)); }
  }
  c.restore();
}
function luciernagas(c, W, H, t, n, a) {
  for (let i = 0; i < n; i++) {
    const v = .02 + azar(i) * .03, y = 1 - ((azar(i + 9) + t * v) % 1), x = azar(i + 30) + Math.sin(t * .7 + i) * .03;
    brillo(c, x * W, y * H, W * (.008 + azar(i + 60) * .012), a * (.4 + .6 * Math.abs(Math.sin(t * 1.4 + i * 2))));
  }
}
// La foto del cliente nace del cielo: las estrellas dibujan el aro y dentro aparece la foto, como una luna
function fotoCielo(c, foto, W, H, t, ini, fin) {
  if (t < ini || t > fin) return;
  const x = W * .5, y = H * .215, r = W * .29, aro = paso(t, ini, ini + 1.5), ver = paso(t, ini + 1.1, ini + 2.1), sale = 1 - paso(t, fin - .7, fin);
  c.save(); c.globalAlpha *= sale; const flota = Math.sin(t * 1.3) * H * .004; c.translate(0, flota);
  brillo(c, x, y, r * 1.75, .55 * ver);
  if (foto && ver > 0) {
    c.save(); c.globalAlpha *= ver; c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
    const w = foto.naturalWidth || foto.width, h = foto.naturalHeight || foto.height, e = Math.max(2 * r / w, 2 * r / h) * (1.12 - .1 * paso(t, ini + 1, fin));
    c.drawImage(foto, x - w * e / 2, y - h * e * .5, w * e, h * e);
    const g = c.createRadialGradient(x, y, r * .72, x, y, r); g.addColorStop(0, 'rgba(255,200,90,0)'); g.addColorStop(1, 'rgba(120,50,10,.45)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
  }
  const a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * aro;
  c.lineCap = 'round'; c.shadowColor = '#ffc94d'; c.shadowBlur = W * .03; c.strokeStyle = ORO(c, y + r, r * 2); c.lineWidth = W * .016; c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke(); c.shadowBlur = 0;
  for (let i = 0; i < 20; i++) { const q = i / 20; if (q < aro) estrella(c, x + Math.cos(a0 + q * 6.2832) * r * 1.05, y + Math.sin(a0 + q * 6.2832) * r * 1.05, W * (.012 + .012 * azar(i)), .55 + .45 * Math.sin(t * 3 + i * 1.7)); }
  if (aro < 1) estrella(c, x + Math.cos(a1) * r, y + Math.sin(a1) * r, W * .07, 1);
  c.restore();
}
function linea(c, texto, x, y, tam, W, a, color = '#fff', letra = 'Burbuja') {
  if (!texto || a <= 0) return; c.save(); c.globalAlpha *= a; c.textAlign = 'center'; c.font = `600 ${tam}px ${letra}`;
  const w = c.measureText(texto).width; if (w > W * .84) c.font = `600 ${tam * W * .84 / w}px ${letra}`;
  c.shadowColor = 'rgba(20,5,40,.8)'; c.shadowBlur = tam * .35; c.fillStyle = color; c.fillText(texto, x, y + (1 - a) * tam * .5); c.restore();
}
// Cierre: noche, aldea con ventanas encendidas y una estrella que dibuja el nombre
function cierre(c, W, H, t, ini) {
  const q = t - ini; if (q < 0) return; const a = paso(q, 0, .8); c.save(); c.globalAlpha = a;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b0b3a'); g.addColorStop(.55, '#37206f'); g.addColorStop(.8, '#a24c86'); g.addColorStop(1, '#f0a35c'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) brillo(c, azar(i) * W, azar(i + 200) * H * .68, W * (.003 + azar(i + 400) * .006), .3 + .7 * Math.abs(Math.sin(t * 1.2 + i)));
  brillo(c, W * .78, H * .15, W * .26, .5); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(W * .78, H * .15, W * .075, 0, 7); c.fill();
  const suelo = (y, alto, col, s) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 30; i++) c.lineTo(i / 30 * W, y - Math.sin(i / 30 * 5 + s) * alto); c.lineTo(W, H); c.fill(); };
  suelo(H * .80, H * .025, '#4a2a6b', 1);
  const pino = (x, y, h) => { c.fillStyle = '#23134a'; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x, y - h + k * h * .22); c.lineTo(x - h * (.16 + k * .07), y - h * .55 + k * h * .26); c.lineTo(x + h * (.16 + k * .07), y - h * .55 + k * h * .26); c.fill(); } };
  const casa = (x, y, w, h, i) => {
    c.fillStyle = '#2c1650'; c.fillRect(x - w / 2, y - h, w, h + H * .02); c.fillRect(x + w * .2, y - h * 1.75, w * .13, h * .6);
    c.fillStyle = '#f5e9ff'; c.beginPath(); c.moveTo(x - w * .64, y - h * .95); c.quadraticCurveTo(x - w * .1, y - h * 1.35, x, y - h * 1.95); c.quadraticCurveTo(x + w * .1, y - h * 1.35, x + w * .64, y - h * .95); c.fill();
    const luz = paso(q, .5 + i * .18, .9 + i * .18); [-.24, .24].forEach(d => { brillo(c, x + d * w, y - h * .55, w * .45, .7 * luz, '255,180,70'); c.fillStyle = `rgba(255,214,110,${luz})`; c.fillRect(x + d * w - w * .1, y - h * .72, w * .2, h * .32); });
  };
  [[.05, .82, .13], [.33, .80, .12], [.62, .805, .13], [.95, .82, .16]].forEach(p => pino(p[0] * W, p[1] * H, p[2] * H));
  [[.18, .83, .17, .05], [.47, .815, .15, .06], [.78, .83, .19, .055]].forEach((p, i) => casa(p[0] * W, p[1] * H, p[2] * W, p[3] * H, i));
  suelo(H * .845, H * .012, '#f3e6ff', 3);
  // estela que cruza el cielo y baja a escribir
  const e = lim((q - .5) / 1.3), pt = u => [W * (-.05 + 1.0 * u), H * (.50 - .30 * Math.sin(u * Math.PI * .9))];
  if (e > 0 && e < 1) { for (let k = 0; k < 40; k++) { const u = e - k * .012; if (u > 0) { const p = pt(u); brillo(c, p[0], p[1] + (azar(k + Math.floor(t * 9)) - .5) * H * .01, W * .03 * (1 - k / 40), 1 - k / 40); } } const p = pt(e); estrella(c, p[0], p[1], W * .08, 1); }
  c.globalAlpha = a; escribe(c, 'La Aldea', W * .5, H * .39, W * .155, W, q, 1.5, .8);
  escribe(c, 'Mágica', W * .5, H * .485, W * .185, W, q, 2.2, .8);
  linea(c, 'Crea tu propia historia mágica', W * .5, H * .555, W * .05, W, paso(q, 3.1, 3.7), '#fff3d6');
  const b = paso(q, 3.6, 4.2); if (b > 0) {
    c.save(); c.globalAlpha = a * b; const by = H * .905, bh = H * .05; c.fillStyle = 'rgba(40,14,80,.88)'; c.strokeStyle = '#ffd95e'; c.lineWidth = W * .005; c.shadowColor = '#ffc94d'; c.shadowBlur = W * .03; c.beginPath(); c.roundRect(W * .05, by - bh / 2, W * .9, bh, bh / 2); c.fill(); c.stroke(); c.restore();
    linea(c, LEON.enlace, W * .5, by + W * .015, W * .047, W, b, '#ffe9a6');
  }
  c.restore();
}
// Contorno de la boca en el segundo t. LEON.boca: medidas por cuadro de cada escena (720x1280, 24 fps)
function contorno(id, t) {
  const v = LEON.cuadro(id, t), n = v * 24, b = Object.entries(LEON.boca).find(([k, x]) => k[0] === id && n >= x.i0 - .5 && n <= x.i0 + x.q.length - .5); if (!b) return null;
  const p = b[1], a = lim(n - p.i0, 0, p.q.length - 1), i = Math.floor(a), f = a - i, A = p.q[i], B = p.q[Math.min(i + 1, p.q.length - 1)];
  let fuerza = 1; if (id === '5' && p.i0 < 10) fuerza = 1 - paso(v, 1.5, 1.9); if (p.i0 > 10) fuerza = paso(n, p.i0, p.i0 + 8);
  return { q: A.map((x, k) => x + (B[k] - x) * f), w: p.w, fuerza };
}
const volumenEn = (l, k) => { const g = Math.floor(k); return (l[g] || 0) * (1 - k + g) + (l[g + 1] || 0) * (k - g); };
// Abre o cierra la boca segun el volumen (0..1)
function mueveBoca(c, m, W, H, b, vol) {
  if (!b) return; const [cx, hw0, a2, a1, a0, z2, z1, z0] = b.q, w = b.w, hw = Math.max(hw0 * 1.12, w * .55);
  const h = z0 - a0, meta = w * (.05 + .42 * vol), d0 = (meta - h) * b.fuerza; if (Math.abs(d0) < .6) return;
  const vw = m.videoWidth || m.width, vh = m.videoHeight || m.height, e = Math.max(W / vw, H / vh), ox = (W - vw * e) / 2, oy = (H - vh * e) / 2, S = vw / 720, E = e * S, baja = w * 1.25, ancho = hw * 1.75, paso1 = 2;
  for (let x = Math.ceil(cx - ancho); x < cx + ancho; x += paso1) {
    if (x < 0 || x > 718) continue; const u = (x - cx) / hw, uu = lim(u, -1, 1), r = Math.abs(x - cx) / ancho, perfil = Math.pow(Math.cos(r * Math.PI / 2), 1.6); if (perfil < .01) continue;
    let yt = a2 * uu * uu + a1 * uu + a0, yb = z2 * uu * uu + z1 * uu + z0; if (yb < yt + 2) yb = yt + 2;
    const hh = yb - yt, dentro = Math.max(0, 1 - Math.abs(u)), d = Math.max(d0 * perfil, -hh * .88), X = ox + x * E, Aw = paso1 * E + .6;
    const y0 = yt, y1 = yb, y2 = yb + baja;
    // menton: se corre con la boca y se acomoda hacia el cuello
    c.drawImage(m, x * S, y1 * S, paso1 * S, (y2 - y1) * S, X, oy + (y1 + d) * E, Aw, (y2 - y1 - d) * E);
    c.drawImage(m, x * S, y0 * S, paso1 * S, hh * S, X, oy + y0 * E, Aw, (hh + d) * E + .6);
    // boca casi cerrada que se abre: interior oscuro con lengua
    if (d > 0 && dentro > 0) { const o = lim(1 - hh / (w * .13)) * lim(d / (w * .05)); if (o > 0) { const yy = oy + (y0 + hh * .35) * E, al = (d + hh * .3) * E, gr = c.createLinearGradient(0, yy, 0, yy + al); gr.addColorStop(0, '#2a0709'); gr.addColorStop(.5, '#5a1518'); gr.addColorStop(.8, '#b4474e'); gr.addColorStop(1, '#5a1a1c'); const ga = c.globalAlpha; c.globalAlpha = ga * o * lim(dentro * 5); c.fillStyle = gr; c.fillRect(X, yy, Aw, al); c.globalAlpha = ga; } }
  }
}
// Escenas del leoncito sin textos. Con esto se arma base.mp4
function pintaEscenas(c, W, H, t, medios) {
  LEON.escenas.forEach(([id, a, b]) => {
    if (t < a - .01 || t > b + .8) return; const m = medios[id]; if (!m) return;
    c.save(); c.globalAlpha = a ? paso(t, a, a + .35) : 1; cubre(c, m, W, H);
    if (LEON.boca && !LEON.ventanas.some(v => t >= v[0] && t <= v[1])) mueveBoca(c, m, W, H, contorno(id, t), volumenEn(LEON.volumen, t * 24)); c.restore();
  });
}
// medios: {base: video, cuadro: segundo que muestra el video, fondo: imagen, lienzo: canvas de 720x1280, bocas, volNombre}
// d: {nombre, edad, foto, fecha, hora, lugar, direccion, pie}
function pintaLeon(c, W, H, t, medios, d) {
  c.globalAlpha = 1; c.fillStyle = '#1b0f33'; c.fillRect(0, 0, W, H);
  if (t < LEON.datos + 1 && medios.base) {
    const i = LEON.ventanas.findIndex(v => t >= v[0] && t <= v[1]), s = medios.cuadro ?? t; let m = medios.base;
    if (i >= 0) { medios.lienzo.getContext('2d').drawImage(m, 0, 0, 720, 1280); m = medios.lienzo; }
    cubre(c, m, W, H); if (i >= 0) { const l = medios.bocas[i], b = l[Math.round(lim((s - LEON.ventanas[i][0]) * 24, 0, l.length - 1))]; mueveBoca(c, m, W, H, b && { q: b.slice(1), w: b[0], fuerza: 1 }, medios.volNombre ? volumenEn(medios.volNombre, (t - LEON.nombre[i] - .15) * 24) : 0); }
  }
  if (t < LEON.datos + 1) luciernagas(c, W, H, t, 14, .45);
  const so = (t - LEON.sol) / 1.1; if (so > 0 && so < 1) estrella(c, W * .555, H * .305, W * .085 * Math.sin(so * Math.PI), .9 * Math.sin(so * Math.PI));
  escribe(c, '¿' + d.nombre + '?', W / 2, H * .90, W * .17, W, t, LEON.nombre[0], .9, 'Swash', 14.4);
  fotoCielo(c, d.foto, W, H, t, LEON.foto, 26.2);
  if (d.edad) { escribe(c, String(d.edad), W * .79, H * .565, W * .27, W, t, LEON.edad, .5, 'Swash', 26.2); linea(c, +d.edad === 1 ? 'añito' : 'años', W * .79, H * .622, W * .065, W, paso(t, 24.6, 25) * (1 - paso(t, 25.7, 26.2)), '#ffe9a6'); }
  // rugido: onda de luz
  const r = (t - LEON.rugido) / 1.8; if (r > 0 && r < 1) { for (let k = 0; k < 3; k++) { const u = r - k * .14; if (u > 0) { c.save(); c.globalAlpha = (1 - u) * .7; c.strokeStyle = '#ffe08a'; c.lineWidth = W * .02 * (1 - u); c.beginPath(); c.arc(W * .58, H * .27, u * W * 1.1, 0, 7); c.stroke(); c.restore(); } } }
  if (t < LEON.datos + .6) escribe(c, '¡' + d.nombre + '!', W / 2, H * .915, W * .19, W, t, LEON.nombre[1], .7, 'Swash', LEON.datos + .6);
  // invitación
  const v = paso(t, LEON.datos, LEON.datos + .9);
  if (v > 0 && t < LEON.cierre + .9) {
    c.save(); c.globalAlpha = v; cubre(c, medios.fondo, W, H);
    c.fillStyle = 'rgba(38,12,66,.52)'; c.fillRect(0, 0, W, H); luciernagas(c, W, H, t, 34, .9);
    const i = LEON.datos, x = W / 2;
    linea(c, 'Estás invitado al cumpleaños de', x, H * .20, W * .055, W, paso(t, i + .8, i + 1.4), '#fff3d6');
    escribe(c, d.nombre, x, H * .31, W * .20, W, t, i + 1.2, .9);
    linea(c, d.fecha, x, H * .44, W * .075, W, paso(t, i + 2.2, i + 2.8), '#ffe08a'); linea(c, d.hora, x, H * .495, W * .065, W, paso(t, i + 2.7, i + 3.3));
    linea(c, d.lugar, x, H * .60, W * .075, W, paso(t, i + 3.3, i + 3.9), '#ffe08a'); linea(c, d.direccion, x, H * .65, W * .05, W, paso(t, i + 3.7, i + 4.3));
    escribe(c, '¡Te esperamos!', x, H * .79, W * .12, W, t, i + 4.5, .9);
    if (d.pie) linea(c, d.pie, x, H * .885, W * .046, W, paso(t, i + 5.2, i + 5.8), '#ffe9a6'); c.restore();
  }
  cierre(c, W, H, t, LEON.cierre);
  const n = Math.max(1 - paso(t, 0, .8), paso(t, LEON.total - .5, LEON.total)); if (n > 0) { c.globalAlpha = n; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
