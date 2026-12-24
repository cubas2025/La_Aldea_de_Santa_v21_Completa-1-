(() => {
'use strict';
/* Paquetes, países, métodos de pago, códigos de acceso y botones para compartir. */
/* Tus datos de cobro y contacto están en pagos-config.js. */
const CFG=window.ALDEA_CONTACTO||{};
const WA_NUMBER=CFG.whatsapp||'', EMAIL=CFG.correoPagos||'', YAPE=CFG.yape||'', HOLDER=CFG.titular||'', BINANCE=CFG.binancePayId||'', BINANCE_LINK=CFG.binanceLink||'', AIRTM_LINK=CFG.airtmLink||'';
const PAYPAL_URL='https://www.paypal.com/myaccount/transfer/homepage/pay';
const EJEMPLOS_URL=CFG.ejemplosUrl||'';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const siteUrl=(hash='')=>location.origin+location.pathname+hash;

const COUNTRIES=[
  ['pe','🇵🇪','Perú','PEN','yape'],['ve','🇻🇪','Venezuela','USD','crypto'],['us','🇺🇸','EE. UU.','USD','paypal'],
  ['es','🇪🇸','Europa / España','EUR','paypal'],['mx','🇲🇽','México','USD','crypto'],['co','🇨🇴','Colombia','USD','crypto'],
  ['ar','🇦🇷','Argentina','USD','crypto'],['cl','🇨🇱','Chile','USD','crypto'],['br','🇧🇷','Brasil','USD','crypto'],
  ['bo','🇧🇴','Bolivia','USD','crypto'],['ec','🇪🇨','Ecuador','USD','crypto'],['otros','🌐','Otros países','USD','paypal']
].map(([id,flag,name,currency,pay])=>({id,flag,name,currency,pay}));
const EURO_REGIONS=['ES','FR','DE','IT','PT','NL','BE','AT','IE','FI','GR','LU'];

/* Pase Mágico Anual: toda la aldea por 12 meses. */
const PASS={name:'Pase Mágico Anual',pen:29.90,usd:9.99,eur:9.99,months:12};
/* Pase Destello: 24 horas de toda la aldea + descargas (lo activa el cliente con su número de operación). */
/* Pack de los 30 libros para colorear: para siempre en la cuenta del cliente. */
const PACK={name:'Pack 30 libros para colorear',pen:5,usd:2.99,eur:2.99};
const PACK_INCLUDES=['Los 30 libros para colorear (6 láminas cada uno)','Con el nombre que quieras en cada página','Descárgalos e imprímelos cuantas veces quieras','Para siempre en tu cuenta','Se activa al instante con tu número de operación'];
const DESTELLO={name:'Pase Destello',pen:2,usd:1.5,eur:1.5,hours:24,video:5,colorear:5,cuento:1};
const DESTELLO_INCLUDES=['24 horas de Santa en vivo y toda la aldea','Descarga hasta 5 videos de Santa','Descarga 5 libros para colorear','Descarga 1 cuento personalizado','Se activa al instante con tu número de operación'];
const PASS_INCLUDES=['Descargar y compartir todos tus videos de Santa','Santa en vivo, sin límite de tiempo','El gran reto de aprender: quiz y certificado','30 cuentos con su nombre para leer, escuchar y descargar','30 libros para colorear en PDF','Tarjetas mágicas, invitaciones, tarjetas con QR y editor de videos','Acceso a todo desde el primer momento, sin pasos','Todas las novedades y actualizaciones de la aldea durante tus 12 meses','Funciona en todos tus dispositivos: entras con tu correo'];
const FEATURES={videos:'Videos de Santa',cuentos:'Cuentos personalizados',tarjetas:'Tarjetas de felicitación',colorear:'30 libros para colorear'};
const BASE=['videos','cuentos','tarjetas'], ALL=[...BASE,'colorear'];
/* Tipos de código. Los códigos en sí (6 caracteres al azar) solo los tiene el creador;
   access-codes.js guarda únicamente sus huellas PBKDF2. */
const TYPES={
  1:{plan:'Combo 1 · video corto + 30 libros',features:ALL},
  2:{plan:'Paquete 2 · video de 3 minutos',features:BASE},
  3:{plan:'Paquete 2 + 30 libros',features:ALL},
  4:{plan:'Paquete 3 · video de 5 minutos',features:BASE},
  5:{plan:'Paquete 3 + 30 libros',features:ALL},
  6:{plan:PASS.name,features:ALL},
  9:{plan:'Creador de La aldea mágica',features:ALL,creator:true}
};
/* Descargar y compartir pide el Pase Mágico (o un código antiguo que incluya esa función).
   Ver y probar lo controla aldea-cuenta.js (5 horas de prueba al registrarse con el correo). */
const GATES=[
  ['videos','#pt-download,[data-video-sharing="pt"] button,#sn-download,[data-video-sharing="sn"] button,#pn-download,#pn-image,[data-video-sharing="pn"] button,#lv-download,#lv-image,#sl-download,#sl-png,#sl-pdf,#sl-share-image,#sl-share-video,#ed-download,[data-video-sharing="lv"] button,[data-video-sharing="sl"] button,[data-video-sharing="ed"] button,#ninos-buenos [data-act="share"],#ninos-buenos [data-act="download"],[data-download="qr"],[data-pdf="qr"],[data-share="qr"]'],
  ['tarjetas','[data-download="card"],[data-pdf="card"],[data-share="card"],[data-download="invite"],[data-pdf="invite"],[data-share="invite"]'],
  ['colorear','#color-download'],
  ['cuentos','#story-stage button']
];
const GATE_TEXT={
  videos:'Ya puedes ver tu video. Para descargarlo o compartirlo, elige una opción:',
  cuentos:'Para descargar tu cuento personalizado, elige una opción:',
  tarjetas:'Para descargar o enviar tus tarjetas necesitas el Pase Mágico Anual.',
  colorear:'Para descargar este libro para colorear, elige una opción:'
};
/* Qué descarga gasta cada función en el servidor (supabase/actualizacion-pase-destello.sql). */
const TIPO={videos:'video',colorear:'colorear',cuentos:'cuento'};
const RETO_MAX=3; /* descargas gratis ganadas con el reto, en total por cuenta */
const isEditButton=b=>/Editar este video|Escuchar|Siguiente|Anterior|Volver|Elegir|Empezar|Leer/i.test(b.textContent)&&!/Descargar|Compartir|PDF/i.test(b.textContent);

const store={get(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}},del(k){try{localStorage.removeItem(k);}catch{}}};

/* País y moneda */
function guessCountry(){
  for(const lang of navigator.languages||[navigator.language||'']){
    const region=(lang.split('-')[1]||'').toUpperCase();if(!/^[A-Z]{2}$/.test(region))continue;
    const hit=COUNTRIES.find(c=>c.id===region.toLowerCase());if(hit)return hit.id;
    if(EURO_REGIONS.includes(region))return 'es';
    return 'otros';
  }
  return 'pe';
}
let countryId=store.get('aldea-country');if(!COUNTRIES.some(c=>c.id===countryId))countryId=guessCountry();
const country=()=>COUNTRIES.find(c=>c.id===countryId);
const currency=()=>country().currency;
function setCountry(id){if(id===countryId||!COUNTRIES.some(c=>c.id===id))return;countryId=id;store.set('aldea-country',id);window.dispatchEvent(new CustomEvent('aldea:country',{detail:{country:country()}}));}
const fmt=(n,cur=currency())=>cur==='PEN'?`S/ ${n.toFixed(2)}`:cur==='EUR'?`${n.toFixed(2).replace('.',',')} €`:`US$ ${n.toFixed(2)}`;
const passPrice=(cur=currency())=>cur==='PEN'?PASS.pen:cur==='EUR'?PASS.eur:PASS.usd;
const destelloPrice=(cur=currency())=>cur==='PEN'?DESTELLO.pen:cur==='EUR'?DESTELLO.eur:DESTELLO.usd;
const packPrice=(cur=currency())=>cur==='PEN'?PACK.pen:cur==='EUR'?PACK.eur:PACK.usd;
const planOf=k=>k==='destello'?DESTELLO:k==='pack'?PACK:PASS;
const planPrice=(k,cur=currency())=>k==='destello'?destelloPrice(cur):k==='pack'?packPrice(cur):passPrice(cur);
const payName=c=>c.pay==='yape'?'Yape o Plin':c.pay==='crypto'?'Binance Pay, Airtm o Takenos':'PayPal';
const whatsappUrl=text=>`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

/* ---------- WhatsApp oficial (wa.me) con mensaje automático ----------
   Todos los enlaces con data-wa abren https://wa.me/51917823560 con el paquete elegido,
   el monto y el nombre del niño o niña, calculados en el momento del clic. */
const account=()=>window.ALDEA_CUENTA?.state?.()||{};
function childName(){
  const fields=['#ap-child','#child-name','#letter-name'].map(s=>document.querySelector(s)?.value?.trim()).filter(Boolean);
  return (window.ALDEA_NAME?.get?.()||fields[0]||'').slice(0,40);
}
const WA_INTRO={
  general:'¡Hola, La aldea mágica! 🎅 Quiero información.',
  ejemplos:'¡Hola, La aldea mágica! 🎅 Quiero ver los videos de ejemplo y sus precios.',
  pedido:'¡Hola, La aldea mágica! 🎅 Quiero pedir un video personalizado.',
  codigo:'¡Hola, La aldea mágica! 🎅 Quiero el Pase Mágico Anual.',
  quiz:'¡Hola, Santa! 🎅 Completé el gran reto navideño de La aldea mágica.',
  pago:'¡Hola, La aldea mágica! Ya hice mi pago 🎅'
};
function waMessage(kind='general',paid=false){
  const c=country(),name=childName(),mail=account().email;
  if(kind!=='codigo'&&kind!=='pago')return [WA_INTRO[kind]||WA_INTRO.general,'',`País: ${c.flag} ${c.name}`,name?`Nombre del niño/a: ${name}`:''].filter(Boolean).join('\n');
  return [WA_INTRO[kind],'',
    `Plan: ${PASS.name} (12 meses)`,
    `${paid?'Monto pagado':'Monto'}: ${fmt(passPrice())}`,
    `País: ${c.flag} ${c.name} · pago con ${payName(c)}`,
    `Correo o celular para activar mi pase: ${mail||'(lo escribo aquí)'}`].join('\n');
}
function refreshWaLinks(){for(const a of document.querySelectorAll('a[data-wa]'))a.href=whatsappUrl(waMessage(a.dataset.wa,a.dataset.wa==='pago'));}
/* Se recalcula justo antes de abrir (clic, toque largo o teclado) para usar siempre los datos actuales. */
for(const ev of ['pointerdown','focusin','click'])document.addEventListener(ev,e=>{const a=e.target.closest?.('a[data-wa]');if(a)a.href=whatsappUrl(waMessage(a.dataset.wa,a.dataset.wa==='pago'));},true);

/* Accesos */
/* El acceso NO se cree a lo que diga el navegador: en este equipo solo se guardan los códigos canjeados,
   y cada vez que se abre la web Supabase confirma cuáles siguen activos (validar_codigos).
   Escribir un acceso falso en localStorage no sirve: sin un código real, no se desbloquea nada. */
const EMPTY=()=>({features:[],plans:[],creator:false,codes:[]});
const cleanCodes=list=>[...new Set((Array.isArray(list)?list:[]).map(c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'')).filter(c=>/^[A-Z0-9]{6,32}$/.test(c)))].slice(0,10);
let access=EMPTY();
let adminOk=false;   /* sesión de /admin confirmada por el servidor (es_admin) */
function withEntry(a,entry,code){
  return {features:[...new Set([...a.features,...entry.features])],plans:[...new Set([...(a.plans||[]),entry.plan])],creator:a.creator||!!entry.creator,codes:code?cleanCodes([...a.codes,code]):a.codes};
}
let verifying=null;
function verifySaved(){
  if(verifying)return verifying;
  verifying=(async()=>{
    const db=window.ALDEA_DB,codes=cleanCodes(store.get('aldea-access')?.codes);
    let next=EMPTY();
    if(codes.length&&db?.configured){
      try{const tipos=await db.validateCodes(codes);codes.forEach((c,i)=>{const e=TYPES[tipos[i]];if(e)next=withEntry(next,e,c);});}
      catch{next=EMPTY();next.codes=codes;}   /* sin conexión: no se desbloquea, pero el código se conserva para el próximo intento */
    }
    /* Con cuenta: los códigos quedan unidos al correo y se activan solos en cada dispositivo, sin gastar usos
       (supabase/actualizacion-cuentas.sql). */
    if(db?.configured&&db.syncCodes&&window.ALDEA_CUENTA?.state?.().email){
      try{const mine=await db.syncCodes(next.codes);for(const r of mine||[]){const e=TYPES[r.tipo],c=String(r.codigo||'');if(e&&!next.codes.includes(c))next=withEntry(next,e,c);}}catch{}
    }
    access=next;store.set('aldea-access',{codes:next.codes});
    try{adminOk=!!(db?.configured&&await db.adminVerified?.());}catch{adminOk=false;}
    refreshLocks();window.dispatchEvent(new CustomEvent('aldea:access',{detail:access}));
  })().finally(()=>{verifying=null;});
  return verifying;
}
/* Con la cuenta (correo): pase activo o creador = acceso total. Ver aldea-cuenta.js. */
const passActive=()=>!!window.ALDEA_CUENTA?.hasPass?.();
const isCreator=()=>!!access.creator||adminOk||!!window.ALDEA_CUENTA?.isAdmin?.();
/* Descargas liberadas (reto del quiz, Pase Destello o libro gratis): valen 15 minutos para ESE video,
   libro o cuento (mismo nombre y escena), para descargarlo y compartirlo sin gastar otra descarga. */
const tempUnlock={};
const norm=s=>String(s||'').trim().toLocaleLowerCase('es').replace(/\s+/g,' ');
const tempOk=k=>(tempUnlock[k]||0)>Date.now();
/* Día gratis para todos (gratis-hoy.js): todo menos los libros para colorear */
const gratisHoy=()=>!!window.ALDEA_GRATIS?.activo();
const hasAccess=f=>(f!=='colorear'&&gratisHoy())||isCreator()||passActive()||access.features.includes(f)||(f==='colorear'&&!!window.ALDEA_CUENTA?.packColorear?.());
const unlocked=()=>isCreator()||passActive()||access.features.length>0;
/* Valida un código SOLO en Supabase (la web no guarda ninguna lista ni huellas de códigos).
   Cada código tiene límite de dispositivos, se puede desactivar desde /admin y hay límite de intentos
   (supabase/actualizacion-codigos-seguros.sql). verifyOnly: comprueba sin gastar usos (solo con sesión de /admin). */
async function lookup(raw,{verifyOnly=false}={}){
  const code=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!code)return {error:'Escribe tu código de acceso.'};
  const db=window.ALDEA_DB;let entry=null;
  if(!db?.configured)return {error:'No se pudo comprobar el código ahora. Inténtalo en un momento o escríbenos por WhatsApp.'};
  if(!/^[A-Z0-9]{6,32}$/.test(code))return {error:'Ese código no es válido. Revisa que esté bien escrito (6 letras y números).'};
  try{const t=verifyOnly?await db.verifyCode(code):await db.redeemCode(code);if(t)entry=TYPES[t]||null;}catch(err){return {error:err.message};}
  return entry?{entry,code}:{error:verifyOnly?'Ese código no existe en Supabase o está desactivado.':'Ese código no es válido o ya se usó en el máximo de dispositivos. Revisa que esté bien escrito (6 letras y números) o escríbenos por WhatsApp.'};
}
function grant(entry,code){
  access=withEntry(access,entry,code);
  store.set('aldea-access',{codes:access.codes});refreshLocks();window.dispatchEvent(new CustomEvent('aldea:access',{detail:access}));
}
async function redeem(raw){
  const r=await lookup(raw);if(r.error)return {ok:false,message:r.error};
  grant(r.entry,r.code);
  return {ok:true,entry:r.entry,message:r.entry.creator?'¡Modo creador activado! Tienes acceso libre a todo en este dispositivo.':`¡Código activado! ${r.entry.plan}. Ya puedes descargar y compartir: ${r.entry.features.map(f=>FEATURES[f]).join(', ')}.`};
}
function clearAccess(){access=EMPTY();store.del('aldea-access');refreshLocks();window.dispatchEvent(new CustomEvent('aldea:access',{detail:access}));}

/* Utilidades */
let toastTimer=0;
function toast(text){const t=$('#toast');if(!t)return;t.textContent=text;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},4500);}
async function copy(text){
  try{await navigator.clipboard.writeText(text);return true;}catch{}
  const t=document.createElement('textarea');t.value=text;t.setAttribute('readonly','');t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy');}catch{}t.remove();return ok;
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;e.preventDefault();toast(await copy(b.dataset.copy)?`Copiado: ${b.dataset.copy}`:'No se pudo copiar. Mantén presionado el texto para copiarlo.');});

const icons={
  copy:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h11v13h-2V5H8zM4 7h11v14H4zm2 2v10h7V9z"/></svg>',
  wa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3z"/></svg>',
  fb:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4a22 22 0 0 0-2.5-.1c-2.4 0-4.1 1.5-4.1 4.2v2.3H7.5V14h2.7v8z"/></svg>',
  tt:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6z"/></svg>',
  link:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a3 3 0 0 1 4.2 4.2l-2.1 2.1-1.4-1.4 2.1-2.1a1 1 0 0 0-1.4-1.4L12 13.4a1 1 0 0 1-1.4 0zm2.8-2.8a1 1 0 0 1 0 1.4l-3.5 3.5a3 3 0 0 1-4.2-4.2l2.1-2.1 1.4 1.4-2.1 2.1a1 1 0 0 0 1.4 1.4l3.5-3.5a1 1 0 0 1 1.4 0z"/></svg>'
};

/* Botones para compartir: la app, las tarjetas y el certificado del quiz. */
function shareBar({heading,text,hash='',shareKey=''}){
  const url=siteUrl(hash),el=document.createElement('div');el.className='ap-share';
  el.innerHTML=`<p class="ap-share-title">${esc(heading)}</p><div class="ap-share-buttons">
<a class="ap-sh ap-sh-wa" href="https://wa.me/?text=${encodeURIComponent(text+' '+url)}" target="_blank" rel="noopener noreferrer">${icons.wa}<span>WhatsApp</span></a>
<a class="ap-sh ap-sh-fb" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener noreferrer">${icons.fb}<span>Facebook</span></a>
<button type="button" class="ap-sh ap-sh-tt" data-social>${icons.tt}<span>TikTok / Instagram</span></button>
<button type="button" class="ap-sh ap-sh-link" data-link>${icons.link}<span>Copiar enlace</span></button></div>`;
  el.querySelector('[data-link]').addEventListener('click',async()=>toast(await copy(url)?'Enlace copiado. Pégalo donde quieras compartirlo.':'No se pudo copiar el enlace.'));
  el.querySelector('[data-social]').addEventListener('click',async()=>{
    const copied=await copy(`${text} ${url} #cubas.ia #laaldeamagica`);
    const fileButton=shareKey&&document.querySelector(`[data-share="${shareKey}"]`);
    if(fileButton&&!fileButton.closest('[hidden]')){fileButton.click();toast(copied?'Elige TikTok o Instagram. El texto con el enlace ya está copiado para pegarlo.':'Elige TikTok o Instagram en el menú de tu celular.');return;}
    if(navigator.share){try{await navigator.share({title:'La aldea mágica',text,url});return;}catch(err){if(err.name==='AbortError')return;}}
    toast(copied?'Texto y enlace copiados. Pégalos en tu publicación, historia o biografía de TikTok o Instagram.':'Copia el enlace de la web para compartirlo.');
  });
  return el;
}

