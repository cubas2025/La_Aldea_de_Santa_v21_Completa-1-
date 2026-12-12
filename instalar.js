/* 📲 Instalar la app (La aldea mágica · CUBAS TV y CUBASTV Music), gratis y sin tiendas.
   Android y Windows (Chrome / Edge): abre el instalador del navegador con un toque.
   iPhone y otros navegadores: muestra los pasos. Si ya está instalada (abierta como app), el botón no aparece.
   Botones: cualquier elemento con el atributo data-instalar. */
(()=>{
const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: minimal-ui)').matches||navigator.standalone===true;
const ua=navigator.userAgent||'';
const isIOS=/iPhone|iPad|iPod/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
const inApp=/FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|musical_ly|Snapchat|; wv\)/i.test(ua);
const isMusic=/\/music(\.html)?$/.test(location.pathname);
const appName=isMusic?'CUBASTV Music':'La aldea mágica';
let deferred=null;
const btns=()=>document.querySelectorAll('[data-instalar]');
const show=on=>btns().forEach(b=>{b.hidden=!on;});
function sheet(html){
  document.querySelector('.inst-back')?.remove();
  if(!document.getElementById('inst-css')){const s=document.createElement('style');s.id='inst-css';s.textContent=`.inst-back{position:fixed;inset:0;z-index:2147483000;background:#000a;display:flex;align-items:flex-end;justify-content:center;padding:12px}@media(min-width:640px){.inst-back{align-items:center}}
.inst{width:min(440px,100%);background:#1c1915;color:#fff;border:1px solid #ff7a3d77;border-radius:18px;padding:18px;font:15px/1.45 system-ui,'DM Sans',sans-serif;box-shadow:0 20px 60px #000c}
.inst h2{margin:0 0 6px;font-size:19px;display:flex;align-items:center;gap:10px}.inst h2 img{width:40px;height:40px;border-radius:10px}.inst ol{margin:10px 0;padding-left:22px}.inst li{margin:6px 0}
.inst .k{display:inline-block;background:#ffffff1f;border-radius:6px;padding:0 6px;font-weight:700}.inst p{margin:6px 0;opacity:.9}.inst button{margin-top:10px;width:100%;border:0;border-radius:999px;padding:12px;background:#ff7a3d;color:#1a0d06;font:800 16px system-ui,sans-serif;cursor:pointer}`;document.head.append(s);}
  const back=document.createElement('div');back.className='inst-back';
  back.innerHTML=`<div class="inst" role="dialog" aria-modal="true" aria-labelledby="inst-t"><h2 id="inst-t"><img src="assets/marca/${isMusic?'music':'app'}-192.png" alt="">Instalar ${appName}</h2>${html}<button type="button">Entendido</button></div>`;
  document.body.append(back);const close=()=>back.remove();
  back.addEventListener('click',e=>{if(e.target===back||e.target.tagName==='BUTTON')close();});
  document.addEventListener('keydown',function esc(e){if(e.key==='Escape'){close();document.removeEventListener('keydown',esc);}});
  back.querySelector('button').focus();
}
function steps(){
  if(inApp)return sheet(`<p>Estás dentro de otra app (WhatsApp, Facebook, TikTok…) y desde ahí no se puede instalar.</p><ol><li>Toca <span class="k">⋮</span> o <span class="k">···</span> arriba a la derecha.</li><li>Elige <b>«Abrir en Chrome»</b> (en iPhone, <b>«Abrir en Safari»</b>).</li><li>Vuelve a tocar <b>📲 Instalar app</b>.</li></ol>`);
  if(isIOS)return sheet(`<p>En iPhone y iPad se instala desde <b>Safari</b>:</p><ol><li>Toca <span class="k">Compartir</span> (el cuadrado con la flecha ↑, abajo o arriba).</li><li>Baja y elige <b>«Agregar a inicio»</b>.</li><li>Toca <b>«Agregar»</b>. El ícono de ${appName} aparece en tu pantalla de inicio.</li></ol>`);
  sheet(`<p>Tu navegador no mostró el instalador automático. Hazlo desde su menú:</p><ol><li><b>Chrome (Android):</b> <span class="k">⋮</span> → <b>«Instalar app»</b> o <b>«Agregar a la pantalla principal»</b>.</li><li><b>Chrome o Edge (Windows):</b> el ícono <span class="k">⊕</span> o <span class="k">🖥</span> en la barra de direcciones, o <span class="k">⋮</span> / <span class="k">···</span> → <b>«Aplicaciones» → «Instalar»</b>.</li><li><b>Samsung Internet:</b> <span class="k">☰</span> → <b>«Agregar página a» → «Pantalla de inicio»</b>.</li></ol><p>Es gratis y se actualiza sola.</p>`);
}
async function install(){
  if(deferred){const d=deferred;deferred=null;d.prompt();try{const c=await d.userChoice;if(c?.outcome==='accepted')show(false);}catch{}return;}
  steps();
}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(!standalone())show(true);});
addEventListener('appinstalled',()=>{deferred=null;show(false);});
function init(){
  btns().forEach(b=>{if(!b.dataset.instOk){b.dataset.instOk='1';b.addEventListener('click',install);}});
  show(!standalone());   // también sin instalador automático: el botón explica los pasos
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
if(!isMusic&&'serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
window.ALDEA_INSTALAR={install,standalone};
})();
