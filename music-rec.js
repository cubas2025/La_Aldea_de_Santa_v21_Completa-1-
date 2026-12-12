/* CUBASTV Music: grabación de video, cámara de rostro, letra en tiempo real y barra que se esconde.
   Todo ocurre dentro del celular: nada se sube a ningún servidor. */
(()=>{
'use strict';
const M=window.MUSIC;if(!M)return;
const $=s=>document.querySelector(s),body=document.body,au=M.au;
const LS=M.LS,toast=M.toast;
const REC={on:false};
const fmt=t=>{t=Math.max(0,Math.floor(t||0));const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0');};

/* ---------- Hojas (menús de abajo) ---------- */
const back=$('#sheetBack');let openS=null;
function openSheet(id){closeAll();openS=$(id);openS.hidden=false;back.hidden=false;openS.querySelector('button,input')?.focus();}
function closeAll(){if(openS){openS.hidden=true;openS=null;back.hidden=true;}}
back.addEventListener('click',closeAll);
document.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeAll();});
addEventListener('keydown',e=>{if(e.key==='Escape')closeAll();});

/* ---------- ⏳ La barra de abajo (Cargar, Carpeta, 🗑) se esconde a los 5 s sin tocar ---------- */
let idleT=0;
function wake(){body.classList.remove('idle');clearTimeout(idleT);idleT=setTimeout(()=>{if(M.count()>0&&!openS&&$('#sheet').hidden)body.classList.add('idle');},5000);}
['pointerdown','touchstart','keydown','wheel','mousemove'].forEach(ev=>addEventListener(ev,wake,{passive:true,capture:true}));
wake();

/* ---------- 🤳 Mi cámara (rostro) ---------- */
const face=$('#face'),fv=$('#faceVid');
let fl=LS('fl')||'off',ffac=LS('ffac')||'user',fmir=LS('fmir')!=='0',fstream=null,fw=+(LS('fw')||34);
let fpos=(()=>{try{return JSON.parse(LS('fpos')||'null');}catch{return null;}})();
function paintFace(){
  face.className='face l-'+fl+(fmir&&ffac==='user'?' mirror':'');face.hidden=fl==='off'||!fstream;
  face.style.setProperty('--fw',fw+'vw');
  if(fl==='pip'){const r=face.getBoundingClientRect();const x=fpos?fpos.x*innerWidth:innerWidth-(r.width||140)-14,y=fpos?fpos.y*innerHeight:90;place(x,y);}
  else{face.style.left=face.style.top='';}
  document.querySelectorAll('[data-fl]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fl===fl)));
  $('#faceFlip').textContent=ffac==='user'?'🔄 Usar la cámara trasera':'🔄 Usar la cámara frontal';
  $('#faceMirror').checked=fmir;$('#faceBtn').classList.toggle('on',fl!=='off'&&!!fstream);
  body.classList.toggle('face-full',fl==='completa'&&!!fstream);body.classList.toggle('face-low',fl==='abajo'&&!!fstream);
}
function place(x,y){const r=face.getBoundingClientRect(),w=r.width||140,h=r.height||186;
  x=Math.max(6,Math.min(innerWidth-w-6,x));y=Math.max(6,Math.min(innerHeight-h-6,y));face.style.left=x+'px';face.style.top=y+'px';}
async function faceOn(){
  if(M.stopBgCam())toast('La cámara de fondo se apagó: el celular no deja usar dos cámaras a la vez.');
  fstream?.getTracks().forEach(t=>t.stop());fstream=null;
  const r=await M.openCam(ffac);
  if(!r.ok){fl='off';paintFace();closeAll();M.camHelp(r.why);return false;}
  fstream=r.s;fv.srcObject=fstream;fv.play().catch(()=>{});
  const fm=fstream.getVideoTracks()[0]?.getSettings?.().facingMode;if(fm==='user'||fm==='environment')ffac=fm;
  paintFace();return true;
}
function faceOff(){fstream?.getTracks().forEach(t=>t.stop());fstream=null;fv.srcObject=null;fl='off';LS('fl','off');paintFace();}
async function setLay(l){if(l==='off'){faceOff();return;}fl=l;LS('fl',l);if(!fstream){if(!await faceOn())return;}paintFace();}
$('#faceBtn').addEventListener('click',()=>{openSheet('#faceSheet');if(fl==='off')setLay('pip');});
$('#faceLay').addEventListener('click',e=>{const b=e.target.closest('[data-fl]');if(b)setLay(b.dataset.fl);});
async function flip(){ffac=ffac==='user'?'environment':'user';LS('ffac',ffac);if(fl==='off')fl='pip';await faceOn();}
$('#faceFlip').addEventListener('click',flip);
$('#faceMirror').addEventListener('change',e=>{fmir=e.target.checked;LS('fmir',fmir?'1':'0');paintFace();});
face.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;const a=b.dataset.f;
  if(a==='flip')flip();else if(a==='off')faceOff();else{fw=Math.max(20,Math.min(80,fw+(a==='plus'?8:-8)));LS('fw',fw);paintFace();requestAnimationFrame(()=>{const r=face.getBoundingClientRect();place(r.left,r.top);saveFpos();});}});
