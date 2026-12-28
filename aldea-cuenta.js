(() => {
'use strict';
/* Cuenta con correo electrónico o número de celular (como una app de suscripción):
   - El cliente entra con su correo (código por correo) o con su celular (código por SMS) (Supabase Auth).
     Su cuenta es su correo o su número con código de país (+51…).
   - Al registrarse tiene 5 horas para probar toda la aldea (cuenta desde su registro, guardado en Supabase).
   - Pase Destello (S/ 2 · US$ 1.50): 24 horas de todo + 5 videos, 5 libros para colorear y 1 cuento para descargar.
     El cliente lo activa solo con el número de operación de su pago; tú lo revisas en /admin → Destello.
   - Con el Pase Mágico Anual (lo activas en /admin → Pases) tiene acceso a todo por 12 meses.
   - Los administradores tienen acceso total sin vencimiento.
   - Siempre gratis: buzón, 25 tarjetas de Navidad, el juego de regalos y el quiz (el gran reto).
     Cada video se puede crear 1 vez para verlo (descargar o compartir pide pago). «El primer destello»
     se puede crear con cualquier nombre: se descarga ganando el reto (3 descargas en total por cuenta).
   Base de datos: supabase/actualizacion-pase-magico.sql, actualizacion-pase-destello.sql y actualizacion-celular.sql */
const TRIAL_MS=5*60*60*1000;
const FREE=new Set(['inicio','ranking','magia','saludos','invitaciones','catalogo','pedido','paquetes','gratis','juego-santa','buzon','tarjeta-navidad','preguntas','creador','juegos','quiz-certificate','entrega-regalos']);
/* Se pueden abrir siempre (crear y ver); descargar lo controla aldea-pay.js. */
const LIMITED=new Set(['lista-buenos','colorear','cuentos']);
const ONE_FREE={lv:{name:'#lv-name',label:'video con nombre'},pt:{name:'#pt-name',label:'video con foto'}};

const cfg=window.ALDEA_SUPABASE||{};
const configured=/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)\/?$/i.test(cfg.url||'')&&String(cfg.anonKey||'').length>20;
const STORAGE_KEY='aldea-cuenta';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pay=()=>window.ALDEA_PAY;
const store={get(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}},del(k){try{localStorage.removeItem(k);}catch{}}};
const validEmail=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
const isPhone=id=>/^\+\d{8,15}$/.test(id||'');
/* Códigos de país para entrar con el celular. */
const DIAL=[['51','🇵🇪 Perú +51'],['52','🇲🇽 México +52'],['57','🇨🇴 Colombia +57'],['56','🇨🇱 Chile +56'],['54','🇦🇷 Argentina +54'],['593','🇪🇨 Ecuador +593'],['591','🇧🇴 Bolivia +591'],['58','🇻🇪 Venezuela +58'],['595','🇵🇾 Paraguay +595'],['598','🇺🇾 Uruguay +598'],['506','🇨🇷 Costa Rica +506'],['507','🇵🇦 Panamá +507'],['502','🇬🇹 Guatemala +502'],['503','🇸🇻 El Salvador +503'],['504','🇭🇳 Honduras +504'],['505','🇳🇮 Nicaragua +505'],['1809','🇩🇴 Rep. Dominicana +1 809'],['1','🇺🇸 EE. UU. / Canadá +1'],['34','🇪🇸 España +34'],['39','🇮🇹 Italia +39']];
const PHONE_OFF='El ingreso con celular todavía no está activo. Por ahora entra con tu correo.';

/* Estado guardado: {email, creado, admin, vence, destello, gratis, bloqueado, offset}.
   offset = hora del servidor - hora de este equipo. */
/* Del estado guardado en el equipo solo se usa el correo (para mostrarlo): pase, creador, prueba y créditos
   se toman únicamente de la respuesta del servidor (refresh → mi_acceso), que llega al abrir la web.
   Así, editar localStorage no da acceso. */