/* Métodos de pago según el país */
function methodRow(name,value,note,extra=''){return `<div class="ap-method"><div><strong>${esc(name)}</strong><span class="ap-method-value">${esc(value)}</span>${note?`<small>${esc(note)}</small>`:''}</div><button type="button" class="ap-copy" data-copy="${esc(value)}" aria-label="Copiar ${esc(name)}: ${esc(value)}">${icons.copy}<span>Copiar</span></button>${extra}</div>`;}
function renderMethods(el){
  if(!el)return;const c=country();let html='';
  if(c.pay==='yape'){
    html=`<p class="ap-methods-title">Paga en soles con Yape o Plin</p>${methodRow('Yape',YAPE,`A nombre de ${HOLDER}`)}${methodRow('Plin',YAPE,`A nombre de ${HOLDER}`)}<p class="fine ap-qr-help">Escanea el QR desde tu app o paga al número de celular:</p><div class="ap-qrs"><figure><img class="ap-qr" src="assets/pagos/qr-yape.jpg" width="640" height="806" alt="Código QR de Yape de ${HOLDER}" loading="lazy"><figcaption>QR de Yape</figcaption></figure><figure><img class="ap-qr" src="assets/pagos/qr-plin.jpg" width="640" height="697" alt="Código QR de Plin de ${HOLDER}" loading="lazy"><figcaption>QR de Plin</figcaption></figure></div>`;
  }else if(c.pay==='crypto'){
    html=`<p class="ap-methods-title">Paga en dólares sin comisión</p>${methodRow('Binance Pay',EMAIL,'Correo de Binance Pay · USDT o USDC')}${methodRow('Airtm',EMAIL,'Correo de Airtm')}${methodRow('Takenos',EMAIL,'Correo de Takenos')}`;
  }else{
    html=`<p class="ap-methods-title">Paga en dólares con PayPal</p>${methodRow('PayPal',EMAIL,'Elige «Enviar dinero» y pega este correo')}<a class="button ap-paypal" href="${PAYPAL_URL}" target="_blank" rel="noopener noreferrer">Pagar con PayPal · pago internacional</a>`;
  }
  el.innerHTML=html;
}

