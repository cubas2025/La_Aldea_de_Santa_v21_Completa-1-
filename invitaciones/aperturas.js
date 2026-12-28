'use strict';
/* Letras y aperturas que elige el cliente. Todo es dibujo propio hecho aquí: no usa imágenes de nadie.
   Cada apertura dibuja según el segundo t; la invitación empieza en CINE.abre y la apertura termina en CINE.dura. */
const LETRAS = { // f: fuente, g: grosor, nom/tit: tamaño del nombre y los títulos
  '': { n: 'Automática' },
  vibes: { n: 'Elegante', f: 'Vibes', g: 400, nom: 2.6, tit: 1.95 },
  danza: { n: 'Manuscrita', f: 'Danza', g: 700, nom: 2.4, tit: 1.75 },
  cinzel: { n: 'Castillo', f: 'Cinzel', g: 700, nom: 1.8, tit: 1.3 },
  cuento: { n: 'Cuento de hadas', f: 'Cuento', g: 700, nom: 2.6, tit: 1.8 },
  swash: { n: 'Princesa', f: 'Swash', g: 400, nom: 2.2, tit: 1.6 },
  burbuja: { n: 'Burbuja', f: 'Burbuja', g: 600, nom: 2.3, tit: 1.6 },
};
const letraDe = d => LETRAS[d.letra]?.f ? LETRAS[d.letra] : null;
const cargarLetra = d => { const l = letraDe(d); return l ? document.fonts.load(`${l.g} 20px ${l.f}`, 'Añ¡¿é').catch(() => {}) : Promise.resolve(); };

const ABRES = { '': '✨ Automática', portal: '🌟 Portal de luz', sobre: '💌 Sobre con sello', carroza: '🏰 Castillo y carroza', regalo: '🎁 Caja de regalo', lujo: '🥂 Negro y oro', flores: '🌸 Flores' };
function abreDe(d) { // la que va mejor con el evento, si el cliente no elige
  if (d.abre && ABRES[d.abre]) return d.abre;
  const p = porId.get(d.plantilla);
  if (d.tipo === 'boda' || d.tipo === 'quince') return 'sobre';
  if (d.tipo === 'baby') return 'regalo';
  if (d.tipo === 'bautizo' || d.tipo === 'comunion') return 'flores';
  if (d.tipo === 'cumple' && p.c === 'adultos') return 'lujo';
  if (d.tipo === 'cumple' && /princes|cenicienta|rapunzel|bella|sof[ií]a|blanca ?nieves|jazm[ií]n|unicornio/i.test(p.t)) return 'carroza';
  return 'portal';
}
let fotoCine = { src: '', img: null };
async function cargarCine(d) { if (d.foto && fotoCine.src !== d.foto) { const src = d.foto; try { fotoCine = { src, img: await cargarFoto(src) }; } catch { fotoCine = { src: '', img: null }; } } }