const cachedState=store.get('aldea-cuenta-estado')||{};
let st=cachedState.email?{email:String(cachedState.email)}:{};
const now=()=>Date.now()+(Number(st.offset)||0);
const isAdmin=()=>!!(st.email&&st.admin);
const hasPass=()=>!!(st.email&&(st.admin||(st.vence&&Date.parse(st.vence)>now())));
const trialLeft=()=>st.email&&st.creado?Math.max(0,Date.parse(st.creado)+TRIAL_MS-now()):0;
const destelloLeft=()=>st.email&&st.destello?.vence?Math.max(0,Date.parse(st.destello.vence)-now()):0;
const destelloActive=()=>destelloLeft()>0;
const DESTELLO_MAX={video:5,colorear:5,cuento:1};
/* Descargas que le quedan con el Pase Destello (0 si no tiene uno activo). */
const destelloCredits=tipo=>destelloActive()?Math.max(0,(DESTELLO_MAX[tipo]||0)-(Number(st.destello?.[tipo])||0)):0;
/* 1 libro para colorear y 1 cuento gratis, una vez por correo. */
const freeCredits=tipo=>st.email&&(tipo==='colorear'||tipo==='cuento')?Math.max(0,1-(Number(st.gratis?.[tipo])||0)):0;
/* Pack de los 30 libros para colorear (para siempre). */
const packColorear=()=>!!(st.email&&st.pack);
/* Día gratis para todos (gratis-hoy.js) */
const gratisHoy=()=>!!window.ALDEA_GRATIS?.activo();
const fullAccess=()=>gratisHoy()||hasPass()||destelloActive()||!!pay()?.unlocked?.();
const canView=page=>FREE.has(page)||LIMITED.has(page)||fullAccess()||trialLeft()>0;
/* En vivo gratis con la cuenta registrada (correo), sin pase: 📺 Programación, 🌍 Cuentos del mundo, 🧒 Quiz Niños y 📖 Quiz Bíblico.
   Sin pase, el en vivo se abre solo en esos modos (live.js, LIVE_FREE). «mundoOnly» conserva su nombre por compatibilidad. */
const mundoOnly=()=>!!st.email&&!canView('en-vivo');
const openPage=page=>canView(page)||(page==='en-vivo'&&mundoOnly());
function setState(next){st=next||{};if(st.email)store.set('aldea-cuenta-estado',st);else store.del('aldea-cuenta-estado');window.dispatchEvent(new CustomEvent('aldea:cuenta',{detail:{...st}}));render();}