/* Candado de descargas: se puede crear y ver todo, pero descargar o compartir pide código. */
function gateFor(el){
  for(const [feature,sel] of GATES){
    const hit=el.closest(sel);if(!hit)continue;
    if(feature==='cuentos'&&!/Descargar|Compartir|PDF|Imprimir/i.test(hit.textContent))continue;
    if(hit.matches('[data-video-sharing] button')&&isEditButton(hit))continue;
    if(el.closest('[data-free-share]'))continue;   // el código QR solo lleva a la aldea: compartirlo es libre
    return {feature,el:hit};
  }
  return null;
}
let gateDialog=null,pending=null,bypass=false,creditBusy=false;
const cuenta=()=>window.ALDEA_CUENTA;
const logged=()=>!!cuenta()?.state?.().email;
/* Clave de lo que se quiere descargar: función + sección + nombre/escena/libro. */
function unlockKey(g){
  const own=g.el.closest('[data-video-sharing]')?.dataset.videoSharing||(g.el.id||'').split('-')[0]||g.el.closest('main > section')?.id||'';
  const val=sel=>norm(document.querySelector(sel)?.value);
  let extra='';
  if(g.feature==='colorear')extra=val('#color-book')+'|'+val('#color-name');
  else if(g.feature==='cuentos')extra=norm($('#story-stage .story-progress')?.textContent);
  else if(['lv','pt','sl','ed'].includes(own))extra=val(`#${own}-name`)+(own==='lv'?'|'+val('#lv-scene'):'');
  return `${g.feature}:${own}:${extra}`;
}
/* El video «El primer destello» de la lista de los buenos se puede ganar con el reto del quiz. */
const retoEligible=g=>g.feature==='videos'&&!!g.el.closest('#lv-download,#lv-image,[data-video-sharing="lv"]')&&$('#lv-scene')?.value==='original';
const retoLeft=()=>Math.max(0,RETO_MAX-(Number(cuenta()?.state?.().gratis?.reto)||0));
function replay(el){if(el&&document.contains(el)){bypass=true;try{el.click();}finally{bypass=false;}}}
function grantKey(g,r){
  tempUnlock[unlockKey(g)]=Date.now()+15*60000;
  const c=cuenta(),tipo=TIPO[g.feature];
  const msg=r.via==='reto'?`¡Descarga ganada! Te quedan ${Math.max(0,RETO_MAX-(r.usadas||0))} de ${RETO_MAX} descargas gratis con el reto.`
    :r.via==='destello'?`Pase Destello: te quedan ${Math.max(0,(r.limite||0)-(r.usadas||0))} descarga${(r.limite||0)-(r.usadas||0)===1?'':'s'} de ${tipo==='video'?'videos':tipo==='colorear'?'libros para colorear':'cuento'}.`
    :r.via==='gratis'?`¡Tu ${tipo==='cuento'?'cuento':'libro para colorear'} gratis! Es tu descarga gratis de ${tipo==='cuento'?'cuento':'libro'}.`:'¡Descarga liberada!';
  toast(msg);void c;replay(g.el);
  if(r.via==='destello'){
    markRuta(tipo);renderRutaBar();
    /* Un video nuevo tarda en crearse: la guía sigue cuando el video está listo. */
    if(tipo==='video'&&!g.el.closest('[data-video-sharing]'))rutaAfterVideo=Date.now();
    else setTimeout(()=>showRuta(),1800);
  }
}
let rutaAfterVideo=0;
/* video-sharing.js avisa cuando un video quedó listo (update con el archivo). */
(function hookVideoReady(){
  const vs=window.SANTA_VIDEO_SHARE;if(!vs?.update){setTimeout(hookVideoReady,500);return;}
  if(vs.__ruta)return;vs.__ruta=1;const orig=vs.update.bind(vs);
  vs.update=(id,blob,...rest)=>{orig(id,blob,...rest);if(blob&&rutaAfterVideo&&Date.now()-rutaAfterVideo<20*60000){rutaAfterVideo=0;setTimeout(()=>showRuta(),2500);}};
})();
/* Intenta gastar una descarga del Pase Destello o la gratis; si no hay, abre el candado. */
async function tryCredit(g){
  const tipo=TIPO[g.feature],c=cuenta();
  if(tipo&&logged()&&(c.destelloCredits(tipo)>0||c.freeCredits(tipo)>0)){
    if(creditBusy)return;creditBusy=true;
    try{const r=await c.useDownload(tipo,false);if(r.ok){grantKey(g,r);return;}}
    catch(err){toast(err.message);}
    finally{creditBusy=false;}
  }
  openGate(g.feature,g.el);
}
function gateOptions(feature,el){
  const g=el?{feature,el}:null,c=cuenta(),tipo=TIPO[feature],dp=fmt(destelloPrice()),ap=fmt(passPrice());
  let html='';
  if(g&&retoEligible(g)){
    const left=logged()?retoLeft():RETO_MAX;
    html+=`<div class="ap-opt ap-opt-quiz"><p><strong>🎯 Gratis: gana tu descarga jugando.</strong> Responde 10 preguntas: con 6 aciertos o más se descarga. ${logged()?`Te quedan <strong>${left} de ${RETO_MAX}</strong> descargas gratis.`:`${RETO_MAX} descargas gratis por cuenta, con tu correo.`}</p>${!logged()?'<button type="button" class="button green" data-login>Registrarme gratis para jugar</button>':left>0?'<button type="button" class="button green" data-quiz>Jugar el reto y descargar</button>':'<p class="fine">Ya usaste tus 3 descargas gratis con el reto. Para seguir descargando, activa un pase.</p>'}</div>`;
  }else if(feature==='videos'){
    html+=`<p class="fine ap-opt-hint">🎯 ¿Sin pase? El video <strong>«El primer destello»</strong> de la Lista de los buenos se descarga gratis ganando el reto (${RETO_MAX} descargas por cuenta).</p>`;
  }
  if((tipo==='colorear'||tipo==='cuento')&&!logged())html+=`<div class="ap-opt ap-opt-quiz"><p><strong>🎁 Gratis con tu correo:</strong> 1 libro para colorear y 1 cuento personalizado.</p><button type="button" class="button green" data-login>Registrarme gratis</button></div>`;
  if(tipo&&c?.destelloActive?.()&&!c.destelloCredits(tipo))html+=`<p class="fine ap-opt-hint">Ya usaste las descargas de ${tipo==='video'?'videos':tipo==='colorear'?'libros para colorear':'cuento'} de tu Pase Destello.</p>`;
  if(feature==='colorear')html+=`<div class="ap-opt ap-opt-plan"><div><strong>🖍️ ${esc(PACK.name)} · ${esc(fmt(packPrice()))}</strong><span>Los 30 libros para siempre: descárgalos e imprímelos cuantas veces quieras. Se activa al instante.</span></div><button type="button" class="button gold" data-pagar="pack">Comprar el pack</button></div>`;
  if(tipo)html+=`<div class="ap-opt ap-opt-plan"><div><strong>⚡ ${esc(DESTELLO.name)} · ${esc(dp)}</strong><span>24 horas: 5 videos, 5 libros para colorear, 1 cuento y Santa en vivo. Se activa al instante.</span></div><button type="button" class="button gold" data-pagar="destello">Pagar ${esc(dp)}</button></div>`;
  html+=`<div class="ap-opt ap-opt-plan"><div><strong>✨ ${esc(PASS.name)} · ${esc(ap)}</strong><span>Toda la aldea por 12 meses y descargas sin límite.</span></div><button type="button" class="button" data-pagar="anual">Quiero el pase anual</button></div>`;
  return html;
}
function buildGate(){
  gateDialog=document.createElement('dialog');gateDialog.className='ap-gate';gateDialog.setAttribute('aria-labelledby','ap-gate-title');
  gateDialog.innerHTML=`<button type="button" class="ap-gate-close" aria-label="Cerrar">×</button><span class="paywall-lock" aria-hidden="true">✨</span><p class="eyebrow">DESCARGAR Y COMPARTIR</p><h2 id="ap-gate-title">Llévate tu magia</h2><p id="ap-gate-text"></p><div class="ap-opts" data-opts></div>
<div class="paywall-actions"><button type="button" class="button outline small" data-login>Ya pagué: entrar con mi correo</button></div>
<details class="ap-old-code"><summary>¿Tienes un código de acceso antiguo?</summary><form class="paywall-form" id="ap-gate-form"><label>Código de 6 caracteres<input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30" placeholder="Ej. K7Q2M9"></label><button type="submit" class="button">Activar</button></form></details><p class="paywall-status fine" id="ap-gate-status" role="status"></p>
<p class="fine">Gratis siempre: buzón de cartas a Santa, las 25 tarjetas de Navidad, el juego de regalos, el quiz y el en vivo «🌍 Cuentos del mundo» (con tu cuenta).</p>`;
  document.body.append(gateDialog);
  gateDialog.querySelector('.ap-gate-close').addEventListener('click',()=>gateDialog.close());
  gateDialog.addEventListener('click',e=>{
    if(e.target===gateDialog){gateDialog.close();return;}
    if(e.target.closest('[data-login]')){gateDialog.close();window.ALDEA_CUENTA?.open();return;}
    if(!e.target.closest('[data-quiz]'))return;
    const p=pending;if(!p?.feature||!window.ALDEA_RANKING)return;gateDialog.close();
    window.ALDEA_RANKING.playForDownload(async()=>{
      try{
        const r=await cuenta().useDownload('video',true);
        if(r.ok){pending=null;grantKey(p,r);}
        else toast(r.motivo==='reto_limite'?'Ya usaste tus 3 descargas gratis con el reto. Para seguir, activa el Pase Destello.':'Entra con tu correo para descargar.');
      }catch(err){toast(err.message);}
    });
  });
  gateDialog.querySelector('form').addEventListener('submit',async e=>{
    e.preventDefault();const status=$('#ap-gate-status'),btn=e.target.querySelector('button');btn.disabled=true;status.textContent='Comprobando…';
    const r=await redeem(e.target.code.value);btn.disabled=false;
    if(!r.ok){status.textContent=r.message;return;}
    if(pending?.feature&&!hasAccess(pending.feature)){status.textContent=`Tu código se activó, pero no incluye: ${FEATURES[pending.feature].toLowerCase()}. Para tener todo, activa un pase.`;return;}
    toast(r.message);gateDialog.close();e.target.code.value='';
    const target=pending?.el;pending=null;replay(target);
  });
}
/* feature: una de GATE_TEXT, o null con un texto propio (lo usa aldea-cuenta.js). */
function openGate(feature,el,text){
  if(!gateDialog)buildGate();pending={feature,el,at:Date.now()};
  $('#ap-gate-text').textContent=text||GATE_TEXT[feature]||'';$('#ap-gate-status').textContent='';
  gateDialog.querySelector('[data-opts]').innerHTML=gateOptions(feature,el);
  if(!gateDialog.open)gateDialog.showModal();(gateDialog.querySelector('[data-quiz],[data-pagar]')||gateDialog.querySelector('[data-login]')).focus();
}
/* Al pagar o entrar con el correo, si había una descarga pendiente, se intenta otra vez sola. */
function retryPending(){
  const p=pending;if(!p?.el||!document.contains(p.el)||Date.now()-(p.at||0)>15*60000)return;
  if(hasAccess(p.feature)){pending=null;replay(p.el);return;}
  const tipo=TIPO[p.feature],c=cuenta();
  if(tipo&&logged()&&(c.destelloCredits(tipo)>0||c.freeCredits(tipo)>0)){pending=null;tryCredit(p);}
}
document.addEventListener('click',e=>{
  if(bypass)return;const g=gateFor(e.target);if(!g||hasAccess(g.feature)||tempOk(unlockKey(g)))return;
  e.preventDefault();e.stopImmediatePropagation();tryCredit(g);
},true);
/* Sin código: los videos no muestran el menú de descarga del navegador y no se pueden guardar con clic derecho. */
const PROTECTED='#lista-buenos,#buenos,#ninos-buenos,#editor,#cuentos,#colorear,#tarjetas,#cumpleanos,#tarjeta-qr';
document.addEventListener('contextmenu',e=>{if(unlocked()||(gratisHoy()&&!e.target.closest('#colorear')))return;if(e.target.closest('video,canvas,img')&&e.target.closest(PROTECTED))e.preventDefault();});
function protectMedia(){
  const todo=unlocked(),hoy=gratisHoy();
  for(const v of $$(`${PROTECTED.split(',').map(s=>s+' video').join(',')}`)){
    if(todo||(hoy&&!v.closest('#colorear'))){v.removeAttribute('controlslist');v.disablePictureInPicture=false;}else{v.setAttribute('controlslist','nodownload noplaybackrate');v.disablePictureInPicture=true;}
  }
}
/* ---------- Marca de agua «Producción original de cubas.ia» ----------
   Sale pequeña en el centro de las vistas previas y del en vivo mientras no haya un pase pagado,
   para que grabar la pantalla no sirva como descarga. El video de «La lista de los buenos» la lleva
   dibujada en el propio video (list-video.js), también en la descarga ganada con el reto. */
