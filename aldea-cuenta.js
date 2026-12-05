(() => {
'use strict';
/* Cuenta con correo electrónico (como una app de suscripción):
   - El cliente entra con su correo y un código de 6 números que le llega por correo (Supabase Auth).
   - Al registrarse tiene 2 horas para probar toda la aldea (cuenta desde su registro, guardado en Supabase).
   - Con el Pase Mágico Anual (lo activas en /admin → Pases) tiene acceso a todo por 12 meses.
   - Los administradores tienen acceso total sin vencimiento.
   - Sin cuenta: buzón, 25 tarjetas de Navidad y el juego de regalos son libres, y en «La lista de los buenos»
     se puede crear 1 video con nombre y 1 con foto para verlos (descargar pide el pase).
   Base de datos: supabase/actualizacion-pase-magico.sql */
const TRIAL_MS=2*60*60*1000;
const FREE=new Set(['inicio','ranking','magia','catalogo','pedido','paquetes','gratis','juego-santa','buzon','tarjeta-navidad','preguntas','creador']);
const LIMITED=new Set(['lista-buenos']);
const ONE_FREE={lv:{name:'#lv-name',label:'video con nombre'},pt:{name:'#pt-name',label:'video con foto'}};

const cfg=window.ALDEA_SUPABASE||{};
const configured=/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)\/?$/i.test(cfg.url||'')&&String(cfg.anonKey||'').length>20;
const STORAGE_KEY='aldea-cuenta';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pay=()=>window.ALDEA_PAY;
const store={get(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}},del(k){try{localStorage.removeItem(k);}catch{}}};
const validEmail=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

/* Estado guardado: {email, creado, admin, vence, offset}. offset = hora del servidor - hora de este equipo. */
let st=store.get('aldea-cuenta-estado')||{};
const now=()=>Date.now()+(Number(st.offset)||0);
const isAdmin=()=>!!(st.email&&st.admin);
const hasPass=()=>!!(st.email&&(st.admin||(st.vence&&Date.parse(st.vence)>now())));
const trialLeft=()=>st.email&&st.creado?Math.max(0,Date.parse(st.creado)+TRIAL_MS-now()):0;
const fullAccess=()=>hasPass()||!!pay()?.unlocked?.();
const canView=page=>FREE.has(page)||LIMITED.has(page)||fullAccess()||trialLeft()>0;
function setState(next){st=next||{};if(st.email)store.set('aldea-cuenta-estado',st);else store.del('aldea-cuenta-estado');window.dispatchEvent(new CustomEvent('aldea:cuenta',{detail:{...st}}));render();}

/* ---------- Supabase Auth ---------- */
let sbPromise=null;
function client(){
  if(!configured)return Promise.reject(new Error('El inicio de sesión aún no está conectado.'));
  if(!sbPromise)sbPromise=(window.ALDEA_DB?.client?window.ALDEA_DB.client():Promise.resolve()).then(()=>{
    const sb=window.supabase.createClient(cfg.url.replace(/\/$/,''),cfg.anonKey,{auth:{persistSession:true,storageKey:STORAGE_KEY,autoRefreshToken:true,detectSessionInUrl:true}});
    sb.auth.onAuthStateChange((event)=>{if(event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='USER_UPDATED')setTimeout(refresh,0);});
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
  if(error||!data){setState({email:u.email,creado:u.created_at,admin:false,vence:null,offset:0});return;}
  setState({email:data.email||u.email,creado:data.creado||u.created_at,admin:!!data.admin,vence:data.vence||null,offset:data.ahora?Date.parse(data.ahora)-Date.now():0});
}
async function sendCode(email){
  const sb=await client();
  const {error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:location.origin+location.pathname}});
  if(error)throw new Error(/rate|seconds|too many/i.test(error.message)?'Espera un minuto antes de pedir otro código.':'No pudimos enviar el código. Revisa el correo e inténtalo otra vez.');
}
async function verifyCode(email,token){
  const sb=await client();
  const {error}=await sb.auth.verifyOtp({email,token,type:'email'});
  if(error)throw new Error('El código no es correcto o ya venció. Pide uno nuevo.');
  await refresh();
}
async function signOut(){try{const sb=await client();await sb.auth.signOut();}catch{}store.del(STORAGE_KEY);setState({});}