/* ---------- Supabase Auth ---------- */
let sbPromise=null;
function client(){
  if(!configured)return Promise.reject(new Error('El inicio de sesión aún no está conectado.'));
  if(!sbPromise)sbPromise=(window.ALDEA_DB?.client?window.ALDEA_DB.client():Promise.resolve()).then(()=>{
    const sb=window.supabase.createClient(cfg.url.replace(/\/$/,''),cfg.anonKey,{auth:{persistSession:true,storageKey:STORAGE_KEY,autoRefreshToken:true,detectSessionInUrl:true}});
    sb.auth.onAuthStateChange((event)=>{if(event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='USER_UPDATED')setTimeout(refresh,0);if(event==='SIGNED_IN')try{navigator.storage?.persist?.();}catch{}});   // que el navegador no borre la sesión
    return sb;
  }).catch(err=>{sbPromise=null;throw err;});
  return sbPromise;
}
async function refresh(){
  const sb=await client();
  const {data:{session}}=await sb.auth.getSession();
  if(!session){if(st.email)setState({});return;}
  const u=session.user;
  const {data,error}=await sb.rpc('mi_acceso');
  const who=(u.email||'').toLowerCase()||(u.phone?'+'+String(u.phone).replace(/\D/g,''):'');
  if(error||!data){setState({email:who,creado:u.created_at,admin:false,vence:null,offset:0});return;}
  let loc=!!data.admin;if(!loc){try{const r=await sb.rpc('es_locutor');loc=r.data===true;}catch{}}   // 🎙 locutor: Pase Mágico de regalo
  setState({locutor:loc,email:data.email||who,creado:data.creado||u.created_at,admin:!!data.admin,regalo:!!data.regalo,vence:data.vence||null,destello:data.destello||null,gratis:data.gratis||{},pack:!!data.pack_colorear,bloqueado:!!data.bloqueado,offset:data.ahora?Date.parse(data.ahora)-Date.now():0});
}
/* Gasta una descarga en el servidor. tipo: video | colorear | cuento. reto: ganó el quiz (solo videos). */
async function useDownload(tipo,reto=false){
  if(!st.email)return {ok:false,motivo:'sin_cuenta'};
  const sb=await client();
  const {data,error}=await sb.rpc('usar_descarga',{p_tipo:tipo,p_reto:!!reto});
  if(error)throw new Error('No pudimos comprobar tus descargas. Revisa tu conexión e inténtalo otra vez.');
  refresh().catch(()=>{});
  return data||{ok:false,motivo:'sin_credito'};
}
/* El cliente activa su Pase Destello con el número de operación de su pago. */
async function activateDestello(operacion,metodo,monto,pais,plan='destello'){
  const sb=await client(),args={p_operacion:operacion,p_metodo:metodo,p_monto:monto||'',p_pais:pais||''};
  const {error}=plan==='destello'?await sb.rpc('activar_destello',args):await sb.rpc('activar_compra',{...args,p_plan:plan});
  if(error)throw new Error(/fetch|network/i.test(error.message||'')?'Sin conexión. Revisa tu internet e inténtalo otra vez.':(error.message||'No se pudo activar. Escríbenos por WhatsApp.'));
  await refresh();
}
/* id: un correo o un celular con código de país (+51917823560). */
async function sendCode(id){
  const sb=await client(),phone=isPhone(id);
  const {error}=phone
    ?await sb.auth.signInWithOtp({phone:id,options:{shouldCreateUser:true,channel:'sms'}})
    :await sb.auth.signInWithOtp({email:id,options:{shouldCreateUser:true,emailRedirectTo:location.origin+location.pathname}});
  if(!error)return;
  const m=`${error.code||''} ${error.message||''}`;
  if(/rate|seconds|too many/i.test(m))throw new Error('Espera un minuto antes de pedir otro código.');
  if(phone&&/provider|disabled|unsupported|not enabled|sms/i.test(m))throw new Error(PHONE_OFF);
  if(phone&&/invalid|phone/i.test(m))throw new Error('Revisa tu número: elige tu país y escribe tu celular sin el código.');
  throw new Error(phone?'No pudimos enviar el SMS. Revisa el número e inténtalo otra vez.':'No pudimos enviar el código. Revisa el correo e inténtalo otra vez.');
}
async function verifyCode(id,token){
  const sb=await client();
  const {error}=isPhone(id)?await sb.auth.verifyOtp({phone:id,token,type:'sms'}):await sb.auth.verifyOtp({email:id,token,type:'email'});
  if(error)throw new Error('El código no es correcto o ya venció. Pide uno nuevo.');
  await refresh();
}
async function signOut(){try{const sb=await client();await sb.auth.signOut();}catch{}store.del(STORAGE_KEY);setState({});}

