'use strict';
(() => {
  const $ = id => document.getElementById(id), CAMPOS = ['nombre', 'mama', 'papa', 'fecha', 'hora', 'ciudad', 'peso', 'talla', 'edad'];
  let tema = 'hada', fotos = ['', '', '', '', ''], propios = ['', '', '', '', ''], senal = null, video = null, espera, vez = 0;
  try { const g = JSON.parse(localStorage.getItem('cuento')); if (CUENTO.TEMAS[g.tema]) { tema = g.tema; CAMPOS.forEach(c => { $(c).value = g.d[c] || ''; }); propios = propios.map((_, i) => String(g.propios[i] || '')); } } catch { /* primera vez */ }
  let voces = null; const datos = () => ({ tema, ...Object.fromEntries(CAMPOS.map(c => [c, $(c).value.trim()])), textos: propios, fotos, audio: $('audio').files[0] || null, voces });
  const estado = t => { $('estado').textContent = t; };

  $('temas').replaceChildren(...Object.entries(CUENTO.TEMAS).map(([id, t]) => { const b = document.createElement('button'), i = document.createElement('i'); i.style.background = `url("cuento/${id}-pj.webp") right 2px bottom 2px / auto 52% no-repeat, url("cuento/${id}-m.jpg") 93% 50% / 216% auto`; b.type = 'button'; b.dataset.t = id; b.append(i, t.n); b.onclick = () => { tema = id; cambiar(); }; return b; }));
  const TITULOS = ['1. Érase una vez', '2. La espera', '3. El nacimiento', '4. Los primeros días', '5. Hoy'];
  $('paginas').replaceChildren(...TITULOS.map((n, i) => {
    const p = document.createElement('div'), izq = document.createElement('div'), f = document.createElement('label'), s = document.createElement('span'), a = document.createElement('input'), q = document.createElement('button'), l = document.createElement('label'), t = document.createElement('textarea');
    p.className = 'pagina'; f.className = 'foto-c'; s.textContent = '📷 Foto'; a.type = 'file'; a.accept = 'image/*'; a.setAttribute('aria-label', 'Foto de la página ' + n); f.append(s, a); q.type = 'button'; q.className = 'sec pq'; q.textContent = 'Quitar'; q.hidden = true; izq.append(f, q); t.maxLength = 220; t.id = 'texto' + i; l.append(n, t); p.append(izq, l);
    const poner = u => { fotos[i] = u; f.style.backgroundImage = u ? `url("${u}")` : ''; q.hidden = !u; s.textContent = u ? 'Cambiar' : '📷 Foto'; cambiar(); };
    a.onchange = async () => { const x = a.files[0]; a.value = ''; if (!x) return; const u = URL.createObjectURL(x), im = new Image(); im.onload = () => { const e = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = im.naturalWidth * e; c.height = im.naturalHeight * e; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); poner(c.toDataURL('image/jpeg', .88)); }; im.onerror = () => { URL.revokeObjectURL(u); estado('Esa foto no se pudo abrir. Prueba con otra en JPG o PNG.'); }; im.src = u; };
    q.onclick = () => poner(''); t.oninput = () => { propios[i] = t.value; cambiar(true); }; return p;
  }));
  function cambiar(escribe) {
    if (senal) senal.cancelado = true; video = null; $('bajar').disabled = $('compartir').disabled = true; const r = $('resultado'); if (r.src) { URL.revokeObjectURL(r.src); r.removeAttribute('src'); } r.hidden = true;
    document.querySelectorAll('#temas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tema)); const tx = CUENTO.textos(datos());
    if (escribe !== true) tx.forEach((t, i) => { if (!propios[i]) $('texto' + i).value = t; else $('texto' + i).value = propios[i]; });
    try { localStorage.setItem('cuento', JSON.stringify({ tema, d: datos(), propios }, (k, v) => k === 'fotos' || k === 'audio' || k === 'voces' ? undefined : v)); } catch { /* sin espacio */ }
    voces = null; clearTimeout(espera); espera = setTimeout(cuadro, 250);
  }
  let listo = null; async function cuadro() { const yo = ++vez; try { const e = await CUENTO.preparar(datos()); if (yo !== vez) return; listo = e; $('linea').max = e.total; mostrar(); } catch (e) { estado(e.message); } }
  function mostrar() { if (!listo || senal) return; listo.pintar(+$('linea').value); $('vista').getContext('2d').drawImage(listo.cv, 0, 0); }
  $('linea').oninput = mostrar; $('form').oninput = () => cambiar(); $('form').onsubmit = e => e.preventDefault(); $('audio').onchange = () => cambiar();
  const VER = () => $('voz').value ? '▶ Ver con voz y música' : '▶ Ver con música';
  async function correr(grabar, boton, texto) {
    if (senal) { senal.cancelado = true; VOCES_NAV.callar(); return; } if (grabar && !$('nombre').value.trim()) { estado('Falta el nombre.'); $('nombre').focus(); return; }
    const s = senal = { cancelado: false }, otro = grabar ? $('ver') : $('crear'); boton.textContent = 'Detener'; otro.disabled = true; $('barra').hidden = false; estado(grabar ? 'Creando tu video. No cambies de pestaña.' : 'Reproduciendo…');
    let flujo = null; const nav = $('voz').value.startsWith('nav:') && !$('audio').files[0];
    try { VOCES_NAV.callar(); if (nav && grabar && voces?.some(v => v?.habla)) voces = null; // solo escuchadas: para el video hay que grabarlas
      if (nav && grabar && !voces) { estado('Elige «Pantalla completa», activa «Compartir audio del sistema» y toca Compartir.'); flujo = await VOCES_NAV.permiso(); }
      if ($('voz').value && !$('audio').files[0] && !voces) { voces = await CUENTO.narrar(datos(), $('voz').value, (i, n) => { if (s.cancelado) throw Error('Cancelado.'); estado(`Grabando la voz: ${i + 1} de ${n}…`); $('barra').value = i / n; }, flujo, s); if (flujo) { flujo.getTracks().forEach(t => t.stop()); flujo = null; } estado(grabar ? 'Creando tu video. No cambies de pestaña.' : 'Reproduciendo…'); }
      const b = await CUENTO.pasar(datos(), $('vista'), (v, total) => { $('barra').value = v; $('linea').max = total; $('linea').value = v * total; if (grabar) estado(`Creando tu video: faltan ${Math.ceil(total * (1 - v))} segundos. No cambies de pestaña.`); }, s, grabar); if (grabar) { const n = $('nombre').value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'video'; video = { b, n: `cuento-${n}.${b.type.includes('mp4') ? 'mp4' : 'webm'}` }; $('resultado').src = URL.createObjectURL(b); $('resultado').hidden = false; $('bajar').disabled = $('compartir').disabled = false; estado('¡Tu cuento está listo!'); } else estado('Video vertical de un minuto o más, según el texto.'); } catch (e) { estado(e.message); }
    if (flujo) flujo.getTracks().forEach(t => t.stop());
    senal = null; $('barra').hidden = true; boton.textContent = texto; otro.disabled = false;
  }
  $('ver').onclick = () => correr(false, $('ver'), VER()); $('crear').onclick = () => correr(true, $('crear'), '✨ Crear mi video');
  const bajar = () => { const u = URL.createObjectURL(video.b), a = document.createElement('a'); a.href = u; a.download = video.n; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  $('bajar').onclick = bajar; $('compartir').onclick = async () => { const f = new File([video.b], video.n, { type: video.b.type }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* cerró el menú */ } } else { bajar(); estado('Se descargó el video: adjúntalo en WhatsApp, TikTok o Facebook.'); } };
  /* voces de esta PC: Clonador de Voz y Windows. En internet no aparecen */
  async function buscarVoces() {
    const suyas = VOCES_NAV.opciones(); let r; try { if (dePC === false) throw 0; const q = await fetch('api/voces'); if (!q.ok) throw 0; r = await q.json(); dePC = true; } catch { dePC = false; r = { voces: [], aviso: '', abierto: true, instalado: false }; }
    r.voces = r.voces.concat(suyas); $('pc').hidden = !r.voces.length;
    const v = $('voz'), era = v.value || localStorage.getItem('cuento-voz') || ''; v.replaceChildren(new Option('Sin narración, solo música', ''), ...r.voces.map(q => new Option(q.n, q.id))); v.value = r.voces.some(q => q.id === era) ? era : ''; const clon = r.voces.some(q => q.id.startsWith('clon:'));
    $('avisovoz').textContent = r.aviso; $('avisovoz').hidden = clon || !r.instalado; $('abrirclon').hidden = r.abierto || !r.instalado; if (!clon && r.instalado && buscando) setTimeout(buscarVoces, 4000); avisar();
  }
  let dePC; function avisar() {
    const es = $('voz').value.startsWith('nav:'); $('probarvoz').hidden = !es; $('avisonav').hidden = $('pc').hidden; $('avisonav').textContent = !es ? 'En Microsoft Edge hay más voces; las que tienen ⭐ suenan más naturales.' : VOCES_NAV.puede() ? 'Al crear el video se abre una ventana: elige «Pantalla completa», activa «Compartir audio del sistema» y toca Compartir. Así la voz queda en tu video. No pongas otra música mientras se graba.' : 'En este equipo puedes escuchar el cuento con esta voz. Para que quede dentro del video, créalo en una computadora con Edge.';
    if (!senal) $('ver').textContent = VER();
  }
  $('probarvoz').onclick = () => { if (!senal) VOCES_NAV.hablar(`Hola. Había una vez una historia muy bonita, la historia de ${$('nombre').value.trim() || 'tu bebé'}.`, $('voz').value); };
  VOCES_NAV.avisa(() => buscarVoces());
  let buscando = false; $('abrirclon').onclick = async () => { buscando = true; $('abrirclon').hidden = true; await fetch('api/abrir-clonador', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {}); buscarVoces(); };
  $('voz').onchange = () => { try { localStorage.setItem('cuento-voz', $('voz').value); } catch { /* sin espacio */ } VOCES_NAV.callar(); cambiar(); avisar(); }; buscarVoces();
  cambiar();
})();
