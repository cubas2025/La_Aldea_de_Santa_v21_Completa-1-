/* CUBASTV Music: reproductor sencillo para celular y computadora.
   - Mi lista: canciones del dispositivo (se guardan en este navegador con IndexedDB, no se suben a ningún servidor).
   - CUBASTV: música libre del canal (music-data.js). La página no depende de ninguna otra.
   - Modos: 8 estilos + transparente, con fondo de cámara, video, foto o magenta para OBS.
   - No usa el micrófono. */
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const au=$('#au'),body=document.body;
const K='cubastv-music-';
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(K+k);localStorage.setItem(K+k,v);}catch{return null;}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>{if(!isFinite(t)||t<0)t=0;t=Math.floor(t);const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0');};
let toastT=0;function toast(m,ms=3200){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,ms);}

/* ---------- Canciones ---------- */
const D=window.CUBASTV_MUSIC_DATA||{};
const nice=s=>s.replace(/\.[a-z0-9]{2,5}$/i,'').replace(/[_]+/g,' ').replace(/\s+/g,' ').trim();
const SYS=[...(D.laponiaMusica||[]),...(D.musica||[])].filter(t=>t&&t.src).map((t,i)=>({id:'sys'+i,title:t.title||nice(t.src.split('/').pop()),sub:'Música libre · CUBASTV',src:t.src,gain:t.gain||1}));
let mine=[];           // [{id,title,sub,src(objectURL),gain:1,bad?}]
let view=LS('tab')==='sys'?'sys':'mine';
let playList='mine',cur=-1,shuffle=LS('shuf')==='1',rep=LS('rep')||'all',order=[];
const listOf=n=>n==='sys'?SYS:mine;
const AUDIO_RX=/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba|webm|wma|mp4|m4b|aiff?|amr|3gp|mka)$/i;
const isAudio=f=>(f.type&&f.type.startsWith('audio/'))||AUDIO_RX.test(f.name);
const canPlay=f=>{const t=f.type||({mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',wav:'audio/wav',ogg:'audio/ogg',oga:'audio/ogg',opus:'audio/ogg; codecs=opus',flac:'audio/flac',weba:'audio/webm',webm:'audio/webm',mp4:'audio/mp4'})[(f.name.split('.').pop()||'').toLowerCase()]||'';return !t||au.canPlayType(t)!=='';};

/* IndexedDB: tus canciones quedan guardadas en este dispositivo */
let dbP=null;
function db(){if(dbP)return dbP;dbP=new Promise((ok,no)=>{if(!window.indexedDB)return no(new Error('sin IndexedDB'));const r=indexedDB.open('cubastv-music',2);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('songs'))d.createObjectStore('songs',{keyPath:'id'});if(!d.objectStoreNames.contains('bg'))d.createObjectStore('bg',{keyPath:'id'});};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});return dbP;}
async function dbDo(mode,fn,store='songs'){const d=await db();return new Promise((ok,no)=>{const tx=d.transaction(store,mode),st=tx.objectStore(store);const r=fn(st);tx.oncomplete=()=>ok(r?.result);tx.onerror=tx.onabort=()=>no(tx.error);});}
const saveOrder=()=>LS('order',JSON.stringify(mine.map(x=>x.id)));
async function loadMine(){
  try{const all=await dbDo('readonly',st=>st.getAll());const ord=JSON.parse(LS('order')||'[]');
    all.sort((a,b)=>{const i=ord.indexOf(a.id),j=ord.indexOf(b.id);return(i<0?1e9:i)-(j<0?1e9:j)||a.t-b.t;});
    mine=all.map(r=>({id:r.id,title:r.title,sub:r.sub,src:URL.createObjectURL(r.blob),gain:1}));
  }catch{mine=[];}
  render();restore();
}
async function addFiles(files){
  const list=[...files].filter(isAudio);
  if(!list.length){toast('No encontré canciones en lo que elegiste. Usa MP3, M4A, WAV, OGG o FLAC.');return;}
  list.sort((a,b)=>(a.webkitRelativePath||a.name).localeCompare(b.webkitRelativePath||b.name,'es',{numeric:true}));
  let n=0,bad=0,saved=true;
  for(const f of list){
    const id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
    const folder=(f.webkitRelativePath||'').split('/').slice(-2,-1)[0];
    const it={id,title:nice(f.name),sub:(folder?'📁 '+folder+' · ':'')+'Tu música',src:URL.createObjectURL(f),gain:1};
    if(!canPlay(f)){it.bad=true;bad++;}
    mine.push(it);n++;
    try{await dbDo('readwrite',st=>st.put({id,title:it.title,sub:it.sub,blob:f,t:Date.now()+n}));}catch{saved=false;}
  }
  saveOrder();view='mine';LS('tab','mine');render();
  toast(`＋ ${n} canción${n===1?'':'es'} agregada${n===1?'':'s'}`+(bad?` · ⚠️ ${bad} quizá no suene${bad===1?'':'n'} en este navegador`:'')+(saved?'':' · (no se pudieron guardar para la próxima vez: falta espacio)'),4200);
  if(cur<0||au.paused&&!au.currentTime){playList='mine';play(mine.length-n);}
}
async function removeMine(i){
  const it=mine[i];if(!it)return;
  if(playList==='mine'){if(i===cur){au.pause();au.removeAttribute('src');au.load();cur=-1;showNow();}else if(i<cur)cur--;}
  mine.splice(i,1);URL.revokeObjectURL(it.src);saveOrder();buildOrder();render();
  try{await dbDo('readwrite',st=>st.delete(it.id));}catch{}
}
async function clearMine(){
  if(!mine.length)return;
  if(!confirm(`¿Quitar las ${mine.length} canciones de «Mi lista» de este dispositivo?`))return;
  if(playList==='mine'){au.pause();au.removeAttribute('src');au.load();cur=-1;showNow();}
  mine.forEach(x=>URL.revokeObjectURL(x.src));mine=[];saveOrder();render();
  try{await dbDo('readwrite',st=>st.clear());}catch{}
}

/* ---------- Reproducción ---------- */
function buildOrder(){const L=listOf(playList);order=L.map((_,i)=>i);if(shuffle){for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}if(cur>=0){order=[cur,...order.filter(x=>x!==cur)];}}}
function nextIndex(dir=1){const L=listOf(playList);if(!L.length)return -1;if(order.length!==L.length)buildOrder();
  let p=order.indexOf(cur);if(p<0)return order[0];p+=dir;
  if(p>=order.length){if(rep==='off')return -1;if(shuffle)buildOrder();p=0;}
  if(p<0)p=rep==='off'?0:order.length-1;return order[p];}
