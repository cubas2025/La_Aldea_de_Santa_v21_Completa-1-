// Plantilla K-Pop. Usa las piezas de dibujo de leoncito/leoncito.js (se carga antes).
// base.mp4 trae el baile; los letreros de neon van siempre encima de las zonas que se limpiaron.
const KPOP = { total: 36, baile: 4.95, foto: 11.55, datos: 21.6, cierre: 30.2, nombre: [], ventanas: [], pulso: 60 / 123 };
const ROSA = '255,70,190', CELESTE = '70,215,255', LILA = '176,110,255';
const golpe = t => Math.exp(-4.5 * ((t / KPOP.pulso) % 1)); // 1 en cada golpe de la musica

// Letrero encendido: parpadea al prender y brilla con la musica
function neon(c, texto, x, y, tam, W, t, ini, { tono = ROSA, letra = 'Fiesta', peso = '', fin = 1e9, ancho = .84, claro = '#fff' } = {}) {
  if (!texto || t < ini || t > fin) return; const q = t - ini, chispa = q < .55 ? (Math.sin(q * 60) > -.2 ? .35 + q * 1.2 : .12) : 1;
  c.save(); c.globalAlpha *= lim(chispa) * (1 - paso(t, fin - .25, fin)); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  c.font = `${peso} ${tam}px ${letra}`; const w = c.measureText(texto).width; if (w > W * ancho) { tam *= W * ancho / w; c.font = `${peso} ${tam}px ${letra}`; }
  const s = 1 + .16 * Math.exp(-q * 7) + .012 * golpe(t); c.translate(x, y); c.scale(s, s);
  c.lineWidth = tam * .2; c.strokeStyle = 'rgba(24,4,52,.92)'; c.strokeText(texto, 0, 0);
  c.shadowColor = `rgba(${tono},1)`; c.shadowBlur = tam * (.32 + .22 * golpe(t)); c.lineWidth = tam * .085; c.strokeStyle = `rgb(${tono})`; c.strokeText(texto, 0, 0); c.strokeText(texto, 0, 0);
  c.shadowBlur = 0; c.fillStyle = claro; c.fillText(texto, 0, 0); c.restore();
}
// Tablero oscuro con doble tubo de neon
function tablero(c, x, y, w, h, W, t, a = 1, t1 = ROSA, t2 = CELESTE) {
  c.save(); c.globalAlpha *= a; const r = W * .035, X = x - w / 2, Y = y - h / 2; const g = c.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, 'rgba(38,10,82,.965)'); g.addColorStop(1, 'rgba(16,5,46,.965)');
  c.fillStyle = g; c.beginPath(); c.roundRect(X, Y, w, h, r); c.fill();
  [[0, t1, .009], [W * .014, t2, .004]].forEach(([m, col, gr]) => { c.shadowColor = `rgb(${col})`; c.shadowBlur = W * (.02 + .02 * golpe(t)); c.strokeStyle = `rgb(${col})`; c.lineWidth = W * gr; c.beginPath(); c.roundRect(X + m, Y + m, w - 2 * m, h - 2 * m, Math.max(2, r - m)); c.stroke(); });
  c.restore();
}
function estrellaNeon(c, x, y, r, giro, tono, a) {
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(giro); c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 - Math.PI / 2, s = i % 2 ? r * .46 : r; c.lineTo(Math.cos(q) * s, Math.sin(q) * s); } c.closePath();
  c.fillStyle = 'rgba(30,8,66,.95)'; c.fill(); c.lineJoin = 'round'; c.shadowColor = `rgb(${tono})`; c.shadowBlur = r * .7; c.strokeStyle = `rgb(${tono})`; c.lineWidth = r * .2; c.stroke(); c.shadowBlur = 0; c.strokeStyle = '#fff'; c.lineWidth = r * .06; c.stroke(); c.restore();
}
// Pantalla gigante del concierto: se enciende con un destello y la foto se acerca despacio
function pantalla(c, foto, W, H, t, ini, fin, cx = .5, cy = .215, w = W * .5, h = W * .5) {
  if (t < ini || t > fin) return; const q = t - ini, baja = 1 - Math.pow(1 - lim(q / .7), 3), ver = paso(t, ini + .75, ini + 1.15), x = cx * W, y = cy * H - (1 - baja) * (cy * H + h * .7), X = x - w / 2, Y = y - h / 2, r = w * .06, m = w * .045;
  c.save(); c.globalAlpha *= 1 - paso(t, fin - .3, fin);
  c.strokeStyle = 'rgba(20,10,40,.9)'; c.lineWidth = w * .014; [-.34, .34].forEach(k => { c.beginPath(); c.moveTo(x + k * w, -5); c.lineTo(x + k * w, Y); c.stroke(); }); // cables
  brillo(c, x, y, Math.max(w, h) * .95, .30 * ver + .12 * ver * golpe(t), LILA);
  c.fillStyle = '#150730'; c.beginPath(); c.roundRect(X - m, Y - m, w + 2 * m, h + 2 * m, r + m); c.fill();
  c.save(); c.beginPath(); c.roundRect(X, Y, w, h, r); c.clip(); c.fillStyle = '#0a0418'; c.fillRect(X, Y, w, h);
  if (foto && ver > 0) {
    c.globalAlpha *= ver; const fw = foto.naturalWidth || foto.width, fh = foto.naturalHeight || foto.height, e = Math.max(w / fw, h / fh) * (1.01 + .07 * paso(t, ini + .8, ini + 7)), sx = w - fw * e, sy = h - fh * e; c.drawImage(foto, X + sx / 2, Y + sy * .36, fw * e, fh * e);
    const b = (q * .28) % 1.6 - .3, g = c.createLinearGradient(X + w * b, Y, X + w * (b + .28), Y + h * .22); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.20)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(X, Y, w, h); // reflejo
    const o = c.createLinearGradient(0, Y + h * .78, 0, Y + h); o.addColorStop(0, 'rgba(60,8,90,0)'); o.addColorStop(1, 'rgba(60,8,90,.45)'); c.fillStyle = o; c.fillRect(X, Y, w, h);
  }
  const fl = (q - .7) / .5; if (fl > 0 && fl < 1) { c.globalAlpha = 1 - fl; c.fillStyle = '#fff'; const al = h * Math.min(1, fl * 5 + .02); c.fillRect(X, y - al / 2, w, al); } c.restore();
  // tubos de neon y focos que corren por el borde
  [[m * .5, ROSA, .012], [-w * .006, CELESTE, .005]].forEach(([k, col, gr]) => { c.shadowColor = `rgb(${col})`; c.shadowBlur = w * (.03 + .035 * golpe(t)); c.strokeStyle = `rgb(${col})`; c.lineWidth = w * gr; c.beginPath(); c.roundRect(X - k, Y - k, w + 2 * k, h + 2 * k, r + k); c.stroke(); }); c.shadowBlur = 0;
  const per = 2 * (w + h), n = Math.round(per / (w * .075)), M = m * .98; for (let i = 0; i < n; i++) { let p = i / n * per, a, b; if (p < w) { a = X + p; b = Y - M; } else if ((p -= w) < h) { a = X + w + M; b = Y + p; } else if ((p -= h) < w) { a = X + w - p; b = Y + h + M; } else { a = X - M; b = Y + h - (p - w); } const on = (i - Math.floor(t / KPOP.pulso * 2)) % 3 === 0; brillo(c, a, b, w * (on ? .038 : .016), on ? 1 : .55, i % 2 ? ROSA : CELESTE); }
  const giro = .16 * Math.sin(t * 1.6), s = 1 + .08 * golpe(t); estrellaNeon(c, X - m * .3, Y - m * .2, w * .115 * s, -.25 + giro, CELESTE, 1); estrellaNeon(c, X + w + m * .3, Y + h + m * .1, w * .13 * s, .3 - giro, ROSA, 1); estrellaNeon(c, X + w + m * .5, Y + m * .2, w * .07 * s, giro, LILA, 1);
  c.restore();
}
function confeti(c, W, H, t, n, a) {
  const col = ['#ff5cc6', '#5fe3ff', '#b98cff', '#ffe066', '#ffffff']; for (let i = 0; i < n; i++) { const v = .09 + azar(i) * .1, y = ((azar(i + 9) + t * v) % 1.1) - .05, x = azar(i + 30) + Math.sin(t * 1.3 + i * 2) * .04; c.save(); c.globalAlpha *= a; c.translate(x * W, y * H); c.rotate(t * 2 + i); c.scale(1, Math.cos(t * 4 + i)); c.fillStyle = col[i % 5]; c.fillRect(-W * .009, -W * .005, W * .018, W * .01); c.restore(); }
}
const anios = e => +e === 1 ? 'Cumple 1 añito' : `Cumple ${e} años`;
function pintaKpop(c, W, H, t, medios, d) {
  const P = KPOP, x = W / 2; c.globalAlpha = 1; c.fillStyle = '#14062e'; c.fillRect(0, 0, W, H);
  if (t < P.datos + 1 && medios.base) cubre(c, medios.base, W, H, 1 + .008 * golpe(t));
  if (t < P.baile + .02) { // 1. invitacion y baile
    neon(c, '¡Invitación!', x, H * .155, W * .21, W, t, .25, { tono: LILA });
    tablero(c, x, H * .747, W * .84, H * .128, W, t); neon(c, d.nombre, x, H * .772, W * .19, W, t, .9, { letra: 'Danza', peso: 700, ancho: .74, claro: '#ffe3f5' });
  } else if (t < P.foto) { // 2. la foto en la pantalla gigante
    const i = P.baile; confeti(c, W, H, t, 46, .95); pantalla(c, d.foto, W, H, t, i + .1, P.foto + .1, .5, .345, W * .70, H * .47);
    neon(c, d.nombre, x, H * .725, W * .23, W, t, i + 1.5, { letra: 'Danza', peso: 700, claro: '#ffe3f5' }); if (d.edad) neon(c, anios(d.edad), x, H * .825, W * .13, W, t, i + 2.4, { tono: CELESTE });
  } else if (t < P.datos) { // 3. los datos de la fiesta
    const i = P.foto; tablero(c, x, H * .272, W * .94, H * .205, W, t, 1, LILA, ROSA); neon(c, 'Acompáñanos a celebrar', x, H * .246, W * .125, W, t, i + .3, { tono: LILA }); neon(c, d.nombre + (d.edad ? ` · ${d.edad} ${+d.edad === 1 ? 'añito' : 'años'}` : ''), x, H * .332, W * .125, W, t, i + .9, { letra: 'Danza', peso: 700, claro: '#ffe3f5' });
    tablero(c, x, H * .832, W * .94, H * .292, W, t, 1, CELESTE, ROSA); const n = [d.fecha, d.hora, d.lugar, d.direccion], hay = n.filter(Boolean).length, y0 = H * (.832 + (hay > 3 ? -.066 : hay > 2 ? -.036 : -.005));
    neon(c, d.fecha, x, y0, W * .105, W, t, i + .5, { tono: CELESTE }); neon(c, d.hora, x, y0 + H * .066, W * .1, W, t, i + 1.4); let y = y0 + H * (d.hora ? .13 : .068); if (d.lugar) { neon(c, d.lugar, x, y, W * .08, W, t, i + 2.3, { tono: LILA }); y += H * .05; } linea(c, d.direccion, x, y, W * .05, W, paso(t, i + 3.1, i + 3.7), '#e8f8ff');
  }
  const v = paso(t, P.datos - .1, P.datos + .3); if (v > 0 && t < P.cierre + .9) { // 4. te esperamos
    const i = P.datos; c.save(); c.globalAlpha = v; cubre(c, medios.fondo, W, H, 1.01 + .008 * golpe(t)); c.fillStyle = 'rgba(24,6,60,.30)'; c.fillRect(0, 0, W, H); confeti(c, W, H, t, 60, 1);
    pantalla(c, d.foto, W, H, t, i + .3, P.cierre + .9, .5, .375, W * .58, H * .385); neon(c, '¡Te esperamos!', x, H * .115, W * .165, W, t, i + .3, { tono: LILA });
    neon(c, d.nombre, x, H * .685, W * .19, W, t, i + 1.3, { letra: 'Danza', peso: 700, claro: '#ffe3f5' }); neon(c, [d.fecha, d.hora].filter(Boolean).join(' · '), x, H * .757, W * .08, W, t, i + 2, { tono: CELESTE }); linea(c, d.lugar, x, H * .803, W * .058, W, paso(t, i + 2.5, i + 3));
    if (d.pie) linea(c, d.pie, x, H * .885, W * .046, W, paso(t, i + 3.2, i + 3.8), '#ffd6f2'); c.restore();
  }
  cierre(c, W, H, t, P.cierre);
  const n = Math.max(1 - paso(t, 0, .35), paso(t, P.total - .5, P.total)); if (n > 0) { c.globalAlpha = n; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
function tarjetaKpop(c, W, H, t, img, d) {
  const x = W / 2; c.globalAlpha = 1; cubre(c, img, W, H, 1.03 + .02 * Math.sin(t * .4)); c.fillStyle = 'rgba(24,6,60,.34)'; c.fillRect(0, 0, W, H); confeti(c, W, H, t, 40, .9);
  if (d.foto) pantalla(c, d.foto, W, H, t, 0, 1e9, .5, .305, W * .54, H * .35); neon(c, 'Estás invitado al cumple de', x, H * .075, W * .09, W, t, .3, { tono: LILA });
  neon(c, d.nombre, x, H * .585, W * .19, W, t, .7, { letra: 'Danza', peso: 700, claro: '#ffe3f5' }); tablero(c, x, H * .715, W * .92, H * .222, W, t, 1, CELESTE, ROSA);
  if (d.edad) neon(c, anios(d.edad), x, H * .652, W * .07, W, t, 1.3); neon(c, [d.fecha, d.hora].filter(Boolean).join(' · '), x, H * .703, W * .076, W, t, 1.7, { tono: CELESTE }); neon(c, d.lugar, x, H * .755, W * .07, W, t, 2.1, { tono: LILA }); linea(c, d.direccion, x, H * .795, W * .044, W, paso(t, 2.5, 3.1));
}
const PERSONAJE = { id: 'kpop', eng: KPOP, pinta: pintaKpop, tarjeta: tarjetaKpop, sinVoz: true, fuentes: ['40px Fiesta', '700 40px Danza'], notaFoto: 'Así se verá en la pantalla gigante. En el enlace va más liviana; en el video, en buena calidad.', quien: 'El video', emoji: '🎤', tono: '34,10,80',
  mensaje: 'Las estrellas del K-Pop tienen un mensaje para ti', trae: 'Tienes una invitación K-Pop', ver: { nombre: 2.5, foto: 9.5, datos: 18 } };
if (typeof module !== 'undefined') module.exports = KPOP;
