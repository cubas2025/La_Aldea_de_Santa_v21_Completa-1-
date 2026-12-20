(() => {
'use strict';
/* Panel privado del creador: cartas, nombres nuevos y códigos de acceso (Supabase).
   La protección real la dan Supabase Auth + las reglas RLS: aunque alguien abra esta página,
   sin tu usuario administrador no puede leer nada. */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const cfg=window.ALDEA_SUPABASE||{};
const configured=/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)\/?$/i.test(cfg.url||'')&&String(cfg.anonKey||'').length>20;
const LIB='/vendor/supabase-js-2.45.4.js';
const TYPES={1:'Combo 1 · video corto + 30 libros',2:'Paquete 2 · video 3 min',3:'Paquete 2 + 30 libros',4:'Paquete 3 · video 5 min',5:'Paquete 3 + 30 libros'};
const ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PAGE=50;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>v?new Date(v).toLocaleString('es-PE',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
let sb=null,toastTimer=0;
function toast(t){const el=$('#ad-toast');el.textContent=t;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.hidden=true;},4000);}
const show=id=>{for(const s of ['#ad-setup','#ad-login','#ad-app'])$(s).hidden=s!==id;$('#ad-logout').hidden=id!=='#ad-app';const o=$('#ad-open-app');if(o)o.hidden=id!=='#ad-app';};
/* El administrador tiene acceso total a la app en este dispositivo mientras su sesión de /admin esté abierta:
   la web lo confirma con el servidor (aldea-db.js → adminVerified), así que aquí no se guarda nada. */
function grantAdminAccess(){}

function loadLib(){return new Promise((res,rej)=>{if(window.supabase?.createClient)return res();const s=document.createElement('script');s.src=LIB;s.crossOrigin='anonymous';s.onload=res;s.onerror=()=>rej(new Error('No se pudo cargar Supabase.'));document.head.append(s);});}

async function start(){
  if(!configured){show('#ad-setup');return;}
  await loadLib();
  sb=window.supabase.createClient(cfg.url.replace(/\/$/,''),cfg.anonKey,{auth:{persistSession:true,storageKey:'aldea-admin',autoRefreshToken:true}});
  const {data:{session}}=await sb.auth.getSession();
  if(session)await enter(session.user);else show('#ad-login');
}
async function enter(user){
  const {data,error}=await sb.from('admins').select('user_id').eq('user_id',user.id).maybeSingle();
  if(error||!data){await sb.auth.signOut();show('#ad-login');$('#ad-login-status').textContent='Esta cuenta no es administradora. Revisa el último paso de supabase/esquema.sql.';return;}
  grantAdminAccess();show('#ad-app');setTimeout(stickyVars,50);let last='';try{last=localStorage.getItem('aldea-admin-tab')||'';}catch{}
  openTab(location.hash==='#transmision'?'transmision':$(`[data-tab="${last}"]`)?last:'resumen');refreshUnread();   // abre en la última pestaña usada
}
$('#ad-login-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,st=$('#ad-login-status'),btn=f.querySelector('button');btn.disabled=true;st.textContent='Entrando…';
  const {data,error}=await sb.auth.signInWithPassword({email:f.email.value.trim(),password:f.password.value});
  btn.disabled=false;f.password.value='';
  if(error){st.textContent='Correo o contraseña incorrectos.';return;}
  st.textContent='';await enter(data.user);
});
$('#ad-logout').addEventListener('click',async()=>{await sb.auth.signOut();show('#ad-login');});

/* Pestañas */
function openTab(name){
  for(const b of $$('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===name));
  for(const p of $$('[data-pane]'))p.hidden=p.dataset.pane!==name;
  ({resumen:loadStats,cartas:()=>loadLetters(true),nombres:loadNames,lista:loadCatalog,codigos:()=>loadCodes(true),cuentas:()=>loadAcc(true),pases:loadPases,destello:loadDst,ranking:loadRk,transmision:()=>{loadLive();loadAir();},programa:loadProg})[name]?.();
}
for(const b of $$('[data-tab]'))b.addEventListener('click',()=>{openTab(b.dataset.tab);try{localStorage.setItem('aldea-admin-tab',b.dataset.tab);}catch{}});
/* Alturas reales de la cabecera y las pestañas (para que las barras fijas no se tapen en el celular) */
function stickyVars(){const h=document.querySelector('.admin-header')?.offsetHeight||52,t=document.querySelector('.admin-tabs')?.offsetHeight||56;document.documentElement.style.setProperty('--ad-hh',h+'px');document.documentElement.style.setProperty('--ad-th',t+'px');}
addEventListener('resize',stickyVars);setTimeout(stickyVars,300);
/* Accesos rápidos de Transmisión: saltan a la tarjeta (cómodo en el celular) */
for(const a of $$('.ad-jump a'))a.addEventListener('click',e=>{e.preventDefault();document.querySelector(a.getAttribute('href'))?.scrollIntoView({behavior:'smooth',block:'start'});});
const chips=(attr,cb)=>{for(const b of $$(`[data-${attr}]`))b.addEventListener('click',()=>{for(const o of $$(`[data-${attr}]`))o.setAttribute('aria-pressed',String(o===b));cb(b.dataset[attr]);});};

/* Lista de Santa: los nombres que Santa dice con su voz (los de la web + los grabados desde aquí). */
const CAT=window.SANTA_NAME_AUDIO||[];
const fold=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLocaleLowerCase('es').trim();
const catHas=n=>CAT.some(r=>fold(r.name)===fold(n));
let catLetter='',catPlayer=null,extrasLoaded=false;
async function loadCatalog(){
  if(!extrasLoaded){extrasLoaded=true;try{const {data}=await sb.from('nombres_grabados').select('nombre,genero,url,duracion');for(const r of data||[])if(!catHas(r.nombre))CAT.push({name:r.nombre,gender:r.genero,src:r.url,duration:r.duracion,lead:.025,uploaded:true});}catch{}}
  const box=$('#ad-cat-letters');
  if(!box.childElementCount){const L=[...new Set(CAT.map(r=>fold(r.name)[0]?.toUpperCase()).filter(Boolean))].sort();box.innerHTML=['Todos',...L].map(l=>`<button type="button" data-letter="${l==='Todos'?'':l}" aria-pressed="${l==='Todos'}">${l}</button>`).join('');
    box.addEventListener('click',e=>{const b=e.target.closest('[data-letter]');if(!b)return;catLetter=b.dataset.letter;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));renderCatalog();});}
  renderCatalog();
}
function renderCatalog(){
  const q=fold($('#ad-cat-search').value),all=[...CAT].sort((a,b)=>a.name.localeCompare(b.name,'es'));
  const list=all.filter(r=>(!q||fold(r.name).includes(q))&&(!catLetter||fold(r.name)[0]?.toUpperCase()===catLetter));
  const up=CAT.filter(r=>r.uploaded).length;
  $('#ad-cat-count').textContent=`${CAT.length.toLocaleString('es-PE')} nombres grabados${up?` (${up} subidos desde aquí)`:''} · mostrando ${list.length.toLocaleString('es-PE')}`;
  $('#ad-cat-list').innerHTML=list.slice(0,600).map(r=>`<button type="button" class="ad-cat-name" data-play="${esc(r.src)}" title="Escuchar a Santa">▶ ${esc(r.name)} <small>${r.gender==='girl'?'niña':'niño'}${r.uploaded?' · subido':''}</small></button>`).join('')+(list.length>600?`<p class="fine">Escribe más letras para ver el resto (${list.length-600} más).</p>`:'');
  const raw=$('#ad-cat-search').value.trim(),exact=raw&&CAT.some(r=>fold(r.name)===q);
  const card=$('#ad-rec');card.hidden=!raw||exact;
  if(!card.hidden){$('#ad-rec-title').textContent=`«${raw}» no está grabado`;if(!recBlob)card.nombre.value=raw.charAt(0).toLocaleUpperCase('es')+raw.slice(1);}
}
$('#ad-cat-search').addEventListener('input',renderCatalog);
$('#ad-cat-list').addEventListener('click',e=>{const b=e.target.closest('[data-play]');if(!b)return;catPlayer?.pause();catPlayer=new Audio(b.dataset.play);catPlayer.play().catch(()=>toast('No se pudo reproducir.'));});

/* Grabar o subir: se convierte a WAV 44,1 kHz mono, se quitan los silencios del inicio y del final y se iguala el volumen. */
let recBlob=null,recDur=0,recorder=null;
async function toWav(input){
  const ac=new (window.AudioContext||window.webkitAudioContext)();
  const src=await ac.decodeAudioData(await input.arrayBuffer());ac.close?.();
  const RATE=44100,off=new OfflineAudioContext(1,Math.ceil(src.duration*RATE),RATE),node=off.createBufferSource();
  node.buffer=src;node.connect(off.destination);node.start();
  const d=(await off.startRendering()).getChannelData(0),win=441,rms=[];
  for(let i=0;i<d.length;i+=win){let s=0;for(let j=i;j<Math.min(i+win,d.length);j++)s+=d[j]*d[j];rms.push(Math.sqrt(s/win));}
  const top=Math.max(...rms),thr=top*.06;let a=rms.findIndex(v=>v>thr),b=rms.length-1-[...rms].reverse().findIndex(v=>v>thr);
  if(a<0)throw new Error('No se escucha ninguna voz en el audio.');
  const s0=Math.max(0,a*win-Math.round(.025*RATE)),s1=Math.min(d.length,(b+1)*win+Math.round(.08*RATE));
  const clip=d.slice(s0,s1);let peak=0;for(const v of clip)peak=Math.max(peak,Math.abs(v));
  const g=peak>0?.9/peak:1,fade=Math.round(.008*RATE);
  for(let i=0;i<clip.length;i++){let v=clip[i]*g;if(i<fade)v*=i/fade;if(i>clip.length-fade)v*=(clip.length-i)/fade;clip[i]=v;}
  const buf=new ArrayBuffer(44+clip.length*2),v=new DataView(buf),w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i));};
  w(0,'RIFF');v.setUint32(4,36+clip.length*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,clip.length*2,true);
  for(let i=0;i<clip.length;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,clip[i]))*32767,true);
  if(clip.length/RATE>4)throw new Error('El audio dura más de 4 segundos: graba solo el nombre.');
  return {blob:new Blob([buf],{type:'audio/wav'}),duration:+(clip.length/RATE).toFixed(3)};
}
async function useAudio(input){
  const st=$('#ad-rec-status');st.textContent='Preparando el audio…';
  try{const r=await toWav(input);recBlob=r.blob;recDur=r.duration;const p=$('#ad-rec-preview');p.src=URL.createObjectURL(recBlob);p.hidden=false;$('#ad-rec-save').disabled=false;st.textContent=`✓ Listo (${recDur} s). Escúchalo y pulsa «Guardar».`;}
  catch(e){recBlob=null;$('#ad-rec-save').disabled=true;st.textContent=e.message||'No se pudo leer ese audio.';}
}
$('#ad-rec-file').addEventListener('change',e=>{const f=e.target.files[0];if(f)useAudio(f);e.target.value='';});
$('#ad-rec-mic').addEventListener('click',async e=>{
  const btn=e.currentTarget;
  if(recorder?.state==='recording'){recorder.stop();return;}
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true}});
    const chunks=[];recorder=new MediaRecorder(stream);
    recorder.ondataavailable=ev=>chunks.push(ev.data);
    recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());btn.textContent='🎙 Grabar con el micrófono';useAudio(new Blob(chunks,{type:recorder.mimeType}));};
    recorder.start();btn.textContent='⏹ Detener grabación';$('#ad-rec-status').textContent='Grabando… di solo el nombre y pulsa «Detener».';
  }catch{$('#ad-rec-status').textContent='No se pudo usar el micrófono. Revisa el permiso del navegador.';}
});
$('#ad-rec').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,st=$('#ad-rec-status'),name=f.nombre.value.trim().replace(/\s+/g,' ');
  if(!recBlob||!name)return;if(catHas(name)){st.textContent=`«${name}» ya está en la lista.`;return;}
  const btn=$('#ad-rec-save');btn.disabled=true;st.textContent='Subiendo…';
  const path=`santa/${fold(name).replace(/[^a-z0-9]+/g,'-')}-${Date.now()}.wav`;
  const up=await sb.storage.from('nombres-santa').upload(path,recBlob,{contentType:'audio/wav',upsert:false});
  if(up.error){btn.disabled=false;st.textContent='No se pudo subir. ¿Ejecutaste supabase/actualizacion-grabar-nombres.sql?';return;}
  const url=sb.storage.from('nombres-santa').getPublicUrl(path).data.publicUrl;
  const {error}=await sb.from('nombres_grabados').insert({nombre:name,genero:f.genero.value,url,duracion:recDur});
  if(error){btn.disabled=false;st.textContent='Se subió el audio, pero no se pudo guardar el nombre. ¿Ejecutaste supabase/actualizacion-grabar-nombres.sql?';return;}
  await sb.from('nombres_registrados').update({grabado:true}).ilike('nombre',name);
  CAT.push({name,gender:f.genero.value,src:url,duration:recDur,lead:.025,uploaded:true});
  recBlob=null;$('#ad-rec-preview').hidden=true;btn.disabled=true;
  toast(`✓ «${name}» ya está en la lista de Santa.`);st.textContent='';$('#ad-cat-search').value=name;renderCatalog();
});