function applyVol(){const it=listOf(playList)[cur];au.volume=Math.max(0,Math.min(1,(+$('#vol').value/100)*(it?.gain||1)));}
async function play(i,skip=0){
  const L=listOf(playList);const it=L[i];if(!it)return;
  cur=i;LS('last',JSON.stringify({l:playList,id:it.id}));
  au.src=it.src;applyVol();showNow();render();
  try{await au.play();}catch(e){
    if(e?.name==='NotAllowedError'){toast('Toca ▶ para empezar a escuchar.');return;}
    bad(it,skip);
  }
}
function bad(it,skip){it.bad=true;render();toast(`⚠️ «${it.title}» no se puede reproducir en este navegador. Conviértela a MP3 o M4A.`,4500);
  const L=listOf(playList);if(skip<L.length-1){const n=nextIndex(1);if(n>=0&&n!==cur)play(n,skip+1);}}
function toggle(){if(cur<0){const L=listOf(view);if(!L.length){toast('Primero toca «＋ Cargar canciones».');return;}playList=view;buildOrder();play(shuffle?order[0]:0);return;}
  if(au.paused)au.play().catch(()=>{});else au.pause();}
const next=()=>{const n=nextIndex(1);if(n<0){au.pause();au.currentTime=0;return;}play(n);};
const prev=()=>{if(au.currentTime>4){au.currentTime=0;return;}const n=nextIndex(-1);if(n>=0)play(n);};
au.addEventListener('ended',()=>{if(rep==='one'){au.currentTime=0;au.play().catch(()=>{});return;}next();});
au.addEventListener('error',()=>{const it=listOf(playList)[cur];if(it&&au.getAttribute('src'))bad(it,0);});
au.addEventListener('play',()=>{body.classList.add('playing');$('#playBtn').textContent='⏸';$('#playBtn').setAttribute('aria-label','Pausa');showNow();ms();});
au.addEventListener('pause',()=>{body.classList.remove('playing');$('#playBtn').textContent='▶';$('#playBtn').setAttribute('aria-label','Reproducir');showNow();ms();});
const seek=$('#seek');let seeking=false;
function paintRange(r){r.style.setProperty('--p',(r.value-r.min)/(r.max-r.min)*100+'%');}
au.addEventListener('timeupdate',()=>{const d=au.duration||0,t=au.currentTime||0;if(!seeking){seek.value=d?Math.round(t/d*1000):0;paintRange(seek);}
  $('#tCur').textContent=fmt(t);$('#tLeft').textContent='-'+fmt(Math.max(0,d-t));
  if('mediaSession' in navigator&&d&&navigator.mediaSession.setPositionState){try{navigator.mediaSession.setPositionState({duration:d,position:Math.min(t,d),playbackRate:1});}catch{}}});
