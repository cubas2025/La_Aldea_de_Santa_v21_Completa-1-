// Motor comun de las invitaciones con los videos del creador: cachorros, camionetas, estrellas, princesa y castillo.
// Usa las piezas de dibujo de leoncito/leoncito.js (se carga antes). Cada carpeta trae su base.mp4 de 21 s: 0-5 entrada, 5-10.5 foto, 10.5-21 datos.
const PASOS = { total: 33.5, foto: 5, fiesta: 10.5, datos: 20, cierre: 27.2, nombre: [], ventanas: [] };
const rebote = q => q <= 0 ? 0 : q >= 1 ? 1 : 1 + Math.pow(2, -9 * q) * Math.sin((q * 9 - .75) * 2.1);

// Letras que saltan una por una, con borde doble
function salta(c, texto, x, y, tam, W, t, ini, { color = '#fff', borde = '#333', luz = '', letra = 'Fiesta', peso = '', ancho = .86, junto = false } = {}) {
  if (!texto || t < ini) return; c.save(); c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.font = `${peso} ${tam}px ${letra}`; let w = c.measureText(texto).width;
  if (w > W * ancho) { tam *= W * ancho / w; c.font = `${peso} ${tam}px ${letra}`; w = c.measureText(texto).width; }
  const pinta = (s, a, b) => { if (luz) { c.lineWidth = tam * .3; c.strokeStyle = luz; c.strokeText(s, a, b); } c.lineWidth = tam * .18; c.strokeStyle = borde; c.strokeText(s, a, b); }, dentro = (s, a, b) => { if (Array.isArray(color)) { const g = c.createLinearGradient(0, b - tam * .75, 0, b + tam * .1); color.forEach((k, i) => g.addColorStop(i / (color.length - 1), k)); c.fillStyle = g; } else c.fillStyle = color; c.fillText(s, a, b); };
  c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowOffsetY = tam * .05; c.shadowBlur = tam * .1;
  if (junto || t > ini + .9 + [...texto].length * .05) { c.globalAlpha *= lim((t - ini) / .4); c.textAlign = 'center'; const s = junto ? .85 + .15 * rebote((t - ini) / .8) : 1; c.translate(x, y); c.scale(s, s); pinta(texto, 0, 0); c.shadowColor = 'transparent'; dentro(texto, 0, 0); c.restore(); return; }
  c.textAlign = 'left'; const ls = [...texto], a = []; let q = ''; ls.forEach(l => { a.push(c.measureText(q).width); q += l; });
  for (const f of [pinta, dentro]) { ls.forEach((l, i) => { const k = (t - ini - i * .05) / .8; if (k <= 0) return; const e = rebote(k), m = c.measureText(l).width; c.save(); c.globalAlpha *= lim(k * 5); c.translate(x - w / 2 + a[i] + m / 2, y - tam * 1.1 * (1 - e)); c.rotate((1 - e) * (i % 2 ? .5 : -.5)); f(l, -m / 2, 0); c.restore(); }); c.shadowColor = 'transparent'; }
  c.restore();
}
const ADORNOS_F = {
  huella(c, r) { [[0, .28, .55, .45], [-.62, -.22, .22, .3], [-.24, -.62, .22, .31], [.24, -.62, .22, .31], [.62, -.22, .22, .3]].forEach(([x, y, a, b]) => { c.beginPath(); c.ellipse(x * r, y * r, a * r, b * r, 0, 0, 7); c.fill(); }); },
  globo(c, r) { c.beginPath(); c.ellipse(0, 0, r * .8, r, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-r * .16, r * 1.15); c.lineTo(r * .16, r * 1.15); c.lineTo(0, r * .9); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = r * .05; c.beginPath(); c.moveTo(0, r * 1.15); c.quadraticCurveTo(r * .3, r * 1.7, 0, r * 2.2); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-r * .3, -r * .4, r * .14, r * .26, .5, 0, 7); c.fill(); },
  chispa(c, r) { c.beginPath(); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, s = i % 2 ? r * .22 : r; c.lineTo(Math.cos(q) * s, Math.sin(q) * s); } c.closePath(); c.fill(); },
  corazon(c, r) { c.beginPath(); c.moveTo(0, r * .9); c.bezierCurveTo(-r * 1.5, -r * .1, -r * .8, -r * 1.1, 0, -r * .35); c.bezierCurveTo(r * .8, -r * 1.1, r * 1.5, -r * .1, 0, r * .9); c.fill(); },
  papel(c, r) { c.fillRect(-r * .8, -r * .4, r * 1.6, r * .8); },
  petalo(c, r) { c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * .9, -r * .2, 0, r); c.quadraticCurveTo(-r * .9, -r * .2, 0, -r); c.fill(); },
  estrella(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 - Math.PI / 2, s = i % 2 ? r * .45 : r; c.lineTo(Math.cos(q) * s, Math.sin(q) * s); } c.closePath(); c.fill(); },
  bandera(c, r) { for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#fff' : '#15151c'; c.fillRect((i % 3 - 1.5) * r * .6, (Math.floor(i / 3) - 1.5) * r * .6, r * .6, r * .6); } },
};
// Adornos que caen (o suben, los globos)
function lluvia(c, W, H, t, T, n, a) {
  for (let i = 0; i < n; i++) { const f = T.adornos[i % T.adornos.length], sube = f === 'globo', v = .05 + azar(i) * .07, p = (azar(i + 9) + t * v) % 1.2 - .1, r = W * (.011 + azar(i + 70) * .012) * (sube ? 2.4 : f === 'huella' ? 1.4 : 1); c.save(); c.globalAlpha *= a; c.translate((azar(i + 30) + Math.sin(t * 1.1 + i * 2) * .03) * W, (sube ? 1 - p : p) * H); c.rotate(sube ? Math.sin(t + i) * .12 : t * (i % 2 ? .9 : -.9) + i); if (f === 'papel' || f === 'petalo') c.scale(1, .35 + .65 * Math.abs(Math.cos(t * 3 + i))); c.fillStyle = T.colores[i % T.colores.length]; ADORNOS_F[f](c, r); c.restore(); }
}
// Cambio de escena: una ola de adornos del tema cruza la pantalla
function ola(c, W, H, t, T, corte) {
  const q = (t - corte + .45) / .9; if (q <= 0 || q >= 1) return; const X = W * (-.75 + 2.5 * q);
  T.colores.slice(0, 4).forEach((k, i) => { c.save(); c.fillStyle = k; const a = X - i * W * .16, an = W * (.95 - i * .16); c.beginPath(); c.moveTo(a - an * .5, 0); c.lineTo(a + an * .5, 0); for (let j = 0; j <= 8; j++) c.quadraticCurveTo(a + an * .5 + W * .1 * (j % 2 ? -1 : 1), (j + .5) / 9 * H, a + an * .5 - W * .12 * (j + 1) / 9, (j + 1) / 9 * H); c.lineTo(a - an * .5 - W * .12, H); c.fill(); c.restore(); });
}
function cuadroFiesta(c, x, y, w, h, W, T, a) {
  if (a <= 0) return; c.save(); c.globalAlpha *= lim(a * 2); c.translate(x, y); const s = .8 + .2 * rebote(a); c.scale(s, s); const r = Math.min(h * .3, W * .06); c.shadowColor = T.brillo; c.shadowBlur = W * .035; const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, T.panel[0]); g.addColorStop(1, T.panel[1]); c.fillStyle = g; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.fill(); c.shadowBlur = 0; c.lineWidth = W * .012; c.strokeStyle = T.marco[0]; c.stroke(); c.lineWidth = W * .004; c.strokeStyle = T.marco[1]; const m = W * .016; c.beginPath(); c.roundRect(-w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m, Math.max(4, r - m)); c.stroke(); c.restore();
}
// La foto del cumpleañero, con el marco de cada tema
function fotoFiesta(c, foto, x, y, r, W, t, ini, T) {
  if (t < ini) return; const e = rebote((t - ini) / 1), q = t - ini, forma = () => { c.beginPath(); if (T.forma === 'pantalla') c.roundRect(-r, -r * 1.12, 2 * r, 2.24 * r, r * .14); else if (T.forma === 'espejo') c.ellipse(0, 0, r * .92, r * 1.14, 0, 0, 7); else c.arc(0, 0, r, 0, 7); };
  c.save(); c.globalAlpha *= lim(q * 5); c.translate(x, y + Math.sin(t * 1.5) * W * .006); c.scale(e, e); brillo(c, 0, 0, r * 1.9, .55, T.tono);
  if (T.forma === 'rueda') { c.save(); c.rotate(t * .6); c.fillStyle = '#17171d'; for (let i = 0; i < 18; i++) { c.save(); c.rotate(i * Math.PI / 9); c.beginPath(); c.roundRect(-r * .13, -r * 1.42, r * .26, r * .3, r * .05); c.fill(); c.restore(); } c.beginPath(); c.arc(0, 0, r * 1.3, 0, 7); c.fill(); c.strokeStyle = '#3a3a46'; c.lineWidth = r * .04; c.beginPath(); c.arc(0, 0, r * 1.2, 0, 7); c.stroke(); c.fillStyle = '#c9ced8'; c.beginPath(); c.arc(0, 0, r * 1.13, 0, 7); c.fill(); c.fillStyle = '#5d626e'; for (let i = 0; i < 10; i++) { c.beginPath(); c.arc(Math.cos(i * .6283) * r * 1.065, Math.sin(i * .6283) * r * 1.065, r * .035, 0, 7); c.fill(); } c.restore(); }
  if (T.forma === 'flor') for (let i = 0; i < 16; i++) { const k = i * Math.PI / 8 + t * .1; c.save(); c.rotate(k); c.translate(0, -r * 1.08); c.fillStyle = T.colores[i % 3]; for (let j = 0; j < 5; j++) { c.rotate(1.2566); c.beginPath(); c.ellipse(0, -r * .1, r * .07, r * .11, 0, 0, 7); c.fill(); } c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(0, 0, r * .055, 0, 7); c.fill(); c.restore(); }
  c.save(); forma(); c.fillStyle = T.panel[1]; c.fill(); c.clip(); if (foto) { const w = foto.naturalWidth || foto.width, h = foto.naturalHeight || foto.height, k = Math.max(2 * r / w, 2.3 * r / h) * (1.02 + .06 * paso(q, .5, 7)); c.drawImage(foto, -w * k / 2, -1.15 * r + (2.3 * r - h * k) * .4, w * k, h * k); const b = (q * .3) % 1.8 - .4, g = c.createLinearGradient(-r + 2 * r * b, -r, -r + 2 * r * (b + .25), -r * .6); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-r, -1.2 * r, 2 * r, 2.4 * r); } c.restore();
  forma(); c.shadowColor = T.brillo; c.shadowBlur = r * .15; c.lineWidth = r * .1; c.strokeStyle = T.marco[0]; c.stroke(); c.shadowBlur = 0; c.lineWidth = r * .035; c.strokeStyle = T.marco[1]; c.stroke();
  if (T.forma === 'espejo') { c.fillStyle = T.marco[0]; c.save(); c.translate(0, -r * 1.24); c.beginPath(); c.moveTo(-r * .36, r * .1); c.lineTo(-r * .42, -r * .22); c.lineTo(-r * .18, -r * .06); c.lineTo(0, -r * .34); c.lineTo(r * .18, -r * .06); c.lineTo(r * .42, -r * .22); c.lineTo(r * .36, r * .1); c.fill(); c.fillStyle = T.colores[0]; [-.24, 0, .24].forEach(k => { c.beginPath(); c.arc(k * r, r * .02, r * .045, 0, 7); c.fill(); }); c.restore(); }
  if (T.forma === 'circulo') for (let i = 0; i < 12; i++) { const k = i * Math.PI / 6 - Math.PI / 2; c.save(); c.rotate(k); c.translate(r * 1.2, 0); c.rotate(Math.PI / 2 + Math.sin(t * 3 + i) * .15); c.fillStyle = '#fff'; ADORNOS_F.huella(c, r * .13); c.fillStyle = T.colores[i % T.colores.length]; ADORNOS_F.huella(c, r * .1); c.restore(); }
  if (T.forma === 'pantalla') for (let i = 0; i < 4; i++) { c.save(); c.translate((i % 2 ? 1 : -1) * r * 1.02, (i < 2 ? -1 : 1) * r * 1.14); c.rotate(Math.sin(t * 2 + i) * .3); c.fillStyle = '#fff'; ADORNOS_F.corazon(c, r * .17); c.fillStyle = T.colores[i]; ADORNOS_F.corazon(c, r * .13); c.restore(); }
  c.restore();
}
const cumpleF = e => +e === 1 ? '¡Cumple 1 añito!' : `¡Cumple ${e} años!`, cortaF = e => +e === 1 ? '1 añito' : `${e} años`;
function PELICULA(T) {
  const P = PASOS, x0 = .5, N = { ...T.titulo }, D = { ...T.dato }, S = { ...T.texto };
  function pinta(c, W, H, t, medios, d) {
    const x = W * x0; c.globalAlpha = 1; c.fillStyle = T.panel[1]; c.fillRect(0, 0, W, H); if (t < P.datos + 1 && medios.base) cubre(c, medios.base, W, H, 1);
    if (t < P.foto) { // 1. la entrada con el nombre
      salta(c, T.entrada, x, H * .125, W * .17, W, t, .3, D); cuadroFiesta(c, x, H * .82, W * .88, H * .19, W, T, (t - .8) / .8); salta(c, T.cumple, x, H * .772, W * .056, W, t, 1.1, S); salta(c, d.nombre, x, H * .876, W * .16, W, t, 1.5, { ...N, ancho: .76 });
    } else if (t < P.fiesta) { // 2. la foto
      const i = P.foto; c.fillStyle = T.velo; c.fillRect(0, 0, W, H); lluvia(c, W, H, t, T, 34, .95); fotoFiesta(c, d.foto, x, H * .385, W * .32, W, t, i + .25, T); salta(c, d.nombre, x, H * .75, W * .2, W, t, i + 1.1, N); if (d.edad) salta(c, cumpleF(d.edad), x, H * .84, W * .115, W, t, i + 1.9, D);
    } else if (t < P.datos + .4) { // 3. los datos, con el personaje a la vista
      const i = P.fiesta; salta(c, T.ven, x, H * .085, W * .1, W, t, i + .4, D); const l = [d.fecha && ['fecha', .094, D, .064], d.hora && ['hora', .08, N, .06], d.lugar && ['lugar', .07, D, .058], d.direccion && ['direccion', .044, S, .04]].filter(Boolean), alto = l.reduce((s, q) => s + q[3], 0) + .04, y0 = .97 - alto;
      cuadroFiesta(c, x, H * (y0 + alto / 2), W * .93, H * alto, W, T, (t - i - .3) / .8); let y = y0 + .012; l.forEach(([k, tam, e, a], j) => { y += a; salta(c, d[k], x, H * y, W * tam, W, t, i + 1 + j * 1.1, { ...e, ancho: .82, junto: k === 'direccion' }); });
    }
    const v = paso(t, P.datos, P.datos + .4); if (v > 0 && t < P.cierre + .9) { // 4. te esperamos
      const i = P.datos; c.save(); c.globalAlpha = v; cubre(c, medios.fondo, W, H, 1.02 + .02 * paso(t, i, P.cierre)); c.fillStyle = T.velo; c.fillRect(0, 0, W, H); lluvia(c, W, H, t, T, 44, 1); salta(c, T.adios, x, H * .125, W * .16, W, t, i + .4, D); fotoFiesta(c, d.foto, x, H * .39, W * .275, W, t, i + .4, T);
      salta(c, d.nombre, x, H * .7, W * .18, W, t, i + 1.2, N); cuadroFiesta(c, x, H * .805, W * .9, H * .13, W, T, (t - i - 1.8) / .8); salta(c, [d.fecha, d.hora].filter(Boolean).join(' · '), x, H * (d.lugar ? .797 : .817), W * .075, W, t, i + 2.1, { ...D, ancho: .8 }); salta(c, d.lugar, x, H * .845, W * .055, W, t, i + 2.7, { ...S, ancho: .8 }); if (d.pie) linea(c, d.pie, x, H * .915, W * .046, W, paso(t, i + 3.2, i + 3.8), '#fff'); c.restore();
    }
    [P.foto, P.fiesta, P.datos + .2].forEach(q => ola(c, W, H, t, T, q)); cierre(c, W, H, t, P.cierre);
    const n = Math.max(1 - paso(t, 0, .3), paso(t, P.total - .5, P.total)); if (n > 0) { c.globalAlpha = n; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  function tarjeta(c, W, H, t, img, d) {
    const x = W / 2; c.globalAlpha = 1; cubre(c, img, W, H, 1.02 + .02 * Math.sin(t * .4)); c.fillStyle = T.velo; c.fillRect(0, 0, W, H); lluvia(c, W, H, t, T, 34, .95); salta(c, 'Estás invitado al cumple de', x, H * .075, W * .085, W, t, .2, D); if (d.foto) fotoFiesta(c, d.foto, x, H * .305, W * .25, W, t, .2, T);
    salta(c, d.nombre, x, H * (d.foto ? .565 : .4), W * .18, W, t, .7, N); if (d.edad) salta(c, cortaF(d.edad), x, H * (d.foto ? .62 : .47), W * .08, W, t, 1.2, D); cuadroFiesta(c, x, H * .73, W * .92, H * .175, W, T, (t - 1.2) / .8);
    salta(c, [d.fecha, d.hora].filter(Boolean).join(' · '), x, H * .707, W * .078, W, t, 1.6, { ...D, ancho: .82 }); salta(c, d.lugar, x, H * .76, W * .066, W, t, 2, { ...N, ancho: .82 }); salta(c, d.direccion, x, H * .797, W * .044, W, t, 2.4, { ...S, ancho: .82, junto: true });
  }
  return { id: T.id, eng: P, pinta, tarjeta, sinVoz: true, fuentes: ['40px Fiesta', '600 40px Burbuja', '40px Swash'], notaNombre: 'Sale escrito con letras que saltan.', notaFoto: 'Así se verá en la película. En el enlace va más liviana; en el video, en buena calidad.', quien: 'El video', emoji: T.emoji, tono: '20,20,60', mensaje: T.mensaje, trae: 'Tienes una invitación', ver: { nombre: 3.8, foto: 9, datos: 17.5 } };
}
