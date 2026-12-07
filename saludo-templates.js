(() => {
'use strict';
/* Estudio «Santa te saluda por tu nombre» (página Lista de los buenos).
   Plantilla sin foto: Santa dice el nombre con su voz grabada dos veces —al empezar y después de
   «¡Felicidades!», cuando el nombre ya se reveló en el cielo— y, mientras dura el destello en el cielo, el nombre se forma con polvo mágico que llega
   desde el fondo, se agranda y queda en letras doradas. Se ve en el lienzo y se graba como video. Todo ocurre en el dispositivo.
   Los tiempos se midieron en el video original (videos/plantillas nuevas/plantilla santa - navidad.mp4):
   - huecos de la voz donde va el nombre (sin sonido en el audio original);
   - destello: la chispa sale de la mano de Santa a los 17,8 s, sube y estalla en un aro de luz (18,9 s) y la escena
     cambia a los 22,9 s. «track» es la posición de la chispa y luego del centro del aro, medida cada décima de segundo. */
const TEMPLATES={
  'saludo-santa-vertical':{title:'Santa dice tu nombre · destello en el cielo',
    video:'assets/plantillas/saludo-santa-vertical.mp4',voz:'assets/plantillas/saludo-santa-voz.mp3',
    cover:'assets/plantillas/portadas/saludo-santa-vertical.jpg',w:720,h:1280,dur:30.83,
    // [desde, hasta] del silencio en la voz. end:true = el nombre termina justo antes de la frase siguiente.
    // (el hueco después de «¡Qué alegría saludarte!», 3,54–4,82 s, queda como pausa: el nombre solo va al inicio y al revelarse)
    slots:[{from:0,to:1.35,end:true},{from:22.90,to:24.58}],
    sky:{from:17.8,to:22.9,          // lo que dura el destello
      formed:19.6,                   // el polvo ya formó el nombre dentro del aro
      grow:[19.75,21.05],            // crece desde el aro hasta el ancho de la pantalla
      fade:22.3,                     // empieza a deshacerse en polvo
      ring:.42,                    // ancho del nombre dentro del aro (fracción de la pantalla)
      end:{x:.5,y:.345},maxW:.94,size:.17,
      track:[[17.8,.40,.42],[18.0,.397,.36],[18.2,.419,.32],[18.4,.436,.286],[18.6,.447,.267],[18.8,.464,.216],[19.0,.481,.207],
        [19.2,.496,.213],[19.5,.509,.214],[19.8,.505,.219],[20.0,.507,.232],[20.5,.509,.25],[21.0,.506,.262],[21.5,.51,.266],[22.9,.515,.27]]}}
};

const $=s=>document.querySelector(s),SP=window.SANTA_LIST_SPEECH,VC=window.ALDEA_VCACHE;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=p=>1-Math.pow(1-p,3),inout=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
const FONT=`'Cormorant Garamond',Georgia,serif`;

/* ---------- Polvo mágico ---------- */
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0;}
let sprite=null;
function dot(){   // punto de luz con halo (se dibuja con «lighter» para que brille)
  if(sprite)return sprite;const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),r=g.createRadialGradient(16,16,0,16,16,16);
  r.addColorStop(0,'rgba(255,255,245,1)');r.addColorStop(.22,'rgba(255,236,170,.95)');r.addColorStop(.5,'rgba(255,196,80,.35)');r.addColorStop(1,'rgba(255,170,40,0)');
  g.fillStyle=r;g.fillRect(0,0,32,32);return sprite=c;}
function track(S,t){const K=S.track;if(t<=K[0][0])return [K[0][1],K[0][2]];
  for(let i=1;i<K.length;i++)if(t<=K[i][0]){const a=K[i-1],b=K[i],f=(t-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];}
  const z=K[K.length-1];return [z[1],z[2]];}
/* Prepara el nombre (en su tamaño final, a lo ancho de la pantalla): líneas y los puntos de las letras hacia donde vuela el polvo.
   Todo se guarda relativo al centro del nombre, porque el nombre se mueve (del aro al centro) y cambia de tamaño. */
