(() => {
'use strict';
/* Puente con Supabase para la web pública:
   - guarda cartas (solo insertar), suma videos, registra nombres nuevos,
   - canjea códigos de acceso y escucha los contadores en tiempo real.
   La librería de Supabase solo se descarga si hay URL y clave en supabase-config.js. */
const cfg=window.ALDEA_SUPABASE||{};
const configured=/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)\/?$/i.test(cfg.url||'')&&String(cfg.anonKey||'').length>20;
const LIB='/vendor/supabase-js-2.45.4.js';
let clientPromise=null;
function client(){
  if(!configured)return Promise.reject(new Error('Supabase aún no está conectado.'));
  if(!clientPromise)clientPromise=new Promise((resolve,reject)=>{
    const make=()=>resolve(window.supabase.createClient(cfg.url.replace(/\/$/,''),cfg.anonKey,{auth:{persistSession:false,autoRefreshToken:false}}));
    if(window.supabase?.createClient)return make();
    const s=document.createElement('script');s.src=LIB;s.async=true;s.crossOrigin='anonymous';
    s.onload=make;s.onerror=()=>{clientPromise=null;reject(new Error('No se pudo conectar con el Polo Norte. Revisa tu conexión.'));};
    document.head.append(s);
  });
  return clientPromise;
}
const VIDEO_TYPES={lv:'lista-buenos',sl:'escenas',nc:'tarjeta-navidad',ed:'editor'};

async function saveLetter(letter){
  const sb=await client();
  const {error}=await sb.from('cartas_santa').insert({
    nombre:letter.nombre,edad:letter.edad||null,pais:letter.pais,ciudad:letter.ciudad||null,
    mensaje:letter.mensaje||'',se_porto_bien:letter.se_porto_bien||null,deseos:letter.deseos||[]
  });
  if(error)throw new Error('No se pudo guardar tu carta. Inténtalo otra vez en un momento.');
}
async function countVideo(tipo){
  if(!configured)return;
  try{const sb=await client();await sb.from('videos_generados').insert({tipo:VIDEO_TYPES[tipo]||tipo||'otro'});}catch{}
}
const sentNames=new Set();
async function registerName(name,recorded){
  if(!configured||!name||sentNames.has(name.toLowerCase()))return;sentNames.add(name.toLowerCase());
  try{const sb=await client();await sb.rpc('registrar_nombre',{p_nombre:name,p_grabado:!!recorded});}catch{}
}
/* Devuelve el tipo de paquete (1-5), null si no existe, o lanza error si no hay conexión. */
/* Con la sesión de la cuenta (si entró con su correo): así el código queda unido a su correo. */
async function userClient(){const c=window.ALDEA_CUENTA;if(c?.state?.().email&&c.sb){try{return await c.sb();}catch{}}return client();}
async function redeemCode(code){
  const sb=await userClient();
  const {data,error}=await sb.rpc('canjear_codigo',{p_codigo:code});
  if(error)throw new Error(/demasiados_intentos/.test(error.message||'')?'Demasiados intentos con códigos equivocados. Espera 15 minutos y vuelve a intentarlo, o escríbenos por WhatsApp.':'No se pudo comprobar el código. Revisa tu conexión.');
  return data??null;
}
/* Revalida los códigos ya canjeados en este dispositivo (sin gastar usos). Devuelve sus tipos en el mismo orden. */
async function validateCodes(codes){
  const sb=await client();
  const {data,error}=await sb.rpc('validar_codigos',{p_codigos:codes});
  if(error)throw new Error('No se pudo comprobar tu código.');
  return Array.isArray(data)?data:[];
}
/* Une a la cuenta los códigos de este dispositivo y devuelve todos los de la cuenta: [{codigo,tipo}].
   null si no hay sesión o falta supabase/actualizacion-cuentas.sql. */
async function syncCodes(codes){
  const c=window.ALDEA_CUENTA;if(!c?.state?.().email||!c.sb)return null;
  const sb=await c.sb();
  const {data,error}=await sb.rpc('sincronizar_codigos',{p_codigos:(codes||[]).slice(0,10)});
  if(error)return null;
  return Array.isArray(data)?data:[];
}
/* ¿La sesión del panel /admin guardada en este navegador es real y de un administrador? Lo confirma el servidor. */
async function adminVerified(){
  let raw=null;try{raw=localStorage.getItem('aldea-admin');}catch{}
  if(!raw)return false;
  const sb=await adminClient();
  const {data:{user},error}=await sb.auth.getUser();
  if(error||!user)return false;
  const {data}=await sb.rpc('es_admin');
  return data===true;
}
/* Comprueba un código sin gastar usos. Solo funciona con la sesión del panel /admin en este navegador. */
async function verifyCode(code){
  const sb=await adminClient();
  const {data,error}=await sb.rpc('verificar_codigo',{p_codigo:code});
  if(error)throw new Error('Para verificar códigos, entra primero a /admin en este navegador (y ejecuta supabase/actualizacion-codigos-seguros.sql).');
  if(data==null){const {data:s}=await sb.auth.getSession();if(!s?.session)throw new Error('Para verificar códigos, entra primero a /admin en este navegador.');}
  return data??null;
}
/* Contadores públicos en tiempo real. */
async function watchCounters(onChange){
  const sb=await client();
  const {data,error}=await sb.from('contadores').select('clave,total');
  if(error)throw error;
  const totals={};for(const r of data||[])totals[r.clave]=Number(r.total)||0;onChange({...totals});
  sb.channel('contadores-publicos')
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'contadores'},payload=>{const r=payload.new;if(r?.clave){totals[r.clave]=Number(r.total)||0;onChange({...totals},r.clave);}})
    .subscribe();
}