const MARK='Producción original de cubas.ia';
const markOn=()=>!(unlocked()||gratisHoy()||cuenta()?.destelloActive?.());
const MARK_TARGETS='#pt-canvas,#pt-result,#sl-result,#ed-preview,#ed-result,#nc-result,.nb-media video,#lp-video,#live-h-frame,#live-v-frame';
function placeMarks(){
  const hosts=new Set([...$$(MARK_TARGETS)].map(el=>el.parentElement).filter(Boolean));
  const live=$('#live-player');if(live)hosts.add(live);
  for(const h of hosts){if(h.querySelector(':scope > .cubas-marca'))continue;h.classList.add('marca-host');const m=document.createElement('span');m.className='cubas-marca';m.setAttribute('aria-hidden','true');m.textContent=MARK;h.append(m);}
}
window.ALDEA_MARCA={text:MARK,on:markOn,draw(c,w,h){
  if(!markOn())return;
  c.save();
  c.textAlign='center';c.textBaseline='middle';c.font=`500 ${Math.round(w*.03)}px "DM Sans",Arial,sans-serif`;
  c.shadowColor='rgba(0,0,0,.15)';c.shadowBlur=w*.004;c.fillStyle='rgba(255,255,255,.24)';   // muy tenue: apenas se notac.fillText(MARK,w/2,h/2);c.restore();
}};
function refreshLocks(){
  /* Creador o pase pagado: la marca se quita del todo (no solo se oculta), para que no confunda. */
  const on=markOn();document.body.classList.toggle('sin-marca',!on);
  if(on)placeMarks();else document.querySelectorAll('.cubas-marca').forEach(m=>{m.parentElement?.classList.remove('marca-host');m.remove();});
  document.body.classList.toggle('ap-unlocked',unlocked());
  document.body.classList.toggle('ap-creator',isCreator());
  for(const a of $$('.magic-links a, .site-header nav a'))a.classList.toggle('ap-free-link',['#buzon','#tarjeta-navidad','#juego-santa'].includes(a.hash));
  protectMedia();renderAccessList();
  window.dispatchEvent(new CustomEvent('aldea:creator',{detail:{creator:isCreator()}}));
}
let markTimer=0;
setInterval(()=>document.body.classList.toggle('sin-marca',!markOn()),30000);
new MutationObserver(()=>{protectMedia();clearTimeout(markTimer);markTimer=setTimeout(placeMarks,300);}).observe(document.querySelector('main')||document.body,{subtree:true,childList:true});

