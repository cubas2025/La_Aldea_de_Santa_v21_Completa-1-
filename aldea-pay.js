(() => {
'use strict';
/* Paquetes, países, métodos de pago, códigos de acceso y botones para compartir. */
/* Tus datos de cobro y contacto están en pagos-config.js. */
const CFG=window.ALDEA_CONTACTO||{};
const WA_NUMBER=CFG.whatsapp||'', EMAIL=CFG.correoPagos||'', YAPE=CFG.yape||'', HOLDER=CFG.titular||'';
const PAYPAL_URL='https://www.paypal.com/myaccount/transfer/homepage/pay';
const EJEMPLOS_URL=CFG.ejemplosUrl||'';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const siteUrl=(hash='')=>location.origin+location.pathname+hash;

const COUNTRIES=[
  ['pe','🇵🇪','Perú','PEN','yape'],['ve','🇻🇪','Venezuela','USD','crypto'],['us','🇺🇸','EE. UU.','USD','paypal'],
  ['es','🇪🇸','Europa / España','USD','paypal'],['mx','🇲🇽','México','USD','crypto'],['co','🇨🇴','Colombia','USD','crypto'],
  ['ar','🇦🇷','Argentina','USD','crypto'],['cl','🇨🇱','Chile','USD','crypto'],['br','🇧🇷','Brasil','USD','crypto'],
  ['bo','🇧🇴','Bolivia','USD','crypto'],['ec','🇪🇨','Ecuador','USD','crypto'],['otros','🌐','Otros países','USD','paypal']
].map(([id,flag,name,currency,pay])=>({id,flag,name,currency,pay}));
const EURO_REGIONS=['ES','FR','DE','IT','PT','NL','BE','AT','IE','FI','GR','LU'];

/* Pase Mágico Anual: toda la aldea por 12 meses. */
const PASS={name:'Pase Mágico Anual',pen:19.90,usd:5.99,months:12};
const PASS_INCLUDES=['Descargar y compartir todos tus videos de Santa','Santa en vivo, sin límite de tiempo','El gran reto de aprender: quiz y certificado','30 cuentos con su nombre para leer, escuchar y descargar','30 libros para colorear en PDF','Tarjetas mágicas, invitaciones, tarjetas con QR y editor de videos','Funciona en todos tus dispositivos: entras con tu correo'];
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
  9:{plan:'Creador de La aldea de Santa',features:ALL,creator:true}
};
/* Descargar y compartir pide el Pase Mágico (o un código antiguo que incluya esa función).
   Ver y probar lo controla aldea-cuenta.js (2 horas de prueba al registrarse con el correo). */
const GATES=[
  ['videos','#pt-export,[data-video-sharing="pt"] button,#lv-export,#lv-image,#sl-video,#sl-png,#sl-pdf,#sl-share-image,#sl-share-video,#ed-download,[data-video-sharing="lv"] button,[data-video-sharing="sl"] button,[data-video-sharing="ed"] button,#ninos-buenos [data-act="share"],#ninos-buenos [data-act="download"],[data-download="qr"],[data-pdf="qr"],[data-share="qr"]'],
  ['tarjetas','[data-download="card"],[data-pdf="card"],[data-share="card"],[data-download="invite"],[data-pdf="invite"],[data-share="invite"]'],
  ['colorear','#color-download'],
  ['cuentos','#story-stage button']
];
const GATE_TEXT={
  videos:'Puedes crear y ver tu video. Para descargarlo o compartirlo, activa el Pase Mágico Anual o gana la descarga jugando el reto.',
  cuentos:'Para descargar o imprimir los cuentos necesitas el Pase Mágico Anual.',
  tarjetas:'Para descargar o enviar tus tarjetas necesitas el Pase Mágico Anual.',
  colorear:'Para descargar los 30 libros para colorear en PDF necesitas el Pase Mágico Anual.'
};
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
const fmt=(n,cur=currency())=>cur==='PEN'?`S/ ${n.toFixed(2)}`:`US$ ${n.toFixed(2)}`;
const passPrice=(cur=currency())=>cur==='PEN'?PASS.pen:PASS.usd;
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
  general:'¡Hola, La aldea de Santa! 🎅 Quiero información.',
  ejemplos:'¡Hola, La aldea de Santa! 🎅 Quiero ver los videos de ejemplo y sus precios.',
  pedido:'¡Hola, La aldea de Santa! 🎅 Quiero pedir un video personalizado.',
  codigo:'¡Hola, La aldea de Santa! 🎅 Quiero el Pase Mágico Anual.',
  quiz:'¡Hola, Santa! 🎅 Completé el gran reto navideño de La aldea de Santa.',
  pago:'¡Hola, La aldea de Santa! Ya hice mi pago 🎅'
};
function waMessage(kind='general',paid=false){
  const c=country(),name=childName(),mail=account().email;
  if(kind!=='codigo'&&kind!=='pago')return [WA_INTRO[kind]||WA_INTRO.general,'',`País: ${c.flag} ${c.name}`,name?`Nombre del niño/a: ${name}`:''].filter(Boolean).join('\n');
  return [WA_INTRO[kind],'',
    `Plan: ${PASS.name} (12 meses)`,
    `${paid?'Monto pagado':'Monto'}: ${fmt(passPrice())}`,
    `País: ${c.flag} ${c.name} · pago con ${payName(c)}`,
    `Correo para activar mi pase: ${mail||'(lo escribo aquí)'}`].join('\n');
}
function refreshWaLinks(){for(const a of document.querySelectorAll('a[data-wa]'))a.href=whatsappUrl(waMessage(a.dataset.wa,a.dataset.wa==='pago'));}
/* Se recalcula justo antes de abrir (clic, toque largo o teclado) para usar siempre los datos actuales. */
for(const ev of ['pointerdown','focusin','click'])document.addEventListener(ev,e=>{const a=e.target.closest?.('a[data-wa]');if(a)a.href=whatsappUrl(waMessage(a.dataset.wa,a.dataset.wa==='pago'));},true);