/* Nombres aprobados por el creador para «Santa en vivo» (solo el nombre). */
async function liveNames(){
  const sb=await client();
  const {data,error}=await sb.rpc('nombres_en_vivo');
  if(error)throw error;
  return (data||[]).map(r=>({nombre:String(r.nombre||''),grabado:!!r.grabado})).filter(r=>r.nombre);
}

/* Nombres al aire: los que el creador envía desde /admin. onRow({nombre,turno}) por cada uno (los ya enviados y los nuevos). */
async function watchOnAir(onRow){
  const sb=await client();
  const desde=Math.floor(Date.now()/10000)-1;
  let {data,error}=await sb.from('nombres_al_aire').select('nombre,turno,lugar,foto').gte('turno',desde).order('turno');
  if(error)({data,error}=await sb.from('nombres_al_aire').select('nombre,turno').gte('turno',desde).order('turno'));   // aún sin lugar/foto
  if(error)throw error;
  for(const r of data||[])onRow(r);
  sb.channel('nombres-al-aire')
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'nombres_al_aire'},p=>{if(p.new?.nombre)onRow(p.new);})
    .subscribe();
}

/* Franja de «Nombres guardados en vivo»: nombres con lugar, frases y agradecimientos (últimas 6 horas y los nuevos al instante). */
async function watchStrip(onRow){
  const sb=await client();
  const desde=new Date(Date.now()-6*3600000).toISOString();
  const {data,error}=await sb.from('franja_en_vivo').select('id,tipo,texto,lugar,creado').gte('creado',desde).order('creado');
  if(error)throw error;
  for(const r of data||[])onRow(r,true);
  sb.channel('franja-en-vivo').on('postgres_changes',{event:'INSERT',schema:'public',table:'franja_en_vivo'},p=>{if(p.new?.texto)onRow(p.new,false);}).subscribe();
}
/* Cliente con la sesión del panel privado (misma sesión que /admin en este navegador), para agregar nombres desde la pantalla del en vivo. */
let adminPromise=null;
function adminClient(){
  if(!configured)return Promise.reject(new Error('Supabase aún no está conectado.'));
  if(!adminPromise)adminPromise=client().then(()=>window.supabase.createClient(cfg.url.replace(/\/$/,''),cfg.anonKey,{auth:{persistSession:true,storageKey:'aldea-admin',autoRefreshToken:true}}));
  return adminPromise;
}