au.addEventListener('loadedmetadata',()=>{$('#tLeft').textContent='-'+fmt(au.duration);});
seek.addEventListener('input',()=>{seeking=true;paintRange(seek);const d=au.duration||0;$('#tCur').textContent=fmt(seek.value/1000*d);});
seek.addEventListener('change',()=>{const d=au.duration||0;if(d)au.currentTime=seek.value/1000*d;seeking=false;});
const vol=$('#vol');vol.value=LS('vol')??85;paintRange(vol);
vol.addEventListener('input',()=>{LS('vol',vol.value);paintRange(vol);applyVol();});

function showNow(){const it=listOf(playList)[cur];
  $('#nowTitle').textContent=it?it.title:'Elige o carga una canción';
  $('#nowSub').textContent=it?it.sub:'Toca «＋ Cargar canciones» para agregar tu música';
  $('#nowTag').textContent=it?(au.paused?'En pausa':'Sonando ahora'):'Listo para sonar';
  document.title=it?`${it.title} · CUBASTV Music`:'CUBASTV Music';}

/* Controles en la pantalla de bloqueo y en los audífonos */
function ms(){if(!('mediaSession' in navigator))return;const it=listOf(playList)[cur];if(!it)return;
  try{navigator.mediaSession.metadata=new MediaMetadata({title:it.title,artist:'CUBASTV Music',album:it.sub,artwork:[{src:'assets/marca/music-192.png',sizes:'192x192',type:'image/png'},{src:'assets/marca/music-512.png',sizes:'512x512',type:'image/png'}]});
    navigator.mediaSession.playbackState=au.paused?'paused':'playing';}catch{}}
function msBotones(){if(!('mediaSession' in navigator))return;const h=(a,f)=>{try{navigator.mediaSession.setActionHandler(a,f);}catch{}};
  h('play',()=>au.play().catch(()=>{}));h('pause',()=>au.pause());h('previoustrack',prev);h('nexttrack',next);
  h('seekto',e=>{if(e.seekTime!=null)au.currentTime=e.seekTime;});h('seekbackward',()=>au.currentTime=Math.max(0,au.currentTime-10));h('seekforward',()=>au.currentTime=Math.min(au.duration||0,au.currentTime+10));}
msBotones();window.MUSIC_MS=()=>{msBotones();ms();};   // al apagar la radio, los botones vuelven a tu música

$('#playBtn').addEventListener('click',toggle);
$('#nextBtn').addEventListener('click',next);
$('#prevBtn').addEventListener('click',prev);
const shufBtn=$('#shufBtn'),repBtn=$('#repBtn');
function paintModes(){shufBtn.setAttribute('aria-pressed',String(shuffle));repBtn.dataset.r=rep;repBtn.textContent=rep==='one'?'🔂':'🔁';
  repBtn.setAttribute('aria-label',rep==='one'?'Repetir esta canción':rep==='all'?'Repetir la lista':'Sin repetir');repBtn.title=repBtn.getAttribute('aria-label');}
shufBtn.addEventListener('click',()=>{shuffle=!shuffle;LS('shuf',shuffle?'1':'0');buildOrder();paintModes();render();toast(shuffle?'🔀 Aleatorio activado':'Orden normal');});
repBtn.addEventListener('click',()=>{rep=rep==='all'?'one':rep==='one'?'off':'all';LS('rep',rep);paintModes();toast(rep==='one'?'🔂 Repite esta canción':rep==='all'?'🔁 Repite la lista':'Sin repetir');});
addEventListener('keydown',e=>{if(e.target.closest('input,textarea'))return;if(e.code==='Space'){e.preventDefault();toggle();}else if(e.key==='ArrowRight'&&e.altKey)next();else if(e.key==='ArrowLeft'&&e.altKey)prev();else if(e.key==='Escape')closeSheet();});

