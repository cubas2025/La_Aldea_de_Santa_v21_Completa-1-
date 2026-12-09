(() => {
'use strict';
/* Estudio «Llamada desde el portal» (página Lista de los buenos).
   Video original: videos/plantilla 2026/portal de la aldea magica.mp4 (30 cuadros por segundo; los tiempos que pidió
   el creador vienen en segundos:cuadros, por ejemplo 7:10 = 7 s + 10/30).
   - 5:20 → 8:16: debajo de «Llamada de:», dentro de la ventana, el nombre se escribe con polvo de estrellas y debajo
     aparecen el lugar y la bandera del país.
   - 7:10: Santa dice el nombre con su voz grabada (en el silencio después de «es:», 6,14–8,57 s).
   - 8:17 → 19:16: en la ventana aparece la foto o el video que se sube. Se funde con la escena: solo reemplaza el azul
     de la aurora (antes del cambio de plano, 9,9 s) y luego el verde de la ventana, así la barba de Santa, las chispas
     y el marco quedan delante. Cuando Santa abre el remolino azul, la foto se va desvaneciendo con la animación.
   Las zonas de la ventana se midieron en el video original. Todo ocurre en el dispositivo. */
const F=30,tc=(s,f=0)=>s+f/F;
const T={title:'Llamada desde el portal',video:'assets/plantillas/portal-llamada.mp4',voz:'assets/plantillas/portal-llamada-voz.mp3',
  cover:'assets/plantillas/portadas/portal-llamada.jpg',w:720,h:1280,dur:19.8,
  nameAt:tc(7,10),slot:[6.14,8.57],                                  // voz del nombre y el silencio donde cabe
  show:[tc(5,20),tc(8,16)],                                          // nombre, lugar y bandera
  photo:{from:tc(8,17),fade:tc(18,16),to:tc(19,16)},                 // foto o video
  cut:9.9,boxA:[.50,.20,.965,.63],boxB:[.525,.172,.962,.548],        // ventana antes y después del cambio de plano
  text:{x:.7325,y:.29,maxW:.45,size:.066,place:.352,flag:.415}};

const $=s=>document.querySelector(s),SP=window.SANTA_LIST_SPEECH,VC=window.ALDEA_VCACHE,PA=window.ALDEA_PAISES;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ez=n=>{n=clamp(n);return n*n*(3-2*n);};
const NAME_FONT=`'Playfair Display',Georgia,serif`;

/* ---------- Nombre escrito con polvo de estrellas ---------- */
const cache=new Map();let layer=null;
function sparkle(c,x,y,r,rot=0){c.save();c.translate(x,y);c.rotate(rot);c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2?r*.22:r;c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}c.closePath();c.fill();c.restore();}
function layout(text,big=false){
  const ready=document.fonts?.check(`900 40px 'Playfair Display'`)?1:0,key=text+'|'+ready+'|'+big;if(cache.has(key))return cache.get(key);
  const W=T.w,H=T.h,S=T.text,cx=S.x*W,y=S.y*H,mask=document.createElement('canvas');mask.width=W;mask.height=H;const m=mask.getContext('2d',{willReadFrequently:true});
  let size=Math.round(S.size*H*(big?1.3:1));const font=s=>`900 ${s}px ${NAME_FONT}`;m.font=font(size);while(m.measureText(text).width>(big?.5:S.maxW)*W&&size>16)m.font=font(--size);
  const width=m.measureText(text).width,x0=cx-width/2,chars=[];let acc='';
  for(const ch of Array.from(text)){const a=x0+m.measureText(acc).width;acc+=ch;chars.push({a,b:x0+m.measureText(acc).width});}
  const N=chars.length,timeAtX=x=>{let k=chars.findIndex(c=>x<c.b);if(k<0)k=N-1;const c=chars[k],e=clamp((x-c.a)/Math.max(1,c.b-c.a));return (k+Math.acos(1-2*e)/Math.PI)/N;};
  m.textAlign='left';m.textBaseline='alphabetic';m.fillStyle='#fff';m.fillText(text,x0,y);
  const px=m.getImageData(0,0,W,H).data,dots=[],step=Math.max(2,Math.round(size/30));let n=0;
  for(let py=Math.max(0,Math.floor(y-size));py<Math.min(H,y+size*.35);py+=step)for(let qx=Math.floor(x0);qx<Math.min(W,x0+width+2);qx+=step){if(px[(py*W+qx)*4+3]<150)continue;const s=((qx*73+py*131+n++*17)%997)/997;dots.push({x:qx,y:py,s,bt:timeAtX(qx)});}
  const r={size,width,x0,y,chars,N,dots,font:m.font};if(cache.size>8)cache.clear();cache.set(key,r);return r;
}
function penAt(L,p){const u=clamp(p)*L.N,k=Math.min(L.N-1,Math.floor(u)),c=L.chars[k],f=u-k,e=.5-.5*Math.cos(Math.PI*f);
  return {x:c.a+(c.b-c.a)*e,y:L.y-L.size*(.34+.2*Math.sin(f*Math.PI*2.3+k*1.9)),done:p>=1};}
const flags=new Map();
function flagImg(code){   // la bandera (SVG) se pasa a una imagen de 240 × 180 para poder cortarla en tiras que ondean
  if(!code)return null;if(!flags.has(code)){const e={cv:null};const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=240;c.height=180;c.getContext('2d').drawImage(im,0,0,240,180);e.cv=c;};im.src=PA.flag(code);flags.set(code,e);}return flags.get(code).cv;}