/* Accesos */
const EMPTY=()=>({features:[],plans:[],creator:false});
let access=store.get('aldea-access');if(!access||!Array.isArray(access.features))access=EMPTY();
/* Si en este dispositivo hay una sesión abierta del panel /admin, el administrador tiene acceso total sin códigos. */
const adminSession=()=>{try{const s=JSON.parse(localStorage.getItem('aldea-admin')||'null');return !!(s&&(s.access_token||s.currentSession?.access_token));}catch{return false;}};
if(adminSession()&&!access.creator){access={features:[...ALL],plans:[...new Set([...(access.plans||[]),'Administrador de La aldea de Santa'])],creator:true,admin:true};store.set('aldea-access',access);}
/* Con la cuenta (correo): pase activo o creador = acceso total. Ver aldea-cuenta.js. */
const passActive=()=>!!window.ALDEA_CUENTA?.hasPass?.();
const isCreator=()=>!!access.creator||!!window.ALDEA_CUENTA?.isAdmin?.();
/* Descargas liberadas con el reto del quiz (8 de 10): valen 15 minutos para esa función. */
const tempUnlock={};
const tempOk=f=>(tempUnlock[f]||0)>Date.now();
const hasAccess=f=>isCreator()||passActive()||access.features.includes(f)||tempOk(f);
const unlocked=()=>isCreator()||passActive()||access.features.length>0;
async function fingerprint(code){
  const cfg=window.ALDEA_CODES,enc=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(cfg.salt),iterations:cfg.iterations},key,64);
  return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
/* Valida un código: primero la lista guardada en la web (incluye el de creador) y luego Supabase,
   donde cada código tiene límite de dispositivos y se puede desactivar desde /admin.
   verifyOnly: no gasta usos en Supabase (para el panel del creador). */