/* Arrastrar la ventanita */
let drag=null;
face.addEventListener('pointerdown',e=>{if(fl!=='pip'||e.target.closest('[data-f]'))return;const r=face.getBoundingClientRect();drag={dx:e.clientX-r.left,dy:e.clientY-r.top,id:e.pointerId};face.setPointerCapture(e.pointerId);face.classList.add('drag');});
face.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;place(e.clientX-drag.dx,e.clientY-drag.dy);});
const endDrag=()=>{if(!drag)return;drag=null;face.classList.remove('drag');saveFpos();};
face.addEventListener('pointerup',endDrag);face.addEventListener('pointercancel',endDrag);
function saveFpos(){const r=face.getBoundingClientRect();fpos={x:r.left/innerWidth,y:r.top/innerHeight};LS('fpos',JSON.stringify(fpos));}
addEventListener('resize',()=>{if(fl==='pip'&&fstream)paintFace();});
paintFace();

/* ---------- 📝 Letra: en vivo (micrófono) o con archivo .lrc/.txt ---------- */
const lyr=$('#lyr'),lPrev=$('#lyrPrev'),lCur=$('#lyrCur'),lInt=$('#lyrInt');
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let lrc=null,liveOn=false,srec=null,finals=[],interim='';
$('#lyrLang').value=LS('lang')||(/^en/i.test(navigator.language)?'en-US':/^pt/i.test(navigator.language)?'pt-BR':'es-ES');
function lyrShow(on){lyr.hidden=!on;$('#lyrBtn').setAttribute('aria-pressed',String(on));LS('lyr',on?'1':'0');if(!on)liveStop();else loadLrc();}
$('#lyrBtn').addEventListener('click',()=>lyrShow(lyr.hidden));
$('#lyrX').addEventListener('click',()=>lyrShow(false));
const lrcKey=()=>{const n=M.now();return n?'lrc:'+n.id:null;};
function parseLrc(txt){
  const out=[];const rx=/\[(\d{1,2}):(\d{1,2}(?:[.,]\d{1,3})?)\]/g;
  for(const line of txt.split(/\r?\n/)){const tags=[...line.matchAll(rx)];const text=line.replace(rx,'').trim();
    if(tags.length)tags.forEach(m=>out.push({t:+m[1]*60+parseFloat(m[2].replace(',','.')),text}));}
  if(out.length)return out.sort((a,b)=>a.t-b.t);
  const plain=txt.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);   // texto sin tiempos: se reparte a lo largo de la canción
  return plain.length?plain.map((text,i)=>({t:null,i,text,n:plain.length})):null;
}
function loadLrc(){const k=lrcKey();lrc=null;if(k){const t=LS(k);if(t)lrc=parseLrc(t);}paintLyr(true);
  if(!lrc&&k&&!lyr.hidden&&!liveOn&&LS('nf:'+k)!=='1')findLyrics(true);}
