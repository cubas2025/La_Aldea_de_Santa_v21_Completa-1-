/* Portadas de los cuentos del sistema («Cuentos del mundo» en vivo).
   Guarda cada portada en assets/portadas-cuentos/ con el nombre que muestra portadas-cuentos.html
   (por ejemplo «los-ducados-de-las-estrellas.jpg»). Sirve .jpg, .png o .webp, de preferencia vertical 1080 × 1350
   y de menos de 1 MB. Si un cuento todavía no tiene portada, se usan sus ilustraciones de siempre. */
(() => {
  'use strict';
  const DIR = 'assets/portadas-cuentos/', EXT = ['jpg', 'png', 'webp'];
  const slug = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/ñ/g, 'n').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'cuento';
  /* La misma lista y el mismo orden que cuenta el en vivo: primero los 12 del Quiz Niños, luego Cuentos del mundo (sin repetir). */
  function list() {
    const seen = new Set(), out = [];
    for (const c of [...(window.ALDEA_CUENTOS_NAVIDAD || []), ...(window.CUENTOS_MUNDO || [])]) {
      const k = String(c.titulo).toLowerCase(); if (!c.paginas?.length || seen.has(k)) continue;
      seen.add(k); out.push({ titulo: c.titulo, autor: c.autor || '', archivo: slug(c.titulo) });
    }
    return out;
  }
  /* Busca la portada (una vez por cuento): devuelve la dirección o null si aún no existe. */
  const cache = new Map();
  function find(titulo) {
    const s = slug(titulo); if (cache.has(s)) return cache.get(s);
    const p = (async () => {
      for (const e of EXT) {
        const url = `${DIR}${s}.${e}`;
        const ok = await new Promise(r => { const im = new Image(); im.onload = () => r(im.naturalWidth > 0); im.onerror = () => r(false); im.src = url; });
        if (ok) return url;
      }
      return null;
    })();
    cache.set(s, p); return p;
  }
  window.ALDEA_PORTADAS = { DIR, EXT, slug, list, find };
})();