/* Sección «Pase Mágico Anual» */
function renderFlags(){
  for(const b of $$('[data-country]')){const on=b.dataset.country===countryId;b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1;}
  const c=country();const note=$('#ap-currency');if(note)note.textContent=`${c.flag} ${c.name}: precio en ${c.currency==='PEN'?'soles (S/)':c.currency==='EUR'?'euros (€)':'dólares (US$)'} · pago con ${payName(c)}`;
}
function altPrices(pl){
  const cur=currency(),parts=[];
  if(cur!=='PEN')parts.push(`Perú: ${fmt(pl.pen,'PEN')}`);
  if(cur!=='USD')parts.push(`otros países: ${fmt(pl.usd,'USD')}`);
  if(cur!=='EUR')parts.push(`Europa: ${fmt(pl.eur,'EUR')}`);
  return parts.join(' · ');
}
function renderPrices(){
  const p=$('#ap-pass-price');if(p)p.textContent=fmt(passPrice());
  const alt=$('#ap-pass-alt');if(alt)alt.textContent=altPrices(PASS);
  const d=$('#ap-destello-price');if(d)d.textContent=fmt(destelloPrice());
  const da=$('#ap-destello-alt');if(da)da.textContent=altPrices(DESTELLO);
  const kp=$('#ap-pack-price');if(kp)kp.textContent=fmt(packPrice());
  const ka=$('#ap-pack-alt');if(ka)ka.textContent=altPrices(PACK);
  renderPackCta();
}
/* En «Libros para colorear»: botón con el precio del pack (o aviso si ya lo tiene). */
function renderPackCta(){
  const el=$('#ap-pack-cta');if(!el)return;const c=cuenta();
  if(isCreator()){el.innerHTML='<p class="fine ap-pack-note">👑 Entraste como <strong>Creador</strong>: tú descargas todo gratis. Tus clientes tienen 1 libro gratis y luego pagan. Para probar como cliente, usa una ventana de incógnito con otro correo.</p>';return;}
  if(passActive()||c?.packColorear?.()){el.innerHTML='<p class="fine ap-pack-note">🖍️ Tienes los 30 libros: descárgalos cuando quieras.</p>';return;}
  const free=c?.freeCredits?.('colorear')||0;
  el.innerHTML=`<div class="ap-pack-cta"><div><strong>🖍️ Pack de los 30 libros · ${esc(fmt(packPrice()))}</strong><span>${free?'Tienes 1 libro gratis. ':logged()?'Ya usaste tu libro gratis. ':'1 libro gratis al registrarte. '}Con el pack descargas los 30, para siempre. ${esc(altPrices(PACK))}</span></div><button type="button" class="button gold" data-pagar="pack">Comprar el pack · ${esc(fmt(packPrice()))}</button></div>`;
}
window.addEventListener('aldea:cuenta',()=>renderPackCta());

/* ---------- Ventana «Pagar»: todas las formas de pago ----------
   Se abre con cualquier botón data-pagar="destello" o data-pagar="anual".
   Yape y Plin cobran en soles; Binance, Airtm y Takenos en dólares; PayPal en dólares, o en euros desde Europa.
   Cada método tiene su botón para descargar la app (Play Store o App Store) a quien no la tiene. */
const METHODS=[
  {id:'yape',name:'Yape',cur:'PEN',icon:'💜'},{id:'plin',name:'Plin',cur:'PEN',icon:'💙'},
  {id:'binance',name:'Binance Pay',cur:'USD',icon:'🟡'},{id:'paypal',name:'PayPal',cur:'USD',icon:'🅿️'},
  {id:'airtm',name:'Airtm',cur:'USD',icon:'🌐'},{id:'takenos',name:'Takenos',cur:'USD',icon:'💸'}
];
const mcur=m=>m.id==='paypal'&&currency()==='EUR'?'EUR':m.cur;
const mAmount=(m,plan)=>fmt(planPrice(plan,mcur(m)),mcur(m));
const IOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const APPS={yape:{name:'Yape',play:'com.bcp.innovacxion.yapeapp'},binance:{name:'Binance',play:'com.binance.dev'},paypal:{name:'PayPal',play:'com.paypal.android.p2pmobile'},airtm:{name:'Airtm'},takenos:{name:'Takenos'}};
function storeUrl(id){
  const a=APPS[id];if(!a)return '';
  if(IOS)return `itms-apps://search.itunes.apple.com/WebObjects/MZSearch.woa/wa/search?media=software&term=${encodeURIComponent(a.name)}`;
  return a.play?`https://play.google.com/store/apps/details?id=${a.play}`:`https://play.google.com/store/search?q=${encodeURIComponent(a.name)}&c=apps`;
}
const storeBtn=id=>APPS[id]?`<a class="ap-store" href="${storeUrl(id)}" target="_blank" rel="noopener noreferrer">📲 ¿No tienes ${esc(APPS[id].name)}? Descárgala gratis en ${IOS?'App Store':'Play Store'}</a>`:'';
const qr=(file,w,h,label)=>`<figure class="ap-qr-one"><img class="ap-qr" src="assets/pagos/${file}" width="${w}" height="${h}" alt="Código QR de ${esc(label)} de ${esc(HOLDER)}" loading="lazy"><figcaption>Escanéalo desde tu app de ${esc(label)}</figcaption><a class="ap-qr-save" href="assets/pagos/${file}" download="QR-${esc(label)}-La-aldea-magica.jpg">⬇ Guardar el QR en mi celular</a><small class="fine">¿Estás en el mismo celular? Guarda el QR y, en tu app, toca escanear → elegir desde la galería.</small></figure>`;
function methodBody(m,plan){
  const amount=mAmount(m,plan);
  switch(m.id){
    case 'yape':return `${methodRow('Yape',YAPE,`A nombre de ${HOLDER} · Monto: ${amount}`)}${qr('qr-yape.jpg',640,806,'Yape')}${storeBtn('yape')}`;
    case 'plin':return `${methodRow('Plin',YAPE,`A nombre de ${HOLDER} · Monto: ${amount}`)}${qr('qr-plin.jpg',640,697,'Plin')}<p class="fine">Plin está dentro de la app de tu banco (Interbank, BBVA, Scotiabank y otros).</p>`;
    case 'binance':return `${BINANCE_LINK?`<a class="button ap-binance" href="${esc(BINANCE_LINK)}" target="_blank" rel="noopener noreferrer">Abrir Binance y pagar ${esc(amount)}</a>`:''}${qr('qr-binance.jpg',640,812,'Binance')}${BINANCE?methodRow('Binance Pay ID',BINANCE,`En Binance: Pagar → Enviar → Pay ID · ${amount} en USDT`):''}${methodRow('Binance Pay (correo)',EMAIL,`En Binance: Pagar → Enviar → Correo · ${amount} en USDT o USDC`)}${storeBtn('binance')}`;
    case 'paypal':return `${methodRow('PayPal',EMAIL,`Elige «Enviar dinero» y pega este correo · ${amount}`)}<a class="button ap-paypal" href="${PAYPAL_URL}" target="_blank" rel="noopener noreferrer">Abrir PayPal y pagar ${esc(amount)}</a>${storeBtn('paypal')}`;
    case 'airtm':return `${AIRTM_LINK?`<a class="button ap-airtm" href="${esc(AIRTM_LINK)}" target="_blank" rel="noopener noreferrer">Abrir Airtm y pagar ${esc(amount)}</a>`:''}${qr('qr-airtm.jpg',640,843,'Airtm')}${methodRow('Airtm (correo)',EMAIL,`Correo de Airtm · ${amount}`)}${storeBtn('airtm')}`;
    default:return `${methodRow(m.name,EMAIL,`Correo de ${m.name} · ${amount}`)}${storeBtn(m.id)}`;
  }
}
function methodOrder(){
  const first=country().pay==='yape'?['yape','plin']:country().pay==='crypto'?['binance']:['paypal'];
  return [...METHODS].sort((a,b)=>(first.includes(b.id)?1:0)-(first.includes(a.id)?1:0));
}
let payDlg=null,payPlan='destello';
const validMail=v=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v||'')||/^\+?[\d\s()-]{8,20}$/.test(v||'');
function payEmail(){return (($('#ap-email')?.value)||account().email||'').trim();}
/* Pase Destello en 3 pasos: 1) pagar, 2) enviar la captura por WhatsApp, 3) escribir el número de operación.
   El paso 2 queda guardado en este dispositivo 2 días, para que el cliente pueda volver y seguir en el paso 3. */