const APERTURAS = (() => {
  const S = Math.sin, C = Math.cos, TAU = 6.2832, tramo = (t, a, b) => suaveS((t - a) / (b - a));
  const rebote = v => { v = Math.max(0, Math.min(1, v)); return v >= 1 ? 1 : 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2; };
  const lineal = (x, x0, y0, x1, y1, ...cs) => { const g = x.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); return g; };
  const radial = (x, cx, cy, r, ...cs) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); return g; };
  const caja = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
  const poli = (x, ...p) => { x.beginPath(); p.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); };
  const circulo = (x, a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, TAU); };
  const fondo = (x, W, H, f) => { x.fillStyle = f; x.fillRect(0, 0, W, H); };
  const borrar = (x, W, H, k) => { if (k <= 0) return; x.save(); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = Math.min(1, k); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.restore(); };
  const negro = (x, W, H, t) => { if (t < .6) { x.save(); x.globalAlpha = 1 - suaveS(t / .6); fondo(x, W, H, '#000'); x.restore(); } };
  const frases = d => /^Misa/.test(porId.get(d.plantilla).t) ? ['Un momento', 'para recordar'] : FRASE_CINE[d.tipo];
  function textos(x, W, cy, e, t, d, t0, fin, cabe = .84) { // las dos frases, escritas con la varita
    const [a, b] = frases(d), an = Math.min(W * cabe, 640 * e), ve = 1 - tramo(t, fin - .35, fin); if (ve <= 0) return;
    x.save(); x.globalAlpha = ve; const p1 = oro(x, a, W / 2, cy - 44 * e, 48 * e, an, t, t0, .045, 'italic 600 #px Georgia,"Noto Serif",serif'), p2 = oro(x, b, W / 2, cy + 34 * e, 72 * e, an, t, t0 + .1 + p1.length * .045, .05, letraCine(d));
    if (ve > .6) chispas(x, [...p1, ...p2], t, e); x.restore();
  }
  const polvo = (x, W, H, t, e, n, sube) => { x.save(); x.fillStyle = '#ffdf85'; for (let i = 0; i < n; i++) { const v = (30 + alAzar(i + 500) * 70) * e, r = (alAzar(i + 600) * H + t * v) % H; x.globalAlpha = .25 + .65 * Math.abs(S(t * 2.2 + i)); x.save(); x.translate((alAzar(i + 700) + .02 * S(t + i)) * W, sube ? H - r : r); estrella(x, (3 + alAzar(i + 800) * 6) * e); x.restore(); } x.restore(); };
  const inicial = d => [...(quien(d) || '♥').trim()][0].toUpperCase();
  const guardados = {}; // dibujos que se repiten: se hacen una sola vez
  const sello = (id, lado, pinta) => { if (!guardados[id]) { const c = document.createElement('canvas'); c.width = c.height = lado; const x = c.getContext('2d'); x.translate(lado / 2, lado / 2); pinta(x, lado / 2); guardados[id] = c; } return guardados[id]; };
  const estampa = (x, im, a, b, r, giro) => { x.save(); x.translate(a, b); x.rotate(giro || 0); x.drawImage(im, -r, -r, r * 2, r * 2); x.restore(); };

  /* ---- sobre con sello de cera: se rompe el sello, sale la tarjeta y se convierte en la invitación ---- */
  function sobre(x, W, H, t, d, e) {
    const q = d.tipo === 'quince', [f0, f1, s0, s1, s2] = q ? ['#6b2358', '#1c0718', '#f08fb8', '#d65c92', '#b03f74'] : ['#5c1022', '#17040a', '#c22a44', '#9c1a32', '#74101f'];
    fondo(x, W, H, radial(x, W / 2, H * .55, Math.max(W, H) * .7, f0, f1)); polvo(x, W, H, t, e, 30, false);
    const w = Math.min(W * .8, 580 * e), h = w * .66, cx = W / 2, cy = H * .6 + (1 - rebote(t / 1)) * H * .6 + S(t * 1.8) * 5 * e, arr = cy - h / 2, aba = cy + h / 2, iz = cx - w / 2, de = cx + w / 2;
    textos(x, W, H * .19, e, t, d, .55, 3.3);
    const abre = tramo(t, 2.15, 2.65), sale = tramo(t, 2.55, 3.15), crece = suaveS((t - 3.15) / .6);
    const pinTarjeta = (tx, ty, k) => { const tw = w * .88, th = h * .86; x.save(); x.translate(tx, ty); x.scale(k, k); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 18 * e; x.fillStyle = lineal(x, 0, -th / 2, 0, th / 2, '#fffdf4', '#f7ead0'); caja(x, -tw / 2, -th / 2, tw, th, 10 * e); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#d2a13a'; x.lineWidth = 3 * e; caja(x, -tw / 2 + 12 * e, -th / 2 + 12 * e, tw - 24 * e, th - 24 * e, 7 * e); x.stroke(); x.globalAlpha = 1 - crece; x.fillStyle = '#b98524'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = letraCine(d).replace('#', 120 * e); x.fillText(inicial(d), 0, 4 * e); x.restore(); };
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 34 * e; x.shadowOffsetY = 16 * e; x.fillStyle = s2; caja(x, iz, arr, w, h, 12 * e); x.fill(); x.restore();
    const solapa = k => { const y = arr + h * .6 * k; x.save(); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 12 * e; x.fillStyle = k > 0 ? lineal(x, 0, arr, 0, y, s0, s1) : lineal(x, 0, arr, 0, y, s2, s1); poli(x, [iz + 4 * e, arr + 2 * e], [de - 4 * e, arr + 2 * e], [cx, y]); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#e4b64f'; x.lineWidth = 2.5 * e; x.stroke(); x.restore(); };
    const k = C(abre * Math.PI); if (k < 0) solapa(k);
    if (abre > .5 && sale < 1) pinTarjeta(cx, cy - h * .98 * sale, 1);
    x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 10 * e;
    x.fillStyle = s1; poli(x, [iz, arr + 8 * e], [cx, cy + 4 * e], [iz, aba - 6 * e]); x.fill(); poli(x, [de, arr + 8 * e], [cx, cy + 4 * e], [de, aba - 6 * e]); x.fill();
    x.fillStyle = lineal(x, 0, cy, 0, aba, s0, s1); poli(x, [iz + 5 * e, aba], [cx, cy - 8 * e], [de - 5 * e, aba]); x.fill(); x.restore();
    if (k >= 0) solapa(Math.max(.01, k));
    const roto = Math.max(0, t - 2.05), sy = arr + h * .58, tiem = t > 1.75 && roto <= 0 ? S(t * 60) * 3 * e : 0; // sello
    if (roto < 1) for (const l of [-1, 1]) {
      x.save(); x.globalAlpha = 1 - roto; x.translate(cx + tiem + l * roto * 150 * e, sy + roto * roto * 520 * e - roto * 60 * e); x.rotate(l * roto * 2.2); x.beginPath(); x.moveTo(0, -80 * e); for (const [a, b] of [[7, -30], [-6, -8], [6, 16], [-4, 36], [0, 80]]) x.lineTo(a * e, b * e); x.lineTo(l * 90 * e, 80 * e); x.lineTo(l * 90 * e, -80 * e); x.closePath(); x.clip();
      x.fillStyle = radial(x, -14 * e, -18 * e, 74 * e, '#ffe9a6', '#dca534', '#9a6812'); x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = (52 + 5 * S(a * 7) + 3 * S(a * 4 + 1)) * e; x.lineTo(C(a) * r, S(a) * r); } x.fill(); x.strokeStyle = '#8a5b0c'; x.lineWidth = 2.5 * e; circulo(x, 0, 0, 38 * e); x.stroke(); x.fillStyle = '#7c4f07'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${44 * e}px Georgia,serif`; x.fillText(inicial(d), 0, 2 * e); x.restore();
    }
    if (roto > 0) chispas(x, [{ x: cx, y: sy, t: 2.05, n: 34 }], t, e * 2);
    if (sale >= 1) pinTarjeta(cx, (cy - h * .98) * (1 - crece) + H / 2 * crece, 1 + crece * Math.max(W / (w * .88), H / (h * .86)) * 1.15);
    negro(x, W, H, t); borrar(x, W, H, tramo(t, 3.7, 4.6));
  }

  /* ---- castillo y carroza: la carroza llega (con la foto si la hay) y entramos por la puerta ---- */
  function torre(x, cx, base, w, h, e, luz) {
    x.fillStyle = lineal(x, cx - w / 2, 0, cx + w / 2, 0, '#fbe3f3', '#d8a9d6', '#9f78bb'); x.fillRect(cx - w / 2, base - h, w, h);
    x.fillStyle = '#fbe3f3'; for (let i = 0; i < 4; i++) x.fillRect(cx - w * .58 + i * w * .33, base - h - 9 * e, w * .2, 12 * e);
    x.fillStyle = lineal(x, cx - w * .65, 0, cx + w * .65, 0, '#6f86ea', '#4353b8', '#2e3687'); poli(x, [cx - w * .68, base - h - 6 * e], [cx, base - h - w * 1.7], [cx + w * .68, base - h - 6 * e]); x.fill();
    const py = base - h - w * 1.7; x.strokeStyle = '#ffe08a'; x.lineWidth = 2.5 * e; x.beginPath(); x.moveTo(cx, py); x.lineTo(cx, py - 24 * e); x.stroke(); x.fillStyle = '#ff6fae'; x.beginPath(); x.moveTo(cx, py - 24 * e); x.quadraticCurveTo(cx + 14 * e, py - 24 * e + 6 * S(luz * 5) * e, cx + 28 * e, py - 16 * e); x.lineTo(cx, py - 8 * e); x.fill();
    x.fillStyle = `rgba(255,226,130,${.75 + .25 * S(luz * 3 + cx)})`; for (let y = base - h + 26 * e; y < base - 40 * e; y += 52 * e) { x.beginPath(); x.arc(cx, y, w * .13, Math.PI, 0); x.lineTo(cx + w * .13, y + 18 * e); x.lineTo(cx - w * .13, y + 18 * e); x.fill(); }
  }
  function carroza(x, W, H, t, d, e) {
    const cx = W / 2, base = H * .64, pw = 25 * e, ph = 72 * e, z = suaveS((t - 3.05) / 1.75) ** 2.2, k = 1 + z * Math.max(26, Math.hypot(W, H) / pw * .9), oy = base - ph * .55;
    x.save(); x.translate(cx, oy); x.scale(k, k); x.translate(-cx, -oy);
    fondo(x, W, H, lineal(x, 0, 0, 0, H, '#1b1450', '#5b3aa0', '#c06fc0', '#ffc2d6'));
    x.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { x.globalAlpha = .3 + .7 * Math.abs(S(t * (1 + alAzar(i)) + i)); circulo(x, alAzar(i + 100) * W, alAzar(i + 200) * H * .45, (1 + alAzar(i + 300) * 1.8) * e); x.fill(); } x.globalAlpha = 1;
    x.fillStyle = radial(x, cx + 190 * e, H * .3, 130 * e, 'rgba(255,246,210,.6)', 'rgba(255,246,210,0)'); circulo(x, cx + 190 * e, H * .3, 130 * e); x.fill(); x.fillStyle = '#fff6d8'; circulo(x, cx + 190 * e, H * .3, 44 * e); x.fill();
    x.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 5; i++) { const a = ((alAzar(i + 40) * W * 1.3 + t * 14 * e) % (W * 1.3)) - W * .15, b = H * (.36 + .05 * i); for (const [u, v, r] of [[0, 0, 26], [28, -10, 32], [60, 0, 26], [30, 8, 30]]) { circulo(x, a + u * e, b + v * e, r * e); x.fill(); } }
    x.fillStyle = '#8f6cc4'; x.beginPath(); x.ellipse(cx - 260 * e, base + 60 * e, 420 * e, 150 * e, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(cx + 300 * e, base + 60 * e, 440 * e, 130 * e, 0, 0, TAU); x.fill();
    for (const [a, w, h] of [[-70, 54, 235], [70, 54, 235], [-128, 60, 165], [128, 60, 165]]) torre(x, cx + a * e, base, w * e, h * e, e, t);
    torre(x, cx, base, 84 * e, 270 * e, e, t); x.fillStyle = lineal(x, 0, base - 120 * e, 0, base, '#fbe3f3', '#c99bd0'); x.fillRect(cx - 160 * e, base - 112 * e, 320 * e, 112 * e); for (let i = 0; i < 11; i++) x.fillRect(cx - 160 * e + i * 30 * e, base - 124 * e, 18 * e, 14 * e);
    x.fillStyle = lineal(x, 0, base, 0, H, '#7bc98d', '#2f8a63'); x.beginPath(); x.moveTo(-W, base + 30 * e); x.quadraticCurveTo(cx, base - 26 * e, W * 2, base + 30 * e); x.lineTo(W * 2, H * 1.2); x.lineTo(-W, H * 1.2); x.fill();
    x.fillStyle = '#ffe9c4'; x.beginPath(); x.moveTo(cx - pw, base); x.lineTo(cx + pw, base); x.quadraticCurveTo(cx + 60 * e, H * .8, cx + 210 * e, H * 1.05); x.lineTo(cx - 210 * e, H * 1.05); x.quadraticCurveTo(cx - 60 * e, H * .8, cx - pw, base); x.fill();
    const puerta = m => { x.beginPath(); x.moveTo(cx - pw - m, base + m * .2); x.lineTo(cx - pw - m, base - ph + pw); x.arc(cx, base - ph + pw, pw + m, Math.PI, 0); x.lineTo(cx + pw + m, base + m * .2); x.closePath(); };
    x.fillStyle = '#d9a63c'; puerta(5 * e); x.fill(); x.fillStyle = '#fff3c2'; puerta(0); x.fill();
    if (t > 3.1) { x.save(); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = tramo(t, 3.3, 4); puerta(0); x.fill(); x.restore(); }
    const ab = tramo(t, 2.75, 3.35); if (ab < 1) { x.save(); puerta(0); x.clip(); for (const l of [-1, 1]) { x.fillStyle = lineal(x, cx, 0, cx + l * pw, 0, '#7a431f', '#a9642f'); const an = pw * (1 - ab); x.fillRect(l < 0 ? cx - pw : cx + pw - an, base - ph, an, ph); x.fillStyle = '#ffd86b'; circulo(x, cx + l * (pw - an + 5 * e), base - ph * .4, 2.4 * e); x.fill(); } x.restore(); }
    // carroza
    const lleg = 1 - (1 - Math.min(1, Math.max(0, (t - .3) / 1.7))) ** 3, vx = cx - (1 - lleg) * (W / 2 + 260 * e), vy = H * .85 - Math.abs(S(t * 9)) * 5 * e * (1 - lleg) + S(t * 2) * 2 * e, R = 98 * e, giro = (vx - cx) / (46 * e);
    if (t < 3.6) {
      x.save(); x.globalAlpha = 1 - tramo(t, 3.1, 3.5); x.translate(vx, vy);
      x.fillStyle = 'rgba(40,20,60,.28)'; x.beginPath(); x.ellipse(0, 104 * e, 150 * e, 15 * e, 0, 0, TAU); x.fill();
      x.strokeStyle = '#e9b949'; x.lineCap = 'round'; x.lineWidth = 8 * e; x.beginPath(); x.moveTo(-118 * e, 66 * e); x.quadraticCurveTo(0, 118 * e, 118 * e, 66 * e); x.quadraticCurveTo(176 * e, 40 * e, 160 * e, 6 * e); x.arc(148 * e, 8 * e, 12 * e, 0, 4); x.stroke(); x.beginPath(); x.moveTo(-118 * e, 66 * e); x.quadraticCurveTo(-170 * e, 40 * e, -150 * e, 4 * e); x.stroke();
      x.fillStyle = radial(x, -30 * e, -40 * e, R * 1.7, '#fff0f7', '#ff9fcb', '#d25a9c'); x.beginPath(); x.ellipse(0, 0, R * 1.12, R, 0, 0, TAU); x.fill(); x.strokeStyle = '#e9b949'; x.lineWidth = 5 * e; x.stroke();
      x.lineWidth = 3 * e; for (const a of [.55, .88]) { x.beginPath(); x.ellipse(0, 0, R * 1.12 * a, R, 0, 0, TAU); x.globalAlpha *= .55; x.stroke(); x.globalAlpha = 1 - tramo(t, 3.1, 3.5); }
      const vr = 58 * e; x.save(); circulo(x, 0, -2 * e, vr); x.fillStyle = '#4a2a7a'; x.fill(); x.clip(); const im = d.foto && fotoCine.src === d.foto && fotoCine.img;
      if (im) { const s = Math.max(2 * vr / im.naturalWidth, 2 * vr / im.naturalHeight); x.drawImage(im, -im.naturalWidth * s / 2, -2 * e - vr - (im.naturalHeight * s - 2 * vr) * .3, im.naturalWidth * s, im.naturalHeight * s); }
      else { x.fillStyle = '#ffe08a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = letraCine(d).replace('#', 78 * e); x.fillText(inicial(d), 0, 2 * e); } x.restore();
      x.strokeStyle = '#ffd86b'; x.lineWidth = 7 * e; circulo(x, 0, -2 * e, vr); x.stroke();
      x.fillStyle = '#ffd86b'; poli(x, [-34 * e, -R - 2 * e], [-42 * e, -R - 42 * e], [-18 * e, -R - 22 * e], [0, -R - 52 * e], [18 * e, -R - 22 * e], [42 * e, -R - 42 * e], [34 * e, -R - 2 * e]); x.fill(); x.fillStyle = '#ff5fa2'; for (const [a, b] of [[-42, -44], [0, -55], [42, -44]]) { circulo(x, a * e, -R + b * e, 5 * e); x.fill(); }
      for (const [a, r] of [[-92, 46], [92, 38]]) { x.save(); x.translate(a * e, (102 - r) * e); x.rotate(giro); x.strokeStyle = '#e9b949'; x.lineWidth = 7 * e; circulo(x, 0, 0, r * e); x.stroke(); x.lineWidth = 3.5 * e; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(C(i * .785) * r * e, S(i * .785) * r * e); x.stroke(); } x.fillStyle = '#ff7fb6'; circulo(x, 0, 0, 9 * e); x.fill(); x.restore(); }
      x.restore();
      if (t < 2.6) chispas(x, Array.from({ length: 16 }, (_, i) => { const q = .3 + i * .1, l = 1 - (1 - (q - .3) / 1.7) ** 3; return { x: cx - (1 - l) * (W / 2 + 260 * e) - 130 * e, y: H * .85 + 40 * e, t: q, n: 5 }; }), t, e * 1.3);
    }
    x.restore();
    textos(x, W, H * .15, e, t, d, .5, 3.2); negro(x, W, H, t); borrar(x, W, H, tramo(t, 4.5, 4.95));
  }

  /* ---- caja de regalo: salta la tapa, sale un osito y mucho confeti ---- */
  function regalo(x, W, H, t, d, e) {
    const b = d.tipo === 'baby', [c0, c1, l0, l1, f0, f1] = b ? ['#8fd3ff', '#4f9fe0', '#fff', '#ffd6e6', '#3f6fc0', '#152a63'] : ['#ff5f9a', '#d32c72', '#ffe48a', '#f2b632', '#7a35b4', '#220b52'], cx = W / 2, piso = H * .82, w = 300 * e, h = 220 * e;
    fondo(x, W, H, radial(x, cx, H * .62, Math.max(W, H) * .75, f0, f1));
    x.save(); x.translate(cx, piso - h); x.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * .15, r = Math.hypot(W, H); poli(x, [0, 0], [C(a) * r, S(a) * r], [C(a + .26) * r, S(a + .26) * r]); x.fill(); } x.restore();
    polvo(x, W, H, t, e, 24, true); textos(x, W, H * .19, e, t, d, .6, 3.4);
    const cae = Math.min(1, t / .55), yy = -(1 - cae * cae) * H + (t > .55 ? -Math.abs(S((t - .55) * 9)) * 40 * e * Math.max(0, 1 - (t - .55) * 1.6) : 0), tiem = t > 1.8 && t < 2.55 ? S(t * 48) * (t - 1.8) * 9 * e : 0, vuela = Math.max(0, t - 2.55), osito = rebote((t - 2.6) / .5);
    x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(cx, piso + 6 * e, w * .62 * cae, 18 * e, 0, 0, TAU); x.fill();
    x.save(); x.translate(cx + tiem, piso + yy); x.rotate(tiem * .003);
    if (vuela > 0) { x.fillStyle = lineal(x, 0, -h, 0, -h - H * .6, 'rgba(255,240,170,.75)', 'rgba(255,240,170,0)'); const a = Math.min(1, vuela * 3); poli(x, [-w * .45, -h], [-w * (.45 + .6 * a), -h - H * .6 * a], [w * (.45 + .6 * a), -h - H * .6 * a], [w * .45, -h]); x.fill(); }
    if (t > 2.6) { // osito
      const by = -h - 78 * e * osito + 60 * e, u = e * 1.05; x.save(); x.translate(0, by); x.rotate(S(t * 7) * .07); x.fillStyle = '#b9783f'; for (const l of [-1, 1]) { circulo(x, l * 58 * u, -58 * u, 27 * u); x.fill(); } x.fillStyle = '#f0c896'; for (const l of [-1, 1]) { circulo(x, l * 58 * u, -58 * u, 14 * u); x.fill(); }
      x.fillStyle = radial(x, -20 * u, -30 * u, 120 * u, '#d99a5c', '#a96a34'); circulo(x, 0, 0, 80 * u); x.fill(); x.fillStyle = '#f6dbb4'; x.beginPath(); x.ellipse(0, 26 * u, 38 * u, 30 * u, 0, 0, TAU); x.fill(); x.fillStyle = '#2b1608'; for (const l of [-1, 1]) { circulo(x, l * 29 * u, -12 * u, 9 * u); x.fill(); } x.beginPath(); x.ellipse(0, 14 * u, 12 * u, 8 * u, 0, 0, TAU); x.fill();
      x.strokeStyle = '#2b1608'; x.lineWidth = 4 * u; x.lineCap = 'round'; x.beginPath(); x.arc(0, 24 * u, 16 * u, .3, 2.84); x.stroke(); x.fillStyle = '#fff'; for (const l of [-1, 1]) { circulo(x, l * 29 * u + 3 * u, -15 * u, 3 * u); x.fill(); } x.fillStyle = 'rgba(255,110,140,.45)'; for (const l of [-1, 1]) { circulo(x, l * 50 * u, 16 * u, 12 * u); x.fill(); } x.fillStyle = c0; poli(x, [-26 * u, -78 * u], [0, -150 * u], [26 * u, -78 * u]); x.fill(); x.fillStyle = l1; circulo(x, 0, -150 * u, 9 * u); x.fill(); x.restore();
    }
    x.fillStyle = lineal(x, -w / 2, 0, w / 2, 0, c0, c1); caja(x, -w / 2, -h, w, h, 10 * e); x.fill(); x.fillStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 12; i++) { circulo(x, -w / 2 + (26 + (i % 6) * 50) * e, -h + (70 + (i / 6 | 0) * 90 + (i % 2) * 40) * e, 9 * e); x.fill(); } x.fillStyle = lineal(x, -24 * e, 0, 24 * e, 0, l0, l1); x.fillRect(-24 * e, -h, 48 * e, h);
    if (vuela < 1.5) { x.save(); x.translate(vuela * 260 * e, -h - vuela * 900 * e + vuela * vuela * 520 * e); x.rotate(vuela * 2.6); const tw = w * 1.12, th = 54 * e; x.fillStyle = lineal(x, -tw / 2, 0, tw / 2, 0, c0, c1); x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 10 * e; caja(x, -tw / 2, -th + 10 * e, tw, th, 9 * e); x.fill(); x.shadowBlur = 0; x.fillStyle = l1; x.fillRect(-24 * e, -th + 10 * e, 48 * e, th); x.fillStyle = lineal(x, 0, -110 * e, 0, -40 * e, l0, l1); for (const l of [-1, 1]) { x.beginPath(); x.moveTo(0, -44 * e); x.bezierCurveTo(l * 40 * e, -130 * e, l * 130 * e, -110 * e, l * 96 * e, -58 * e); x.quadraticCurveTo(l * 60 * e, -36 * e, 0, -44 * e); x.fill(); } circulo(x, 0, -50 * e, 17 * e); x.fill(); x.restore(); }
    x.restore();
    borrar(x, W, H, tramo(t, 3.55, 4.4));
    if (vuela > 0) for (let i = 0; i < 130; i++) { // confeti: sigue cayendo sobre la invitación
      const a = -Math.PI / 2 + (alAzar(i) - .5) * 1.7, v = (620 + alAzar(i + 50) * 900) * e, q = vuela - alAzar(i + 90) * .25; if (q <= 0) continue; x.save(); x.globalAlpha = 1 - tramo(t, 4.3, 4.95); x.translate(cx + C(a) * v * q * .8, piso - h + S(a) * v * q + 620 * e * q * q); x.rotate(q * (4 + alAzar(i) * 8)); x.fillStyle = COLORES[i % COLORES.length]; const r = (8 + alAzar(i + 7) * 10) * e; if (i % 5) x.fillRect(-r / 2, -r / 4, r, r / 2 * Math.abs(C(q * 9 + i)) + 2); else estrella(x, r); x.restore();
    }
    negro(x, W, H, t);
  }

  /* ---- negro y oro: telón de terciopelo, globos y lluvia de brillos ---- */
  const globo = (x, a, b, r, c) => { x.strokeStyle = 'rgba(255,220,140,.6)'; x.lineWidth = r * .03; x.beginPath(); x.moveTo(a, b + r * 1.2); x.quadraticCurveTo(a + r * .3, b + r * 2, a, b + r * 3); x.stroke(); x.fillStyle = radial(x, a - r * .35, b - r * .45, r * 1.7, ...c); x.beginPath(); x.ellipse(a, b, r, r * 1.2, 0, 0, TAU); x.fill(); poli(x, [a - r * .12, b + r * 1.32], [a, b + r * 1.16], [a + r * .12, b + r * 1.32]); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(a - r * .4, b - r * .55, r * .13, r * .26, .5, 0, TAU); x.fill(); };
  function lujo(x, W, H, t, d, e) {
    const ab = suaveS((t - 3.35) / 1.35), n = 7, m = W / 2 / n;
    for (const l of [-1, 1]) {
      x.save(); x.translate(W / 2 + l * ab * (W / 2 + 40 * e), 0); const c = 1 - ab * .35;
      for (let i = 0; i < n; i++) { const a = l * i * m * c, b = l * (i + 1) * m * c, o = S(t * 1.1 + i) * 5 * e; x.fillStyle = lineal(x, a, 0, b, 0, '#050406', '#2c2530', '#0a080c'); x.beginPath(); x.moveTo(a - l, 0); x.lineTo(b + l * 2, 0); x.lineTo(b + l * 2 + o, H); x.lineTo(a - l + o, H); x.fill(); }
      x.globalAlpha = tramo(t, 3.1, 3.45); x.fillStyle = lineal(x, 0, 0, l * 12 * e, 0, '#fff0b0', '#d79c25'); x.fillRect(l > 0 ? 0 : -12 * e, 0, 12 * e, H); x.restore();
    }
    const luz = 1 - tramo(t, 3.2, 3.7); if (luz > 0) { x.save(); x.globalAlpha = luz; fondo(x, W, H, radial(x, W / 2, H * .45, 460 * e, 'rgba(255,205,100,.30)', 'rgba(255,205,100,0)')); x.restore(); }
    x.save(); for (let i = 0; i < 90; i++) { const r = (alAzar(i + 20) * H + t * (70 + alAzar(i) * 170) * e) % H; x.globalAlpha = (.3 + .7 * Math.abs(S(t * 4 + i))) * (1 - tramo(t, 4.2, 4.9)); x.fillStyle = i % 3 ? '#ffd76a' : '#fff4c9'; x.save(); x.translate(alAzar(i + 60) * W, r); x.rotate(t * 2 + i); estrella(x, (2.5 + alAzar(i + 80) * 7) * e); x.restore(); } x.restore();
    const sube = suaveS((t - 3.2) / 1.7) * H * 1.35; [[.1, .84, 62, 0], [.23, .95, 74, 1], [.02, .99, 80, 1], [.9, .83, 66, 1], [.78, .95, 72, 0], [.99, .98, 82, 0], [.36, 1.05, 60, 0], [.64, 1.05, 62, 1]].forEach(([a, b, r, c], i) => globo(x, W / 2 + (a - .5) * Math.min(W, 800 * e), H * b + (1 - rebote((t - .1 * i) / 1.2)) * H * .4 - sube * (1 + i * .05) + S(t * 1.5 + i) * 9 * e, r * e, c ? ['#fff3bf', '#e2ad3b', '#8d5f10'] : ['#6d6572', '#1d1920', '#050406']));
    textos(x, W, H * .42, e, t, d, .5, 3.4); negro(x, W, H, t); borrar(x, W, H, tramo(t, 4.7, 4.98));
  }

  /* ---- flores que nacen alrededor y se apartan para mostrar la invitación ---- */
  const flor = i => { const P = [['#fff5f8', '#f7a9c4', '#d9688f'], ['#fffdf6', '#ffe2c4', '#f0ab7c'], ['#fbf3ff', '#cfb0f0', '#9068c8'], ['#ffffff', '#f4eef6', '#cdbcd6']][i]; return sello('flor' + i, 240, (x, r) => { for (const [n, l, g] of [[8, .94, 0], [7, .7, .3], [6, .46, .1]]) for (let k = 0; k < n; k++) { x.save(); x.rotate(k * TAU / n + g); x.translate(0, -r * l * .52); x.fillStyle = radial(x, 0, r * l * .4, r * l * .95, P[2], P[1], P[0]); x.shadowColor = 'rgba(80,20,50,.35)'; x.shadowBlur = 7; x.beginPath(); x.ellipse(0, 0, r * l * .31, r * l * .46, 0, 0, TAU); x.fill(); x.restore(); } x.fillStyle = '#ffd35c'; for (let k = 0; k < 15; k++) { const a = k * 2.4, q = r * .035 * Math.sqrt(k) * 1.1; circulo(x, C(a) * q, S(a) * q, r * .036); x.fill(); } }); };
  const rama = i => sello('rama' + i, 240, (x, r) => { const [a, b] = [['#8fd0a0', '#2f7d57'], ['#c3dba0', '#5d8a45']][i]; x.strokeStyle = b; x.lineWidth = 4; x.beginPath(); x.moveTo(0, r * .95); x.quadraticCurveTo(12, 0, 0, -r * .9); x.stroke(); for (let k = 0; k < 9; k++) { const l = k % 2 ? 1 : -1, y = r * (.7 - k * .18); x.save(); x.translate(4, y); x.rotate(l * (.95 - k * .05)); x.fillStyle = lineal(x, 0, 0, 0, -r * .5, b, a); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(r * .2, -r * .28, 0, -r * .54); x.quadraticCurveTo(-r * .2, -r * .28, 0, 0); x.fill(); x.restore(); } });
  function flores(x, W, H, t, d, e) {
    const azul = d.tipo === 'bautizo' || d.tipo === 'comunion', cx = W / 2, cy = H / 2, q = suaveS((t - 3.35) / 1.45);
    fondo(x, W, H, radial(x, cx, H * .45, Math.max(W, H) * .7, ...(azul ? ['#4b82b8', '#1a3c70', '#0b1b3d'] : ['#2f7a70', '#0f3f42', '#061f25'])));
    x.save(); x.globalAlpha = .5; x.fillStyle = 'rgba(255,240,190,.10)'; for (let i = 0; i < 7; i++) { const a = 1.1 + i * .16 + S(t * .4 + i) * .03, r = H * 1.5; poli(x, [cx, -H * .15], [cx + C(a) * r, S(a) * r], [cx + C(a + .07) * r, S(a + .07) * r]); x.fill(); } x.restore();
    polvo(x, W, H, t, e, 34, true);
    if (q > 0) { const R = Math.hypot(W, H) * .56 * q + 1, g = x.createRadialGradient(cx, cy, R * .8, cx, cy, R + 60 * e); x.save(); x.globalCompositeOperation = 'destination-out'; circulo(x, cx, cy, R); x.fill(); x.restore(); g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(.7, 'rgba(255,240,190,.8)'); g.addColorStop(1, 'rgba(255,215,120,0)'); x.fillStyle = g; x.globalAlpha = 1 - tramo(q, .7, 1); circulo(x, cx, cy, R + 60 * e); x.fill(); x.globalAlpha = 1; }
    const N = 38, per = 2 * (W + H), sale = 1 + q * 1.1;
    for (const capa of [0, 1]) for (let i = 0; i < N; i++) {
      let s = (i + (capa ? 0 : .5)) / N * per, a, b; if (s < W) [a, b] = [s, 0]; else if ((s -= W) < H) [a, b] = [W, s]; else if ((s -= H) < W) [a, b] = [W - s, H]; else [a, b] = [0, H - (s - W)];
      const k = rebote((t - .1 - alAzar(i + capa * 70) * 1.5) / .8); if (k <= 0) continue; const dx = cx - a, dy = cy - b, l = Math.hypot(dx, dy), en = (15 + alAzar(i + 30) * 45) * e; a += dx / l * en; b += dy / l * en; const px = cx + (a - cx) * sale, py = cy + (b - cy) * sale, vai = S(t * 1.6 + i) * .07;
      if (capa) estampa(x, flor(i % 4), px, py, (54 + alAzar(i + 11) * 44) * e * k, i + vai * 2 + q * 1.5); else estampa(x, rama(i % 2), px, py, (105 + alAzar(i + 5) * 40) * e * k, Math.atan2(dy, dx) + Math.PI / 2 + (alAzar(i) - .5) * .9 + vai);
    }
    textos(x, W, H * .47, e, t, d, .7, 3.4, .56);
    x.save(); for (let i = 0; i < 26; i++) { const r = (alAzar(i + 9) * H + t * (50 + alAzar(i) * 70) * e) % H; x.save(); x.globalAlpha = .85 * (1 - tramo(t, 4.5, 4.95)); x.translate((alAzar(i + 44) + .05 * S(t + i)) * W, r); x.rotate(t + i); x.fillStyle = ['#f9b9cd', '#fff0f4', '#e6d2fa'][i % 3]; x.beginPath(); x.ellipse(0, 0, 11 * e, 6 * e, 0, 0, TAU); x.fill(); x.restore(); } x.restore();
    negro(x, W, H, t); borrar(x, W, H, tramo(t, 4.7, 4.98));
  }
  return { sobre, carroza, regalo, lujo, flores };
})();

function apertura(x, W, H, t, d) { // x: lienzo propio; tapa la escena y luego la descubre
  const a = APERTURAS[abreDe(d)]; if (!a) return portal(x, W, H, t, d);
  x.clearRect(0, 0, W, H); if (t >= CINE.dura) return; x.save(); x.lineJoin = 'round'; a(x, W, H, t, d, Math.min(W / 720, H / 1200)); x.restore();
}
