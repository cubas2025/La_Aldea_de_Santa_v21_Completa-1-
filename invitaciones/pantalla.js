'use strict';
/* Películas de invitación a pantalla completa en el celular: la película se dibuja con la forma exacta de la pantalla,
   así no quedan franjas y no se recorta ningún texto. En computadora y tableta sigue vertical, con el fondo borroso. */
function PANTALLA(peli, marco, cv, otra, alCambiar) {
  const entra = () => { const w = innerWidth, h = innerHeight; return w <= 600 && w / h <= .68; }; let alto = 0, reloj = 0, espera = 0;
  const ajusta = () => {
    const llena = entra(), a = llena ? Math.round(720 / Math.max(.4, innerWidth / innerHeight)) : 1280; peli.classList.toggle('llena', llena);
    if (Math.abs(a - alto) > 3) { const antes = alto; alto = a; cv.width = 720; cv.height = a; if (antes) { clearTimeout(espera); espera = setTimeout(alCambiar, 60); } }
  };
  const asoma = () => { peli.classList.remove('quieta'); clearTimeout(reloj); reloj = setTimeout(() => peli.classList.add('quieta'), 3200); }; // los botones de arriba se esconden solos; al tocar, vuelven
  addEventListener('resize', ajusta); peli.addEventListener('pointerdown', asoma); ajusta();
  if (entra()) { otra.className = 'esfera e-peli'; const i = document.createElement('i'); i.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>'; otra.replaceChildren(i, 'Película'); otra.setAttribute('aria-label', 'Ver la película'); marco.querySelector('.esferas').append(otra); }
  return { abrir() { asoma(); const r = document.documentElement; if (entra() && matchMedia('(pointer:coarse)').matches && !document.fullscreenElement && r.requestFullscreen) r.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } };
}
