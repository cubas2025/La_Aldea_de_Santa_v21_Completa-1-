(() => {
'use strict';
/* Grabador de reacción para los saludos que se generan («La lista de los buenos» y «Santa tiene una lista mágica»).
   Abre la cámara frontal, reproduce el saludo y graba un video vertical con el saludo de fondo y la cara del niño o niña
   en una burbuja (o pantalla dividida), con el audio del saludo + el micrófono. También se puede bajar solo la reacción.
   Todo ocurre en este dispositivo: nada se sube. */
const SETS=[{canvas:'#lv-canvas',play:'#lv-play',dur:12.5,after:'#lv-play'},{canvas:'#good-canvas',play:'#sl-play',dur:15.5,after:'#sl-play'}];
const OUT_W=720,OUT_H=1280,$=s=>document.querySelector(s);
const pickType=()=>['video/mp4;codecs=avc1,mp4a','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>window.MediaRecorder?.isTypeSupported?.(t))||'';
const ext=t=>/mp4/.test(t)?'mp4':'webm';

/* Captura del audio del saludo: mientras se graba, cada <audio> que suena pasa también por la grabación. */
let actx=null,mixDest=null,hooking=false;const hooked=new WeakSet();
const origPlay=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(...a){
  if(hooking&&actx&&!this.muted&&!(this instanceof HTMLVideoElement&&this.dataset.rrCam)&&!hooked.has(this)){
    try{const src=actx.createMediaElementSource(this);src.connect(actx.destination);src.connect(mixDest);hooked.add(this);}catch{}
  }
  return origPlay.apply(this,a);
};

let dlg=null;
function dialog(){
  if(dlg)return dlg;
  dlg=document.createElement('dialog');dlg.className='ap-gate rr-dialog';dlg.setAttribute('aria-labelledby','rr-title');
  dlg.innerHTML=`<button type="button" class="ap-gate-close" aria-label="Cerrar">×</button><div data-rr-body></div>`;
  document.body.append(dlg);
  dlg.querySelector('.ap-gate-close').addEventListener('click',()=>dlg.close());
  dlg.addEventListener('close',cleanup);
  return dlg;
}
let cam=null,rec=null,raf=0,urls=[],stopT=0;
function cleanup(){
  hooking=false;cancelAnimationFrame(raf);clearTimeout(stopT);
  try{if(rec&&rec.state!=='inactive')rec.stop();}catch{}rec=null;
  cam?.getTracks().forEach(t=>t.stop());cam=null;
  for(const u of urls)URL.revokeObjectURL(u);urls=[];
}
function roundRect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function coverDraw(g,v,x,y,w,h,mirror){
  const vw=v.videoWidth||v.width,vh=v.videoHeight||v.height;if(!vw||!vh)return;
  const s=Math.max(w/vw,h/vh),sw=w/s,sh=h/s;g.save();if(mirror){g.translate(x*2+w,0);g.scale(-1,1);}g.drawImage(v,(vw-sw)/2,(vh-sh)/2,sw,sh,x,y,w,h);g.restore();
}

async function open(set){
  const d=dialog(),body=d.querySelector('[data-rr-body]');if(!d.open)d.showModal();
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){body.innerHTML='<h2 id="rr-title">Tu navegador no permite grabar</h2><p>Prueba con Chrome, Edge o Safari actualizados.</p>';return;}
  body.innerHTML=`<span class="paywall-lock" aria-hidden="true">🎥</span><p class="eyebrow">GRABADOR DE REACCIÓN</p><h2 id="rr-title">Graba su cara de sorpresa</h2>
<p>Se abrirá la cámara frontal. Pon el celular frente al niño o niña, toca <strong>Grabar</strong> y el saludo de Santa empezará solo.</p>
<div class="rr-preview"><video data-rr-cam="1" muted playsinline autoplay></video><p class="fine" data-rr-st role="status">Pidiendo permiso para la cámara…</p></div>
<label>Diseño del video<select data-rr-layout><option value="bubble">Saludo con la reacción en burbuja</option><option value="split">Pantalla dividida (saludo arriba, reacción abajo)</option></select></label>
<div class="paywall-actions"><button type="button" class="button" data-rr-go disabled>⏺ Grabar reacción</button></div>
<p class="fine">🔒 La cámara y el micrófono se usan solo en este dispositivo. El video no se sube a ningún lado.</p>`;
  const vid=body.querySelector('video'),st=body.querySelector('[data-rr-st]'),go=body.querySelector('[data-rr-go]');
  try{cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:720},height:{ideal:1280}},audio:{echoCancellation:true,noiseSuppression:true}});}
  catch(err){st.textContent=err.name==='NotAllowedError'?'No diste permiso a la cámara. Actívalo en el candado de la barra de direcciones y vuelve a intentarlo.':'No se encontró una cámara en este dispositivo.';return;}
  if(!d.open){cleanup();return;}
  vid.srcObject=cam;await vid.play().catch(()=>{});st.textContent='📷 Cámara lista. Cuando estés listo, toca «Grabar reacción».';go.disabled=false;
  go.addEventListener('click',()=>record(set,vid,body.querySelector('[data-rr-layout]').value,body),{once:true});
}
function record(set,vid,layout,body){
  const greet=$(set.canvas),play=$(set.play);if(!greet||!play)return;
  const out=document.createElement('canvas');out.width=OUT_W;out.height=OUT_H;const g=out.getContext('2d');
  actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume?.();
  mixDest=actx.createMediaStreamDestination();
  const mic=cam.getAudioTracks().length?actx.createMediaStreamSource(new MediaStream(cam.getAudioTracks())):null;
  if(mic){const gm=actx.createGain();gm.gain.value=1;mic.connect(gm).connect(mixDest);}
  const stream=new MediaStream([...out.captureStream(30).getVideoTracks(),...mixDest.stream.getAudioTracks()]);
  const type=pickType(),chunks=[];rec=new MediaRecorder(stream,type?{mimeType:type,videoBitsPerSecond:3_500_000}:{});
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const camChunks=[],camRec=new MediaRecorder(cam,type?{mimeType:type}:{});camRec.ondataavailable=e=>{if(e.data.size)camChunks.push(e.data);};
  const t0=performance.now();
  function frame(){
    const t=(performance.now()-t0)/1000;
    g.fillStyle='#0b1838';g.fillRect(0,0,OUT_W,OUT_H);
    if(layout==='split'){coverDraw(g,greet,0,0,OUT_W,OUT_H/2,false);coverDraw(g,vid,0,OUT_H/2,OUT_W,OUT_H/2,true);
      g.fillStyle='#ffd84d';g.fillRect(0,OUT_H/2-3,OUT_W,6);}
    else{coverDraw(g,greet,0,0,OUT_W,OUT_H,false);
      const bw=250,bh=330,bx=OUT_W-bw-26,by=OUT_H-bh-150;
      g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=24;roundRect(g,bx-6,by-6,bw+12,bh+12,34);g.fillStyle='#ffd84d';g.fill();g.restore();
      g.save();roundRect(g,bx,by,bw,bh,28);g.clip();coverDraw(g,vid,bx,by,bw,bh,true);g.restore();
      g.fillStyle='#b9142b';roundRect(g,bx+30,by+bh-18,bw-60,36,18);g.fill();g.fillStyle='#fff';g.font='700 20px "DM Sans",sans-serif';g.textAlign='center';g.fillText('😮 ¡Su reacción!',bx+bw/2,by+bh+7);}
    g.fillStyle='rgba(185,20,43,.9)';roundRect(g,20,20,130,40,20);g.fill();g.fillStyle='#fff';g.font='700 20px "DM Sans",sans-serif';g.textAlign='left';
    if(Math.floor(t*2)%2===0){g.beginPath();g.arc(42,40,7,0,7);g.fill();}g.fillText(`REC ${Math.floor(t)}s`,56,47);
    raf=requestAnimationFrame(frame);
  }
  const st=body.querySelector('[data-rr-st]');
  body.querySelector('.paywall-actions').innerHTML='<button type="button" class="button outline" data-rr-stop>⏹ Terminar ahora</button>';
  st.textContent='🔴 Grabando… ¡Mira cómo reacciona!';
  hooking=true;frame();rec.start(500);camRec.start(500);
  if(/Detener/.test(play.textContent))play.click();   // si ya estaba sonando, empieza de nuevo
  setTimeout(()=>play.click(),150);
  setTimeout(()=>{if(rec&&rec.state==='recording'&&!/Detener/.test(play.textContent)){   // el saludo no arrancó (falta el nombre u otro dato)
    hooking=false;clearTimeout(stopT);cancelAnimationFrame(raf);rec.onstop=null;camRec.onstop=null;try{rec.stop();camRec.stop();}catch{}rec=null;
    st.textContent='⚠️ El saludo no empezó. Cierra esta ventana, escribe el nombre (elige uno de las sugerencias) y vuelve a tocar «Grabar reacción».';
    body.querySelector('.paywall-actions').innerHTML='';}},2500);
  const finish=()=>{
    if(!rec||rec.state==='inactive')return;clearTimeout(stopT);hooking=false;
    let left=2;const done=()=>{if(--left)return;cancelAnimationFrame(raf);result(new Blob(chunks,{type:rec?.mimeType||type||'video/webm'}),new Blob(camChunks,{type:camRec.mimeType||type||'video/webm'}),body);};
    rec.onstop=done;camRec.onstop=done;rec.stop();camRec.stop();
    if(/Detener/.test(play.textContent))play.click();
  };
  body.querySelector('[data-rr-stop]').addEventListener('click',finish);
  stopT=setTimeout(finish,(set.dur+2.5)*1000);   // el saludo dura ~12-15 s y se dejan 2 s más para la reacción
}
function result(blob,camBlob,body){
  cam?.getTracks().forEach(t=>t.stop());cam=null;
  const u=URL.createObjectURL(blob),uc=URL.createObjectURL(camBlob);urls.push(u,uc);const e=ext(blob.type),stamp=new Date().toISOString().slice(0,10);
  body.innerHTML=`<span class="paywall-lock" aria-hidden="true">🎉</span><h2 id="rr-title">¡Reacción grabada!</h2><video class="rr-result" src="${u}" controls playsinline></video>
<div class="paywall-actions"><a class="button green" href="${u}" download="reaccion-saludo-santa-${stamp}.${e}">⬇ Descargar video con reacción</a><a class="button outline" href="${uc}" download="solo-reaccion-${stamp}.${ext(camBlob.type)}">⬇ Solo la reacción</a>${navigator.canShare?'<button type="button" class="button outline" data-rr-share>📤 Compartir</button>':''}<button type="button" class="button outline" data-rr-again>🔁 Grabar otra vez</button></div>
<p class="fine">${e==='webm'?'Formato WebM: se ve en Chrome, Android y WhatsApp Web. ':''}Pide permiso a los papás antes de publicar el video de un niño o niña.</p>`;
  body.querySelector('[data-rr-share]')?.addEventListener('click',async()=>{const f=new File([blob],`reaccion-santa.${e}`,{type:blob.type});
    if(navigator.canShare({files:[f]}))try{await navigator.share({files:[f],title:'Mi reacción al saludo de Santa',text:'🎅 ¡Mira mi reacción al saludo de Santa! #laaldeadesanta'});}catch{}
    else window.ALDEA_PAY?.toast?.('Este dispositivo no permite compartir videos: descárgalo y súbelo.');});
  body.querySelector('[data-rr-again]').addEventListener('click',()=>{const s=current;cleanup();open(s);});
}
let current=null;
for(const set of SETS){
  const anchor=$(set.after);if(!anchor)continue;
  const b=document.createElement('button');b.type='button';b.className='button gold rr-open';b.innerHTML='🎥 Grabar reacción';
  b.title='Abre la cámara y graba la cara del niño o niña mientras ve su saludo';
  anchor.after(b);b.addEventListener('click',()=>{current=set;open(set);});
}
})();