/* Nombre + lugar + bandera: escrito en la ventana de 5:20 a 8:16; cuando llega la foto baja bajo la ventana
   (o.steady: ya escrito, quieto y soltando polvo mágico hasta el final). o.big = letras más grandes (portada), o.res = nitidez. */
const BELOW=.38;   // cuánto baja (fracción del alto) para quedar debajo de la ventana
function drawCard(c,info,t,o={}){
  const [s0,s1]=T.show,st=!!o.steady,big=!!o.big;if(!info?.nombre||(!st&&(t<s0||t>=s1+.25)))return;
  const L=layout(info.nombre,big),W=T.w,H=T.h,S=T.text,dur=Math.min(1.3,Math.max(.8,L.N*.12)),p=st?1:clamp((t-s0)/dur),P=penAt(L,p);
  const out=st?0:clamp((t-(s1-.3))/.55),alpha=(st?(o.alpha??1):1)*(1-out);if(alpha<=0)return;   // en la ventana se apaga justo cuando llega la foto
  c.save();c.globalAlpha=1;
  // letras gruesas doradas con borde ámbar; se borra lo que la estrella aún no escribió
  const R=o.res||1;if(!layer||layer.width!==W*R){layer=document.createElement('canvas');layer.width=W*R;layer.height=H*R;}
  const g=layer.getContext('2d');g.setTransform(R,0,0,R,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);
  g.font=L.font;g.textAlign='left';g.textBaseline='alphabetic';g.lineJoin='round';
  g.strokeStyle='#7a3304';g.lineWidth=L.size*.09;g.strokeText(info.nombre,L.x0,L.y);
  g.strokeStyle='#f2a93b';g.lineWidth=L.size*.04;g.strokeText(info.nombre,L.x0,L.y);
  const gr=g.createLinearGradient(0,L.y-L.size*.78,0,L.y+L.size*.1);gr.addColorStop(0,'#fffbe8');gr.addColorStop(.35,'#ffe58a');gr.addColorStop(.7,'#ffbf3d');gr.addColorStop(1,'#ffe9a6');
  g.fillStyle=gr;g.fillText(info.nombre,L.x0,L.y);
  g.globalCompositeOperation='source-atop';const hl=g.createLinearGradient(0,L.y-L.size*.8,0,L.y-L.size*.35);hl.addColorStop(0,'rgba(255,255,255,.7)');hl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=hl;g.fillRect(0,0,W,L.y-L.size*.35);
  if(!P.done){g.globalCompositeOperation='destination-out';const soft=L.size*.18,eg=g.createLinearGradient(P.x-soft*.15,0,P.x+soft,0);
    eg.addColorStop(0,'rgba(0,0,0,0)');eg.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=eg;g.fillRect(P.x-soft*.15,0,W,H);}
  const dy=-out*L.size*.6;c.translate(0,dy);
  c.globalAlpha=.6*alpha;c.shadowColor='#ffcf66';c.shadowBlur=26;c.drawImage(layer,0,0,W,H);
  c.globalAlpha=alpha;c.shadowColor='#2a1200';c.shadowBlur=8;c.shadowOffsetY=2;c.drawImage(layer,0,0,W,H);c.shadowOffsetY=0;c.shadowBlur=0;c.shadowColor='transparent';
  // polvo que sale de la estrella y vuela a cada letra; luego titila
  for(const d of L.dots){const age=st?2+d.s:(p-d.bt)*dur;if(age<=0)continue;const f=ez(age/.35);
    if(f<1){const q=penAt(L,d.bt),x=q.x+(d.x-q.x)*f+Math.sin(d.s*40)*(1-f)*L.size*.25,y=q.y+(d.y-q.y)*f-Math.sin(f*Math.PI)*L.size*.18;
      c.globalAlpha=.95*alpha;c.fillStyle=d.s>.6?'#fffbe0':'#ffd96b';c.beginPath();c.arc(x,y,.8+d.s*1.5,0,Math.PI*2);c.fill();}
    else{const tw=Math.pow(Math.abs(Math.sin(t*3+d.s*50)),6),a=Math.max(.1,1-(age-.35)*1.6)*.6+tw*.5;if(a<.15||(d.s<.55&&age>.9))continue;
      c.globalAlpha=Math.min(1,a)*alpha;c.fillStyle='#fff6cc';c.beginPath();c.arc(d.x,d.y-out*L.size*(1+d.s),.6+d.s,0,Math.PI*2);c.fill();}}
  for(let i=0;i<14;i++){const d=L.dots[(i*997)%Math.max(1,L.dots.length)];if(!d||d.bt>p)continue;const a=Math.pow(Math.abs(Math.sin(t*2.2+i*1.7)),10);if(a<.05)continue;
    c.globalAlpha=a*alpha;c.fillStyle='#fffbe6';sparkle(c,d.x,d.y,i%4?6:11,t*.5+i);}
  // polvo mágico que emana del nombre ya escrito: granitos dorados que suben y se apagan, con alguna estrellita
  if(p>=1&&L.dots.length){for(let i=0;i<38;i++){const d=L.dots[(i*7919)%L.dots.length],ph=(t*.42+i*.618)%1,e=Math.sin(ph*Math.PI);
      const x=d.x+Math.sin(t*1.7+i*2.3)*L.size*.3*ph,y=d.y-ph*L.size*1.9;
      c.globalAlpha=e*.9*alpha;c.fillStyle=i%3?'#ffe08a':'#fffbe6';c.beginPath();c.arc(x,y,(.9+(i%4)*.55)*(1-ph*.5),0,Math.PI*2);c.fill();
      if(i%6===0){c.globalAlpha=e*.85*alpha;c.fillStyle='#fffdf2';sparkle(c,x,y,4+4*e,t*1.5+i);}}}
  if(!st&&t<s0+dur+.3){const fa=(P.done?1-clamp((t-s0-dur)/.3):1)*alpha,r=L.size*.17*(1+.15*Math.sin(t*25));
    for(let i=0;i<20;i++){const bt=p-i*.015;if(bt<0)break;const q=penAt(L,bt),age=i*.015*dur;c.globalAlpha=fa*(1-i/20)*.85;c.fillStyle=i%3?'#ffe08a':'#fffaf0';
      c.beginPath();c.arc(q.x+Math.sin(i*2.7+t*9)*3*i/8,q.y+age*age*160+i,1.8*(1-i/24),0,Math.PI*2);c.fill();}
    c.shadowColor='#fff1b0';c.shadowBlur=20;c.globalAlpha=fa;c.fillStyle='#fffdf2';sparkle(c,P.x,P.y,r,t*3);c.globalAlpha=fa*.9;c.fillStyle='#ffe28a';sparkle(c,P.x,P.y,r*.55,-t*4+.4);c.shadowBlur=0;}
  // lugar y bandera, cuando el nombre ya está escrito
  const pz=(st?1:ez((t-s0-dur*.7)/.5))*alpha,place=info.lugar||(info.pais?PA.name(info.pais):'');
  const placeY=(S.y+(S.place-S.y)*(big?1.3:1))*H,flagY=(S.y+(S.flag-S.y)*(big?1.38:1))*H;
  if(pz>0&&place){let ps=Math.round(H*.03*(big?1.45:1));c.font=`700 ${ps}px 'Cormorant Garamond',Georgia,serif`;while(c.measureText(place).width>(big?.5:S.maxW)*W&&ps>12)c.font=`700 ${--ps}px 'Cormorant Garamond',Georgia,serif`;
    c.textAlign='center';c.textBaseline='alphabetic';c.globalAlpha=pz;c.lineJoin='round';c.strokeStyle='rgba(60,25,0,.85)';c.lineWidth=big?6:5;c.strokeText(place,S.x*W,placeY+(1-pz)*8);
    c.shadowColor='#ffd27a';c.shadowBlur=10;c.fillStyle='#fff3cf';c.fillText(place,S.x*W,placeY+(1-pz)*8);c.shadowBlur=0;}
  const fl=flagImg(info.pais),fz=(st?1:ez((t-s0-dur*.85)/.5))*alpha;
  if(fl&&fz>0){const fw=W*.13*(big?1.35:1),fh=fw*.75,fx=S.x*W-fw/2,fy=flagY-fh/2+(1-fz)*10,strips=18,sw=fw/strips;   // la bandera ondea
    c.globalAlpha=fz;c.shadowColor='rgba(255,210,120,.9)';c.shadowBlur=16;c.fillStyle='rgba(255,236,180,.95)';c.beginPath();c.roundRect(fx-4,fy-4,fw+8,fh+8,8);c.fill();c.shadowBlur=0;
    for(let i=0;i<strips;i++){const off=Math.sin(t*5+i*.5)*fh*.04*(i/strips),sh=1-.12*Math.max(0,Math.sin(t*5+i*.5+1));
      c.drawImage(fl,i*fl.width/strips,0,fl.width/strips,fl.height,fx+i*sw,fy+off,sw+.6,fh);
      if(sh<1){c.globalAlpha=fz*(1-sh)*1.5;c.fillStyle='#000';c.fillRect(fx+i*sw,fy+off,sw+.6,fh);c.globalAlpha=fz;}}}
  c.restore();
}

