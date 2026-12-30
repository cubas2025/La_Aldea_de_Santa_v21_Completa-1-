// Rescata herramientas perdidas: copia las carpetas que aun existen y rehace los archivos guardados en los registros de Claude de esta PC.
// Todo va a una carpeta NUEVA. No borra, no mueve y no cambia nada de lo que ya existe.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import readline from 'node:readline';
const [, , salida, listaTxt, informe] = process.argv, casa = process.env.REC_CASA || os.homedir();
const TOOLS = ['vibes-lotes', 'Organizador-Archivos', 'Mis-Archivos-Remoto', 'Transferir-Archivos', 'CUBAS-Transferencia', 'Puente-PC', 'Panel-Central', 'Subtitulos-TikTok', 'santa-live', 'Lector-Voz-TikTok-YouTube'];
const RX = new RegExp('(?:^|/)(' + TOOLS.join('|') + ')/(.+)$', 'i'), NOM = new RegExp(TOOLS.join('|') + '|Mis-Herramientas', 'i');
const out = [], T = s => { out.push(s); console.log(s); };
const hora = t => { const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${z(d.getDate())}-${z(d.getMonth() + 1)}-${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`; };
const tapa = s => s.replace(/\b(sk-|gsk_|AIza|xai-|ghp_|github_pat_|r8_|hf_)[\w-]{6,}/g, '<clave oculta>').replace(/\s+/g, ' ');
const donde = p => { p = String(p || '').replace(/\\/g, '/'); if (/\/(node_modules|\.git|Temp|scratchpad|__pycache__|\.venv)\//i.test(p)) return null; const m = RX.exec(p); if (!m || /(^|\/)\.\.(\/|$)|[:*?"<>|]/.test(m[2])) return null; return [TOOLS.find(t => t.toLowerCase() === m[1].toLowerCase()), m[2]]; };
function* archivos(d, ext) { let l = []; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of l) { const p = path.join(d, e.name); if (e.isDirectory()) yield* archivos(p, ext); else if (e.name.endsWith(ext)) yield p; } }

// 1. leer los registros
const ev = [], ord = new Map(), fallo = new Set(); let leidos = 0;
const MALO = /\b(Remove-Item|Move-Item|Rename-Item|SendToRecycleBin|DeleteDirectory|DeleteFile|rmdir|robocopy|rmtree|shutil\.move|rmSync|renameSync)\b|\brm\s+-|\bmv\s+["'\/\w]|\brd\s+\/s|\bdel\s+\/|\bmove\s+["']/i;
for (const f of [...archivos(path.join(casa, '.claude', 'projects'), '.jsonl'), ...archivos(path.join(casa, '.codex', 'sessions'), '.jsonl')]) {
  leidos++; const quien = f.includes('.codex') ? 'Codex' : 'Claude';
  for await (const l of readline.createInterface({ input: fs.createReadStream(f, 'utf8'), crlfDelay: Infinity })) {
    if (l.length > 6e7) continue; const err = /"is_error":\s?true/.test(l); if (!err && !NOM.test(l)) continue; let o; try { o = JSON.parse(l); } catch { continue; } const t = Date.parse(o.timestamp) || 0;
    const c = o.message && Array.isArray(o.message.content) ? o.message.content : [];
    for (const b of c) { if (b.type === 'tool_result' && b.is_error) fallo.add(b.tool_use_id); if (b.type === 'tool_use' && b.input && typeof b.input.command === 'string') ord.set(b.id, { t, quien, c: b.input.command, d: b.input.description || '' }); }
    if (o.payload && /function_call|local_shell|custom_tool/.test(o.payload.type || '')) { const a = o.payload.arguments || o.payload.input || JSON.stringify(o.payload.action || ''); ord.set(f + t + ord.size, { t, quien, c: String(a), d: '' }); }
    const r = o.toolUseResult; if (r && typeof r === 'object') { const p = r.filePath || (r.file && r.file.filePath), q = donde(p); if (q) ev.push({ t, q, r }); }
  } }
T('RESCATE DE TUS HERRAMIENTAS (no borro, no muevo y no cambio nada de lo que ya tienes)'); T(''); T(`Registros leidos: ${leidos}`);

// 2. ordenes de borrar o mover
T(''); T('1. ORDENES DE BORRAR, MOVER O RENOMBRAR QUE TOCARON TUS HERRAMIENTAS'); let k = 0; const visto = new Set();
for (const [id, x] of [...ord].sort((a, b) => a[1].t - b[1].t)) {
  if (x.t < Date.parse('2026-12-13') || !NOM.test(x.c) || /Move-Item\s*\|\s*Remove-Item|Remove-Item\s*\|\s*Move-Item|\(Remove-Item\|/i.test(x.c)) continue; const lim = tapa(x.c), m = MALO.exec(lim); if (!m || visto.has(x.t + lim)) continue; visto.add(x.t + lim);
  if (++k > 45) continue; T(`   ${hora(x.t)}  ${x.quien}${fallo.has(id) ? ' (dio error o no se permitio)' : ''}: ${tapa(x.d).slice(0, 110)}`); T(`        ${lim.slice(Math.max(0, m.index - 90), m.index + 210)}`); }
T(k ? `   (${k} en total)` : '   Ninguna.');

// 3. rehacer los archivos, en orden
const est = {}; ev.sort((a, b) => a.t - b.t); let parc = 0;
const pon = (s, a, b, todo) => a === '' ? null : s.includes(a) ? (todo ? s.split(a).join(b) : s.replace(a, () => b)) : null;
for (const { t, q: [h, rel], r } of ev) { const e = est[h] ||= new Map(), kk = rel.toLowerCase(), ya = e.get(kk); let s = null;
  if (typeof r.content === 'string' && r.filePath) s = r.content;
  else if (r.file && typeof r.file.content === 'string') { if ((r.file.startLine ?? 1) === 1 && r.file.numLines >= r.file.totalLines) s = r.file.content; else if (!ya) e.set(kk, { rel, t, s: null }); }
  else if (typeof r.oldString === 'string' || Array.isArray(r.edits)) { s = r.originalFile ?? r.originalFileContents ?? (ya && ya.s); const L = Array.isArray(r.edits) ? r.edits.map(i => [i.old_string ?? i.oldString, i.new_string ?? i.newString, i.replace_all ?? i.replaceAll]) : [[r.oldString, r.newString, r.replaceAll]];
    if (r.originalFile === '' && r.oldString === '') s = r.newString; else for (const [a, b, z] of L) if (typeof s === 'string') s = pon(s, a ?? '', b ?? '', z); if (typeof s !== 'string') { parc++; if (!ya) e.set(kk, { rel, t, s: null }); else ya.viejo = true; continue; } }
  if (typeof s === 'string') e.set(kk, { rel, t, s }); }

// 4. carpetas que aun existen
const cand = fs.readFileSync(listaTxt, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean), limpio = n => n.toLowerCase().replace(/^_respaldo-/, '').replace(/[-_ ]?v\d+$/, '');
const mira = d => { let n = 0, b = 0, u = 0; const w = (p, z) => { let l = []; try { l = fs.readdirSync(p, { withFileTypes: true }); } catch { return; } for (const e of l) { const q = path.join(p, e.name); if (e.isSymbolicLink()) continue; if (e.isDirectory()) { w(q, z || e.name === 'node_modules'); continue; } try { const s = fs.statSync(q); n++; b += s.size; if (!z && /\.(js|mjs|py|html?|css|json|bat|cmd|ps1|txt|md|vbs)$/i.test(e.name)) u = Math.max(u, s.mtimeMs); } catch { } } }; w(d, false); return { n, b, u }; };
T(''); T('2. LO RESCATADO');
fs.mkdirSync(salida, { recursive: true });
for (const h of TOOLS) {
  const L = []; for (const c of cand) { if (limpio(path.basename(c)) !== h.toLowerCase()) continue; let s; try { s = fs.statSync(c); } catch { continue; } if (s.isDirectory()) L.push({ c, ...mira(c) }); }
  const buenas = L.filter(x => x.n).sort((a, b) => b.u - a.u), base = buenas[0], F = est[h] ? [...est[h].values()] : [], dest = path.join(salida, h); T(''); T(`   ${h}`);
  if (h.startsWith('Lector')) { // el Lector ya esta recuperado: solo se guardan aparte los archivos que falten
    const vivo = buenas.find(x => /Mis-Herramientas/i.test(x.c)); let n = 0; for (const f of F) if (f.s !== null && !(vivo && fs.existsSync(path.join(vivo.c, f.rel)))) { const p = path.join(dest, f.rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, /\.(bat|cmd)$/i.test(f.rel) ? f.s.replace(/\r?\n/g, '\r\n') : f.s); n++; T(`      le faltaba: ${f.rel}`); } T(`      Ya lo tienes. Archivos que le faltaban y guarde aparte: ${n}`); continue; }
  for (const x of buenas) T(`      copia en el disco: ${x.c}   (${x.n} archivos, ${(x.b / 1048576).toFixed(0)} MB, ultimo cambio ${hora(x.u)})`);
  let libre = Infinity; try { const s = fs.statfsSync(salida); libre = s.bavail * s.bsize; } catch { }
  if (base) { if (base.b < 4e9 && base.b * 1.3 < libre) { try { fs.cpSync(base.c, dest, { recursive: true, errorOnExist: false, preserveTimestamps: true }); T('      copiada la mas nueva'); } catch (e) { T('      no se pudo copiar completa: ' + e.code); } } else T('      es muy grande: no la copie, sigue en su sitio'); }
  let n = 0, viejo = 0, sin = [], u = 0; for (const f of F) { if (f.s === null) { if (!fs.existsSync(path.join(dest, f.rel))) sin.push(f.rel); continue; } const p = path.join(dest, f.rel); let m = 0; try { m = fs.statSync(p).mtimeMs; } catch { } if (m >= f.t) continue; fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, /\.(bat|cmd)$/i.test(f.rel) ? f.s.replace(/\r?\n/g, '\r\n') : f.s); try { fs.utimesSync(p, new Date(), new Date(f.t)); } catch { } n++; u = Math.max(u, f.t); if (f.viejo) viejo++; }
  if (n) T(`      rehechos desde los registros: ${n} archivos (el ultimo, del ${hora(u)})`); if (viejo) T(`      ojo: a ${viejo} le(s) falta algun cambio posterior`); if (sin.length) T(`      no se pudieron rehacer: ${sin.slice(0, 8).join(', ')}${sin.length > 8 ? ' y ' + (sin.length - 8) + ' mas' : ''}`);
  if (!base && !n) T('      no encontre copia ni contenido'); else if (fs.existsSync(dest)) { const b = [...archivos(dest, '.bat')].filter(p => !p.includes('node_modules')).map(p => path.relative(dest, p)).slice(0, 5); T('      boton de arranque: ' + (b.join(', ') || 'NO TIENE')); } }
T(''); T('3. OTRAS COPIAS Y COMPRIMIDOS EN TUS DISCOS'); let z = 0; for (const c of cand) if (/\.(zip|rar|7z)$/i.test(c)) { z++; let s; try { s = fs.statSync(c); } catch { continue; } T(`   ${c}   (${(s.size / 1048576).toFixed(1)} MB, ${hora(s.mtimeMs)})`); } if (!z) T('   Ninguno.');
T(''); T(`TODO ESTA EN: ${salida}`); fs.writeFileSync(informe, '\uFEFF' + out.join('\r\n'));
