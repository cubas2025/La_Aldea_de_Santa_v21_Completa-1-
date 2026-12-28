(() => {
  'use strict';
  const main=document.querySelector('main');
  const titles={llamadas:'Llamadas de Santa',editor:'Editor de videos',inicio:'Inicio',magia:'Explora la aldea',saludos:'Saludos de Santa',invitaciones:'Invitaciones interactivas',catalogo:'Videos personalizados',pedido:'Pide tu video',paquetes:'Pases de la aldea','en-vivo':'Santa en vivo',creador:'Panel del creador',gratis:'Zona gratis','juego-santa':'Regalos en los techos',buzon:'Buzón de cartas a Santa','lista-buenos':'Lista de los buenos','ninos-buenos':'Niños buenos',tarjetas:'Tarjetas mágicas',juegos:'El gran reto de aprender','tarjeta-navidad':'Tarjeta Navidad',cuentos:'Cuentos con su nombre',colorear:'El taller de colores',buenos:'40 escenas de Santa',cumpleanos:'Invitaciones de cumpleaños','tarjeta-qr':'Tarjetas con QR',preguntas:'Preguntas frecuentes',ranking:'Ranking del gran reto','entrega-regalos':'Entrega de regalos'};
  const SALUDOS=['lista-buenos','buenos','ninos-buenos','llamadas','tarjetas','tarjeta-navidad','tarjeta-qr','catalogo','pedido'];   // páginas que vuelven a «Saludos de Santa»
  function route(){
    let key;try{key=decodeURIComponent(location.hash.slice(1))||'inicio';}catch{key='inicio';}
    if(key==='contenido')return;
    const sub=['plantillas-foto','saludo-nombre','portal-nombre'].includes(key)?key:'';
    const anchor={'plantillas-foto':'lista-buenos','saludo-nombre':'lista-buenos','portal-nombre':'lista-buenos'}[key]||'';if(anchor){key=anchor;}   // atajos a una parte de una página
    if(!titles[key])key='inicio';
    if(key==='creador'&&!window.ALDEA_PAY?.isCreator())key='inicio';
    const visible=key==='catalogo'||key==='pedido'?['catalogo','pedido']:[key];
    for(const el of main.children)el.hidden=el.classList.contains('ribbon')?key!=='inicio':!visible.includes(el.id);
    document.body.dataset.page=key;
    document.querySelector('#route-title').textContent=titles[key];
    const back=document.querySelector('#route-back'),sal=SALUDOS.includes(key);if(back){back.hash=sal?'#saludos':'#magia';back.textContent=sal?'‹ Saludos de Santa':'✦ Explorar la aldea';}
    document.title=`${titles[key]} · La aldea mágica`;
    for(const a of document.querySelectorAll('.site-header nav a, .tabbar a')){
      const match=a.dataset.match?a.dataset.match.split(' ').includes(key):a.hash==='#'+key;
      if(match)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    }
    for(const media of document.querySelectorAll('main audio,main video'))if(media.closest('main > section')?.hidden)media.pause();
    window.dispatchEvent(new CustomEvent('aldea:navigate',{detail:{page:key}}));
    const target=sub?document.getElementById(sub):key==='pedido'?document.querySelector('#pedido'):null;
    requestAnimationFrame(()=>{if(target)target.scrollIntoView({behavior:'instant'});else window.scrollTo({top:0,behavior:'instant'});});
  }
  window.addEventListener('hashchange',route);route();
})();