/* 🔎 Letra sincronizada desde LRCLIB (base pública y gratuita de letras), buscada por el nombre de la canción */
function cleanTitle(t){return String(t).replace(/\(.*?\)|\[.*?\]|\{.*?\}/g,' ').replace(/\b(letra|lyrics?|official|oficial|video|v[ií]deo|audio|mp3|m4a|hd|hq|4k|\d{2,3}\s?k(bps)?|remaster(ed)?|en vivo|live|karaoke|con letra)\b/gi,' ')
  .replace(/[_|]+/g,' ').replace(/\s+\d{1,2}\s*$/,'').replace(/\s+/g,' ').replace(/\s*-\s*$/,'').trim();}
let finding=null;
async function findLyrics(auto){
  const n=M.now();if(!n){if(!auto)toast('Primero elige una canción.');return false;}
  const k=lrcKey();if(finding===k)return false;
  if(!navigator.onLine){if(!auto)toast('Para buscar la letra se necesita internet. Sin internet usa «📄 Archivo».');return false;}
  finding=k;const q=cleanTitle(n.title);if(!auto||!lyr.hidden){lPrev.textContent='';lCur.textContent='🔎 Buscando la letra…';lInt.textContent=q;}
  try{
    const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),9000);
    const r=await fetch('https://lrclib.net/api/search?q='+encodeURIComponent(q),{signal:ctl.signal});clearTimeout(to);
    const list=r.ok?await r.json():[];const d=au.duration||0;
    const best=(Array.isArray(list)?list:[]).filter(x=>x&&(x.syncedLyrics||x.plainLyrics)&&!x.instrumental)
      .sort((a,b)=>(!!b.syncedLyrics-!!a.syncedLyrics)||(d?Math.abs((a.duration||0)-d)-Math.abs((b.duration||0)-d):0))[0];
    finding=null;if(lrcKey()!==k)return false;
    if(!best){LS('nf:'+k,'1');lrc=null;paintLyr(true);if(!lyr.hidden)lCur.textContent='No encontré la letra de esta canción. Prueba «🎙 Letra en vivo» o «📄 Archivo».';if(!auto)toast('No encontré la letra de «'+q+'».');return false;}
    const txt=best.syncedLyrics||best.plainLyrics;try{LS(k,txt.slice(0,60000));}catch{}lrc=parseLrc(txt);lastI=-2;paintLyr(true);
    toast(`📝 Letra encontrada: ${best.artistName?best.artistName+' – ':''}${best.trackName||q}${best.syncedLyrics?'':' (sin tiempos)'}`,3500);return true;
  }catch{finding=null;if(!auto)toast('No se pudo buscar la letra ahora. Revisa el internet o usa «📄 Archivo».');paintLyr(true);return false;}
}
$('#lyrFind').addEventListener('click',()=>{const k=lrcKey();if(k)LS('nf:'+k,'0');liveStop();findLyrics(false);});
$('#lrcFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  if(!M.now()){toast('Primero elige la canción y luego carga su letra.');return;}
  const t=await f.text();const p=parseLrc(t);if(!p){toast('El archivo no tiene letra.');return;}
  try{LS(lrcKey(),t.slice(0,60000));}catch{}lrc=p;liveStop();paintLyr();toast('📄 Letra cargada para «'+M.now().title+'»');});
function lrcAt(t){if(!lrc)return -1;if(lrc[0].t===null){const d=au.duration||0;return d?Math.min(lrc.length-1,Math.floor(t/d*lrc.length)):0;}
  let i=-1;for(let k=0;k<lrc.length;k++){if(lrc[k].t<=t+.15)i=k;else break;}return i;}