/* ---------- Lista en pantalla ---------- */
const listEl=$('#list');
function render(){
  $('#nMine').textContent=mine.length;$('#nSys').textContent=SYS.length;
  $('#tabMine').setAttribute('aria-selected',String(view==='mine'));$('#tabSys').setAttribute('aria-selected',String(view==='sys'));
  const L=listOf(view);
  if(!L.length){listEl.innerHTML=view==='mine'?'<li class="empty">Tu lista está vacía.<br>Toca <b>＋ Cargar canciones</b> y elige tus archivos de música.<br><small>Quedan guardadas en este dispositivo.</small></li>':'<li class="empty">No hay música del canal.</li>';return;}
  const playingHere=playList===view;const nx=playingHere&&cur>=0?nextIndex(1):-1;
  listEl.innerHTML=L.map((it,i)=>`<li data-i="${i}" class="${playingHere&&i===cur?'cur':''}${i===nx&&i!==cur?' nx':''}${it.bad?' bad':''}"><span class="n">${playingHere&&i===cur?(au.paused?'❚❚':'♪'):i+1}</span><span class="t"><b>${esc(it.title)}</b><small>${it.bad?'⚠️ Formato no compatible · ':''}${playingHere&&i===cur?'AL AIRE · ':i===nx&&i!==cur?'SIGUE · ':''}${esc(it.sub)}</small></span>${view==='mine'?`<button type="button" class="x" data-x="${i}" aria-label="Quitar ${esc(it.title)}">✕</button>`:''}</li>`).join('');
  listEl.querySelector('li.cur')?.scrollIntoView({block:'nearest'});
}
listEl.addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(x){removeMine(+x.dataset.x);return;}
  const li=e.target.closest('li[data-i]');if(!li)return;const i=+li.dataset.i;
  if(playList===view&&i===cur){toggle();return;}playList=view;buildOrder();if(shuffle)order=[i,...order.filter(x=>x!==i)];play(i);});
au.addEventListener('play',render);au.addEventListener('pause',render);
$('#tabMine').addEventListener('click',()=>{view='mine';LS('tab','mine');render();});
$('#tabSys').addEventListener('click',()=>{view='sys';LS('tab','sys');render();});
$('#pick').addEventListener('change',e=>{addFiles(e.target.files);e.target.value='';});
$('#pickDir').addEventListener('change',e=>{addFiles(e.target.files);e.target.value='';});
$('#clearBtn').addEventListener('click',clearMine);
/* Carpeta: solo donde el navegador lo permite (computadoras) */
const touch=matchMedia('(pointer:coarse)').matches;
if(!('webkitdirectory' in document.createElement('input'))||touch){$('#dirLbl').hidden=true;$('#pickDir').disabled=true;}
/* Arrastrar archivos sobre la página (computadora) */
addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('Files'))e.preventDefault();});
addEventListener('drop',e=>{if(e.dataTransfer?.files?.length){e.preventDefault();addFiles(e.dataTransfer.files);}});

function restore(){
  try{const l=JSON.parse(LS('last')||'null');if(l){const L=listOf(l.l);const i=L.findIndex(x=>x.id===l.id);if(i>=0){playList=l.l;cur=i;au.src=L[i].src;applyVol();buildOrder();}}}catch{}
  showNow();render();paintModes();
}

/* ---------- Modo de la pantalla ---------- */
const THS=[['oscuro','Oscuro','#15120f','#ff7a3d'],['transparente','Transparente','#0000','#fff'],['celeste','Celeste','#d9f1ff','#1497dc'],['claro','Claro','#f7f4ef','#ff6a24'],
  ['neon','Neón','#07040f','#ff2bd6'],['navidad','Navidad','#0c2e1d','#e53945'],['dorado','Dorado','#140f06','#f4c34a'],['noche','Noche','#070d24','#8fb3ff'],['menta','Menta','#dcf7ec','#12a97c']];