/* Nombres guardados en vivo (nombre, lugar, foto, frases y agradecimientos): panel compartido con la pantalla del en vivo. */
let savedMounted=false;
function loadAir(){if(savedMounted||!window.SAVED_LIVE_PANEL)return;savedMounted=true;window.SAVED_LIVE_PANEL.mount($('#ad-saved'),{getSb:async()=>sb,catalog:CAT,onToast:t=>{if(t.startsWith('✓'))toast(t);}});}

/* Frases y preguntas para el público: salen al instante y se leen en voz alta. */
$('#ad-msg-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,st=$('#ad-msg-status'),texto=f.texto.value.trim().slice(0,300),tipo=['pregunta','animacion'].includes(f.tipo.value)?f.tipo.value:'frase';
  if(!texto){st.textContent='Escribe la frase o la pregunta.';return;}
  st.textContent='Enviando…';const {error}=await sb.from('mensajes_aire').insert({texto,tipo});
  if(error){st.textContent=tipo==='animacion'?'No se pudo enviar. Ejecuta una vez supabase/actualizacion-animacion-promo.sql en Supabase.':'No se pudo enviar. ¿Ejecutaste supabase/actualizacion-mensajes.sql?';return;}
  f.texto.value='';st.textContent=tipo==='animacion'?'✓ Guardada: Sabelín la dirá en la siguiente animación entre partidas.':`✓ ${tipo==='pregunta'?'Pregunta enviada':'Frase enviada'}: ya está saliendo en la transmisión.`;toast(tipo==='animacion'?'Frase en fila para la animación.':'Enviado al aire.');
});

/* Promocionar libros: frases listas (libros-promo.js) para el en vivo «Colores»; el creador agrega el precio. */
(()=>{const form=$('#ad-promo-form');if(!form)return;const P=window.ALDEA_LIBROS_PROMO||{colorear:[],cuentos:[]},pick=$('#ad-promo-pick');
  const list=()=>P[form.libro.value]||[],fill=()=>{pick.innerHTML=list().map((t,i)=>`<option value="${i}">${i+1}. ${t.replace(/[<&]/g,c=>c==='<'?'&lt;':'&amp;').slice(0,90)}${t.length>90?'…':''}</option>`).join('');put();};
  const put=()=>{form.texto.value=list()[+pick.value]||'';};
  for(const r of form.querySelectorAll('[name="libro"]'))r.addEventListener('change',fill);
  pick.addEventListener('change',put);
  $('#ad-promo-rand').addEventListener('click',()=>{const n=list().length;if(!n)return;pick.value=String(Math.floor(Math.random()*n));put();});
  fill();
  form.addEventListener('submit',async e=>{e.preventDefault();const st=$('#ad-promo-status'),texto=form.texto.value.trim().slice(0,300);
    if(!texto){st.textContent='Elige o escribe la frase.';return;}
    st.textContent='Enviando…';const {error}=await sb.from('mensajes_aire').insert({texto,tipo:'promo'});
    if(error){st.textContent='No se pudo enviar. Ejecuta una vez supabase/actualizacion-animacion-promo.sql en Supabase.';return;}
    st.textContent='✓ Promoción enviada: ya sale en el en vivo «Colores».';toast('Promoción enviada.');});
})();

/* Campeones de la partida: «Nombre — puntaje» o «Nombre — puntaje — lugar», uno por línea. */
$('#ad-score-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,st=$('#ad-score-status');
  const rows=f.puntajes.value.split(/\n+/).map(l=>l.trim()).filter(Boolean).slice(0,20).map(l=>{const m=l.split(/\s+[—–-]\s+/);const n=m.findIndex(x=>/^\d{1,2}(\s*\/\s*10)?$/.test(x.trim()));
    if(n<1)return null;return {nombre:m.slice(0,n).join(' ').trim().slice(0,60),puntaje:Math.min(10,Math.max(0,parseInt(m[n],10))),lugar:(m.slice(n+1).join(', ')||'').trim().slice(0,60)};}).filter(Boolean);
  if(!rows.length){st.textContent='Escribe una línea por persona: «María López — 9».';return;}
  st.textContent='Enviando…';const {error}=await sb.from('puntajes_quiz').insert(rows);
  if(error){st.textContent='No se pudo enviar. ¿Ejecutaste supabase/actualizacion-puntajes.sql?';return;}
  f.puntajes.value='';st.textContent=`✓ ${rows.length===1?'Enviado':`Enviados ${rows.length} campeones`}. Ya están saliendo en la transmisión.`;toast('Campeones enviados.');
});

/* Nombres en vivo · portal mágico: nombres (con bandera), foto + nombre, frases y agradecimientos para la transmisión «Nombres». */
const PAIS=window.ALDEA_PAISES,FRASES=window.ALDEA_NOMBRES_FRASES||[];
const elfForm=$('#ad-elf-form');
const elfKind=()=>elfForm.kind.value;
function elfLines(){const def=elfForm.lugar.value.trim().slice(0,80);   // «Nombre — Lugar», «Nombre, Ciudad, País», «Nombre de Lima»…
  return elfForm.nombres.value.split(/\n+/).map(l=>l.trim()).filter(Boolean).slice(0,30).map(l=>{const r=PAIS?.split?PAIS.split(l,def):{nombre:l,lugar:def};const nombre=r.nombre.slice(0,80),lugar=(r.lugar||def).slice(0,80);return {nombre,lugar,pais:PAIS?.detect(lugar)||''};}).filter(r=>r.nombre);}
function elfFlags(){const box=elfForm.querySelector('.ad-portal-flags');
  box.innerHTML=elfLines().map(r=>`<span>${r.pais?`<img src="${esc(PAIS.flag(r.pais))}" alt="">`:r.lugar?'🌎':'✉️'} ${esc(r.nombre)}${r.lugar&&!r.pais?' <small>(país no reconocido)</small>':''}</span>`).join('');}
elfForm.nombres.addEventListener('input',elfFlags);elfForm.lugar.addEventListener('input',elfFlags);
for(const r of elfForm.querySelectorAll('[name=kind]'))r.addEventListener('change',()=>{for(const f of elfForm.querySelectorAll('fieldset[data-kind]'))f.hidden=f.dataset.kind!==elfKind();$('#ad-elf-status').textContent='';});
const fsel=$('#ad-portal-frases');fsel.innerHTML+=FRASES.map((t,i)=>`<option value="${i}">${esc(t.length>90?t.slice(0,88)+'…':t)}</option>`).join('');
fsel.addEventListener('change',()=>{if(fsel.value!=='')elfForm.texto.value=FRASES[+fsel.value];});
$('#ad-portal-random').addEventListener('click',()=>{if(FRASES.length)elfForm.texto.value=FRASES[Math.floor(Math.random()*FRASES.length)];});
let elfPhoto=null;
const fFlag=document.createElement('p');fFlag.className='fine ad-portal-flags';elfForm.flugar.closest('.two-fields').after(fFlag);
function fotoFlag(){const l=elfForm.flugar.value.trim(),c=PAIS?.detect(l)||'';fFlag.innerHTML=!l?'Sin foto también se envía: sale el nombre con la bandera de su país.':c?`<span><img src="${esc(PAIS.flag(c))}" alt=""> ${esc(PAIS.name(c))}</span>`:'<span>🌎 país no reconocido (sale sin bandera)</span>';}
elfForm.flugar.addEventListener('input',fotoFlag);fotoFlag();
elfForm.foto.addEventListener('change',()=>{const f=elfForm.foto.files[0];if(!f)return;elfPhoto=f;const p=elfForm.querySelector('.ad-portal-prev');p.src=URL.createObjectURL(f);p.hidden=false;});
/* Video con la foto: plantillas de pantalla verde (vista previa y descarga). */
const CHROMA=window.ALDEA_CHROMA,tplSel=$('#ad-tpl-sel'),tplCv=$('#ad-tpl-canvas'),tplSt=$('#ad-tpl-status'),tplProg=$('#ad-tpl-prog');let tplScene=null,tplBusy=false;
if(CHROMA)tplSel.innerHTML=Object.entries(CHROMA.TEMPLATES).map(([id,t])=>`<option value="${id}">${esc(t.title)}</option>`).join('');
function tplOpts(){const lugar=elfForm.flugar.value.trim();const code=PAIS?.detect(lugar)||'',nombre=elfForm.fnombre.value.trim();
  const F=window.ALDEA_FOTOS||{},sp=window.SANTA_LIST_SPEECH,w=nombre.split(/\s+/),voice=sp&&nombre?(sp.find(CAT,nombre)||(w.length>2&&sp.find(CAT,w.slice(0,2).join(' ')))||sp.find(CAT,w[0])||null):null,girl=voice?.gender==='girl';
  // video mudo + la voz grabada de Santa: «¿Quién acaba de ingresar es…?» + nombre + «¡Felicidades!…»
  return {template:tplSel.value,photo:elfPhoto?URL.createObjectURL(elfPhoto):'',nombre,lugar,flag:PAIS?.flag(code)||'',voice,frase1:girl&&F.frase1Nina?F.frase1Nina:F.frase1,frase2:girl&&F.frase2Nina?F.frase2Nina:F.frase2};}