let payMethod='';
const CAPTURA_KEY='aldea-captura-enviada';
const capturaSent=()=>{const v=store.get(CAPTURA_KEY);return !!(v&&Date.now()-v.at<2*864e5);};
function receiptText(){
  const c=country(),mail=payEmail(),plan=planOf(payPlan),method=$('#ap-op-metodo')?.value||payMethod;
  const m=METHODS.find(x=>x.id===method),amount=m?mAmount(m,payPlan):fmt(planPrice(payPlan));
  return ['¡Hola, La aldea mágica! Ya hice mi pago 🎅','',`Plan: ${plan.name} (${payPlan==='destello'?'24 horas':payPlan==='pack'?'para siempre':'12 meses'})`,`Monto pagado: ${amount}`,`Método de pago: ${m?m.name:payName(c)}`,`País: ${c.flag} ${c.name}`,`Correo o celular para activar mi pase: ${mail||'(lo escribo aquí)'}`,'','Adjunto mi comprobante. ¿Me activan el pase?'].join('\n');
}
function payHtml(){
  const plan=planOf(payPlan),c=cuenta(),isD=payPlan!=='anual',isPack=payPlan==='pack';
  const includes=(isPack?PACK_INCLUDES:isD?DESTELLO_INCLUDES:PASS_INCLUDES).map(t=>`<li>✓ ${esc(t)}</li>`).join('');
  const order=methodOrder();
  if(!payMethod||!order.some(m=>m.id===payMethod))payMethod=order[0].id;
  const methods=order.map(m=>`<details class="ap-pm" ${m.id===payMethod?'open':''} data-pm="${m.id}"><summary><span class="ap-pm-icon" aria-hidden="true">${m.icon}</span><strong>${esc(m.name)}</strong><span class="ap-pm-amount">${esc(mAmount(m,payPlan))}</span></summary><div class="ap-pm-body">${methodBody(m,payPlan)}</div></details>`).join('');
  const head=`<button type="button" class="ap-gate-close" aria-label="Cerrar">×</button><p class="eyebrow">PAGAR</p><h2 id="ap-pay-title">${esc(plan.name)}</h2>
<div class="ap-plan-tabs" role="tablist" aria-label="Elige tu pase"><button type="button" role="tab" data-plan="destello" aria-selected="${payPlan==='destello'}">⚡ Destello · 24 h</button><button type="button" role="tab" data-plan="pack" aria-selected="${isPack}">🖍️ 30 libros</button><button type="button" role="tab" data-plan="anual" aria-selected="${!isD}">✨ Anual · 12 meses</button></div>
<div class="ap-pay-summary"><p class="ap-pay-price"><strong>${esc(fmt(planPrice(payPlan,'PEN'),'PEN'))}</strong> en Perú · <strong>${esc(fmt(planPrice(payPlan,'USD'),'USD'))}</strong> otros países · <strong>${esc(fmt(planPrice(payPlan,'EUR'),'EUR'))}</strong> Europa</p><ul class="ap-includes">${includes}</ul></div>`;
  const waBtn=label=>`<a class="button green ap-wa" data-pay-wa href="#" target="_blank" rel="noopener noreferrer">${icons.wa}<span>${label}</span></a>`;
  if(!isD){
    return `${head}<h3 class="ap-step">1. Elige cómo pagar</h3><div class="ap-pms">${methods}</div>
<h3 class="ap-step">2. Envía tu comprobante</h3><label>Tu correo o celular<input id="ap-email" type="text" maxlength="120" autocomplete="email" placeholder="Con él entrarás a la aldea" value="${esc(account().email||'')}"></label><p class="fine">Envíanos la captura de tu pago: activamos tu Pase Mágico Anual en ese correo o celular y te avisamos. Desde ese momento tienes acceso a todo, sin pasos, y a todas las novedades del año.</p>${waBtn('Enviar comprobante por WhatsApp')}
<p class="fine">Pago único por 12 meses. No se cobra solo al terminar.</p>`;
  }
  const sent=capturaSent();
  let step3;
  if(!sent)step3=`<p class="fine ap-step-locked">🔒 Primero envía tu captura (paso 2). Después vuelve aquí para escribir tu número de operación. <button type="button" class="ap-linkbtn" data-captura-ya>Ya la envié</button></p>`;
  else if(!c?.configured)step3=`<p class="fine">La activación automática se encenderá pronto: activaremos tu pase cuando veamos tu captura.</p>`;
  else if(!logged())step3=`<p><strong>Entra con tu correo</strong> (te llega un código de 6 números). Así tu pase queda guardado en tu cuenta.</p><div class="ac-panel" data-pay-login></div>`;
  else step3=`<form class="ap-op-form" data-op><p>Entraste como <strong>${esc(account().email)}</strong></p><label>¿Cómo pagaste?<select id="ap-op-metodo" required>${order.map(m=>`<option value="${m.id}"${m.id===payMethod?' selected':''}>${esc(m.name)} · ${esc(mAmount(m,payPlan))}</option>`).join('')}</select></label><label>Número de operación<input id="ap-op-num" required maxlength="40" autocomplete="off" inputmode="text" placeholder="Ej. 12345678"></label><p class="fine">Lo ves en tu comprobante: en Yape es el «Nº de operación»; en Binance, el «ID de la orden»; en PayPal, el «ID de transacción».</p><button type="submit" class="button gold">${isPack?'🖍️ Activar mi Pack de 30 libros':'⚡ Activar mi Pase Destello'}</button><p class="fine" data-op-msg role="status"></p></form>`;
  return `${head}<ol class="ap-3steps" aria-label="Tres pasos"><li class="on">Paga</li><li class="${sent?'on':''}">Envía tu captura</li><li class="${sent?'now':''}">Número de operación</li></ol>
<h3 class="ap-step">1. Haz el pago</h3><div class="ap-pms">${methods}</div>
<h3 class="ap-step">2. Envía la captura de tu pago</h3><p class="fine">Toma una captura de pantalla de tu comprobante y envíala por WhatsApp. El mensaje ya va escrito.</p>${waBtn(sent?'✓ Captura enviada · enviar otra vez':'Adjuntar comprobante por WhatsApp')}
<h3 class="ap-step">3. Escribe tu número de operación</h3>${step3}
<p class="fine">${isPack?'El pack es para siempre en tu cuenta: entra con el mismo correo en cualquier equipo.':'El Pase Destello dura 24 horas desde que lo activas y no se renueva solo.'} Revisamos cada pago con su captura: si un número de operación no existe, la compra se anula.</p>`;
}
function renderPayDialog(){
  if(!payDlg)return;
  payDlg.innerHTML=payHtml();
  const login=payDlg.querySelector('[data-pay-login]');if(login)cuenta()?.bindPanel?.(login);
  const wa=payDlg.querySelector('[data-pay-wa]');wa.href=whatsappUrl(receiptText());
}
function openPay(plan){
  payPlan=plan==='anual'||plan==='pack'?plan:'destello';
  if(gateDialog?.open)gateDialog.close();
  for(const d of document.querySelectorAll('dialog[open]'))if(d!==payDlg)d.close();
  if(!payDlg){
    payDlg=document.createElement('dialog');payDlg.className='ap-gate ap-paydlg';payDlg.setAttribute('aria-labelledby','ap-pay-title');document.body.append(payDlg);
    payDlg.addEventListener('click',async e=>{
      if(e.target===payDlg||e.target.closest('.ap-gate-close')){payDlg.close();return;}
      const tab=e.target.closest('[data-plan]');if(tab){payPlan=tab.dataset.plan;renderPayDialog();return;}
      if(e.target.closest('[data-captura-ya]')){store.set(CAPTURA_KEY,{at:Date.now(),metodo:payMethod});renderPayDialog();payDlg.querySelector('[data-op],[data-pay-login]')?.scrollIntoView({block:'center'});return;}
      const wa=e.target.closest('[data-pay-wa]');
      if(wa){
        if(payPlan==='anual'&&!validMail(payEmail())){e.preventDefault();toast('Escribe tu correo o celular: con él activamos tu Pase Mágico.');$('#ap-email')?.focus();return;}
        wa.href=whatsappUrl(receiptText());
        if(payPlan!=='anual'&&!capturaSent()){store.set(CAPTURA_KEY,{at:Date.now(),metodo:payMethod});setTimeout(()=>{renderPayDialog();toast('Cuando envíes tu captura, vuelve aquí y escribe tu número de operación (paso 3).');},400);}
      }
    });
    payDlg.addEventListener('toggle',e=>{const d=e.target.closest?.('[data-pm]');if(d?.open&&payMethod!==d.dataset.pm){payMethod=d.dataset.pm;for(const x of payDlg.querySelectorAll('[data-pm]'))if(x!==d)x.open=false;const wa=payDlg.querySelector('[data-pay-wa]');if(wa)wa.href=whatsappUrl(receiptText());}},true);
    payDlg.addEventListener('input',e=>{if(e.target.matches('#ap-email,#ap-op-metodo'))payDlg.querySelector('[data-pay-wa]').href=whatsappUrl(receiptText());});
    payDlg.addEventListener('change',e=>{if(e.target.matches('#ap-op-metodo'))payDlg.querySelector('[data-pay-wa]').href=whatsappUrl(receiptText());});
    payDlg.addEventListener('submit',async e=>{
      if(!e.target.matches('[data-op]'))return;e.preventDefault();
      const msg=e.target.querySelector('[data-op-msg]'),btn=e.target.querySelector('button[type="submit"]');
      const metodo=$('#ap-op-metodo').value,m=METHODS.find(x=>x.id===metodo),op=$('#ap-op-num').value.replace(/\s+/g,'');
      if(!/^[A-Za-z0-9-]{4,40}$/.test(op)){msg.textContent='Escribe el número de operación tal como sale en tu comprobante (solo letras y números).';return;}
      btn.disabled=true;msg.textContent='Activando…';
      try{
        const isPack=payPlan==='pack';
        await cuenta().activateDestello(op,metodo,mAmount(m,payPlan),country().name,isPack?'colorear':'destello');
        store.del(CAPTURA_KEY);payDlg.close();toast(isPack?'🖍️ ¡Pack de 30 libros activo! Descárgalos cuando quieras.':'⚡ ¡Pase Destello activo! Ya puedes descargar.');
        if(pending?.el&&document.contains(pending.el)&&Date.now()-(pending.at||0)<15*60000)retryPending();else if(isPack)location.hash='colorear';else showRuta();
      }catch(err){msg.textContent=err.message;btn.disabled=false;}
    });
  }
  renderPayDialog();
  if(!payDlg.open)payDlg.showModal();
  payDlg.querySelector('[aria-selected="true"]')?.focus();
}
/* ---------- Ruta del Pase Destello: video → libros para colorear → cuento → ¡en vivo! ----------
   Después de activar el pase y de cada descarga, una ventana le dice al cliente qué sigue,
   y una barra pequeña abajo le recuerda en qué paso va, para que no se pierda. */