let th=LS('th')||'oscuro',bgm=LS('bg')||'nada',alpha=+(LS('alpha')??55),blur=+(LS('blur')??0),nolist=LS('nolist')==='1',facing=LS('facing')||'environment',stream=null,bgUrl=null;
$('#thGrid').innerHTML=THS.map(([k,n,a,b])=>`<button type="button" data-th="${k}" style="background:${a==='#0000'?'repeating-conic-gradient(#555 0 25%,#333 0 50%) 0 0/14px 14px':a};color:${['celeste','claro','menta'].includes(k)?'#222':'#fff'}"><i style="background:linear-gradient(90deg,${b} 0 40%,${k==='transparente'?'#ffffff55':a==='#0000'?'#0000':'#ffffff22'} 40%)"></i>${n}</button>`).join('');
const glassy=()=>th==='transparente'||bgm!=='nada';
function applyMode(){
  body.className=body.className.replace(/\b(th|bg)-\S+/g,'').replace(/\s+/g,' ').trim();
  body.classList.add('th-'+th,'bg-'+bgm);body.classList.toggle('glass',glassy());
  body.classList.toggle('cam-front',bgm==='camara'&&facing==='user');
  body.style.setProperty('--op',glassy()?String((100-alpha)/100):'1');
  body.style.setProperty('--blur',blur+'px');body.classList.toggle('nolist',nolist);
  $('#blur').value=blur;paintRange($('#blur'));$('#listBtn').setAttribute('aria-pressed',String(nolist));$('#listBtn').textContent=nolist?'☰':'▾';
  $('#listBtn').setAttribute('aria-label',nolist?'Mostrar la lista':'Ocultar la lista para ver el fondo');$('#listBtn').title=$('#listBtn').getAttribute('aria-label');
  document.querySelectorAll('[data-th]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.th===th)));
  document.querySelectorAll('[data-bg]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bg===bgm)));
  $('#camRow').hidden=bgm!=='camara';$('#alpha').value=alpha;paintRange($('#alpha'));
  const meta=document.querySelector('meta[name=theme-color]');meta.content=bgm==='obs'?'#ff00ff':getComputedStyle(body).getPropertyValue('--bg').trim()||'#15120f';
  $('#bgHint').textContent={nada:'',camara:'Ves lo que capta la cámara de tu celular o computadora detrás de las canciones.',video:'Elige un video de tu dispositivo; se repite sin sonido detrás de las canciones.',imagen:'Elige una foto de tu dispositivo como fondo.',obs:'Fondo magenta: en OBS agrega el filtro «Clave de color» → Personalizado → #FF00FF y queda transparente.'}[bgm];
}
/* 📷 Cámara: prueba varias formas y, si falla, explica la causa exacta y cómo arreglarla */
const UA=navigator.userAgent;
const IOS=/iPhone|iPad|iPod/i.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const INAPP=/FBAN|FBAV|FB_IAB|Instagram|WhatsApp|TikTok|musical_ly|Bytedance|Line\/|Snapchat|Twitter|; wv\)|GSA\//i.test(UA);
async function openCam(f=facing){
  if(!window.isSecureContext)return{ok:false,why:'https'};
  if(!navigator.mediaDevices?.getUserMedia)return{ok:false,why:INAPP?'inapp':'nosoporta'};
  const tries=[{video:{facingMode:{ideal:f}},audio:false},{video:true,audio:false}];
  let last=null;
  for(const c of tries){try{return{ok:true,s:await navigator.mediaDevices.getUserMedia(c)};}catch(e){last=e;if(e?.name==='NotAllowedError'||e?.name==='SecurityError')break;}}
  const n=last?.name||'';
  let denied=false;try{denied=(await navigator.permissions?.query({name:'camera'}))?.state==='denied';}catch{}
  if(INAPP)return{ok:false,why:'inapp'};
  if(n==='NotAllowedError'||n==='SecurityError'||denied)return{ok:false,why:'permiso'};
  if(n==='NotFoundError'||n==='OverconstrainedError'||n==='DevicesNotFoundError')return{ok:false,why:'nohay'};
  if(n==='NotReadableError'||n==='TrackStartError'||n==='AbortError')return{ok:false,why:'ocupada'};
  return{ok:false,why:'otro',det:n};
}
function camHelp(why){
  const box=$('#camHelp');if(!why){box.hidden=true;box.innerHTML='';return;}
  const site=location.host;
  const pasos={
    permiso:IOS
      ?`<b>La cámara está bloqueada para esta página.</b><ol><li>Abre <b>Ajustes</b> del iPhone → <b>Safari</b> → <b>Cámara</b> y elige <b>«Preguntar»</b> o <b>«Permitir»</b>.</li><li>O en Safari toca <b>«aA»</b> (a la izquierda de la dirección) → <b>Configuración del sitio web</b> → <b>Cámara: Permitir</b>.</li><li>Vuelve aquí y toca <b>📷 Probar otra vez</b>.</li></ol>`
      :`<b>La cámara está bloqueada para esta página.</b><ol><li>Toca el ícono <b>🔒</b> o <b>⚙</b> a la izquierda de la dirección (${site}).</li><li>Entra a <b>Permisos</b> → <b>Cámara</b> → <b>Permitir</b>.</li><li>Si no aparece: <b>⋮ → Configuración → Configuración de sitios → Cámara</b>, busca ${site} y quítale el bloqueo.</li><li>Revisa también que Chrome tenga permiso de cámara en <b>Ajustes del teléfono → Aplicaciones → Chrome → Permisos</b>.</li><li>Vuelve aquí y toca <b>📷 Probar otra vez</b>.</li></ol>`,
    inapp:`<b>Abriste Music dentro de otra app</b> (WhatsApp, Facebook, Instagram o TikTok), y esas apps no dejan usar la cámara.<ol><li>Toca <b>⋮</b> o <b>···</b> arriba a la derecha.</li><li>Elige <b>«Abrir en Chrome»</b>${IOS?' o <b>«Abrir en Safari»</b>':''}.</li><li>Allí toca 🎨 → <b>✨ Modo transparente</b> y acepta el permiso.</li></ol>`,
    ocupada:`<b>Otra app está usando la cámara</b> (videollamada, cámara, TikTok, OBS…). Ciérrala y toca <b>📷 Probar otra vez</b>.`,
    nohay:`<b>No se encontró una cámara</b> en este dispositivo. Usa <b>🎞 Video</b> o <b>🖼 Foto</b> como fondo.`,
    https:`La cámara solo funciona en la dirección segura: <b>https://${site}</b>.`,
    nosoporta:`Este navegador no permite la cámara. Abre Music en <b>Chrome</b>${IOS?' o <b>Safari</b>':''} actualizado.`,
    otro:`No se pudo abrir la cámara. Cierra otras apps que la usen y toca <b>📷 Probar otra vez</b>.`};
  box.innerHTML=`<p>📷 ${pasos[why]||pasos.otro}</p><div class="row2"><button type="button" class="btn" data-cam="retry">📷 Probar otra vez</button><button type="button" class="btn" data-cam="video">🎞 Usar un video</button><button type="button" class="btn" data-cam="foto">🖼 Usar una foto</button></div>`;
  box.hidden=false;
  if(sheet.hidden)openSheet();
  requestAnimationFrame(()=>box.scrollIntoView({block:'nearest',behavior:'smooth'}));
  if(false)toast(why==='permiso'?'📷 La cámara está bloqueada: mira los pasos en 🎨':why==='inapp'?'📷 Abre Music en Chrome para usar la cámara':'📷 No se pudo abrir la cámara: mira los pasos en 🎨',4500);
}
function stopCam(){stream?.getTracks().forEach(t=>t.stop());stream=null;}
async function setBg(m,pick=true){
  const v=$('#bgVid');
  if(m!=='camara')stopCam();
  if(m==='camara'){
    stopCam();const r=await openCam();
    if(r.ok){stream=r.s;v.srcObject=stream;v.play().catch(()=>{});camHelp('');}
    else{camHelp(r.why);m='nada';}
  }else if(m==='video'||m==='imagen'){
    if(pick){const f=$('#bgFile');f.accept=m==='video'?'video/*':'image/*';f.dataset.m=m;f.click();return;}
  }else{v.srcObject=null;}
  bgm=m;if(m!=='video'&&m!=='imagen'){LS('bg',m==='obs'?'obs':'nada');dbDo('readwrite',st=>st.delete('bg'),'bg').catch(()=>{});}applyMode();   // la cámara no se abre sola al volver: así no pide permiso cada vez
}
$('#bgFile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const m=e.target.dataset.m;
  if(bgUrl)URL.revokeObjectURL(bgUrl);bgUrl=URL.createObjectURL(f);stopCam();const v=$('#bgVid');
  showBg(m,f);
  /* se guarda en el dispositivo: vuelve sola al abrir Music, también sin internet */
  dbDo('readwrite',st=>st.put({id:'bg',kind:m,blob:f}),'bg').then(()=>LS('bg',m)).catch(()=>{toast('El fondo no se pudo guardar para la próxima vez (falta espacio).');LS('bg','nada');});
  if(alpha<70){alpha=75;LS('alpha',alpha);}applyMode();});
