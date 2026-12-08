(() => {
'use strict';
/* Estudio «Plantillas con tu foto» (página Lista de los buenos): plantillas de pantalla verde con la frase de felicitación.
   Santa dice «Quién acaba de ingresar es…» + el nombre con su voz grabada + «¡Felicidades! …», y la foto aparece en el verde
   justo cuando dice el nombre. Se ve en el lienzo y se graba como video para descargar o compartir. Todo ocurre en el dispositivo. */
const $=s=>document.querySelector(s),C=window.ALDEA_CHROMA,FT=window.ALDEA_FOTOS||{},SP=window.SANTA_LIST_SPEECH,PAIS=window.ALDEA_PAISES;
const root=$('#plantillas-foto');if(!root||!C)return;
const canvas=$('#pt-canvas'),ctx=canvas.getContext('2d'),status=$('#pt-status'),progress=$('#pt-progress'),result=$('#pt-result');
const nameIn=$('#pt-name'),photoIn=$('#pt-photo'),placeIn=$('#pt-place'),genderIn=$('#pt-gender'),nameStatus=$('#pt-name-status');
const ORDER=['navidad-santa-vertical','portal-vertical','portal2-vertical','navidad-vertical','holograma-vertical','puerta-horizontal','cuadro-horizontal'];
const ids=ORDER.filter(id=>C.TEMPLATES[id]);
let tpl=ids[0],photoUrl='',scene=null,busy=false,blob=null,resultUrl='';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cover=id=>`assets/plantillas/portadas/${id}.jpg`;

$('#pt-scenes').innerHTML=ids.map((id,i)=>{const T=C.TEMPLATES[id];return `<button type="button" data-pt="${id}" aria-pressed="${i===0}"><img src="${cover(id)}" alt="" loading="lazy"><span>${esc(T.title)}${i===0?' · recomendada':''}</span></button>`;}).join('');
for(const b of root.querySelectorAll('[data-pt]'))b.addEventListener('click',()=>{tpl=b.dataset.pt;for(const x of root.querySelectorAll('[data-pt]'))x.setAttribute('aria-pressed',String(x===b));invalidate();drawCover();});

function voice(){const n=nameIn.value.trim(),cat=window.SANTA_NAME_AUDIO||[];if(!n||!SP)return null;const w=n.split(/\s+/);
  return SP.find(cat,n)||(w.length>2&&SP.find(cat,w.slice(0,2).join(' ')))||SP.find(cat,w[0])||null;}
function nameInfo(){const n=nameIn.value.trim();if(!n){nameStatus.textContent='Escribe un nombre para buscar la voz de Santa.';return;}
  const r=voice();if(r){genderIn.value=r.gender==='girl'?'girl':'boy';nameStatus.textContent=`🔊 Santa dirá «${r.name}» con su propia voz.`;}
  else nameStatus.textContent='Santa todavía no tiene este nombre grabado: el nombre se verá en pantalla y Santa hará una pausa en su lugar.';}
function drawCover(){const T=C.TEMPLATES[tpl];canvas.width=T.w;canvas.height=T.h;root.querySelector('.pt-canvas-wrap').classList.toggle('wide',!T.vertical);
  const img=new Image();img.onload=()=>{if(scene)return;ctx.drawImage(img,0,0,T.w,T.h);ctx.fillStyle='#0008';ctx.fillRect(0,T.h*.42,T.w,T.h*.12);ctx.fillStyle='#fff3c4';ctx.font=`700 ${Math.round(T.h*.04)}px Georgia,serif`;ctx.textAlign='center';ctx.fillText('Tu foto aparecerá aquí ✨',T.w/2,T.h*.495);ctx.textAlign='left';};img.src=cover(tpl);}
const CAPTION='¡Ya estoy en la lista de los buenos de Santa! 🎅✨ #laaldeamagica #cubas.ai';let blobName='';
/* Descargar y compartir (también el QR) solo se activan cuando el video ya está creado. */
function syncReady(){$('#pt-download').disabled=!blob;window.SANTA_VIDEO_SHARE?.update('pt',blob,blobName,CAPTION);}
function invalidate(){stopScene();blob=null;blobName='';syncReady();$('#pt-export').textContent='✨ Crear mi video';if(resultUrl)URL.revokeObjectURL(resultUrl);resultUrl='';result.pause();result.removeAttribute('src');result.hidden=true;}
function stopScene(){if(scene){scene.stop();scene=null;}$('#pt-play').textContent='Ver mi animación';}
function opts(){const lugar=placeIn.value.trim(),code=PAIS?.detect(lugar)||'',girl=genderIn.value==='girl';
  return {template:tpl,photo:photoUrl,nombre:nameIn.value.trim(),lugar,flag:PAIS?.flag(code)||'',voice:voice(),frase1:girl&&FT.frase1Nina?FT.frase1Nina:FT.frase1,frase2:girl&&FT.frase2Nina?FT.frase2Nina:FT.frase2,canvas};}
function valid(){
  if(!C.supported()){status.textContent='Este navegador no puede mostrar la pantalla mágica (falta WebGL). Prueba con Chrome, Edge o Safari actualizados.';return false;}
  if(!nameIn.value.trim()){status.textContent='Escribe el nombre del niño o niña.';nameIn.focus();return false;}
  if(!photoUrl){status.textContent='Elige la foto del niño o niña.';photoIn.focus();return false;}
  return true;}
nameIn.addEventListener('input',()=>{nameInfo();invalidate();});placeIn.addEventListener('input',invalidate);genderIn.addEventListener('change',invalidate);
photoIn.addEventListener('change',()=>{const f=photoIn.files[0];if(!f)return;if(photoUrl)URL.revokeObjectURL(photoUrl);photoUrl=URL.createObjectURL(f);const t=$('#pt-thumb');t.src=photoUrl;t.hidden=false;invalidate();status.textContent='¡Lista la foto! Mira la animación o genera el video.';});

$('#pt-play').addEventListener('click',async()=>{
  if(busy)return;if(scene){stopScene();drawCover();return;}if(!valid())return;
  $('#pt-loading').hidden=false;status.textContent='Preparando la plantilla…';
  try{scene=await C.felicitacion(opts());$('#pt-loading').hidden=true;$('#pt-play').textContent='Detener';status.textContent='▶ Así se verá tu video.';
    const s=scene;s.done.then(()=>{if(scene===s){scene=null;$('#pt-play').textContent='Ver otra vez';status.textContent='¿Te gustó? Genera el video para descargarlo o compartirlo.';}});}
  catch(e){$('#pt-loading').hidden=true;status.textContent=e.message||'No se pudo preparar la plantilla.';scene=null;}
});

async function toMp4(webm,copyVideo=false){   // si el navegador grabó WebM, lo convertimos a MP4 con el mismo módulo de video de la web
  const {FFmpeg}=await import('./vendor/ffmpeg/index.js');const ff=new FFmpeg();
  const parts=await Promise.all([1,2].map(async n=>{const r=await fetch(`vendor/ffmpeg/core-${n}.bin`);if(!r.ok)throw new Error('No se pudo descargar el módulo de video.');return new Uint8Array(await r.arrayBuffer());}));
  const wasm=URL.createObjectURL(new Blob(parts,{type:'application/wasm'}));
  try{await ff.load({coreURL:new URL('vendor/ffmpeg/ffmpeg-core.js',document.baseURI).href,wasmURL:wasm});}finally{URL.revokeObjectURL(wasm);}
  ff.on('progress',d=>{progress.value=Math.min(99,70+Math.max(0,d.progress||0)*29);});
  const inName=copyVideo?'in.mp4':'in.webm';await ff.writeFile(inName,new Uint8Array(await webm.arrayBuffer()));
  await ff.exec(['-i',inName,...(copyVideo?['-c:v','copy']:['-c:v','libx264','-preset','ultrafast','-crf','24','-pix_fmt','yuv420p']),'-c:a','aac','-b:a','128k','-movflags','+faststart','out.mp4']);
  const data=await ff.readFile('out.mp4');ff.terminate();return new Blob([data],{type:'video/mp4'});
}
function save(b,name){const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);}
const fileName=()=>`santa-${(nameIn.value.trim()||'foto').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/gi,'-').toLowerCase()}`;
$('#pt-export').addEventListener('click',async()=>{
  if(busy)return;if(blob){result.hidden=false;result.scrollIntoView({block:'center',behavior:'smooth'});status.textContent='✓ Tu video ya está creado. Descárgalo o compártelo con los botones de abajo.';return;}if(!valid())return;
  stopScene();busy=true;progress.hidden=false;progress.value=0;$('#pt-cancel').hidden=false;
  for(const b of root.querySelectorAll('button:not(#pt-cancel)'))b.disabled=true;
  status.textContent='Creando tu video… quédate en esta pestaña (dura unos 12 segundos).';
  try{
    scene=await C.felicitacion({...opts(),record:true,onProgress:v=>{progress.value=v*70;}});
    const r=await scene.done;scene=null;if(!busy||!r)return;
    let out=r.blob,ext=r.ext;
    if(!r.aac){   // MP4 con sonido AAC: el que aceptan WhatsApp, TikTok e iPhone
      const fast=ext==='mp4';status.textContent=fast?'Preparando el sonido del video…':'Convirtiendo a MP4… (en este navegador tarda un poco más)';
      try{out=await toMp4(r.blob,fast);ext='mp4';}catch{status.textContent=`No se pudo convertir: se descarga tal cual (${ext.toUpperCase()}).`;}}
    blob=out;blobName=`${fileName()}.${ext}`;progress.value=100;
    resultUrl=URL.createObjectURL(out);result.src=resultUrl;result.hidden=false;
    $('#pt-export').textContent='✓ Video creado';status.textContent='✓ ¡Tu video está listo! Míralo aquí abajo y luego descárgalo o compártelo (también con código QR).';
    setTimeout(()=>result.scrollIntoView({block:'center',behavior:'smooth'}),100);
  }catch(e){status.textContent=e.message||'No se pudo crear el video.';}
  finally{busy=false;progress.hidden=true;$('#pt-cancel').hidden=true;for(const b of root.querySelectorAll('button'))b.disabled=false;syncReady();}
});
$('#pt-download').addEventListener('click',()=>{if(blob)save(blob,blobName||fileName()+'.mp4');});
$('#pt-cancel').addEventListener('click',()=>{busy=false;stopScene();status.textContent='Video cancelado.';});
window.addEventListener('aldea:navigate',e=>{if(e.detail?.page!=='lista-buenos')stopScene();});
nameInfo();drawCover();
})();
