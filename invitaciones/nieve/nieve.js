// Plantilla Aventura de nieve, con Nieve, Alba, Copito y Lucero (personajes propios). Usa las piezas de dibujo de leoncito/leoncito.js (se carga antes).
// base.mp4 trae a los personajes y paisajes; letras, copos, escarcha y marco de la foto se dibujan aqui.
const NIEVE = { total: 50, nombreIni: 6, foto: 13.5, fiesta: 22, aventura: 30.5, datos: 35.5, cierre: 44.2, nombre: [], ventanas: [] };
const HIELO = '150,225,255', guardados = new Map();
const lienzoDe = (clave, w, h, dibuja) => { const k = `${clave}-${w}-${h}`; if (!guardados.has(k)) { const l = document.createElement('canvas'); l.width = w; l.height = h; dibuja(l.getContext('2d'), w, h); guardados.set(k, l); } return guardados.get(k); };

// Letras que se congelan una por una: cada una llega con un destello y queda con escarcha
function hielo(c, texto, x, y, tam, W, t, ini, dur, { letra = '700 {}px Burbuja', fin = 1e9, ancho = .86, blanco = false } = {}) {
  if (!texto || t < ini || t > fin) return; const pone = s => { c.font = letra.replace('{}', s); };
  c.save(); c.globalAlpha *= 1 - paso(t, fin - .5, fin); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; pone(tam);
  let w = c.measureText(texto).width; if (w > W * ancho) { tam *= W * ancho / w; pone(tam); w = c.measureText(texto).width; }
  const n = [...texto], x0 = x - w / 2, va = (t - ini) / dur * n.length; let previo = '';
  const g = c.createLinearGradient(0, -tam * .75, 0, tam * .1); if (blanco) { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e6f6ff'); } else { g.addColorStop(0, '#ffffff'); g.addColorStop(.42, '#d3f3ff'); g.addColorStop(.55, '#86d4fb'); g.addColorStop(1, '#c9efff'); }
  n.forEach((q, i) => {
    const px = x0 + c.measureText(previo).width; previo += q; const a = lim((va - i) / 2.2); if (a <= 0 || q === ' ') return; const m = c.measureText(q).width / 2;
    c.save(); c.globalAlpha *= a; c.translate(px + m, y - (1 - a) * tam * .25); const s = 1 + .35 * (1 - a); c.scale(s, s);
    c.shadowColor = `rgba(${blanco ? '10,25,70' : '60,170,255'},.95)`; c.shadowBlur = tam * (.22 + .5 * (1 - a)); c.lineWidth = tam * (blanco ? .06 : .13); c.strokeStyle = blanco ? 'rgba(12,28,78,.85)' : '#1b4f9c'; c.strokeText(q, -m, 0); c.shadowBlur = 0; c.fillStyle = g; c.fillText(q, -m, 0); c.restore();
    if (a < 1) destello(c, px + m, y - tam * .35, tam * .4 * (1 - a), 1 - a);
  });
  if (va > n.length + 2) for (let k = 0; k < 3; k++) { const f = (t * .45 + k / 3) % 1; destello(c, x0 + w * azar(k + Math.floor(t * .45 + k / 3) * 7), y - tam * (.1 + .6 * azar(k + 40)), tam * .2 * Math.sin(f * Math.PI), Math.sin(f * Math.PI)); }
  c.restore();
}
function destello(c, x, y, r, a) { // estrella celeste
  if (a <= 0 || r <= 0) return; brillo(c, x, y, r * 1.7, lim(a) * .6, HIELO); c.save(); c.globalAlpha *= lim(a); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, s = i % 2 ? r * .14 : r; c.lineTo(x + Math.cos(q) * s, y + Math.sin(q) * s); } c.fill(); c.restore();
}
function copo(c, x, y, r, giro, a) {
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(giro); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = Math.max(1, r * .11);
  for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r); [.45, .72].forEach(k => { c.moveTo(-r * .24, r * (k + .2)); c.lineTo(0, r * k); c.lineTo(r * .24, r * (k + .2)); }); c.stroke(); } c.restore();
}
function nevada(c, W, H, t, n, a = 1) {
  for (let i = 0; i < n; i++) { const cerca = azar(i + 5), v = .035 + cerca * .085, y = (azar(i) + t * v) % 1.08 - .04, x = ((azar(i + 80) + t * .008 * (1 + cerca) + Math.sin(t * .8 + i) * .018) % 1.04) - .02, r = W * (.0022 + cerca * .006);
    if (i % 9 === 0) copo(c, x * W, y * H, r * 3.4, t * .5 + i, a * .85); else { c.save(); c.globalAlpha *= a * (.45 + .5 * cerca); c.fillStyle = '#fff'; c.beginPath(); c.arc(x * W, y * H, r, 0, 7); c.fill(); c.restore(); } }
}
// Escarcha que crece desde las esquinas
function escarcha(c, W, H, a) {
  const l = lienzoDe('escarcha', W, H, (k, w, h) => {
    let s = 1; const al = () => azar(s++); k.lineCap = 'round';
    const rama = (x, y, ang, largo, g) => { if (largo < w * .008 || g < .3) return; const x2 = x + Math.cos(ang) * largo, y2 = y + Math.sin(ang) * largo; k.strokeStyle = `rgba(228,247,255,${.28 + g * .07})`; k.lineWidth = g; k.beginPath(); k.moveTo(x, y); k.lineTo(x2, y2); k.stroke(); for (let q = .25; q < 1; q += .19) { const px = x + (x2 - x) * q, py = y + (y2 - y) * q; rama(px, py, ang + .95, largo * .36 * (1.1 - q * .5), g * .6); rama(px, py, ang - .95, largo * .36 * (1.1 - q * .5), g * .6); } };
    [[0, 0, .785], [w, 0, 2.356], [0, h, -.785], [w, h, -2.356]].forEach(([x, y, d]) => { const g = k.createRadialGradient(x, y, 0, x, y, w * .4); g.addColorStop(0, 'rgba(225,245,255,.62)'); g.addColorStop(1, 'rgba(225,245,255,0)'); k.fillStyle = g; k.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) rama(x, y, d + (i - 4) * .19, w * (.17 + al() * .17), w * .0045); });
    for (let i = 0; i < 26; i++) { const iz = i % 2, y = h * al(); rama(iz ? 0 : w, y, (iz ? 0 : Math.PI) + (al() - .5) * .9, w * (.04 + al() * .07), w * .003); }
  }); c.save(); c.globalAlpha *= a; c.drawImage(l, 0, 0); c.restore();
}
// Marco redondo de nieve: los copos se juntan, el aro se forma y dentro aparece la foto
function marcoNieve(c, foto, W, H, t, ini, fin, cy = .36, radio = .33) {
  if (t < ini || t > fin) return; const x = W / 2, y = cy * H + Math.sin(t * 1.2) * H * .003, r = W * radio, f = lim((t - ini) / 1.4), ver = paso(t, ini + 1.1, ini + 2);
  c.save(); c.globalAlpha *= 1 - paso(t, fin - .5, fin); brillo(c, x, y, r * 1.9, .42 * f, HIELO);
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = `rgba(18,46,104,${.85 * f})`; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  if (foto && ver > 0) { c.globalAlpha *= ver; const w = foto.naturalWidth || foto.width, h = foto.naturalHeight || foto.height, e = Math.max(2 * r / w, 2 * r / h) * (1.02 + .07 * paso(t, ini + 1, ini + 8)); c.drawImage(foto, x - w * e / 2, y - r + (2 * r - h * e) * .36, w * e, h * e); }
  else if (!foto) copo(c, x, y, r * .6 * f, t * .2, .8);
  const s = c.createRadialGradient(x, y, r * .72, x, y, r); s.addColorStop(0, 'rgba(190,232,255,0)'); s.addColorStop(1, 'rgba(205,238,255,.6)'); c.fillStyle = s; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
  const T = Math.ceil(r * 2.7), aro = lienzoDe('aro', T, T, (k, w) => { // bolitas de nieve con su sombra
    const o = w / 2, R = w / 2.7; for (let i = 0; i < 420; i++) { const q = i * 2.39996, d = R * (1.06 + (azar(i + 3) - .5) * .13 + .035 * Math.sin(q * 5)), b = R * (.055 + azar(i + 900) * .06) * (1 + .3 * Math.sin(q)), px = o + Math.cos(q) * d, py = o + Math.sin(q) * d, g = k.createRadialGradient(px - b * .3, py - b * .45, b * .1, px, py, b); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, 'rgba(238,249,255,.95)'); g.addColorStop(1, 'rgba(160,205,240,0)'); k.fillStyle = g; k.beginPath(); k.arc(px, py, b, 0, 7); k.fill(); }
  }); c.save(); c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 1.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); c.closePath(); c.clip(); c.drawImage(aro, x - T / 2, y - T / 2); c.restore();
  if (f < 1) { const q = -Math.PI / 2 + Math.PI * 2 * f; destello(c, x + Math.cos(q) * r * 1.06, y + Math.sin(q) * r * 1.06, W * .09, 1); }
  for (let i = 0; i < 9; i++) { const q = i * .7 + .3, z = Math.max(0, Math.sin(t * 1.7 + i * 2.1)); destello(c, x + Math.cos(q) * r * 1.08, y + Math.sin(q) * r * 1.08, W * .032 * z, z * f); } c.restore();
}
const cumple = e => `${e} ${+e === 1 ? 'AÑITO' : 'AÑOS'}`, CZ = '700 {}px Cinzel', enGrande = s => (s || '').toLocaleUpperCase('es');
const velo = (c, W, H, y0, y1, a) => { if (a <= 0) return; const g = c.createLinearGradient(0, H * y0, 0, H * y1); g.addColorStop(0, 'rgba(8,18,58,0)'); g.addColorStop(.3, `rgba(8,18,58,${a})`); g.addColorStop(.7, `rgba(8,18,58,${a})`); g.addColorStop(1, 'rgba(8,18,58,0)'); c.fillStyle = g; c.fillRect(0, H * y0, W, H * (y1 - y0)); };

