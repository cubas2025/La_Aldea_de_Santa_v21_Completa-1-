'use strict';
(() => {
  const $ = i => document.getElementById(i), MUSICA = '../assets/en-vivo/musica/christmas-waltz.mp3', GUARDA = 'aldea-felicitacion';
  const TEXTOS = [
    'Hoy el mundo celebra que existes, y yo celebro la suerte de tenerte cerca.\n\nTu alegría ilumina cada lugar al que llegas, y tu corazón convierte lo sencillo en algo inolvidable.\n\nQue esta nueva etapa te regale sueños grandes, risas sinceras y personas que te quieran bien.\n\nGracias por ser como eres. Eres un regalo para todos los que te conocemos.',
    'Hay personas que hacen más bonita la vida, y tú eres una de ellas.\n\nMe encanta verte crecer, reír y perseguir todo lo que sueñas. Verte feliz es mi mejor regalo.\n\nQue nunca te falten motivos para sonreír, ni abrazos que te hagan sentir en casa.\n\nDisfruta cada instante de este día. Está hecho para ti.',
    'Si pudiera regalarte algo, te regalaría mis ojos por un momento, para que vieras lo maravillosa que es tu forma de ser.\n\nCada recuerdo contigo brilla como una estrella, y todavía nos faltan muchos por vivir.\n\nQue Dios bendiga tus pasos y llene tu vida de amor, salud y éxitos.\n\nHoy brindo por ti, por lo que eres y por todo lo hermoso que viene.',
  ];
  let que = location.hash === '#dedicatoria' ? 'd' : 'f', fotos = [], peli = null, cancion = null, nCancion = '', ocupado = false, video = null, vuelta = 0, nTexto = 0, ctx = null, propia = null;
  Object.entries(FELI.MOTIVOS).forEach(([k, m]) => $('motivo').add(new Option(m.n, k)));
  $('texto').value = TEXTOS[0]; try { const g = JSON.parse(localStorage[GUARDA] || '{}'); for (const k of ['nombre', 'motivo', 'edad', 'firma', 'texto']) if (typeof g[k] === 'string') $(k).value = g[k]; } catch { }
  const datos = () => ({ nombre: $('nombre').value, motivo: $('motivo').value, edad: $('edad').value.replace(/\D/g, ''), firma: $('firma').value, texto: $('texto').value, fotos });
  const di = (t, malo) => { $('estado').textContent = t; $('estado').classList.toggle('malo', !!malo); };
  const reloj = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

  let espera = 0;
  function rehace(ya) { clearTimeout(espera); espera = setTimeout(() => {
    const d = datos(); try { const { fotos: _, ...g } = d; localStorage[GUARDA] = JSON.stringify(g); } catch { }
    if (ocupado) return; peli = FELI.armar($('vista'), d, que); $('linea').max = peli.DUR; $('linea').value = Math.min(peli.DUR - 2, peli.muestra); peli.pinta(+$('linea').value);
    $('cuenta').textContent = `${900 - d.texto.length} letras libres`; $('ver').textContent = `▶ Ver completo con música (${reloj(peli.DUR)})`; $('etEdad').textContent = d.motivo === 'amor' ? 'Años juntos' : d.motivo === 'grado' ? 'Año (opcional)' : 'Edad que cumple'; $('edad').closest('label').hidden = d.motivo === 'otro'; $('edad').maxLength = d.motivo === 'grado' ? 4 : 3;
  }, ya ? 0 : 350); }
  const olvida = () => { if (video) { URL.revokeObjectURL($('resultado').src); video = null; $('resultado').hidden = true; $('resultado').removeAttribute('src'); $('bajar').disabled = true; $('compartir').hidden = true; } };
  for (const f of ['form', 'form2']) { $(f).addEventListener('submit', e => e.preventDefault()); $(f).addEventListener('input', e => { if (!/file|range/.test(e.target.type)) { olvida(); rehace(); } }); }
  $('linea').oninput = () => peli && !ocupado && peli.pinta(+$('linea').value);
  const marca = () => document.querySelectorAll('[data-que]').forEach(b => b.setAttribute('aria-pressed', b.dataset.que === que));
  document.querySelectorAll('[data-que]').forEach(b => b.onclick = () => { if (ocupado) return; que = b.dataset.que; marca(); olvida(); rehace(1); });
  $('otroTexto').onclick = () => { if (!TEXTOS.includes($('texto').value) && $('texto').value.trim() && !confirm('¿Cambiar tu texto por otro de ejemplo?')) return; $('texto').value = TEXTOS[nTexto = (nTexto + 1) % TEXTOS.length]; olvida(); rehace(1); };

  /* fotos: se achican en el dispositivo para que todo vaya fluido */
  async function lee(f) { const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const e = Math.min(1, 1500 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * e); c.height = Math.round(i.naturalHeight * e); const k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(i, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(u); } }
  $('archivos').onchange = async e => {
    const l = [...e.target.files]; e.target.value = ''; let mal = 0; for (const f of l) { if (fotos.length >= 6) break; try { const img = await lee(f); fotos.push({ img, mini: img.toDataURL('image/jpeg', .5), frase: FELI.FRASES.find(q => !fotos.some(x => x.frase === q)) || '' }); } catch { mal++; } }
    $('notaFotos').hidden = !mal; $('notaFotos').textContent = mal ? 'Una foto no se pudo abrir. Prueba con JPG o PNG.' : ''; lista(); olvida(); rehace(1);
  };
  function lista() {
    $('fotos').replaceChildren(...fotos.map((f, i) => { const q = document.createElement('div'); q.className = 'fotoF'; const m = new Image(); m.src = f.mini; m.alt = `Foto ${i + 1}`; const l = document.createElement('label'); l.textContent = `Frase de la foto ${i + 1}`; const t = document.createElement('input'); t.maxLength = 60; t.value = f.frase; t.oninput = () => f.frase = t.value; l.append(t); const b = document.createElement('button'); b.type = 'button'; b.className = 'sec pq'; b.textContent = 'Quitar'; b.setAttribute('aria-label', `Quitar foto ${i + 1}`); b.onclick = () => { fotos.splice(i, 1); lista(); olvida(); rehace(1); }; q.append(m, l, b); return q; }));
    $('masFotos').hidden = fotos.length >= 6;
  }

  /* música */
  const audio = () => ctx || (ctx = new (window.AudioContext || window.webkitAudioContext)());
  async function suena(DUR, salida) { // devuelve cómo apagarla
    const a = audio(); await a.resume(); if (!cancion && !propia) { const r = await fetch(MUSICA); if (!r.ok) throw Error('No se pudo cargar la música. Revisa tu internet.'); propia = await a.decodeAudioData(await r.arrayBuffer()); }
    const s = a.createBufferSource(), g = a.createGain(); s.buffer = cancion || propia; s.loop = true; s.connect(g); if (salida) g.connect(salida); else g.connect(a.destination); const t = a.currentTime;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9, t + 1); g.gain.setValueAtTime(.9, t + DUR - 2.6); g.gain.linearRampToValueAtTime(0, t + DUR - .1); s.start(0, cancion ? +$('desde').value : 0); return () => { try { s.stop(); } catch { } g.disconnect(); };
  }
  $('cancion').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { cancion = await audio().decodeAudioData(await f.arrayBuffer()); nCancion = f.name; $('desde').max = Math.max(0, Math.floor(cancion.duration - 20)); $('desde').value = 0; $('seg').textContent = 0; olvida(); } catch { $('notaMusica').textContent = 'No se pudo abrir esa canción. Prueba con un MP3.'; return; } mus(); };
  const mus = () => { $('notaMusica').textContent = cancion ? `Suena: ${nCancion}. Usa solo canciones que tengas permiso de compartir.` : 'Suena un vals instrumental. Puedes poner tu propia canción (MP3 o M4A).'; $('quitarMusica').hidden = $('cajaDesde').hidden = !cancion; };
  $('quitarMusica').onclick = () => { cancion = null; mus(); olvida(); }; $('desde').oninput = () => { $('seg').textContent = $('desde').value; olvida(); };

  /* ver completo */
  let cierra = null;
  $('ver').onclick = async () => {
    if (ocupado || cierra) return; const n = ++vuelta, cv = $('cine').querySelector('canvas'), p = FELI.armar(cv, datos(), que); $('cine').hidden = false; $('cine').querySelector('button').focus(); let apaga = () => { };
    if (matchMedia('(pointer:coarse)').matches && $('cine').requestFullscreen) $('cine').requestFullscreen({ navigationUI: 'hide' }).catch(() => { });
    cierra = () => { vuelta++; apaga(); $('cine').hidden = true; cierra = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); $('ver').focus(); };
    try { const q = await suena(p.DUR); if (n !== vuelta) return q(); apaga = q; } catch { }
    const z = performance.now(); (function f() { if (n !== vuelta) return; const t = (performance.now() - z) / 1000; if (t >= p.DUR) return cierra(); p.pinta(t); requestAnimationFrame(f); })();
  };
  $('cine').querySelector('button').onclick = () => cierra && cierra(); addEventListener('keydown', e => { if (e.key === 'Escape' && cierra) cierra(); });

  /* crear el video */
  const formato = () => window.MediaRecorder && ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
  let cancela = null;
  $('crear').onclick = async () => {
    if (ocupado) return cancela && cancela(); const mime = formato(); if (!mime || !HTMLCanvasElement.prototype.captureStream) return di('Este navegador no puede crear videos. Usa Chrome o Edge actualizado.', 1); if (!$('nombre').value.trim()) { $('nombre').focus(); return di('Escribe primero el nombre.', 1); }
    olvida(); clearTimeout(espera); ocupado = true; let no = false, oculto = false; cancela = () => no = true; $('crear').textContent = 'Cancelar'; $('ver').disabled = $('linea').disabled = true; $('barra').hidden = false; $('barra').value = 0; const mira = () => { if (document.hidden) oculto = true; }; document.addEventListener('visibilitychange', mira); let apaga = () => { }, pistas = [], despierta = null, id = 0;
    try {
      try { despierta = await navigator.wakeLock?.request('screen'); } catch { }
      const p = FELI.armar($('vista'), datos(), que), dest = audio().createMediaStreamDestination(); p.pinta(0); apaga = await suena(p.DUR, dest); pistas = [...$('vista').captureStream(30).getTracks(), ...dest.stream.getTracks()];
      const g = new MediaRecorder(new MediaStream(pistas), { mimeType: mime, videoBitsPerSecond: p.DUR > 80 ? 2.2e6 : 3.2e6 }), tr = []; g.ondataavailable = e => { if (e.data.size) tr.push(e.data); };
      video = await new Promise((ok, mal) => { g.onerror = () => mal(Error('No se pudo crear el video.')); g.onstop = () => no ? mal(Error('Cancelado.')) : oculto ? mal(Error('Cambiaste de pestaña y el video se cortó. Créalo otra vez sin salir de aquí.')) : ok(new Blob(tr, { type: mime.split(';')[0] })); g.start(1000); const z = performance.now(); id = setInterval(() => { const t = (performance.now() - z) / 1000; p.pinta(Math.min(t, p.DUR)); $('barra').value = t / p.DUR; di(`Creando tu video… faltan ${reloj(Math.max(0, p.DUR - t))}. No cambies de pestaña.`); if ((t >= p.DUR || no || oculto) && g.state !== 'inactive') g.stop(); }, 1000 / 30); });
      $('resultado').src = URL.createObjectURL(video); $('resultado').hidden = false; $('bajar').disabled = false; const f = archivo(); $('compartir').hidden = !(navigator.canShare && navigator.canShare({ files: [f] })); di(`¡Listo! Pesa ${(video.size / 1048576).toFixed(1)} MB. En WhatsApp envíalo como documento para que no pierda calidad.`);
    } catch (e) { video = null; di(e.message, 1); }
    finally { clearInterval(id); apaga(); pistas.forEach(p => p.stop()); document.removeEventListener('visibilitychange', mira); despierta?.release?.().catch(() => { }); ocupado = false; cancela = null; $('crear').textContent = '✨ Crear mi video'; $('ver').disabled = $('linea').disabled = false; $('barra').hidden = true; }
  };
  const archivo = () => new File([video], `${que === 'f' ? 'felicitacion' : 'dedicatoria'}-${($('nombre').value.trim() || 'video').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}.${video.type.includes('mp4') ? 'mp4' : 'webm'}`, { type: video.type });
  $('bajar').onclick = () => { const f = archivo(), a = document.createElement('a'); a.href = $('resultado').src; a.download = f.name; a.click(); };
  $('compartir').onclick = () => navigator.share({ files: [archivo()] }).catch(() => { });
  marca(); FELI.fuentes().finally(() => rehace(1));
})();