function tplReady(){if(!CHROMA?.supported()){tplSt.textContent='Este navegador no puede mostrar la plantilla (falta WebGL). Usa Chrome o Edge.';return false;}
  if(!elfPhoto){tplSt.textContent='Primero elige la foto.';return false;}return true;}
$('#ad-tpl-preview').addEventListener('click',async()=>{if(tplBusy||!tplReady())return;tplScene?.stop();tplSt.textContent='Cargando la plantilla…';
  try{tplCv.hidden=false;tplScene=await CHROMA.felicitacion({...tplOpts(),canvas:tplCv});tplSt.textContent='';}catch(e){tplSt.textContent=e.message;}});
$('#ad-tpl-download').addEventListener('click',async()=>{if(tplBusy||!tplReady())return;tplScene?.stop();tplBusy=true;tplProg.hidden=false;tplProg.value=0;
  tplSt.textContent='Grabando el video… (tarda lo mismo que dura, unos 8 a 10 segundos; no cambies de pestaña)';
  try{const o=tplOpts(),sc=await CHROMA.felicitacion({...o,canvas:document.createElement('canvas'),record:true,onProgress:v=>{tplProg.value=Math.round(v*100);}}),{blob,ext}=await sc.done;
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`santa-${(o.nombre||'foto').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/gi,'-').toLowerCase()}.${ext}`;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);tplSt.textContent=`✓ Video descargado (${ext.toUpperCase()}).`;}
  catch(e){tplSt.textContent=e.message||'No se pudo grabar el video.';}finally{tplBusy=false;tplProg.hidden=true;}});
async function shrinkPhoto(file){const url=URL.createObjectURL(file);
  try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('No se pudo leer la foto.'));i.src=url;});
    const k=Math.min(1,900/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);return await new Promise(res=>c.toBlob(res,'image/jpeg',.86));}finally{URL.revokeObjectURL(url);}}
elfForm.addEventListener('submit',async e=>{
  e.preventDefault();const f=elfForm,st=$('#ad-elf-status'),kind=elfKind(),btn=f.querySelector('[type=submit]');let rows=[],done='';
  if(kind==='nombre'){rows=elfLines().map(r=>({tipo:'nombre',...r}));if(!rows.length){st.textContent='Escribe al menos un nombre.';return;}done=rows.length===1?'Nombre enviado':`${rows.length} nombres enviados`;}
  else if(kind==='foto'){const nombre=f.fnombre.value.trim().slice(0,80),lugar=f.flugar.value.trim().slice(0,80);
    if(!nombre){st.textContent='Escribe el nombre.';return;}
    // con foto → el portal se abre con la foto; sin foto → sale el nombre con la bandera de su país
    rows=[{tipo:elfPhoto?'foto':'nombre',nombre,lugar,pais:PAIS?.detect(lugar)||''}];done=elfPhoto?'Foto enviada':(rows[0].pais?'Nombre enviado con su bandera':'Nombre enviado');}
  else if(kind==='frase'){const texto=f.texto.value.trim().slice(0,300);if(!texto){st.textContent='Escribe o elige una frase.';return;}rows=[{tipo:'frase',nombre:'',lugar:'',texto}];done='Frase enviada';}
  else{const nombre=f.gnombre.value.trim().slice(0,80),lugar=f.glugar.value.trim().slice(0,80),texto=f.gtexto.value.trim().slice(0,300);
    if(!nombre&&!texto){st.textContent='Escribe el nombre del donador o el mensaje.';return;}rows=[{tipo:'gracias',nombre,lugar,texto,pais:PAIS?.detect(lugar)||''}];done='Agradecimiento enviado';}
  const withPhoto=kind==='foto'&&!!elfPhoto;btn.disabled=true;st.textContent=withPhoto?'Subiendo la foto…':'Enviando…';
  try{
    if(withPhoto){const blob=await shrinkPhoto(elfPhoto),path=`portal-${Date.now()}-${Math.random().toString(36).slice(2,8)}.jpg`;
      const up=await sb.storage.from('fotos-en-vivo').upload(path,blob,{contentType:'image/jpeg',upsert:false});
      if(up.error)throw new Error('No se pudo subir la foto. ¿Ejecutaste supabase/actualizacion-nombres-guardados.sql?');
      rows[0].foto=sb.storage.from('fotos-en-vivo').getPublicUrl(path).data.publicUrl;}
    let {error}=await sb.from('nombres_duende').insert(rows);
    if(error&&rows[0].tipo==='nombre'){({error}=await sb.from('nombres_duende').insert(rows.map(r=>({nombre:r.nombre,lugar:r.lugar}))));if(!error)done+=' (sin bandera: ejecuta supabase/actualizacion-nombres-portal.sql)';}
    if(error)throw new Error('No se pudo enviar. ¿Ejecutaste supabase/actualizacion-nombres-portal.sql?');
    if(kind==='nombre'){f.nombres.value='';elfFlags();}else if(kind==='foto'){elfPhoto=null;f.foto.value='';f.fnombre.value='';f.flugar.value='';f.querySelector('.ad-portal-prev').hidden=true;}
    else if(kind==='frase'){f.texto.value='';fsel.value='';}else{f.gnombre.value='';f.glugar.value='';f.gtexto.value='';}
    st.textContent=`✓ ${done}. Sale en «Nombres en vivo» en su turno.`;toast(`${done}.`);
  }catch(err){st.textContent=err.message;}finally{btn.disabled=false;}
});

/* Fotos en vivo (pantalla verde): foto + nombre; Santa lo dice con su voz grabada. Tabla aparte: fotos_aire. */
const fotoForm=$('#ad-foto-form'),FOTOS=window.ALDEA_FOTOS||{},SP=window.SANTA_LIST_SPEECH;let fotoFile=null,fotoAudio=[];
$('#ad-foto-names').innerHTML=CAT.slice().sort((a,b)=>a.name.localeCompare(b.name,'es')).map(r=>`<option value="${esc(r.name)}">`).join('');
function fotoVoice(){const n=fotoForm.nombre.value.trim(),w=n.split(/\s+/);if(!n||!SP)return null;return SP.find(CAT,n)||(w.length>2&&SP.find(CAT,w.slice(0,2).join(' ')))||SP.find(CAT,w[0])||null;}
function fotoVoiceInfo(){const el=fotoForm.querySelector('.ad-foto-voice'),n=fotoForm.nombre.value.trim();if(!n){el.textContent='';return;}
  const r=fotoVoice();if(r){fotoForm.genero.value=r.gender==='girl'?'girl':'boy';el.textContent=`🔊 Santa tiene grabado «${r.name}».`;}
  else el.textContent='⚠️ Santa no tiene este nombre grabado: lo dirá la voz del narrador. Puedes grabarlo en «Grabar nombres».';}
fotoForm.nombre.addEventListener('input',fotoVoiceInfo);
fotoForm.foto.addEventListener('change',()=>{const f=fotoForm.foto.files[0];if(!f)return;fotoFile=f;const p=fotoForm.querySelector('.ad-portal-prev');p.src=URL.createObjectURL(f);p.hidden=false;});
$('#ad-foto-listen').addEventListener('click',async()=>{for(const a of fotoAudio)a.pause();const r=fotoVoice(),girl=fotoForm.genero.value==='girl';
  const list=[girl&&FOTOS.frase1Nina?FOTOS.frase1Nina:FOTOS.frase1,r?.src,girl&&FOTOS.frase2Nina?FOTOS.frase2Nina:FOTOS.frase2].filter(Boolean);fotoAudio=list.map(s=>new Audio(s));
  for(const a of fotoAudio){await new Promise(res=>{a.onended=res;a.onerror=res;a.play().catch(res);});if(!fotoAudio.includes(a))return;}});
fotoForm.addEventListener('submit',async e=>{
  e.preventDefault();const f=fotoForm,st=$('#ad-foto-status'),btn=f.querySelector('[type=submit]');
  const nombre=f.nombre.value.trim().slice(0,80),lugar=f.lugar.value.trim().slice(0,80);
  if(!fotoFile){st.textContent='Elige la foto.';return;}if(!nombre){st.textContent='Escribe el nombre.';return;}
  btn.disabled=true;st.textContent='Subiendo la foto…';
  try{const blob=await shrinkPhoto(fotoFile),path=`fotos-${Date.now()}-${Math.random().toString(36).slice(2,8)}.jpg`;
    const up=await sb.storage.from('fotos-en-vivo').upload(path,blob,{contentType:'image/jpeg',upsert:false});
    if(up.error)throw new Error('No se pudo subir la foto. ¿Ejecutaste supabase/actualizacion-fotos-en-vivo.sql?');
    const foto=sb.storage.from('fotos-en-vivo').getPublicUrl(path).data.publicUrl;
    const {error}=await sb.from('fotos_aire').insert({nombre,lugar,pais:PAIS?.detect(lugar)||'',genero:f.genero.value==='girl'?'girl':'boy',foto});
    if(error)throw new Error('No se pudo enviar. ¿Ejecutaste supabase/actualizacion-fotos-en-vivo.sql?');
    fotoFile=null;f.foto.value='';f.nombre.value='';f.lugar.value='';f.querySelector('.ad-portal-prev').hidden=true;fotoVoiceInfo();
    st.textContent=`✓ Foto de ${nombre} enviada: sale en «Fotos en vivo» en su turno.`;toast('Foto enviada a Fotos en vivo.');
  }catch(err){st.textContent=err.message;}finally{btn.disabled=false;}
});

/* Fotos en vivo: volver a mostrar una de las últimas fotos (se envía otra vez y sale en su turno). */
async function fotoRecent(){const box=$('#ad-foto-recent');box.innerHTML='<p class="fine">Cargando…</p>';
  const {data,error}=await sb.from('fotos_aire').select('id,nombre,lugar,pais,genero,foto,creado').neq('foto','').order('creado',{ascending:false}).limit(8);
  if(error){box.innerHTML='<p class="fine">No se pudieron cargar las fotos.</p>';return;}
  if(!data?.length){box.innerHTML='<p class="fine">Todavía no hay fotos enviadas.</p>';return;}
  box.innerHTML=data.map((r,i)=>`<div class="ad-foto-item"><img src="${esc(r.foto)}" alt=""><span><b>${esc(r.nombre)}</b><small>${esc(r.lugar||'')} · ${esc(date(r.creado))}</small></span><button type="button" class="button outline small" data-again="${i}">🔁 Mostrar otra vez</button></div>`).join('');
  for(const b of box.querySelectorAll('[data-again]'))b.addEventListener('click',async()=>{const r=data[+b.dataset.again];b.disabled=true;
    const {error:e}=await sb.from('fotos_aire').insert({nombre:r.nombre,lugar:r.lugar,pais:r.pais,genero:r.genero,foto:r.foto});
    b.disabled=false;if(e){toast('No se pudo enviar otra vez.');return;}b.textContent='✓ Enviada';toast(`La foto de ${r.nombre} sale otra vez en su turno.`);});}
