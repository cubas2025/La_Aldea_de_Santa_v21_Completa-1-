'use strict';
/* Dibujos propios: lazo, marco, cerezas, rosas, mariposas, pluma y velas. Sirven para los videos y la tarjeta. */
const TAU = Math.PI * 2;
const azar = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = x => { x = lim(x); return x * x * (3 - 2 * x); };
const ORO = ['#7a4e12', '#d9a441', '#fff1b8', '#c98a2b', '#f6d987', '#8a5a18'];

function oro(c, x0, y0, x1, y1) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  ORO.forEach((k, i) => g.addColorStop(i / (ORO.length - 1), k));
  return g;
}

function lazo(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.shadowColor = 'rgba(60,0,8,.35)'; c.shadowBlur = 18 * s; c.shadowOffsetY = 8 * s;
  const lado = m => {
    c.save(); c.scale(m, 1);
    const cola = c.createLinearGradient(0, 10, 120, 250);
    cola.addColorStop(0, '#5e0710'); cola.addColorStop(.35, '#b3121f'); cola.addColorStop(.65, '#8d0c18'); cola.addColorStop(1, '#c62230');
    c.fillStyle = cola; c.beginPath(); c.moveTo(4, 8); c.bezierCurveTo(50, 70, 95, 130, 150, 222); c.lineTo(98, 214); c.lineTo(76, 262);
    c.bezierCurveTo(48, 180, 18, 110, -6, 24); c.closePath(); c.fill();
    c.shadowColor = 'transparent';
    c.lineWidth = 2.2; c.lineCap = 'round';
    [[14, 40, 60, 130, 104, 208], [10, 50, 44, 140, 82, 236]].forEach((p, i) => { c.strokeStyle = i ? 'rgba(255,150,150,.35)' : 'rgba(60,0,8,.5)'; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke(); });
    c.shadowColor = 'rgba(60,0,8,.35)';
    const l = c.createRadialGradient(150, -55, 10, 110, -20, 165);
    l.addColorStop(0, '#e0404a'); l.addColorStop(.45, '#b51522'); l.addColorStop(1, '#5e0710');
    const lazada = () => { c.beginPath(); c.moveTo(10, -12); c.bezierCurveTo(50, -90, 150, -150, 206, -122); c.bezierCurveTo(238, -100, 214, -50, 226, -8); c.bezierCurveTo(236, 34, 214, 62, 184, 58); c.bezierCurveTo(120, 56, 60, 40, 10, 16); c.closePath(); };
    c.fillStyle = l; lazada(); c.fill(); c.shadowColor = 'transparent';
    c.save(); lazada(); c.clip();
    const den = c.createRadialGradient(205, -30, 5, 205, -30, 75); den.addColorStop(0, 'rgba(50,0,6,.75)'); den.addColorStop(1, 'rgba(50,0,6,0)');
    c.fillStyle = den; c.beginPath(); c.ellipse(215, -30, 38, 86, 0, 0, TAU); c.fill();
    [[-100, .55], [-66, .4], [-30, .5], [2, .35], [30, .5]].forEach(([yy, a], i) => {
      c.strokeStyle = `rgba(60,0,8,${a})`; c.lineWidth = 3 + i % 2 * 2; c.beginPath(); c.moveTo(12, 0); c.quadraticCurveTo(80, yy * .55, 175 + i * 6, yy); c.stroke();
      c.strokeStyle = 'rgba(255,170,170,.28)'; c.lineWidth = 2; c.beginPath(); c.moveTo(16, 3); c.quadraticCurveTo(84, yy * .55 + 8, 168 + i * 6, yy + 9); c.stroke();
    });
    c.restore(); c.restore();
  };
  lado(-1); lado(1);
  const n = c.createLinearGradient(-26, 0, 26, 0); n.addColorStop(0, '#6a0912'); n.addColorStop(.45, '#d3303c'); n.addColorStop(1, '#6a0912');
  c.fillStyle = n; c.beginPath(); c.moveTo(-24, -30); c.quadraticCurveTo(0, -42, 24, -30); c.quadraticCurveTo(34, 0, 24, 32); c.quadraticCurveTo(0, 42, -24, 32); c.quadraticCurveTo(-34, 0, -24, -30); c.fill();
  c.shadowColor = 'transparent'; c.strokeStyle = 'rgba(60,0,8,.55)'; c.lineWidth = 2;
  [-12, -2, 9].forEach(q => { c.beginPath(); c.moveTo(q, -32); c.quadraticCurveTo(q - 5, 0, q + 2, 33); c.stroke(); });
  c.restore();
}