let lastI=-2;
function paintLyr(force){
  if(lyr.hidden&&!REC.on)return;
  if(lrc){const i=lrcAt(au.currentTime);if(i===lastI&&!force)return;lastI=i;
    lPrev.textContent=i>0?lrc[i-1].text:'';lCur.textContent=i>=0?(lrc[i].text||'♪'):'♪ …';lInt.textContent=lrc[i+1]?.text||'';return;}
  lastI=-2;
  if(liveOn){lPrev.textContent=finals.at(-2)||'';lCur.textContent=finals.at(-1)||(interim?'':'🎙 Escuchando…');lInt.textContent=interim;return;}
  lPrev.textContent='';lCur.textContent=SR?'Toca «🎙 Letra en vivo» o carga la letra en «📄 Archivo».':'Carga la letra en «📄 Archivo» (.lrc o .txt). La letra en vivo necesita Chrome.';lInt.textContent='';
}
au.addEventListener('timeupdate',()=>paintLyr());
au.addEventListener('loadedmetadata',()=>{finals=[];interim='';loadLrc();});
function liveStart(){
  if(!SR){toast('Este navegador no puede escribir la letra en vivo. Usa Chrome, o carga la letra en «📄 Archivo».',5000);return;}
  if(!navigator.onLine)toast('La letra en vivo necesita internet; sin internet usa «📄 Archivo».',4500);
  lrc=null;liveOn=true;finals=[];interim='';$('#lyrLive').setAttribute('aria-pressed','true');paintLyr();
  const go=()=>{srec=new SR();srec.lang=$('#lyrLang').value;srec.continuous=true;srec.interimResults=true;srec.maxAlternatives=1;
    srec.onresult=e=>{let fin='',inte='';for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i];if(r.isFinal)fin+=r[0].transcript;else inte+=r[0].transcript;}
      if(fin.trim()){finals.push(fin.trim().replace(/^./,c=>c.toUpperCase()));finals=finals.slice(-6);}interim=inte.trim();paintLyr();};
    srec.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){liveStop();toast('🎙 El micrófono está bloqueado para esta página. Permítelo en el 🔒 de la dirección y vuelve a intentar.',6000);}};
    srec.onend=()=>{if(liveOn)setTimeout(()=>{if(liveOn)try{go();}catch{}},300);};
    try{srec.start();}catch{}};
  go();
}
function liveStop(){liveOn=false;$('#lyrLive').setAttribute('aria-pressed','false');try{srec?.abort();}catch{}srec=null;interim='';paintLyr(true);}
$('#lyrLive').addEventListener('click',()=>liveOn?liveStop():liveStart());
$('#lyrLang').addEventListener('change',e=>{LS('lang',e.target.value);if(liveOn){liveStop();liveStart();}});
if(LS('lyr')==='1')lyrShow(true);