$('.ad-foto-last').addEventListener('toggle',e=>{if(e.target.open)fotoRecent();});

/* Fotos en vivo: agradecimiento a un donador (lo lee Estelvia en la transmisión «Fotos»). */
$('#ad-fgracias-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,st=$('#ad-fgracias-status'),btn=f.querySelector('[type=submit]');
  const nombre=f.nombre.value.trim().slice(0,80),lugar=f.lugar.value.trim().slice(0,80),texto=f.texto.value.trim().slice(0,300);
  if(!nombre){st.textContent='Escribe el nombre del donador.';return;}
  btn.disabled=true;st.textContent='Enviando…';
  const {error}=await sb.from('fotos_aire').insert({tipo:'gracias',nombre,lugar,texto,pais:PAIS?.detect(lugar)||'',foto:''});
  btn.disabled=false;
  if(error){st.textContent='No se pudo enviar. ¿Ejecutaste supabase/actualizacion-fotos-gracias.sql?';return;}
  f.nombre.value='';f.lugar.value='';f.texto.value='';st.textContent=`✓ Agradecimiento para ${nombre} enviado: Estelvia lo leerá en su turno.`;toast('Agradecimiento enviado a Fotos en vivo.');
});

/* Portal mágico: nombres (con lugar y bandera) y foto opcional para el en vivo «✨ Portal mágico» (tabla portal_aire). */
const ptForm=$('#ad-portal-form');let ptFile=null;
const ptLines=()=>ptForm.nombres.value.split(/\n+/).map(l=>l.trim()).filter(Boolean).slice(0,30).map(l=>{const r=PAIS?.split?PAIS.split(l):{nombre:l,lugar:''};return {nombre:r.nombre.slice(0,80),lugar:(r.lugar||'').slice(0,80),pais:PAIS?.detect(r.lugar||'')||''};}).filter(r=>r.nombre);
function ptPreview(){const sp=window.SANTA_LIST_SPEECH;ptForm.querySelector('.ad-portal-flags').innerHTML=ptLines().map(r=>{const v=sp?.find(CAT,r.nombre)||sp?.find(CAT,r.nombre.split(/\s+/)[0]);
  return `<span>${r.pais?`<img src="${esc(PAIS.flag(r.pais))}" alt="">`:r.lugar?'🌎':'✉️'} ${esc(r.nombre)} ${v?'🔊':'<small>(sin voz grabada: lo dice el narrador)</small>'}</span>`;}).join('');}
ptForm.nombres.addEventListener('input',ptPreview);
ptForm.foto.addEventListener('change',()=>{const f=ptForm.foto.files[0];if(!f)return;ptFile=f;const p=ptForm.querySelector('.ad-portal-prev');p.src=URL.createObjectURL(f);p.hidden=false;ptForm.querySelector('.ad-pt-clear').hidden=false;});
ptForm.querySelector('.ad-pt-clear').addEventListener('click',()=>{ptFile=null;ptForm.foto.value='';ptForm.querySelector('.ad-portal-prev').hidden=true;ptForm.querySelector('.ad-pt-clear').hidden=true;});
ptForm.addEventListener('submit',async e=>{
  e.preventDefault();const st=$('#ad-portal-status'),btn=ptForm.querySelector('[type=submit]');const rows=ptLines().map(r=>({...r,genero:ptForm.genero.value,foto:''}));
  if(!rows.length){st.textContent='Escribe al menos un nombre.';return;}
  btn.disabled=true;st.textContent=ptFile?'Subiendo la foto…':'Enviando…';
  try{
    if(ptFile){const blob=await shrinkPhoto(ptFile),path=`portal-magico-${Date.now()}-${Math.random().toString(36).slice(2,8)}.jpg`;
      const up=await sb.storage.from('fotos-en-vivo').upload(path,blob,{contentType:'image/jpeg',upsert:false});
      if(up.error)throw new Error('No se pudo subir la foto.');rows[0].foto=sb.storage.from('fotos-en-vivo').getPublicUrl(path).data.publicUrl;}
    const {error}=await sb.from('portal_aire').insert(rows);
    if(error)throw new Error('No se pudo enviar. ¿Ejecutaste supabase/actualizacion-portal-magico.sql?');
    ptForm.nombres.value='';ptPreview();ptForm.querySelector('.ad-pt-clear').click();
    st.textContent=`✓ ${rows.length===1?'Enviado':`Enviados ${rows.length} nombres`} al Portal mágico: salen en su turno.`;toast('Enviado al Portal mágico.');
  }catch(err){st.textContent=err.message;}finally{btn.disabled=false;}
});

/* Transmisión: interruptor «Estoy en vivo» */
async function loadLive(){
  const f=$('#ad-live-form'),st=$('#ad-live-status');st.textContent='Cargando…';
  const {data,error}=await sb.from('transmision').select('en_vivo,tiktok_usuario,youtube').eq('id',1).maybeSingle();
  if(error||!data){st.textContent='Falta crear la tabla: ejecuta supabase/actualizacion-transmision.sql en Supabase.';return;}
  f.en_vivo.checked=data.en_vivo;f.tiktok_usuario.value=data.tiktok_usuario;f.youtube.value=data.youtube;st.textContent='';
}
$('#ad-live-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,st=$('#ad-live-status');st.textContent='Guardando…';
  const row={en_vivo:f.en_vivo.checked,tiktok_usuario:f.tiktok_usuario.value.trim().replace(/^@/,''),youtube:f.youtube.value.trim(),actualizado:new Date().toISOString()};
  const {error}=await sb.from('transmision').update(row).eq('id',1);
  if(error){st.textContent='No se pudo guardar. ¿Ejecutaste supabase/actualizacion-transmision.sql?';return;}
  st.textContent=row.en_vivo?'✓ Listo: la web ya muestra «Santa está EN VIVO» (en máximo 2 minutos para quien ya la tenía abierta).':'✓ Guardado: el cartel «EN VIVO» está apagado.';
  toast('Transmisión guardada.');
});

/* 📺 Programación del canal: qué toca ahora, «Transmitir ahora» y la parrilla de horarios (programacion.js) */
const PG=window.ALDEA_PROGRAMA;
let pgRow=null,pgData=null,pgDay='semana',pgClockT=0,pgDirty=false,pgTemp=0;
const PG_DAYS=[['semana','Lunes a viernes'],['sabado','Sábado'],['domingo','Domingo'],['temp','🎉 Temporadas'],['fecha','📅 Fechas especiales']];
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const mdText=md=>{const [m,d]=String(md).split('-').map(Number);return m&&d?`${d} de ${MESES[m-1]}`:md;};
const pgModeOpts=sel=>Object.entries(PG.MODOS).map(([k,m])=>`<option value="${k}"${k===sel?' selected':''}>${m.e} ${esc(m.t)}</option>`).join('');
function pgCopy(o){return JSON.parse(JSON.stringify(o));}
async function loadProg(){
  if(!PG)return;const st=$('#ad-pg-status');
  const base=new URL('./',location.href).href;$('#ad-pg-url-h').value=base+'en-vivo-youtube.html';$('#ad-pg-url-v').value=base+'en-vivo-vertical.html';
  $('#ad-pg-force-modo').innerHTML=pgModeOpts('cuentos');
  const {data,error}=await sb.from('transmision').select('programa,forzado_modo,forzado_arg,forzado_titulo,forzado_hasta').eq('id',1).maybeSingle();
  if(error){st.textContent='Falta un paso: ejecuta supabase/actualizacion-programacion.sql en el SQL Editor de Supabase. Mientras tanto ves la parrilla sugerida.';pgRow=null;}
  else{pgRow=data||null;st.textContent=data?.programa?'':'Todavía no guardaste una parrilla: estás viendo la sugerida. Ajústala y toca «Guardar parrilla».';}
  if(!pgDirty)pgData=pgCopy(PG.normalize(pgRow?.programa||null));delete pgData.__ok;
  if($('#ad-pg-epoca'))$('#ad-pg-epoca').value=pgData.epoca||'';
  pgRenderDays();pgRender();pgNow();clearInterval(pgClockT);pgClockT=setInterval(pgNow,1000);
}
$('#ad-pg-epoca')?.addEventListener('change',e=>{pgData.epoca=e.target.value;pgDirty=true;$('#ad-pg-status').textContent='Época cambiada: toca «💾 Guardar parrilla» para aplicarla en todas las pantallas.';});
function pgNow(){
  if(!PG||$('[data-pane="programa"]').hidden){clearInterval(pgClockT);return;}
  const now=Date.now(),L=PG.lima(now);
  $('#ad-pg-clock').textContent=`🕒 Hora de Perú: ${PG.hhmm(now)}:${String(L.sec).padStart(2,'0')} · ${PG.DIAS[L.dow]}`;
  const R=PG.resolve(pgData,now),ov=PG.override(pgRow,now),back=ov?PG.resolve(pgData,ov.end).now:null;
  const box=$('#ad-pg-now');
  const html=(ov?`<div class="ad-pg-live ov"><span>🔴 ESPECIAL AL AIRE · hasta las ${esc(PG.ampm(ov.end))}</span><b>${ov.e} ${esc(ov.titulo)}</b><small>Después vuelve la parrilla: ${back.e} ${esc(back.titulo)}</small></div>`
    :`<div class="ad-pg-live"><span>🔴 AL AIRE AHORA · ${esc(PG.ampm(R.now.start))} – ${esc(PG.ampm(R.now.end))}</span><b>${R.now.e} ${esc(R.now.titulo)}</b><small>${esc(R.now.nombre)}${R.now.temp?` · 🎉 Temporada ${esc(R.now.temp)}`:''}</small></div>`)
    +`<ol class="ad-pg-next">${R.later.slice(0,4).map(x=>`<li><i>${esc(PG.ampm(x.start))}</i> ${x.e} ${esc(x.titulo)}</li>`).join('')}</ol>`;
  if(box.dataset.h!==html){box.innerHTML=html;box.dataset.h=html;}
  $('#ad-pg-unforce').disabled=!ov;
}
function pgList(){if(pgDay==='temp')return pgData.temporadas?.[pgTemp]?.bloques||null;
  if(pgDay!=='fecha')return pgData[pgDay]||(pgData[pgDay]=[]);const k=$('#ad-pg-date').value.trim();if(!/^\d{2}-\d{2}$/.test(k))return null;return pgData.fechas[k]||(pgData.fechas[k]=[]);}