function showBg(m,blob){if(bgUrl)URL.revokeObjectURL(bgUrl);bgUrl=URL.createObjectURL(blob);stopCam();const v=$('#bgVid');
  if(m==='video'){v.srcObject=null;v.src=bgUrl;v.play().catch(()=>{});}else{$('#bgImg').src=bgUrl;}bgm=m;applyMode();}
async function restoreBg(){try{const r=await dbDo('readonly',st=>st.get('bg'),'bg');if(r?.blob)showBg(r.kind,r.blob);else{bgm='nada';applyMode();}}catch{bgm='nada';applyMode();}}
$('#bgSeg').addEventListener('click',e=>{const b=e.target.closest('[data-bg]');if(b)setBg(b.dataset.bg);});
$('#camHelp').addEventListener('click',e=>{const b=e.target.closest('[data-cam]');if(!b)return;const a=b.dataset.cam;
  if(a==='retry'){th='transparente';LS('th',th);setBg('camara');}else{camHelp('');setBg(a==='video'?'video':'imagen');}});
$('#camFlip').addEventListener('click',()=>{facing=facing==='user'?'environment':'user';LS('facing',facing);setBg('camara');});
$('#thGrid').addEventListener('click',e=>{const b=e.target.closest('[data-th]');if(!b)return;th=b.dataset.th;LS('th',th);applyMode();});
$('#alpha').addEventListener('input',e=>{alpha=+e.target.value;LS('alpha',alpha);applyMode();});
$('#quickT').addEventListener('click',async()=>{th='transparente';LS('th',th);if(alpha<45){alpha=60;LS('alpha',alpha);}await setBg('camara');if(bgm!=='camara')return;closeSheet();toast('✨ Modo transparente con la cámara. Cámbialo cuando quieras en 🎨');});
const sheet=$('#sheet'),back=$('#sheetBack');
function openSheet(){sheet.hidden=back.hidden=false;$('#modeBtn').setAttribute('aria-expanded','true');sheet.querySelector('.quick').focus();}
function closeSheet(){if(sheet.hidden)return;sheet.hidden=back.hidden=true;$('#modeBtn').setAttribute('aria-expanded','false');$('#modeBtn').focus();}
$('#modeBtn').addEventListener('click',()=>sheet.hidden?openSheet():closeSheet());
$('#sheetX').addEventListener('click',closeSheet);back.addEventListener('click',closeSheet);