/* ---------- ⏺ Grabar: música + fondo + rostro + letra, en tiempo real ---------- */
const cv=document.createElement('canvas'),g=cv.getContext('2d');
const logo=new Image();logo.src='assets/marca/cubastv.svg';
let ac=null,mSrc=null,dest=null,mic=null,micNode=null,mr=null,chunks=[],t0=0,tick=0,drawT=0,blobUrl=null,lastBlob=null,lastName='',fmt2=LS('rfmt')||(innerWidth>innerHeight?'h':'v');
function paintFmt(){document.querySelectorAll('[data-fmt]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fmt===fmt2)));}
$('#recFmt').addEventListener('click',e=>{const b=e.target.closest('[data-fmt]');if(!b)return;fmt2=b.dataset.fmt;LS('rfmt',fmt2);paintFmt();});
['recVoice','recLyr','recLogo','recAuto'].forEach(id=>{const v=LS(id);if(v!==null)$('#'+id).checked=v==='1';$('#'+id).addEventListener('change',e=>LS(id,e.target.checked?'1':'0'));});
paintFmt();
function cover(src,x,y,w,h,mirror){const sw=src.videoWidth||src.naturalWidth,sh=src.videoHeight||src.naturalHeight;if(!sw||!sh)return false;
  const k=Math.max(w/sw,h/sh),dw=sw*k,dh=sh*k;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  if(mirror){g.translate(x+w/2,0);g.scale(-1,1);g.translate(-(x+w/2),0);}g.drawImage(src,x+(w-dw)/2,y+(h-dh)/2,dw,dh);g.restore();return true;}
function rrect(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function wrap(text,maxW){const words=String(text).split(/\s+/);const lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(g.measureText(t).width>maxW&&cur){lines.push(cur);cur=w;}else cur=t;}if(cur)lines.push(cur);return lines;}
function draw(){
  const W=cv.width,H=cv.height,sx=W/innerWidth,sy=H/innerHeight,u=Math.min(W,H)/720;
  const cs=getComputedStyle(body);g.fillStyle=cs.getPropertyValue('--bg').trim()||'#15120f';g.fillRect(0,0,W,H);
  const b=M.bg();let drew=false;
  if(b.kind==='video'||b.kind==='camara')drew=cover(b.vid,0,0,W,H,b.kind==='camara'&&b.front);
  else if(b.kind==='imagen'&&b.img.complete)drew=cover(b.img,0,0,W,H,false);
  else if(b.kind==='obs'){g.fillStyle='#ff00ff';g.fillRect(0,0,W,H);drew=true;}
  if(!drew){const gr=g.createRadialGradient(W/2,0,0,W/2,0,Math.max(W,H));gr.addColorStop(0,cs.getPropertyValue('--bg2').trim()||'#241a12');gr.addColorStop(1,cs.getPropertyValue('--bg').trim()||'#15120f');g.fillStyle=gr;g.fillRect(0,0,W,H);}
  if(fstream&&fl!=='off'&&fv.videoWidth){const mir=fmir&&ffac==='user';
    if(fl==='completa')cover(fv,0,0,W,H,mir);
    else if(fl==='abajo')cover(fv,0,H*.54,W,H*.46,mir);
    else{const r=face.getBoundingClientRect();const x=r.left*sx,y=r.top*sy,w=r.width*sx,h=r.height*sy;
      g.save();rrect(x,y,w,h,18*u);g.clip();cover(fv,x,y,w,h,mir);g.restore();g.lineWidth=4*u;g.strokeStyle=cs.getPropertyValue('--ac').trim()||'#ff7a3d';rrect(x,y,w,h,18*u);g.stroke();}}
  const n=M.now();
  if($('#recLogo').checked){
    if(logo.complete&&logo.naturalWidth){const lw=200*u,lh=lw*logo.naturalHeight/logo.naturalWidth;g.save();g.shadowColor='#000a';g.shadowBlur=8*u;g.drawImage(logo,24*u,24*u,lw,lh);g.restore();}
    if(n){const bh=104*u,bx=24*u,bw=W-48*u,by=H-bh-28*u;g.save();g.fillStyle='rgba(0,0,0,.55)';rrect(bx,by,bw,bh,22*u);g.fill();
      g.fillStyle='#ff7a3d';g.font=`800 ${20*u}px system-ui,sans-serif`;g.fillText('♪ CUBASTV MUSIC',bx+22*u,by+34*u);
      g.fillStyle='#fff';g.font=`800 ${32*u}px system-ui,sans-serif`;let t=n.title;while(g.measureText(t).width>bw-44*u&&t.length>4)t=t.slice(0,-2);if(t!==n.title)t=t.slice(0,-1)+'…';g.fillText(t,bx+22*u,by+74*u);
      const d=au.duration||0;if(d){g.fillStyle='rgba(255,255,255,.25)';g.fillRect(bx+22*u,by+bh-14*u,bw-44*u,5*u);g.fillStyle='#ff7a3d';g.fillRect(bx+22*u,by+bh-14*u,(bw-44*u)*Math.min(1,au.currentTime/d),5*u);}
      g.restore();}}
  if($('#recLyr').checked){const cur=lCur.textContent,prev=lPrev.textContent;const showing=!lyr.hidden&&cur&&!/^Toca|^Carga|^🎙 Escuchando|^🔎|^No encontré/.test(cur);
    if(showing){g.save();g.textAlign='center';g.shadowColor='#000';g.shadowBlur=10*u;const maxW=W-90*u;let y=H*(fl==='abajo'?.36:.64);
      if(prev){g.font=`700 ${34*u}px system-ui,sans-serif`;g.fillStyle='rgba(255,255,255,.6)';for(const l of wrap(prev,maxW).slice(-2)){g.fillText(l,W/2,y);y+=36*u;}y+=8*u;}
      g.font=`900 ${58*u}px system-ui,sans-serif`;g.lineWidth=7*u;g.strokeStyle='rgba(0,0,0,.55)';g.lineJoin='round';for(const l of wrap(cur,maxW).slice(0,3)){g.strokeText(l,W/2,y);g.fillStyle='#fff';g.fillText(l,W/2,y);y+=68*u;}
      const nx=lInt.textContent;if(nx){g.font=`700 ${34*u}px system-ui,sans-serif`;g.fillStyle='rgba(255,210,187,.85)';for(const l of wrap(nx,maxW).slice(0,2)){g.fillText(l,W/2,y);y+=36*u;}}
      g.restore();}}
}
function pickType(){const c=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];return c.find(t=>window.MediaRecorder?.isTypeSupported?.(t))||'';}
function graph(){if(ac)return;const AC=window.AudioContext||window.webkitAudioContext;ac=new AC();mSrc=ac.createMediaElementSource(au);dest=ac.createMediaStreamDestination();mSrc.connect(ac.destination);mSrc.connect(dest);
  au.addEventListener('play',()=>ac.state!=='running'&&ac.resume().catch(()=>{}));}
let rfl=LS('rfl')||'completa';
function paintRfl(){document.querySelectorAll('[data-rfl]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rfl===rfl)));$('#recFaceLay').hidden=!$('#recFace').checked;}
$('#recFaceLay').addEventListener('click',e=>{const b=e.target.closest('[data-rfl]');if(!b)return;rfl=b.dataset.rfl;LS('rfl',rfl);paintRfl();});
['recFace','recFromStart'].forEach(id=>{const v=LS(id);if(v!==null)$('#'+id).checked=v==='1';$('#'+id).addEventListener('change',e=>{LS(id,e.target.checked?'1':'0');paintRfl();});});
paintRfl();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function countdown(){const c=$('#countdown');c.hidden=false;for(const n of ['3','2','1']){c.textContent=n;c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop');await sleep(850);}c.hidden=true;}
async function recStart(){
  if(!window.MediaRecorder||!cv.captureStream){toast('Este navegador no puede grabar video. Usa Chrome actualizado (o Safari 15+ en iPhone).',5500);return;}
  closeAll();
  if(!M.now()){toast('Primero elige o carga una canción.');return;}
  /* 🤳 Tu rostro en cámara, como TikTok */
  if($('#recFace').checked){fl=rfl;LS('fl',fl);if(!fstream){if(!await faceOn())toast('Se grabará sin tu cámara.');}else paintFace();}
  /* 📝 La letra en pantalla: la guardada, o se busca sola */
  if($('#recLyr').checked){lyrShow(true);if(!lrc&&!liveOn)await findLyrics(true);}
  body.classList.add('recmode');$('#recBar').hidden=false;$('#recTitle').hidden=false;$('#recTitle').textContent='♪ '+M.now().title;
  const v=fmt2==='v';cv.width=v?720:1280;cv.height=v?1280:720;
  try{graph();await ac.resume();}catch(e){toast('No se pudo preparar el audio: '+(e.message||e));return;}
  if($('#recVoice').checked){try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:true}});micNode=ac.createMediaStreamSource(mic);const gn=ac.createGain();gn.gain.value=1.2;micNode.connect(gn).connect(dest);}
    catch{toast('🎤 Sin micrófono: se graba solo la música. Permítelo en el 🔒 de la dirección si quieres tu voz.',5000);mic=null;}}
  if($('#recFromStart').checked){au.pause();au.currentTime=0;await countdown();if(!body.classList.contains('recmode'))return;}
  draw();const vs=cv.captureStream(30);const st=new MediaStream([...vs.getVideoTracks(),...dest.stream.getAudioTracks()]);
  const type=pickType();
  try{mr=new MediaRecorder(st,type?{mimeType:type,videoBitsPerSecond:v?3500000:4500000,audioBitsPerSecond:160000}:undefined);}
  catch{try{mr=new MediaRecorder(st);}catch(e){toast('No se pudo empezar a grabar: '+(e.message||e));cleanup();return;}}
  chunks=[];mr.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};mr.onstop=finish;mr.start(1000);
  REC.on=true;t0=Date.now();body.classList.add('recording');$('#recBadge').hidden=false;
  const rb=$('#recBtn');rb.textContent='⏹ Detener';rb.classList.add('on');
  drawT=setInterval(draw,1000/30);tick=setInterval(()=>{$('#recT').textContent=fmt((Date.now()-t0)/1000);},500);
  if(au.paused&&au.getAttribute('src'))au.play().catch(()=>{});
}
function cleanup(){clearInterval(drawT);clearInterval(tick);mic?.getTracks().forEach(t=>t.stop());mic=null;try{micNode?.disconnect();}catch{}micNode=null;
  REC.on=false;body.classList.remove('recording','recmode');$('#recBadge').hidden=true;$('#recBar').hidden=true;$('#recTitle').hidden=true;$('#countdown').hidden=true;const rb=$('#recBtn');rb.textContent='⏺ Grabar';rb.classList.remove('on');}