function pgRenderDays(){
  const fechas=Object.keys(pgData.fechas||{}).sort();
  $('#ad-pg-days').innerHTML=PG_DAYS.map(([k,t])=>`<button type="button" data-pgday="${k}" aria-pressed="${k===pgDay}">${t}</button>`).join('')
    +(fechas.length?` <span class="fine">Guardadas: ${fechas.map(f=>`<button type="button" class="ad-pg-fchip" data-pgdate="${f}">${f}</button>`).join(' ')}</span>`:'');
  $('#ad-pg-date-row').hidden=pgDay!=='fecha';
  $('#ad-pg-temp-row').hidden=pgDay!=='temp';
  if(pgDay==='temp')pgRenderTemps();
}
/* Temporadas: chips para elegir, campos de la elegida y la tabla de horarios debajo */
function pgRenderTemps(){
  const list=pgData.temporadas||(pgData.temporadas=[]);if(pgTemp>=list.length)pgTemp=Math.max(0,list.length-1);
  const today=PG.seasonOf({...pgData,temporadas:list});
  $('#ad-pg-temps').innerHTML=list.map((t,i)=>`<button type="button" data-pgtemp="${i}" aria-pressed="${i===pgTemp}">${esc(t.nombre||'Sin nombre')} <small>${esc(mdText(t.desde))} – ${esc(mdText(t.hasta))}${today&&today.nombre===t.nombre&&today.desde===t.desde?' · al aire hoy':''}</small></button>`).join('')
    +`<button type="button" data-pgtemp="new">＋ Nueva temporada</button>`;
  const t=list[pgTemp];$('#ad-pg-temp-fields').hidden=!t;
  if(t){$('#ad-pg-t-nombre').value=t.nombre||'';$('#ad-pg-t-desde').value=t.desde||'';$('#ad-pg-t-hasta').value=t.hasta||'';$('#ad-pg-t-tipo').value=t.tipo==='estelar'?'estelar':'dia';}
  pgTempHelp();
}
function pgTempHelp(){const t=pgData.temporadas?.[pgTemp],h=$('#ad-pg-t-help');if(!t){h.textContent='Crea una temporada con «＋ Nueva temporada».';return;}
  const bad=!PG.validMD(t.desde)||!PG.validMD(t.hasta);
  h.textContent=bad?'⚠️ Escribe las fechas como mes-día: 12-26, 01-06…'
    :`Del ${mdText(t.desde)} al ${mdText(t.hasta)} (incluido)${t.desde>t.hasta?', cruzando el año nuevo':''}. `+(t.tipo==='estelar'?'Los horarios de abajo deben estar entre las 18:00 y las 22:00; a las 22:00 vuelve la parrilla normal.':'Los horarios de abajo reemplazan el día completo.');}
$('#ad-pg-temps').addEventListener('click',e=>{const b=e.target.closest('[data-pgtemp]');if(!b)return;
  if(b.dataset.pgtemp==='new'){pgData.temporadas.push({nombre:'Nueva temporada',desde:'',hasta:'',tipo:'estelar',bloques:[{h:'18:00',modo:'musica',titulo:''},{h:'20:00',modo:'cuentos',titulo:''}]});pgTemp=pgData.temporadas.length-1;pgDirty=true;}
  else pgTemp=+b.dataset.pgtemp;
  pgRenderTemps();pgRender();});
for(const [id,k] of [['#ad-pg-t-nombre','nombre'],['#ad-pg-t-desde','desde'],['#ad-pg-t-hasta','hasta'],['#ad-pg-t-tipo','tipo']])
  $(id).addEventListener(k==='tipo'?'change':'input',e=>{const t=pgData.temporadas?.[pgTemp];if(!t)return;t[k]=e.target.value.trim();pgDirty=true;
    if(k==='nombre'){const c=$(`#ad-pg-temps [data-pgtemp="${pgTemp}"]`);if(c)c.firstChild.textContent=(t.nombre||'Sin nombre')+' ';}else pgRenderTemps();pgTempHelp();pgNow();});
$('#ad-pg-t-del').addEventListener('click',()=>{const t=pgData.temporadas?.[pgTemp];if(!t||!confirm(`¿Borrar la temporada «${t.nombre}»? (Se borra al guardar la parrilla.)`))return;pgData.temporadas.splice(pgTemp,1);pgTemp=0;pgDirty=true;pgRenderTemps();pgRender();pgNow();});
function pgRender(){
  const list=pgList(),tb=$('#ad-pg-rows');
  if(!list&&pgDay==='temp'){tb.innerHTML='<tr><td colspan="4" class="fine">Elige una temporada o crea una nueva para ver sus horarios.</td></tr>';return;}
  if(!list){tb.innerHTML='<tr><td colspan="4" class="fine">Escribe una fecha (mes-día, por ejemplo 12-24) para ver o crear su programación.</td></tr>';return;}
  list.sort((a,b)=>PG.toMin(a.h)-PG.toMin(b.h));
  tb.innerHTML=list.length?list.map((x,i)=>`<tr data-i="${i}"><td><input type="time" value="${esc(x.h)}" data-f="h" aria-label="Hora de inicio"></td><td><select data-f="modo" aria-label="Programa">${pgModeOpts(x.modo)}</select></td><td><input value="${esc(x.titulo)}" maxlength="80" data-f="titulo" placeholder="${esc(PG.MODOS[x.modo]?.t||'')}" aria-label="Título"></td><td><button type="button" class="button outline small" data-pgdel="${i}" aria-label="Quitar este horario">✕</button></td></tr>`).join('')
    :'<tr><td colspan="4" class="fine">Sin horarios: agrega el primero (por ejemplo 00:00).</td></tr>';
}
$('#ad-pg-days').addEventListener('click',e=>{const d=e.target.closest('[data-pgday]'),f=e.target.closest('[data-pgdate]');
  if(f){pgDay='fecha';$('#ad-pg-date').value=f.dataset.pgdate;}else if(d)pgDay=d.dataset.pgday;else return;pgRenderDays();pgRender();});
$('#ad-pg-date').addEventListener('input',pgRender);
$('#ad-pg-date-del').addEventListener('click',()=>{const k=$('#ad-pg-date').value.trim();if(pgData.fechas[k]&&confirm(`¿Quitar la programación especial del ${k}? (Se borra al guardar la parrilla.)`)){delete pgData.fechas[k];pgDirty=true;$('#ad-pg-date').value='';pgRenderDays();pgRender();}});
$('#ad-pg-rows').addEventListener('change',e=>{const tr=e.target.closest('tr[data-i]'),list=pgList();if(!tr||!list)return;const x=list[+tr.dataset.i];x[e.target.dataset.f]=e.target.value;pgDirty=true;if(e.target.dataset.f!=='titulo')pgRender();pgNow();});
$('#ad-pg-rows').addEventListener('click',e=>{const b=e.target.closest('[data-pgdel]'),list=pgList();if(!b||!list)return;list.splice(+b.dataset.pgdel,1);pgDirty=true;pgRender();pgNow();});
$('#ad-pg-add').addEventListener('click',()=>{const list=pgList();if(!list){$('#ad-pg-date').focus();return;}const last=list[list.length-1];const h=last?Math.min(1439,PG.toMin(last.h)+120):0;
  list.push({h:`${String(Math.floor(h/60)).padStart(2,'0')}:${String(h%60).padStart(2,'0')}`,modo:'lista',titulo:''});pgDirty=true;pgRender();});
$('#ad-pg-reset').addEventListener('click',()=>{if(!confirm('¿Reemplazar toda la parrilla por la sugerida? (Se guarda solo cuando toques «Guardar parrilla».)'))return;pgData=pgCopy(PG.PARRILLA_BASE);pgDirty=true;pgRenderDays();pgRender();pgNow();});
$('#ad-pg-save').addEventListener('click',async()=>{
  const st=$('#ad-pg-status');
  const badT=(pgData.temporadas||[]).find(t=>!PG.validMD(t.desde)||!PG.validMD(t.hasta)||!(t.bloques||[]).length);
  if(badT){st.textContent=`Revisa la temporada «${badT.nombre||'sin nombre'}»: necesita fechas mes-día (por ejemplo 12-26) y al menos un horario.`;pgDay='temp';pgTemp=pgData.temporadas.indexOf(badT);pgRenderDays();pgRender();return;}
  const clean=PG.normalize(pgData);delete clean.__ok;
  if(!clean.semana.length){st.textContent='Lunes a viernes necesita al menos un horario.';return;}
  st.textContent='Guardando…';
  const {error}=await sb.from('transmision').update({programa:clean,actualizado:new Date().toISOString()}).eq('id',1);
  if(error){st.textContent='No se pudo guardar. ¿Ejecutaste supabase/actualizacion-programacion.sql?';return;}
  pgDirty=false;pgData=pgCopy(clean);pgRow={...(pgRow||{}),programa:clean};pgRenderDays();pgRender();pgNow();
  st.textContent='✓ Parrilla guardada: las pantallas en Programación la usan en segundos.';toast('Parrilla guardada.');
});
$('#ad-pg-force').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,st=$('#ad-pg-force-status'),now=Date.now();
  const R=PG.resolve(pgData,now),until=f.dur.value==='next'?R.now.end:now+(+f.dur.value)*60000;
  const row={forzado_modo:f.modo.value,forzado_arg:'',forzado_titulo:f.titulo.value.trim(),forzado_hasta:new Date(until).toISOString(),actualizado:new Date().toISOString()};
  st.textContent='Enviando…';
  const {error}=await sb.from('transmision').update(row).eq('id',1);
  if(error){st.textContent='No se pudo enviar. ¿Ejecutaste supabase/actualizacion-programacion.sql?';return;}
  pgRow={...(pgRow||{}),...row};pgNow();
  st.textContent=`✓ Al aire: ${PG.MODOS[row.forzado_modo].e} ${row.forzado_titulo||PG.MODOS[row.forzado_modo].t} hasta las ${PG.ampm(until)} (hora de Perú).`;toast('Las pantallas cambian en segundos.');
});
$('#ad-pg-unforce').addEventListener('click',async()=>{
  const st=$('#ad-pg-force-status');st.textContent='Volviendo a la parrilla…';
  const row={forzado_modo:'',forzado_titulo:'',forzado_hasta:null,actualizado:new Date().toISOString()};
  const {error}=await sb.from('transmision').update(row).eq('id',1);
  if(error){st.textContent='No se pudo cambiar. Inténtalo otra vez.';return;}
  pgRow={...(pgRow||{}),...row};pgNow();st.textContent='✓ Las pantallas vuelven a la parrilla en segundos.';toast('De vuelta a la parrilla.');
});
for(const b of $$('[data-pg-copy]'))b.addEventListener('click',async()=>{const i=$('#'+b.dataset.pgCopy);try{await navigator.clipboard.writeText(i.value);toast('Dirección copiada.');}catch{i.select();}});