/* Cuando llega la foto, el nombre, el lugar y la bandera aparecen debajo de la ventana y se quedan hasta el final. */
function drawBelow(c,info,t){const s1=T.show[1];if(!info?.nombre||t<s1-.1)return;
  c.save();c.translate(0,T.h*BELOW);drawCard(c,info,t,{steady:true,alpha:ez((t-s1+.1)/.6)});c.restore();}
/* La bandera se carga como imagen: espera a que esté lista (portada). */
function flagReady(code){return new Promise(r=>{if(!code)return r();let n=0;const k=()=>{if(flagImg(code)||n++>40)r();else setTimeout(k,50);};k();});}

/* ---------- La foto o el video, fundido en la ventana ---------- */
const mediaCv=document.createElement('canvas');
function fitMedia(m,bw,bh,z){const mw=m.videoWidth||m.naturalWidth||m.width,mh=m.videoHeight||m.naturalHeight||m.height;if(!mw||!mh)return false;
  if(mediaCv.width!==bw||mediaCv.height!==bh){mediaCv.width=bw;mediaCv.height=bh;}const g=mediaCv.getContext('2d',{willReadFrequently:true});
  const s=Math.max(bw/mw,bh/mh)*z,w=mw*s,h=mh*s;g.fillStyle='#000';g.fillRect(0,0,bw,bh);g.drawImage(m,(bw-w)/2,(bh-h)*.42,w,h);return true;}