/* ---------- Textos ---------- */
const dateFmt=d=>new Date(d).toLocaleDateString('es-PE',{day:'numeric',month:'long',year:'numeric'});
const timeFmt=d=>new Date(d).toLocaleString('es-PE',{hour:'numeric',minute:'2-digit',day:'numeric',month:'short'});
function left(ms){const m=Math.ceil(ms/60000),h=Math.floor(m/60),r=m%60;return h?`${h} h ${String(r).padStart(2,'0')} min`:`${r} min`;}
function priceLine(){const p=pay();if(!p)return '';return `${p.fmt(p.passPrice())} por 12 meses`;}
function destelloPrice(){const p=pay();return p?.destelloPrice?p.fmt(p.destelloPrice()):'';}
function destelloHtml(){
  if(!destelloActive())return '';
  return `<p class="ac-status ac-ok">⚡ <strong>Pase Destello activo</strong> hasta las ${esc(timeFmt(st.destello.vence))} (te quedan ${esc(left(destelloLeft()))}).</p><ul class="ac-credits"><li>🎬 Videos: <strong>${destelloCredits('video')}</strong> de 5</li><li>🖍️ Libros para colorear: <strong>${destelloCredits('colorear')}</strong> de 5</li><li>📖 Cuento personalizado: <strong>${destelloCredits('cuento')}</strong> de 1</li></ul>`;
}
function statusHtml(){
  if(isAdmin())return `<p class="ac-status ac-ok">👑 <strong>Creador</strong>: acceso total, sin vencimiento.</p>`;
  if(st.regalo&&hasPass())return `<p class="ac-status ac-ok">🎁 <strong>Pase Mágico de regalo · de por vida</strong>: acceso total, sin vencimiento.</p>`;
  if(hasPass())return `<p class="ac-status ac-ok">✨ <strong>Pase Mágico activo</strong> hasta el ${esc(dateFmt(st.vence))}.</p>`;
  const free=`${packColorear()?'<p class="ac-status ac-ok">🖍️ <strong>Pack de los 30 libros para colorear</strong>: descárgalos cuando quieras.</p>':''}<p class="fine">Gratis con tu cuenta: libro para colorear ${packColorear()?'✓ incluido en tu pack':freeCredits('colorear')?'✓ disponible':'(ya usado)'} · cuento ${freeCredits('cuento')?'✓ disponible':'(ya usado)'}.</p>`;
  if(destelloActive())return destelloHtml()+free;
  const t=trialLeft();
  if(t>0)return `<p class="ac-status ac-trial">⏳ <strong>Prueba gratis:</strong> te quedan ${esc(left(t))} para probar toda la aldea.</p>${free}<p class="fine">Para descargar tus videos: Pase Destello ${esc(destelloPrice())} (24 horas) o Pase Mágico Anual (${esc(priceLine())}).</p>`;
  if(st.vence)return `<p class="ac-status ac-off">Tu Pase Mágico venció el ${esc(dateFmt(st.vence))}. Renuévalo para seguir disfrutando.</p>${free}`;
  return `<p class="ac-status ac-off">Tu prueba gratis de 5 horas terminó. Sigue con el Pase Destello ${esc(destelloPrice())} (24 horas) o el Pase Mágico Anual (${esc(priceLine())}).</p>${free}`;
}