function pintaNieve(c, W, H, t, medios, d) {
  const N = NIEVE, x = W / 2; c.globalAlpha = 1; c.fillStyle = '#081238'; c.fillRect(0, 0, W, H);
  if (t < N.datos + 1 && medios.base) cubre(c, medios.base, W, H);
  // 1. entrada
  brillo(c, x, H * .62, W * .7, .4 * paso(t, .6, 2) * (1 - paso(t, 4.5, 6)), '255,214,170');
  hielo(c, 'Tienes una', x, H * .13, W * .085, W, t, 1, .9, { letra: CZ, blanco: true, fin: 5.7 }); hielo(c, 'INVITACIÓN', x, H * .22, W * .165, W, t, 1.8, 1.3, { fin: 5.7 });
  // 2. nombre y edad
  velo(c, W, H, .02, .46, .35 * paso(t, 5.9, 6.7) * (1 - paso(t, 12.9, 13.5)));
  hielo(c, enGrande(d.nombre), x, H * .19, W * .2, W, t, 6.3, 1.5, { fin: 13.3 }); if (d.edad) { hielo(c, 'cumple', x, H * .255, W * .085, W, t, 8, .6, { letra: CZ, blanco: true, fin: 13.3 }); hielo(c, cumple(d.edad), x, H * .345, W * .16, W, t, 8.7, 1, { fin: 13.3 }); }
  // 3. la foto
  marcoNieve(c, d.foto, W, H, t, N.foto, N.fiesta, .232, .29); velo(c, W, H, .70, 1.06, .55 * paso(t, N.foto + 1.6, N.foto + 2.4) * (1 - paso(t, N.fiesta - .5, N.fiesta))); hielo(c, enGrande(d.nombre), x, H * .86, W * .17, W, t, N.foto + 2, 1.2, { fin: N.fiesta }); if (d.edad) hielo(c, cumple(d.edad), x, H * .925, W * .09, W, t, N.foto + 3.3, .7, { letra: CZ, blanco: true, fin: N.fiesta });
  // 4. la fiesta
  const f = N.fiesta, F = N.aventura; velo(c, W, H, -.04, .46, .5 * paso(t, f, f + .8) * (1 - paso(t, F - .5, F)));
  if (d.fecha || d.hora) { hielo(c, 'Te esperamos el', x, H * .085, W * .078, W, t, f + .4, .9, { letra: CZ, blanco: true, fin: F }); hielo(c, enGrande(d.fecha), x, H * .143, W * .1, W, t, f + 1.3, 1.1, { fin: F }); hielo(c, d.hora ? `a las ${d.hora}` : '', x, H * .196, W * .078, W, t, f + 2.4, .8, { letra: CZ, blanco: true, fin: F }); }
  if (d.lugar || d.direccion) { hielo(c, 'en', x, H * .247, W * .065, W, t, f + 3.3, .3, { letra: CZ, blanco: true, fin: F }); hielo(c, enGrande(d.lugar), x, H * .303, W * .1, W, t, f + 3.6, 1, { fin: F }); hielo(c, d.direccion, x, H * .348, W * .055, W, t, f + 4.6, .9, { letra: '600 {}px Burbuja', blanco: true, fin: F }); }
  // 5. la aventura
  const A = N.datos + .2; hielo(c, 'La pasaremos increíble', x, H * .19, W * .075, W, t, F + .4, 1, { letra: CZ, blanco: true, fin: A }); hielo(c, 'en una aventura', x, H * .245, W * .075, W, t, F + 1.4, .8, { letra: CZ, blanco: true, fin: A }); hielo(c, 'DE NIEVE', x, H * .34, W * .19, W, t, F + 2.2, .9, { fin: A });
  // 6. te espero (los botones van abajo)
  const v = paso(t, N.datos - .1, N.datos + .7), i = N.datos; if (v > 0 && t < N.cierre + .9) {
    c.save(); c.globalAlpha = v; cubre(c, medios.fondo, W, H, 1.05, 0, .025); velo(c, W, H, .66, 1.12, .74); velo(c, W, H, -.12, .3, .35); hielo(c, '¡TE ESPERO!', x, H * .072, W * .125, W, t, i + .6, .9); hielo(c, 'No faltes', x, H * .108, W * .055, W, t, i + 1.5, .6, { letra: CZ, blanco: true });
    marcoNieve(c, d.foto, W, H, t, i + .3, N.cierre + .9, .228, .17); hielo(c, enGrande(d.nombre), x, H * .768, W * .13, W, t, i + 2, .9); hielo(c, [d.fecha, d.hora].filter(Boolean).join(' · '), x, H * .806, W * .06, W, t, i + 2.9, .9, { letra: '600 {}px Burbuja', blanco: true }); hielo(c, d.lugar, x, H * .84, W * .056, W, t, i + 3.6, .7, { letra: '600 {}px Burbuja', blanco: true });
    if (d.pie) linea(c, d.pie, x, H * .872, W * .044, W, paso(t, i + 4, i + 4.6), '#dff4ff'); c.restore();
  }
  const fuera = 1 - paso(t, N.cierre, N.cierre + .8); if (fuera > 0) { nevada(c, W, H, t, 130, fuera); escarcha(c, W, H, fuera * paso(t, .2, 2)); }
  cierre(c, W, H, t, N.cierre);
  const n = Math.max(1 - paso(t, 0, .7), paso(t, N.total - .6, N.total)); if (n > 0) { c.globalAlpha = n; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
function tarjetaNieve(c, W, H, t, img, d) {
  const x = W / 2; c.globalAlpha = 1; cubre(c, img, W, H, 1.06 + .01 * Math.sin(t * .4), 0, .025); velo(c, W, H, .64, 1.12, .8); velo(c, W, H, -.12, .3, .35);
  hielo(c, 'Estás invitado al cumple de', x, H * .06, W * .058, W, t, .2, .8, { letra: CZ, blanco: true }); hielo(c, enGrande(d.nombre), x, H * .12, W * .125, W, t, .9, .9); if (d.foto) marcoNieve(c, d.foto, W, H, t, .2, 1e9, .238, .165);
  if (d.edad) hielo(c, cumple(d.edad), x, H * .74, W * .08, W, t, 1.6, .6); hielo(c, [d.fecha, d.hora].filter(Boolean).join(' · '), x, H * .777, W * .06, W, t, 2, .8, { letra: '700 {}px Burbuja', blanco: true }); hielo(c, enGrande(d.lugar), x, H * .814, W * .062, W, t, 2.5, .7); hielo(c, d.direccion, x, H * .84, W * .042, W, t, 3, .7, { letra: '600 {}px Burbuja', blanco: true });
  nevada(c, W, H, t, 90); escarcha(c, W, H, 1);
}
const PERSONAJE = { id: 'nieve', eng: NIEVE, pinta: pintaNieve, tarjeta: tarjetaNieve, sinVoz: true, fuentes: ['700 40px Cinzel', '700 40px Burbuja'], notaNombre: 'Sale escrito en letras de hielo.', notaFoto: 'Así se verá dentro del marco de nieve. En el enlace va más liviana; en el video, en buena calidad.', quien: 'El video', emoji: '❄️', tono: '10,24,72',
  mensaje: 'La nieve trae un mensaje para ti', trae: 'Tienes una invitación', ver: { nombre: 11, foto: 19, datos: 29 } };
if (typeof module !== 'undefined') module.exports = NIEVE;