const RUTA=[
  {tipo:'video',hash:'lista-buenos',icon:'🎬',title:'Crea y descarga tu video de Santa',text:'Escribe el nombre, elige la escena y toca «Crear y descargar MP4». Puedes descargar hasta 5 videos.',go:'Ir a crear mi video'},
  {tipo:'colorear',hash:'colorear',icon:'🖍️',title:'Descarga tus libros para colorear',text:'Elige un libro, escribe el nombre y toca «Descargar libro PDF». Puedes descargar hasta 5 libros.',go:'Ir a los libros para colorear'},
  {tipo:'cuento',hash:'cuentos',icon:'📖',title:'Descarga tu cuento personalizado',text:'Escribe el nombre, elige un cuento y toca «Descargar cuento PDF».',go:'Ir a mi cuento'}
];
const rutaKey=()=>'aldea-ruta-'+(cuenta()?.state?.().destello?.inicio||'');
const rutaGet=()=>store.get(rutaKey())||{};
function markRuta(tipo){const r=rutaGet();r[tipo]=1;store.set(rutaKey(),r);}
function rutaNext(){const r=rutaGet();return RUTA.findIndex(s=>!r[s.tipo]);}
let rutaDlg=null;
function showRuta(){
  const c=cuenta();if(!c?.destelloActive?.()||c.hasPass?.()||isCreator())return;
  const r=rutaGet(),i=rutaNext();
  if(i<0&&r.fin)return;
  if(!rutaDlg){rutaDlg=document.createElement('dialog');rutaDlg.className='ap-gate ap-ruta-dlg';rutaDlg.setAttribute('aria-labelledby','ap-ruta-title');document.body.append(rutaDlg);
    rutaDlg.addEventListener('click',e=>{if(e.target===rutaDlg||e.target.closest('.ap-gate-close,[data-ruta-stay]'))rutaDlg.close();else if(e.target.closest('a[href^="#"]'))rutaDlg.close();});}
  const steps=RUTA.map((s,k)=>`<li class="${r[s.tipo]?'done':k===i?'now':''}">${s.icon} ${esc(s.title.replace(/^(Crea y descarga|Descarga) /,'').replace(/^tu |^tus /,''))}</li>`).join('')+`<li class="${i<0?'now':''}">🔴 Santa en vivo</li>`;
  if(i<0){
    r.fin=1;store.set(rutaKey(),r);
    rutaDlg.innerHTML=`<button type="button" class="ap-gate-close" aria-label="Cerrar">×</button><span class="paywall-lock" aria-hidden="true">🎉</span><p class="eyebrow">PASE DESTELLO</p><h2 id="ap-ruta-title">¡Felicidades!</h2><ol class="ap-ruta-steps">${steps}</ol><p>Ya tienes tus descargas. Ahora disfruta <strong>todas las funciones en vivo</strong>: Santa en vivo, nombres, fotos, el portal mágico y más. Te quedan <strong>${esc(leftTxt(c.destelloLeft()))}</strong> de tu pase.</p><div class="paywall-actions"><a class="button gold" href="#en-vivo">🔴 Ir a Santa en vivo</a></div>`;
  }else{
    const s=RUTA[i],prev=i>0?RUTA[i-1]:null,first=!Object.keys(r).length;
    rutaDlg.innerHTML=`<button type="button" class="ap-gate-close" aria-label="Cerrar">×</button><span class="paywall-lock" aria-hidden="true">${s.icon}</span><p class="eyebrow">${first?'¡TU PASE DESTELLO ESTÁ ACTIVO!':'¡LISTO!'} · PASO ${i+1} DE 3</p><h2 id="ap-ruta-title">${esc(s.title)}</h2><ol class="ap-ruta-steps">${steps}</ol><p>${esc(s.text)}</p><div class="paywall-actions"><a class="button gold" href="#${s.hash}">${esc(s.go)}</a>${prev?`<a class="button outline small" href="#${prev.hash}">Descargar otro${prev.tipo==='video'?' video':' libro'}</a>`:''}</div><p class="fine">Al terminar las descargas te llevamos a Santa en vivo. Tu pase dura 24 horas.</p>`;
  }
  renderRutaBar();
  for(const d of document.querySelectorAll('dialog[open]'))if(d!==rutaDlg)d.close();
  if(!rutaDlg.open)rutaDlg.showModal();rutaDlg.querySelector('a.button')?.focus();
}
function leftTxt(ms){const m=Math.ceil(ms/60000),h=Math.floor(m/60);return h?`${h} h ${String(m%60).padStart(2,'0')} min`:`${m} min`;}
function renderRutaBar(){
  let bar=$('#ap-ruta');const c=cuenta();
  const on=c?.destelloActive?.()&&!c.hasPass?.()&&!isCreator();const i=on?rutaNext():-1;
  if(!on||(i<0&&rutaGet().fin)){bar?.remove();return;}
  if(!bar){bar=document.createElement('a');bar.id='ap-ruta';bar.className='ap-ruta-bar';document.body.append(bar);bar.addEventListener('click',e=>{if(rutaNext()<0){e.preventDefault();showRuta();}});}
  if(i<0){bar.href='#en-vivo';bar.innerHTML='<strong>⚡ Pase Destello</strong><span>🎉 ¡Listo! Ir a Santa en vivo →</span>';return;}
  const s=RUTA[i];bar.href='#'+s.hash;bar.innerHTML=`<strong>⚡ Pase Destello · paso ${i+1} de 3</strong><span>${s.icon} ${esc(s.title)} →</span>`;
}
window.addEventListener('aldea:cuenta',()=>setTimeout(renderRutaBar,0));
setInterval(renderRutaBar,60000);

document.addEventListener('click',e=>{const b=e.target.closest('[data-pagar]');if(!b)return;e.preventDefault();openPay(b.dataset.pagar);});