function layout(T,nombre){
  const W=T.w,H=T.h,S=T.sky,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const fit=(lines,size)=>{g.font=`700 ${size}px ${FONT}`;const w=Math.max(...lines.map(l=>g.measureText(l).width));return w>S.maxW*W?size*S.maxW*W/w:size;};
  let lines=[nombre],size=fit(lines,S.size*H);
  const words=nombre.split(/\s+/);
  if(size<S.size*H*.6&&words.length>1){   // nombre largo: en dos líneas
    let best=null;for(let i=1;i<words.length;i++){const L=[words.slice(0,i).join(' '),words.slice(i).join(' ')],s=fit(L,S.size*H*.8);if(!best||s>best.size)best={lines:L,size:s};}
    lines=best.lines;size=best.size;}
  const lh=size*1.0,cx=W/2,cy=H/2,y0=-(lines.length-1)*lh/2;
  g.font=`700 ${size}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';
  lines.forEach((l,i)=>g.fillText(l,cx,cy+y0+i*lh));
  const width=Math.max(...lines.map(l=>g.measureText(l).width));
  const img=g.getImageData(0,0,W,H).data,pts=[];
  let step=Math.max(2,Math.round(size/42));
  const scan=()=>{pts.length=0;for(let y=0;y<H;y+=step)for(let x=0;x<W;x+=step)if(img[(y*W+x)*4+3]>140)pts.push(x-cx,y-cy);};
  scan();while(pts.length/2>2800){step++;scan();}
  const R=rng(hash(nombre)),P=[];
  for(let i=0;i<pts.length;i+=2){const a=R()*Math.PI*2,d=(.2+R()*.6)*W;
    P.push({tx:pts[i],ty:pts[i+1],ox:Math.cos(a)*d,oy:Math.sin(a)*d*.6,z0:6+R()*10,delay:R()*.45+(pts[i]/width+.5)*.35,rot:(R()-.5)*3,
      r:(.55+R()*.8)*step*1.1,ph:R()*7,tw:2+R()*4,vx:(R()-.5)*W*.25,vy:-(.08+R()*.3)*H});}
  const F=[];for(let i=0;i<80;i++)F.push({x:(R()-.5)*1.15,y:(R()-.5)*2.6,r:1.4+R()*3,ph:R()*7,sp:.4+R()*1.2});   // chispas libres (en tamaños del nombre)
  const layer=document.createElement('canvas');layer.width=W;layer.height=H;
  return {lines,size,lh,y0,width,P,F,step,layer,s0:Math.min(1,S.ring*W/width)};
}
/* Dibuja el nombre de polvo mágico en el segundo t del video (el lienzo ya tiene el cuadro del video).
   1) 17,8 s: el polvo nace en la chispa de Santa y sube con ella, girando como desde el fondo.
   2) Dentro del aro de luz el polvo forma el nombre, pequeño.  3) El nombre crece hasta el ancho de la pantalla.
   4) Al final se deshace en polvo que sube con el humo y se apaga cuando cambia la escena.
   Las letras son de luz (se suman al cielo con «screen»), llevan la textura del humo del video y no tienen sombra oscura:
   así parecen parte del destello y no un texto pegado encima. */
function drawSky(ctx,T,L,t){
  const S=T.sky;if(!L||t<S.from||t>=S.to)return;
  const W=T.w,H=T.h,spr=dot();
  const g=inout(clamp((t-S.grow[0])/(S.grow[1]-S.grow[0])));
  const [ax,ay]=track(S,t),cx=(ax+(S.end.x-ax)*g)*W,cy=(ay+(S.end.y-ay)*g)*H;
  const sc=(L.s0+(1-L.s0)*g)*(1+.01*Math.sin(t*2.2)),out=clamp((t-S.fade)/(S.to-.04-S.fade)),live=1-out;
  const ta=clamp((t-(S.formed-.45))/.6)*live;   // brillo de las letras
  ctx.save();ctx.shadowColor='transparent';
  // halo cálido que acompaña al nombre (más grande cuando el nombre crece)
  const hr=Math.max(W*.12,L.width*sc*.75),halo=clamp((t-S.from)/.4)*live*(.8+.2*Math.sin(t*3.1));
  {const rg=ctx.createRadialGradient(cx,cy,0,cx,cy,hr);rg.addColorStop(0,`rgba(255,226,160,${.22*halo})`);rg.addColorStop(.5,`rgba(255,205,120,${.14*halo})`);rg.addColorStop(1,'rgba(255,190,90,0)');
    ctx.globalCompositeOperation='lighter';ctx.fillStyle=rg;ctx.fillRect(cx-hr,cy-hr,hr*2,hr*2);}
  if(ta>0){
    // capa de letras: degradado dorado + la textura del humo del propio video
    const lc=L.layer.getContext('2d');lc.setTransform(1,0,0,1,0,0);lc.globalCompositeOperation='source-over';lc.globalAlpha=1;lc.clearRect(0,0,W,H);
    lc.setTransform(sc,0,0,sc,cx,cy);lc.font=`700 ${L.size}px ${FONT}`;lc.textAlign='center';lc.textBaseline='middle';
    const top=L.y0-L.size*.55,bot=-L.y0+L.size*.55,gr=lc.createLinearGradient(0,top,0,bot);
    gr.addColorStop(0,'#fff3c4');gr.addColorStop(.42,'#ffd25e');gr.addColorStop(.78,'#e3951f');gr.addColorStop(1,'#ffdc8a');lc.fillStyle=gr;
    L.lines.forEach((l,i)=>lc.fillText(l,0,L.y0+i*L.lh));
    // brillo que recorre las letras
    const sw=((t-S.formed)*.5)%1.5;if(sw>0&&sw<1){lc.globalCompositeOperation='source-atop';const x=(sw-.5)*L.width*1.3,lg=lc.createLinearGradient(x-L.size,0,x+L.size,0);
      lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,'rgba(255,255,255,.8)');lg.addColorStop(1,'rgba(255,255,255,0)');lc.fillStyle=lg;lc.fillRect(-W,-H,W*2,H*2);}
    lc.setTransform(1,0,0,1,0,0);lc.globalCompositeOperation='source-atop';lc.globalAlpha=.32;lc.drawImage(ctx.canvas,0,0,W,H);   // textura del humo
    // al deshacerse, las letras se van comiendo de abajo hacia arriba con un borde de polvo
    if(out>0){lc.globalAlpha=1;lc.globalCompositeOperation='destination-out';const yb=cy+(-L.y0+L.size*.6)*sc-(L.lh*L.lines.length+L.size*.4)*sc*ease(out)*1.15,fg=lc.createLinearGradient(0,yb-L.size*.5*sc,0,yb+L.size*.2*sc);
      fg.addColorStop(0,'rgba(0,0,0,0)');fg.addColorStop(1,'rgba(0,0,0,1)');lc.fillStyle=fg;lc.fillRect(0,yb-L.size*.5*sc,W,H);}
    // se suma al cielo: un resplandor amplio, la luz de las letras y un poco de cuerpo para que se lea
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(.12+.25*g)*ta;ctx.shadowColor='rgba(255,170,60,1)';ctx.shadowBlur=L.size*sc*.7;ctx.drawImage(L.layer,0,0);
    // cuerpo con un borde ámbar suave (no sombra negra): se lee incluso sobre el aro blanco (más marcado mientras es pequeño)
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.9*ta;ctx.shadowColor=`rgba(140,52,0,${.95-.25*g})`;ctx.shadowBlur=Math.max(4,L.size*sc*.1);ctx.drawImage(L.layer,0,0);
    if(g<1){ctx.globalAlpha=.8*ta*(1-g);ctx.drawImage(L.layer,0,0);}
    ctx.shadowColor='transparent';ctx.globalCompositeOperation='screen';ctx.globalAlpha=.35*ta;ctx.drawImage(L.layer,0,0);
  }
  // el polvo: nace pequeño y lejano en la chispa, la sigue hasta el aro y vuela a su lugar en cada letra
  ctx.globalCompositeOperation='lighter';ctx.shadowColor='transparent';
  const D=S.formed-S.from-.8;   // el último grano (retraso máx. 0,8 s) llega justo en «formed»
  for(const p of L.P){
    const q=clamp((t-S.from-p.delay)/D),pre=clamp((t-S.from)/.3);
    const e=ease(q),z=p.z0+(1-p.z0)*e,an=p.rot*(1-e),c=Math.cos(an),s=Math.sin(an);
    const wx=(p.tx*sc+p.ox*(1-e)),wy=(p.ty*sc+p.oy*(1-e));
    let x=cx+(wx*c-wy*s)/z,y=cy+(wx*s+wy*c)/z;
    if(out>0){const o=ease(out),lift=clamp(out*1.6-(p.ty*sc+L.size*.6)/(L.size*1.4)*.6);x+=p.vx*o*lift;y+=p.vy*o*lift;}
    const tw=.55+.45*Math.sin(t*p.tw+p.ph),a=pre*(q<1?.4+.6*q:.3+.5*tw)*(1-out*out)*(1-ta*.6*(1-out));
    if(a<=.02)continue;const r=p.r*Math.sqrt(sc)*(q<1?1.8-.8*e:1)*(1+out*.4)/Math.pow(z,.3);
    ctx.globalAlpha=a;ctx.drawImage(spr,x-r*2,y-r*2,r*4,r*4);}
  // chispas libres alrededor del nombre
  for(const f of L.F){const a=clamp((t-S.from)/1.2)*live*(.5+.5*Math.sin(t*f.sp*4+f.ph));if(a<=.05)continue;
    const r=f.r*(.7+.3*Math.sin(t*3+f.ph));ctx.globalAlpha=a;ctx.drawImage(spr,cx+f.x*L.width*sc-r*2,cy+f.y*L.size*sc-r*2-((t-S.from)*f.sp*14)%40,r*4,r*4);}
  ctx.restore();
}

/* ---------- Voz: la voz de Santa + el nombre grabado en sus huecos ---------- */
const bufs=new Map();
async function decode(actx,src){
  if(!bufs.has(src))bufs.set(src,fetch(src).then(r=>{if(!r.ok)throw new Error('No se pudo cargar la voz de Santa.');return r.arrayBuffer();}));
  const ab=await bufs.get(src);return actx.decodeAudioData(ab.slice(0));}
/* Parte con voz de la grabación del nombre: solo quita el silencio real del principio y del final (umbral muy bajo
   y márgenes amplios, para no cortar la primera ni la última letra). La grabación NUNCA se acelera ni se modifica. */
function voiced(buf,lead=0){
  const d=buf.getChannelData(0),R=buf.sampleRate,thr=.003;let a=Math.floor(lead*R),b=d.length-1;
  while(a<b&&Math.abs(d[a])<thr)a++;while(b>a&&Math.abs(d[b])<thr)b--;
  a=Math.max(Math.floor(lead*R),a-Math.round(.05*R));b=Math.min(d.length-1,b+Math.round(.12*R));
  let peak=0;for(let i=a;i<=b;i++)peak=Math.max(peak,Math.abs(d[i]));
  return {off:a/R,dur:(b-a)/R,rms:loud(d,R,a,b),peak};}
/* Volumen de la voz (solo los tramos con sonido, en ventanas de 20 ms). */
function loud(d,R,a=0,b=d.length-1){const w=Math.round(R*.02);let s=0,n=0;
  for(let i=a;i+w<=b;i+=w){let e=0;for(let j=i;j<i+w;j++)e+=d[j]*d[j];e/=w;if(e>4e-4){s+=e;n++;}}return n?Math.sqrt(s/n):0;}
/* Línea de tiempo: si el nombre no cabe en un hueco, el hueco se alarga (Santa está callado ahí: el video va un poco
   más lento solo en ese momento) y lo que sigue de la voz se corre. toOut: tiempo del video → tiempo final; toVid: al revés. */
function timeline(T,v){
  const PRE=.1,POST=.22;
  const segs=T.slots.map(s=>{const room=s.to-s.from,need=v?v.dur+(s.end?.08:PRE)+POST:room;return {from:s.from,to:s.to,out:Math.max(room,need),end:s.end};});
  const toOut=vt=>{let o=vt;for(const s of segs){if(vt<=s.from)break;o+=(Math.min(vt,s.to)-s.from)*(s.out/(s.to-s.from)-1);}return o;};
  const toVid=ot=>{let shift=0;for(const s of segs){const a=s.from+shift;if(ot<=a)break;if(ot<a+s.out)return s.from+(ot-a)*(s.to-s.from)/s.out;shift+=s.out-(s.to-s.from);}return ot-shift;};
  const rateAt=vt=>{for(const s of segs)if(vt>=s.from&&vt<s.to)return (s.to-s.from)/s.out;return 1;};
  // cuándo suena el nombre en cada hueco (tiempo final)
  const names=v?segs.map(s=>{const a=toOut(s.from),b=a+s.out;return s.end?Math.max(a+.08,b-POST-v.dur):a+PRE;}):[];
  return {segs,toOut,toVid,rateAt,names};
}

/* Escena: video + voz sincronizados en un lienzo. Devuelve {canvas, done, stop()}; con record:true, done = {blob, ext, aac}. */
async function scene({template='saludo-santa-vertical',nombre='',voice=null,canvas,record=false,onProgress}={}){
  const T=TEMPLATES[template];if(!T)throw new Error('Plantilla no encontrada.');
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error('Este navegador no puede reproducir la voz de Santa.');
  const actx=new AC();if(actx.state==='suspended')await actx.resume().catch(()=>{});
  const [base,nb]=await Promise.all([decode(actx,T.voz),voice?.src?decode(actx,voice.src).catch(()=>null):null]);
  const v=nb?voiced(nb,voice.lead||0):null;
  const video=document.createElement('video');video.playsInline=true;video.muted=true;video.defaultMuted=true;video.preload='auto';video.crossOrigin='anonymous';
  video.src=VC?await VC.get(T.video):T.video;
  await new Promise((res,rej)=>{if(video.readyState>=3)return res();let to=0;const ok=()=>{clearTimeout(to);res();};
    video.addEventListener('canplaythrough',ok,{once:true});video.addEventListener('loadeddata',()=>{to=setTimeout(ok,5000);},{once:true});
    video.addEventListener('error',()=>rej(new Error('No se pudo cargar la plantilla.')),{once:true});video.load();});
  try{await document.fonts?.load(`700 40px 'Cormorant Garamond'`);}catch{}
  const L=nombre?layout(T,nombre):null;
  const out=canvas||document.createElement('canvas');out.width=T.w;out.height=T.h;const ctx=out.getContext('2d');
  const paint=t=>{ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(video,0,0,T.w,T.h);drawSky(ctx,T,L,t);};
  const gain=actx.createGain();gain.gain.value=.88;   // un poco de margen: la voz original ya llega a −0,2 dB y el MP4 la empujaría a saturar
  const dst=record?actx.createMediaStreamDestination():null;gain.connect(dst||actx.destination);
  let recorder=null,chunks=[],recStopped=null,mime='';
  if(record){
    if(!window.MediaRecorder||!out.captureStream)throw new Error('Este navegador no puede grabar video. Usa Chrome, Edge o Safari actualizados.');
    const stream=out.captureStream(30);for(const tr of dst.stream.getAudioTracks())stream.addTrack(tr);
    const types=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1.42E01E,opus','video/mp4;codecs=avc1.42E01E','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
    mime=types.find(t=>MediaRecorder.isTypeSupported?.(t))||'';
    recorder=new MediaRecorder(stream,{mimeType:mime||undefined,videoBitsPerSecond:4.5e6});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recStopped=new Promise(r=>{recorder.onstop=r;});
  }
  video.currentTime=0;paint(0);
  // el nombre suena tan fuerte como Santa en el resto del video; un limitador suave solo frena los picos (nunca satura)
  const lim=actx.createDynamicsCompressor();lim.threshold.value=-4;lim.knee.value=3;lim.ratio.value=20;lim.attack.value=.002;lim.release.value=.08;lim.connect(gain);
  const nameVol=v?.rms?clamp(loud(base.getChannelData(0),base.sampleRate)/v.rms,1,4):1;
  const srcs=[],play=(buf,at,off,dur,vol=0)=>{if(dur<=0)return;const s=actx.createBufferSource();s.buffer=buf;
    if(vol){const g=actx.createGain();g.gain.value=vol;s.connect(g);g.connect(lim);}else s.connect(gain);s.start(at,off,dur);srcs.push(s);};
  const TL=timeline(T,v),t0=actx.currentTime+.35,end=TL.toOut(T.dur)+.25;
  // la voz de Santa por tramos (entre huecos), cada tramo en su lugar de la línea de tiempo
  const cuts=[0,...TL.segs.flatMap(s=>[s.from,s.to]),base.duration];
  for(let i=0;i<cuts.length;i+=2){const a=cuts[i],b=Math.min(base.duration,cuts[i+1]);play(base,t0+TL.toOut(a),a,b-a);}
  if(v)for(const at of TL.names)play(nb,t0+at,v.off,v.dur,nameVol);   // el nombre tal cual fue grabado (solo se iguala el volumen)
  recorder?.start(500);
  let stopped=false,raf=0,started=false,resolveEnd;const ended=new Promise(r=>{resolveEnd=r;});
  /* El reloj es la voz: el video se ajusta a ella (un poco más rápido o lento, o salta si se atrasó mucho). */
  function frame(){
    if(stopped)return;const at=actx.currentTime-t0;
    if(!started&&at>=-.06){started=true;video.play().catch(()=>{});}
    const vt=clamp(TL.toVid(Math.max(0,at)),0,T.dur);
    if(started&&!video.paused&&!video.ended){const diff=video.currentTime-vt;
      if(Math.abs(diff)>.35)video.currentTime=vt;else{const r=TL.rateAt(vt)*clamp(1-diff*1.5,.9,1.1);if(Math.abs(r-video.playbackRate)>.01)video.playbackRate=r;}}
    paint(started?video.currentTime:0);onProgress?.(clamp(at/end));
    if(at>=end){resolveEnd();return;}
    raf=requestAnimationFrame(frame);
  }
  const tick=setInterval(()=>{if(stopped)return;if(document.hidden)frame();},120);   // si la pestaña queda en segundo plano
  frame();
  const clean=()=>{stopped=true;cancelAnimationFrame(raf);clearInterval(tick);for(const s of srcs){try{s.stop();}catch{}}video.pause();video.removeAttribute('src');video.load();};
  const done=(async()=>{await ended;let result=null;
    if(recorder){if(recorder.state!=='inactive')recorder.stop();await recStopped;const type=(mime||'video/webm').split(';')[0];result={blob:new Blob(chunks,{type}),ext:type.includes('mp4')?'mp4':'webm',aac:mime.includes('mp4a')};}
    clean();actx.close().catch(()=>{});return result;})();
  return {canvas:out,duration:end,done,stop(){clean();resolveEnd();}};
}
window.ALDEA_SALUDO={TEMPLATES,scene,layout,drawSky,timeline,voiced};

/* ---------- Estudio en la página ---------- */
const root=$('#saludo-nombre');if(!root)return;
const canvas=$('#sn-canvas'),ctx=canvas.getContext('2d'),status=$('#sn-status'),progress=$('#sn-progress'),result=$('#sn-result');
const nameIn=$('#sn-name'),nameStatus=$('#sn-name-status'),namePrev=$('#sn-name-preview');
const ids=Object.keys(TEMPLATES);let tpl=ids[0],sc=null,busy=false,blob=null,resultUrl='',cover=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
$('#sn-scenes').innerHTML=ids.map((id,i)=>`<button type="button" data-sn="${id}" aria-pressed="${i===0}"><img src="${TEMPLATES[id].cover}" alt="" loading="lazy"><span>${esc(TEMPLATES[id].title)}</span></button>`).join('');
for(const b of root.querySelectorAll('[data-sn]'))b.addEventListener('click',()=>{tpl=b.dataset.sn;for(const x of root.querySelectorAll('[data-sn]'))x.setAttribute('aria-pressed',String(x===b));cover=null;invalidate();});
function voice(){const n=nameIn.value.trim(),cat=window.SANTA_NAME_AUDIO||[];if(!n||!SP)return null;const w=n.split(/\s+/);
  return SP.find(cat,n)||(w.length>2&&SP.find(cat,w.slice(0,2).join(' ')))||SP.find(cat,w[0])||null;}
function nameInfo(){const n=nameIn.value.trim();namePrev.hidden=true;
  if(!n){nameStatus.textContent='Escribe un nombre para buscar la voz de Santa.';return;}
  const r=voice();if(r){nameStatus.textContent=`🔊 Santa dirá «${r.name}» dos veces con su propia voz.`;namePrev.src=r.src;namePrev.hidden=false;}
  else nameStatus.textContent='Santa todavía no tiene este nombre grabado: se verá en el cielo y Santa hará una pausa donde va el nombre.';}
/* Portada: un cuadro del destello con el nombre ya formado. */
function drawCover(){
  if(sc)return;const T=TEMPLATES[tpl];canvas.width=T.w;canvas.height=T.h;const n=nameIn.value.trim();
  const show=img=>{if(sc)return;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(img,0,0,T.w,T.h);
    if(n)drawSky(ctx,T,layout(T,n),21.4);
    else{ctx.fillStyle='#0008';ctx.fillRect(0,T.h*.36,T.w,T.h*.1);ctx.fillStyle='#fff3c4';ctx.font=`700 ${Math.round(T.h*.036)}px Georgia,serif`;ctx.textAlign='center';ctx.fillText('Tu nombre aparecerá aquí ✨',T.w/2,T.h*.42);ctx.textAlign='left';}};
  if(cover?.complete)return show(cover);cover=new Image();cover.onload=()=>show(cover);cover.src=T.cover;}
function stopScene(){if(sc){sc.stop();sc=null;}$('#sn-play').textContent='Ver mi animación';}
function invalidate(){stopScene();blob=null;window.SANTA_VIDEO_SHARE?.update('sn',null,'');if(resultUrl)URL.revokeObjectURL(resultUrl);resultUrl='';result.pause();result.removeAttribute('src');result.hidden=true;drawCover();}
function valid(){if(!nameIn.value.trim()){status.textContent='Escribe el nombre del niño o niña.';nameIn.focus();return false;}return true;}
let typing=0;nameIn.addEventListener('input',()=>{nameInfo();clearTimeout(typing);typing=setTimeout(invalidate,180);});
const opts=()=>({template:tpl,nombre:nameIn.value.trim(),voice:voice(),canvas});

$('#sn-play').addEventListener('click',async()=>{
  if(busy)return;if(sc){stopScene();drawCover();return;}if(!valid())return;
  $('#sn-loading').hidden=false;status.textContent='Preparando la plantilla…';
  try{const s=sc=await scene(opts());$('#sn-loading').hidden=true;$('#sn-play').textContent='Detener';status.textContent='▶ Así se verá tu video (dura unos 31 segundos).';
    s.done.then(()=>{if(sc===s){sc=null;$('#sn-play').textContent='Ver otra vez';status.textContent='¿Te gustó? Genera el video para descargarlo o compartirlo.';drawCover();}});}
  catch(e){$('#sn-loading').hidden=true;sc=null;status.textContent=e.message||'No se pudo preparar la plantilla.';}
});

async function toMp4(webm,copyVideo=false){   // si el navegador grabó WebM (o MP4 sin AAC), lo pasamos a MP4 con AAC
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
const fileName=()=>`santa-saluda-${(nameIn.value.trim()||'nombre').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/gi,'-').toLowerCase()}`;
$('#sn-export').addEventListener('click',async()=>{
  if(busy)return;if(blob){save(blob,fileName()+'.mp4');return;}if(!valid())return;
  stopScene();busy=true;progress.hidden=false;progress.value=0;$('#sn-cancel').hidden=false;
  for(const b of root.querySelectorAll('button:not(#sn-cancel)'))b.disabled=true;
  status.textContent='Grabando tu video… quédate en esta pestaña (dura unos 31 segundos).';
  try{
    sc=await scene({...opts(),record:true,onProgress:v=>{progress.value=v*70;}});
    const r=await sc.done;sc=null;if(!busy||!r)return;
    let out=r.blob,ext=r.ext;
    if(!r.aac){const fast=ext==='mp4';status.textContent=fast?'Preparando el sonido del video…':'Convirtiendo a MP4… (en este navegador tarda un poco más)';
      try{out=await toMp4(r.blob,fast);ext='mp4';}catch{status.textContent=`No se pudo convertir: se descarga tal cual (${ext.toUpperCase()}).`;}}
    blob=out;const name=`${fileName()}.${ext}`;progress.value=100;
    resultUrl=URL.createObjectURL(out);result.src=resultUrl;result.hidden=false;
    window.SANTA_VIDEO_SHARE?.update('sn',out,name,'¡Santa dijo mi nombre! 🎅✨ #laaldeamagica #cubas.ia');
    save(out,name);status.textContent=`✓ Video listo (${ext.toUpperCase()}): se descargó y ya puedes compartirlo.`;
  }catch(e){status.textContent=e.message||'No se pudo crear el video.';}
  finally{busy=false;progress.hidden=true;$('#sn-cancel').hidden=true;for(const b of root.querySelectorAll('button'))b.disabled=false;drawCover();}
});
$('#sn-cancel').addEventListener('click',()=>{busy=false;stopScene();status.textContent='Video cancelado.';drawCover();});
window.addEventListener('aldea:navigate',e=>{if(e.detail?.page!=='lista-buenos')stopScene();});
nameInfo();drawCover();
})();