function marcoOndulado(c, x, y, w, h, r, amp, grosor, color, fase = 0) {
  const pts = []; const L = 2 * (w - 2 * r) + 2 * (h - 2 * r) + TAU * r;
  const en = d => {
    d = ((d % L) + L) % L; const a = w - 2 * r, b = h - 2 * r, q = Math.PI / 2 * r;
    const arco = (cx, cy, a0, dd) => { const t = a0 + dd / r; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r, Math.cos(t), Math.sin(t)]; };
    if (d < a) return [x + r + d, y, 0, -1]; d -= a;
    if (d < q) return arco(x + w - r, y + r, -Math.PI / 2, d); d -= q;
    if (d < b) return [x + w, y + r + d, 1, 0]; d -= b;
    if (d < q) return arco(x + w - r, y + h - r, 0, d); d -= q;
    if (d < a) return [x + w - r - d, y + h, 0, 1]; d -= a;
    if (d < q) return arco(x + r, y + h - r, Math.PI / 2, d); d -= q;
    if (d < b) return [x, y + h - r - d, -1, 0]; d -= b;
    return arco(x + r, y + r, Math.PI, d);
  };
  const ondas = Math.round(L / (amp * 14));
  c.save(); c.strokeStyle = color; c.lineWidth = grosor; c.lineJoin = 'round';
  [0, 1].forEach(k => {
    c.beginPath();
    for (let i = 0; i <= 900; i++) { const d = L * i / 900, p = en(d), o = Math.sin(d / L * TAU * ondas + fase + k * .75) * amp + k * amp * .5; const X = p[0] + p[2] * o, Y = p[1] + p[3] * o; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
    c.closePath(); c.stroke();
  });
  c.restore(); return pts;
}

function hoja(c, x, y, l, a, claro = '#7f9a4e', oscuro = '#3f5a26') {
  c.save(); c.translate(x, y); c.rotate(a);
  const g = c.createLinearGradient(0, -l * .2, 0, l * .25); g.addColorStop(0, claro); g.addColorStop(1, oscuro);
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * .3, -l * .34, l * .75, -l * .26, l, 0); c.bezierCurveTo(l * .7, l * .26, l * .28, l * .26, 0, 0); c.fill();
  c.strokeStyle = 'rgba(30,45,15,.55)'; c.lineWidth = l * .018; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .5, -l * .03, l * .95, 0); c.stroke();
  for (let i = 1; i < 6; i++) { const q = l * i / 6.6; c.beginPath(); c.moveTo(q, -l * .01); c.lineTo(q + l * .1, -l * .13); c.moveTo(q, 0); c.lineTo(q + l * .1, l * .12); c.stroke(); }
  c.restore();
}

function cerezas(c, x, y, s, giro = 0) {
  c.save(); c.translate(x, y); c.rotate(giro); c.scale(s, s);
  c.lineCap = 'round'; c.strokeStyle = '#7b5a2c'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(30, -110); c.quadraticCurveTo(-20, -70, -36, -18); c.stroke();
  c.beginPath(); c.moveTo(30, -110); c.quadraticCurveTo(48, -50, 38, 2); c.stroke();
  c.lineWidth = 9; c.beginPath(); c.moveTo(26, -112); c.lineTo(36, -114); c.stroke();
  hoja(c, 28, -108, 82, Math.PI - .12);
  [[-38, 14, 36], [40, 34, 38]].forEach(([a, b, r]) => {
    const g = c.createRadialGradient(a - r * .35, b - r * .4, r * .08, a, b, r * 1.05);
    g.addColorStop(0, '#ff8d8d'); g.addColorStop(.22, '#d6202f'); g.addColorStop(.7, '#96091a'); g.addColorStop(1, '#4e030d');
    c.fillStyle = g; c.beginPath(); c.moveTo(a, b - r * .82); c.bezierCurveTo(a + r * .7, b - r * 1.25, a + r * 1.25, b - r * .3, a + r * .9, b + r * .4); c.bezierCurveTo(a + r * .55, b + r * 1.12, a - r * .55, b + r * 1.12, a - r * .9, b + r * .4); c.bezierCurveTo(a - r * 1.25, b - r * .3, a - r * .7, b - r * 1.25, a, b - r * .82); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(a - r * .42, b - r * .38, r * .13, r * .26, .6, 0, TAU); c.fill();
  });
  c.restore();
}

