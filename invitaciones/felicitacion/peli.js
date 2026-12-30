'use strict';
/* Plantilla «Felicitación y dedicatoria»: dos películas en rojo cereza, crema y dorado con los datos del cliente.
   Todo se dibuja en el navegador (usa felicitacion/arte.js). Nada se sube. Se trabaja en 1080 x 2400 y se pinta a E de tamaño. */
const FELI = (() => {
  const W = 1080, H = 2400, E = 2 / 3, BOD = '"Bodoni MT","Bodoni 72",Didot,Georgia,serif', L = 'Vibes,cursive';
  const lienzo = (w, h) => { const q = document.createElement('canvas'); q.width = Math.ceil(w * E); q.height = Math.ceil(h * E); const k = q.getContext('2d'); k.scale(E, E); return [q, k]; };
  const pieza = (w, h, f) => { const [q, k] = lienzo(w, h); f(k); return q; };
  const MOTIVOS = {
    cumple: { n: 'Cumpleaños', a: '¡Feliz cumpleaños,', b: 'Feliz cumpleaños', s: 'hoy celebramos tu vida' },
    grado: { n: 'Graduación', a: '¡Felicidades,', b: 'Lo lograste', s: 'tu esfuerzo hoy tiene premio' },
    amor: { n: 'Aniversario', a: '¡Feliz aniversario,', b: 'Feliz aniversario', s: 'hoy celebramos nuestro amor' },
    otro: { n: 'Otra ocasión especial', a: '¡Felicidades,', b: 'Con todo mi cariño', s: 'hoy es un día muy especial' },
  };
  const FRASES = ['Tu luz hace especial cada día', 'Que cada sueño encuentre su camino', 'Un corazón lleno de magia', 'Rodeada de amor', 'Siempre estaremos contigo', 'Momentos que valen oro'];
  let fijas = null;
  function piezas() { // dibujos que no cambian: se hacen una sola vez
    if (fijas) return fijas; const P = {};
    const brillo = (k, n, a) => { for (let i = 0; i < n; i++) { const x = azar(i) * W, y = azar(i + 99) * H, r = 14 + azar(i + 7) * 70, g = k.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,200,110,${a + azar(i + 3) * .14})`); g.addColorStop(1, 'rgba(255,180,90,0)'); k.fillStyle = g; k.fillRect(x - r, y - r, 2 * r, 2 * r); } };
    const radial = (k, cs, r = 1250) => { const g = k.createRadialGradient(W / 2, H * .45, 90, W / 2, H / 2, r); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); k.fillStyle = g; k.fillRect(0, 0, W, H); };
    P.rojo = pieza(W, H, k => { radial(k, ['#850f20', '#430713', '#160106']); brillo(k, 80, .05); });
    P.claro = pieza(W, H, k => { radial(k, ['#fffdf7', '#fbecd6', '#eec9a0'], 1200); marcoOndulado(k, 44, 44, W - 88, H - 88, 80, 9, 5, '#a01222'); cerezas(k, 165, H - 125, .8, -.1); cerezas(k, W - 165, H - 125, .8, .15); });
    P.noche = pieza(W, H, k => { const g = k.createLinearGradient(0, 0, 0, H); ['#0d0820', '#2a0d33', '#5a1230', '#2a0510'].forEach((c, i) => g.addColorStop(i / 3, c)); k.fillStyle = g; k.fillRect(0, 0, W, H); for (let i = 0; i < 170; i++) { k.fillStyle = `rgba(255,240,215,${.2 + azar(i) * .6})`; const r = 1 + azar(i + 4) * 2.4; k.fillRect(azar(i + 9) * W, azar(i + 17) * H, r, r); } brillo(k, 26, .03); });
    P.farol = pieza(150, 210, k => { let g = k.createRadialGradient(75, 120, 10, 75, 110, 75); g.addColorStop(0, 'rgba(255,170,70,.55)'); g.addColorStop(1, 'rgba(255,120,40,0)'); k.fillStyle = g; k.fillRect(0, 0, 150, 210); g = k.createLinearGradient(0, 40, 0, 165); g.addColorStop(0, '#d9583a'); g.addColorStop(.6, '#ff9d4a'); g.addColorStop(1, '#ffe9a8'); k.fillStyle = g; k.beginPath(); k.moveTo(48, 160); k.bezierCurveTo(26, 110, 26, 55, 50, 42); k.quadraticCurveTo(75, 32, 100, 42); k.bezierCurveTo(124, 55, 124, 110, 102, 160); k.closePath(); k.fill(); k.strokeStyle = 'rgba(120,40,10,.5)'; k.lineWidth = 2; k.stroke(); k.fillStyle = '#fff6cf'; k.beginPath(); k.ellipse(75, 160, 27, 6, 0, 0, TAU); k.fill(); });
    P.ramo = pieza(W, 420, k => { const R = [[60, 290, 96], [200, 345, 104], [350, 310, 80], [500, 365, 96], [650, 318, 84], [800, 352, 104], [955, 296, 98], [1050, 372, 84], [10, 390, 84], [290, 405, 70], [585, 408, 64], [885, 408, 72]]; R.forEach((r, i) => { for (let j = 0; j < 3; j++) hoja(k, r[0], r[1], r[2] * 1.65, -Math.PI / 2 + (j - 1) * .85 + (azar(i * 5 + j) - .5) * .7, '#6f8c43', '#2c421a'); }); R.forEach((r, i) => rosa(k, r[0], r[1], r[2], i + 1, i % 3 === 1 ? ['#ffe9d0', '#f0c9a0', '#b5703f'] : undefined)); });
    P.telon = pieza(W / 2 + 60, H, k => { for (let x = 0; x < W / 2 + 60; x += 3) { const s = .5 + .5 * Math.sin(x * .062 + Math.sin(x * .02) * 1.6); k.fillStyle = `rgb(${70 + s * 105},${3 + s * 17},${12 + s * 22})`; k.fillRect(x, 0, 4, H); } const g = k.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(.25, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); k.fillStyle = g; k.fillRect(0, 0, W, H); k.fillStyle = oro(k, 0, 0, 0, H); k.fillRect(W / 2 + 46, 0, 10, H); });
    P.lazo = pieza(520, 420, k => lazo(k, 260, 120, .86));
    P.papel = pieza(W, 2090, k => { const p = HOJA; k.save(); k.shadowColor = 'rgba(0,0,0,.6)'; k.shadowBlur = 40; k.shadowOffsetY = 16; let g = k.createLinearGradient(0, p.y, W, p.y + p.h); g.addColorStop(0, '#fffaf0'); g.addColorStop(.5, '#fbeed8'); g.addColorStop(1, '#f2dcb9'); k.fillStyle = g; k.beginPath(); k.roundRect(p.x, p.y, p.w, p.h, 34); k.fill(); k.restore(); k.save(); k.beginPath(); k.roundRect(p.x, p.y, p.w, p.h, 34); k.clip(); g = k.createRadialGradient(W / 2, p.y + p.h / 2, 420, W / 2, p.y + p.h / 2, 860); g.addColorStop(0, 'rgba(160,95,30,0)'); g.addColorStop(1, 'rgba(140,75,20,.33)'); k.fillStyle = g; k.fillRect(p.x, p.y, p.w, p.h); k.restore(); marcoOndulado(k, p.x + 40, p.y + 40, p.w - 80, p.h - 80, 60, 7, 4, '#a01222'); cerezas(k, p.x + p.w - 92, p.y + 178, .82, .1); cerezas(k, p.x + 92, p.y + p.h - 104, .7, -.12); lazo(k, W / 2, p.y + 18, .86); });
    for (const tono of ['oro', 'roja']) P['m' + tono] = pieza(260, 260, k => mariposa(k, 130, 140, 1, 1, 0, 1, tono));
    P.pluma = pieza(200, 330, k => pluma(k, 90, 312, 1, 0));
    return fijas = P;
  }
  const HOJA = { x: 92, y: 330, w: 896, h: 1500 };

  function armar(cv, d, que) {
    cv.width = W * E; cv.height = H * E; const C = cv.getContext('2d'), P = piezas(), M = MOTIVOS[d.motivo] || MOTIVOS.cumple, nombre = d.nombre.trim() || 'Valentina', corto = nombre.split(/\s+/)[0], firma = d.firma.trim(), num = d.motivo === 'otro' ? '' : String(d.edad || '').trim();
    const pon = (q, x, y, w, h) => C.drawImage(q, x, y, w ?? q.width / E, h ?? q.height / E);
    const TX = (a, b, c, e, k = C) => { const g = k.createLinearGradient(a, b, c, e); ['#f3c766', '#fff6d2', '#eab84f', '#fff0bd', '#f0c263'].forEach((z, i) => g.addColorStop(i / 4, z)); return g; };
    const mari = (x, y, s, al, gi, a, tono) => { const q = P['m' + (tono || 'oro')], m = q.width / 2, z = .28 + .72 * al; C.save(); C.translate(x, y); C.rotate(gi); C.scale(s * z, s); C.globalAlpha *= a; C.drawImage(q, 0, 0, m, q.height, -130, -140, 130, 260); C.drawImage(q, m, 0, m, q.height, 0, -140, 130, 260); C.restore(); };
    const hechos = new Map(), hecho = (key, tam, f) => { if (!hechos.has(key)) hechos.set(key, pieza(W, tam * 2, f)); return hechos.get(key); };
    const cabe = (s, tam, ancho = 960, f = L, peso = '') => { C.font = `${peso} ${tam}px ${f}`; const w = C.measureText(s).width; return w > ancho ? tam * ancho / w : tam; };
    function texto(s, y, tam, u, claro) { // se escribe de izquierda a derecha con brillo en la punta
      if (!s || u <= 0) return; u = lim(u); tam = cabe(s, tam); if (u >= 1) return pon(hecho(s + tam + !!claro, tam, k => { k.font = `${tam}px ${L}`; const an = k.measureText(s).width, x0 = W / 2 - an / 2, y = tam * 1.4; k.shadowColor = claro ? 'rgba(255,255,255,.9)' : 'rgba(20,0,8,.95)'; k.shadowBlur = 10; k.fillStyle = claro ? '#8b0c1b' : TX(x0, y - tam, x0 + an, y, k); if (!claro) k.fillText(s, x0, y); k.fillText(s, x0, y); }), 0, y - tam * 1.4);
      C.save(); C.font = `${tam}px ${L}`; const an = C.measureText(s).width, x0 = W / 2 - an / 2, x = x0 - 30 + (an + 90) * u;
      C.beginPath(); C.rect(0, y - tam * 1.3, x, tam * 2); C.clip(); C.textAlign = 'left'; C.shadowColor = claro ? 'rgba(255,255,255,.9)' : 'rgba(0,0,0,.75)'; C.shadowBlur = 10; C.fillStyle = claro ? '#8b0c1b' : TX(x0, y - tam, x0 + an, y); C.fillText(s, x0, y); C.restore();
      if (u < 1) { destello(C, x, y - tam * .28, 38, 1); for (let i = 0; i < 8; i++) destello(C, x - azar(i + Math.floor(u * 40)) * 90, y - tam * .3 + (azar(i * 3 + Math.floor(u * 40)) - .4) * 90, 9, .8); }
    }
    const petalos = (t, n = 14) => { for (let i = 0; i < n; i++) { const v = 90 + azar(i) * 110, y = (t * v + azar(i + 3) * 2100) % (H + 180) - 90, x = azar(i + 8) * W + Math.sin(t * .9 + i) * 80, s = 12 + azar(i + 2) * 15; C.save(); C.translate(x, y); C.rotate(t * (.6 + azar(i)) + i); C.scale(1, .35 + .6 * Math.abs(Math.sin(t * 1.3 + i))); C.globalAlpha *= .85; C.fillStyle = ['#c21a2a', '#e4505c', '#8d0c18', '#ffd9c4'][i % 4]; C.beginPath(); C.moveTo(0, s); C.bezierCurveTo(-s * 1.3, 0, -s * .7, -s * 1.1, 0, -s * .7); C.bezierCurveTo(s * .7, -s * 1.1, s * 1.3, 0, 0, s); C.fill(); C.restore(); } };
    const chispas = (t, n = 28) => { for (let i = 0; i < n; i++) { const v = 18 + azar(i) * 40, y = H - ((t * v + azar(i + 5) * H) % (H + 60)) + 30; destello(C, azar(i + 9) * W + Math.sin(t * .6 + i) * 34, y, 4 + azar(i + 2) * 9, .25 + .6 * Math.abs(Math.sin(t * 1.5 + i))); } };
    const mariposas = (t, tono) => [0, 1, 2].forEach(i => { const v = t * (.3 + i * .06) + i * 2.1; mari(W / 2 + Math.sin(v * 1.3 + i) * 480, [240, 2010, 2080][i] + Math.sin(v * 2.1) * 60, .85 - i * .14, .5 + .5 * Math.sin(t * (9 + i)), Math.cos(v * 1.3 + i) * .5, 1, tono); });
    const flores = u => pon(P.ramo, 0, H - 400 + (1 - suave(u)) * 420);
    function cielo(t) { pon(P.noche, 0, 0, W, H); for (let i = 0; i < 24; i++) { const s = .25 + azar(i + 2) * azar(i + 6) * 1.5, v = 26 + s * 60, y = H + 160 - ((t * v + azar(i + 11) * (H + 400)) % (H + 400)), x = azar(i + 21) * W + Math.sin(t * .5 + i) * 34; const tras = suave((y - 620) / 260) * (1 - suave((y - 1760) / 240)) * (1 - suave((Math.abs(x - W / 2) - 380) / 130)); C.save(); C.globalAlpha *= (.55 + .4 * Math.min(1, s)) * (1 - .86 * tras); C.translate(x, y); C.rotate(Math.sin(t * .8 + i) * .07); pon(P.farol, -75 * s, -105 * s, 150 * s, 210 * s); C.restore(); } }
    function fuegos(u, n, cada) { for (let k = 0; k < n; k++) { const v = (u - k * cada) / 1.9; if (v <= 0 || v >= 1) continue; const cx = W * (.12 + .76 * azar(k + 40)), cy = H * (.07 + .23 * azar(k + 41)) + (k % 4 === 3 ? 1300 : 0), R = 230 + azar(k) * 190, tono = [['#ffd76a', '#fff3c4'], ['#ff6b78', '#ffd3a8'], ['#fff', '#f3b53a']][k % 3];
      C.save(); C.globalAlpha *= (1 - v) * (1 - v * .3); for (let c = 0; c < 2; c++) { C.fillStyle = tono[c]; C.beginPath(); for (let i = c; i < 52; i += 2) { const a = i / 52 * TAU, r = R * (1 - Math.pow(1 - v, 3)) * (c ? 1 : .64); for (let s = 0; s < 3; s++) { const x = cx + Math.cos(a) * (r - s * 17 * (1 - v)), y = cy + Math.sin(a) * (r - s * 17 * (1 - v)) + v * v * 90; C.moveTo(x + 5 - s, y); C.arc(x, y, 5 - s, 0, TAU); } } C.fill(); } C.restore(); if (v < .12) destello(C, cx, cy, 170, 1 - v / .12); } }
    function rotulo(s, y, tam, f, brillo, peso = '') { tam = cabe(s, tam, 980, f, peso); pon(hecho(s + tam + f, tam, k => { const b = tam * 1.4; k.font = `${peso} ${tam}px ${f}`; k.textAlign = 'center'; k.shadowColor = 'rgba(30,0,10,.9)'; k.shadowBlur = 14; k.fillStyle = '#f3c766'; k.fillText(s, W / 2, b); k.shadowColor = 'rgba(255,190,70,.8)'; k.shadowBlur = brillo; k.fillStyle = f === L ? TX(110, b - tam, 970, b, k) : oro(k, 240, b - tam, 840, b); k.fillText(s, W / 2, b); }), -W / 2, y - tam * 1.4); }
    const fundidos = (t, DUR) => { const o = Math.max(1 - suave(t / .5), suave((t - DUR + 1.1) / 1)); if (o > 0) { C.fillStyle = `rgba(10,0,3,${o})`; C.fillRect(0, 0, W, H); } };
    const base = () => { C.setTransform(E, 0, 0, E, 0, 0); C.globalAlpha = 1; C.globalCompositeOperation = 'source-over'; C.shadowColor = 'transparent'; C.textBaseline = 'alphabetic'; };

    if (que === 'd') return carta();

    /* ---------- FELICITACIÓN ---------- */
    const recorta = (k, f, x, y, w, h) => { const e = Math.max(w / f.width, h / f.height), sw = w / e, sh = h / e; k.imageSmoothingQuality = 'high'; k.drawImage(f, (f.width - sw) / 2, (f.height - sh) * .3, sw, sh, x, y, w, h); };
    const FOT = d.fotos.map((f, i) => { // cada foto se prepara una vez con su marco
      const forma = i % 4, ap = f.img.width > f.img.height * 1.05, w = forma ? (ap ? 850 : 800) : 700, h = forma ? (ap ? 700 : 1010) : 875, m = 100;
      const q = pieza(w + 2 * m, h + 2 * m + 90, k => { k.translate(m + w / 2, m + h / 2); k.save(); k.shadowColor = 'rgba(40,5,5,.55)'; k.shadowBlur = 30; k.shadowOffsetY = 14;
        if (forma === 0) { k.fillStyle = oro(k, -w / 2, -h / 2, w / 2, h / 2); k.beginPath(); k.ellipse(0, 0, w / 2 + 34, h / 2 + 34, 0, 0, TAU); k.fill(); k.restore(); k.strokeStyle = 'rgba(110,60,10,.6)'; k.lineWidth = 4; k.beginPath(); k.ellipse(0, 0, w / 2 + 18, h / 2 + 18, 0, 0, TAU); k.stroke(); k.save(); k.beginPath(); k.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU); k.clip(); recorta(k, f.img, -w / 2, -h / 2, w, h); k.restore();
          const R = [[-300, 340, 62, 3], [-215, 405, 72, 5], [-120, 440, 52, 8], [300, 340, 62, 4], [215, 405, 72, 6], [120, 440, 52, 9]]; R.forEach(r => { hoja(k, r[0], r[1], 118, r[0] < 0 ? 2.7 : .4); hoja(k, r[0], r[1], 100, r[0] < 0 ? 3.7 : -.6); }); R.forEach((r, j) => rosa(k, r[0], r[1], r[2], r[3], j % 3 === 1 ? ['#ffe9d0', '#f0c9a0', '#b5703f'] : undefined)); return; }
        if (forma === 3) { k.fillStyle = '#fffdf8'; k.fillRect(-w / 2 - 24, -h / 2 - 24, w + 48, h + 110); k.restore(); recorta(k, f.img, -w / 2, -h / 2, w, h); k.fillStyle = 'rgba(214,160,60,.78)'; k.translate(0, -h / 2 - 24); k.rotate(-.04); k.fillRect(-80, -22, 160, 44); return; }
        k.fillStyle = oro(k, -w / 2, -h / 2, w / 2, h / 2); k.fillRect(-w / 2 - 26, -h / 2 - 26, w + 52, h + 52); k.restore(); k.strokeStyle = 'rgba(90,50,8,.65)'; k.lineWidth = 3; k.strokeRect(-w / 2 - 17, -h / 2 - 17, w + 34, h + 34); k.fillStyle = '#fff8ea'; k.fillRect(-w / 2 - 9, -h / 2 - 9, w + 18, h + 18); recorta(k, f.img, -w / 2, -h / 2, w, h); });
      const chico = document.createElement('canvas'); chico.width = 14; chico.height = 30; const kc = chico.getContext('2d'), e = Math.max(14 / f.img.width, 30 / f.img.height); kc.imageSmoothingQuality = 'high'; kc.drawImage(f.img, 7 - f.img.width * e / 2, 15 - f.img.height * e / 2, f.img.width * e, f.img.height * e);
      const fondo = pieza(W, H, k => { k.imageSmoothingQuality = 'high'; k.drawImage(chico, 0, 0, W, H); k.fillStyle = 'rgba(60,4,16,.55)'; k.fillRect(0, 0, W, H); });
      C.font = `118px ${L}`; const pal = (f.frase || '').trim().split(/\s+/), ls = []; let l = ''; for (const p of pal) { const s = l ? l + ' ' + p : p; if (l && C.measureText(s).width > 860) { ls.push(l); l = p; } else l = s; } if (l) ls.push(l);
      return { q, fondo, forma, w, h, m, ls: ls.slice(0, 3) };
    });
    const T1 = 3.2, T2 = 11.4, PF = 6, T3 = T2 + Math.max(1, FOT.length) * PF, DUR = T3 + 9;
    const ESC = [[0, T1 + .1, t => {
      pon(P.rojo, 0, 0, W, H); chispas(t); const n = Math.min(2, Math.floor(t / 1.05)), u = t / 1.05 - n, a = -Math.PI / 2 + TAU * lim(u); C.save(); C.translate(W / 2, H / 2); C.strokeStyle = oro(C, -300, -300, 300, 300); C.lineWidth = 10; C.beginPath(); C.arc(0, 0, 310, 0, TAU); C.stroke(); C.lineWidth = 26; C.beginPath(); C.arc(0, 0, 345, -Math.PI / 2, a); C.stroke(); destello(C, Math.cos(a) * 345, Math.sin(a) * 345, 60, 1);
      const s = 1.5 - .5 * suave(u * 3.4); C.scale(s, s); C.globalAlpha = lim(u * 6) * (1 - suave((u - .82) / .18)); rotulo(String(3 - n), 145, 430, BOD, 20, '700'); C.restore();
    }], [T1, T2, (t, u) => {
      cielo(t); petalos(t, 12); mariposas(t, 'oro'); u -= 1; const j = suave((u - .5) / .8), y = num ? 1430 : 1180;
      if (u > -.6) for (let i = 0; i < 26; i++) { const e = suave((u + .6 - i * .03) / 1.1), a0 = azar(i) * TAU, r = (1 - e) * 1300; destello(C, W / 2 + (azar(i + 3) - .5) * 560 + Math.cos(a0 + e * 2.6) * r, 860 + (azar(i + 5) - .5) * 460 + Math.sin(a0 + e * 2.6) * r, 46, 1 - j); }
      if (num && j > 0) { C.save(); C.globalAlpha = j; C.translate(W / 2, 0); rotulo(num, 1130, 760, BOD, 30, '700'); C.restore(); }
      texto(nombre, y, 168, (u - 1.2) / 1.4); texto(M.s, y + 150, 92, (u - 2.8) / 1.3); flores(u / 1.6); const ab = suave((t - T1) / 1.7) * (W / 2 + 90); if (ab < W / 2 + 89) { pon(P.telon, -60 - ab, 0); C.save(); C.translate(W, 0); C.scale(-1, 1); pon(P.telon, -60 - ab, 0); C.restore(); }
    }]];
    if (!FOT.length) ESC.push([T2, T3, (t, u) => { pon(P.claro, 0, 0, W, H); petalos(t); mariposas(t, 'roja'); pon(P.lazo, W / 2 - 260, 420); texto('Que cada sueño', 1130, 138, (u - .6) / 1.2, 1); texto('encuentre su camino', 1290, 138, (u - 1.9) / 1.3, 1); }]);
    FOT.forEach((f, i) => ESC.push([T2 + i * PF, T2 + (i + 1) * PF, (t, u) => {
      const claro = f.forma === 0 || f.forma === 3, e = suave(u / 1.1), z = 1 + u * .01, cy = 1010, lado = i % 2 ? -1 : 1; pon(claro ? P.claro : f.forma === 1 ? f.fondo : P.rojo, 0, 0, W, H); if (!claro) chispas(t); petalos(t); mariposas(t, claro ? 'roja' : 'oro');
      C.save(); C.translate(W / 2 + (f.forma ? (1 - e) * 950 * lado : 0), cy + (f.forma ? 0 : (1 - e) * 160)); C.rotate(f.forma ? ((1 - e) * .2 - .02) * lado : 0); const s = (f.forma ? 1 : .86 + .14 * e) * z; C.scale(s, s); pon(f.q, -f.m - f.w / 2, -f.m - f.h / 2); C.restore(); if (f.forma === 0) pon(P.lazo, W / 2 - 260, 330);
      const y0 = Math.max(1560, cy + f.h / 2 + 210); f.ls.forEach((l, k) => texto(l, y0 + k * 135, 118, (u - 1.1 - k * 1) / 1.1, claro)); if (f.forma === 2) flores((u - .4) / 1.4);
    }]));
    ESC.push([T3, DUR, (t, u) => {
      cielo(t); fuegos(u, 7, .9); petalos(t); mariposas(t, 'oro'); const e = suave((u - .3) / .9); C.save(); C.globalAlpha *= e; C.translate(W / 2, 1120); C.scale(.8 + .2 * e, .8 + .2 * e); rotulo(M.a, -60, 146, L, 24); rotulo(corto + '!', 200, 270, L, 24); C.restore();
      if (firma) { texto('Con todo el amor de', 1500, 84, (u - 1.8) / 1.3); texto(firma, 1640, 128, (u - 3.1) / 1.4); } flores(u / 1.2);
    }]);
    const copia = document.createElement('canvas'); copia.width = cv.width; copia.height = cv.height; const kc = copia.getContext('2d');
    return { DUR, muestra: T2 - 1.5, baja: [], pinta(t) {
      base(); ESC.forEach(([a, b, f], i) => { const cruza = i > 1; if (t < a || t >= b + (cruza && i < ESC.length - 1 ? .6 : 0)) return; const v = cruza ? suave((t - a) / .6) : 1; if (v < 1) kc.drawImage(cv, 0, 0); f(t, t - a); if (v < 1) { C.save(); C.globalAlpha = 1 - v; C.drawImage(copia, 0, 0, W, H); C.restore(); for (let q = 0; q < 26; q++) destello(C, W * (v * 1.4 - .2) + (azar(q) - .5) * 300, azar(q + 4) * H, 14 + azar(q + 1) * 26, Math.sin(v * Math.PI)); } }); fundidos(t, DUR);
    } };

    /* ---------- DEDICATORIA ---------- */
    function carta() {
      const VEL = 10.5, INICIO = 4.6, INC = .42, HOJAS = [], ANCHO = 740; const parte = (s, tam) => { C.font = `${tam}px ${L}`; const o = []; let l = ''; for (const p of s.trim().split(/\s+/)) { const q = l ? l + ' ' + p : p; if (l && C.measureText(q).width > ANCHO) { o.push(l); l = p; } else l = q; } if (l) o.push(l); return o; };
      d.texto.split(/\n\s*\n|\n/).map(s => s.trim()).filter(Boolean).forEach((s, i) => { let tam = 100, ls = parte(s, tam); while (ls.length > 7 && tam > 84) ls = parte(s, tam -= 4); for (let k = 0; k < ls.length; k += 8) HOJAS.push(ls.slice(k, k + 8).map(x => [x, tam])); if (!i && HOJAS[0]) HOJAS[0].unshift([nombre, 132, 1], ['', 30]); });
      if (!HOJAS.length) HOJAS.push([[nombre, 132, 1]]); if (firma) HOJAS.push([['Con todo mi amor,', 100], ['', 30], ...parte(firma, 118).map(x => [x, 118, 1])]);
      const LIN = [], PAG = []; let t = INICIO;
      HOJAS.forEach((h, n) => {
        const tot = h.reduce((a, l) => a + l[1] * 1.48, 0); let y = HOJA.y + HOJA.h / 2 - tot / 2 + 40; const ini = t;
        h.forEach(([txt, tam0, esp]) => {
          y += tam0 * 1.48; if (!txt) return; const tam = cabe(txt, tam0, 790), alto = tam * 2.4, by = tam * 1.45; C.font = `${tam}px ${L}`; const an = C.measureText(txt).width, x0 = W / 2 - an / 2, [q, k] = lienzo(W, alto), [q2, k2] = lienzo(W, alto);
          k.font = k2.font = `${tam}px ${L}`; k.fillStyle = esp ? '#9b0d1d' : '#5f0a16'; k.fillText(txt, x0, by); k2.shadowColor = 'rgba(255,190,60,1)'; k2.shadowBlur = 9; k2.fillStyle = '#ffcf5e'; k2.fillText(txt, x0, by); k2.fillText(txt, x0, by);
          const px = k.getImageData(0, 0, q.width, q.height).data, xa = x0 - tam * .5, xb = x0 + an + tam * .75, N = 110, Y = []; let ult = by - tam * .2; // la pluma sigue la tinta de verdad
          for (let j = 0; j <= N; j++) { const xc = xa + (xb - xa) * j / N; let s = 0, c = 0; for (let yy = 0; yy < q.height; yy += 2) { const xx = Math.round(xc * E + (by * E - yy) * INC); if (xx >= 0 && xx < q.width && px[(yy * q.width + xx) * 4 + 3] > 60) { s += yy / E; c++; } } ult = c ? s / c : ult + (by - tam * .2 - ult) * .2; Y.push(ult); }
          const Z = Y.map((_, j) => { let s = 0, c = 0; for (let e = -2; e <= 2; e++) if (Y[j + e] != null) { s += Y[j + e]; c++; } return s / c; }), dur = Math.max(.8, txt.length / VEL * (esp ? 1.4 : 1)); LIN.push({ n, q, q2, xa, xb, by, alto, top: y - by, Y: Z, N, tam, t0: t, t1: t + dur }); t += dur + .3;
        });
        const esp = n === HOJAS.length - 1 ? 2.6 : 1.3 + h.length * .2; PAG.push({ ini, fin: t + esp }); t += esp + .7;
      });
      const FIN = t, DUR = FIN + 7;
      const pto = (l, u) => { u = lim(u); const j = u * l.N, a = Math.floor(j), y = l.Y[a] + (l.Y[Math.min(l.N, a + 1)] - l.Y[a]) * (j - a); return [l.xa + (l.xb - l.xa) * u + (l.by - y) * INC, l.top + y]; };
      const pen = t => {
        let l = null, ant = null, sig = null; for (const q of LIN) { if (t >= q.t0 && t <= q.t1) { l = q; break; } if (q.t1 < t) ant = q; else { sig = q; break; } }
        if (l) { const p = pto(l, (t - l.t0) / (l.t1 - l.t0)); return { x: p[0], y: p[1] + Math.sin(t * 31) * l.tam * .05, w: 1, a: 1 }; }
        const A = ant ? pto(ant, 1) : [W / 2, -200], hueco = sig ? sig.t0 - (ant ? ant.t1 : 0) : 9, rep = [W - 150, HOJA.y + 300 + Math.sin(t * 1.8) * 14], va = (p, q, u, s) => ({ x: p[0] + (q[0] - p[0]) * u, y: p[1] + (q[1] - p[1]) * u - Math.sin(u * Math.PI) * s, w: 0, a: 1 });
        if (sig && ant && hueco < .5) return va(A, pto(sig, 0), suave((t - ant.t1) / hueco), 55);
        if (sig && sig.t0 - t < .9) { const u = suave(1 - (sig.t0 - t) / .9); return { ...va(ant ? rep : [W + 120, 160], pto(sig, 0), u, 60), a: ant ? 1 : u }; }
        if (!ant) return { x: -500, y: 0, w: 0, a: 0 }; return { ...va(A, rep, suave((t - ant.t1) / .9), 0), a: sig ? 1 : 1 - suave((t - ant.t1 - 1.6) / 1) };
      };
      const [tmp, kt] = lienzo(W, 340);
      function escribir(t) {
        const n = PAG.findIndex(p => t < p.fin + .7); if (n < 0) return; const va = suave((t - PAG[n].fin) / .7);
        for (const l of LIN) { if (l.n !== n || t < l.t0) continue; const u = lim((t - l.t0) / (l.t1 - l.t0)), xc = l.xa + (l.xb - l.xa) * u, h = l.alto; C.save(); C.translate(0, l.top - va * 26); C.globalAlpha = 1 - va;
          if (u < 1) { C.beginPath(); C.moveTo(-10, 0); C.lineTo(xc + l.by * INC, 0); C.lineTo(xc + (l.by - h) * INC, h); C.lineTo(-10, h); C.closePath(); C.clip(); } pon(l.q, 0, 0);
          const br = 1 - lim(Math.max(0, t - l.t1) / .9); if (br > 0) { kt.globalCompositeOperation = 'source-over'; kt.clearRect(0, 0, W, 341); kt.drawImage(l.q2, 0, 0, l.q2.width / E, l.q2.height / E); kt.globalCompositeOperation = 'destination-in'; const g = kt.createLinearGradient(xc - 260, 0, xc + 60, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); kt.fillStyle = g; kt.fillRect(0, 0, W, 341); C.globalAlpha = br * (1 - va); pon(tmp, 0, 0); } C.restore(); }
      }
      function polvo(t) { const paso = .026, vida = 1.6; for (let i = Math.max(0, Math.ceil((t - vida) / paso)); i * paso <= t; i++) { const ti = i * paso, p = pen(ti); if (!p.a || !p.w && i % 3) continue; const e = (t - ti) / vida, a = azar(i) * TAU, v = 14 + azar(i + .4) * 74, x = p.x + Math.cos(a) * v * Math.sqrt(e), y = p.y + Math.sin(a) * v * .55 * Math.sqrt(e) + 100 * e * e, r = 3 + azar(i + .8) * 7; C.save(); C.globalAlpha = p.a * (1 - e) * (.55 + .45 * Math.sin(t * 16 + i)); if (i % 5 === 0) destello(C, x, y, r * 2.4, 1); else { C.fillStyle = ['#e9a92c', '#ffd765', '#c9811a', '#fff0b5'][i % 4]; C.fillRect(x - r / 2, y - r / 2, r, r); } C.restore(); } }
      function sobre(t) {
        const e = suave(t), ab = suave((t - 1.7) / .9), sal = suave((t - 2.5) / 1.5), cae = suave((t - 3) / 1.3), w = 820, h = 540, cy = 1220;
        if (sal > 0) { C.save(); const s = .72 + .28 * sal; C.beginPath(); C.rect(0, -50, W, cy + h / 2 + 30 + cae * 1650); C.clip(); C.translate(W / 2, HOJA.y + HOJA.h / 2 + (1 - sal) * 330); C.scale(s, s * (.45 + .55 * sal)); C.translate(-W / 2, -(HOJA.y + HOJA.h / 2)); pon(P.papel, 0, 0); C.restore(); } if (cae >= 1) return;
        C.save(); C.translate(W / 2, cy + (1 - e) * 1400 + cae * 1650); C.rotate((1 - e) * -.16 + Math.sin(t * 2) * .008); const solapa = q => { C.beginPath(); C.moveTo(-w / 2, -h / 2); C.lineTo(0, -h / 2 + q * h * .6); C.lineTo(w / 2, -h / 2); C.closePath(); }; if (ab > .5) { C.fillStyle = '#6d0a17'; solapa(-(ab - .5) * 2); C.fill(); }
        const g = C.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#8c0f1e'); g.addColorStop(1, '#b01a2b'); C.fillStyle = g; C.beginPath(); if (sal > 0) { C.moveTo(-w / 2, -h / 2); C.lineTo(0, h * .08); C.lineTo(w / 2, -h / 2); C.lineTo(w / 2, h / 2); C.lineTo(-w / 2, h / 2); C.closePath(); } else C.roundRect(-w / 2, -h / 2, w, h, 14); C.fill();
        C.strokeStyle = 'rgba(255,215,130,.55)'; C.lineWidth = 3; C.beginPath(); C.moveTo(-w / 2 + 6, h / 2 - 6); C.lineTo(-20, h * .06); C.moveTo(w / 2 - 6, h / 2 - 6); C.lineTo(20, h * .06); C.stroke(); if (ab <= .5) { C.fillStyle = '#a31626'; solapa(1 - ab * 2); C.fill(); C.strokeStyle = '#e2b34e'; C.lineWidth = 4; C.stroke(); }
        const sa = 1 - suave((t - 1.35) / .5); if (sa > 0) { C.globalAlpha = sa; const y = h * .1, r = 78 * (1 + (1 - sa) * .5); C.fillStyle = oro(C, -r, y - r, r, y + r); C.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, q = r * (1 + .045 * Math.sin(a * 9)); C.lineTo(Math.cos(a) * q, y + Math.sin(a) * q); } C.fill(); C.strokeStyle = 'rgba(110,60,10,.6)'; C.beginPath(); C.arc(0, y, r * .78, 0, TAU); C.stroke(); C.fillStyle = '#6b3d08'; C.font = `96px ${L}`; C.textAlign = 'center'; C.fillText([...corto][0].toUpperCase(), -4, y + 34); } C.restore();
        if (t > 1.3 && t < 3) for (let i = 0; i < 46; i++) { const q = (t - 1.3) / 1.7, a = azar(i) * TAU, v = 120 + azar(i + 1) * 430; destello(C, W / 2 + Math.cos(a) * v * Math.sqrt(q), 1270 + Math.sin(a) * v * Math.sqrt(q) + q * q * 120, 5 + azar(i + 2) * 12, 1 - q); }
      }
      return { DUR, muestra: PAG[0].fin - .3, fin: FIN, pinta(t) {
        base(); const fin = suave((t - FIN) / .8);
        if (fin < 1) { pon(P.rojo, 0, 0, W, H); chispas(t, 34); if (t < INICIO - .3) sobre(t); else { pon(P.papel, 0, 0); escribir(t); }
          const ra = suave((t - 2.8) / 1.4); if (ra > 0) { C.save(); C.translate(0, (1 - ra) * 420); vela(C, 150, 2280, 190, t, 1); vela(C, 930, 2290, 160, t, 4); pon(P.ramo, 0, H - 400); C.restore(); }
          if (t > INICIO - .4) { [0, 1, 2].forEach(i => { const v = t * (.16 + i * .035) + i * 2.1; mari(W / 2 + Math.sin(v * 1.3 + i) * 560, [190, 1960, 1920][i] + Math.sin(v * 2.1) * 70, .8 - i * .15, .5 + .5 * Math.sin(t * (9 + i)), Math.cos(v * 1.3 + i) * .5, .95); }); polvo(t); const p = pen(t); if (p.a > 0) { C.save(); C.globalAlpha = p.a; destello(C, p.x, p.y, 24, p.w ? .7 : .3); C.translate(p.x, p.y); C.rotate(.58 + Math.sin(t * 7) * .06); pon(P.pluma, -90, -312); C.restore(); } } }
        if (fin > 0) { const u = t - FIN; C.save(); C.globalAlpha = fin; cielo(t); fuegos(u, 9, .6); C.translate(W / 2, 1140); const s = .9 + .1 * fin; C.scale(s, s); if (num) rotulo(num, -110, 330, BOD, 26, '700'); rotulo(M.b, 75, 146, L, 24); rotulo(corto, 290, 210, L, 24); C.restore(); } fundidos(t, DUR);
      } };
    }
  }
  const fuentes = () => Promise.all([document.fonts.load('100px Vibes', 'Ñandú'), document.fonts.load('100px Vibes', 'A')]);
  return { armar, fuentes, MOTIVOS, FRASES, W: W * E, H: H * E };
})();
