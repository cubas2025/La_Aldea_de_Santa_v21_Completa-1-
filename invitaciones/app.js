'use strict';
const $ = id => document.getElementById(id);
const PL = window.PLANTILLAS || [];
const porId = new Map(PL.map(p => [p.id, p]));
const CATS = { infantil: 'Infantil', adultos: 'Adultos', quince: '15 años', boda: 'Boda', bautizo: 'Bautizo', comunion: 'Comunión', baby: 'Baby shower', otro: 'Otros' };
const TIPOS = {
  cumple:   { n: 'Cumpleaños', frase: '¡Te invito a mi cumpleaños!', mensaje: '¡No faltes!', nombre: 'Nombre', edad: 'Edad que cumple', linea: e => /^\d+$/.test(e) ? `Cumplo ${e} ${e === '1' ? 'año' : 'años'}` : e, de: d => `al cumpleaños de ${d.nombre}`, efecto: 'confeti', musica: 'cumple' },
  quince:   { n: '15 años', frase: 'Te invito a celebrar mis 15 años', mensaje: '¡Te espero!', nombre: 'Quinceañera', linea: () => 'Mis 15 años', de: d => `a los 15 años de ${d.nombre}`, efecto: 'estrellas', musica: 'suave' },
  boda:     { n: 'Boda', frase: '¡Nos casamos!', mensaje: 'Te esperamos', nombre: 'Primer nombre', edad: 'Segundo nombre', linea: () => '', de: d => `a la boda de ${pareja(d)}`, efecto: 'petalos', musica: 'suave' },
  bautizo:  { n: 'Bautizo', frase: 'Te invitamos a mi bautizo', mensaje: 'Te esperamos', nombre: 'Nombre', linea: () => '', de: d => `al bautizo de ${d.nombre}`, efecto: 'estrellas', musica: 'suave' },
  comunion: { n: 'Primera comunión', frase: 'Te invito a mi Primera Comunión', mensaje: 'Te esperamos', nombre: 'Nombre', linea: () => '', de: d => `a la primera comunión de ${d.nombre}`, efecto: 'petalos', musica: 'suave' },
  baby:     { n: 'Baby shower', frase: 'Acompáñanos al baby shower de', mensaje: '¡Te esperamos!', nombre: 'Nombre del bebé o la mamá', linea: () => '', de: d => `al baby shower de ${d.nombre}`, efecto: 'globos', musica: 'suave' },
  otro:     { n: 'Otro evento', frase: 'Te invito a celebrar', mensaje: '¡Te espero!', nombre: 'Nombre o evento', edad: 'Línea extra (opcional)', linea: e => e, de: d => `a: ${d.nombre}`, efecto: 'confeti', musica: 'suave' },
};
const TIPO_DE_CAT = { infantil: 'cumple', adultos: 'cumple', boda: 'boda', bautizo: 'bautizo', comunion: 'comunion', baby: 'baby', quince: 'quince', otro: 'otro' };
const EFECTOS = { confeti: 'Confeti', globos: 'Globos', corazones: 'Corazones', estrellas: 'Estrellas', petalos: 'Pétalos', nada: 'Sin animación' };
const MUSICAS = { cumple: 'Cumpleaños feliz', suave: 'Melodía suave', nada: 'Sin música' };
const FRASES = {
  cumple: ['¡Te invito a mi cumpleaños!', 'Ven a festejar conmigo', '¡Hoy se vale soplar las velitas conmigo!', 'Mi fiesta no es fiesta sin ti', 'Prepárate para jugar, reír y comer torta'],
  quince: ['Te invito a celebrar mis 15 años', 'Una noche para recordar siempre', 'Acompáñame en mi noche soñada'],
  boda: ['¡Nos casamos!', 'Nuestro para siempre empieza aquí', 'Queremos compartir contigo este día', '¡Ha llegado el momento del sí!'],
  bautizo: ['Te invitamos a mi bautizo', 'Con la bendición de Dios, celebramos mi bautizo', 'Acompáñanos en este día de fe'],
  comunion: ['Te invito a mi Primera Comunión', 'Hoy recibo a Jesús por primera vez', 'Acompáñame en este día tan especial'],
  baby: ['Acompáñanos al baby shower de', 'Un pedacito de cielo viene en camino', 'Celebremos la dulce espera de'],
  otro: ['Te invito a celebrar', 'Acompáñanos en este día especial', 'Será mejor si estás tú'],
};
const CAMPOS = ['plantilla', 'tipo', 'nombre', 'edad', 'fecha', 'hora', 'lugar', 'direccion', 'mapa', 'telefono', 'frase', 'mensaje', 'limite', 'efecto', 'musica', 'voz', 'letra', 'abre'];
const LARGO = { nombre: 40, edad: 40, fecha: 10, hora: 5, lugar: 60, direccion: 120, mapa: 500, telefono: 19, frase: 80, mensaje: 80, limite: 10 };
const pareja = d => [d.nombre, d.edad].filter(Boolean).join(' & ');
const quien = d => d.tipo === 'boda' ? pareja(d) : d.nombre;

/* ---------- datos <-> enlace (van después del #: no se mandan al servidor) ---------- */
function codificar(d) {
  const b = new TextEncoder().encode(JSON.stringify(CAMPOS.map(c => d[c] || '')));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodificar(t) {
  try {
    const v = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
    if (!Array.isArray(v)) return null;
    const d = {};
    CAMPOS.forEach((c, i) => { d[c] = String(v[i] ?? '').slice(0, LARGO[c] || 80); });
    if (!porId.has(d.plantilla) || !TIPOS[d.tipo] || !d.nombre || !fechaDe(d)) return null;
    d.telefono = d.telefono.replace(/\D/g, '');
    return d;
  } catch { return null; }
}

/* ---------- fecha, mapa, calendario ---------- */
function fechaDe(d) {
  const f = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d.fecha || '');
  if (!f) return null;
  const h = /^(\d\d):(\d\d)$/.exec(d.hora || '');
  const x = new Date(+f[1], f[2] - 1, +f[3], h ? +h[1] : 0, h ? +h[2] : 0);
  return isNaN(x) ? null : x;
}
const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
const fechaTexto = x => mayus(x.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }));
const horaTexto = d => { const [h, m] = d.hora.split(':'); return `${h % 12 || 12}:${m} ${h < 12 ? 'a. m.' : 'p. m.'}`; };
function mapaValido(t) { // solo enlaces de Google Maps
  try {
    const u = new URL(t.trim());
    if (u.protocol !== 'https:' || u.username || u.port) return '';
    const h = u.hostname;
    const g = /^(www\.|maps\.)?google\.(com|[a-z]{2}|com?\.[a-z]{2})$/.test(h);
    if (h === 'maps.app.goo.gl' || (h === 'goo.gl' && u.pathname.startsWith('/maps')) || (g && (h.startsWith('maps.') || u.pathname.startsWith('/maps')))) return u.href;
  } catch { /* no es un enlace */ }
  return '';
}
function urlMapa(d) {
  const m = mapaValido(d.mapa || '');
  if (m) return m;
  const q = [d.lugar, d.direccion].filter(Boolean).join(', ');
  return d.direccion ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q) : '';
}
function urlCalendario(d) {
  const i = fechaDe(d), z = n => String(n).padStart(2, '0');
  const f = x => `${x.getFullYear()}${z(x.getMonth() + 1)}${z(x.getDate())}`, h = x => `T${z(x.getHours())}${z(x.getMinutes())}00`;
  const fin = new Date(i);
  if (d.hora) fin.setHours(fin.getHours() + 3); else fin.setDate(fin.getDate() + 1);
  const p = new URLSearchParams({ action: 'TEMPLATE', text: `${TIPOS[d.tipo].n}: ${quien(d)}`, dates: d.hora ? `${f(i)}${h(i)}/${f(fin)}${h(fin)}` : `${f(i)}/${f(fin)}`, location: [d.lugar, d.direccion].filter(Boolean).join(', ') });
  return 'https://calendar.google.com/calendar/render?' + p;
}
const urlWa = (tel, t) => `https://wa.me/${tel}?text=${encodeURIComponent(t)}`;

/* ---------- dibujar la invitación ---------- */
function el(tag, clase, texto) { const e = document.createElement(tag); if (clase) e.className = clase; if (texto != null) e.textContent = texto; return e; }
function lineas(d) {
  const t = TIPOS[d.tipo], f = fechaDe(d);
  return {
    arriba: [['fra', d.frase], ['nom', quien(d) || 'Nombre'], ['eda', d.tipo === 'boda' ? '' : t.linea(d.edad || '')]],
    abajo: [['fec', f ? fechaTexto(f) : ''], ['hor', d.hora ? horaTexto(d) : ''], ['lug', d.lugar], ['dir', d.direccion], ['men', d.mensaje]],
  };
}
/* ---------- personajes: cada uno entra caminando, salta, pasea y se mueve al hablar ----------
   k = [x, y, ancho, alto] en % del diseño. Da el movimiento en % del ancho; sirve igual en pantalla y en video. */