function recStop(){if(mr&&mr.state!=='inactive')mr.stop();else cleanup();}
function finish(){const secs=(Date.now()-t0)/1000;cleanup();if(!chunks.length){toast('La grabación quedó vacía.');return;}
  const type=mr.mimeType||chunks[0].type||'video/webm';lastBlob=new Blob(chunks,{type});chunks=[];
  const d=new Date(),p=x=>String(x).padStart(2,'0');lastName=`CUBASTV-Music-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.${/mp4/.test(type)?'mp4':'webm'}`;
  if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=URL.createObjectURL(lastBlob);
  $('#recVid').src=blobUrl;$('#recSave').href=blobUrl;$('#recSave').download=lastName;
  $('#recInfo').textContent=`${fmt(secs)} · ${(lastBlob.size/1048576).toFixed(1)} MB · ${/mp4/.test(type)?'MP4':'WebM'}${/webm/.test(type)?' (si tu galería no lo abre, súbelo directo a TikTok o YouTube)':''}`;
  $('#recShare').hidden=!(navigator.canShare&&navigator.canShare({files:[new File([lastBlob],lastName,{type})]}));
  openSheet('#recSheet');
  autoSave(lastBlob,lastName,secs);
}
/* 💾 Cada grabación se guarda sola en ESTE dispositivo (IndexedDB) y, si quieres, también en Descargas.
   Nada se sube a ningún servidor: no usa la memoria de la web. */