/* Resumen */
async function count(table,filter){let q=sb.from(table).select('*',{count:'exact',head:true});if(filter)q=filter(q);const {count:n}=await q;return n??0;}
async function loadStats(){
  const box=$('#ad-stats');box.innerHTML='<p class="fine">Cargando…</p>';
  try{
    const [{data:counters},unread,letters,names,missing,codes,given]=await Promise.all([
      sb.from('contadores').select('clave,total'),count('cartas_santa',q=>q.eq('leida',false)),count('cartas_santa'),count('nombres_registrados'),count('nombres_registrados',q=>q.eq('grabado',false)),count('codigos_acceso'),count('codigos_acceso',q=>q.eq('entregado',true))]);
    const c=Object.fromEntries((counters||[]).map(r=>[r.clave,r.total]));
    const tile=(n,l)=>`<div class="admin-stat"><strong>${Number(n||0).toLocaleString('es-PE')}</strong><span>${esc(l)}</span></div>`;
    box.innerHTML=tile(c.videos,'videos de Santa generados')+tile(c.cartas,'cartas enviadas (contador público)')+tile(unread,'cartas sin leer')+tile(letters,'cartas guardadas')+tile(missing,`nombres sin grabar (de ${names})`)+tile(given,`códigos entregados (de ${codes})`);
  }catch{box.innerHTML='<p class="fine">No se pudo cargar el resumen.</p>';}
}
async function refreshUnread(){const n=await count('cartas_santa',q=>q.eq('leida',false)).catch(()=>0);const b=$('#ad-unread');b.hidden=!n;b.textContent=n;}

/* Cartas */
let letterFilter='unread',letterPage=0;
chips('letters',v=>{letterFilter=v;loadLetters(true);});
async function loadLetters(reset){
  if(reset){letterPage=0;$('#ad-letters').innerHTML='';}
  let q=sb.from('cartas_santa').select('*').order('creado_en',{ascending:false}).range(letterPage*PAGE,letterPage*PAGE+PAGE-1);
  if(letterFilter==='unread')q=q.eq('leida',false);
  const term=$('#ad-letter-search').value.trim().replace(/[%,()]/g,'');if(term)q=q.or(`nombre.ilike.%${term}%,pais.ilike.%${term}%`);
  const {data,error}=await q;
  if(error){$('#ad-letters').innerHTML='<p class="fine">No se pudieron cargar las cartas.</p>';return;}
  if(reset&&!data.length)$('#ad-letters').innerHTML=`<p class="admin-empty">${letterFilter==='unread'?'No hay cartas sin leer. 🎉':'Todavía no llegaron cartas.'}</p>`;
  for(const l of data)$('#ad-letters').append(letterCard(l));
  $('#ad-letters-more').hidden=data.length<PAGE;letterPage++;
}
function letterCard(l){
  const el=document.createElement('article');el.className='admin-letter'+(l.leida?' read':'');el.dataset.id=l.id;
  el.innerHTML=`<header><div><strong>${esc(l.nombre)}</strong><span>${l.edad?esc(l.edad)+' años · ':''}${esc(l.pais)}${l.ciudad?' · '+esc(l.ciudad):''}</span></div><time>${esc(date(l.creado_en))}</time></header>
${l.mensaje?`<p class="admin-letter-msg">${esc(l.mensaje)}</p>`:''}${l.se_porto_bien?`<p><b>Se portó bien porque:</b> ${esc(l.se_porto_bien)}</p>`:''}${l.deseos?.length?`<p><b>Deseos:</b></p><ul>${l.deseos.map(d=>`<li>🎁 ${esc(d)}</li>`).join('')}</ul>`:''}
<div class="admin-actions"><button type="button" class="button small" data-act="read">${l.leida?'Marcar como no leída':'Marcar como leída'}</button><button type="button" class="button outline small" data-act="delete">Borrar</button></div>`;
  el.querySelector('[data-act="read"]').addEventListener('click',async()=>{const v=!l.leida;const {error}=await sb.from('cartas_santa').update({leida:v}).eq('id',l.id);if(error)return toast('No se pudo actualizar.');l.leida=v;if(letterFilter==='unread'&&v)el.remove();else el.replaceWith(letterCard(l));refreshUnread();toast(v?'Carta marcada como leída.':'Carta marcada como no leída.');});
  el.querySelector('[data-act="delete"]').addEventListener('click',async()=>{if(!confirm(`¿Borrar para siempre la carta de ${l.nombre}? No se puede deshacer.`))return;const {error}=await sb.from('cartas_santa').delete().eq('id',l.id);if(error)return toast('No se pudo borrar.');el.remove();refreshUnread();toast('Carta borrada.');});
  return el;
}
$('#ad-letters-more').addEventListener('click',()=>loadLetters(false));
$('#ad-letters-refresh').addEventListener('click',()=>{loadLetters(true);refreshUnread();});
let searchTimer=0;$('#ad-letter-search').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>loadLetters(true),350);});

/* Nombres nuevos */
let nameFilter='pending',lastNames=[];
chips('names',v=>{nameFilter=v;loadNames();});
async function loadNames(){
  let q=sb.from('nombres_registrados').select('*').order('ultima_vez',{ascending:false}).limit(500);
  if(nameFilter==='missing')q=q.eq('grabado',false);
  if(nameFilter==='pending')q=q.eq('aprobado_en_vivo',false);
  if(nameFilter==='approved')q=q.eq('aprobado_en_vivo',true);
  const {data,error}=await q;const box=$('#ad-names');
  if(error){box.innerHTML=`<p class="fine">No se pudieron cargar los nombres.${/aprobado_en_vivo/.test(error.message||'')?' Ejecuta supabase/actualizacion-en-vivo.sql en Supabase.':''}</p>`;return;}
  lastNames=data;
  $('#ad-names-approve-all').hidden=!data.some(n=>!n.aprobado_en_vivo);
  box.innerHTML=data.length?`<table class="admin-table"><thead><tr><th>Nombre</th><th>¿Grabado?</th><th>Veces</th><th>Última vez</th><th>En vivo</th></tr></thead><tbody></tbody></table>`:'<p class="admin-empty">No hay nombres con ese filtro.</p>';
  const body=box.querySelector('tbody');
  for(const n of data){
    const tr=document.createElement('tr');
    tr.innerHTML=`<td>${esc(n.nombre)}</td><td>${n.grabado||catHas(n.nombre)?'✓ Sí (Santa lo dice)':`✍️ No (solo escrito) <button type="button" class="ad-rec-go" data-rec="${esc(n.nombre)}">🎙 Grabar</button>`}</td><td>${esc(n.veces)}</td><td>${esc(date(n.ultima_vez))}</td><td class="admin-row-actions"><button type="button" data-live>${n.aprobado_en_vivo?'✓ Aprobado · Quitar':'Aprobar para el en vivo'}</button><button type="button" data-del>Borrar</button></td>`;
    tr.querySelector('[data-live]').addEventListener('click',async()=>{const v=!n.aprobado_en_vivo;const {error:e}=await sb.from('nombres_registrados').update({aprobado_en_vivo:v}).eq('clave',n.clave);if(e)return toast('No se pudo actualizar.');n.aprobado_en_vivo=v;toast(v?`«${n.nombre}» saldrá en el en vivo.`:`«${n.nombre}» ya no saldrá en el en vivo.`);loadNames();});
    tr.querySelector('[data-rec]')?.addEventListener('click',e=>{openTab('lista');const i=$('#ad-cat-search');i.value=e.target.dataset.rec;i.dispatchEvent(new Event('input'));});
    tr.querySelector('[data-del]').addEventListener('click',async()=>{if(!confirm(`¿Borrar el nombre «${n.nombre}» de la lista? No se puede deshacer.`))return;const {error:e}=await sb.from('nombres_registrados').delete().eq('clave',n.clave);if(e)return toast('No se pudo borrar.');toast('Nombre borrado.');loadNames();});
    body?.append(tr);
  }
}
$('#ad-names-approve-all').addEventListener('click',async()=>{
  const pending=lastNames.filter(n=>!n.aprobado_en_vivo);if(!pending.length)return;
  if(!confirm(`¿Aprobar para el en vivo los ${pending.length} nombres de esta lista? Revisa antes que no haya groserías.`))return;
  const {error}=await sb.from('nombres_registrados').update({aprobado_en_vivo:true}).in('clave',pending.map(n=>n.clave));
  if(error)return toast('No se pudieron aprobar.');toast(`${pending.length} nombres aprobados.`);loadNames();
});
$('#ad-names-refresh').addEventListener('click',loadNames);
$('#ad-names-copy').addEventListener('click',async()=>{const text=lastNames.map(n=>n.nombre).join('\n');try{await navigator.clipboard.writeText(text);toast(`${lastNames.length} nombres copiados.`);}catch{toast('No se pudo copiar.');}});

/* Pases Mágicos (correo del cliente → 12 meses). Ver supabase/actualizacion-pase-magico.sql */
const fechaLarga=d=>new Date(d).toLocaleDateString('es-PE',{day:'numeric',month:'long',year:'numeric'});
const siteUrl=()=>new URL('./',location.href).href;
function paseMensaje(p){return `¡Hola! 🎅 Tu Pase Mágico Anual de La aldea mágica ya está activo hasta el ${fechaLarga(p.vence)}.\n\nPara entrar:\n1. Abre ${siteUrl()}\n${p.email.startsWith('+')?`2. Toca «Entrar» → «Con mi celular» y escribe tu número: ${p.email}\n3. Escribe el código de 6 números que te llega por SMS.`:`2. Toca «Entrar» y escribe tu correo: ${p.email}\n3. Escribe el código de 6 números que te llega al correo.`}\n\n¡Disfruta toda la aldea! ✨`;}
async function loadPases(){
  const box=$('#ad-pases');box.innerHTML='<p class="fine">Cargando…</p>';
  let q=sb.from('pases').select('*').order('actualizado_en',{ascending:false}).limit(200);
  const term=$('#ad-pase-search').value.trim().replace(/[%,()]/g,'');if(term)q=q.or(`email.ilike.%${term}%,nota.ilike.%${term}%`);
  const {data,error}=await q;
  if(error){box.innerHTML='<p class="fine">No se pudieron cargar los pases. ¿Ejecutaste <code>supabase/actualizacion-pase-magico.sql</code>?</p>';return;}
  if(!data.length){box.innerHTML='<p class="admin-empty">Todavía no hay pases activados.</p>';return;}
  box.innerHTML='<table class="admin-table"><thead><tr><th>Correo</th><th>Vence</th><th>Pago</th><th>Nota</th><th>Acciones</th></tr></thead><tbody></tbody></table>';
  const tb=box.querySelector('tbody');for(const p of data)tb.append(paseRow(p));
}
function paseRow(p){
  const tr=document.createElement('tr'),on=Date.parse(p.vence)>Date.now();
  tr.innerHTML=`<td>${esc(p.email)}</td><td>${on?'✅':'⛔'} ${esc(fechaLarga(p.vence))}</td><td>${esc([p.monto,p.metodo].filter(Boolean).join(' · ')||'—')}</td><td>${esc(p.nota||'—')}</td><td class="admin-row-actions"><button type="button" class="button outline small" data-a="msg">Mensaje</button><button type="button" class="button outline small" data-a="renew">+12 meses</button><button type="button" class="button outline small" data-a="off">Quitar</button></td>`;
  tr.addEventListener('click',async e=>{
    const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
    if(a==='msg'){try{await navigator.clipboard.writeText(paseMensaje(p));toast('Mensaje copiado. Pégalo en el WhatsApp del cliente.');}catch{prompt('Copia el mensaje:',paseMensaje(p));}}
    if(a==='renew'){if(!confirm(`¿Sumar 12 meses al pase de ${p.email}?`))return;const {data,error}=await sb.rpc('activar_pase',{p_email:p.email,p_meses:12,p_monto:p.monto,p_metodo:p.metodo,p_nota:''});if(error)return toast('No se pudo renovar.');tr.replaceWith(paseRow(data));toast('Pase renovado 12 meses.');}
    if(a==='off'){if(!confirm(`¿Quitar el pase de ${p.email}? Dejará de tener acceso.`))return;const {error}=await sb.from('pases').delete().eq('email',p.email);if(error)return toast('No se pudo quitar.');tr.remove();toast('Pase quitado.');}
  });
  return tr;
}
$('#ad-pase-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,st=$('#ad-pase-status'),btn=f.querySelector('button[type="submit"]');
  const email=f.email.value.trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)&&!/^\+?[\d\s()-]{8,20}$/.test(email)){st.textContent='Revisa el correo o el celular (con código de país, ej. +51917823560).';return;}
  btn.disabled=true;st.textContent='Activando…';
  const {data,error}=await sb.rpc('activar_pase',{p_email:email,p_meses:Number(f.meses.value)||12,p_monto:f.monto.value.trim(),p_metodo:f.metodo.value,p_nota:f.nota.value.trim()});
  btn.disabled=false;
  if(error){st.textContent='No se pudo activar: '+(error.message||'revisa la conexión')+'.';return;}
  st.textContent=`✅ Pase activo para ${data.email} hasta el ${fechaLarga(data.vence)}.`;
  $('#ad-pase-text').value=paseMensaje(data);$('#ad-pase-msg').hidden=false;
  f.email.value='';f.monto.value='';f.nota.value='';loadPases();
});
$('#ad-pase-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#ad-pase-text').value);toast('Mensaje copiado.');}catch{$('#ad-pase-text').select();}});
$('#ad-pases-refresh').addEventListener('click',loadPases);
let paseTimer=0;$('#ad-pase-search').addEventListener('input',()=>{clearTimeout(paseTimer);paseTimer=setTimeout(loadPases,350);});