function pose(k, i, t, habla) {
  const [kx, ky, kw, kh] = k, s = alAzar(i * 7.3 + kx), ini = .2 + i * .22, e = Math.max(0, Math.min(1, (t - ini) / 1.5)), o = { x: 0, y: 0, r: 0, sx: 1, sy: 1, a: 1 };
  const corta = ky + kh > 97, borde = kx < .5 || kx + kw > 99.5, pie = ky + kh > 58, S = Math.sin, sal = 1 - (1 - e) ** 2;
  if (pie) {
    const lado = kx + kw / 2 < 50 ? -1 : 1;
    if (e < 1) { o.x = lado * (lado < 0 ? kx + kw + 4 : 104 - kx) * (1 - sal); o.r = S(t * 12) * 5 * (1 - sal * .7); o.y = -Math.abs(S(t * 12)) * 1.8 * (1 - sal * .6); }
    else {
      const f = (t - ini - 1.5) % (5.5 + 2 * s);
      if (f < .7) { const g = f / .7; o.sy = 1 + .07 * S(g * 6.283); o.sx = 2 - o.sy; o.y = -S(g * 3.1416) * Math.min(7, kh * .22); }
      else if (f > 2.2 && f < 4.6) { const g = (f - 2.2) / 2.4; if (!borde) o.x = -lado * S(g * 3.1416) * 3; o.y = -Math.abs(S(g * 18.85)) * 1; o.r = S(g * 18.85) * 3.2; }
      o.sy *= 1 + .012 * S(t * 2.2 + s * 6); o.r += 1.2 * S(t * 1.5 + s * 6);
    }
    if (corta) { o.y = 0; o.r *= .45; } // si el dibujo termina en el borde, no se levanta para que no se vea el corte
  } else if (kw * kh < 750) { o.a = Math.min(1, e * 2); o.y = -14 * (1 - sal) + 1.1 * S(t * 1.5 + s * 6); o.x = .8 * S(t * .9 + s * 9); o.r = 3 * S(t * 1.2 + s * 6); }
  else { const g = e >= 1 ? 1 : 1 + 2.7 * (e - 1) ** 3 + 1.7 * (e - 1) ** 2; o.sx = o.sy = Math.max(.01, g); o.y = .5 * S(t * 1.6 + s * 6); o.r = 1.6 * S(t * 1.3 + s * 6); }
  if (habla && e >= 1) { o.sy *= 1 + .035 * Math.abs(S(t * 9 + s * 3)) * (.6 + .4 * S(t * 3.3)); o.r += 1.4 * S(t * 5.2 + s * 5); }
  return o;
}
/* ---------- personajes animados por ti (web/animados): hojas de cuadros con fondo transparente ---------- */
const ANIM = window.ANIMADOS || { hojas: {}, usa: {} };
const animDe = (p, n, habla) => { const u = ANIM.usa[p]?.[n], id = u && (habla && u.h || u.q || u.h); return id && ANIM.hojas[id] ? { id, ...ANIM.hojas[id] } : null; };
const cuadro = (a, t) => { const m = 2 * a.n - 2, q = Math.floor(t * 12) % m; return q < a.n ? q : m - q; }; // va y vuelve: así no se nota el corte
const calma = (o, t) => { if (t > 2.5) { o.r *= .25; o.y *= .25; o.sx = o.sy = 1; } return o; }; // el dibujo ya se mueve solo

/* ---------- foto del cliente: algunos diseños traen un espacio p.f = [x, y, ancho, alto] ---------- */
function libre(z, f) { // el texto se corre arriba o abajo de la foto
  const [x, y, w, h] = z.r; if (x + w <= f[0] || f[0] + f[2] <= x || y + h <= f[1] || f[1] + f[3] <= y) return z;
  const y0 = Math.min(y, 6), y1 = Math.max(y + h, 93), abajo = f[1] + f[3] + 1.5, a = f[1] - 1.5 - y0, b = y1 - abajo, an = Math.max(w, 64), xx = Math.max(6, Math.min(94 - an, x + w / 2 - an / 2));
  return { ...z, r: b >= a * .7 ? [xx, abajo, an, b] : [xx, y0, an, a] };
}
const zonasDe = d => { const p = porId.get(d.plantilla); return d.foto && p.f ? p.z.map(z => libre(z, p.f)).filter((z, i, v) => !i || z.r[1] !== v[0].r[1]) : p.z; };
const cargarFoto = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(Error('Esa foto no se pudo abrir. Prueba con otra en JPG o PNG.')); i.src = src; });
function encoger(img, lado, tipo, q, forma) { // forma = ancho/alto del espacio: recorta lo que no se ve
  let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
  if (forma) { if (sw / sh > forma) { sx = (sw - sh * forma) / 2; sw = sh * forma; } else { const h = sw / forma; sy = (sh - h) * .3; sh = h; } }
  const e = Math.min(1, lado / Math.max(sw, sh)), c = document.createElement('canvas'); c.width = Math.max(1, sw * e); c.height = Math.max(1, sh * e); c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height); return c.toDataURL(tipo, q);
}
async function fotoEnlace(d) { // la foto viaja dentro del enlace: tiene que ser chiquita
  const p = porId.get(d.plantilla); if (!d.foto || !p.f) return '';
  const img = await cargarFoto(d.foto), forma = p.f[2] * p.a / p.f[3];
  for (const lado of [260, 220, 180, 150, 120]) for (const q of [.6, .45, .3]) { const u = encoger(img, lado, 'image/webp', q, forma), b = (u.startsWith('data:image/webp') ? u : encoger(img, lado, 'image/jpeg', q, forma)).split(',')[1]; if (b.length <= 5200) return '.' + b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  return '';
}
function fotoDeEnlace(s) { if (!s) return ''; const b = s.replace(/-/g, '+').replace(/_/g, '/'); return b.startsWith('/9j') ? 'data:image/jpeg;base64,' + b : b.startsWith('UklG') ? 'data:image/webp;base64,' + b : ''; }

/* La invitación se lee en 2 o 3 páginas dentro del marco: quién, cuándo y dónde. «una» junta todo (para la imagen). */
function paginas(d, una) {
  const z = zonasDe(d), L = lineas(d), con = g => g.filter(l => l[1]);
  if (una) return z.length > 1 ? [con(L.arriba), con(L.abajo)] : [con([...L.arriba, ...L.abajo])];
  const [fec, hor, lug, dir, men] = L.abajo, cuando = con([fec, hor]), donde = con([lug, dir]), r = [con(L.arriba)];
  if (cuando.length) r.push([['tit', '¿Cuándo?'], ...cuando, ...(donde.length ? [] : con([men]))]);
  if (donde.length) r.push([['tit', '¿Dónde?'], ...donde, ...con([men])]);
  return r;
}
const zonaDe = (z, i) => z[Math.min(i, z.length - 1)];
const LENTO = { nom: 2.6, tit: 1.3 };
const letras = s => [...s.replace(/\s/g, '')].length;
function cronograma(pags, nomEn = 0, DUR = 0) { // en qué segundo se escribe cada línea y cuánto dura cada página
  const peso = pags.map(g => g.reduce((a, l) => a + letras(l[1]) * (LENTO[l[0]] || 1), 12)); let t = DUR ? .2 : 0;
  return pags.map((g, i) => {
    const ini = t, cupo = DUR ? (DUR - ini) * peso[i] / peso.slice(i).reduce((a, b) => a + b) : 0, paso = DUR ? Math.min(.08, cupo * .58 / peso[i]) : .075;
    let c = ini + .3; const pasos = g.map(([k]) => paso * (LENTO[k] || 1));
    const ls = g.map(([k, x], j) => { if (k === 'nom') c = Math.max(c, nomEn); const r = c; c = r + letras(x) * pasos[j] + .2; return r; });
    t = DUR ? Math.max(ini + cupo, c + .9) : c + 2.8;
    return { ini, fin: i === pags.length - 1 ? Infinity : t, pasos, ls, escrito: c };
  });
}
function ajustar(zona) { // la letra más grande que entra en su espacio
  let a = 5, b = 60;
  for (let i = 0; i < 12; i++) {
    const m = (a + b) / 2; zona.style.fontSize = m + 'px';
    const cabe = zona.scrollHeight <= zona.clientHeight + 1 && [...zona.children].every(h => h.scrollWidth <= zona.clientWidth + 1) && !partido(zona);
    if (cabe) a = m; else b = m;
  }
  zona.style.fontSize = Math.min(a, zona.closest('.hoja').clientWidth * .068) + 'px';
}
const lienzo = document.createElement('canvas').getContext('2d');
function partido(zona) { // evita cortar una palabra del nombre por la mitad
  const n = zona.querySelector('.nom'); if (!n) return false;
  const s = getComputedStyle(n);
  lienzo.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
  return n.textContent.split(/\s+/).some(p => lienzo.measureText(p).width * 1.05 > zona.clientWidth);
}
/* ---------- magia: el nombre se escribe con polvo de estrellas ---------- */
function enLetras(q, t) {
  q.replaceChildren(); q.setAttribute('role', 'img'); q.setAttribute('aria-label', t);
  t.split(/\s+/).forEach((p, i) => { if (i) q.append(' '); const s = el('span', 'p'); s.append(...[...p].map(l => el('span', 'l', l))); q.append(s); });
}
function alAzar(s) { const v = Math.sin(s * 127.1) * 43758.5453; return v - Math.floor(v); }
function estrella(x, r) { x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .22 : r; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.fill(); }
function chispas(x, puntos, t, esc) { // puntos: {x, y, t, n}; siempre igual para el mismo t, así sirve en pantalla y en video
  puntos.forEach((p, i) => {
    for (let k = 0; k < p.n; k++) {
      const s = i * 31 + k * 7 + 1, v = .7 + alAzar(s) * 1.1, e = (t - p.t - alAzar(s + 2) * .15) / v; if (e <= 0 || e >= 1) continue;
      const a = alAzar(s + 3) * 6.28, d = (14 + alAzar(s + 4) * 46) * esc * (1 - (1 - e) ** 2);
      x.save(); x.translate(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d + e * e * 34 * esc); x.rotate(e * 3); x.globalAlpha = 1 - e;
      x.fillStyle = ['#fff', '#ffe58a', '#ffd23f', '#ffc7ec'][k % 4]; x.shadowColor = '#ffd23f'; x.shadowBlur = 10 * esc; estrella(x, (3 + alAzar(s + 5) * 7) * esc * (1 - e * .5)); x.restore();
    }
  });
  const v = puntos.filter(p => p.varita); // la varita que va dibujando, con su estela dorada
  if (v.length && t >= v[0].t - .3 && t < v[v.length - 1].t + .7) {
    const en = q => { // dónde está la varita en el segundo q
      if (q <= v[0].t) return { x: v[0].x - (v[0].t - q) * 260 * esc, y: v[0].y - (v[0].t - q) * 200 * esc };
      let j = 0; while (j < v.length - 1 && v[j + 1].t <= q) j++; const a = v[j], b = v[j + 1]; if (!b) return { x: a.x + (q - a.t) * 190 * esc, y: a.y - (q - a.t) * 150 * esc };
      const f = Math.min(1, (q - a.t) / Math.max(.03, b.t - a.t)); return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f + Math.sin(f * Math.PI) * (Math.abs(b.x - a.x) > 60 * esc ? -30 : 9) * esc };
    };
    const fin = Math.max(0, Math.min(1, (v[v.length - 1].t + .7 - t) / .4)), N = 16; x.save(); x.lineCap = 'round'; x.shadowColor = '#ffc93c'; x.shadowBlur = 14 * esc;
    for (let k = N; k > 0; k--) { const a = en(t - k * .022), b = en(t - (k - 1) * .022), g = 1 - k / N; x.globalAlpha = g * .85 * fin; x.strokeStyle = k > N / 2 ? '#ffb52e' : '#fff3b8'; x.lineWidth = (1 + 9 * g) * esc; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }
    const p = en(t); x.globalAlpha = fin; x.translate(p.x, p.y); x.rotate(t * 4); x.fillStyle = '#fff'; x.shadowBlur = 30 * esc; estrella(x, (22 + 5 * Math.sin(t * 22)) * esc); x.rotate(.78); estrella(x, 13 * esc); x.restore();
  }
}
function brillos(puntos, desde, hasta) { // destellos sueltos sobre el nombre ya escrito
  const v = puntos.filter(p => p.nom), r = []; for (let t = desde, i = 0; v.length && t < hasta; t += .55, i++) { const p = v[Math.floor(alAzar(i + 9) * v.length)]; r.push({ x: p.x, y: p.y - 6, t, n: 3 }); } return r;
}
/* ---------- cine: apertura «Érase una vez…», portal de luz y final con el nombre en oro ----------
   Todo se dibuja según el segundo t: sale igual en la pantalla y en el video. */
