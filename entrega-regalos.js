/* «🎁 Entrega de regalos»: el globo 3D del vuelo mágico de Santa (carpeta entrega-de-regalos/, todo incluido,
   sin servicios externos) dentro de la app. Es gratis, pero el público solo lo ve desde la fecha de
   entrega-regalos-fecha.js; antes, ve una cuenta regresiva. El creador lo ve siempre (vista previa).
   El globo se carga solo al entrar en #entrega-regalos y se descarga al salir. */
(() => {
  'use strict';
  const SRC = 'entrega-de-regalos/index.html';
  const F = window.ALDEA_REGALOS_FECHA || { ABRE: 0, abierto: () => true };
  const stage = document.getElementById('rg-stage');
  if (!stage) return;
  const note = document.getElementById('rg-note');
  const fullBtn = document.getElementById('rg-full');
  let frame = null, teaser = null, tick = 0, here = false;
  const isCreator = () => !!window.ALDEA_PAY?.isCreator?.();
  const allowed = () => F.abierto() || isCreator();

  function openGlobe() {
    closeTeaser();
    if (frame) return;
    frame = document.createElement('iframe');
    frame.className = 'rg-frame';
    frame.title = 'Entrega de regalos: Santa recorre el mundo';
    frame.allow = 'fullscreen; autoplay';
    frame.setAttribute('allowfullscreen', '');
    frame.src = SRC;
    frame.addEventListener('load', () => stage.classList.add('ready'), { once: true });
    stage.appendChild(frame);
    fit();
  }
  function closeGlobe() {
    if (!frame) return;
    if (document.fullscreenElement === stage) document.exitFullscreen?.().catch(() => {});
    frame.remove(); frame = null; stage.classList.remove('ready');
  }
  /* Antes de la fecha: cuenta regresiva para el público */
  const p2 = n => String(n).padStart(2, '0');
  function openTeaser() {
    closeGlobe();
    if (!teaser) {
      teaser = document.createElement('div');
      teaser.className = 'rg-teaser';
      teaser.innerHTML = '<p class="rg-t-kick">🔒 MUY PRONTO</p><h3>Santa despega en Nochebuena</h3><p>El recorrido se abre el <strong>24 de diciembre</strong> (hora de Perú). Vuelve ese día para seguir el trineo por todo el mundo.</p><div class="rg-count" aria-live="off"><span><b data-u="d">0</b>días</span><span><b data-u="h">00</b>horas</span><span><b data-u="m">00</b>min</span><span><b data-u="s">00</b>seg</span></div><p class="rg-t-fine">Gratis para todos · también en «📺 Programación» del en vivo</p>';
      stage.appendChild(teaser);
    }
    stage.classList.add('ready', 'rg-locked');
    paintCount();
  }
  function closeTeaser() { teaser?.remove(); teaser = null; stage.classList.remove('rg-locked'); if (!frame) stage.classList.remove('ready'); }
  function paintCount() {
    if (!teaser) return;
    let t = Math.max(0, Math.floor((F.ABRE - Date.now()) / 1000));
    const v = { d: Math.floor(t / 86400), h: p2(Math.floor(t / 3600) % 24), m: p2(Math.floor(t / 60) % 60), s: p2(t % 60) };
    for (const b of teaser.querySelectorAll('[data-u]')) b.textContent = v[b.dataset.u];
  }
  function decide() {
    if (!here) return;
    const ok = allowed();
    if (ok) openGlobe(); else openTeaser();
    if (fullBtn) fullBtn.hidden = !ok;
    if (note) { const prev = ok && !F.abierto(); note.hidden = !prev; }
  }
  function enter() {
    here = true; decide();
    clearInterval(tick);
    tick = setInterval(() => { if (teaser) { paintCount(); if (F.abierto()) decide(); } }, 1000);
  }
  function leave() { here = false; clearInterval(tick); closeGlobe(); closeTeaser(); }

  /* En pantallas chicas el globo se ve como una tele: se dibuja a 1920 × 1080 y se reduce a escala. */
  function fit() {
    if (!frame) return;
    const w = stage.clientWidth, small = w < 900 && !document.fullscreenElement;
    stage.classList.toggle('rg-tv', small);
    frame.style.width = small ? '1920px' : ''; frame.style.height = small ? '1080px' : '';
    frame.style.transform = small ? `scale(${w / 1920})` : '';
  }
  new ResizeObserver(fit).observe(stage);
  document.addEventListener('fullscreenchange', fit);

  window.addEventListener('aldea:navigate', e => { if (e.detail.page === 'entrega-regalos') enter(); else leave(); });
  window.addEventListener('aldea:access', decide);   // el modo creador se confirma unos segundos después de cargar
  fullBtn?.addEventListener('click', () => {
    if (!frame) return;
    const req = stage.requestFullscreen || stage.webkitRequestFullscreen;
    if (req) req.call(stage)?.catch?.(() => {}); else frame.focus();
  });
})();
