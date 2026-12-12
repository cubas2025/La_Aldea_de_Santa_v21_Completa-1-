(() => {
'use strict';
/* Plantillas de pantalla verde: Santa abre un portal (o una puerta, o señala un cuadro) y en el hueco verde aparece la foto.
   - Quita el verde en tiempo real con WebGL (solo dentro del hueco, así los pinos y adornos verdes de la escena no se borran).
   - La foto se ajusta al hueco (rellena sin deformarse, con un acercamiento suave) y debajo aparece el nombre en letras doradas.
   - Lo usan el en vivo «Nombres» (fotos enviadas desde /admin) y /admin para descargar el video con la foto.
   Las zonas verdes se midieron cuadro por cuadro en los videos originales (videos/…). */
const TEMPLATES={
  'portal-vertical':{title:'Portal mágico · vertical',src:'assets/plantillas/portal-vertical.mp4?v=2',w:720,h:1280,vertical:true,dur:7.93,
    box:[.118,.248,.497,.628],from:.75,name:{x:.5,y:.765,maxW:.9,size:.07},place:{y:.83,size:.03}},
  'puerta-horizontal':{title:'Puerta mágica · horizontal',src:'assets/plantillas/puerta-horizontal.mp4?v=2',w:1280,h:720,dur:7.93,
    box:[.123,0,.424,.832],from:1.0,name:{x:.5,y:.8,maxW:.92,size:.1},place:{y:.875,size:.048}},
  'cuadro-horizontal':{title:'Cuadro «Feliz Navidad» · horizontal',src:'assets/plantillas/cuadro-horizontal.mp4?v=2',w:1280,h:720,dur:10.03,cola:1.5,
    box:[.378,.297,.783,.782],from:2.75,name:{x:.6,y:.858,maxW:.62,size:.078},place:{y:.92,size:.04}},
  'portal2-vertical':{title:'Portal dorado 2 · vertical',src:'assets/plantillas/portal2-vertical.mp4?v=2',w:720,h:1280,vertical:true,dur:7.93,
    box:[.122,.177,.615,.635],from:1.0,name:{x:.5,y:.765,maxW:.9,size:.07},place:{y:.83,size:.03}},
  'navidad-vertical':{title:'Cuadro «Feliz Navidad» · vertical',src:'assets/plantillas/navidad-vertical.mp4?v=2',w:720,h:1280,vertical:true,dur:7.93,
    box:[.246,.27,.881,.611],from:2.75,name:{x:.57,y:.69,maxW:.8,size:.06},place:{y:.735,size:.028}},
  'navidad-santa-vertical':{title:'Santa señala «Feliz Navidad» · vertical',src:'assets/plantillas/navidad-santa-vertical.mp4?v=2',w:720,h:1280,vertical:true,dur:7.93,
    box:[.284,.294,.904,.605],from:4.5,name:{x:.6,y:.69,maxW:.76,size:.072},place:{y:.738,size:.03}},
  'holograma-vertical':{title:'Holograma de Santa · vertical',src:'assets/plantillas/holograma-vertical.mp4?v=2',w:720,h:1280,vertical:true,dur:7.93,
    box:[.079,.102,.919,.491],from:3.5,name:{x:.5,y:.895,maxW:.9,size:.065},place:{y:.94,size:.028}}
};

/* Relleno: cuando la voz de Santa dura más que la plantilla (antes de que empiece o después de que termina), en vez de dejar
   la imagen quieta se ve a Santa lanzando polvo de estrellas en la aldea. «final» = segundo desde el que se usa al terminar. */
const RELLENO={h:{src:'assets/plantillas/relleno-horizontal.mp4?v=2',final:2.4},v:{src:'assets/plantillas/relleno-vertical.mp4?v=2',final:1.4}};

const VS=`attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
const FS=`precision mediump float;varying vec2 uv;uniform sampler2D uV,uP;uniform vec4 uBox;uniform float uBA,uPA,uZoom,uHas;
void main(){
  vec3 c=texture2D(uV,uv).rgb;
  vec4 b=vec4(uBox.xy-.02,uBox.zw+.02);
  float inBox=step(b.x,uv.x)*step(uv.x,b.z)*step(b.y,uv.y)*step(uv.y,b.w);
  float d=c.g-max(c.r,c.b);
  float k=smoothstep(.10,.26,d)*smoothstep(.28,.45,c.g)*inBox*uHas;   // 1 = verde puro
  float sp=smoothstep(.02,.1,d)*inBox*uHas;                            // reflejo verde (chispas y bordes sobre el verde)
  if(sp>0.){float l=dot(c,vec3(.3,.59,.11));c=mix(c,min(vec3(1.),vec3(l)*vec3(1.35,1.12,.7)),sp);}   // lo vuelve dorado
  vec2 q=(uv-uBox.xy)/(uBox.zw-uBox.xy);
  q=(q-vec2(.5,.42))/uZoom+vec2(.5,.42);
  if(uPA>uBA)q.x=.5+(q.x-.5)*uBA/uPA;else q.y=.42+(q.y-.42)*uPA/uBA;
  vec3 ph=texture2D(uP,clamp(q,0.,1.)).rgb;
  gl_FragColor=vec4(mix(c,ph,k),1.);
}`;
/* ---------- Videos guardados en memoria ----------
   Los videos cortos que se repiten (plantillas de Santa, pase del quiz, portales) se descargan UNA sola vez al abrir el
   en vivo y se guardan en la memoria. Así cada bienvenida sale al instante y no se traba si el internet baja mientras
   se transmite. Si algo falla, se usa la dirección normal. */
const VCACHE=(()=>{
  const urls=new Map(),jobs=new Map();let bytes=0;const LIMIT=220*1024*1024;
  const abs=src=>{try{return new URL(src,location.href).href;}catch{return src;}};
  /* Descarga el archivo completo. Si el servidor lo entrega por partes (206), pide las que faltan y las une. */
  async function whole(src){
    const r=await fetch(src);if(!r.ok)throw new Error(r.status);
    const parts=[await r.blob()];if(r.status!==206)return parts[0];
    const m=/\/(\d+)\s*$/.exec(r.headers.get('content-range')||'');if(!m)throw new Error('partial');
    const total=+m[1],type=r.headers.get('content-type')||'video/mp4';let got=parts[0].size;
    for(let i=0;got<total&&i<400;i++){const p=await fetch(src,{headers:{Range:`bytes=${got}-`}});if(p.status!==206)throw new Error('partial');
      const b=await p.blob();if(!b.size)throw new Error('partial');parts.push(b);got+=b.size;}
    if(got!==total)throw new Error('partial');return new Blob(parts,{type});
  }
  function get(src){
    if(!src)return Promise.resolve(src);const k=abs(src);
    if(urls.has(k))return Promise.resolve(urls.get(k));
    if(jobs.has(k))return jobs.get(k);
    const job=whole(src).then(b=>{
      if(bytes+b.size>LIMIT)return src;bytes+=b.size;const u=URL.createObjectURL(b);urls.set(k,u);return u;
    }).catch(()=>src).finally(()=>jobs.delete(k));
    jobs.set(k,job);return job;
  }
  const ready=src=>src?urls.get(abs(src))||null:null;   // la copia en memoria si ya está lista; si no, null
  /* Descarga en segundo plano, de a uno, para no quitarle internet a la transmisión. */
  let queue=Promise.resolve();
  function warm(list){for(const s of list.filter(Boolean))queue=queue.then(()=>get(s)).catch(()=>{});return queue;}
  return {get,ready,warm};
})();
window.ALDEA_VCACHE=VCACHE;
/* Espera a que el video pueda reproducirse sin cortes (desde la memoria es casi inmediato). */
function videoReady(video){return new Promise((res,rej)=>{
  if(video.readyState>=4)return res();let t=0;
  const ok=()=>{clearTimeout(t);video.removeEventListener('canplaythrough',ok);res();};
  video.addEventListener('canplaythrough',ok);
  video.addEventListener('loadeddata',()=>{t=setTimeout(ok,6000);},{once:true});   // con internet muy lento no espera más de 6 s
  video.addEventListener('error',()=>{clearTimeout(t);rej(new Error('No se pudo cargar la plantilla.'));},{once:true});
  video.load();});}
/* El navegador baja a 3 o 4 cuadros por segundo los videos que no están en la página. Por eso la plantilla se coloca en una
   esquina, de 2 píxeles y casi transparente: no se ve, pero así se reproduce completa y sin trabarse. */
function inPage(v){v.setAttribute('aria-hidden','true');v.tabIndex=-1;v.disablePictureInPicture=true;v.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:2147483647;border:0;margin:0';document.body.append(v);}
let glOk=null;
function supported(){
  if(glOk!==null)return glOk;
  try{const c=document.createElement('canvas');glOk=!!(c.getContext('webgl')||c.getContext('experimental-webgl'));}catch{glOk=false;}
  return glOk;
}
function loadImg(src){return new Promise((res,rej)=>{if(!src)return res(null);const i=new Image();i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=()=>rej(new Error('No se pudo cargar la foto.'));i.src=src;});}
function makeGL(w,h){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const gl=cv.getContext('webgl',{preserveDrawingBuffer:true,premultipliedAlpha:false})||cv.getContext('experimental-webgl',{preserveDrawingBuffer:true});
  if(!gl)throw new Error('Este navegador no tiene WebGL.');
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const tex=unit=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
    for(const [a,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,v);return t;};
  const tV=tex(0),tP=tex(1);gl.uniform1i(gl.getUniformLocation(pr,'uV'),0);gl.uniform1i(gl.getUniformLocation(pr,'uP'),1);
  const U=n=>gl.getUniformLocation(pr,n);
  return {cv,gl,tV,tP,U};
}

/* Nombre en letras doradas, letra por letra (dibujado en el lienzo para que el video descargado sea igual al en vivo). */
function drawName(ctx,T,nombre,lugar,flag,t){
  if(!nombre)return;const W=T.w,H=T.h,N=T.name;const t0=T.from+.6;if(t<t0)return;
  const chars=[...nombre];let size=N.size*H;ctx.font=`700 ${size}px 'Cormorant Garamond',Georgia,serif`;
  let tw=ctx.measureText(nombre).width;if(tw>N.maxW*W){size*=N.maxW*W/tw;ctx.font=`700 ${size}px 'Cormorant Garamond',Georgia,serif`;tw=ctx.measureText(nombre).width;}
  let x=N.x*W-tw/2;const y=N.y*H;
  const g=ctx.createLinearGradient(0,y-size*.8,0,y+size*.15);g.addColorStop(0,'#fff6cf');g.addColorStop(.4,'#ffd34d');g.addColorStop(.78,'#e89b12');g.addColorStop(1,'#ffe9a6');
  ctx.save();ctx.textBaseline='alphabetic';
  chars.forEach((c,i)=>{const w=ctx.measureText(c).width,lt=(t-t0-i*.055)/.6;if(lt>0){const e=Math.min(1,lt),s=.5+.5*(1-Math.pow(1-e,3))+Math.sin(Math.min(1,lt)*Math.PI)*.12;
      ctx.save();ctx.globalAlpha=e;ctx.translate(x+w/2,y-(1-e)*size*.45);ctx.scale(s,s);
      ctx.shadowColor='#ffcf5a';ctx.shadowBlur=size*.28;ctx.fillStyle=g;ctx.fillText(c,-w/2,0);
      ctx.shadowColor='#000c';ctx.shadowBlur=size*.08;ctx.shadowOffsetY=size*.04;ctx.fillText(c,-w/2,0);ctx.restore();}
    x+=w;});
  // chispas que recorren el nombre
  const sp=(t-t0)*1.3%1.6;if(sp<1){ctx.globalAlpha=1-sp;ctx.fillStyle='#fff8d6';ctx.shadowColor='#ffd65c';ctx.shadowBlur=18;
    for(let k=0;k<6;k++){const px=N.x*W-tw/2+tw*sp+Math.sin(k*2.1+t*6)*size*.3,py=y-size*.4+Math.cos(k*1.7+t*5)*size*.45;ctx.beginPath();ctx.arc(px,py,size*.035,0,7);ctx.fill();}}
  ctx.restore();
  const lt=t-t0-chars.length*.055-.2;
  if(lugar&&lt>0){const P=T.place,ps=P.size*H;ctx.save();ctx.globalAlpha=Math.min(1,lt/.6);ctx.font=`800 ${ps}px 'DM Sans',Arial,sans-serif`;
    const txt=(flag?'':'📍 ')+lugar,lw=ctx.measureText(txt).width,fw=flag?ps*1.33:0,gap=flag?ps*.35:0,x0=N.x*W-(lw+fw+gap)/2;
    ctx.shadowColor='#000';ctx.shadowBlur=ps*.4;if(flag)ctx.drawImage(flag,x0,P.y*H-ps*.85,fw,ps);ctx.fillStyle='#fff';ctx.fillText(txt,x0+fw+gap,P.y*H);ctx.restore();}
}

/* Crea la escena: devuelve {canvas, video, play(), stop(), done} — «done» se cumple al terminar el video (+hold ms con la última imagen). */
/* endAt: segundos (desde que empieza el video) en que Santa termina de hablar. Las plantillas duran ~7,9 s y la voz
   («…es [nombre]. ¡Felicidades!…») dura más: desde el nombre, el video va en cámara lenta suave para durar lo mismo
   que la voz, y así Santa no se queda congelado. Si aun así sobra voz, el último cuadro se acerca despacio. */
async function create({template='portal-vertical',photo,nombre='',lugar='',flag='',canvas,volume=.8,muted=false,hold=800,holdUntil=null,nameAt=null,endAt=null,intro=0}={}){
  let T=TEMPLATES[template]||TEMPLATES['portal-vertical'];
  const [img,flagImg]=await Promise.all([loadImg(photo),loadImg(flag).catch(()=>null)]);
  const out=canvas||document.createElement('canvas');out.width=T.w;out.height=T.h;const ctx=out.getContext('2d');
  const G=makeGL(T.w,T.h),{gl,U}=G;
  const bw=(T.box[2]-T.box[0])*T.w,bh=(T.box[3]-T.box[1])*T.h;
  gl.uniform4f(U('uBox'),...T.box);gl.uniform1f(U('uBA'),bw/bh);gl.uniform1f(U('uPA'),img?img.naturalWidth/img.naturalHeight:1);gl.uniform1f(U('uHas'),img?1:0);
  if(img){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,G.tP);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);}
  const video=document.createElement('video');video.playsInline=true;video.preload='auto';video.muted=true;video.defaultMuted=true;video.volume=0;   // las plantillas siempre mudas: solo suenan la voz grabada de Santa y la música
  void muted;void volume;video.crossOrigin='anonymous';
  video.src=await VCACHE.get(T.src);   // desde la memoria (se descarga una sola vez)
  try{await videoReady(video);}catch(err){if(!video.src.startsWith('blob:'))throw err;video.src=T.src;await videoReady(video);}   // si la copia falla, la dirección normal
  /* relleno (solo si hay voz que dura más que la plantilla); si no carga, todo sigue como antes */
  const R=T.vertical?RELLENO.v:RELLENO.h;let fill=null,fillState=intro>.3?'intro':'',fillT=0;
  if(endAt||intro>.3){
    fill=document.createElement('video');fill.playsInline=true;fill.preload='auto';fill.muted=true;fill.defaultMuted=true;fill.crossOrigin='anonymous';
    try{fill.src=await VCACHE.get(R.src);await videoReady(fill);}catch{fill=null;}
  }
  /* cuánto se ve el relleno ahora (0 = nada, 1 = todo), con fundido de 0,45 s */
  function fillAlpha(t){
    if(!fill)return 0;const now=performance.now();
    if(fillState==='intro'){if(!playWall)return 1;const a=1-(now-playWall)/450;if(a>0)return a;fillState='';fill.pause();fill.currentTime=R.final;return 0;}
    if(fillState==='final')return Math.min(1,(now-fillT)/450);
    if(!endAt||!playWall)return 0;
    const left=(video.duration||T.dur)-t,voice=endAt-(now-playWall)/1000;
    if((video.ended||left<(T.cola||.5))&&voice>-.5){   // se acaba la plantilla y Santa sigue hablando («cola»: final de la plantilla que ya no muestra la foto)
      fillState='final';fillT=now;const need=voice+1.4,at=Math.max(0,Math.min(R.final,fill.duration-need));   // si falta mucho, empieza antes
      if(Math.abs(fill.currentTime-at)>.15)fill.currentTime=at;fill.play().catch(()=>{});}
    return 0;
  }
  function drawFill(t){const a=fillAlpha(t);if(a<=0||fill.readyState<2)return;ctx.save();ctx.globalAlpha=a;ctx.drawImage(fill,0,0,T.w,T.h);
    if(fillState==='final'){const g=ctx.createLinearGradient(0,T.h*.55,0,T.h);g.addColorStop(0,'rgba(20,8,12,0)');g.addColorStop(.45,'rgba(20,8,12,.62)');g.addColorStop(1,'rgba(20,8,12,.8)');ctx.fillStyle=g;ctx.fillRect(0,T.h*.55,T.w,T.h*.45);}   // para que el nombre se lea bien
    ctx.restore();}
  inPage(video);if(fill)inPage(fill);
  let raf=0,stopped=false,endT=0,resolveDone,holdOk=!holdUntil;const done=new Promise(r=>{resolveDone=r;});holdUntil?.then(()=>{holdOk=true;},()=>{holdOk=true;});
  if(nameAt!=null)T={...T,from:nameAt-.6};   // el nombre aparece cuando Santa lo dice
  function paint(){
    const t=video.currentTime;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,G.tV);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,video);
    gl.uniform1f(U('uZoom'),1+.08*Math.max(0,1-(t-T.from)/5));gl.viewport(0,0,T.w,T.h);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    ctx.drawImage(G.cv,0,0);drawFill(t);drawName(ctx,T,nombre,lugar,flagImg,video.ended?video.duration+(performance.now()-endT)/1000:t);
  }
  let playWall=0,paceT=0;
  /* cámara lenta: el ritmo pasa en ~0,4 s al necesario para que lo que falta del video dure lo que falta de la voz (mínimo 0,4×) */
  function pace(t){
    const now=performance.now(),dt=paceT?(now-paceT)/1000:0;paceT=now;
    if(!endAt||!playWall||video.ended||video.paused||t<T.from+.6)return;
    const remV=(video.duration||T.dur)-t,remW=endAt-(now-playWall)/1000;
    const target=remW>.1?Math.max(fill?1:.4,Math.min(1,remV/remW)):1,r=video.playbackRate+(target-video.playbackRate)*Math.min(1,dt/.4);
    if(Math.abs(r-video.playbackRate)>.004)video.playbackRate=r;
  }
  const paceTimer=endAt?setInterval(()=>{if(stopped||video.ended)clearInterval(paceTimer);else pace(video.currentTime);},100):0;   // también si el navegador frena los cuadros
  function frame(){
    if(stopped)return;
    const t=video.currentTime;pace(t);
    if(video.ended&&!endT)endT=performance.now();
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,G.tV);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,video);
    gl.uniform1f(U('uZoom'),1+.08*Math.max(0,1-(t-T.from)/5));gl.viewport(0,0,T.w,T.h);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    // si el video ya terminó y Santa sigue hablando, el último cuadro se acerca despacio (no queda congelado)
    const z=endT?1+.05*Math.min(1,(performance.now()-endT)/4000):1;
    if(z>1){const w=T.w*z,h=T.h*z;ctx.drawImage(G.cv,(T.w-w)/2,(T.h-h)*.4,w,h);}else ctx.drawImage(G.cv,0,0);
    drawFill(t);drawName(ctx,T,nombre,lugar,flagImg,video.ended?video.duration+(performance.now()-endT)/1000:t);
    if(video.ended){if(performance.now()-endT>=hold&&holdOk){resolveDone();return;}}
    raf=requestAnimationFrame(frame);
  }
  /* atraso de la imagen: el reloj del video avanza, pero el navegador no alcanza a mostrar los cuadros (PC ocupada) */
  const seen=new Map();
  for(const v of [video,fill])if(v?.requestVideoFrameCallback){seen.set(v,0);const k=(_,m)=>{if(stopped)return;seen.set(v,m.mediaTime);v.requestVideoFrameCallback(k);};v.requestVideoFrameCallback(k);}
  const lag=()=>{let l=0;for(const [v,m] of seen)if(!v.paused&&!v.ended&&!v.seeking)l=Math.max(l,v.currentTime-m);return l;};
  /* reproduce un instante y vuelve al inicio: así el video arranca al momento cuando toca */
  async function warmUp(){for(const v of [video,fill]){if(!v)continue;
    await Promise.race([(async()=>{await v.play();if(v.requestVideoFrameCallback)for(let i=0;i<4;i++)await new Promise(r=>v.requestVideoFrameCallback(r));
      v.pause();await new Promise(r=>{v.addEventListener('seeked',r,{once:true});v.currentTime=0;});})().catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);
    v.pause();if(v.currentTime>.02)v.currentTime=0;}}
  return {canvas:out,video,template:T,done,paint,lag,warmUp,
    /* mientras Santa pregunta «¿Quién acaba de ingresar es…?» y la plantilla todavía no arranca */
    startIntro(){if(!fill||!(intro>.3))return;fillState='intro';fill.currentTime=0;fill.play().catch(()=>{});
      const loop=()=>{if(stopped||playWall)return;paint();raf=requestAnimationFrame(loop);};loop();},
    play(){stopped=false;if(!playWall)playWall=performance.now();const p=video.play();cancelAnimationFrame(raf);frame();return p;},
    stop(){stopped=true;clearInterval(paceTimer);cancelAnimationFrame(raf);video.pause();video.removeAttribute('src');video.load();video.remove();if(fill){fill.pause();fill.removeAttribute('src');fill.load();fill.remove();}resolveDone();}};
}

/* Graba la escena como video para descargar (MP4 si el navegador lo permite; si no, WebM). Tarda lo mismo que dura la plantilla. */
async function record(opts={},onProgress){
  const scene=await create({...opts,muted:false,volume:1,hold:1200});
  const fps=30,stream=scene.canvas.captureStream(fps);
  let actx=null;
  try{actx=new (window.AudioContext||window.webkitAudioContext)();const src=actx.createMediaElementSource(scene.video),dst=actx.createMediaStreamDestination();src.connect(dst);for(const tr of dst.stream.getAudioTracks())stream.addTrack(tr);}catch{}
  const types=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
  const mime=types.find(t=>window.MediaRecorder?.isTypeSupported?.(t))||'';
  if(!window.MediaRecorder)throw new Error('Este navegador no puede grabar video. Usa Chrome o Edge.');
  const rec=new MediaRecorder(stream,{mimeType:mime||undefined,videoBitsPerSecond:6e6});const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const stopped=new Promise(r=>{rec.onstop=r;});
  rec.start(500);await scene.play();
  const tick=setInterval(()=>onProgress?.(Math.min(1,scene.video.currentTime/(scene.video.duration||1))),250);
  await scene.done;clearInterval(tick);rec.stop();await stopped;scene.stop();actx?.close().catch(()=>{});
  const type=(mime||'video/webm').split(';')[0];
  return {blob:new Blob(chunks,{type}),ext:type.includes('mp4')?'mp4':'webm'};
}

/* Plantilla de felicitación (en vivo «Fotos» y estudio de la web): Santa dice «Quién acaba de ingresar es…», el nombre con su voz
   grabada y «¡Felicidades! …»; la foto aparece en el verde justo cuando dice el nombre. Con record:true devuelve el video grabado
   ({blob, ext}); sin grabar, se escucha y se ve en el lienzo (vista previa). voice = grabación del nombre {src, lead}. */
async function fetchBuf(actx,src){const r=await fetch(src);if(!r.ok)throw new Error('No se pudo cargar la voz de Santa.');return await actx.decodeAudioData(await r.arrayBuffer());}
/* Al grabar, si la imagen se atrasa casi medio segundo (PC ocupada), se descarta y se vuelve a grabar sola (hasta 4 intentos). */
async function felicitacion(o={}){
  let cur=await felicitar({...o,vigilar:!!o.record});if(!o.record)return cur;
  let stopped=false;
  const done=(async()=>{for(let i=1;;i++){const r=await cur.done;if(stopped)return null;if(!r?.trabado)return r;
    await new Promise(res=>setTimeout(res,1200));if(stopped)return null;cur=await felicitar({...o,vigilar:i<3});}})();
  return {canvas:cur.canvas,duration:cur.duration,done,stop(){stopped=true;cur.stop();}};
}
async function felicitar({vigilar=false,template='portal-vertical',photo,nombre='',lugar='',flag='',voice=null,frase1,frase2,canvas,record:rec=false,onProgress}={}){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error('Este navegador no puede reproducir la voz de Santa.');
  const actx=new AC();if(actx.state==='suspended')await actx.resume().catch(()=>{});
  const [b1,b2,bn]=await Promise.all([fetchBuf(actx,frase1),fetchBuf(actx,frase2),voice?.src?fetchBuf(actx,voice.src).catch(()=>null):null]);
  const T0=TEMPLATES[template]||TEMPLATES['portal-vertical'];
  const lead=b1.duration+.05,from=T0.from,P=Math.max(0,from-lead),Vd=Math.max(0,lead-from);
  const nameOff=bn?Math.min(bn.duration-.05,Math.max(0,voice.lead||0)):0,nameDur=bn?bn.duration-nameOff:1;
  const t2=P+lead+nameDur+.15,end=Math.max(t2+b2.duration+1,Vd+(T0.dur||8)+.3);
  let holdRes;const holdP=new Promise(r=>{holdRes=r;});
  const scene=await create({template,photo,nombre,lugar,flag,canvas,muted:false,volume:1,hold:150,holdUntil:holdP,nameAt:from+.05,endAt:t2+b2.duration-Vd+.2,intro:Vd});
  await scene.warmUp();
  const out=actx.createGain(),dst=rec?actx.createMediaStreamDestination():null;out.connect(dst||actx.destination);
  const srcs=[],play=(buf,at,off=0)=>{const s=actx.createBufferSource();s.buffer=buf;s.connect(out);s.start(at,off);srcs.push(s);};
  let recorder=null,chunks=[],recStopped=null,mime='';
  if(rec){
    if(!window.MediaRecorder||!scene.canvas.captureStream)throw new Error('Este navegador no puede grabar video. Usa Chrome, Edge o Safari actualizados.');
    const stream=scene.canvas.captureStream(30);for(const tr of dst.stream.getAudioTracks())stream.addTrack(tr);
    const types=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1.42E01E,opus','video/mp4;codecs=avc1.42E01E','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
    mime=types.find(t=>MediaRecorder.isTypeSupported?.(t))||'';
    recorder=new MediaRecorder(stream,{mimeType:mime||undefined,videoBitsPerSecond:6e6});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recStopped=new Promise(r=>{recorder.onstop=r;});/* Al empezar a grabar, el navegador tarda 1 o 2 segundos en preparar el codificador y mientras tanto congela la imagen:
       se le da el primer cuadro, se deja la grabación en pausa hasta que esté listo, y recién entonces empieza Santa. */
    recorder.start(500);const wait=ms=>new Promise(r=>setTimeout(r,ms));
    for(let i=0;i<4;i++){scene.paint();await wait(40);}
    if(recorder.state==='recording'&&recorder.pause){recorder.pause();await wait(2000);if(recorder.state==='paused')recorder.resume();}
  }
  scene.paint();scene.startIntro();
  const t0=actx.currentTime+.15;
  play(b1,t0+P);if(bn)play(bn,t0+P+lead,nameOff);play(b2,t0+t2);
  const vt=setTimeout(()=>{scene.play().catch(()=>{});},(Vd+.15)*1000);
  const ht=setTimeout(holdRes,(end+.15)*1000);
  const pt=onProgress?setInterval(()=>onProgress(Math.max(0,Math.min(1,(actx.currentTime-t0)/end))),250):0;
  let trabado=false;const wt=vigilar?setInterval(()=>{if(scene.lag()>.45||actx.currentTime-t0>end+2.5){trabado=true;clean();holdRes();scene.stop();}},100):0;
  const clean=()=>{clearInterval(wt);clearTimeout(vt);clearTimeout(ht);clearInterval(pt);for(const s of srcs){try{s.stop();}catch{}}};
  const done=(async()=>{await scene.done;clean();let result=null;
    if(recorder){if(recorder.state!=='inactive')recorder.stop();await recStopped;if(trabado){actx.close().catch(()=>{});return {trabado:true};}const type=(mime||'video/webm').split(';')[0];result={blob:new Blob(chunks,{type}),ext:type.includes('mp4')?'mp4':'webm',aac:mime.includes('mp4a')};}
    scene.stop();actx.close().catch(()=>{});return result;})();
  return {canvas:scene.canvas,duration:end,done,stop(){clean();holdRes();scene.stop();}};
}

/* Descarga en segundo plano las plantillas de una orientación (o todas) para que salgan al instante. */
function preload(vertical){return VCACHE.warm(Object.values(TEMPLATES).filter(t=>vertical==null||!!t.vertical===!!vertical).map(t=>t.src).concat([RELLENO.h.src,RELLENO.v.src].filter((_,i)=>vertical==null||!!i===!!vertical)));}
window.ALDEA_CHROMA={TEMPLATES,RELLENO,supported,create,record,felicitacion,preload};
})();