const CINE = { abre: 3.5, dura: 5, final: 3.4 }; // el portal se abre en «abre» y termina en «dura»
const FRASE_CINE = { cumple: ['Érase una vez…', 'un cumpleaños mágico'], quince: ['Érase una vez…', 'una noche soñada'], boda: ['Érase una vez…', 'una historia de amor'], bautizo: ['Hoy el cielo', 'se llena de luz'], comunion: ['Hoy el cielo', 'se llena de luz'], baby: ['Un pedacito de cielo', 'viene en camino'], otro: ['Muy pronto…', 'un día para recordar'] };
const suaveS = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
function cielo(x, W, H, t) { // noche con estrellas y polvo dorado que sube
  const e = W / 720, g = x.createRadialGradient(W / 2, H * .55, 0, W / 2, H * .55, Math.max(W, H) * .75); g.addColorStop(0, '#4a2a8c'); g.addColorStop(.45, '#1f1552'); g.addColorStop(1, '#080519'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.save(); x.fillStyle = '#fff';
  for (let i = 0; i < 90; i++) { x.globalAlpha = .25 + .7 * Math.abs(Math.sin(t * (.7 + alAzar(i) * 1.6) + i)); const r = (.8 + alAzar(i + 300) * 1.9) * e; x.beginPath(); x.arc(alAzar(i + 100) * W, alAzar(i + 200) * H, r, 0, 7); x.fill(); }
  x.fillStyle = '#ffd86b'; x.shadowColor = '#ffb52e'; x.shadowBlur = 8 * e;
  for (let i = 0; i < 34; i++) { const v = 30 + alAzar(i + 500) * 60, y = H - ((alAzar(i + 600) * H + t * v * e) % H); x.globalAlpha = .2 + .6 * Math.abs(Math.sin(t * 2 + i)); x.save(); x.translate((alAzar(i + 700) + .03 * Math.sin(t + i)) * W, y); estrella(x, (3 + alAzar(i + 800) * 5) * e); x.restore(); }
  x.restore();
}
function oro(x, texto, cx, cy, px, max, t, t0, paso, fuente) { // letra por letra, dibujada de izquierda a derecha; devuelve los puntos por donde pasa la varita
  x.save(); x.font = fuente.replace('#', px); const an = x.measureText(texto).width; if (an > max) { px *= max / an; x.font = fuente.replace('#', px); }
  x.textAlign = 'left'; x.textBaseline = 'middle'; const cs = [...texto], tot = x.measureText(texto).width, x0 = cx - tot / 2, ps = []; let k = 0;
  const g = x.createLinearGradient(0, cy - px * .6, 0, cy + px * .6); g.addColorStop(0, '#fff8d6'); g.addColorStop(.45, '#ffd75e'); g.addColorStop(.55, '#e8a317'); g.addColorStop(1, '#fff0b0');
  cs.forEach((c, j) => { const a = x.measureText(cs.slice(0, j).join('')).width, w = x.measureText(cs.slice(0, j + 1).join('')).width - a; if (!c.trim()) return; const ti = t0 + k++ * paso, e = Math.max(0, Math.min(1, (t - ti) / Math.max(.2, paso * 1.8))); ps.push({ x: x0 + a + w / 2, y: cy, t: ti, n: 3, varita: true }); if (!e) return;
    x.save(); x.beginPath(); x.rect(x0 + a - px * .3, cy - px, (w + px * .6) * e, px * 2); x.clip(); x.shadowColor = '#ffb52e'; x.shadowBlur = px * (.25 + .7 * (1 - e)); x.fillStyle = g; x.fillText(c, x0 + a, cy); x.restore(); });
  const fin = t0 + k * paso, b = (t - fin - .15) / .9; // un destello recorre las letras
  if (b > 0 && b < 1) { x.globalCompositeOperation = 'source-atop'; const q = x0 + (tot + px) * b - px / 2, l = x.createLinearGradient(q - px * .5, 0, q + px * .5, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,.95)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.globalAlpha = .9; x.beginPath(); x.rect(x0, cy - px * .7, tot, px * 1.4); x.clip(); x.globalCompositeOperation = 'source-over'; x.fillStyle = l; cs.forEach((c, j) => { if (c.trim()) x.fillText(c, x0 + x.measureText(cs.slice(0, j).join('')).width, cy); }); }
  x.restore(); return ps;
}
const letraCine = d => letraDe(d) ? `${letraDe(d).g} #px ${letraDe(d).f},Georgia,serif` : ['boda', 'quince', 'bautizo', 'comunion'].includes(d.tipo) ? 'italic 600 #px Georgia,"Noto Serif",serif' : '#px Fiesta,Texto,sans-serif';
function portal(x, W, H, t, d) { // x: lienzo propio (transparente); tapa la escena y luego abre un portal de luz
  x.clearRect(0, 0, W, H); if (t >= CINE.dura) return; const e = W / 720, [a, b] = /^Misa/.test(porId.get(d.plantilla).t) ? ['Un momento', 'para recordar'] : FRASE_CINE[d.tipo], cy = H * .46;
  cielo(x, W, H, t);
  const z = 1 + .05 * t; x.save(); x.translate(W / 2, cy); x.scale(z, z); x.translate(-W / 2, -cy);
  const sale = 1 - suaveS((t - CINE.abre + .25) / .4); x.globalAlpha = sale;
  const p1 = oro(x, a, W / 2, cy - 46 * e, 50 * e, W * .82, t, .45, .055, 'italic 600 #px Georgia,"Noto Serif",serif'), p2 = oro(x, b, W / 2, cy + 34 * e, 74 * e, W * .84, t, .55 + p1.length * .055 + .1, .06, letraCine(d));
  if (sale > .02) chispas(x, [...p1, ...p2], t, e); x.restore();
  x.save(); x.globalAlpha = 1 - suaveS(t / .7); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.restore(); // sale de negro
  const q = (t - CINE.abre) / (CINE.dura - CINE.abre); if (q > 0) { // portal
    const R = Math.hypot(W, H) * .62 * suaveS(q) ** 1.4 + 2, ox = W / 2, oy = H * .5, g = x.createRadialGradient(ox, oy, R * .82, ox, oy, R + 90 * e);
    x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(ox, oy, R, 0, 7); x.fill(); x.restore();
    g.addColorStop(0, 'rgba(255,215,94,0)'); g.addColorStop(.55, 'rgba(255,236,160,.95)'); g.addColorStop(.7, 'rgba(255,190,50,.7)'); g.addColorStop(1, 'rgba(255,160,20,0)'); x.fillStyle = g; x.globalAlpha = 1 - suaveS((q - .75) / .25); x.beginPath(); x.arc(ox, oy, R + 90 * e, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.shadowColor = '#ffc93c'; x.shadowBlur = 16 * e; for (let i = 0; i < 46; i++) { const s = i * 2.4 + t * 2.2 * (i % 2 ? 1 : -1), r = R + (alAzar(i) - .3) * 90 * e; x.save(); x.translate(ox + Math.cos(s) * r, oy + Math.sin(s) * r); x.rotate(t * 5 + i); estrella(x, (5 + alAzar(i + 50) * 13) * e); x.restore(); }
    x.fillStyle = `rgba(255,232,160,${.95 * Math.max(0, 1 - q * 5)})`; x.shadowBlur = 0; x.globalAlpha = 1; x.fillRect(0, 0, W, H); // destello
  }
}
function finalCine(x, W, H, t, d, queda) { // el nombre en oro con fuegos artificiales; en pantalla se va y deja la invitación
  x.clearRect(0, 0, W, H); const e = W / 720, ve = suaveS(t / .6) * (queda ? 1 : 1 - suaveS((t - CINE.final + .6) / .6)); if (ve <= 0) return;
  x.save(); x.globalAlpha = ve * .9; x.fillStyle = '#0b0622'; x.fillRect(0, 0, W, H); x.globalAlpha = ve;
  for (let i = 0; i < 5; i++) { const s = .35 + i * .5, p = (t - s) / 1.5; if (p <= 0 || p >= 1) continue; const cx = W * (.2 + .6 * alAzar(i + 3)), cy = H * (.14 + .26 * alAzar(i + 13)), c = ['#ffd75e', '#ff8fd0', '#8fd8ff', '#fff3b8', '#c7a2ff'][i]; x.fillStyle = c; x.shadowColor = c; x.shadowBlur = 12 * e;
    for (let k = 0; k < 30; k++) { const a = k / 30 * 6.283, r = (1 - (1 - p) ** 3) * (110 + 70 * (k % 3)) * e; x.save(); x.globalAlpha = ve * (1 - p); x.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r + p * p * 60 * e); estrella(x, 9 * e * (1 - p * .5)); x.restore(); } }
  const nombre = quien(d), misa = /^Misa/.test(porId.get(d.plantilla).t), F = letraCine(d), paso = Math.min(.09, 1 / Math.max(1, letras(nombre))), ps = oro(x, nombre, W / 2, H * .47, 122 * e, W * .88, t, .35, paso, F);
  if (!misa && d.mensaje) oro(x, d.mensaje, W / 2, H * .47 + 96 * e, 44 * e, W * .82, t, .5 + letras(nombre) * paso, .03, F);
  chispas(x, ps, t, e); x.restore();
}
const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function lector(inv, hoja, pags, d) { // pasa las páginas; al mostrarse, cada una se escribe sola, letra por letra
  const zonas = [...hoja.querySelectorAll('.zona')], fijo = zonasDe(d).length > 1; // con dos espacios, el nombre se queda arriba
  const cv = el('canvas', 'magia'), x = cv.getContext('2d'); cv.setAttribute('aria-hidden', 'true'); hoja.append(cv);
  const nav = el('div', 'paginas'), bolas = pags.map((_, i) => { const b = el('button', 'bola'); b.type = 'button'; b.setAttribute('aria-label', `Página ${i + 1} de ${pags.length}`); b.onclick = e => { e.stopPropagation(); mostrar(i); }; nav.append(b); return b; });
  let actual = 0, cual = 0, id = 0, vuelta = 0, hablaIni = 0, hablaFin = 0, danza = 0;
  const elenco = [...hoja.querySelectorAll('.pj')], K = porId.get(d.plantilla).k || [];
  const animar = voz => { // los personajes se mueven mientras la invitación esté abierta
    if (!elenco.length || quieto() || danza) return; const t0 = performance.now();
    const paso = () => { const ya = performance.now(), t = (ya - t0) / 1000, u = hoja.clientWidth / 100, habla = voz ? t > .8 && t < voz.total : ya > hablaIni && ya < hablaFin;
      elenco.forEach((q, i) => { const a = animDe(d.plantilla, i + 1, habla), o = a ? calma(pose(K[i], i, t, false), t - i * .22) : pose(K[i], i, t, habla);
        if (a) [...q.children].forEach((c, j, v) => { const esta = v.length < 2 || !!c.dataset.h === habla; c.style.visibility = esta ? '' : 'hidden'; if (esta) { const n = cuadro(a, t); c.style.backgroundPosition = `${a.c > 1 ? n % a.c / (a.c - 1) * 100 : 0}% ${a.f > 1 ? (n / a.c | 0) / (a.f - 1) * 100 : 0}%`; } });
        q.style.opacity = o.a; q.style.transform = `translate(${o.x * u}px,${o.y * u}px) rotate(${o.r}deg) scale(${o.sx},${o.sy})`; }); danza = requestAnimationFrame(paso); };
    paso(); alSalir.push(() => cancelAnimationFrame(danza));
  };
  const parar = () => { clearTimeout(id); cancelAnimationFrame(vuelta); }; alSalir.push(parar);
  function mostrar(i, sigue, nomEn) {
    parar(); actual = i; const viva = inv.classList.contains('abierta'), z = zonas[i];
    zonas.forEach((q, k) => { const queda = fijo && k === 0 && i > 0; if (k === i) { q.classList.remove('activa'); void q.offsetWidth; } q.classList.toggle('activa', k === i || queda); q.toggleAttribute('aria-hidden', !(k === i || queda)); });
    bolas.forEach((b, k) => b.setAttribute('aria-current', k === i));
    if (!viva) return;
    const c = cronograma([pags[i]], nomEn)[0], R = hoja.getBoundingClientRect(), W = cv.width = R.width * 2, H = cv.height = R.height * 2, esc = W / 720; let ps = [];
    [...z.children].forEach((q, n) => q.querySelectorAll('.l').forEach((l, k) => {
      const b = l.getBoundingClientRect(), t = c.ls[n] + k * c.pasos[n], nom = q.dataset.c === 'nom'; l.style.setProperty('--t', t + 's'); l.style.setProperty('--d', Math.max(.22, c.pasos[n] * 2.2) + 's');
      ps.push({ x: (b.left - R.left + b.width / 2) * 2, y: (b.top - R.top + b.height / 2) * 2, t, n: nom ? 8 : 3, nom, varita: true });
    }));
    hablaIni = performance.now() + 300; hablaFin = performance.now() + c.escrito * 1000;
    if (sigue) id = setTimeout(() => i < pags.length - 1 ? mostrar(i + 1, sigue) : sigue(), (c.escrito + 2.6) * 1000);
    if (quieto()) return;
    ps = ps.concat(brillos(ps, c.escrito + .3, 60)); const yo = ++cual, ini = performance.now();
    const paso = () => { if (yo !== cual) return; const t = (performance.now() - ini) / 1000; x.clearRect(0, 0, W, H); chispas(x, ps, t, esc); if (t < 62) vuelta = requestAnimationFrame(paso); }; paso();
  }
  if (pags.length > 1) hoja.onclick = () => mostrar((actual + 1) % pags.length);
  mostrar(0);
  return { nav, mostrar, animar };
}

/* ---------- doblaje: inicio + nombre + final (carpeta voces) ---------- */
const VOCES = window.VOCES || [];
const clave = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function audioNombre(d) { const v = VOCES.find(q => q.id === d.voz); if (!v) return ''; const n = clave(d.nombre); return v.n[n] || v.n[n.split('-')[0]] || ''; }
async function cargarVoz(d) {
  const v = VOCES.find(q => q.id === d.voz), n = v && audioNombre(d); if (!n) return null;
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new C(1, 1, 44100);
  const [ini, nom, fin] = await Promise.all([v.i, n, v.f].map(async f => { const r = await fetch(['voces', v.id, ...f.split('/')].map(encodeURIComponent).join('/')); if (!r.ok) throw Error('Falta un audio de la voz.'); return c.decodeAudioData(await r.arrayBuffer()); }));
  const nomEn = .8 + ini.duration + .05; return { partes: [[ini, .8], [nom, nomEn], [fin, nomEn + nom.duration + .08]], nomEn, total: nomEn + nom.duration + .08 + fin.duration };
}

/* ---------- botones: esferas mágicas ---------- */
const DIBUJOS = {
  conf: '<path d="M12 2.8l2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 16.7l-5.5 3.1 1.2-6.2L3.1 9.3l6.2-.8z"/><path d="M9.2 12l2 2 3.6-3.8"/>',
  mapa: '<path d="M12 21.5s7-6.4 7-11.7a7 7 0 0 0-14 0c0 5.3 7 11.7 7 11.700z"/><circle cx="12" cy="9.8" r="2.5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.800h17M8 2.800v4M16 2.800v4"/><path d="M12 12l.9 1.9 2.1.3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2.1-.3z"/>',
};
function esfera(tag, clase, texto, largo) {
  const b = el(tag, 'esfera e-' + clase), bola = el('i'); bola.setAttribute('aria-hidden', 'true');
  bola.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${DIBUJOS[clase]}</svg>`;
  b.append(bola, el('span', '', texto)); b.setAttribute('aria-label', largo); return b;
}

function hojaDe(d, una) {
  const p = porId.get(d.plantilla), hoja = el('div', 'hoja');
  hoja.style.aspectRatio = p.a; hoja.dataset.p = p.id;
  const esc = el('div', 'escena'), img = el('img', 'fondo'), con = d.foto && p.f; img.alt = ''; img.src = `plantillas/${p.id}${p.k || con ? '-f' : ''}.jpg`; esc.append(img); hoja.append(esc);
  const poner = (q, r) => { Object.assign(q.style, { left: r[0] + '%', top: r[1] + '%', width: r[2] + '%', height: r[3] + '%' }); esc.append(q); };
  if (con) { const q = el('div', 'foto'), m = `url("plantillas/${p.id}-foto.webp")`; q.style.backgroundImage = `url("${d.foto}")`; q.style.webkitMaskImage = m; q.style.maskImage = m; poner(q, p.f); }
  (p.k || []).forEach((r, i) => {
    const a = animDe(p.id, i + 1), q = el(a ? 'div' : 'img', 'pj'); poner(q, r); if (!a) { q.alt = ''; q.src = `plantillas/${p.id}-${i + 1}.webp`; return; }
    for (const h of [false, true]) { const b = animDe(p.id, i + 1, h); if (h && b.id === a.id) break; const c = el('div', 'cuadros'); c.dataset.h = h ? 1 : ''; Object.assign(c.style, { left: b.r[0] * 100 + '%', top: b.r[1] * 100 + '%', width: b.r[2] * 100 + '%', height: b.r[3] * 100 + '%', backgroundImage: `url("animados/${b.id}.webp")`, backgroundSize: `${b.c * 100}% ${b.f * 100}%`, visibility: h ? 'hidden' : '' }); q.append(c); }
  });
  const zs = zonasDe(d);
  paginas(d, una).forEach((ls, i) => {
    const z = zonaDe(zs, i), caja = el('div', 'zona' + (una || !i ? ' activa' : ''));
    Object.assign(caja.style, { left: z.r[0] + '%', top: z.r[1] + '%', width: z.r[2] + '%', height: z.r[3] + '%' });
    for (const [c, t] of ls) {
      const nom = c === 'nom' || c === 'eda' || c === 'tit', q = el('div', c), b = nom ? z.bn : z.bd;
      q.dataset.c = c; enLetras(q, t);
      const l = c !== 'eda' && nom && letraDe(d); if (l) Object.assign(q.style, { fontFamily: `${l.f},Georgia,serif`, fontWeight: l.g, fontStyle: 'normal', fontSize: l[c] + 'em', letterSpacing: 0, lineHeight: 1.12, marginTop: c === 'nom' ? '.2em' : 0 });
      q.style.color = nom ? z.n : z.d;
      q.style.textShadow = `-1px -1px 0 ${b},1px -1px 0 ${b},-1px 1px 0 ${b},1px 1px 0 ${b},0 0 7px ${b}`;
      caja.append(q);
    }
    hoja.append(caja);
  });
  return hoja;
}
const esElegante = d => !['cumple', 'baby', 'otro'].includes(d.tipo);
let relojes = [], alSalir = [];
function pintar(caja, d, abrir, ya) { // ya = empieza sola, sin el sobre
  relojes.forEach(clearInterval); relojes = []; alSalir.forEach(f => f()); alSalir = [];
  caja.replaceChildren();
  const p = porId.get(d.plantilla), inv = el('div', 'inv' + (esElegante(d) ? ' elegante' : ''));
  const bor = el('div', 'borroso'); bor.style.backgroundImage = `url("plantillas/${p.id}-mini.jpg")`;
  const cuerpo = el('div', 'cuerpo'), hoja = hojaDe(d), acc = el('div', 'acciones');
  const cv = el('canvas'); cv.setAttribute('aria-hidden', 'true');
  cuerpo.append(hoja, acc); inv.append(bor, cuerpo, cv); caja.append(inv);

  const pags = paginas(d), libro = lector(inv, hoja, pags, d); if (pags.length > 1) acc.append(libro.nav);
  const cuenta = el('div', 'cuenta'), f = fechaDe(d);
  const tic = () => {
    if (!f) return;
    const hoy = new Date(), fin = new Date(f); if (!d.hora) fin.setHours(0, 0, 0, 0);
    let s = Math.floor((fin - hoy) / 1000);
    if (s <= 0) { cuenta.replaceChildren(el('div', 'solo', hoy.toDateString() === f.toDateString() ? '🎉 ¡Es hoy!' : '💖 Este evento ya se celebró')); return; }
    cuenta.replaceChildren(...[[Math.floor(s / 86400), 'días'], [Math.floor(s / 3600) % 24, 'horas'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'seg']].map(([n, t]) => { const c = el('div', '', t); c.prepend(el('b', '', n)); return c; }));
  };
  if (f) { tic(); relojes.push(setInterval(tic, 1000)); acc.append(cuenta); }
  const esferas = el('div', 'esferas'); acc.append(esferas);
  if (d.telefono) {
    const b = esfera('button', 'conf', 'Confirmar', 'Confirmar asistencia'); b.type = 'button'; b.onclick = () => confirmar(d); esferas.append(b);
    const l = d.limite && fechaDe({ fecha: d.limite }); if (l) acc.append(el('p', 'limite', 'Confirma hasta el ' + fechaTexto(l).toLowerCase()));
  }
  const enlace = (u, c, t, largo) => { const a = esfera('a', c, t, largo); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; esferas.append(a); };
  if (urlMapa(d)) enlace(urlMapa(d), 'mapa', 'Cómo llegar', 'Cómo llegar');
  if (f) enlace(urlCalendario(d), 'cal', 'Calendario', 'Guardar en mi calendario');

  const encajar = () => hoja.querySelectorAll('.zona').forEach(ajustar);
  encajar(); document.fonts.ready.then(encajar);
  Promise.all([...['20px Fiesta', '20px Texto'].map(x => document.fonts.load(x)), cargarLetra(d)]).then(encajar, () => {});
  if (!abrir) return;
  let ancho = innerWidth, voz = null; const alCambiar = () => { if (innerWidth !== ancho) { ancho = innerWidth; encajar(); } };
  addEventListener('resize', alCambiar); alSalir.push(() => removeEventListener('resize', alCambiar));
  const lista = Promise.all([cargarVoz(d).then(v => { voz = v; }, () => {}), cargarCine(d), cargarLetra(d)]);
  const tapa = el('button', 'tapa'); tapa.type = 'button';
  tapa.append(el('i', '', '💌'), el('b', '', '¡Tienes una invitación!'), el('span', '', 'Toca para abrir'));
  if (!ya) inv.append(tapa);
  const empezar = () => {
    tapa.onclick = null; tapa.classList.add('fuera'); setTimeout(() => tapa.remove(), 650);
    const cine = el('canvas', 'cine'), y = cine.getContext('2d'), mas = voz && !quieto() ? { ...voz, partes: voz.partes.map(([b, s]) => [b, s + CINE.abre]), total: voz.total + CINE.abre } : voz; cine.setAttribute('aria-hidden', 'true');
    let giro = 0; alSalir.push(() => cancelAnimationFrame(giro));
    const pelicula = (dura, dibuja, luego) => { // pasa una escena de cine por encima de la invitación
      const alto = Math.min(inv.clientHeight, caja === $('previa') ? caja.clientHeight : innerHeight), an = inv.clientWidth, z = Math.min(2, devicePixelRatio || 1); cine.width = an * z; cine.height = alto * z; cine.style.height = alto + 'px'; inv.append(cine); const t0 = performance.now(); let listo = !luego;
      const paso = () => { const s = (performance.now() - t0) / 1000; if (!listo && s >= luego[0]) { listo = true; luego[1](); } if (s >= dura) { cine.remove(); return; } const W = Math.min(cine.width, cine.height * .72), H = cine.height; if (W < cine.width) { y.setTransform(1, 0, 0, 1, 0, 0); } dibuja(y, cine.width, H, s, d); giro = requestAnimationFrame(paso); }; paso();
    };
    const historia = () => { inv.classList.add('abierta'); libro.animar(voz); libro.mostrar(0, () => { if (!quieto()) pelicula(CINE.final, finalCine); }, voz?.nomEn); efectos(cv, d.efecto); };
    cine.onclick = () => {}; if (quieto()) historia(); else pelicula(CINE.dura, apertura, [CINE.abre, historia]);
    if (MELODIAS[d.musica] || voz) {
      const s = el('button', 'sonido', '🔊'); s.type = 'button'; s.setAttribute('aria-label', 'Apagar o encender la música'); inv.append(s);
      let parar = tocar(d.musica, 0, mas); alSalir.push(() => { if (parar) parar(); });
      s.onclick = () => { if (parar) { parar(); parar = null; s.textContent = '🔇'; } else { parar = tocar(d.musica); s.textContent = '🔊'; } };
    }
  };
  tapa.onclick = empezar; if (ya) lista.then(() => { if (inv.isConnected) empezar(); });
}

/* ---------- confirmar asistencia ---------- */
function confirmar(d) {
  const c = $('confirmar'), f = el('form'); c.replaceChildren(f);
  f.append(el('h2', '', 'Confirmar asistencia'));
  const l1 = el('label', '', 'Tu nombre'), nom = el('input'); nom.maxLength = 60; nom.required = true; l1.append(nom);
  const fs = el('fieldset');
  [['si', 'Sí, voy a asistir'], ['no', 'No podré ir']].forEach(([v, t], i) => { const l = el('label'), r = el('input'); r.type = 'radio'; r.name = 'va'; r.value = v; r.checked = !i; l.append(r, t); fs.append(l); });
  const l2 = el('label', '', '¿Cuántos van en total?'), num = el('input'); num.type = 'number'; num.min = 1; num.max = 30; num.value = 1; l2.append(num);
  fs.onchange = () => { l2.hidden = f.va.value === 'no'; num.disabled = l2.hidden; };
  const fila = el('div', 'fila'), no = el('button', 'sec', 'Cancelar'), si = el('button', 'wa', 'Enviar por WhatsApp');
  no.type = 'button'; no.onclick = () => c.close(); fila.append(no, si);
  f.append(l1, fs, l2, el('p', 'nota', 'Se abre WhatsApp con tu respuesta escrita. Solo falta que pulses enviar.'), fila);
  f.onsubmit = e => {
    e.preventDefault();
    const n = nom.value.trim(); if (!n) return nom.focus();
    const cuando = `${fechaTexto(fechaDe(d)).toLowerCase()}`;
    const t = f.va.value === 'si' ? `✅ Hola, soy ${n}. Confirmo mi asistencia ${TIPOS[d.tipo].de(d)} (${cuando}). Vamos ${num.value} ${num.value === '1' ? 'persona' : 'personas'}.`
      : `Hola, soy ${n}. Gracias por invitarme ${TIPOS[d.tipo].de(d)} (${cuando}), pero no podré asistir.`;
    open(urlWa(d.telefono, t), '_blank', 'noopener'); c.close();
  };
  c.showModal();
}

/* ---------- animaciones ---------- */
const COLORES = ['#ff4d8d', '#ffd23f', '#3ec1ff', '#7cf29c', '#b388ff', '#ff8a3d'];
const FORMAS = {
  confeti(x, p) { x.rotate(p.f); x.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2); },
  petalos(x, p) { x.rotate(p.f); x.fillStyle = '#f9b9cd'; x.beginPath(); x.ellipse(0, 0, p.t, p.t / 2, 0, 0, 7); x.fill(); },
  estrellas(x, p) { x.globalAlpha = .35 + .6 * Math.abs(Math.sin(p.f * 1.6)); x.fillStyle = '#ffe58a'; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? p.t * .32 : p.t; x.lineTo(Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r); } x.fill(); },
  globos(x, p) { x.globalAlpha = .85; x.beginPath(); x.ellipse(0, 0, p.t, p.t * 1.25, 0, 0, 7); x.fill(); x.strokeStyle = p.c; x.beginPath(); x.moveTo(0, p.t * 1.25); x.lineTo(Math.sin(p.f) * 4, p.t * 3); x.stroke(); },
  corazones(x, p) { const t = p.t; x.globalAlpha = .85; x.fillStyle = '#ff4d79'; x.beginPath(); x.moveTo(0, t * .8); x.bezierCurveTo(-t * 1.5, -t * .3, -t * .6, -t * 1.2, 0, -t * .4); x.bezierCurveTo(t * .6, -t * 1.2, t * 1.5, -t * .3, 0, t * .8); x.fill(); },
};
function efectos(cv, tipo) {
  if (tipo === 'nada' || !EFECTOS[tipo] || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const x = cv.getContext('2d'), col = COLORES, sube = tipo === 'globos' || tipo === 'corazones';
  let W, H, id, vivo = true, antes = 0;
  const medir = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W; cv.height = H; };
  medir(); addEventListener('resize', medir);
  const nueva = ini => ({ x: Math.random() * W, y: ini ? Math.random() * H : sube ? H + 40 : -30, v: 25 + Math.random() * 45, t: sube ? 9 + Math.random() * 11 : 4 + Math.random() * 6, f: Math.random() * 6, c: col[Math.random() * col.length | 0] });
  const ps = Array.from({ length: sube ? 16 : 42 }, () => nueva(true));
  const dibuja = p => FORMAS[tipo](x, p);
  const paso = ms => {
    if (!vivo) return;
    const dt = Math.min(.05, (ms - antes) / 1000); antes = ms; x.clearRect(0, 0, W, H);
    ps.forEach((p, i) => {
      p.y += (sube ? -1 : 1) * p.v * dt; p.f += dt * 1.6; if (sube ? p.y < -60 : p.y > H + 30) ps[i] = p = nueva();
      x.save(); x.translate(p.x + Math.sin(p.f) * 14, p.y); x.fillStyle = p.c; dibuja(p); x.restore();
    });
    id = requestAnimationFrame(paso);
  };
  id = requestAnimationFrame(paso);
  alSalir.push(() => { vivo = false; cancelAnimationFrame(id); removeEventListener('resize', medir); });
}

/* ---------- música de cajita (se genera aquí: no usa grabaciones de nadie) ---------- */
const MELODIAS = { // [nota MIDI, tiempos]
  cumple: { s: .42, n: [[67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2], [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2], [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2], [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 3]] },
  suave: { s: .5, n: [[78, 1], [76, 1], [74, 1], [73, 1], [71, 1], [69, 1], [71, 1], [73, 1], [74, .5], [78, .5], [81, .5], [79, .5], [78, .5], [74, .5], [78, .5], [76, .5], [74, .5], [71, .5], [74, .5], [81, .5], [79, .5], [83, .5], [81, .5], [79, .5]] },
};
function tocar(cual, grabar, voz) { // grabar = segundos: el sonido va al video y no a los parlantes
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return Object.assign(() => {}, { pistas: [] });
  const ac = new C(), m = MELODIAS[cual], vol = ac.createGain(); vol.gain.value = .22; const sal = grabar ? ac.createMediaStreamDestination() : ac.destination; vol.connect(sal);
  if (grabar) { vol.gain.setValueAtTime(.22, ac.currentTime + grabar - 1.5); vol.gain.linearRampToValueAtTime(0, ac.currentTime + grabar - .1); }
  if (voz) { // la música baja mientras habla el personaje
    const base = ac.currentTime, hv = ac.createGain(); hv.connect(sal); vol.gain.setValueAtTime(.22, base + .5); vol.gain.linearRampToValueAtTime(.06, base + .8); vol.gain.setValueAtTime(.06, base + voz.total); vol.gain.linearRampToValueAtTime(.22, base + voz.total + .6);
    voz.partes.forEach(([b, en]) => { const s = ac.createBufferSource(); s.buffer = b; s.connect(hv); s.start(base + en); });
  }
  let t = ac.currentTime + .5, i = 0;
  const nota = (n, cuando, dur, g) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((n - 69) / 12); e.gain.setValueAtTime(0, cuando); e.gain.linearRampToValueAtTime(g, cuando + .01); e.gain.exponentialRampToValueAtTime(.001, cuando + dur); o.connect(e).connect(vol); o.start(cuando); o.stop(cuando + dur + .05); };
  const llenar = () => { while (t < ac.currentTime + 1.5) { const [n, d] = m.n[i]; nota(n, t, Math.max(1, d * m.s * 2), .8); nota(n - 12, t, 1, .22); t += d * m.s; if (++i === m.n.length) { i = 0; t += 1.2; } } };
  if (m) llenar(); const id = m ? setInterval(llenar, 400) : 0;
  const oculto = () => document.hidden ? ac.suspend() : ac.resume(); if (!grabar) document.addEventListener('visibilitychange', oculto);
  return Object.assign(() => { clearInterval(id); document.removeEventListener('visibilitychange', oculto); ac.close(); }, { pistas: grabar ? sal.stream.getTracks() : [] });
}

/* ---------- formulario ---------- */
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const guardado = { leer(k) { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, poner(k, v) { try { localStorage.setItem(k, v); } catch { /* sin espacio */ } } };
let foto = '', plantilla = '', cat = '', tocados = new Set();
const deForm = ['tipo', 'nombre', 'edad', 'fecha', 'hora', 'lugar', 'direccion', 'mapa', 'frase', 'mensaje', 'limite', 'efecto', 'musica', 'voz', 'letra', 'abre'];
function datos() {
  const d = { plantilla };
  deForm.forEach(c => { d[c] = $(c).value.trim(); });
  const n = $('telefono').value.replace(/\D/g, ''); d.telefono = n ? $('pais').value.replace(/\D/g, '') + n : '';
  if (!TIPOS[d.tipo].edad) d.edad = '';
  d.foto = porId.get(plantilla)?.f ? foto : '';
  return d;
}
function ponerTipo(cambio) {
  const t = TIPOS[$('tipo').value];
  $('etNombre').textContent = t.nombre; $('cajaEdad').hidden = !t.edad;
  if (cambio && $('etEdad').textContent !== (t.edad || '')) $('edad').value = ''; // la edad no pasa a ser el segundo nombre
  $('etEdad').textContent = t.edad || '';
  for (const c of ['frase', 'mensaje', 'efecto', 'musica']) if (!tocados.has(c)) $(c).value = t[c];
}
let espera, video = null, senal = null;
function soltarVideo() { // si cambian los datos, el video anterior ya no vale
  if (senal) senal.cancelado = true;
  video = null; const v = $('resultado'); if (v.src) { URL.revokeObjectURL(v.src); v.removeAttribute('src'); } v.hidden = true;
  $('bajarVideo').disabled = $('compartirVideo').disabled = true; $('estadoVideo').textContent = 'Video vertical para WhatsApp, TikTok y estados.';
}
function refrescar() {
  marcarEstilo();
  $('listo').hidden = true; soltarVideo(); $('error').hidden = true;
  $('cajaFoto').hidden = !porId.get(plantilla)?.f; $('quitarFoto').hidden = !foto;
  const m = $('mapa').value.trim(), malo = m && !mapaValido(m);
  $('notaMapa').hidden = !malo; $('notaMapa').textContent = 'Ese enlace no es de Google Maps. En Maps pulsa Compartir y luego Copiar enlace.';
  const falta = VOCES.some(v => v.id === $('voz').value) && $('nombre').value.trim() && !audioNombre(datos());
  $('notaVoz').hidden = !falta; $('notaVoz').textContent = `Todavía no está grabado el nombre «${$('nombre').value.trim()}» con esa voz: la invitación saldrá sin voz.`;
  clearTimeout(espera); espera = setTimeout(() => {
    pintar($('previa'), datos(), false);
    guardado.poner('invitacion', JSON.stringify({ d: datos(), pais: $('pais').value, tel: $('telefono').value, tocados: [...tocados] }));
    guardado.poner('foto', foto);
  }, 120);
}
function marcarEstilo() { // botones de letra y apertura
  const d = datos(), n = quien(d).split(/\s+/)[0] || 'Valentina';
  for (const c of ['letra', 'abre']) [...$(c + 's').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.v === $(c).value));
  [...$('letras').children].forEach(b => { b.firstChild.textContent = n.slice(0, 12); });
  $('notaAbre').textContent = $('abre').value ? '' : `Para este diseño: ${ABRES[abreDe(d)]}.`;
}
function galeria() {
  const sin = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), q = sin($('buscar').value.trim());
  const ver = PL.filter(p => (!cat || (cat === 'foto' ? p.f : p.c === cat)) && (!q || sin(p.t + ' ' + CATS[p.c]).includes(q)));
  $('galeria').replaceChildren(...ver.map(p => {
    const b = el('button'), i = el('img'); i.loading = 'lazy'; i.alt = ''; i.src = `plantillas/${p.id}-mini.jpg`;
    b.type = 'button'; b.setAttribute('aria-pressed', p.id === plantilla); b.append(i, p.t); b.onclick = () => elegir(p.id); b.dataset.id = p.id; return b;
  }));
  if (!ver.length) $('galeria').append(el('p', 'nota', 'No hay diseños con ese nombre.'));
}
function elegir(id) {
  const antes = porId.get(plantilla), p = porId.get(id); plantilla = id;
  if (!antes || antes.c !== p.c) { const t = TIPO_DE_CAT[p.c]; if (TIPO_DE_CAT[antes?.c] !== t) { $('tipo').value = t; ponerTipo(true); } }
  document.querySelectorAll('#galeria button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); refrescar();
}
function revisar(d) {
  if (!d.nombre) return ['nombre', 'Falta el nombre.'];
  if (!fechaDe(d)) return ['fecha', 'Falta la fecha.'];
  if (d.mapa && !mapaValido(d.mapa)) return ['mapa', 'El enlace del mapa no es de Google Maps.'];
  if (!urlMapa(d)) return ['direccion', 'Falta la dirección o el enlace de Maps.'];
  if (!/^\d{9,15}$/.test(d.telefono)) return ['telefono', 'Revisa el WhatsApp: hace falta para recibir las confirmaciones.'];
  if (d.telefono.startsWith('51') && !/^519\d{8}$/.test(d.telefono)) return ['telefono', 'Un celular de Perú tiene 9 dígitos y empieza en 9.'];
  return null;
}
function basePublica() {
  if (!LOCAL) return location.origin + location.pathname;
  try { const u = new URL($('publica').value.trim()); if (/^https?:$/.test(u.protocol)) return u.origin + u.pathname; } catch { /* vacía */ }
  return location.origin + location.pathname;
}
function notaLocal() {
  const lista = !['localhost', '127.0.0.1'].includes(new URL(basePublica()).hostname);
  $('notaLocal').textContent = lista ? 'Los enlaces se crean con esta dirección.' : 'Aún no has publicado la página: el enlace y el código QR no abren en el celular. Cuando la publiques, pega aquí su dirección y crea el QR de nuevo.';
  $('notaLocal').classList.toggle('malo', !lista); $('enviar').disabled = $('bajarQR').disabled = LOCAL && !lista; $('bajarQR').title = $('bajarQR').disabled ? 'Primero publica la página: así el QR abre en cualquier celular.' : '';
}
function iniciarCreador() {
  document.title = 'Crea tu invitación'; $('creador').hidden = false;
  const op = (s, o) => $(s).replaceChildren(...Object.entries(o).map(([v, t]) => new Option(t.n || t, v)));
  for (const [c, o] of [['letra', LETRAS], ['abre', ABRES]]) {
    op(c, o); $(c + 's').replaceChildren(...Object.entries(o).map(([v, q]) => { const b = el('button'); b.type = 'button'; b.dataset.v = v; if (c === 'letra') { const m = el('b'); if (q.f) { m.style.fontFamily = q.f; m.style.fontWeight = q.g; } b.append(m, q.n); } else b.textContent = q; b.onclick = () => { $(c).value = v; refrescar(); if (c === 'abre') setTimeout(() => $('verAnimacion').click(), 200); }; return b; }));
  }
  op('tipo', TIPOS); op('efecto', EFECTOS); op('musica', MUSICAS); op('voz', { nada: VOCES.length ? 'Sin voz' : 'Sin voz (aún no hay grabaciones)', ...Object.fromEntries(VOCES.map(v => [v.id, v.t])) });
  $('categorias').replaceChildren(...[['', 'Todos'], ...(PL.some(p => p.f) ? [['foto', '📷 Con tu foto']] : []), ...Object.entries(CATS).filter(([c]) => PL.some(p => p.c === c))].map(([c, t]) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', c === cat); b.onclick = () => { cat = c; [...$('categorias').children].forEach(q => q.setAttribute('aria-pressed', q === b)); galeria(); }; return b; }));
  const pedida = decodeURIComponent((/^#p=(.+)/.exec(location.hash) || [])[1] || '');
  try {
    const g = JSON.parse(guardado.leer('invitacion'));
    if (porId.has(g.d.plantilla) && TIPOS[g.d.tipo]) { plantilla = g.d.plantilla; tocados = new Set(g.tocados); deForm.forEach(c => { $(c).value = g.d[c] || ''; }); if (!$('voz').value) $('voz').value = 'nada'; $('pais').value = g.pais; $('telefono').value = g.tel; }
  } catch { /* primera vez */ }
  foto = /^data:image\//.test(guardado.leer('foto')) ? guardado.leer('foto') : '';
  if (!plantilla) { plantilla = PL[0].id; $('tipo').value = TIPO_DE_CAT[PL[0].c]; }
  ponerTipo(); if (porId.has(pedida)) elegir(pedida);
  galeria(); refrescar();
  $('buscar').oninput = galeria;
  $('foto').onchange = async e => { const a = e.target.files[0]; e.target.value = ''; if (!a) return; try { const u = await new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(a); }); foto = encoger(await cargarFoto(u), 900, 'image/jpeg', .85); $('notaFoto').textContent = 'Así se verá tu foto. En el enlace va más liviana; en el video, en buena calidad.'; } catch { foto = ''; $('notaFoto').textContent = 'Esa foto no se pudo abrir. Prueba con otra en JPG o PNG.'; } refrescar(); };
  $('quitarFoto').onclick = () => { foto = ''; refrescar(); };
  $('form').onsubmit = e => e.preventDefault();
  $('form').addEventListener('input', e => { if (['frase', 'mensaje', 'efecto', 'musica'].includes(e.target.id)) tocados.add(e.target.id); if (e.target.id === 'tipo') ponerTipo(true); refrescar(); });
  $('limpiar').onclick = () => { if (!confirm('¿Borrar los datos escritos?')) return; $('form').reset(); foto = ''; $('telefono').value = ''; tocados.clear(); $('tipo').value = TIPO_DE_CAT[porId.get(plantilla).c]; ponerTipo(); refrescar(); };
  const nota = t => { $('notaMapa').hidden = false; $('notaMapa').textContent = t; };
  $('probarMapa').onclick = () => { const u = urlMapa(datos()); if (u) open(u, '_blank', 'noopener'); else nota('Escribe la dirección o pega el enlace de Maps.'); };
  $('miUbicacion').onclick = () => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => { $('mapa').value = `https://www.google.com/maps/search/?api=1&query=${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`; refrescar(); }, () => nota('No pude leer tu ubicación. Pega el enlace de Maps.'), { enableHighAccuracy: true, timeout: 15000 }) : nota('Este navegador no da la ubicación.');
  $('local').hidden = !LOCAL; $('publica').value = guardado.leer('publica'); notaLocal();
  $('publica').oninput = () => { guardado.poner('publica', $('publica').value.trim()); $('listo').hidden = true; notaLocal(); };
  $('otraFrase').onclick = () => { const l = FRASES[$('tipo').value], i = l.indexOf($('frase').value); $('frase').value = l[(i + 1) % l.length]; tocados.add('frase'); refrescar(); };
  const archivo = () => ('invitacion-' + quien(datos())).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
  const estado = t => { $('estadoVideo').textContent = t; };
  const valido = () => { const d = datos(), mal = revisar(d); if (!mal) { $('error').hidden = true; return d; } $('error').hidden = false; $('error').textContent = mal[1]; $(mal[0]).focus(); return null; };
  $('hacerVideo').onclick = async () => {
    if (senal) { senal.cancelado = true; return; }
    const d = valido(); if (!d) return;
    soltarVideo(); const s = senal = { cancelado: false }; $('hacerVideo').textContent = 'Cancelar video'; $('barra').hidden = false; $('barra').value = 0; estado(`Creando tu video: tarda ${$('duracion').value} segundos. No cambies de pestaña.`);
    try {
      const b = await VIDEO.grabar(d, +$('duracion').value, v => { $('barra').value = v; }, s);
      video = { b, n: archivo() + (b.type.includes('mp4') ? '.mp4' : '.webm') }; $('resultado').src = URL.createObjectURL(b); $('resultado').hidden = false; $('resultado').play().catch(() => {}); $('bajarVideo').disabled = $('compartirVideo').disabled = false; estado('¡Tu video está listo!');
    } catch (e) { estado(e.message); }
    senal = null; $('barra').hidden = true; $('hacerVideo').textContent = '✨ Crear mi video';
  };
  $('duracion').onchange = soltarVideo;
  const estreno = () => { clearTimeout(espera); pintar($('previa'), datos(), true, true); $('previa').scrollTop = 0; $('previa').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  $('verAnimacion').onclick = estreno;
  $('bajarVideo').onclick = () => VIDEO.bajar(video.b, video.n);
  $('compartirVideo').onclick = async () => { const f = new File([video.b], video.n, { type: video.b.type }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* cerró el menú */ } } else { VIDEO.bajar(video.b, video.n); estado('Se descargó el video: adjúntalo en WhatsApp, TikTok o Facebook.'); } };
  $('bajarImagen').onclick = async () => { const d = valido(); if (d) VIDEO.bajar(await VIDEO.foto(d), archivo() + '.png'); };
  $('bajarQR').onclick = async () => VIDEO.bajar(await VIDEO.tarjetaQR(datos(), $('enlace').value.replace(/(#i=[\w-]+)\..*/, '$1')), archivo() + '-qr.png');
  $('crear').onclick = async () => {
    const d = datos(), mal = revisar(d);
    if (mal) { $('error').hidden = false; $('error').textContent = mal[1]; $(mal[0]).focus(); return; }
    $('error').hidden = true; $('enlace').value = basePublica() + '#i=' + codificar(d) + await fotoEnlace(d).catch(() => ''); $('listo').hidden = false; $('notaQR').hidden = !d.foto; estreno();
  };
  $('copiar').onclick = async () => { try { await navigator.clipboard.writeText($('enlace').value); } catch { $('enlace').select(); document.execCommand('copy'); } $('copiar').textContent = '¡Copiado!'; setTimeout(() => { $('copiar').textContent = 'Copiar'; }, 1500); };
  $('abrir').onclick = () => open(location.pathname + '#i=' + $('enlace').value.split('#i=')[1], '_blank', 'noopener');
  $('enviar').onclick = () => { const d = datos(); open('https://wa.me/?text=' + encodeURIComponent(`💌 ¡Tienes una invitación ${TIPOS[d.tipo].de(d)}!\n${$('enlace').value}`), '_blank', 'noopener'); };
}

/* ---------- inicio ---------- */
function iniciar() {
  const m = /^#i=([\w-]+)(?:\.([\w-]+))?/.exec(location.hash);
  if (!PL.length) { document.body.append(el('p', 'nota', 'Faltan las plantillas (catalogo.js).')); return; }
  if (!m) return iniciarCreador();
  const d = decodificar(m[1]); $('invitacion').hidden = false;
  if (!d) { const p = el('p', '', 'Este enlace está incompleto. Pide que te lo envíen de nuevo.'); p.style.cssText = 'padding:40px 20px;text-align:center;font-size:18px'; $('invitacion').append(p); return; }
  d.foto = fotoDeEnlace(m[2]);
  document.title = `Invitación de ${quien(d)}`; pintar($('invitacion'), d, true);
}
addEventListener('hashchange', () => location.reload());
if (LOCAL) { // si la app cambió mientras la pestaña estaba abierta, se actualiza al volver a ella (los datos quedan guardados)
  const version = () => Promise.all(['app.js', 'aperturas.js', 'catalogo.js', 'animados/lista.js'].map(u => fetch(u, { method: 'HEAD', cache: 'no-store' }).then(r => r.headers.get('Last-Modified')))).then(String, () => ''); let v0 = ''; version().then(v => { v0 = v; });
  addEventListener('focus', () => version().then(v => { if (v0 && v && v !== v0 && !senal) location.reload(); }));
}
if (!document.documentElement.dataset.pagina) iniciar(); // leoncito.html usa estas piezas pero tiene su propia pagina