/* Cuentas registradas: correo o celular y con qué está activa cada una. Ver supabase/actualizacion-cuentas.sql */
const ACC_PAGE=300,ACC_TRIAL=5*3600000,CODE_TYPES={...TYPES,6:'Pase Mágico (código)',9:'Creador'};
let accFilter='all',accRows=[],accTotal=0;
const accLeft=ms=>{const m=Math.ceil(ms/60000);return m>=60?`${Math.floor(m/60)} h ${m%60} min`:`${m} min`;};
function accInfo(a){
  const now=Date.now(),out=[],codes=a.codigos||[];
  const pase=a.pase_vence&&Date.parse(a.pase_vence)>now;
  const paid=!!(a.admin||pase||a.destello||a.pack||codes.some(c=>c.activo));
  const trial=!paid&&Date.parse(a.creado)+ACC_TRIAL>now;
  if(a.admin)out.push('👑 Creador');
  if(pase)out.push(`✨ Pase Mágico hasta el ${fechaLarga(a.pase_vence)}`);else if(a.pase_vence)out.push(`⛔ Pase Mágico venció el ${fechaLarga(a.pase_vence)}`);
  if(a.destello)out.push(`⚡ Destello hasta ${horaCorta(a.destello.vence)} · op. <code>${esc(a.destello.operacion)}</code>`);
  if(a.pack)out.push('🖍️ Pack 30 libros');
  for(const c of codes)out.push(`🔑 <code class="admin-code">${esc(c.codigo)}</code> ${esc(CODE_TYPES[c.tipo]||'')} <small>(${esc(c.usos)}/${esc(c.max_usos)} dispositivos${c.activo?'':' · desactivado'})</small>`);
  if(a.bloqueado)out.push('🚫 Tiene una compra anulada');
  if(trial)out.push(`⏳ Prueba gratis: le quedan ${accLeft(Date.parse(a.creado)+ACC_TRIAL-now)}`);
  if(!out.length)out.push('Sin pase (solo lo gratis)');
  return {html:out.join('<br>'),paid,trial};
}
async function loadAcc(reset=true){
  const box=$('#ad-acc');if(reset){accRows=[];box.innerHTML='<p class="fine">Cargando…</p>';}
  const {data,error}=await sb.rpc('admin_cuentas',{p_buscar:$('#ad-acc-search').value.trim(),p_limite:ACC_PAGE,p_desde:accRows.length});
  if(error){box.innerHTML='<p class="fine">No se pudieron cargar las cuentas. Ejecuta una vez <code>supabase/actualizacion-cuentas.sql</code> en Supabase.</p>';$('#ad-acc-count').textContent='';return;}
  const rows=data?.filas||[];accTotal=Number(data?.total)||0;accRows=accRows.concat(rows);
  $('#ad-acc-more').hidden=rows.length<ACC_PAGE;renderAcc();
}
function renderAcc(){
  const box=$('#ad-acc'),list=accRows.map(a=>({a,i:accInfo(a)})).filter(({i})=>accFilter==='all'||(accFilter==='paid'&&i.paid)||(accFilter==='trial'&&i.trial)||(accFilter==='free'&&!i.paid&&!i.trial));
  const paid=accRows.filter(a=>accInfo(a).paid).length;
  $('#ad-acc-count').textContent=`${accTotal.toLocaleString('es-PE')} cuentas registradas en total · ${paid} con pase o código entre las ${accRows.length} cargadas · mostrando ${list.length}`;
  if(!list.length){box.innerHTML='<p class="admin-empty">No hay cuentas con ese filtro.</p>';return;}
  box.innerHTML=`<table class="admin-table"><thead><tr><th>Correo o celular</th><th>Se registró</th><th>Último ingreso</th><th>Activo con</th></tr></thead><tbody>${list.map(({a,i})=>`<tr><td>${esc(a.email||'—')}</td><td>${esc(date(a.creado))}</td><td>${esc(date(a.ultimo_ingreso))}</td><td>${i.html}</td></tr>`).join('')}</tbody></table>`;
}
for(const b of $$('[data-acc]'))b.addEventListener('click',()=>{accFilter=b.dataset.acc;for(const x of $$('[data-acc]'))x.setAttribute('aria-pressed',String(x===b));renderAcc();});
$('#ad-acc-refresh').addEventListener('click',()=>loadAcc(true));
$('#ad-acc-more').addEventListener('click',()=>loadAcc(false));
let accTimer=0;$('#ad-acc-search').addEventListener('input',()=>{clearTimeout(accTimer);accTimer=setTimeout(()=>loadAcc(true),350);});
$('#ad-acc-copy').addEventListener('click',async()=>{const m=accRows.filter(a=>{const i=accInfo(a);return accFilter==='all'||(accFilter==='paid'&&i.paid)||(accFilter==='trial'&&i.trial)||(accFilter==='free'&&!i.paid&&!i.trial);}).map(a=>a.email).filter(e=>e&&e.includes('@'));
  try{await navigator.clipboard.writeText(m.join('\n'));toast(`${m.length} correos copiados.`);}catch{toast('No se pudo copiar.');}});