function rosa(c, x, y, r, sem = 1, tonos = ['#f0525e', '#b01020', '#560610']) {
  c.save(); c.translate(x, y); c.rotate(azar(sem) * TAU);
  const anillos = [[1, 7], [.8, 6], [.61, 5], [.43, 4], [.28, 3]];
  anillos.forEach(([k, n], i) => {
    for (let j = 0; j < n; j++) {
      const a = j / n * TAU + i * .55 + azar(sem * 9 + i * 13 + j) * .25, R = r * k;
      c.save(); c.rotate(a); c.translate(R * .42, 0);
      const g = c.createRadialGradient(-R * .25, 0, R * .04, 0, 0, R * .68);
      g.addColorStop(0, tonos[2]); g.addColorStop(.62, tonos[1]); g.addColorStop(.94, tonos[0]); g.addColorStop(1, '#ffc0bd');
      c.shadowColor = 'rgba(40,0,6,.55)'; c.shadowBlur = R * .16; c.fillStyle = g;
      c.beginPath(); c.moveTo(-R * .42, 0); c.bezierCurveTo(-R * .3, -R * .72, R * .42, -R * .74, R * .56, -R * .12); c.bezierCurveTo(R * .66, R * .06, R * .6, R * .2, R * .52, R * .24); c.bezierCurveTo(R * .3, R * .74, -R * .3, R * .66, -R * .42, 0); c.fill();
      c.restore();
    }
  });
  c.strokeStyle = 'rgba(60,2,10,.8)'; c.lineWidth = r * .035; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < 60; i++) { const a = i * .19, q = r * .012 * i * .32; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.stroke();
  c.restore();
}

function mariposa(c, x, y, s, aleteo, giro, alfa = 1, tono = 'oro') {
  c.save(); c.translate(x, y); c.rotate(giro); c.scale(s, s); c.globalAlpha *= alfa;
  const roja = tono === 'roja';
  c.shadowColor = roja ? 'rgba(160,10,30,.35)' : 'rgba(255,214,120,.95)'; c.shadowBlur = (roja ? 6 : 26) * s;
  [-1, 1].forEach(m => {
    c.save(); c.scale(m * (.28 + .72 * aleteo), 1);
    const g = c.createRadialGradient(8, 0, 4, 40, -20, 95);
    if (roja) { g.addColorStop(0, '#5e0710'); g.addColorStop(.5, '#c21a2a'); g.addColorStop(1, '#ee7f86'); }
    else { g.addColorStop(0, '#fffbe6'); g.addColorStop(.45, '#ffdf8f'); g.addColorStop(1, 'rgba(222,150,40,.6)'); }
    c.fillStyle = g;
    c.beginPath(); c.moveTo(2, 0); c.bezierCurveTo(20, -70, 80, -92, 92, -62); c.bezierCurveTo(98, -30, 60, 4, 2, 6); c.fill();
    c.beginPath(); c.moveTo(2, 4); c.bezierCurveTo(50, 2, 78, 26, 66, 52); c.bezierCurveTo(50, 78, 18, 50, 2, 10); c.fill();
    c.shadowBlur = 0; c.strokeStyle = roja ? 'rgba(70,0,10,.55)' : 'rgba(150,90,10,.5)'; c.lineWidth = 1.6;
    [[88, -60], [80, -38], [62, -18], [62, 44], [38, 58]].forEach(p => { c.beginPath(); c.moveTo(3, 2); c.quadraticCurveTo(p[0] * .45, p[1] * .7, p[0], p[1]); c.stroke(); });
    c.restore();
  });
  c.fillStyle = roja ? '#3a0208' : '#7a4a10'; c.beginPath(); c.ellipse(0, 4, 3.4, 20, 0, 0, TAU); c.fill();
  c.strokeStyle = c.fillStyle; c.lineWidth = 1.5; [-1, 1].forEach(m => { c.beginPath(); c.moveTo(0, -14); c.quadraticCurveTo(m * 6, -32, m * 15, -38); c.stroke(); });
  c.restore();
}