/* Nombres en vivo con Estelvia y el portal mágico: nombres, fotos, frases y agradecimientos de las últimas 2 horas y los nuevos al instante. */
async function watchElf(onRow){
  const sb=await client();
  const desde=new Date(Date.now()-2*3600000).toISOString();
  let {data,error}=await sb.from('nombres_duende').select('id,nombre,lugar,creado,tipo,texto,foto,pais').gte('creado',desde).order('creado');
  if(error)({data,error}=await sb.from('nombres_duende').select('id,nombre,lugar,creado').gte('creado',desde).order('creado'));   // aún sin el portal (actualizacion-nombres-portal.sql)
  if(error)throw error;
  for(const r of data||[])onRow(r,true);
  sb.channel('nombres-duende').on('postgres_changes',{event:'INSERT',schema:'public',table:'nombres_duende'},p=>{if(p.new?.nombre||p.new?.texto)onRow(p.new,false);}).subscribe();
}

/* En vivo «Fotos» (pantalla verde): fotos y agradecimientos de los últimos 30 minutos, y los nuevos al instante. */
async function watchFotos(onRow){
  const sb=await client();
  const desde=new Date(Date.now()-30*60000).toISOString();
  let {data,error}=await sb.from('fotos_aire').select('id,nombre,lugar,pais,genero,foto,tipo,texto,creado').gte('creado',desde).order('creado');
  if(error)({data,error}=await sb.from('fotos_aire').select('id,nombre,lugar,pais,genero,foto,creado').gte('creado',desde).order('creado'));   // aún sin agradecimientos
  if(error)throw error;
  for(const r of data||[])onRow(r,true);
  sb.channel('fotos-aire').on('postgres_changes',{event:'INSERT',schema:'public',table:'fotos_aire'},p=>{if(p.new?.nombre)onRow(p.new,false);}).subscribe();
}

/* Fotos de hoy (desde la medianoche de esta pantalla) para la meta del día y el muro de los niños buenos. */
async function fotosHoy(){
  const sb=await client();const d=new Date();d.setHours(0,0,0,0);
  let {data,error}=await sb.from('fotos_aire').select('id,nombre,lugar,foto,tipo,creado').gte('creado',d.toISOString()).order('creado',{ascending:false}).limit(300);
  if(error)({data,error}=await sb.from('fotos_aire').select('id,nombre,lugar,foto,creado').gte('creado',d.toISOString()).order('creado',{ascending:false}).limit(300));
  if(error)throw error;
  return (data||[]).filter(r=>r.foto&&r.tipo!=='gracias');
}

/* En vivo «✨ Portal mágico»: nombres, lugares y fotos enviados desde /admin (últimos 30 minutos y los nuevos al instante). */
async function watchPortal(onRow){
  const sb=await client();
  const desde=new Date(Date.now()-30*60000).toISOString();
  const {data,error}=await sb.from('portal_aire').select('id,nombre,lugar,pais,genero,foto,creado').gte('creado',desde).order('creado');
  if(error)throw error;
  for(const r of data||[])onRow(r,true);
  sb.channel('portal-aire').on('postgres_changes',{event:'INSERT',schema:'public',table:'portal_aire'},p=>{if(p.new?.nombre)onRow(p.new,false);}).subscribe();
}

/* Cuentos creados por los niños para el en vivo (supabase/actualizacion-cuentos-en-vivo.sql): los de la última hora y los nuevos al instante. */
async function watchCuentos(onRow){
  const sb=await client();
  const desde=new Date(Date.now()-60*60000).toISOString();
  const {data,error}=await sb.from('cuentos_aire').select('id,nombre,lugar,edad,genero,cuento,eleccion,creado').gte('creado',desde).order('creado');
  if(error)throw error;
  for(const r of data||[])onRow(r,true);
  sb.channel('cuentos-aire').on('postgres_changes',{event:'INSERT',schema:'public',table:'cuentos_aire'},p=>{if(p.new?.nombre)onRow(p.new,false);}).subscribe();
}
/* «🌍 Cuentos del mundo»: la fila con turnos del servidor y su hora (supabase/actualizacion-cuentos-del-mundo.sql).
   mundo() la lee; watchMundo(fn) avisa al instante cuando alguien transmite un cuento (y la pantalla vuelve a leer). */
