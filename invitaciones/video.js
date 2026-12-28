'use strict';
/* Video de 15 o 30 segundos, imagen y tarjeta QR. Todo se hace en el navegador, sin subir nada. */
const VIDEO = (() => {
  const W = 720, H = 1280, FIESTA = 'Fiesta,Texto,sans-serif', TEXTO = 'Texto,sans-serif', SERIF = 'Georgia,"Noto Serif",serif';
  const imagen = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(Error('No se pudo cargar el diseño.')); i.src = src; });
  const suave = v => { v = Math.max(0, Math.min(1, v)); return 1 - (1 - v) ** 3; };
  const ESC = { nom: [2.5, 1.02, 0], tit: [1.7, 1.1, 0], eda: [1.35, 1.16, 0], fec: [1.35, 1.16, .2], hor: [1.35, 1.16, 0], lug: [1.35, 1.16, 0], men: [1, 1.16, .35] };

  function partir(x, texto, ancho) {
    const ls = []; let l = '';
    for (const p of texto.split(/\s+/)) { const s = l ? l + ' ' + p : p; if (l && x.measureText(s).width > ancho) { ls.push(l); l = p; } else l = s; }
    ls.push(l); return [ls, Math.max(...ls.map(q => x.measureText(q).width)) <= ancho];
  }
  function acomodar(x, lineas, w, h, ele, tope, letra) {
    const prueba = s => {
      let alto = 0, bien = true; const r = [];
      for (const [c, t] of lineas) {
        if (!t) continue;
        const gala = c === 'nom' || c === 'tit', [e, lh, mar] = letra && gala ? [1, 1.12, c === 'nom' ? .2 : 0] : ESC[c] || [1, 1.16, 0], px = s * (letra && gala ? letra[c] : ele && gala ? (c === 'nom' ? 2.1 : 1.5) : e);
        const f = letra && gala ? `${letra.g} ${px}px ${letra.f},Georgia,serif` : ele ? `${gala ? 'italic ' : ''}600 ${px}px ${SERIF}` : `${px}px ${gala ? FIESTA : TEXTO}`;
        x.font = f; const [ls, ok] = partir(x, t, w * .97); bien = bien && ok; alto += mar * px;
        r.push({ c, f, px, lh: lh * px, ls, y: alto }); alto += ls.length * lh * px;
      }
      return { bien: bien && alto <= h, alto, r };
    };
    let a = 5, b = 80; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (prueba(m).bien) a = m; else b = m; }
    return prueba(Math.min(a, tope));
  }
  async function preparar(d, DUR = 15, voz, una) {
    const p = porId.get(d.plantilla), con = d.foto && p.f, zs = zonasDe(d), nomEn = voz?.nomEn, K = p.k || [], [elenco, foto, masc, img, mini] = await Promise.all([Promise.all(K.map((_, i) => imagen(`plantillas/${p.id}-${i + 1}.webp`))), con && imagen(d.foto), con && imagen(`plantillas/${p.id}-foto.webp`), imagen(`plantillas/${p.id}${p.k || con ? '-f' : ''}.jpg`), imagen(`plantillas/${p.id}-mini.jpg`), document.fonts.load('20px Fiesta'), document.fonts.load('20px Texto')]);
    await Promise.all([cargarLetra(d), cargarCine(d)]); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    const borr = document.createElement('canvas'); borr.width = 18; borr.height = 32; borr.getContext('2d').drawImage(mini, 0, 0, 18, 32);
    const pie = d.telefono ? 96 : 0; let hw = W, hh = W / p.a; if (hh > H - pie) { hh = H - pie; hw = hh * p.a; }
    const hx = (W - hw) / 2, hy = (H - pie - hh) / 2, ele = esElegante(d);
    const pags = paginas(d, una), S0 = una ? 0 : CINE.abre, FIN = una ? 0 : CINE.final - .4, cr = cronograma(pags, nomEn, DUR - S0 - FIN), fijo = una || zs.length > 1, habla = q => voz ? q > .8 && q < voz.total : cr.some(c => q > c.ini + .3 && q < c.escrito); let polvo = []; // de dónde sale el polvo de estrellas
    const zonas = pags.map((ls, i) => {
      const z = zonaDe(zs, i), q = { z, x: hx + z.r[0] * hw / 100, y: hy + z.r[1] * hh / 100, w: z.r[2] * hw / 100, h: z.r[3] * hh / 100, ini: cr[i].ini, fin: fijo && (una || i === 0) ? Infinity : cr[i].fin }; q.t = acomodar(x, ls, q.w, q.h, ele, hw * .068, letraDe(d));
      q.t.r.forEach((r, n) => {
        const y0 = q.y + (q.h - q.t.alto) / 2 + r.y; let k = 0; x.font = r.f;
        r.letras = r.ls.map((l, m) => { const y = y0 + (m + .5) * r.lh, cs = [...l], an = x.measureText(l).width, x0 = q.x + q.w / 2 - an / 2; return cs.map((c, j) => { const w = x.measureText(cs.slice(0, j + 1).join('')).width, w0 = x.measureText(cs.slice(0, j).join('')).width, o = { c, x: x0 + (w + w0) / 2, y, t: cr[i].ls[n] + k * cr[i].pasos[n], d: Math.max(.22, cr[i].pasos[n] * 2.2), w: w - w0 }; if (c.trim()) { k++; polvo.push({ ...o, n: r.c === 'nom' ? 8 : 3, nom: r.c === 'nom', varita: true }); } return o; }); });
      });
      return q;
    });
    if (fijo || pags.length === 1) polvo = polvo.concat(brillos(polvo, cr[0].escrito + .3, DUR + 5)); else polvo = polvo.concat(brillos(polvo, cr[0].escrito + .3, cr[0].fin - .5));
    const hojas = {}; await Promise.all(K.flatMap((_, i) => [false, true].map(h => animDe(p.id, i + 1, h))).filter(Boolean).map(async a => { hojas[a.id] = await imagen(`animados/${a.id}.webp`); }));
    let recorte = null; if (con) { // la foto toma la forma del espacio
      const w = Math.round(p.f[2] * hw / 100 * 1.4), h = Math.round(p.f[3] * hh / 100 * 1.4), e = Math.max(w / foto.naturalWidth, h / foto.naturalHeight), y = document.createElement('canvas').getContext('2d'); y.canvas.width = w; y.canvas.height = h;
      y.drawImage(masc, 0, 0, w, h); y.globalCompositeOperation = 'source-in'; y.drawImage(foto, (w - foto.naturalWidth * e) / 2, (h - foto.naturalHeight * e) * .3, foto.naturalWidth * e, foto.naturalHeight * e); recorte = y.canvas;
    }
    let s = 7; const azar = () => (s = s * 16807 % 2147483647) / 2147483647;
    const sube = ['globos', 'corazones'].includes(d.efecto), ps = FORMAS[d.efecto] ? Array.from({ length: sube ? 16 : 42 }, () => ({ x: azar() * W, y: azar() * (H + 120), v: 45 + azar() * 80, t: sube ? 16 + azar() * 20 : 7 + azar() * 10, f: azar() * 6, c: COLORES[azar() * COLORES.length | 0] })) : [];
    const tela = document.createElement('canvas'); tela.width = W; tela.height = H; const y = tela.getContext('2d');
    return { cv, pintar(T) {
      const t = Math.max(0, T - S0);
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(borr, -60, -60, W + 120, H + 120); x.fillStyle = 'rgba(20,10,30,.45)'; x.fillRect(0, 0, W, H);
      const k = 1 + .035 * (.5 - .5 * Math.cos(t * .7)) + (una ? 0 : .45 * (1 - suave(t / 2.6))); x.save(); x.beginPath(); x.rect(hx, hy, hw, hh); x.clip();
      x.drawImage(img, hx - hw * (k - 1) / 2, hy - hh * (k - 1) / 2, hw * k, hh * k);
      x.save(); x.translate(hx + hw / 2, hy + hh / 2); x.scale(k, k); x.translate(-hw / 2, -hh / 2);
      if (recorte) x.drawImage(recorte, p.f[0] * hw / 100, p.f[1] * hh / 100, p.f[2] * hw / 100, p.f[3] * hh / 100);
      elenco.forEach((im, i) => { const [kx, ky, kw, kh] = K[i], w = kw * hw / 100, h = kh * hh / 100, a = animDe(p.id, i + 1, habla(t)), o = una ? { x: 0, y: 0, r: 0, sx: 1, sy: 1, a: 1 } : a ? calma(pose(K[i], i, t, false), t - i * .22) : pose(K[i], i, t, habla(t)); x.save(); x.globalAlpha = o.a; x.translate(kx * hw / 100 + w / 2 + o.x * hw / 100, ky * hh / 100 + h + o.y * hw / 100); x.rotate(o.r * Math.PI / 180); x.scale(o.sx, o.sy); if (a) { const g = hojas[a.id], n = cuadro(a, una ? 0 : t), cw = g.naturalWidth / a.c, ch = g.naturalHeight / a.f; x.drawImage(g, n % a.c * cw, (n / a.c | 0) * ch, cw, ch, -w / 2 + a.r[0] * w, -h + a.r[1] * h, a.r[2] * w, a.r[3] * h); } else x.drawImage(im, -w / 2, -h, w, h); x.restore(); });
      x.restore();
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      for (const q of zonas) {
        const sale = Math.min(1, (q.fin - t) / .35); if (t < q.ini || sale <= 0) continue;
        for (const r of q.t.r) {
          const nom = r.c === 'nom' || r.c === 'eda' || r.c === 'tit', b = nom ? q.z.bn : q.z.bd;
          x.save(); x.font = r.f; x.strokeStyle = b; x.shadowColor = b; x.lineWidth = Math.max(3, r.px * .11); x.fillStyle = nom ? q.z.n : q.z.d;
          r.letras.forEach((l, m) => {
            if (r.c !== 'nom' && t - l[l.length - 1].t > .6) { x.globalAlpha = sale; x.shadowColor = b; x.shadowBlur = 10; x.strokeText(r.ls[m], q.x + q.w / 2, l[0].y); x.shadowBlur = 0; x.fillText(r.ls[m], q.x + q.w / 2, l[0].y); return; } // línea ya escrita
            for (const cap of [0, 1]) for (const o of l) { // cada letra se dibuja de izquierda a derecha, primero en oro
              const e = Math.max(0, Math.min(1, (t - o.t) / o.d)); if (!e || !o.c.trim()) continue; const alto = r.px * 1.3, sube = r.c === 'nom' ? Math.sin(t * 2.2 + o.x * .02) * 2 * Math.min(1, Math.max(0, t - o.t - 1)) : 0;
              x.save(); x.globalAlpha = sale; if (e < 1) { x.beginPath(); x.rect(o.x - o.w / 2 - r.px * .15, o.y - alto, (o.w + r.px * .3) * Math.min(1, e / .7), alto * 2); x.clip(); }
              if (!cap) { x.shadowBlur = 10; x.strokeText(o.c, o.x, o.y + sube); x.restore(); continue; } const m = Math.max(0, 1 - (t - o.t) / (o.d * 1.6)); x.shadowColor = '#ffb52e'; x.shadowBlur = 30 * m; x.fillText(o.c, o.x, o.y + sube); if (m > 0) { x.globalAlpha = sale * m; x.fillStyle = '#ffd75e'; x.fillText(o.c, o.x, o.y + sube); } x.restore();
            }
          });
          x.restore();
        }
      }
      chispas(x, polvo, t, 1);
      x.restore();
      if (pie) { x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `28px ${TEXTO}`; x.fillText(`Confirma por WhatsApp: +${d.telefono}`, W / 2, H - pie / 2, W - 40); }
      for (const p0 of ps) { const f = p0.f + t * 1.6, av = (p0.y + p0.v * t) % (H + 120); x.save(); x.translate(p0.x + Math.sin(f) * 20, sube ? H + 60 - av : av - 60); x.fillStyle = p0.c; FORMAS[d.efecto](x, { ...p0, f }); x.restore(); }
      if (una) return; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
      if (T < CINE.dura) { apertura(y, W, H, T, d); x.drawImage(tela, 0, 0); } else if (T > DUR - CINE.final) { finalCine(y, W, H, T - DUR + CINE.final, d, true); x.drawImage(tela, 0, 0); }
    } };
  }
  const formato = () => window.MediaRecorder && ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
  async function grabar(d, DUR, avance, senal) {
    const mime = formato(); if (!mime || !HTMLCanvasElement.prototype.captureStream) throw Error('Este navegador no puede crear videos. Usa Edge o Chrome actualizado.');
    const voz = await cargarVoz(d); if (voz) DUR = Math.max(DUR, Math.ceil(voz.total + CINE.abre + CINE.final + .5));
    const e = await preparar(d, DUR, voz); e.pintar(0);
    const pistas = [...e.cv.captureStream(30).getTracks()], mus = MELODIAS[d.musica] || voz ? tocar(d.musica, DUR, voz && { ...voz, partes: voz.partes.map(([b, s]) => [b, s + CINE.abre]), total: voz.total + CINE.abre }) : null; if (mus) pistas.push(...mus.pistas);
    const g = new MediaRecorder(new MediaStream(pistas), { mimeType: mime, videoBitsPerSecond: DUR > 20 ? 2.8e6 : 3.6e6 }), trozos = [];
    g.ondataavailable = q => { if (q.data.size) trozos.push(q.data); };
    try {
      return await new Promise((ok, mal) => {
        let id; g.onerror = () => { clearInterval(id); mal(Error('No se pudo crear el video.')); };
        g.onstop = () => { clearInterval(id); if (senal.cancelado) mal(Error('Cancelado.')); else ok(new Blob(trozos, { type: mime.split(';')[0] })); };
        g.start(1000); const ini = performance.now();
        id = setInterval(() => { const t = (performance.now() - ini) / 1000; e.pintar(t); avance(Math.min(1, t / DUR)); if ((t >= DUR || senal.cancelado) && g.state !== 'inactive') g.stop(); }, 1000 / 30);
      });
    } finally { if (mus) mus(); pistas.forEach(p => p.stop()); }
  }
  const blobDe = cv => new Promise(ok => cv.toBlob(ok, 'image/png'));
  async function foto(d) { const e = await preparar(d, 15, null, true); e.pintar(60); return blobDe(e.cv); }
  async function tarjetaQR(d, url) {
    const m = crearQR(url), n = m.length, cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const x = cv.getContext('2d');
    x.fillStyle = '#7c1022'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = '#fffdf9'; x.fillRect(36, 36, 1008, 1278);
    x.textAlign = 'center'; x.fillStyle = '#bf132e'; x.font = `italic 600 62px ${SERIF}`; x.fillText('Estás invitado', 540, 140, 900); x.fillStyle = '#34232a'; x.font = `600 38px ${SERIF}`; x.fillText(TIPOS[d.tipo].de(d), 540, 205, 920);
    const c = Math.floor(880 / (n + 8)), o = Math.round((1080 - c * n) / 2), y0 = 270 + c * 2; x.fillStyle = '#fff'; x.fillRect(o - 4 * c, y0 - 4 * c, c * (n + 8), c * (n + 8)); x.fillStyle = '#000';
    m.forEach((f, y) => f.forEach((b, i) => { if (b) x.fillRect(o + i * c, y0 + y * c, c, c); }));
    x.fillStyle = '#34232a'; x.font = `600 34px ${SERIF}`; x.fillText('Escanea para abrir la invitación,', 540, 1215); x.fillText('ver el mapa y confirmar tu asistencia', 540, 1262);
    return blobDe(cv);
  }
  function bajar(b, nombre) { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
  return { grabar, foto, tarjetaQR, bajar, preparar };
})();