/* ---------- Panel de cuenta (en el diálogo y en «Pase Mágico» paso 4) ---------- */
let pendingEmail=store.get('aldea-cuenta-correo')||'';
let codeSent=false;
const PHONE_ON=cfg.celular===true;
let loginMode=PHONE_ON&&store.get('aldea-cuenta-modo')==='celular'?'celular':'correo';
let dial=store.get('aldea-cuenta-pais')||'51';
let linkMsg='';
function sendFormHtml(){
  const tabs=!PHONE_ON?'':`<div class="ac-tabs" role="tablist" aria-label="Cómo quieres entrar"><button type="button" role="tab" data-ac-mode="correo" aria-selected="${loginMode==='correo'}">✉️ Con mi correo</button><button type="button" role="tab" data-ac-mode="celular" aria-selected="${loginMode==='celular'}">📱 Con mi celular</button></div>`;
  const note=`<p class="fine">Al registrarte tienes <strong>5 horas gratis</strong> para probar toda la aldea, y 1 libro para colorear y 1 cuento para descargar. Si ya pagaste tu pase, entra con el mismo ${loginMode==='celular'?'celular':'correo'}.</p>`;
  const warn=linkMsg?`<p class="ac-status ac-off">${esc(linkMsg)}</p>`:'';
  if(loginMode==='celular'){
    const num=isPhone(pendingEmail)&&pendingEmail.startsWith('+'+dial)?pendingEmail.slice(dial.length+1):'';
    return `${tabs}<form class="ac-form" data-ac-send data-mode="celular">${warn}<p>Escribe tu celular: te enviamos un SMS con un código de 6 números para entrar. Sin contraseñas.</p><div class="ac-phone"><label>País<select name="dial">${DIAL.map(([c,l])=>`<option value="${c}"${c===dial?' selected':''}>${l}</option>`).join('')}</select></label><label>Tu celular<input name="phone" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="20" required value="${esc(num)}" placeholder="917 823 560"></label></div><button type="submit" class="button">Enviarme el código por SMS</button>${note}<p class="fine" data-ac-msg role="status"></p></form>`;
  }
  return `${tabs}<form class="ac-form" data-ac-send data-mode="correo">${warn}<p>Escribe tu correo: te enviamos un código de 6 números para entrar. Sin contraseñas.</p><label>Tu correo electrónico<input name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" required value="${esc(isPhone(pendingEmail)?'':pendingEmail)}" placeholder="tucorreo@ejemplo.com"></label><button type="submit" class="button">Enviarme el código</button>${note}<p class="fine" data-ac-msg role="status"></p></form>`;
}
function panelHtml(){
  if(!configured)return '<p class="fine">El inicio de sesión con correo se activará pronto.</p>';
  if(st.email)return `<p class="ac-who">Entraste como <strong>${esc(st.email)}</strong></p>${statusHtml()}${st.locutor?'<p class="ac-status ac-ok">🎙 <strong>Locutor de CUBAS TV</strong>: puedes transmitir la radio desde la consola.</p><p class="ac-loc-links"><a class="button gold small" href="locutor.html">📱 Transmitir desde el celular</a> <a class="button outline small" href="consola.html" target="_blank" rel="noopener">💻 Consola (laptop)</a></p>':''}<div class="ac-actions">${hasPass()?'':'<button type="button" class="button gold" data-pagar="destello" data-ac-close>Pagar un pase</button>'}<button type="button" class="button outline small" data-ac-refresh>¿Ya pagaste? Actualizar</button><button type="button" class="button outline small" data-ac-logout>Salir</button></div><p class="fine" data-ac-msg role="status"></p>`;
  if(codeSent){
    const phone=isPhone(pendingEmail);
    const help=phone?'<p class="fine">El SMS puede tardar hasta un minuto.</p>':'<p class="fine">Revisa también la carpeta de spam o promociones. ¿Te llegó un botón «Confirmar» en vez de números? Ábrelo <strong>en este mismo celular o computadora</strong> y entrarás igual.</p>';
    return `<form class="ac-form" data-ac-verify><p>Te enviamos un código ${phone?'por SMS al':'a'} <strong>${esc(pendingEmail)}</strong>.</p>${help}<label>Código ${phone?'del SMS':'del correo'}<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" pattern="[0-9]{6,10}" required placeholder="123456"></label><button type="submit" class="button">Entrar</button><div class="ac-actions"><button type="button" class="button outline small" data-ac-resend>Enviar otro código</button><button type="button" class="button outline small" data-ac-back>${phone?'Cambiar de número':'Cambiar de correo'}</button></div><p class="fine" data-ac-msg role="status"></p></form>`;
  }
  return sendFormHtml();
}
function bindPanel(root){
  root.innerHTML=panelHtml();
  const msg=t=>{const m=root.querySelector('[data-ac-msg]');if(m)m.textContent=t;};
  for(const t of root.querySelectorAll('[data-ac-mode]'))t.addEventListener('click',()=>{loginMode=t.dataset.acMode;store.set('aldea-cuenta-modo',loginMode);render();root.querySelector('[data-ac-send] input')?.focus();});
  root.querySelector('[data-ac-send]')?.addEventListener('submit',async e=>{
    e.preventDefault();const f=e.target;let id;
    if(f.dataset.mode==='celular'){
      dial=f.dial.value;store.set('aldea-cuenta-pais',dial);
      let n=f.phone.value.replace(/\D/g,'');
      if(n.startsWith(dial)&&n.length>dial.length+6)n=n.slice(dial.length);
      n=n.replace(/^0+/,'');id='+'+dial+n;
      if(n.length<6||!isPhone(id)){msg('Revisa tu número: elige tu país y escribe tu celular sin el código.');return;}
    }else{id=f.email.value.trim().toLowerCase();if(!validEmail(id)){msg('Revisa tu correo.');return;}}
    const b=f.querySelector('button[type="submit"]');b.disabled=true;msg('Enviando…');
    try{await sendCode(id);pendingEmail=id;store.set('aldea-cuenta-correo',id);codeSent=true;linkMsg='';render();root.querySelector('input[name="code"]')?.focus();}
    catch(err){msg(err.message);b.disabled=false;}
  });
  root.querySelector('[data-ac-resend]')?.addEventListener('click',async e=>{
    e.target.disabled=true;msg('Enviando…');
    try{await sendCode(pendingEmail);msg(isPhone(pendingEmail)?'Te enviamos otro SMS.':'Te enviamos otro correo.');}catch(err){msg(err.message);}
    setTimeout(()=>{e.target.disabled=false;},30000);
  });
  root.querySelector('[data-ac-verify]')?.addEventListener('submit',async e=>{
    e.preventDefault();const code=e.target.code.value.replace(/\D/g,'');if(code.length<6){msg('Escribe el código completo.');return;}
    const b=e.target.querySelector('button');b.disabled=true;msg('Comprobando…');
    try{await verifyCode(pendingEmail,code);codeSent=false;pay()?.toast(hasPass()?'¡Bienvenido! Tu Pase Mágico está activo.':destelloActive()?'¡Bienvenido! Tu Pase Destello está activo.':`¡Bienvenido! Tienes ${left(trialLeft()||0)} para probar toda la aldea.`);render();window.dispatchEvent(new CustomEvent('aldea:login'));}
    catch(err){msg(err.message);b.disabled=false;}
  });
  root.querySelector('[data-ac-back]')?.addEventListener('click',()=>{codeSent=false;render();});
  root.querySelector('[data-ac-logout]')?.addEventListener('click',async()=>{await signOut();pay()?.toast('Saliste de tu cuenta en este dispositivo.');});
  root.querySelector('[data-ac-refresh]')?.addEventListener('click',async e=>{e.target.disabled=true;try{await refresh();pay()?.toast(hasPass()?'¡Tu Pase Mágico está activo!':'Todavía no vemos tu pase. Si ya enviaste tu comprobante, espera a que lo activemos.');}catch{pay()?.toast('No se pudo actualizar. Revisa tu conexión.');}e.target.disabled=false;});
  root.querySelector('[data-ac-close]')?.addEventListener('click',()=>dialog?.close());
}