/* desde: número del último cuento que ya tiene la pantalla (0 = la fila completa del día).
   incremental=true si el servidor devolvió solo los nuevos (supabase/actualizacion-cuentos-fila.sql). */
async function mundo(desde=0){
  const sb=await client(),t0=Date.now();
  let {data,error}=await sb.rpc('cuentos_mundo',desde?{p_desde:desde}:{});
  if(error&&desde)({data,error}=await sb.rpc('cuentos_mundo'));   // SQL anterior (sin p_desde): fila completa
  if(error)throw error;
  const t1=Date.now(),srv=new Date(data?.ahora).getTime();
  return {filas:data?.filas||[],cuentos:Number(data?.cuentos)||0,incremental:!!data?.incremental,offset:Number.isFinite(srv)?srv-(t0+t1)/2:0};
}
/* Cuenta al niño que creó su cuento (una vez por nombre + ciudad; supabase/actualizacion-contador-cuentos.sql). */
const contados=new Set();
async function countCuento(nombre,lugar){const k=`${nombre}|${lugar}`.toLowerCase();if(!configured||contados.has(k))return;contados.add(k);try{const sb=await client();await sb.rpc('contar_cuento',{p_nombre:nombre,p_lugar:lugar||''});}catch{}}
let mundoCh=null;
async function watchMundo(onChange){
  const sb=await client();if(mundoCh)return;
  /* Solo los cuentos NUEVOS y con sus datos: la pantalla los agrega sin volver a consultar. */
  mundoCh=sb.channel('cuentos-mundo').on('postgres_changes',{event:'INSERT',schema:'public',table:'cuentos_aire'},p=>{if(p.new?.id)onChange(p.new);}).subscribe();
}
async function sendCuento(st){
  const sb=await client();
  const {data,error}=await sb.rpc('enviar_cuento_aire',{p_nombre:st.nombre,p_lugar:st.lugar||'',p_edad:Number(st.edad)||null,p_genero:st.genero||'neutral',p_cuento:Number(st.cuento)||0,p_eleccion:st.eleccion?1:0});
  if(error)throw new Error(error.message||'No se pudo enviar el cuento.');
  return data;
}

/* Campeones de la partida (puntajes enviados desde /admin): los de los últimos 20 minutos y los nuevos al instante. */
async function watchScores(onRow){
  const sb=await client();
  const desde=new Date(Date.now()-20*60000).toISOString();
  const {data,error}=await sb.from('puntajes_quiz').select('id,nombre,puntaje,lugar,creado').gte('creado',desde).order('creado');
  if(error)throw error;
  for(const r of data||[])onRow(r,true);
  sb.channel('puntajes-quiz').on('postgres_changes',{event:'INSERT',schema:'public',table:'puntajes_quiz'},p=>{if(p.new?.nombre)onRow(p.new,false);}).subscribe();
}

/* Frases y preguntas para el público enviadas desde /admin: solo las nuevas, al instante. */
async function watchMessages(onRow){
  const sb=await client();
  sb.channel('mensajes-aire').on('postgres_changes',{event:'INSERT',schema:'public',table:'mensajes_aire'},p=>{if(p.new?.texto)onRow(p.new);}).subscribe();
}

/* Interruptor «Estoy en vivo» (tabla transmision, se cambia desde /admin). */
async function liveStatus(){
  const sb=await client();
  const {data,error}=await sb.from('transmision').select('en_vivo,tiktok_usuario,youtube').eq('id',1).maybeSingle();
  if(error)throw error;
  return data?{liveNow:!!data.en_vivo,tiktokUser:data.tiktok_usuario||'',youtube:data.youtube||''}:null;
}

/* «📺 Programación del canal»: parrilla y «Transmitir ahora» (tabla transmision). Llama a onRow con la fila al abrir,
   al instante cuando cambias algo en /admin y, por si se corta el aviso, cada 60 s. Sin la actualización SQL: onRow(null). */