/* Pantalla completa (donde el navegador lo permite; en iPhone: «Compartir → Agregar a inicio») */
const fs=$('#fsBtn'),de=document.documentElement;
const canFs=!!(de.requestFullscreen||de.webkitRequestFullscreen);
if(!canFs)fs.hidden=true;
fs.addEventListener('click',()=>{const on=document.fullscreenElement||document.webkitFullscreenElement;
  if(on)(document.exitFullscreen||document.webkitExitFullscreen).call(document);else(de.requestFullscreen||de.webkitRequestFullscreen).call(de).catch?.(()=>{});});
document.addEventListener('fullscreenchange',()=>{fs.textContent=document.fullscreenElement?'🗗':'⛶';fs.setAttribute('aria-label',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa');});

const savedBg=bgm;if(bgm!=='obs')bgm='nada';applyMode();if(savedBg==='video'||savedBg==='imagen')restoreBg();
$('#blur').addEventListener('input',e=>{blur=+e.target.value;LS('blur',blur);applyMode();});
$('#listBtn').addEventListener('click',()=>{nolist=!nolist;LS('nolist',nolist?'1':'0');applyMode();});
/* 📴 Funciona sin internet: guarda la página en el celular */
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('music-sw.js',{scope:'./music'}).catch(()=>{});
/* Enlace con el módulo de grabación, cámara de rostro y letra (music-rec.js) */
window.MUSIC={au,toast,esc,LS,paintRange,openCam,camHelp,openSheet,closeSheet,
  now:()=>{const it=listOf(playList)[cur];return it?{id:it.id,title:it.title,sub:it.sub}:null;},
  count:()=>mine.length,
  bg:()=>({kind:bgm,vid:$('#bgVid'),img:$('#bgImg'),front:facing==='user'}),
  stopBgCam:()=>{if(bgm!=='camara')return false;stopCam();bgm='nada';LS('bg','nada');applyMode();return true;}};
addEventListener('offline',()=>toast('📴 Sin internet: tus canciones y tu fondo siguen funcionando.'));
loadMine();
})();
