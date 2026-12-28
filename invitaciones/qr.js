'use strict';
/* Código QR (modo bytes, nivel L). Devuelve una matriz de true/false. */
window.crearQR = (() => {
  const EC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];
  const BL = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25];
  const crudos = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return r; };
  const cabe = v => Math.floor(crudos(v) / 8) - EC[v] * BL[v];
  const mul = (a, b) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((b >>> i) & 1) * a; } return z; };
  const divisor = g => { const r = Array(g).fill(0); r[g - 1] = 1; let x = 1; for (let i = 0; i < g; i++) { for (let j = 0; j < g; j++) { r[j] = mul(r[j], x); if (j + 1 < g) r[j] ^= r[j + 1]; } x = mul(x, 2); } return r; };
  const resto = (d, v) => { const r = v.map(() => 0); for (const b of d) { const f = b ^ r.shift(); r.push(0); v.forEach((c, i) => { r[i] ^= mul(c, f); }); } return r; };
  const MASC = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

  function armar(v, cod, masc) {
    const n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(false)), fijo = Array.from({ length: n }, () => Array(n).fill(false));
    const pon = (x, y, b) => { m[y][x] = !!b; fijo[y][x] = true; };
    for (let i = 0; i < n; i++) { pon(6, i, i % 2 === 0); pon(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const q = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) pon(x, y, q !== 2 && q !== 4); }
    if (v > 1) {
      const k = Math.floor(v / 7) + 2, paso = Math.floor((v * 8 + k * 3 + 5) / (k * 4 - 4)) * 2, p = [6]; for (let q = n - 7; p.length < k; q -= paso) p.splice(1, 0, q);
      p.forEach((a, i) => p.forEach((b, j) => { if ((!i && !j) || (!i && j === k - 1) || (i === k - 1 && !j)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) pon(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    }
    const dato = 1 << 3 | masc; let r = dato; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const f = (dato << 10 | r) ^ 0x5412, bit = i => (f >>> i) & 1;
    for (let i = 0; i <= 5; i++) pon(8, i, bit(i)); pon(8, 7, bit(6)); pon(8, 8, bit(7)); pon(7, 8, bit(8)); for (let i = 9; i < 15; i++) pon(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) pon(n - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) pon(8, n - 15 + i, bit(i)); pon(8, n - 8, 1);
    if (v > 6) { let q = v; for (let i = 0; i < 12; i++) q = (q << 1) ^ ((q >>> 11) * 0x1f25); const b = v << 12 | q; for (let i = 0; i < 18; i++) { const c = (b >>> i) & 1, x = n - 11 + i % 3, y = Math.floor(i / 3); pon(x, y, c); pon(y, x, c); } }
    let i = 0;
    for (let der = n - 1; der >= 1; der -= 2) { if (der === 6) der = 5; for (let z = 0; z < n; z++) for (let j = 0; j < 2; j++) { const x = der - j, y = (der + 1) & 2 ? z : n - 1 - z; if (!fijo[y][x]) { let b = i < cod.length * 8 ? (cod[i >>> 3] >>> (7 - (i & 7))) & 1 : 0; i++; if (MASC[masc](x, y) === 0) b ^= 1; m[y][x] = !!b; } } }
    return m;
  }
  function castigo(m) { // elige la máscara más fácil de leer
    const n = m.length; let p = 0, negros = 0;
    for (let y = 0; y < n; y++) { let a = 0, b = 0; for (let x = 0; x < n; x++) { negros += m[y][x]; a = x && m[y][x] === m[y][x - 1] ? a + 1 : 1; b = x && m[x][y] === m[x - 1][y] ? b + 1 : 1; for (const c of [a, b]) p += c === 5 ? 3 : c > 5 ? 1 : 0; if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3; } }
    return p + Math.floor(Math.abs(negros * 20 - n * n * 10) / (n * n)) * 10;
  }
  return (texto, mascara = -1) => {
    const b = [...new TextEncoder().encode(texto)]; let v = 1;
    while (v <= 40 && b.length * 8 + 4 + (v < 10 ? 8 : 16) > cabe(v) * 8) v++;
    if (v > 40) throw Error('El enlace es demasiado largo');
    const bits = [], mete = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); };
    mete(4, 4); mete(b.length, v < 10 ? 8 : 16); b.forEach(x => mete(x, 8)); mete(0, Math.min(4, cabe(v) * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const d = []; for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let r = 0xec; d.length < cabe(v); r ^= 0xec ^ 0x11) d.push(r);
    const tot = Math.floor(crudos(v) / 8), nb = BL[v], cortos = nb - tot % nb, largo = Math.floor(tot / nb), div = divisor(EC[v]), bl = [];
    for (let i = 0, k = 0; i < nb; i++) { const p = d.slice(k, k + largo - EC[v] + (i < cortos ? 0 : 1)); k += p.length; bl.push([p, resto(p, div)]); }
    const cod = []; for (let i = 0; i <= largo - EC[v]; i++) for (const [p] of bl) if (i < p.length) cod.push(p[i]); for (let i = 0; i < EC[v]; i++) for (const [, e] of bl) cod.push(e[i]);
    if (mascara >= 0) return armar(v, cod, mascara);
    return MASC.map((_, i) => armar(v, cod, i)).map(m => [castigo(m), m]).sort((x, y) => x[0] - y[0])[0][1];
  };
})();