/* Ranking del gran reto: revisar y moderar apodos. Ver supabase/actualizacion-ranking-quiz.sql */
/* Pases Destello: el cliente lo activa solo con su número de operación; aquí se revisa. Ver supabase/actualizacion-pase-destello.sql */
let dstFilter='activo';
const horaCorta=d=>new Date(d).toLocaleString('es-PE',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
async function loadDst(){
  const box=$('#ad-dst');box.innerHTML='<p class="fine">Cargando…</p>';
  let q=sb.from('pases_destello').select('*').order('creado_en',{ascending:false}).limit(300);
  if(dstFilter!=='all')q=q.eq('estado',dstFilter);
  const term=$('#ad-dst-search').value.trim().replace(/[%,()]/g,'');if(term)q=q.or(`email.ilike.%${term}%,operacion.ilike.%${term}%`);
  const {data,error}=await q;
  if(error){box.innerHTML='<p class="fine">No se pudieron cargar. ¿Ejecutaste <code>supabase/actualizacion-pase-destello.sql</code>?</p>';return;}
  if(!data.length){box.innerHTML=`<p class="admin-empty">${dstFilter==='activo'?'No hay pases por revisar. ✨':'No hay pases en esta lista.'}</p>`;return;}
  box.innerHTML='<table class="admin-table"><thead><tr><th>Fecha</th><th>Correo</th><th>Pago</th><th>N.º de operación</th><th>Estado</th><th>Acciones</th></tr></thead><tbody></tbody></table>';
  const tb=box.querySelector('tbody');for(const p of data)tb.append(dstRow(p));
}
function dstRow(p){
  const tr=document.createElement('tr'),on=Date.parse(p.vence)>Date.now();
  const estado=p.estado==='anulado'?'⛔ Anulado':p.estado==='revisado'?'✅ Revisado':'🕒 Por revisar';
  tr.innerHTML=`<td>${esc(horaCorta(p.creado_en))}</td><td>${esc(p.email)}</td><td>${p.plan==='colorear'?'<strong>🖍️ Pack 30 libros</strong><br>':'⚡ Destello<br>'}${esc([p.metodo,p.monto,p.pais].filter(Boolean).join(' · '))}</td><td><code>${esc(p.operacion)}</code></td><td>${estado}<br><small>${on?(p.plan==='colorear'?'Para siempre':'Vigente hasta '+esc(horaCorta(p.vence))):'Terminó'}</small></td><td class="admin-row-actions">${p.estado!=='revisado'?'<button type="button" class="button outline small" data-a="revisado">Revisado</button>':''}${p.estado!=='anulado'?'<button type="button" class="button outline small" data-a="anulado">Anular</button>':''}</td>`;
  tr.addEventListener('click',async e=>{
    const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
    if(a==='anulado'&&!confirm(`¿Anular ${p.plan==='colorear'?'el Pack de 30 libros':'el Pase Destello'} de ${p.email} (operación ${p.operacion})? Se corta su acceso y no podrá activar otro solo.`))return;
    const {data,error}=await sb.rpc('revisar_destello',{p_id:p.id,p_estado:a});
    if(error)return toast('No se pudo guardar: '+(error.message||'revisa la conexión'));
    toast(a==='anulado'?'Pase anulado.':'Marcado como revisado.');
    if(dstFilter==='all')tr.replaceWith(dstRow(data));else tr.remove();
  });
  return tr;
}
for(const b of $$('[data-dst]'))b.addEventListener('click',()=>{dstFilter=b.dataset.dst;for(const x of $$('[data-dst]'))x.setAttribute('aria-pressed',String(x===b));loadDst();});
$('#ad-dst-refresh').addEventListener('click',loadDst);
let dstTimer=0;$('#ad-dst-search').addEventListener('input',()=>{clearTimeout(dstTimer);dstTimer=setTimeout(loadDst,350);});

async function loadRk(){
  const box=$('#ad-rk');box.innerHTML='<p class="fine">Cargando…</p>';
  let q=sb.from('jugadores_quiz').select('id,apodo,pais,puntos,partidas,actualizado').order('puntos',{ascending:false}).limit(200);
  const term=$('#ad-rk-search').value.trim().replace(/[%,()]/g,'');if(term)q=q.ilike('apodo',`%${term}%`);
  const {data,error}=await q;
  if(error){box.innerHTML='<p class="fine">No se pudo cargar. ¿Ejecutaste <code>supabase/actualizacion-ranking-quiz.sql</code>?</p>';return;}
  if(!data.length){box.innerHTML='<p class="admin-empty">Todavía no hay jugadores.</p>';return;}
  box.innerHTML='<table class="admin-table"><thead><tr><th>#</th><th>Apodo</th><th>País</th><th>Puntos</th><th>Partidas</th><th>Acciones</th></tr></thead><tbody></tbody></table>';
  const tb=box.querySelector('tbody');
  data.forEach((j,i)=>{
    const tr=document.createElement('tr');
    tr.innerHTML=`<td>${i+1}</td><td>${esc(j.apodo)}</td><td>${esc(j.pais.toUpperCase())}</td><td>${esc(j.puntos)}</td><td>${esc(j.partidas)}</td><td class="admin-row-actions"><button type="button" class="button outline small" data-a="edit">Cambiar apodo</button><button type="button" class="button outline small" data-a="del">Borrar</button></td>`;
    tr.addEventListener('click',async e=>{
      const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
      if(a==='edit'){const n=prompt('Nuevo apodo (2 a 20 letras):',j.apodo);if(!n||n.trim().length<2)return;const {error}=await sb.from('jugadores_quiz').update({apodo:n.trim().slice(0,20)}).eq('id',j.id);if(error)return toast('No se pudo cambiar.');toast('Apodo cambiado.');loadRk();}
      if(a==='del'){if(!confirm(`¿Borrar a «${j.apodo}» y todos sus puntos?`))return;const {error}=await sb.from('jugadores_quiz').delete().eq('id',j.id);if(error)return toast('No se pudo borrar.');tr.remove();toast('Jugador borrado.');}
    });
    tb.append(tr);
  });
}
$('#ad-rk-refresh').addEventListener('click',loadRk);
let rkTimer=0;$('#ad-rk-search').addEventListener('input',()=>{clearTimeout(rkTimer);rkTimer=setTimeout(loadRk,350);});

/* Códigos */
let codePage=0;const codeAccounts={};   /* código → correos que lo usan (supabase/actualizacion-cuentas.sql) */
async function loadCodes(reset){
  if(reset){codePage=0;$('#ad-codes').innerHTML='';}
  let q=sb.from('codigos_acceso').select('*').order('creado_en',{ascending:false}).range(codePage*PAGE,codePage*PAGE+PAGE-1);
  const f=$('#ad-code-filter').value;if(f==='free')q=q.eq('entregado',false).eq('activo',true);if(f==='given')q=q.eq('entregado',true);if(f==='used')q=q.gt('usos',0);if(f==='off')q=q.eq('activo',false);
  const term=$('#ad-code-search').value.trim().replace(/[%,()]/g,'');if(term)q=q.or(`codigo.ilike.%${term.toUpperCase()}%,cliente.ilike.%${term}%`);
  const {data,error}=await q;
  if(error){$('#ad-codes').innerHTML='<p class="fine">No se pudieron cargar los códigos.</p>';return;}
  let table=$('#ad-codes table tbody');
  if(!table){$('#ad-codes').innerHTML=data.length?'<table class="admin-table"><thead><tr><th>Código</th><th>Paquete</th><th>Cliente</th><th>Usos</th><th>Estado</th><th>Acciones</th></tr></thead><tbody></tbody></table>':'<p class="admin-empty">No hay códigos con ese filtro.</p>';table=$('#ad-codes table tbody');}
  if(data.length){try{const {data:links}=await sb.from('codigos_cuenta').select('codigo,email').in('codigo',data.map(c=>c.codigo));for(const l of links||[])(codeAccounts[l.codigo]||=new Set()).add(l.email);}catch{}}
  for(const c of data)table?.append(codeRow(c));
  $('#ad-codes-more').hidden=data.length<PAGE;codePage++;
}
function codeRow(c){
  const tr=document.createElement('tr');
  const state=!c.activo?'⛔ Desactivado':c.entregado?'📦 Entregado':'🆓 Libre';
  tr.innerHTML=`<td><code class="admin-code">${esc(c.codigo)}</code></td><td>${esc(TYPES[c.tipo]||c.paquete)}</td><td>${esc(c.cliente||'—')}${c.whatsapp?`<br><small>${esc(c.whatsapp)}</small>`:''}${codeAccounts[c.codigo]?.size?`<br><small>✉️ ${[...codeAccounts[c.codigo]].map(esc).join(', ')}</small>`:''}</td><td>${esc(c.usos)}/${esc(c.max_usos)}</td><td>${state}</td><td class="admin-row-actions"><button type="button" data-a="copy">Copiar</button><button type="button" data-a="give">${c.entregado?'Editar cliente':'Entregar'}</button><button type="button" data-a="toggle">${c.activo?'Desactivar':'Activar'}</button>${c.usos?'<button type="button" data-a="reset">Reiniciar usos</button>':''}${c.whatsapp?`<a href="https://wa.me/${esc(c.whatsapp.replace(/\D/g,''))}?text=${encodeURIComponent(`¡Hola! 🎅 Tu código de La aldea mágica es: ${c.codigo}\nEscríbelo al tocar «Descargar» o en «Paquetes y precios».`)}" target="_blank" rel="noopener noreferrer">Enviar por WhatsApp</a>`:''}</td>`;
  const update=async(patch,msg)=>{const {data,error}=await sb.from('codigos_acceso').update(patch).eq('codigo',c.codigo).select().single();if(error)return toast('No se pudo actualizar el código.');tr.replaceWith(codeRow(data));toast(msg);};
  tr.addEventListener('click',async e=>{
    const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
    if(a==='copy'){try{await navigator.clipboard.writeText(c.codigo);toast(`Copiado: ${c.codigo}`);}catch{toast(c.codigo);}}
    if(a==='give'){const cliente=prompt('Nombre del cliente:',c.cliente||'');if(cliente===null)return;const whatsapp=prompt('WhatsApp del cliente (con código de país, solo números):',c.whatsapp||'');if(whatsapp===null)return;update({entregado:true,cliente:cliente.trim().slice(0,60),whatsapp:whatsapp.replace(/\D/g,'').slice(0,20),entregado_en:new Date().toISOString()},'Código marcado como entregado.');}
    if(a==='toggle')update({activo:!c.activo},c.activo?'Código desactivado: ya no funcionará.':'Código activado.');
    if(a==='reset')update({usos:0},'Usos reiniciados.');
  });
  return tr;
}
$('#ad-codes-more').addEventListener('click',()=>loadCodes(false));
$('#ad-codes-refresh').addEventListener('click',()=>loadCodes(true));
$('#ad-code-filter').addEventListener('change',()=>loadCodes(true));
let codeTimer=0;$('#ad-code-search').addEventListener('input',()=>{clearTimeout(codeTimer);codeTimer=setTimeout(()=>loadCodes(true),350);});

function newCode(){const b=new Uint8Array(6);for(;;){crypto.getRandomValues(b);const c=[...b].map(x=>ALPHABET[x%32]).join('');if(/[A-Z]/.test(c)&&/\d/.test(c))return c;}}
$('#ad-gen-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,tipo=Number(f.tipo.value),n=Math.min(50,Math.max(1,Number(f.cantidad.value)||1)),max=Math.min(10,Math.max(1,Number(f.max.value)||3));
  const cliente=f.cliente.value.trim().slice(0,60),whatsapp=f.whatsapp.value.replace(/\D/g,'').slice(0,20);
  const rows=Array.from({length:n},()=>({codigo:newCode(),tipo,paquete:TYPES[tipo],max_usos:max,cliente,whatsapp,entregado:!!cliente,entregado_en:cliente?new Date().toISOString():null}));
  const {error}=await sb.from('codigos_acceso').insert(rows);
  const out=$('#ad-gen-result');
  if(error){out.textContent='No se pudieron crear los códigos. Inténtalo de nuevo.';return;}
  out.innerHTML=`<p><b>${n} código${n>1?'s':''} nuevo${n>1?'s':''}:</b></p><p class="admin-codes-new">${rows.map(r=>`<code class="admin-code">${esc(r.codigo)}</code>`).join(' ')}</p>${whatsapp&&n===1?`<a class="button green small" target="_blank" rel="noopener noreferrer" href="https://wa.me/${esc(whatsapp)}?text=${encodeURIComponent(`¡Hola! 🎅 Tu código de La aldea mágica es: ${rows[0].codigo}\nEscríbelo al tocar «Descargar» o en «Paquetes y precios».`)}">Enviar por WhatsApp</a>`:''}`;
  loadCodes(true);
});
const typeFromText=t=>/Combo 1/i.test(t)?1:/Paquete 2\s*\+/i.test(t)?3:/Paquete 2/i.test(t)?2:/Paquete 3\s*\+/i.test(t)?5:/Paquete 3/i.test(t)?4:0;
$('#ad-import').addEventListener('change',async e=>{
  const file=e.target.files[0];if(!file)return;const st=$('#ad-import-status');st.textContent='Leyendo el archivo…';
  const lines=(await file.text()).replace(/^﻿/,'').split(/\r?\n/).filter(Boolean);const head=lines.shift()?.split(';')||[];
  const iCode=head.findIndex(h=>/codigo/i.test(h)),iPack=head.findIndex(h=>/paquete/i.test(h)),iClient=head.findIndex(h=>/cliente/i.test(h)),iWa=head.findIndex(h=>/whatsapp/i.test(h)),iGiven=head.findIndex(h=>/entregado/i.test(h));
  if(iCode<0||iPack<0){st.textContent='El archivo no tiene las columnas Codigo y Paquete.';return;}
  const rows=[];for(const line of lines){const c=line.split(';'),codigo=(c[iCode]||'').trim().toUpperCase(),tipo=typeFromText(c[iPack]||'');if(!/^[A-Z0-9]{6,12}$/.test(codigo)||!tipo)continue;const cliente=(c[iClient]||'').trim().slice(0,60);rows.push({codigo,tipo,paquete:TYPES[tipo],cliente,whatsapp:(c[iWa]||'').replace(/\D/g,'').slice(0,20),entregado:/^s[ií]/i.test(c[iGiven]||'')||!!cliente});}
  let done=0;
  for(let i=0;i<rows.length;i+=500){const {error}=await sb.from('codigos_acceso').upsert(rows.slice(i,i+500),{onConflict:'codigo',ignoreDuplicates:true});if(error){st.textContent=`Error al importar (se subieron ${done}). Inténtalo otra vez: no se duplican.`;return;}done+=Math.min(500,rows.length-i);st.textContent=`Subiendo… ${done} de ${rows.length}`;}
  st.textContent=`¡Listo! ${rows.length} códigos importados (los que ya existían no se tocaron).`;e.target.value='';loadCodes(true);
});

start().catch(err=>{show('#ad-login');$('#ad-login-status').textContent=err.message||'No se pudo iniciar el panel.';});
})();