function drawMedia(ctx,media,t){
  const P=T.photo;if(!media||t<P.from||t>=P.to)return;
  const a=ez((t-P.from)/.45)*(t>P.fade?1-ez((t-P.fade)/(P.to-P.fade)):1);if(a<=.003)return;
  const B=t<T.cut?T.boxA:T.boxB,W=T.w,H=T.h,x0=Math.floor(B[0]*W),y0=Math.floor(B[1]*H),bw=Math.ceil((B[2]-B[0])*W),bh=Math.ceil((B[3]-B[1])*H);
  if(!fitMedia(media,bw,bh,1.03+.05*clamp((t-P.from)/(P.to-P.from))))return;
  const img=ctx.getImageData(x0,y0,bw,bh),v=img.data,ph=mediaCv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,bw,bh).data,green=t>=T.cut,fe=10;
  const ss=(e0,e1,x)=>{x=(x-e0)/(e1-e0);return x<=0?0:x>=1?1:x*x*(3-2*x);};
  for(let y=0;y<bh;y++){const ey=Math.min(1,y/fe,(bh-1-y)/fe);
    for(let x=0;x<bw;x++){const i=(y*bw+x)*4,r=v[i],g=v[i+1],b=v[i+2];
      const ex=Math.min(ey,x/fe,(bw-1-x)/fe);if(ex<=0)continue;
      let k=ss(8,40,b-r)*ss(70,130,b);                                 // azul de la aurora y del remolino
      if(green){const d=g-Math.max(r,b);k=Math.max(k,ss(25,66,d)*ss(70,115,g));
        const sp=ss(5,25,d);if(sp>0&&k<1){const l=.3*r+.59*g+.11*b;v[i]=r+(Math.min(255,l*1.35)-r)*sp;v[i+1]=g+(Math.min(255,l*1.12)-g)*sp;v[i+2]=b+(l*.7-b)*sp;}}   // reflejo verde → dorado
      k*=ex*a;if(k<=0)continue;v[i]=v[i]+(ph[i]-v[i])*k;v[i+1]=v[i+1]+(ph[i+1]-v[i+1])*k;v[i+2]=v[i+2]+(ph[i+2]-v[i+2])*k;}}
  ctx.putImageData(img,x0,y0);
}

/* Sin foto ni video: la ventana mágica muestra un cielo estrellado con el nombre en dorado (nunca la pantalla verde). */
let fbKey='',fbCv=null;
function fallbackMedia(info){
  const name=(info?.nombre||'').trim(),key=name+'|'+(document.fonts?.check(`900 40px 'Playfair Display'`)?1:0);if(fbCv&&fbKey===key)return fbCv;
  const W=420,H=560,c=fbCv||document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');fbCv=c;fbKey=key;
  const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0b1d4a');bg.addColorStop(.55,'#1d3a86');bg.addColorStop(1,'#4a1d5c');g.fillStyle=bg;g.fillRect(0,0,W,H);
  const glow=g.createRadialGradient(W/2,H*.48,10,W/2,H*.48,W*.75);glow.addColorStop(0,'rgba(255,214,120,.55)');glow.addColorStop(1,'rgba(255,214,120,0)');g.fillStyle=glow;g.fillRect(0,0,W,H);
  for(let i=0;i<120;i++){const x=(i*157)%W,y=(i*263)%H,r=((i*37)%10)/10;g.globalAlpha=.3+r*.7;g.fillStyle=i%4?'#fff6d6':'#ffd76a';g.beginPath();g.arc(x,y,.8+r*2,0,Math.PI*2);g.fill();}
  g.globalAlpha=1;g.textAlign='center';g.textBaseline='middle';
  if(name){let s=110;const f=n=>`900 ${n}px 'Playfair Display',Georgia,serif`;g.font=f(s);while(g.measureText(name).width>W*.86&&s>30)g.font=f(--s);
    g.lineJoin='round';g.strokeStyle='#7a3606';g.lineWidth=s*.12;g.strokeText(name,W/2,H*.48);
    const gr=g.createLinearGradient(0,H*.48-s*.6,0,H*.48+s*.5);gr.addColorStop(0,'#fffbe8');gr.addColorStop(.45,'#ffe08a');gr.addColorStop(1,'#ffb938');g.fillStyle=gr;g.shadowColor='#ffcf66';g.shadowBlur=24;g.fillText(name,W/2,H*.48);g.shadowBlur=0;}
  g.fillStyle='#fff3c4';g.font=`700 30px Georgia,serif`;g.fillText('✨ Feliz Navidad ✨',W/2,H*.48+(name?110:0));
  return c;
}

/* ---------- Voz y escena ---------- */
const bufs=new Map();
async function decode(actx,src){if(!bufs.has(src))bufs.set(src,fetch(src).then(r=>{if(!r.ok)throw new Error('No se pudo cargar el audio.');return r.arrayBuffer();}));return actx.decodeAudioData((await bufs.get(src)).slice(0));}
function voiced(buf,lead=0){const d=buf.getChannelData(0),R=buf.sampleRate,thr=.003;let a=Math.floor(lead*R),b=d.length-1;
  while(a<b&&Math.abs(d[a])<thr)a++;while(b>a&&Math.abs(d[b])<thr)b--;a=Math.max(Math.floor(lead*R),a-Math.round(.05*R));b=Math.min(d.length-1,b+Math.round(.12*R));return {off:a/R,dur:(b-a)/R,rms:loud(d,R,a,b)};}
