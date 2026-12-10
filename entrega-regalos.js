/* «🎁 Entrega de regalos»: el globo 3D del vuelo mágico de Santa (carpeta entrega-de-regalos/, todo incluido,
   sin servicios externos) dentro de la app. Se carga solo al entrar en #entrega-regalos y se descarga al salir,
   para no gastar batería ni memoria en las demás páginas. */
(() => {
  'use strict';
  const SRC = 'entrega-de-regalos/index.html';
  const stage = document.getElementById('rg-stage');
  if (!stage) return;
  let frame = null;
  function open() {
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
  function close() {
    if (!frame) return;
    if (document.fullscreenElement === stage) document.exitFullscreen?.().catch(() => {});
    frame.remove(); frame = null; stage.classList.remove('ready');
  }
  window.addEventListener('aldea:navigate', e => { if (e.detail.page === 'entrega-regalos') open(); else close(); });
  document.getElementById('rg-full')?.addEventListener('click', () => {
    open();
    const req = stage.requestFullscreen || stage.webkitRequestFullscreen;
    if (req) req.call(stage).catch?.(() => {}); else frame?.focus();
  });
})();