let rdbP=null,curRecId=null;
function rdb(){if(rdbP)return rdbP;rdbP=new Promise((ok,no)=>{if(!window.indexedDB)return no(new Error('sin IndexedDB'));const r=indexedDB.open('cubastv-music-rec',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('recs',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});return rdbP;}
async function rdo(mode,fn){const d=await rdb();return new Promise((ok,no)=>{const tx=d.transaction('recs',mode);const r=fn(tx.objectStore('recs'));tx.oncomplete=()=>ok(r?.result);tx.onerror=tx.onabort=()=>no(tx.error);});}
function download(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),1000);}
async function autoSave(blob,name,secs){
  const info=$('#recInfo');const id='r'+Date.now().toString(36);let saved=false;
  try{navigator.storage?.persist?.();}catch{}
  try{await rdo('readwrite',st=>st.put({id,name,type:blob.type,blob,secs,size:blob.size,t:Date.now(),title:M.now()?.title||''}));saved=true;curRecId=id;}catch{}
  let dl=false;if($('#recAuto').checked){try{download(blobUrl,name);dl=true;}catch{}}
  info.textContent+=(saved?' · ✅ Guardado en «🎬 Mis grabaciones» de este dispositivo':' · ⚠️ No hubo espacio para guardarlo aquí: usa «Guardar»')+(dl?' · ⬇ También se descargó':'');
  toast(saved?'✅ Tu video quedó guardado en este dispositivo':'⚠️ Falta espacio: guárdalo con «Guardar»',4000);
  galCount();
}
async function galCount(){try{const n=await rdo('readonly',st=>st.count());$('#galN').textContent=n;$('#galN').hidden=!n;}catch{}}
const galUrls=[];
async function galOpen(){
  openSheet('#galSheet');const ul=$('#galList');galUrls.splice(0).forEach(u=>URL.revokeObjectURL(u));
  let list=[];try{list=await rdo('readonly',st=>st.getAll());}catch{}
  list.sort((a,b)=>b.t-a.t);
  if(!list.length){ul.innerHTML='<li class="gal-empty">Todavía no tienes grabaciones.<br>Toca <b>⏺ Grabar</b> para hacer la primera.</li>';}
  else ul.innerHTML=list.map(r=>{const u=URL.createObjectURL(r.blob);galUrls.push(u);const d=new Date(r.t);
    return `<li data-id="${r.id}"><video src="${u}#t=0.5" preload="metadata" muted playsinline></video><span class="gi"><b>${M.esc(r.title||r.name)}</b><small>${d.toLocaleDateString()} ${d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})} · ${fmt(r.secs)} · ${(r.size/1048576).toFixed(1)} MB</small></span>
      <button type="button" data-g="ver" aria-label="Ver">▶</button><a href="${u}" download="${M.esc(r.name)}" aria-label="Descargar">⬇</a><button type="button" data-g="del" aria-label="Borrar">🗑</button></li>`;}).join('');
  try{const e=await navigator.storage?.estimate?.();if(e)$('#galStore').textContent=`💾 Espacio usado por CUBASTV Music en este dispositivo: ${(e.usage/1048576).toFixed(0)} MB de ${(e.quota/1073741824).toFixed(1)} GB disponibles.`;}catch{}
}
$('#galBtn').addEventListener('click',galOpen);
$('#galList').addEventListener('click',async e=>{const b=e.target.closest('[data-g]');if(!b)return;const id=b.closest('li').dataset.id;
  if(b.dataset.g==='del'){if(!confirm('¿Borrar esta grabación de este dispositivo?'))return;try{await rdo('readwrite',st=>st.delete(id));}catch{}galCount();galOpen();return;}
  const r=await rdo('readonly',st=>st.get(id));if(!r)return;
  lastBlob=r.blob;lastName=r.name;curRecId=id;if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=URL.createObjectURL(r.blob);
  $('#recVid').src=blobUrl;$('#recSave').href=blobUrl;$('#recSave').download=r.name;
  $('#recInfo').textContent=`${fmt(r.secs)} · ${(r.size/1048576).toFixed(1)} MB · guardado en este dispositivo`;
  $('#recShare').hidden=!(navigator.canShare&&navigator.canShare({files:[new File([r.blob],r.name,{type:r.type})]}));
  openSheet('#recSheet');});