function loud(d,R,a=0,b=d.length-1){const w=Math.round(R*.02);let s=0,n=0;for(let i=a;i+w<=b;i+=w){let e=0;for(let j=i;j<i+w;j++)e+=d[j]*d[j];e/=w;if(e>4e-4){s+=e;n++;}}return n?Math.sqrt(s/n):0;}
/* Cuándo suena el nombre: en 7:10; si es largo, empieza antes para terminar antes de que Santa siga hablando. */
const nameStart=v=>v?Math.max(T.slot[0]+.1,Math.min(T.nameAt,T.slot[1]-.12-v.dur)):0;

async function scene({info,voice=null,music=null,media=null,canvas,record=false,onProgress}={}){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error('Este navegador no puede reproducir la voz de Santa.');
  const actx=new AC();if(actx.state==='suspended')await actx.resume().catch(()=>{});
  const [base,nb,mb]=await Promise.all([decode(actx,T.voz),voice?.src?decode(actx,voice.src).catch(()=>null):null,music?.src?decode(actx,music.src).catch(()=>null):null]);
  const v=nb?voiced(nb,voice.lead||0):null;
  const video=document.createElement('video');video.playsInline=true;video.muted=true;video.preload='auto';video.crossOrigin='anonymous';
  video.src=VC?await VC.get(T.video):T.video;
  await new Promise((res,rej)=>{if(video.readyState>=3)return res();let to=0;const ok=()=>{clearTimeout(to);res();};
    video.addEventListener('canplaythrough',ok,{once:true});video.addEventListener('loadeddata',()=>{to=setTimeout(ok,5000);},{once:true});
    video.addEventListener('error',()=>rej(new Error('No se pudo cargar la plantilla.')),{once:true});video.load();});
  try{await document.fonts?.load(`900 60px 'Playfair Display'`);}catch{}
  if(info?.pais)flagImg(info.pais);
  const mv=media?.video||null,still=media?.image||null;if(mv){mv.pause();mv.currentTime=0;}
  const out=canvas||document.createElement('canvas');out.width=T.w;out.height=T.h;const ctx=out.getContext('2d',{willReadFrequently:true});
  const paint=t=>{ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(video,0,0,T.w,T.h);drawMedia(ctx,mv||still||fallbackMedia(info),t);drawCard(ctx,info,t);drawBelow(ctx,info,t);};
  const gain=actx.createGain();gain.gain.value=.8;   // margen: la voz original de esta plantilla ya llega muy alto
  const dst=record?actx.createMediaStreamDestination():null;gain.connect(dst||actx.destination);
  let recorder=null,chunks=[],recStopped=null,mime='';
  if(record){
    if(!window.MediaRecorder||!out.captureStream)throw new Error('Este navegador no puede grabar video. Usa Chrome, Edge o Safari actualizados.');
    const stream=out.captureStream(30);for(const tr of dst.stream.getAudioTracks())stream.addTrack(tr);
    const types=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1.42E01E,opus','video/mp4;codecs=avc1.42E01E','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
    mime=types.find(t=>MediaRecorder.isTypeSupported?.(t))||'';
    recorder=new MediaRecorder(stream,{mimeType:mime||undefined,videoBitsPerSecond:5e6});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recStopped=new Promise(r=>{recorder.onstop=r;});
  }
  video.currentTime=0;paint(0);
  const lim=actx.createDynamicsCompressor();lim.threshold.value=-4;lim.knee.value=3;lim.ratio.value=20;lim.attack.value=.002;lim.release.value=.08;lim.connect(gain);
  const srcs=[],t0=actx.currentTime+.35,end=T.dur+.2;
  const play=(buf,at,off,dur,node)=>{const s=actx.createBufferSource();s.buffer=buf;s.connect(node);s.start(at,off,dur);srcs.push(s);};
  play(base,t0,0,base.duration,gain);
  if(v){const g=actx.createGain();g.gain.value=v.rms?clamp(loud(base.getChannelData(0),base.sampleRate)/v.rms,1,4):1;g.connect(lim);play(nb,t0+nameStart(v),v.off,v.dur,g);}
  if(mb){const mg=actx.createGain(),M=.28,X=2,fin=t0+end;mg.connect(gain);   // música suave; se encadena con fundido si la canción es más corta
    mg.gain.setValueAtTime(0,t0);mg.gain.linearRampToValueAtTime(M,t0+.6);mg.gain.setValueAtTime(M,fin-1.8);mg.gain.linearRampToValueAtTime(0,fin);
    for(let at=t0,first=true;at<fin;first=false){const off=first?0:Math.min(music.start||0,mb.duration/3),len=mb.duration-off,fg=actx.createGain();fg.connect(mg);
      fg.gain.setValueAtTime(first?1:0,at);if(!first)fg.gain.linearRampToValueAtTime(1,at+X);fg.gain.setValueAtTime(1,at+len-X);fg.gain.linearRampToValueAtTime(0,at+len);play(mb,at,off,len,fg);at+=len-X;}}
  if(recorder)setTimeout(()=>{if(recorder.state==='inactive')recorder.start(500);},Math.max(0,(t0-actx.currentTime-.03)*1000));
  let stopped=false,raf=0,started=false,resolveEnd;const ended=new Promise(r=>{resolveEnd=r;});
  function frame(){
    if(stopped)return;const at=actx.currentTime-t0;
    if(!started&&at>=-.06){started=true;video.play().catch(()=>{});}
    const vt=clamp(at,0,T.dur);
    if(started&&!video.paused&&!video.ended){const diff=video.currentTime-vt;if(Math.abs(diff)>.35)video.currentTime=vt;else{const r=clamp(1-diff*1.5,.9,1.1);if(Math.abs(r-video.playbackRate)>.01)video.playbackRate=r;}}
    if(mv){const mt=vt-T.photo.from;   // el video subido empieza con la foto; si es largo se corta, si es corto queda en su último cuadro
      if(mt<0){if(!mv.paused)mv.pause();}else{const target=Math.min(mt,Math.max(0,mv.duration-.05));
        if(mt>=mv.duration-.05){if(!mv.paused)mv.pause();}else if(mv.paused){mv.currentTime=target;mv.play().catch(()=>{});}
        else if(Math.abs(mv.currentTime-target)>.3)mv.currentTime=target;}}
    paint(started?video.currentTime:0);onProgress?.(clamp(at/end));
    if(at>=end){resolveEnd();return;}raf=requestAnimationFrame(frame);
  }
  const tick=setInterval(()=>{if(!stopped&&document.hidden)frame();},120);frame();
  const clean=()=>{stopped=true;cancelAnimationFrame(raf);clearInterval(tick);for(const s of srcs){try{s.stop();}catch{}}video.pause();video.removeAttribute('src');video.load();mv?.pause();};
  const done=(async()=>{await ended;let result=null;
    if(recorder){if(recorder.state!=='inactive'){recorder.stop();await recStopped;}const type=(mime||'video/webm').split(';')[0];result={blob:new Blob(chunks,{type}),ext:type.includes('mp4')?'mp4':'webm',aac:mime.includes('mp4a')};}
    clean();actx.close().catch(()=>{});return result;})();
  return {canvas:out,done,stop(){clean();resolveEnd();}};
}
window.ALDEA_PORTAL={T,scene,drawCard,drawBelow,drawMedia,nameStart};