/* ---------- Textos ---------- */
const dateFmt=d=>new Date(d).toLocaleDateString('es-PE',{day:'numeric',month:'long',year:'numeric'});
function left(ms){const m=Math.ceil(ms/60000),h=Math.floor(m/60),r=m%60;return h?`${h} h ${String(r).padStart(2,'0')} min`:`${r} min`;}
function priceLine(){const p=pay();if(!p)return '';return `${p.fmt(p.passPrice())} por 12 meses`;}
function statusHtml(){
  if(isAdmin())return `<p class="ac-status ac-ok">👑 <strong>Creador</strong>: acceso total, sin vencimiento.</p>`;
  if(hasPass())return `<p class="ac-status ac-ok">✨ <strong>Pase Mágico activo</strong> hasta el ${esc(dateFmt(st.vence))}.</p>`;
  const t=trialLeft();
  if(t>0)return `<p class="ac-status ac-trial">⏳ <strong>Prueba gratis:</strong> te quedan ${esc(left(t))} para probar toda la aldea.</p><p class="fine">Para seguir después y descargar tus videos, activa el Pase Mágico Anual (${esc(priceLine())}).</p>`;
  if(st.vence)return `<p class="ac-status ac-off">Tu Pase Mágico venció el ${esc(dateFmt(st.vence))}. Renuévalo para seguir disfrutando.</p>`;
  return `<p class="ac-status ac-off">Tu prueba gratis de 2 horas terminó. Activa el Pase Mágico Anual (${esc(priceLine())}) para seguir.</p>`;
}

