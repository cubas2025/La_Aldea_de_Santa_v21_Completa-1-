/* Botones a tus canales de WhatsApp y Telegram (los enlaces están en live-data.js: whatsappCanal y telegramCanal).
   window.ALDEA_CANALES.botones({small, lang}) devuelve un <div> con los botones válidos (o null si no hay ninguno).
   También rellena cualquier <span data-canales-pie></span> del pie de página con enlaces cortos. */
(() => {
  'use strict';
  const WA = /^https:\/\/(www\.)?whatsapp\.com\/channel\/[A-Za-z0-9]+\/?$/i;
  const TG = /^https:\/\/t\.me\/(\+)?[\w]+\/?$/i;
  const ICON = {
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>',
    tg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.9 4.3 18.7 19.5c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2l-4.8-1.5c-1-.3-1.1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3z"/></svg>'
  };
  const T = {
    es: { wa: 'Únete a nuestro canal de WhatsApp', tg: 'Únete a nuestro canal de Telegram' },
    en: { wa: 'Join our WhatsApp channel', tg: 'Join our Telegram channel' },
    pt: { wa: 'Entre no nosso canal do WhatsApp', tg: 'Entre no nosso canal do Telegram' }
  };
  const cfg = () => window.ALDEA_LIVE || {};
  const links = () => {
    const c = cfg(), wa = String(c.whatsappCanal || '').trim(), tg = String(c.telegramCanal || '').trim();
    return { wa: WA.test(wa) ? wa : '', tg: TG.test(tg) ? tg : '' };
  };
  function botones({ small = false, lang = 'es' } = {}) {
    const L = links(), t = T[lang] || T.es;
    if (!L.wa && !L.tg) return null;
    const box = document.createElement('div'); box.className = 'canal-row' + (small ? ' small' : '');
    for (const k of ['wa', 'tg']) {
      if (!L[k]) continue;
      const a = document.createElement('a');
      a.className = `canal-btn ${k}`; a.href = L[k]; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.innerHTML = `${ICON[k]}<span>${t[k]}</span>`;
      box.append(a);
    }
    return box;
  }
  function pie() {
    const L = links();
    for (const el of document.querySelectorAll('[data-canales-pie]')) {
      el.innerHTML = '';
      if (L.wa) el.insertAdjacentHTML('beforeend', `<a class="footer-tiktok" href="${L.wa}" target="_blank" rel="noopener noreferrer">📢 Canal de WhatsApp</a>`);
      if (L.tg) el.insertAdjacentHTML('beforeend', `<a class="footer-tiktok" href="${L.tg}" target="_blank" rel="noopener noreferrer">✈️ Canal de Telegram</a>`);
    }
  }
  window.ALDEA_CANALES = { botones, pie };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pie, { once: true }); else pie();
})();