/* ---------- Estudio en la página ---------- */
const root=$('#portal-nombre');if(!root)return;
const canvas=$('#pn-canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),status=$('#pn-status'),progress=$('#pn-progress'),result=$('#pn-result');
const nameIn=$('#pn-name'),nameStatus=$('#pn-name-status'),namePrev=$('#pn-name-preview'),placeIn=$('#pn-place'),countrySel=$('#pn-country');
const fileIn=$('#pn-media'),thumb=$('#pn-thumb'),mediaStatus=$('#pn-media-status'),mediaRemove=$('#pn-media-remove');
const musicSel=$('#pn-music'),musicPrev=$('#pn-music-preview'),tracks=window.SANTA_MUSIC||[];
let sc=null,busy=false,blob=null,resultUrl='',cover=null,media=null,mediaUrl='',countryManual=false;
for(const p of PA.list())countrySel.append(new Option(`${PA.emoji(p.code)} ${p.name}`,p.code));
for(const tr of tracks)musicSel.append(new Option(tr.title,tr.id));musicSel.append(new Option('Sin música','none'));
const musicTrack=()=>tracks.find(tr=>tr.id===musicSel.value)||null;
function musicState(){musicPrev.pause();const tr=musicTrack();musicPrev.hidden=!tr;if(tr)musicPrev.src=tr.src;else musicPrev.removeAttribute('src');}
function voice(){const n=nameIn.value.trim(),cat=window.SANTA_NAME_AUDIO||[];if(!n||!SP)return null;const w=n.split(/\s+/);
  return SP.find(cat,n)||(w.length>2&&SP.find(cat,w.slice(0,2).join(' ')))||SP.find(cat,w[0])||null;}
function nameInfo(){const n=nameIn.value.trim();namePrev.hidden=true;
  if(!n){nameStatus.textContent='Escribe un nombre para buscar la voz de Santa.';return;}
  const r=voice();if(r){nameStatus.textContent=`🔊 Santa dirá «${r.name}» con su propia voz.`;namePrev.src=r.src;namePrev.hidden=false;}
  else nameStatus.textContent='Santa todavía no tiene este nombre grabado: se verá escrito y Santa hará una pausa donde va el nombre.';}
const info=()=>({nombre:nameIn.value.trim(),lugar:placeIn.value.trim(),pais:countrySel.value});
function drawCover(){
  if(sc)return;canvas.width=T.w;canvas.height=T.h;
  const show=img=>{if(sc)return;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(img,0,0,T.w,T.h);
    if(media)drawMedia(ctx,media.video||media.image,12);
    const i=info();if(i.nombre){ctx.save();ctx.translate(0,T.h*BELOW);drawCard(ctx,i,T.show[0]+2,{steady:true});ctx.restore();}   // portada: la foto en la ventana y debajo el nombre, el lugar y la bandera
    else{ctx.fillStyle='#0008';ctx.fillRect(0,T.h*.66,T.w,T.h*.08);ctx.fillStyle='#fff3c4';ctx.font=`700 ${Math.round(T.h*.03)}px Georgia,serif`;ctx.textAlign='center';ctx.fillText('Escribe el nombre ✨',T.w/2,T.h*.71);ctx.textAlign='left';}};
  if(cover?.complete&&cover.naturalWidth)return show(cover);cover=new Image();cover.onload=()=>show(cover);cover.src=T.cover;}
function stopScene(){musicPrev.pause();namePrev.pause();if(sc){sc.stop();sc=null;}$('#pn-play').textContent='Ver mi animación';}
const CAPTION='¡Recibí una llamada de Santa desde su portal mágico! 🎅✨ #laaldeamagica #cubas.ia';let blobName='';
/* Descargar y compartir (también el QR) solo se activan cuando el video ya está creado. */
function syncReady(){$('#pn-download').disabled=!blob;window.SANTA_VIDEO_SHARE?.update('pn',blob,blobName,CAPTION);}
function invalidate(){stopScene();blob=null;blobName='';syncReady();$('#pn-export').textContent='✨ Crear mi video';if(resultUrl)URL.revokeObjectURL(resultUrl);resultUrl='';result.pause();result.removeAttribute('src');result.hidden=true;drawCover();}
function valid(){if(!nameIn.value.trim()){status.textContent='Escribe el nombre del niño o niña.';nameIn.focus();return false;}return true;}
let typing=0;nameIn.addEventListener('input',()=>{nameInfo();clearTimeout(typing);typing=setTimeout(invalidate,180);});
placeIn.addEventListener('input',()=>{if(!countryManual){const c=PA.detect(placeIn.value);if(c||!placeIn.value.trim())countrySel.value=c;}clearTimeout(typing);typing=setTimeout(invalidate,180);});
countrySel.addEventListener('change',()=>{countryManual=!!countrySel.value;invalidate();});
musicSel.addEventListener('change',()=>{musicState();invalidate();});
/* Foto o video del niño: se queda en el dispositivo. El video se usa desde su primer cuadro (si es largo, se corta). */
function clearMedia(){if(media?.video){media.video.pause();media.video.removeAttribute('src');media.video.load();}media?.image?.close?.();media=null;if(mediaUrl)URL.revokeObjectURL(mediaUrl);mediaUrl='';
  fileIn.value='';thumb.hidden=true;thumb.removeAttribute('src');mediaRemove.hidden=true;mediaStatus.textContent='Opcional. Una foto o un video corto; aparece en la ventana mágica a los 8 segundos.';invalidate();}
fileIn.addEventListener('change',async()=>{const f=fileIn.files[0];if(!f)return;const isVideo=f.type.startsWith('video/');
  if((!isVideo&&!/^image\/(jpeg|png|webp)$/.test(f.type))||f.size>(isVideo?80:15)*1048576){mediaStatus.textContent='Elige una foto JPG, PNG o WebP (hasta 15 MB) o un video (hasta 80 MB).';fileIn.value='';return;}
  mediaStatus.textContent='Preparando…';
  try{if(media)clearMedia();const url=URL.createObjectURL(f);
    if(isVideo){const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
      await new Promise((res,rej)=>{v.addEventListener('loadeddata',res,{once:true});v.addEventListener('error',()=>rej(new Error('Este video no se puede abrir aquí. Prueba con un MP4.')),{once:true});v.load();});
      media={video:v};const pc=document.createElement('canvas');pc.width=pc.height=90;const g=pc.getContext('2d'),s=Math.max(90/v.videoWidth,90/v.videoHeight);g.drawImage(v,(90-v.videoWidth*s)/2,(90-v.videoHeight*s)/2,v.videoWidth*s,v.videoHeight*s);thumb.src=pc.toDataURL('image/jpeg',.8);
      const room=T.photo.to-T.photo.from;mediaStatus.textContent=v.duration>room+.1?`Video listo: se usarán sus primeros ${Math.round(room)} segundos, sin sonido.`:'Video listo: se verá en la ventana mágica, sin sonido.';}
    else{media={image:await createImageBitmap(f)};thumb.src=url;mediaStatus.textContent='Foto lista: aparecerá en la ventana mágica, fundida con la escena.';}
    mediaUrl=url;thumb.hidden=false;mediaRemove.hidden=false;invalidate();
  }catch(e){mediaStatus.textContent=e.message||'No se pudo abrir el archivo.';fileIn.value='';}});
mediaRemove.addEventListener('click',clearMedia);
const opts=()=>({info:info(),voice:voice(),music:musicTrack(),media,canvas});
$('#pn-play').addEventListener('click',async()=>{
  if(busy)return;if(sc){stopScene();drawCover();return;}if(!valid())return;
  $('#pn-loading').hidden=false;status.textContent='Preparando la plantilla…';
  try{const s=sc=await scene(opts());$('#pn-loading').hidden=true;$('#pn-play').textContent='Detener';status.textContent='▶ Así se verá tu video (dura unos 20 segundos).';
    s.done.then(()=>{if(sc===s){sc=null;$('#pn-play').textContent='Ver otra vez';status.textContent='¿Te gustó? Genera el video para descargarlo o compartirlo.';drawCover();}});}
  catch(e){$('#pn-loading').hidden=true;sc=null;status.textContent=e.message||'No se pudo preparar la plantilla.';}
});
async function toMp4(src,copyVideo=false){   // si el navegador grabó WebM (o MP4 sin AAC), lo pasamos a MP4 con AAC
  const {FFmpeg}=await import('./vendor/ffmpeg/index.js');const ff=new FFmpeg();
  const parts=await Promise.all([1,2].map(async n=>{const r=await fetch(`vendor/ffmpeg/core-${n}.bin`);if(!r.ok)throw new Error('No se pudo descargar el módulo de video.');return new Uint8Array(await r.arrayBuffer());}));
  const wasm=URL.createObjectURL(new Blob(parts,{type:'application/wasm'}));
  try{await ff.load({coreURL:new URL('vendor/ffmpeg/ffmpeg-core.js',document.baseURI).href,wasmURL:wasm});}finally{URL.revokeObjectURL(wasm);}
  ff.on('progress',d=>{progress.value=Math.min(99,70+Math.max(0,d.progress||0)*29);});
  const inName=copyVideo?'in.mp4':'in.webm';await ff.writeFile(inName,new Uint8Array(await src.arrayBuffer()));
  await ff.exec(['-i',inName,...(copyVideo?['-c:v','copy']:['-c:v','libx264','-preset','ultrafast','-crf','24','-pix_fmt','yuv420p']),'-c:a','aac','-b:a','128k','-movflags','+faststart','out.mp4']);
  const data=await ff.readFile('out.mp4');ff.terminate();return new Blob([data],{type:'video/mp4'});
}
function save(b,name){const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);}
const fileName=()=>`llamada-de-santa-${(nameIn.value.trim()||'nombre').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/gi,'-').toLowerCase()}`;
$('#pn-export').addEventListener('click',async()=>{
  if(busy)return;if(blob){result.hidden=false;result.scrollIntoView({block:'center',behavior:'smooth'});status.textContent='✓ Tu video ya está creado. Descárgalo o compártelo con los botones de abajo.';return;}if(!valid())return;
  stopScene();busy=true;progress.hidden=false;progress.value=0;$('#pn-cancel').hidden=false;
  for(const b of root.querySelectorAll('button:not(#pn-cancel),input,select'))b.disabled=true;
  status.textContent='Creando tu video… quédate en esta pestaña (dura unos 20 segundos).';
  try{
    sc=await scene({...opts(),record:true,onProgress:v=>{progress.value=v*70;}});
    const r=await sc.done;sc=null;if(!busy||!r)return;let out=r.blob,ext=r.ext;
    if(!r.aac){const fast=ext==='mp4';status.textContent=fast?'Preparando el sonido del video…':'Convirtiendo a MP4… (en este navegador tarda un poco más)';
      try{out=await toMp4(r.blob,fast);ext='mp4';}catch{status.textContent=`No se pudo convertir: se descarga tal cual (${ext.toUpperCase()}).`;}}
    blob=out;blobName=`${fileName()}.${ext}`;progress.value=100;resultUrl=URL.createObjectURL(out);result.src=resultUrl;result.hidden=false;
    $('#pn-export').textContent='✓ Video creado';status.textContent='✓ ¡Tu video está listo! Míralo aquí abajo y luego descárgalo o compártelo (también con código QR).';
    setTimeout(()=>result.scrollIntoView({block:'center',behavior:'smooth'}),100);
  }catch(e){status.textContent=e.message||'No se pudo crear el video.';}
  finally{busy=false;progress.hidden=true;$('#pn-cancel').hidden=true;for(const b of root.querySelectorAll('button,input,select'))b.disabled=false;syncReady();drawCover();}
});
$('#pn-download').addEventListener('click',()=>{if(blob)save(blob,blobName||fileName()+'.mp4');});
/* Portada (1080 × 1920): la foto en la ventana y debajo el nombre, el lugar y la bandera en letras grandes. */
$('#pn-image')?.addEventListener('click',async()=>{
  if(busy||!valid())return;status.textContent='Preparando la portada…';
  try{
    const img=cover?.complete&&cover.naturalWidth?cover:await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('No se pudo cargar la portada.'));im.src=T.cover;});
    const base=document.createElement('canvas');base.width=T.w;base.height=T.h;const b=base.getContext('2d',{willReadFrequently:true});
    b.drawImage(img,0,0,T.w,T.h);if(media)drawMedia(b,media.video||media.image,12);
    const i=info();try{await document.fonts?.load(`900 60px 'Playfair Display'`);await document.fonts?.load(`700 40px 'Cormorant Garamond'`);}catch{}await flagReady(i.pais);
    const K=1.5,c=document.createElement('canvas');c.width=T.w*K;c.height=T.h*K;const g=c.getContext('2d');g.drawImage(base,0,0,c.width,c.height);
    g.save();g.scale(K,K);g.translate(0,T.h*BELOW);drawCard(g,i,2.2,{steady:true,big:true,res:K});g.restore();
    const bl=await new Promise(r=>c.toBlob(r,'image/png'));save(bl,`portada-${fileName()}.png`);status.textContent='✓ Portada descargada.';
  }catch(e){status.textContent=e.message||'No se pudo crear la portada.';}
});
$('#pn-cancel').addEventListener('click',()=>{busy=false;stopScene();status.textContent='Video cancelado.';drawCover();});
window.addEventListener('aldea:navigate',e=>{if(e.detail?.page!=='lista-buenos')stopScene();});
document.fonts?.load(`900 60px 'Playfair Display'`).then(()=>{cache.clear();drawCover();}).catch(()=>{});
musicState();nameInfo();mediaStatus.textContent='Opcional. Una foto o un video corto; aparece en la ventana mágica a los 8 segundos.';drawCover();
})();