async function watchPrograma(onRow){
  const sb=await client();let cols='programa,forzado_modo,forzado_arg,forzado_titulo,forzado_hasta,conduce_hasta,conduce_video,radio_sesion,radio_titulo,radio_hasta,radio_video';
  const load=async()=>{let {data,error}=await sb.from('transmision').select(cols).eq('id',1).maybeSingle();
    if(error&&/radio_/.test(cols)){cols=cols.replace(',radio_sesion,radio_titulo,radio_hasta,radio_video','');({data,error}=await sb.from('transmision').select(cols).eq('id',1).maybeSingle());}   // aún sin actualizacion-radio-en-vivo.sql
    if(error&&/conduce_/.test(cols)){cols='programa,forzado_modo,forzado_arg,forzado_titulo,forzado_hasta';({data,error}=await sb.from('transmision').select(cols).eq('id',1).maybeSingle());}   // aún sin actualizacion-en-vivo-web.sql
    onRow(error?null:data||null);};
  await load();
  sb.channel('programa-canal').on('postgres_changes',{event:'UPDATE',schema:'public',table:'transmision'},p=>{if(p.new)onRow(p.new);}).subscribe();
  setInterval(()=>load().catch(()=>{}),60000);
}

/* Nombres grabados desde el panel privado: se suman a la lista de Santa (window.SANTA_NAME_AUDIO),
   que comparten el en vivo, las tarjetas, los videos y las llamadas. */
async function extraNames(){
  const sb=await client();
  const {data,error}=await sb.from('nombres_grabados').select('nombre,genero,url,duracion').order('nombre');
  if(error)throw error;
  return (data||[]).map(r=>({name:r.nombre,gender:r.genero==='girl'?'girl':'boy',src:r.url,duration:Number(r.duracion)||1,lead:0.025,uploaded:true}));
}
if(configured&&Array.isArray(window.SANTA_NAME_AUDIO)){
  extraNames().then(rows=>{
    const cat=window.SANTA_NAME_AUDIO,have=new Set(cat.map(r=>r.name.toLocaleLowerCase('es')));
    let n=0;for(const r of rows)if(!have.has(r.name.toLocaleLowerCase('es'))){cat.push(r);have.add(r.name.toLocaleLowerCase('es'));n++;}
    if(n)window.dispatchEvent(new CustomEvent('aldea:live-names',{detail:{extra:n}}));
  }).catch(()=>{});
}

/* Token de la cuenta con la que se inició sesión en la web (aldea-cuenta.js la guarda con la clave «aldea-cuenta»).
   Si no hay, sirve la sesión del creador (/admin). Lo usa la radio en vivo para comprobar que quien escucha tiene cuenta. */
let userPromise=null;
/* Un solo cliente por página para la sesión de la cuenta: si hubiera dos sobre la misma clave, los dos renovarían la sesión
   con el mismo permiso, Supabase lo tomaría como robado y cerraría la sesión (y pediría correo y código otra vez).
   Si la página tiene aldea-cuenta.js se usa el suyo; si no (consola, locutor, Music), uno que también la mantiene viva. */
function cuentaClient(){
  if(window.ALDEA_CUENTA?.sb)return window.ALDEA_CUENTA.sb().catch(()=>null).then(c=>c||soloCuenta());
  return Promise.resolve(soloCuenta());}
let soloC=null;
function soloCuenta(){return soloC||(soloC=window.supabase.createClient(cfg.url.replace(/\/$/,''),cfg.anonKey,{auth:{persistSession:true,storageKey:'aldea-cuenta',autoRefreshToken:true,detectSessionInUrl:false}}));}
/* 🎙 Locutor: el creador (sesión de /admin) o quien activó con su correo uno de los 10 Pases Mágicos de regalo
   (sesión de la web en este navegador). Devuelve el cliente con el que la consola transmite y lee los mensajes. */
