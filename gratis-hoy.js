/* 🎁 Días gratis: del 24 de diciembre de 2026 a las 12:00 am al 25 de diciembre a las 11:59 pm (hora de Perú), toda la aldea es gratis para todos,
   sin correo ni pase: ver, crear, descargar y compartir. Los libros para colorear siguen igual que siempre.
   Se activa y se apaga solo, también en las páginas que ya estén abiertas. Lo consultan aldea-cuenta.js y aldea-pay.js.
   Usa la hora del SERVIDOR: cambiar el reloj del equipo no lo activa. Para otro día gratis, cambia DESDE y HASTA (UTC = Perú + 5 h). */
(()=>{
'use strict';
const DESDE=Date.UTC(2026,11,24,5,0,0);   // 24 dic, 12:00 am en Perú
const HASTA=Date.UTC(2026,11,26,5,0,0);   // 26 dic, 12:00 am en Perú (el último minuto gratis es el 25 a las 11:59 pm)
let base=0,t0=0,antes=false;
const ahora=()=>base?base+(performance.now()-t0):0;
const activo=()=>{const n=ahora();return n>=DESDE&&n<HASTA;};
async function reloj(){
  try{const a=performance.now(),r=await fetch('gratis-hoy.js?t='+Math.random(),{method:'HEAD',cache:'no-store'}),d=Date.parse(r.headers.get('Date')||''),b=performance.now();
    if(d){base=d;t0=(a+b)/2;}}catch{}
  mira();
}
function aviso(on){
  let el=document.getElementById('gratis-hoy');
  if(on&&!el){el=document.createElement('p');el.id='gratis-hoy';el.style.cssText='margin:0;padding:10px 16px;background:#17633f;color:#fff;text-align:center;font-weight:700;line-height:1.35';
    el.textContent='🎁 ¡Es Navidad y la aldea es gratis para todos! Hasta el 25 de diciembre a las 11:59 pm (hora de Perú). No incluye los libros para colorear.';
    const m=document.querySelector('main');if(m)m.before(el);else document.body.prepend(el);}
  else if(!on&&el)el.remove();
}
function mira(){const on=activo();if(on===antes)return;antes=on;aviso(on);window.dispatchEvent(new CustomEvent('aldea:gratis',{detail:{activo:on}}));}
window.ALDEA_GRATIS={activo,DESDE,HASTA};
reloj();
setInterval(mira,1000);
setInterval(reloj,10*60000);   // vuelve a mirar la hora: un celular dormido puede atrasarse
document.addEventListener('visibilitychange',()=>{if(!document.hidden)reloj();});
})();