/* ---------- Diálogo y botón en la cabecera ---------- */
let dialog=null;
function open(){
  if(!dialog){
    dialog=document.createElement('dialog');dialog.className='ap-gate ac-dialog';dialog.setAttribute('aria-labelledby','ac-title');
    dialog.innerHTML='<button type="button" class="ap-gate-close" aria-label="Cerrar">×</button><p class="eyebrow">TU CUENTA</p><h2 id="ac-title">Entra a la aldea</h2><div data-ac-panel></div>';
    document.body.append(dialog);
    dialog.querySelector('.ap-gate-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  }
  render();if(!dialog.open)dialog.showModal();dialog.querySelector('input')?.focus();
}
function headerButton(){
  let b=$('#ac-btn');
  if(!b){const head=$('.site-header');if(!head)return;b=document.createElement('button');b.type='button';b.id='ac-btn';b.className='button small ac-btn';b.addEventListener('click',open);const cta=head.querySelector(':scope > a.button.small');if(cta)cta.before(b);else head.append(b);}
  const t=trialLeft();
  b.textContent=!st.email?'Entrar':isAdmin()?'👑 Creador':hasPass()?'✨ Mi pase':destelloActive()?`⚡ ${left(destelloLeft())}`:t>0?`⏳ ${left(t)}`:'Mi cuenta';
  b.setAttribute('aria-label',!st.email?`Entrar con tu correo${PHONE_ON?' o celular':''}`:'Mi cuenta');
}

/* ---------- Candado de páginas: prueba de 5 horas ---------- */
let currentPage=document.body.dataset.page||'inicio';
function lockHtml(){
  const p=pay();const price=p?`${p.fmt(p.passPrice())} por 12 meses`:'',dp=destelloPrice();
  if(!st.email&&currentPage==='en-vivo')return `<div class="ac-lock-card"><span class="ac-lock-icon" aria-hidden="true">📺</span><p class="eyebrow">SANTA EN VIVO · GRATIS</p><h2>Entra con tu correo<br><em>y mira el en vivo.</em></h2><p>Con tu cuenta gratis ves siempre la Programación del canal, Cuentos del mundo, Quiz Niños y Quiz Bíblico, sin pagar nada.</p><div class="ac-actions"><button type="button" class="button" data-ac-open>Entrar o registrarme gratis</button></div><p class="fine">¿Tienes un Pase Mágico? Entra con el mismo correo y se activa solo.</p></div>`;
  if(!st.email)return `<div class="ac-lock-card"><span class="ac-lock-icon" aria-hidden="true">🎁</span><p class="eyebrow">PRUEBA GRATIS</p><h2>Prueba toda la aldea<br><em>5 horas gratis.</em></h2><p>Regístrate con tu correo${PHONE_ON?' o tu celular':''} y disfruta Santa en vivo, los cuentos y todo lo demás durante 5 horas, sin pagar nada.</p><div class="ac-actions"><button type="button" class="button" data-ac-open>Registrarme gratis</button><button type="button" class="button outline" data-pagar="destello">Pase Destello 24 h · ${esc(dp)}</button></div><p class="fine">¿Ya tienes tu pase? Entra con el mismo correo${PHONE_ON?' o celular':''}.</p></div>`;
  return `<div class="ac-lock-card"><span class="ac-lock-icon" aria-hidden="true">✨</span><p class="eyebrow">SIGUE LA MAGIA</p><h2>${st.vence?'Tu pase venció.':'Tu prueba gratis terminó.'}<br><em>Elige tu pase.</em></h2><div class="ac-lock-plans"><div><strong>⚡ Pase Destello · ${esc(dp)}</strong><span>24 horas de todo + 5 videos, 5 libros para colorear y 1 cuento para descargar. Se activa al instante.</span><button type="button" class="button gold" data-pagar="destello">Pagar ${esc(dp)}</button></div><div><strong>✨ Pase Mágico Anual · ${esc(price)}</strong><span>Toda la aldea durante 12 meses y descargas sin límite.</span><button type="button" class="button" data-pagar="anual">Quiero el pase anual</button></div></div><div class="ac-actions"><button type="button" class="button outline small" data-ac-open>Ya pagué: actualizar mi cuenta</button></div></div>`;
}
function pauseIn(section){for(const m of section.querySelectorAll('audio,video'))try{m.pause();}catch{}}
function applyLock(){
  for(const s of document.querySelectorAll('main > section.ac-locked'))if(s.id!==currentPage||openPage(currentPage)){s.classList.remove('ac-locked');s.querySelector(':scope > .ac-lock')?.remove();}
  document.body.classList.toggle('live-mundo-only',mundoOnly());
  if(openPage(currentPage))return;
  const section=document.getElementById(currentPage);if(!section)return;
  let lock=section.querySelector(':scope > .ac-lock');
  if(!lock){lock=document.createElement('div');lock.className='ac-lock';section.prepend(lock);lock.addEventListener('click',e=>{if(e.target.closest('[data-ac-open]'))open();});}
  const html=lockHtml();if(lock.dataset.html!==html){lock.innerHTML=html;lock.dataset.html=html;}
  section.classList.add('ac-locked');pauseIn(section);
}
/* Ningún video o audio suena detrás del candado. */
document.addEventListener('play',e=>{const s=e.target.closest?.('main > section.ac-locked');if(s)e.target.pause();},true);
/* Un código canjeado en este dispositivo abre las páginas al momento (sin esperar 30 s). */
window.addEventListener('aldea:access',()=>{headerButton();applyLock();});
/* Empieza o termina el día gratis: se abren o se cierran los candados en las páginas abiertas */
window.addEventListener('aldea:gratis',()=>{render();window.dispatchEvent(new CustomEvent('aldea:cuenta',{detail:{...st}}));});
window.addEventListener('aldea:navigate',e=>{currentPage=e.detail?.page||'inicio';applyLock();if(st.email&&!hasPass()&&!FREE.has(currentPage))refresh().catch(()=>{});});

/* ---------- La lista de los buenos: 1 video con nombre y 1 con foto sin pase ----------
   «El primer destello» (escena original) se puede crear con cualquier nombre: su descarga se gana con el reto. */
const norm=s=>String(s||'').trim().toLocaleLowerCase('es').replace(/\s+/g,' ');
document.addEventListener('click',e=>{
  const b=e.target.closest?.('#lv-play,#pt-play');if(!b||fullAccess())return;
  const k=b.id.slice(0,2),rule=ONE_FREE[k],name=norm($(rule.name)?.value);if(!name)return;
  if(k==='lv'&&$('#lv-scene')?.value==='original')return;
  const used=store.get('aldea-gratis')||{};
  if(!used[k]){used[k]=name;store.set('aldea-gratis',used);return;}
  if(used[k]===name)return;
  e.preventDefault();e.stopImmediatePropagation();
  pay()?.openGate(null,null,`Sin pase puedes crear 1 ${rule.label} gratis, y ya creaste el de «${used[k]}». Con «El primer destello» puedes probar con cualquier nombre. Con un pase creas y descargas los que quieras.`);
},true);

/* ---------- Pintar todo ---------- */
function render(){
  headerButton();
  for(const box of document.querySelectorAll('#ac-panel,[data-ac-panel]'))bindPanel(box);
  applyLock();
}

window.ALDEA_CUENTA={state:()=>({...st}),configured,sb:client,hasPass,isAdmin,trialLeft,destelloActive,destelloLeft,destelloCredits,freeCredits,useDownload,activateDestello,packColorear,canView,mundoOnly,open,refresh,signOut,panelHtml:()=>panelHtml(),bindPanel};
render();
if(st.email)window.dispatchEvent(new CustomEvent('aldea:cuenta',{detail:{...st}}));
/* Sesión guardada o regreso desde el enlace del correo: confirmamos con el servidor. */
const fromEmailLink=/access_token=|[?&]code=|error_description=/.test(location.hash+location.search);
/* El enlace del correo venció o ya se usó (por ejemplo, lo abrió el revisor de correo): pedimos el código otra vez. */
if(/error_code=|error_description=/.test(location.hash+location.search)){
  linkMsg='Ese enlace del correo ya venció o ya se usó. Pide un código nuevo y escríbelo aquí.';
  try{history.replaceState(null,'',location.pathname+location.search.replace(/[?&](error|error_code|error_description)=[^&]*/g,''));}catch{}
  if(configured)setTimeout(open,300);
}
if(configured&&(fromEmailLink||localStorage.getItem(STORAGE_KEY)))refresh().catch(()=>{});
else if(st.email&&configured)refresh().catch(()=>{});
/* Cada 30 segundos: el contador de la prueba y el candado. */
setInterval(()=>{headerButton();applyLock();},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&st.email)refresh().catch(()=>{});});
})();
