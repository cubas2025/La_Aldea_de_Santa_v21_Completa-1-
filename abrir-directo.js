/* CUBAS TV · Abrir directo en el navegador.
   TikTok, Instagram, Facebook, WhatsApp… abren los enlaces en su propio navegador interno, donde no se
   puede instalar la app, entrar con el correo de forma estable ni usar la cámara. Aquí:
   - Android: al cargar intenta abrir la misma página en Chrome (una vez por visita); si no se pudo,
     una barra arriba con un botón «Abrir en Chrome» lo hace con un toque.
   - iPhone: botón «Abrir en Safari» (x-safari-https://, iOS 17 o más). Si el iPhone no lo permite,
     se muestran los dos toques para abrirlo a mano.
   Nunca hace nada en un navegador normal ni dentro de un iframe. */
(() => {
  'use strict';
  if (window.top !== window) return;
  const ua = navigator.userAgent || '';
  const inApp = /BytedanceWebview|musical_ly|TikTok|trill_|FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|Snapchat|Twitter|LinkedInApp|Pinterest|; wv\)/i.test(ua);
  if (!inApp) return;
  const android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!android && !ios) return;
  const app = /BytedanceWebview|musical_ly|TikTok|trill_/i.test(ua) ? 'TikTok' : /Instagram/i.test(ua) ? 'Instagram'
    : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'Facebook' : /WhatsApp/i.test(ua) ? 'WhatsApp' : 'esta app';
  const here = () => location.href;
  const intent = () => `intent://${location.host}${location.pathname}${location.search}${location.hash}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(here())};end`;
  const safari = () => 'x-safari-' + here();
  const go = () => { location.href = android ? intent() : safari(); };

  /* Android: un intento automático por visita (si Chrome no está, vuelve aquí y queda la barra). */
  const KEY = 'cubastv-abrir-directo';
  if (android) { try { if (!sessionStorage.getItem(KEY)) { sessionStorage.setItem(KEY, '1'); setTimeout(go, 60); } } catch {} }

  const css = `.ad-bar{position:fixed;left:0;right:0;top:0;z-index:2147483000;display:flex;align-items:center;gap:10px;padding:10px 12px calc(10px);padding-top:calc(10px + env(safe-area-inset-top));background:#15120f;color:#fff;font:600 14px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 4px 18px #0007;border-bottom:2px solid #ff7a3d}
.ad-bar p{margin:0;flex:1;min-width:0}.ad-bar small{display:block;font-weight:400;opacity:.8;font-size:12px;margin-top:2px}
.ad-go{flex:none;border:0;border-radius:999px;background:#ff7a3d;color:#15120f;font:800 15px system-ui,sans-serif;padding:11px 16px;cursor:pointer}
.ad-x{flex:none;border:0;background:transparent;color:#fff;font-size:22px;line-height:1;padding:4px 6px;cursor:pointer;opacity:.7}
.ad-help{display:none;margin-top:4px;font-weight:400;font-size:12.5px}.ad-bar.help .ad-help{display:block}
html.ad-on body{padding-top:var(--ad-h,64px)!important}`;
  const show = () => {
    if (document.querySelector('.ad-bar')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const bar = document.createElement('div'); bar.className = 'ad-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Abrir en el navegador');
    const nav = android ? 'Chrome' : 'Safari';
    bar.innerHTML = `<p>Ábrelo en ${nav} para que funcione todo<small>Estás dentro de ${app}.</small><span class="ad-help">${ios ? 'Si no se abre: toca <b>···</b> arriba a la derecha → <b>«Abrir en el navegador»</b>.' : 'Si no se abre: toca <b>⋮</b> arriba a la derecha → <b>«Abrir en Chrome»</b> o «Abrir en el navegador».'}</span></p><button type="button" class="ad-go">Abrir en ${nav} ›</button><button type="button" class="ad-x" aria-label="Cerrar">×</button>`;
    document.body.prepend(bar);
    const fit = () => document.documentElement.style.setProperty('--ad-h', bar.offsetHeight + 'px');
    document.documentElement.classList.add('ad-on'); fit(); addEventListener('resize', fit);
    bar.querySelector('.ad-go').addEventListener('click', () => {
      go();
      /* Si a los 1,5 s seguimos aquí, el celular no lo permitió: mostrar los pasos a mano. */
      setTimeout(() => { if (document.visibilityState === 'visible') { bar.classList.add('help'); fit(); } }, 1500);
    });
    bar.querySelector('.ad-x').addEventListener('click', () => { bar.remove(); document.documentElement.classList.remove('ad-on'); });
  };
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
})();