let locMemo=null;
async function locutorClient(){
  if(locMemo&&Date.now()-locMemo.t<60000)return locMemo.c;
  if(await adminVerified().catch(()=>false)){const c=await adminClient();locMemo={c,t:Date.now(),who:'admin'};return c;}
  await client();
  let raw=null;try{raw=localStorage.getItem('aldea-cuenta');}catch{}
  if(!raw)throw new Error('Entra primero a la web con tu correo (botón «Entrar») en este navegador y vuelve a abrir la consola.');
  if(!userPromise)userPromise=cuentaClient();
  const c=await userPromise;const s=(await c.auth.getSession()).data.session;
  if(!s)throw new Error('Tu sesión venció: entra otra vez a la web con tu correo y vuelve a abrir la consola.');
  const {data,error}=await c.rpc('es_locutor');
  if(error)throw new Error('Falta activar los locutores: ejecuta supabase/actualizacion-locutores.sql en Supabase.');
  if(data!==true)throw new Error('Tu cuenta no tiene un Pase Mágico de locutor. Pídele al creador que te envíe uno.');
  locMemo={c,t:Date.now(),who:s.user?.email||'locutor'};return c;}
async function locutorName(){try{await locutorClient();return locMemo?.who||'';}catch{return '';}}
/* ¿Quien abre esta página es el creador? Vale la sesión de /admin o la de su cuenta en la web; lo confirma el servidor (es_admin). */
async function creadorVerified(){
  if(await adminVerified().catch(()=>false))return true;
  try{await client();if(!localStorage.getItem('aldea-cuenta'))return false;
    if(!userPromise)userPromise=cuentaClient();const sb=await userPromise;
    const {data:{session}}=await sb.auth.getSession();if(!session)return false;
    const {data}=await sb.rpc('es_admin');return data===true;}catch{return false;}
}
async function userToken(){
  try{
    await client();
    const has=k=>{try{return !!localStorage.getItem(k);}catch{return false;}};
    if(has('aldea-cuenta')){
      if(!userPromise)userPromise=cuentaClient();
      const t=(await (await userPromise).auth.getSession()).data.session?.access_token;if(t)return t;}
    if(has('aldea-admin')){const t=(await (await adminClient()).auth.getSession()).data.session?.access_token;if(t)return t;}
  }catch{}
  return '';}
window.ALDEA_DB={creadorVerified,locutorClient,locutorName,userToken,configured,extraNames,client,saveLetter,countVideo,registerName,redeemCode,syncCodes,verifyCode,validateCodes,adminVerified,watchCounters,liveNames,liveStatus,watchPrograma,watchOnAir,watchElf,watchFotos,watchPortal,watchCuentos,sendCuento,mundo,watchMundo,countCuento,fotosHoy,watchScores,watchMessages,watchStrip,adminClient,staticCodes:cfg.codigosEstaticos!==false};

/* Cada video generado (lista de los buenos, escenas, tarjeta de Navidad, editor) suma 1. */
const share=window.SANTA_VIDEO_SHARE;
if(share&&configured){const original=share.update.bind(share);share.update=(id,blob,...rest)=>{if(blob)countVideo(id);return original(id,blob,...rest);};}
/* Nombres escritos en la web (para ver en el panel cuáles faltan grabar). */
window.addEventListener('aldea:kid-name',e=>{if(e.detail?.name)registerName(e.detail.name,e.detail.recorded);});

/* Contadores en el inicio */
function counters(){
  const box=document.getElementById('live-counters');if(!box)return;
  if(!configured){box.hidden=true;return;}
  const fmt=n=>Number(n||0).toLocaleString('es-PE');
  const set=(key,value,bump)=>{const el=box.querySelector(`[data-counter="${key}"]`);if(!el)return;el.textContent=fmt(value);if(bump){el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump');}};
  watchCounters((t,changed)=>{box.hidden=false;set('videos',t.videos,changed==='videos');set('cartas',t.cartas,changed==='cartas');}).catch(()=>{box.hidden=true;});
}
(window.ALDEA_WHEN_SHOWN||((i,f)=>f()))('inicio',counters);
})();