galCount();
$('#recBtn').addEventListener('click',()=>REC.on?recStop():openSheet('#recOpt'));
$('#recBadge').addEventListener('click',recStop);
$('#rbStop').addEventListener('click',()=>{if(REC.on)recStop();else cleanup();});
$('#rbFlip').addEventListener('click',flip);
$('#rbPlay').addEventListener('click',()=>{if(au.paused)au.play().catch(()=>{});else au.pause();});
const rbp=()=>{$('#rbPlay').textContent=au.paused?'▶':'⏸';$('#rbPlay').setAttribute('aria-label',au.paused?'Seguir la música':'Pausar la música');};
au.addEventListener('play',rbp);au.addEventListener('pause',rbp);
$('#recGo').addEventListener('click',recStart);
$('#recShare').addEventListener('click',async()=>{if(!lastBlob)return;try{await navigator.share({files:[new File([lastBlob],lastName,{type:lastBlob.type})],title:"CUBASTV Music"});}catch(e){if(e?.name!=='AbortError')toast('No se pudo compartir; usa «Guardar».');}});
$('#recDel').addEventListener('click',()=>{if(!confirm('¿Borrar este video de este dispositivo?'))return;if(curRecId){rdo('readwrite',st=>st.delete(curRecId)).then(galCount).catch(()=>{});curRecId=null;}$('#recVid').removeAttribute('src');if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=null;lastBlob=null;closeAll();});
addEventListener('beforeunload',e=>{if(REC.on){e.preventDefault();e.returnValue='';}});
window.MUSIC_REC={REC,draw,cv};
})();