async function lookup(raw,{verifyOnly=false}={}){
  const code=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!code)return {error:'Escribe tu código de acceso.'};
  const db=window.ALDEA_DB;let entry=null;
  if(window.crypto?.subtle&&window.ALDEA_CODES){
    const t=window.ALDEA_CODES.map[await fingerprint(code)];
    if(t===9||(t&&(!db?.configured||db.staticCodes)))entry=TYPES[t];
  }else if(!db?.configured)return {error:'Abre la web con https para activar tu código.'};
  if(!entry&&db?.configured&&!verifyOnly&&/^[A-Z0-9]{6,12}$/.test(code)){
    try{const t=await db.redeemCode(code);if(t)entry=TYPES[t];}catch(err){return {error:err.message};}
  }
  return entry?{entry}:{error:verifyOnly&&db?.configured?'No está en la lista guardada en la web. Los códigos de Supabase se revisan en el panel /admin.':'Ese código no es válido o ya se usó en el máximo de dispositivos. Revisa que esté bien escrito (6 letras y números) o escríbenos por WhatsApp.'};
}
function grant(entry){
  access={features:[...new Set([...access.features,...entry.features])],plans:[...new Set([...(access.plans||[]),entry.plan])],creator:access.creator||!!entry.creator};
  store.set('aldea-access',access);refreshLocks();window.dispatchEvent(new CustomEvent('aldea:access',{detail:access}));
}
async function redeem(raw){
  const r=await lookup(raw);if(r.error)return {ok:false,message:r.error};
  grant(r.entry);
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
    const copied=await copy(`${text} ${url} #cubas.ai #laaldeadesanta`);
    const fileButton=shareKey&&document.querySelector(`[data-share="${shareKey}"]`);
    if(fileButton&&!fileButton.closest('[hidden]')){fileButton.click();toast(copied?'Elige TikTok o Instagram. El texto con el enlace ya está copiado para pegarlo.':'Elige TikTok o Instagram en el menú de tu celular.');return;}
    if(navigator.share){try{await navigator.share({title:'La aldea de Santa',text,url});return;}catch(err){if(err.name==='AbortError')return;}}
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
    return {feature,el:hit};
  }
  return null;
}
let gateDialog=null,pending=null,bypass=false;
function buildGate(){
  gateDialog=document.createElement('dialog');gateDialog.className='ap-gate';gateDialog.setAttribute('aria-labelledby','ap-gate-title');
  gateDialog.innerHTML=`<button type="button" class="ap-gate-close" aria-label="Cerrar">×</button><span class="paywall-lock" aria-hidden="true">✨</span><p class="eyebrow">PASE MÁGICO ANUAL</p><h2 id="ap-gate-title">Toda la aldea por 12 meses</h2><p id="ap-gate-text"></p><p class="ap-gate-price" id="ap-gate-price"></p>
<div class="ap-quiz-unlock" data-quiz-box><p><strong>🎯 ¿Sin pase? Gana tu descarga jugando.</strong> Responde 10 preguntas: con 8 aciertos o más se libera.</p><button type="button" class="button green" data-quiz>Jugar el reto y descargar</button></div>
<div class="paywall-actions"><button type="button" class="button" data-login>Ya pagué: entrar con mi correo</button><a class="button gold" href="#paquetes" data-close>Ver el Pase Mágico y pagar</a></div>
<details class="ap-old-code"><summary>¿Tienes un código de acceso antiguo?</summary><form class="paywall-form" id="ap-gate-form"><label>Código de 6 caracteres<input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30" placeholder="Ej. K7Q2M9"></label><button type="submit" class="button">Activar</button></form></details><p class="paywall-status fine" id="ap-gate-status" role="status"></p>
<p class="fine">Gratis siempre: buzón de cartas a Santa, las 25 tarjetas de Navidad y el juego de regalos.</p>`;
  document.body.append(gateDialog);
  gateDialog.querySelector('.ap-gate-close').addEventListener('click',()=>gateDialog.close());
  gateDialog.querySelector('[data-close]').addEventListener('click',()=>gateDialog.close());
  gateDialog.querySelector('[data-login]').addEventListener('click',()=>{gateDialog.close();window.ALDEA_CUENTA?.open();});
  gateDialog.querySelector('[data-quiz]').addEventListener('click',()=>{
    const p=pending;if(!p?.feature||!window.ALDEA_RANKING)return;gateDialog.close();
    window.ALDEA_RANKING.playForDownload(()=>{
      tempUnlock[p.feature]=Date.now()+15*60000;pending=null;refreshLocks();
      toast('¡Descarga liberada! Tienes 15 minutos para descargar y compartir.');
      if(p.el&&document.contains(p.el)){bypass=true;try{p.el.click();}finally{bypass=false;}}
    });
  });
  gateDialog.addEventListener('click',e=>{if(e.target===gateDialog)gateDialog.close();});
  gateDialog.querySelector('form').addEventListener('submit',async e=>{
    e.preventDefault();const status=$('#ap-gate-status'),btn=e.target.querySelector('button');btn.disabled=true;status.textContent='Comprobando…';
    const r=await redeem(e.target.code.value);btn.disabled=false;
    if(!r.ok){status.textContent=r.message;return;}
    if(pending?.feature&&!hasAccess(pending.feature)){status.textContent=`Tu código se activó, pero no incluye: ${FEATURES[pending.feature].toLowerCase()}. Para tener todo, activa el Pase Mágico Anual.`;return;}
    toast(r.message);gateDialog.close();e.target.code.value='';
    const target=pending?.el;pending=null;
    if(target&&document.contains(target)){bypass=true;try{target.click();}finally{bypass=false;}}
  });
}
/* feature: una de GATE_TEXT, o null con un texto propio (lo usa aldea-cuenta.js). */
function openGate(feature,el,text){
  if(!gateDialog)buildGate();pending={feature,el};
  $('#ap-gate-text').textContent=text||GATE_TEXT[feature]||'';$('#ap-gate-status').textContent='';
  gateDialog.querySelector('[data-quiz-box]').hidden=!feature||!window.ALDEA_RANKING;
  $('#ap-gate-price').textContent=`${fmt(passPrice())} por 12 meses${currency()==='PEN'?` · Internacional: ${fmt(PASS.usd,'USD')}`:` · En Perú: ${fmt(PASS.pen,'PEN')}`}`;
  if(!gateDialog.open)gateDialog.showModal();gateDialog.querySelector('[data-login]').focus();
}
document.addEventListener('click',e=>{
  if(bypass)return;const g=gateFor(e.target);if(!g||hasAccess(g.feature))return;
  e.preventDefault();e.stopImmediatePropagation();openGate(g.feature,g.el);
},true);
/* Sin código: los videos no muestran el menú de descarga del navegador y no se pueden guardar con clic derecho. */
const PROTECTED='#lista-buenos,#buenos,#ninos-buenos,#editor,#cuentos,#colorear,#tarjetas,#cumpleanos,#tarjeta-qr';
document.addEventListener('contextmenu',e=>{if(unlocked())return;if(e.target.closest('video,canvas,img')&&e.target.closest(PROTECTED))e.preventDefault();});
function protectMedia(){
  const open=unlocked();
  for(const v of $$(`${PROTECTED.split(',').map(s=>s+' video').join(',')}`)){
    if(open){v.removeAttribute('controlslist');v.disablePictureInPicture=false;}else{v.setAttribute('controlslist','nodownload noplaybackrate');v.disablePictureInPicture=true;}
  }
}
function refreshLocks(){
  document.body.classList.toggle('ap-unlocked',unlocked());
  document.body.classList.toggle('ap-creator',isCreator());
  for(const a of $$('.magic-links a, .site-header nav a'))a.classList.toggle('ap-free-link',['#buzon','#tarjeta-navidad','#juego-santa'].includes(a.hash));
  protectMedia();renderAccessList();
  window.dispatchEvent(new CustomEvent('aldea:creator',{detail:{creator:isCreator()}}));
}
new MutationObserver(()=>protectMedia()).observe(document.querySelector('main')||document.body,{subtree:true,childList:true});