/* La punta de la pluma queda exactamente en (x, y). */
function pluma(c, x, y, s, giro) {
  c.save(); c.translate(x, y); c.rotate(giro); c.scale(s, s);
  c.shadowColor = 'rgba(120,70,10,.6)'; c.shadowBlur = 8 * s;
  c.fillStyle = oro(c, -5, -46, 6, 0); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-7, -14, -7, -30, -4, -48); c.lineTo(4, -48); c.bezierCurveTo(7, -30, 7, -14, 0, 0); c.fill();
  c.shadowBlur = 0; c.strokeStyle = '#5b3608'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, -2); c.lineTo(0, -24); c.stroke();
  const eje = t => [Math.sin(t * 1.7) * 20 * t, -46 - t * 215];
  c.shadowColor = 'rgba(120,0,16,.5)'; c.shadowBlur = 12 * s;
  [-1, 1].forEach(m => {
    const g = c.createLinearGradient(0, -60, m * 38, -250); g.addColorStop(0, '#6d0813'); g.addColorStop(.5, '#d12c3a'); g.addColorStop(1, '#ffd3a8');
    c.fillStyle = g; c.beginPath(); c.moveTo(...eje(.14));
    for (let i = 0; i <= 44; i++) { const t = .14 + .86 * i / 44, p = eje(t), an = Math.sin(Math.PI * Math.pow((t - .14) / .86, .75)) * (m > 0 ? 40 : 29) * (i % 7 === 3 ? .82 : 1); c.lineTo(p[0] + m * an, p[1] - an * .42); }
    for (let i = 20; i >= 0; i--) c.lineTo(...eje(.14 + .86 * i / 20)); c.fill();
  });
  c.shadowBlur = 0; c.lineWidth = .9;
  for (let i = 2; i < 34; i++) { const t = .14 + .86 * i / 35, p = eje(t); [-1, 1].forEach(m => { const an = Math.sin(Math.PI * Math.pow((t - .14) / .86, .75)) * (m > 0 ? 36 : 26); c.strokeStyle = i % 2 ? 'rgba(255,225,190,.35)' : 'rgba(70,0,10,.3)'; c.beginPath(); c.moveTo(...p); c.lineTo(p[0] + m * an, p[1] - an * .5); c.stroke(); }); }
  c.strokeStyle = '#ffe7b0'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(...eje(i / 20)); c.stroke();
  c.restore();
}

let CHISPA;
function destello(c, x, y, r, a) {
  if (a <= 0 || r <= 0) return;
  if (!CHISPA) {
    CHISPA = document.createElement('canvas'); CHISPA.width = CHISPA.height = 312; const k = CHISPA.getContext('2d'); k.translate(156, 156); const R = 120;
    const g = k.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, 'rgba(255,252,230,1)'); g.addColorStop(.25, 'rgba(255,214,120,.75)'); g.addColorStop(1, 'rgba(255,180,60,0)');
    k.fillStyle = g; k.beginPath(); k.arc(0, 0, R, 0, TAU); k.fill();
    k.fillStyle = 'rgba(255,250,225,.95)'; [0, Math.PI / 2].forEach(q => { k.save(); k.rotate(q); k.beginPath(); k.moveTo(-R * 1.2, 0); k.quadraticCurveTo(0, -R * .1, R * 1.2, 0); k.quadraticCurveTo(0, R * .1, -R * 1.2, 0); k.fill(); k.restore(); });
  }
  const g0 = c.globalAlpha, m = r * 1.3; c.globalAlpha = g0 * Math.min(1, a); c.drawImage(CHISPA, x - m, y - m, m * 2, m * 2); c.globalAlpha = g0;
}

function vela(c, x, y, h, t, sem) {
  c.save(); c.translate(x, y);
  const f = .5 + .5 * Math.sin(t * 9 + sem) * Math.sin(t * 5.3 + sem * 2);
  const halo = c.createRadialGradient(0, -h - 34, 4, 0, -h - 34, 250 + f * 26); halo.addColorStop(0, `rgba(255,205,110,${.5 + f * .1})`); halo.addColorStop(1, 'rgba(255,160,60,0)');
  c.globalCompositeOperation = 'lighter'; c.fillStyle = halo; c.fillRect(-300, -h - 330, 600, 600); c.globalCompositeOperation = 'source-over';
  const g = c.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, '#c9ac80'); g.addColorStop(.4, '#fff6df'); g.addColorStop(1, '#bb9360');
  c.fillStyle = g; c.beginPath(); c.moveTo(-30, 0); c.lineTo(-30, -h); c.quadraticCurveTo(0, -h - 12, 30, -h + 4); c.lineTo(30, 0); c.fill();
  c.strokeStyle = '#3a220d'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -h - 2); c.lineTo(1, -h - 16); c.stroke();
  const d = Math.sin(t * 3.1 + sem) * 5, fh = 52 + f * 9;
  const l = c.createRadialGradient(0, -h - 22, 2, 0, -h - 32, 38); l.addColorStop(0, '#fffdf0'); l.addColorStop(.5, '#ffd469'); l.addColorStop(1, 'rgba(255,120,20,.55)');
  c.fillStyle = l; c.beginPath(); c.moveTo(0, -h - 8); c.bezierCurveTo(-20, -h - 24, -8 + d * .5, -h - 42, d, -h - 10 - fh); c.bezierCurveTo(10 + d * .5, -h - 42, 20, -h - 24, 0, -h - 8); c.fill();
  c.restore();
}