/* ---------- Panel de cuenta (en el diálogo y en «Pase Mágico» paso 4) ---------- */
let pendingEmail=store.get('aldea-cuenta-correo')||'';
let codeSent=false;
function panelHtml(){
  if(!configured)return '<p class="fine">El inicio de sesión con correo se activará pronto.</p>';
  if(st.email)return `<p class="ac-who">Entraste como <strong>${esc(st.email)}</strong></p>${statusHtml()}<div class="ac-actions">${hasPass()?'':'<a class="button gold" href="#paquetes" data-ac-close>Ver el Pase Mágico</a>'}<button type="button" class="button outline small" data-ac-refresh>¿Ya pagaste? Actualizar</button><button type="button" class="button outline small" data-ac-logout>Salir</button></div><p class="fine" data-ac-msg role="status"></p>`;
  if(codeSent)return `<form class="ac-form" data-ac-verify><p>Te enviamos un código a <strong>${esc(pendingEmail)}</strong>. Revisa también la carpeta de spam o promociones.</p><label>Código del correo<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" pattern="[0-9]{6,10}" required placeholder="123456"></label><button type="submit" class="button">Entrar</button><button type="button" class="button outline small" data-ac-back>Cambiar de correo</button><p class="fine" data-ac-msg role="status"></p></form>`;
  return `<form class="ac-form" data-ac-send><p>Escribe tu correo: te enviamos un código de 6 números para entrar. Sin contraseñas.</p><label>Tu correo electrónico<input name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" required value="${esc(pendingEmail)}" placeholder="tucorreo@ejemplo.com"></label><button type="submit" class="button">Enviarme el código</button><p class="fine">Al registrarte tienes <strong>2 horas gratis</strong> para probar toda la aldea. Si ya pagaste tu Pase Mágico, entra con el mismo correo que nos enviaste.</p><p class="fine" data-ac-msg role="status"></p></form>`;
}
function bindPanel(root){
  root.innerHTML=panelHtml();
  const msg=t=>{const m=root.querySelector('[data-ac-msg]');if(m)m.textContent=t;};
  root.querySelector('[data-ac-send]')?.addEventListener('submit',async e=>{
    e.preventDefault();const email=e.target.email.value.trim().toLowerCase();if(!validEmail(email)){msg('Revisa tu correo.');return;}
    const b=e.target.querySelector('button');b.disabled=true;msg('Enviando…');
    try{await sendCode(email);pendingEmail=email;store.set('aldea-cuenta-correo',email);codeSent=true;render();root.querySelector('input[name="code"]')?.focus();}
    catch(err){msg(err.message);b.disabled=false;}
  });
  root.querySelector('[data-ac-verify]')?.addEventListener('submit',async e=>{
    e.preventDefault();const code=e.target.code.value.replace(/\D/g,'');if(code.length<6){msg('Escribe el código completo.');return;}
    const b=e.target.querySelector('button');b.disabled=true;msg('Comprobando…');
    try{await verifyCode(pendingEmail,code);codeSent=false;pay()?.toast(hasPass()?'¡Bienvenido! Tu Pase Mágico está activo.':`¡Bienvenido! Tienes ${left(trialLeft()||0)} para probar toda la aldea.`);render();}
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
  b.textContent=!st.email?'Entrar':isAdmin()?'👑 Creador':hasPass()?'✨ Mi pase':t>0?`⏳ ${left(t)}`:'Mi cuenta';
  b.setAttribute('aria-label',!st.email?'Entrar con tu correo':'Mi cuenta');
}

/* ---------- Candado de páginas: prueba de 2 horas ---------- */
let currentPage=document.body.dataset.page||'inicio';
function lockHtml(){
  const p=pay();const price=p?`${p.fmt(p.passPrice())} por 12 meses`:'';
  if(!st.email)return `<div class="ac-lock-card"><span class="ac-lock-icon" aria-hidden="true">🎁</span><p class="eyebrow">PRUEBA GRATIS</p><h2>Prueba toda la aldea<br><em>2 horas gratis.</em></h2><p>Regístrate con tu correo y disfruta Santa en vivo, el gran reto, los cuentos y todo lo demás durante 2 horas, sin pagar nada.</p><div class="ac-actions"><button type="button" class="button" data-ac-open>Registrarme gratis con mi correo</button><a class="button outline" href="#paquetes">Ver el Pase Mágico · ${esc(price)}</a></div><p class="fine">¿Ya tienes tu Pase Mágico? Entra con el mismo correo.</p></div>`;
  return `<div class="ac-lock-card"><span class="ac-lock-icon" aria-hidden="true">✨</span><p class="eyebrow">PASE MÁGICO ANUAL</p><h2>${st.vence?'Tu pase venció.':'Tu prueba gratis terminó.'}<br><em>Sigue la magia todo el año.</em></h2><p>Con el Pase Mágico Anual tienes toda la aldea durante 12 meses: Santa en vivo, el gran reto, cuentos, libros para colorear y descargar todos tus videos.</p><p class="ap-gate-price">${esc(price)}</p><div class="ac-actions"><a class="button gold" href="#paquetes">Quiero mi Pase Mágico</a><button type="button" class="button outline" data-ac-open>Ya pagué: actualizar mi cuenta</button></div></div>`;
}
function pauseIn(section){for(const m of section.querySelectorAll('audio,video'))try{m.pause();}catch{}}
function applyLock(){
  for(const s of document.querySelectorAll('main > section.ac-locked'))if(s.id!==currentPage||canView(currentPage)){s.classList.remove('ac-locked');s.querySelector(':scope > .ac-lock')?.remove();}
  if(canView(currentPage))return;
  const section=document.getElementById(currentPage);if(!section)return;
  let lock=section.querySelector(':scope > .ac-lock');
  if(!lock){lock=document.createElement('div');lock.className='ac-lock';section.prepend(lock);lock.addEventListener('click',e=>{if(e.target.closest('[data-ac-open]'))open();});}
  const html=lockHtml();if(lock.dataset.html!==html){lock.innerHTML=html;lock.dataset.html=html;}
  section.classList.add('ac-locked');pauseIn(section);
}
/* Ningún video o audio suena detrás del candado. */
document.addEventListener('play',e=>{const s=e.target.closest?.('main > section.ac-locked');if(s)e.target.pause();},true);
window.addEventListener('aldea:navigate',e=>{currentPage=e.detail?.page||'inicio';applyLock();if(st.email&&!hasPass()&&!FREE.has(currentPage))refresh().catch(()=>{});});

/* ---------- La lista de los buenos: 1 video con nombre y 1 con foto sin pase ---------- */
const norm=s=>String(s||'').trim().toLocaleLowerCase('es').replace(/\s+/g,' ');
document.addEventListener('click',e=>{
  const b=e.target.closest?.('#lv-play,#pt-play');if(!b||fullAccess()||trialLeft()>0)return;
  const k=b.id.slice(0,2),rule=ONE_FREE[k],name=norm($(rule.name)?.value);if(!name)return;
  const used=store.get('aldea-gratis')||{};
  if(!used[k]){used[k]=name;store.set('aldea-gratis',used);return;}
  if(used[k]===name)return;
  e.preventDefault();e.stopImmediatePropagation();
  pay()?.openGate(null,null,`Sin pase puedes crear 1 ${rule.label} gratis, y ya creaste el de «${used[k]}». Con el Pase Mágico creas y descargas todos los que quieras.`);
},true);

/* ---------- Pintar todo ---------- */
function render(){
  headerButton();
  for(const box of document.querySelectorAll('#ac-panel,[data-ac-panel]'))bindPanel(box);
  applyLock();
}

window.ALDEA_CUENTA={state:()=>({...st}),hasPass,isAdmin,trialLeft,canView,open,refresh,signOut};
render();
if(st.email)window.dispatchEvent(new CustomEvent('aldea:cuenta',{detail:{...st}}));
/* Sesión guardada o regreso desde el enlace del correo: confirmamos con el servidor. */
const fromEmailLink=/access_token=|[?&]code=|error_description=/.test(location.hash+location.search);
if(configured&&(fromEmailLink||localStorage.getItem(STORAGE_KEY)))refresh().catch(()=>{});
else if(st.email&&configured)refresh().catch(()=>{});
/* Cada 30 segundos: el contador de la prueba y el candado. */
setInterval(()=>{headerButton();applyLock();},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&st.email)refresh().catch(()=>{});});
})();