/* Sección «Pase Mágico Anual» */
function renderFlags(){
  for(const b of $$('[data-country]')){const on=b.dataset.country===countryId;b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1;}
  const c=country();const note=$('#ap-currency');if(note)note.textContent=`${c.flag} ${c.name}: precio en ${c.currency==='PEN'?'soles (S/)':'dólares (US$)'} · pago con ${payName(c)}`;
}
function renderPrices(){
  const p=$('#ap-pass-price');if(p)p.textContent=fmt(passPrice());
  const alt=$('#ap-pass-alt');if(alt)alt.textContent=currency()==='PEN'?`Desde otros países: ${fmt(PASS.usd,'USD')}`:`En Perú: ${fmt(PASS.pen,'PEN')}`;
}
function payEmail(){return (($('#ap-email')?.value)||account().email||'').trim();}
function receiptText(){
  const c=country(),mail=payEmail();
  return ['¡Hola, La aldea de Santa! Ya hice mi pago 🎅','',`Plan: ${PASS.name} (12 meses)`,`Monto pagado: ${fmt(passPrice())}`,`Método de pago: ${payName(c)}`,`País: ${c.flag} ${c.name}`,`Correo para activar mi pase: ${mail||'(lo escribo aquí)'}`,'','Adjunto mi comprobante. ¿Me activan el pase?'].join('\n');
}
function renderPay(){
  const box=$('#ap-summary');if(!box)return;
  box.innerHTML=`<div><span>Plan</span><strong>${esc(PASS.name)}</strong></div><div><span>Duración</span><strong>12 meses desde la activación</strong></div><div class="ap-total"><span>Total a pagar</span><strong>${esc(fmt(passPrice()))}</strong></div>`;
  renderMethods($('#ap-methods'));
  $('#ap-wa').href=whatsappUrl(receiptText());
}
function renderAccessList(){
  const list=$('#ap-access-list');if(!list)return;
  list.innerHTML=access.features.length?Object.entries(FEATURES).map(([f,name])=>`<li class="${access.features.includes(f)?'on':''}">${access.features.includes(f)?'✓ Activado con tu código:':'🔒 No incluido en tu código:'} ${esc(name)}</li>`).join(''):'';
  $('#ap-logout').hidden=!access.features.length&&!access.creator;
  if(access.admin){$('#ap-plans').textContent='🔓 Administrador: acceso total en este dispositivo.';return;}
  $('#ap-plans').textContent=access.plans?.length?`Código activado en este dispositivo: ${access.plans.join(' · ')}`:'';
}
function buildPackages(){
  const root=$('#paquetes');if(!root)return;
  root.innerHTML=`<div class="wrap"><div class="section-heading"><div><p class="eyebrow">PASE MÁGICO ANUAL</p><h2 id="ap-heading">Toda la aldea.<br><em>Todo el año.</em></h2></div><p>Un solo pago y disfrutas de La aldea de Santa durante 12 meses, en todos tus dispositivos. Entras con tu correo.</p></div>
<a class="ap-free" href="#gratis"><span>🎁 GRATIS SIEMPRE</span><strong>Buzón de cartas a Santa, 25 tarjetas de Navidad y el juego de regalos</strong><small>Y al registrarte con tu correo, tienes 2 horas para probar toda la aldea →</small></a>
<h3 class="ap-step">1. ¿Desde dónde pagas?</h3><div class="ap-flags" role="radiogroup" aria-label="País o región de pago">${COUNTRIES.map(c=>`<button type="button" role="radio" data-country="${c.id}" aria-checked="false"><span class="ap-flag" aria-hidden="true">${c.flag}</span>${esc(c.name)}</button>`).join('')}</div><p class="fine" id="ap-currency" aria-live="polite"></p>
<h3 class="ap-step">2. Tu Pase Mágico</h3><div class="ap-packages ap-packages-one"><article class="ap-card ap-pass selected"><span class="ap-badge">⭐ Más elegido</span><h4>${esc(PASS.name)}</h4><p class="ap-price" id="ap-pass-price"></p><p class="ap-was fine" id="ap-pass-alt"></p><ul class="ap-includes">${PASS_INCLUDES.map(t=>`<li>✓ ${esc(t)}</li>`).join('')}</ul><p class="fine">Pago único por 12 meses. No se cobra solo al terminar.</p><a class="button" href="#ap-pay" id="ap-go-pay">Quiero mi Pase Mágico</a></article></div>
<p class="ap-more-wrap"><a class="ap-more" href="#catalogo">¿Quieres un video personalizado hecho por nosotros, con su nombre y su foto? Mira los videos de ejemplo →</a></p>
<div class="ap-bottom"><div class="panel ap-pay" id="ap-pay"><h3 class="ap-step">3. Paga y envía tu comprobante</h3><div class="ap-summary" id="ap-summary" aria-live="polite"></div><label>Tu correo electrónico<input id="ap-email" type="email" maxlength="120" autocomplete="email" inputmode="email" placeholder="Con este correo entrarás a la aldea"></label><div class="ap-methods" id="ap-methods"></div><a class="button green ap-wa" id="ap-wa" href="#" target="_blank" rel="noopener noreferrer">${icons.wa}<span>Enviar comprobante por WhatsApp</span></a><p class="fine">Se abre WhatsApp con el plan, el monto y tu correo. Adjunta la captura de tu pago: activamos tu pase en ese correo y te avisamos.</p></div>
<div class="panel ap-unlock" id="ap-unlock"><h3 class="ap-step">4. Entra con tu correo</h3><div id="ac-panel" class="ac-panel"></div><details class="ap-old-code"><summary>¿Compraste antes y tienes un código de 6 caracteres?</summary><form id="ap-code-form" class="ap-code-form"><input id="ap-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30" placeholder="Tu código" aria-label="Código de acceso"><button type="submit" class="button">Activar</button></form><p id="ap-code-status" class="fine" role="status"></p><ul class="ap-access" id="ap-access-list"></ul><p class="fine" id="ap-plans"></p><button type="button" class="button outline small" id="ap-logout" hidden>Quitar el código de este dispositivo</button></details></div></div></div>`;
  root.querySelector('.wrap').append(shareBar({heading:'Comparte La aldea de Santa con tu familia',text:'🎅 Mira La aldea de Santa: videos de Santa con su nombre, cuentos, tarjetas, quiz navideño y Santa en vivo.'}));
  const flags=root.querySelector('.ap-flags');
  flags.addEventListener('click',e=>{const b=e.target.closest('[data-country]');if(b)setCountry(b.dataset.country);});
  flags.addEventListener('keydown',e=>{const keys={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1};if(!keys[e.key])return;e.preventDefault();const i=COUNTRIES.findIndex(c=>c.id===countryId),next=COUNTRIES[(i+keys[e.key]+COUNTRIES.length)%COUNTRIES.length];setCountry(next.id);flags.querySelector(`[data-country="${next.id}"]`).focus();});
  $('#ap-go-pay').addEventListener('click',e=>{e.preventDefault();$('#ap-pay').scrollIntoView({behavior:'smooth',block:'start'});$('#ap-email').focus({preventScroll:true});});
  const mail=account().email;if(mail)$('#ap-email').value=mail;
  $('#ap-email').addEventListener('input',()=>{$('#ap-wa').href=whatsappUrl(receiptText());});
  $('#ap-wa').addEventListener('click',e=>{if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payEmail())){e.preventDefault();toast('Escribe tu correo: con él activamos tu Pase Mágico.');$('#ap-email').focus();return;}$('#ap-wa').href=whatsappUrl(receiptText());});
  $('#ap-code-form').addEventListener('submit',async e=>{e.preventDefault();const r=await redeem($('#ap-code').value);$('#ap-code-status').textContent=r.message;if(r.ok){$('#ap-code').value='';toast(r.message);}});
  $('#ap-logout').addEventListener('click',()=>{clearAccess();$('#ap-code-status').textContent='Quitamos el código de este dispositivo.';});
  renderFlags();renderPrices();renderPay();
}

