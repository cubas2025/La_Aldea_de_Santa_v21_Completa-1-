// Plantilla Energia: trabaja encima del video del usuario (base.mp4 = explosion, fuego, marco y fondo rojo, sin personajes ni logo).
const ENERGIA = { total: 34, panel: 6, datos: 19.5, cierre: 28, nombre: [], ventanas: [] };
const FZ = 'Fiesta', cumpleE = e => +e === 1 ? 'AÑITO' : 'AÑOS', altaE = s => (s || '').toLocaleUpperCase('es');
// Texto que cae con golpe, con borde grueso como en el video original
function golpea(c, texto, x, y, tam, W, t, ini, { color = '#111', borde = '#fff', fin = 1e9, ancho = .74, letra = FZ, peso = '' } = {}) {
  if (!texto || t < ini || t > fin) return; const a = lim((t - ini) / .28), s = 1 + 1.1 * (1 - a) * (1 - a) + .06 * Math.sin(lim((t - ini - .28) / .3) * Math.PI);
  c.save(); c.globalAlpha *= a * (1 - paso(t, fin - .3, fin)); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.font = `${peso} ${tam}px ${letra}`;
  const w = c.measureText(texto).width; if (w > W * ancho) { tam *= W * ancho / w; c.font = `${peso} ${tam}px ${letra}`; }
  c.translate(x, y - tam * .35); c.scale(s, s); if (borde) { c.lineWidth = tam * .2; c.strokeStyle = borde; c.strokeText(texto, 0, tam * .35); } c.fillStyle = color; c.fillText(texto, 0, tam * .35); c.restore();
}
function rayoE(c, x1, y1, x2, y2, W, semilla, a) {
  c.save(); c.globalAlpha *= a; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x1, y1); for (let i = 1; i < 8; i++) { const q = i / 8; c.lineTo(x1 + (x2 - x1) * q + (azar(semilla + i) - .5) * W * .13, y1 + (y2 - y1) * q + (azar(semilla + i + 50) - .5) * W * .05); } c.lineTo(x2, y2);
  c.shadowColor = '#5fd8ff'; c.shadowBlur = W * .04; c.strokeStyle = '#8fe6ff'; c.lineWidth = W * .014; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = W * .006; c.stroke(); c.restore();
}
// La foto del cliente rodeada de llamas de energia
function fotoEnergia(c, foto, x, y, r, W, t, ini) {
  if (t < ini) return; const a = lim((t - ini) / .35), s = 1 + .8 * (1 - a) * (1 - a); c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s); brillo(c, 0, 0, r * 2.1, .75, '255,230,90');
  [[1.42, '#ffb300', 0], [1.28, '#ffe14a', 2], [1.15, '#fffbd0', 4]].forEach(([k, col, f]) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 72; i++) { const q = i / 72 * Math.PI * 2, sube = Math.max(0, -Math.sin(q)), p = i % 2 ? 1.02 : k + .10 * Math.sin(t * 13 + i * 2.7 + f) + sube * .22; c.lineTo(Math.cos(q) * r * p, Math.sin(q) * r * p); } c.fill(); });
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.fillStyle = '#f4a70c'; c.fillRect(-r, -r, 2 * r, 2 * r);
  if (foto) { const w = foto.naturalWidth || foto.width, h = foto.naturalHeight || foto.height, e = Math.max(2 * r / w, 2 * r / h) * (1.02 + .05 * paso(t, ini, ini + 6)); c.drawImage(foto, -w * e / 2, -r + (2 * r - h * e) * .36, w * e, h * e); } else estrella(c, 0, 0, r * .7, 1); c.restore();
  c.lineWidth = r * .06; c.strokeStyle = '#fff'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.restore();
}
function chispasE(c, W, H, t, n, col) { for (let i = 0; i < n; i++) { const y = 1 - ((azar(i) + t * (.12 + azar(i + 7) * .25)) % 1); c.save(); c.globalAlpha *= .8 * Math.sin(y * Math.PI); c.fillStyle = col; c.translate(azar(i + 40) * W, y * H); c.rotate(.78); const r = W * (.004 + azar(i + 90) * .008); c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); } }
function lineasE(c, W, H, t) { c.save(); c.strokeStyle = '#fff'; for (let i = 0; i < 12; i++) { const q = (azar(i) + t * (1.1 + azar(i + 5))) % 1.6 - .3, y = azar(i + 20) * 1.1; c.globalAlpha = .55; c.lineWidth = W * (.002 + azar(i + 60) * .003); c.beginPath(); c.moveTo(q * W, (y + q * .3 - .1) * H); c.lineTo((q + .35) * W, (y + q * .3 + .005) * H); c.stroke(); } c.restore(); }
function pintaEnergia(c, W, H, t, medios, d) {
  const E = ENERGIA, x = W / 2; c.globalAlpha = 1; c.fillStyle = '#e2b233'; c.fillRect(0, 0, W, H);
  const tiembla = [.95, 6.0, 19.5].reduce((s, g) => s + (t > g && t < g + .45 ? 1 - (t - g) / .45 : 0), 0) * W * .012; c.save(); c.translate(Math.sin(t * 90) * tiembla, Math.cos(t * 77) * tiembla);
  if (t < E.datos + 1 && medios.base) cubre(c, medios.base, W, H, 1.03);
  if (t < E.panel) { // 1. explosion
    if (t > .75 && t < 1.15) rayoE(c, x, -10, x, H * .5, W, Math.floor(t * 20), 1); chispasE(c, W, H, t, 40, '#fff6a8'); fotoEnergia(c, d.foto, x, H * .52, W * .30, W, t, 1);
    if (t > 1.6 && Math.sin(t * 7) > .55) { const k = Math.floor(t * 9); rayoE(c, W * .14, H * .3, W * .2, H * .72, W, k, .9); rayoE(c, W * .86, H * .34, W * .8, H * .7, W, k + 9, .9); }
    golpea(c, 'INVITACIÓN', x, H * .20, W * .19, W, t, 1.9, { ancho: .86 }); golpea(c, altaE(d.nombre), x, H * .87, W * .21, W, t, 2.7, { color: '#c4161c', ancho: .86 });
  } else if (t < E.datos) { // 2. tarjeta, en el mismo orden del video
    const i = E.panel + 1.3, o = { borde: null, ancho: .7, fin: E.datos }, azul = '#13257f', rojo = '#c4161c';
    golpea(c, 'LLEGÓ EL GRAN DÍA DE', x, H * .195, W * .062, W, t, i, { ...o }); golpea(c, altaE(d.nombre), x, H * .268, W * .14, W, t, i + .6, { ...o, color: rojo });
    if (d.edad) { golpea(c, 'ESTÁ CUMPLIENDO', x, H * .318, W * .055, W, t, i + 1.3, o); golpea(c, String(d.edad), x, H * .435, W * .24, W, t, i + 1.8, { ...o, color: azul }); golpea(c, cumpleE(d.edad), x, H * .48, W * .08, W, t, i + 2.2, o); }
    if (d.fecha) { golpea(c, 'ACOMPÁÑANOS A CELEBRARLO EL DÍA', x, H * .54, W * .05, W, t, i + 3, { ...o, color: azul }); golpea(c, altaE(d.fecha), x, H * .605, W * .105, W, t, i + 3.6, { ...o, color: '#e2410b' }); }
    const p = paso(t, i + 4.4, i + 4.9); if (p > 0 && (d.lugar || d.hora)) { c.save(); c.setLineDash([W * .008, W * .008]); c.strokeStyle = '#222'; c.lineWidth = W * .004; c.beginPath(); c.moveTo(x - W * .27 * p, H * .635); c.lineTo(x + W * .27 * p, H * .635); c.stroke(); c.restore(); }
    golpea(c, d.lugar, x, H * .69, W * .078, W, t, i + 4.7, o); golpea(c, d.direccion, x, H * .73, W * .043, W, t, i + 5.4, { ...o, color: azul, letra: 'Burbuja', peso: 700 }); golpea(c, d.hora, x, H * .80, W * .1, W, t, i + 6, { ...o, color: '#e2410b' });
    for (let k = 0; k < 4; k++) { const z = paso(t, i + k * .15, i + k * .15 + .3); estrella(c, W * (k % 2 ? .92 : .08), H * (k < 2 ? .06 : .94), W * .065 * z * (1 + .15 * Math.sin(t * 5 + k)), z); }
  }
  const v = paso(t, E.datos + .25, E.datos + .6), i = E.datos; if (v > 0 && t < E.cierre + .9) { // 3. te esperamos
    c.save(); c.globalAlpha = v; cubre(c, medios.fondo, W, H, 1.03); lineasE(c, W, H, t); c.globalAlpha = v; chispasE(c, W, H, t, 30, '#ffb9a0'); golpea(c, 'TE ESPERAMOS', x, H * .15, W * .17, W, t, i + .8, { ancho: .86 }); fotoEnergia(c, d.foto, x, H * .42, W * .25, W, t, i + .6);
    golpea(c, altaE(d.nombre), x, H * .68, W * .17, W, t, i + 1.5, { color: '#ffd21f', borde: '#4a0010', ancho: .86 }); golpea(c, [d.fecha, d.hora].filter(Boolean).join(' · '), x, H * .745, W * .07, W, t, i + 2.1, { color: '#fff', borde: '#4a0010', ancho: .86 }); golpea(c, d.lugar, x, H * .797, W * .065, W, t, i + 2.6, { color: '#fff', borde: '#4a0010', ancho: .86 });
    if (d.pie) linea(c, d.pie, x, H * .885, W * .046, W, paso(t, i + 3, i + 3.6), '#fff'); c.restore();
  }
  c.restore(); cierre(c, W, H, t, E.cierre);
  const n = Math.max(1 - paso(t, 0, .3), paso(t, E.total - .6, E.total)); if (n > 0) { c.globalAlpha = n; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
function tarjetaEnergia(c, W, H, t, img, d) {
  const x = W / 2, o = { color: '#fff', borde: '#4a0010', ancho: .86 }; c.globalAlpha = 1; cubre(c, img, W, H, 1.03); lineasE(c, W, H, t); c.globalAlpha = 1; chispasE(c, W, H, t, 26, '#ffb9a0'); golpea(c, 'ESTÁS INVITADO AL CUMPLE DE', x, H * .075, W * .07, W, t, .2, o); golpea(c, altaE(d.nombre), x, H * .16, W * .16, W, t, .6, { ...o, color: '#ffd21f' }); fotoEnergia(c, d.foto, x, H * .39, W * .23, W, t, .3);
  if (d.edad) golpea(c, `${d.edad} ${cumpleE(d.edad)}`, x, H * .635, W * .12, W, t, 1, { ...o, color: '#ffd21f' }); golpea(c, [d.fecha, d.hora].filter(Boolean).join(' · '), x, H * .70, W * .078, W, t, 1.4, o); golpea(c, d.lugar, x, H * .758, W * .075, W, t, 1.8, o); golpea(c, d.direccion, x, H * .80, W * .045, W, t, 2.1, { ...o, letra: 'Burbuja', peso: 700 });
}
const PERSONAJE = { id: 'energia', eng: ENERGIA, pinta: pintaEnergia, tarjeta: tarjetaEnergia, sinVoz: true, fuentes: ['40px Fiesta', '700 40px Burbuja'], notaNombre: 'Sale escrito en letras de acción.', notaFoto: 'Así se verá rodeada de energía. En el enlace va más liviana; en el video, en buena calidad.', quien: 'El video', emoji: '⚡', tono: '90,0,20',
  mensaje: 'Hay una invitación llena de energía para ti', trae: 'Tienes una invitación', ver: { nombre: 4.5, foto: 4.5, datos: 17 } };
if (typeof module !== 'undefined') module.exports = ENERGIA;