function renderAccessList(){
  const list=$('#ap-access-list');if(!list)return;
  list.innerHTML=access.features.length?Object.entries(FEATURES).map(([f,name])=>`<li class="${access.features.includes(f)?'on':''}">${access.features.includes(f)?'✓ Activado con tu código:':'🔒 No incluido en tu código:'} ${esc(name)}</li>`).join(''):'';
  $('#ap-logout').hidden=!access.features.length&&!access.creator;
  if(access.admin){$('#ap-plans').textContent='🔓 Administrador: acceso total en este dispositivo.';return;}
  $('#ap-plans').textContent=access.plans?.length?`Código activado en este dispositivo: ${access.plans.join(' · ')}`:'';
}
function buildPackages(){
  const root=$('#paquetes');if(!root)return;
  root.innerHTML=`<div class="wrap"><div class="section-heading"><div><p class="eyebrow">PASES DE LA ALDEA</p><h2 id="ap-heading">Elige tu pase.<br><em>Descarga tu magia.</em></h2></div><p>Paga con Yape, Plin, Binance, PayPal, Airtm o Takenos. Entras con tu correo y funciona en todos tus dispositivos.</p></div>
<a class="ap-free" href="#gratis"><span>🎁 GRATIS SIEMPRE</span><strong>Buzón de cartas a Santa, 25 tarjetas de Navidad, el juego de regalos y el quiz</strong><small>Al registrarte con tu correo: 5 horas para probar toda la aldea, 1 libro para colorear y 1 cuento gratis →</small></a>
<h3 class="ap-step">1. ¿Desde dónde pagas?</h3><div class="ap-flags" role="radiogroup" aria-label="País o región de pago">${COUNTRIES.map(c=>`<button type="button" role="radio" data-country="${c.id}" aria-checked="false"><span class="ap-flag" aria-hidden="true">${c.flag}</span>${esc(c.name)}</button>`).join('')}</div><p class="fine" id="ap-currency" aria-live="polite"></p>
<h3 class="ap-step">2. Tu pase</h3><div class="ap-packages ap-packages-three">
<article class="ap-card ap-destello"><span class="ap-badge">⚡ Al instante</span><h4>${esc(DESTELLO.name)}</h4><p class="ap-price" id="ap-destello-price"></p><p class="ap-was fine" id="ap-destello-alt"></p><ul class="ap-includes">${DESTELLO_INCLUDES.map(t=>`<li>✓ ${esc(t)}</li>`).join('')}</ul><p class="fine">Dura 24 horas desde que lo activas.</p><button type="button" class="button gold" data-pagar="destello">Pagar Pase Destello</button></article>
<article class="ap-card ap-packcard"><span class="ap-badge">🖍️ Para siempre</span><h4>${esc(PACK.name)}</h4><p class="ap-price" id="ap-pack-price"></p><p class="ap-was fine" id="ap-pack-alt"></p><ul class="ap-includes">${PACK_INCLUDES.map(t=>`<li>✓ ${esc(t)}</li>`).join('')}</ul><p class="fine">Pago único.</p><button type="button" class="button gold" data-pagar="pack">Comprar los 30 libros</button></article>
<article class="ap-card ap-pass selected"><span class="ap-badge">⭐ Más elegido</span><h4>${esc(PASS.name)}</h4><p class="ap-price" id="ap-pass-price"></p><p class="ap-was fine" id="ap-pass-alt"></p><ul class="ap-includes">${PASS_INCLUDES.map(t=>`<li>✓ ${esc(t)}</li>`).join('')}</ul><p class="fine">Pago único por 12 meses. No se cobra solo al terminar.</p><button type="button" class="button" data-pagar="anual">Quiero mi Pase Mágico</button></article></div>
<p class="ap-more-wrap"><a class="ap-more" href="#catalogo">¿Quieres un video personalizado hecho por nosotros, con su nombre y su foto? Mira los videos de ejemplo →</a></p>
<div class="ap-bottom"><div class="panel ap-unlock" id="ap-unlock"><h3 class="ap-step">3. Entra con tu correo</h3><div id="ac-panel" class="ac-panel"></div><details class="ap-old-code"><summary>¿Tienes un código (compra o pase de regalo)?</summary><form id="ap-code-form" class="ap-code-form"><input id="ap-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30" placeholder="Tu código" aria-label="Código de acceso"><button type="submit" class="button">Activar</button></form><p id="ap-code-status" class="fine" role="status"></p><ul class="ap-access" id="ap-access-list"></ul><p class="fine" id="ap-plans"></p><button type="button" class="button outline small" id="ap-logout" hidden>Quitar el código de este dispositivo</button></details></div></div></div>`;
  root.querySelector('.wrap').append(shareBar({heading:'Comparte La aldea mágica con tu familia',text:'🎅 Mira La aldea mágica: videos de Santa con su nombre, cuentos, tarjetas, quiz navideño y Santa en vivo.'}));
  const flags=root.querySelector('.ap-flags');
  flags.addEventListener('click',e=>{const b=e.target.closest('[data-country]');if(b)setCountry(b.dataset.country);});
  flags.addEventListener('keydown',e=>{const keys={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1};if(!keys[e.key])return;e.preventDefault();const i=COUNTRIES.findIndex(c=>c.id===countryId),next=COUNTRIES[(i+keys[e.key]+COUNTRIES.length)%COUNTRIES.length];setCountry(next.id);flags.querySelector(`[data-country="${next.id}"]`).focus();});
  $('#ap-code-form').addEventListener('submit',async e=>{e.preventDefault();const r=await redeem($('#ap-code').value);$('#ap-code-status').textContent=r.message;if(r.ok){$('#ap-code').value='';toast(r.message);}});
  $('#ap-logout').addEventListener('click',()=>{clearAccess();$('#ap-code-status').textContent='Quitamos el código de este dispositivo.';});
  renderFlags();renderPrices();
}

/* Compartir tarjetas, certificado y la web */
function addShareBars(){
  const spots=[
    ['.download-actions[data-output="certificate"]',{heading:'Comparte tu certificado',text:'🏅 ¡Gané mi certificado navideño en El gran reto de La aldea mágica! Juega aquí:',hash:'#juegos',shareKey:'certificate'}],
    ['.download-actions[data-output="card"]',{heading:'Envía tu tarjeta a amigos y familiares',text:'🎄 Te comparto una tarjeta de Navidad de La aldea mágica. Crea la tuya aquí:',hash:'#tarjetas',shareKey:'card'}],
    ['#tarjeta-navidad [data-video-sharing="nc"]',{heading:'Comparte tu tarjeta de Navidad',text:'❄ Mira mi tarjeta de Navidad con cuenta regresiva de La aldea mágica:',hash:'#tarjeta-navidad'}],
    ['footer .footer-signature',{heading:'Comparte la aplicación',text:'🎅 Mira La aldea mágica: videos de Santa con su nombre, cuentos, tarjetas, quiz navideño y Santa en vivo.'}]
  ];
  for(const [sel,opts] of spots){const anchor=$(sel);if(anchor&&!anchor.parentElement.querySelector('.ap-share'))anchor.after(shareBar(opts));}
}

/* Windows no dibuja banderas con emojis: cargamos solo esos símbolos de Noto Color Emoji. */
/* Solo en Windows (los celulares ya muestran banderas) y solo al abrir pestañas con banderas. */
let flagFontLink=null;
function flagFont(){
  if(flagFontLink||!/Windows/i.test(navigator.userAgent))return;
  flagFontLink=document.createElement('link');flagFontLink.rel='stylesheet';flagFontLink.href='https://fonts.googleapis.com/css2?family=Noto+Color+Emoji&display=swap&text='+encodeURIComponent(COUNTRIES.map(c=>c.flag).join(''));document.head.append(flagFontLink);
}
(window.ALDEA_WHEN_SHOWN||((i,f)=>f()))(['paquetes','pedido','catalogo','buzon'],flagFont);

/* Cuando cambia la cuenta (entrar, salir, pase activado), aldea-cuenta.js avisa con «aldea:cuenta». */
/* Al entrar con la cuenta: se traen sus códigos (una vez por correo). */
let syncedEmail='';
window.addEventListener('aldea:cuenta',e=>{const m=e.detail?.email||'';if(m===syncedEmail)return;syncedEmail=m;if(m)(verifying||Promise.resolve()).catch(()=>{}).then(()=>verifySaved());});
window.addEventListener('aldea:cuenta',()=>{refreshLocks();if(payDlg?.open)renderPayDialog();refreshWaLinks();window.dispatchEvent(new CustomEvent('aldea:access',{detail:access}));setTimeout(retryPending,0);});

window.ALDEA_PAY={PACK,packPrice,COUNTRIES,PASS,DESTELLO,TYPES,EJEMPLOS_URL,country,setCountry,currency,fmt,passPrice,destelloPrice,openPay,payName,whatsappUrl,waMessage,refreshWaLinks,renderMethods,hasAccess,isCreator,unlocked,openGate,lookup,redeem,clearAccess,toast,copy,shareBar};

/* Enlace de un pase de regalo: ?pase=CODIGO (Panel del creador → 🎁 Pases Mágicos de regalo). Lo activa y se borra de la barra. */
(async()=>{
  const params=new URLSearchParams(location.search),code=params.get('pase');if(!code)return;
  params.delete('pase');history.replaceState(null,'',location.pathname+(params.toString()?'?'+params:'')+location.hash);
  const r=await redeem(code);const conCuenta=!!window.ALDEA_CUENTA?.state?.().email;
  toast(r.ok?(conCuenta?'🎁 ¡Tu Pase Mágico de regalo ya está activo y guardado en tu cuenta!':'🎁 ¡Tu Pase Mágico ya está activo! Toca «Entrar» con tu correo para guardarlo en tu cuenta y usarlo en cualquier dispositivo.'):r.message);
})();
/* Enlace secreto de creador: ?creador=TOKEN (se borra de la barra de direcciones). */
(async()=>{
  const params=new URLSearchParams(location.search),token=params.get('creador');if(!token)return;
  params.delete('creador');history.replaceState(null,'',location.pathname+(params.toString()?'?'+params:'')+location.hash);
  const r=await lookup(token);
  if(r.entry?.creator){grant(r.entry,r.code);toast('Modo creador activado en este dispositivo.');location.hash='creador';}
  else toast('El enlace de creador no es válido.');
})();

buildPackages();addShareBars();refreshLocks();
/* La cuenta y el pase se comprueban con el servidor unos segundos después de abrir: se revisa otra vez la marca. */
[1500,4000,9000].forEach(t=>setTimeout(refreshLocks,t));
window.addEventListener('aldea:country',()=>{renderFlags();renderPrices();if(payDlg?.open)renderPayDialog();refreshWaLinks();});
window.addEventListener('aldea:kid-name',refreshWaLinks);
refreshWaLinks();
/* Otra pestaña cambió los códigos o la sesión de /admin: se vuelve a confirmar con el servidor. */
window.addEventListener('storage',e=>{if(e.key==='aldea-access'||e.key==='aldea-admin')verifySaved();});
/* Al abrir la web (cuando aldea-db.js ya cargó): Supabase confirma los códigos guardados y la sesión de /admin. */
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>verifySaved());else setTimeout(verifySaved,0);
})();