/* Compartir tarjetas, certificado y la web */
function addShareBars(){
  const spots=[
    ['.download-actions[data-output="certificate"]',{heading:'Comparte tu certificado',text:'🏅 ¡Gané mi certificado navideño en El gran reto de La aldea de Santa! Juega aquí:',hash:'#juegos',shareKey:'certificate'}],
    ['.download-actions[data-output="card"]',{heading:'Envía tu tarjeta a amigos y familiares',text:'🎄 Te comparto una tarjeta de Navidad de La aldea de Santa. Crea la tuya aquí:',hash:'#tarjetas',shareKey:'card'}],
    ['#tarjeta-navidad [data-video-sharing="nc"]',{heading:'Comparte tu tarjeta de Navidad',text:'❄ Mira mi tarjeta de Navidad con cuenta regresiva de La aldea de Santa:',hash:'#tarjeta-navidad'}],
    ['footer .footer-signature',{heading:'Comparte la aplicación',text:'🎅 Mira La aldea de Santa: videos de Santa con su nombre, cuentos, tarjetas, quiz navideño y Santa en vivo.'}]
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
window.addEventListener('aldea:cuenta',()=>{refreshLocks();const mail=account().email,box=$('#ap-email');if(mail&&box&&!box.value){box.value=mail;renderPay();}refreshWaLinks();window.dispatchEvent(new CustomEvent('aldea:access',{detail:access}));});

window.ALDEA_PAY={COUNTRIES,PASS,TYPES,EJEMPLOS_URL,country,setCountry,currency,fmt,passPrice,payName,whatsappUrl,waMessage,refreshWaLinks,renderMethods,hasAccess,isCreator,unlocked,openGate,lookup,redeem,clearAccess,toast,copy,shareBar};

/* Enlace secreto de creador: ?creador=TOKEN (se borra de la barra de direcciones). */
(async()=>{
  const params=new URLSearchParams(location.search),token=params.get('creador');if(!token)return;
  params.delete('creador');history.replaceState(null,'',location.pathname+(params.toString()?'?'+params:'')+location.hash);
  const r=await lookup(token);
  if(r.entry?.creator){grant(r.entry);toast('Modo creador activado en este dispositivo.');location.hash='creador';}
  else toast('El enlace de creador no es válido.');
})();

buildPackages();addShareBars();refreshLocks();
window.addEventListener('aldea:country',()=>{renderFlags();renderPrices();renderPay();refreshWaLinks();});
window.addEventListener('aldea:kid-name',refreshWaLinks);
refreshWaLinks();
window.addEventListener('storage',e=>{if(e.key==='aldea-access'){access=store.get('aldea-access')||{features:[],plans:[]};refreshLocks();}});
})();
