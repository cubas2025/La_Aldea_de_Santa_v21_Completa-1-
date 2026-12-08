(() => {
'use strict';
/* Estudio «Santa te saluda por tu nombre» (página Lista de los buenos).
   Plantilla sin foto: Santa dice el nombre con su voz grabada dos veces —al empezar y justo antes de «¡Felicidades!»— y,
   cuando lanza su destello al cielo, el nombre se escribe letra por letra desde dentro del aro de luz, en letras grandes,
   se queda hasta que cambia la escena y se va como humo hacia arriba dejando un destello mágico.
   Se ve en el lienzo y se graba como video. Todo ocurre en el dispositivo.
   Los tiempos se midieron en el video original (videos/plantilla 2026/plantilla santa - navidad.mp4):
   - huecos de la voz donde va el nombre (sin sonido en el audio original): 0–2,18 s y 18,65–21,87 s;
   - destello: la chispa sale de la mano de Santa a los 17,3 s, sube y forma el aro de luz (18,5 s) y la escena
     cambia a los 22,97 s. «track» es la posición de la chispa y luego del centro del aro, medida en el video. */
const TEMPLATES={
  'saludo-santa-vertical':{title:'Santa dice tu nombre · destello en el cielo',
    video:'assets/plantillas/saludo-santa-vertical.mp4?v=2',voz:'assets/plantillas/saludo-santa-voz.mp3?v=2',
    cover:'assets/plantillas/portadas/saludo-santa-vertical.jpg?v=2',w:720,h:1280,dur:31.76,
    // [desde, hasta] del silencio en la voz. end:true = el nombre termina justo antes de la frase siguiente.
    // (el hueco después de «¡Qué alegría saludarte!», 4,64–6,02 s, queda como pausa)
    slots:[{from:0,to:2.18,at:0},{from:18.65,to:21.87,end:true}],   // at:0 = el nombre empieza en el segundo 0
    sky:{from:17.3,to:22.85,         // lo que dura el destello (la escena empieza a cambiar a los 22,6 s)
      gather:18.55,                  // el polvo se junta dentro del aro y nace la «pluma» de luz
      write:[18.75,20.75],           // el nombre se escribe letra por letra en 2 segundos
      smoke:[21.85,22.45],             // se va como humo hacia arriba
      flash:[22.2,22.8],             // queda un destello mágico
      x:.5,maxW:.9,size:.16,
      track:[[17.3,.416,.438],[17.5,.402,.368],[17.7,.411,.327],[17.9,.428,.302],[18.1,.445,.268],[18.3,.453,.254],[18.5,.468,.21],
        [18.7,.481,.206],[19.0,.504,.209],[19.5,.511,.221],[20.0,.505,.24],[20.5,.504,.254],[21.0,.504,.266],[21.5,.509,.267],[22.95,.508,.268]]}}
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
let puffSpr=null;
function puff(){   // bocanada de humo suave y cálida
  if(puffSpr)return puffSpr;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba(255,244,222,.85)');r.addColorStop(.45,'rgba(250,228,190,.35)');r.addColorStop(1,'rgba(240,215,170,0)');
  g.fillStyle=r;g.fillRect(0,0,64,64);return puffSpr=c;}
/* Prepara el nombre: tamaño (a lo ancho de la pantalla, en una o dos líneas), dónde está cada letra (para escribirla
   en orden) y los puntos de las letras (de donde sale el humo). Todo relativo al centro del nombre. */
function layout(T,nombre){
  const W=T.w,H=T.h,S=T.sky,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const fit=(lines,size)=>{g.font=`700 ${size}px ${FONT}`;const w=Math.max(...lines.map(l=>g.measureText(l).width));return w>S.maxW*W?size*S.maxW*W/w:size;};
  let lines=[nombre],size=fit(lines,S.size*H);
  const words=nombre.split(/\s+/);
  if(size<S.size*H*.6&&words.length>1){   // nombre largo: en dos líneas
    let best=null;for(let i=1;i<words.length;i++){const L=[words.slice(0,i).join(' '),words.slice(i).join(' ')],s=fit(L,S.size*H*.8);if(!best||s>best.size)best={lines:L,size:s};}
    lines=best.lines;size=best.size;}
  const lh=size*1.02,cx=W/2,cy=H/2,y0=-(lines.length-1)*lh/2;
  g.font=`700 ${size}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';
  // cada letra: desde dónde hasta dónde va (x), en qué línea; los espacios cuentan poco tiempo
  const chars=[];let total=0;
  lines.forEach((l,j)=>{const wl=g.measureText(l).width;let acc='';
    for(const ch of Array.from(l)){const x0=-wl/2+g.measureText(acc).width;acc+=ch;const x1=-wl/2+g.measureText(acc).width,w=/\s/.test(ch)?.35:1;
      chars.push({j,x0,x1,w,c0:total});total+=w;}});
  lines.forEach((l,i)=>g.fillText(l,cx,cy+y0+i*lh));
  const width=Math.max(...lines.map(l=>g.measureText(l).width));
  const img=g.getImageData(0,0,W,H).data,pts=[];
  let step=Math.max(3,Math.round(size/30));
  const scan=()=>{pts.length=0;for(let y=0;y<H;y+=step)for(let x=0;x<W;x+=step)if(img[(y*W+x)*4+3]>140)pts.push(x-cx,y-cy);};
  scan();while(pts.length/2>1300){step++;scan();}
  const R=rng(hash(nombre)),P=[];
  for(let i=0;i<pts.length;i+=2)P.push({tx:pts[i],ty:pts[i+1],ph:R()*7,vx:R()-.5,vy:R(),r:.7+R()*.8,glit:R()<.3});
  const F=[];for(let i=0;i<90;i++)F.push({a:R()*Math.PI*2,rad:.4+R()*.9,d:R(),x:(R()-.5)*1.2,y:(R()-.5)*2.2,r:1.4+R()*3,ph:R()*7,sp:.5+R()*1.2});
  const trail=[];for(let i=0;i<70;i++)trail.push({u:(i+R())/70,vx:(R()-.5)*1.6,vy:-.2+R()*.5,r:1.5+R()*2.5,life:.5+R()*.6});
  const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c;};
  return {lines,size,lh,y0,width,chars,total,P,F,trail,layer:mk(),smk:mk()};
}
/* Dónde va la pluma de luz en el segundo t: escribe las letras en orden, cada una con un pequeño respiro al final. */
function pen(T,L,t){
  const [w0,w1]=T.sky.write,u=clamp((t-w0)/(w1-w0))*L.total;
  let k=L.chars.findIndex(c=>u<c.c0+c.w);if(k<0)k=L.chars.length-1;
  const c=L.chars[k],lp=clamp((u-c.c0)/c.w),e=.5-.5*Math.cos(Math.PI*lp),ly=L.y0+c.j*L.lh;
  return {j:c.j,x:c.x0+(c.x1-c.x0)*e,y:ly+Math.sin(lp*Math.PI*2.4+k*1.7)*L.size*.2,ly,done:u>=L.total};
}
/* Dibuja el nombre en el segundo t del video (el lienzo ya tiene el cuadro del video).
   1) 17,3 s: chispas de polvo mágico giran y se juntan dentro del aro de luz en un punto brillante.
   2) Ese punto es una pluma de luz que escribe el nombre letra por letra, grande, en 2 segundos, dejando chispas.
   3) El nombre se queda brillando con el aro hasta el cambio de escena.  4) Se va como humo hacia arriba
      (de arriba hacia abajo, ondulando) y queda un destello mágico que se apaga justo cuando cambia la escena.
   Las letras son de luz dorada con la textura del propio cielo del video: parecen parte del destello. */
function drawSky(ctx,T,L,t){
  const S=T.sky;if(!L||t<S.from||t>=S.to)return;
  const W=T.w,H=T.h,spr=dot(),[w0,w1]=S.write;
  const [ax,ay]=track(S,t),rx=ax*W,ry=ay*H,cx=S.x*W,cy=ry;   // el nombre acompaña al aro
  const sm=clamp((t-S.smoke[0])/(S.smoke[1]-S.smoke[0])),smRaw=(t-S.smoke[0])/(S.smoke[1]-S.smoke[0]);
  const top=L.y0-L.size*.7,hgt=-2*L.y0+L.size*1.4;   // franja de las letras (relativa al centro)
  ctx.save();ctx.shadowColor='transparent';
  // 1) el polvo se junta girando dentro del aro
  const pre=clamp((t-S.from)/.3);
  if(t<w0+.3){ctx.globalCompositeOperation='lighter';
    for(const f of L.F){const q=clamp((t-S.from-f.d*.5)/(S.gather-S.from-.5));if(q>=1)continue;
      const rad=(1-ease(q))*W*.26*f.rad+W*.01,an=f.a+(t-S.from)*f.sp*(2+3*q);
      ctx.globalAlpha=pre*(1-.6*q)*(.6+.4*Math.sin(t*9+f.ph));const r=f.r*(1.2-.5*q);
      ctx.drawImage(spr,rx+Math.cos(an)*rad-r*2,ry+Math.sin(an)*rad*.8-r*2,r*4,r*4);}}
  // halo cálido detrás del nombre
  const hz=clamp((t-w0+.4)/.8)*(1-sm);
  if(hz>0){const hr=Math.max(W*.15,L.width*.7),rg=ctx.createRadialGradient(cx,cy,0,cx,cy,hr);
    rg.addColorStop(0,`rgba(255,226,160,${.2*hz})`);rg.addColorStop(.55,`rgba(255,205,120,${.11*hz})`);rg.addColorStop(1,'rgba(255,190,90,0)');
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1;ctx.fillStyle=rg;ctx.fillRect(cx-hr,cy-hr,hr*2,hr*2);}
  // 2-3) las letras
  const P=pen(T,L,t);
  if(t>=w0&&sm<1){
    const lc=L.layer.getContext('2d');lc.setTransform(1,0,0,1,0,0);lc.globalCompositeOperation='source-over';lc.globalAlpha=1;lc.clearRect(0,0,W,H);
    lc.setTransform(1,0,0,1,cx,cy);lc.font=`700 ${L.size}px ${FONT}`;lc.textAlign='center';lc.textBaseline='middle';
    const gr=lc.createLinearGradient(0,top,0,top+hgt);
    gr.addColorStop(0,'#fff3c4');gr.addColorStop(.42,'#ffd25e');gr.addColorStop(.78,'#e3951f');gr.addColorStop(1,'#ffdc8a');lc.fillStyle=gr;
    L.lines.forEach((l,i)=>lc.fillText(l,0,L.y0+i*L.lh));
    if(P.done){   // brillo que recorre las letras ya escritas
      const sw=((t-w1)*.55)%1.6;if(sw<1){lc.globalCompositeOperation='source-atop';const x=(sw-.5)*L.width*1.3,lg=lc.createLinearGradient(x-L.size,0,x+L.size,0);
        lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,'rgba(255,255,255,.75)');lg.addColorStop(1,'rgba(255,255,255,0)');lc.fillStyle=lg;lc.fillRect(-W,-H,W*2,H*2);}}
    else{   // lo que la pluma todavía no escribió se borra (con un borde suave, como tinta de luz que va apareciendo)
      lc.globalCompositeOperation='destination-out';lc.fillStyle='#000';const last=L.lines.length-1;
      for(let j=P.j+1;j<=last;j++){const a=L.y0+j*L.lh-L.lh*.5;lc.fillRect(-W,a,W*2,j===last?H:L.lh);}
      const a=P.j===0?-H:P.ly-L.lh*.5,b=P.j===last?H:P.ly+L.lh*.5,soft=L.size*.22,eg=lc.createLinearGradient(P.x-soft*.1,0,P.x+soft,0);
      eg.addColorStop(0,'rgba(0,0,0,0)');eg.addColorStop(1,'rgba(0,0,0,1)');lc.fillStyle=eg;lc.fillRect(P.x-soft*.1,a,W*2,b-a);}
    lc.setTransform(1,0,0,1,0,0);lc.globalCompositeOperation='source-atop';lc.globalAlpha=.3;lc.drawImage(ctx.canvas,0,0,W,H);   // textura del cielo
    let src=L.layer;
    if(sm>0){   // 4) humo: las letras se deshacen en franjas que suben ondulando, empezando por arriba
      const sc2=L.smk.getContext('2d');sc2.setTransform(1,0,0,1,0,0);sc2.globalAlpha=1;sc2.clearRect(0,0,W,H);const st=4,y1=cy+top;
      for(let y=y1;y<y1+hgt;y+=st){const loc=clamp(sm*1.7-(y-y1)/hgt*.7);if(loc>=1)continue;
        const lift=Math.pow(loc,1.4)*L.size*2.2,dx=(Math.sin(y*.045+t*7)*.18+Math.sin(y*.013-t*3)*.1)*L.size*loc;
        sc2.globalAlpha=1-loc;sc2.drawImage(L.layer,0,y,W,st,dx,y-lift,W,st*(1+loc*1.5));}
      src=L.smk;}
    const ta=clamp((t-w0)/.15);
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.32*ta;ctx.shadowColor='rgba(255,170,60,1)';ctx.shadowBlur=L.size*(.6+sm*.9);ctx.drawImage(src,0,0);
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.92*ta*(1-sm*.4);ctx.shadowColor=`rgba(140,52,0,${.8*(1-sm)})`;ctx.shadowBlur=Math.max(4,L.size*.1);ctx.drawImage(src,0,0);
    ctx.shadowColor='transparent';ctx.globalCompositeOperation='screen';ctx.globalAlpha=.35*ta;ctx.drawImage(src,0,0);
  }
  ctx.globalCompositeOperation='lighter';ctx.shadowColor='transparent';
  // la pluma de luz: nace en el centro del aro y escribe
  if(t>S.gather-.9&&t<w1+.25){
    let px,py;const born=clamp((t-(S.gather-.9))/.9);
    if(t<w0){const s0=pen(T,L,w0),k=ease(clamp((t-(w0-.2))/.2));px=rx+(cx+s0.x-rx)*k;py=ry+(cy+s0.y-ry)*k;}
    else{px=cx+P.x;py=cy+P.y;}
    const fa=born*(t>w1?1-clamp((t-w1)/.25):1),pr=L.size*(.16+.04*Math.sin(t*23));
    // la «tinta» de luz sale del centro del aro y fluye hasta la pluma (el nombre nace dentro del aro)
    if(t>w0-.1){const ia=fa*clamp((t-w0+.1)/.2),bx=(rx+px)/2,by=Math.min(ry,py)-L.size*.5;
      for(let i=0;i<46;i++){const u=(t*1.8+i/46)%1,k=1-u,x=k*k*rx+2*k*u*bx+u*u*px+Math.sin(i*7.3+t*6)*L.size*.04,y=k*k*ry+2*k*u*by+u*u*py+Math.cos(i*5.1+t*5)*L.size*.04;
        ctx.globalAlpha=ia*(.35+.55*Math.sin(Math.PI*u));const r=1.6+2.2*Math.sin(Math.PI*u)+(i%5===0?1.5:0);ctx.drawImage(spr,x-r*2,y-r*2,r*4,r*4);}}
    ctx.globalAlpha=.9*fa;ctx.drawImage(spr,px-pr*2,py-pr*2,pr*4,pr*4);
    ctx.globalAlpha=fa;ctx.drawImage(spr,px-pr*.6,py-pr*.6,pr*1.2,pr*1.2);}
  // chispas que deja la pluma al escribir
  for(const s of L.trail){const tb=w0+s.u*(w1-w0),age=t-tb;if(age<0||age>s.life)continue;
    const q=pen(T,L,tb),k=age/s.life,x=cx+q.x+s.vx*L.size*.5*age,y=cy+q.y+(s.vy*L.size*.6+L.size*1.1*age)*age;
    ctx.globalAlpha=(1-k)*(.6+.4*Math.sin(t*20+s.u*50));const r=s.r*(1-k*.5);ctx.drawImage(spr,x-r*2,y-r*2,r*4,r*4);}
  // chispas que titilan alrededor del nombre ya escrito
  const fz=clamp((t-w0)/.6)*(1-sm);
  if(fz>0)for(const f of L.F){const a=fz*(.5+.5*Math.sin(t*f.sp*4+f.ph));if(a<=.05)continue;
    const r=f.r*(.7+.3*Math.sin(t*3+f.ph));ctx.globalAlpha=a;ctx.drawImage(spr,cx+f.x*L.width-r*2,cy+f.y*L.size*.7-r*2-((t-w0)*f.sp*12)%40,r*4,r*4);}
  // humo que sube desde las letras (bocanadas suaves y algo de purpurina)
  if(smRaw>0){const pf=puff();
    for(const p of L.P){const s=smRaw*1.7-(p.ty-top)/hgt*.7;if(s<=0||s>=1.7)continue;const k=s/1.7;
      const x=cx+p.tx+(Math.sin(p.ph+t*3)*.15+p.vx*.5)*L.size*s,y=cy+p.ty-s*L.size*(1.3+p.vy*.8);
      if(p.glit){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(1-k)*.7;const r=p.r*2;ctx.drawImage(spr,x-r*2,y-r*2,r*4,r*4);}
      else{ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.1*(1-k)*Math.min(1,s*4);const r=L.size*(.07+.22*s)*p.r;ctx.drawImage(pf,x-r,y-r,r*2,r*2);}}}
  // el destello mágico que queda
  const fq=clamp((t-S.flash[0])/(S.flash[1]-S.flash[0]));
  if(fq>0&&fq<1){const f=Math.sin(Math.PI*Math.pow(fq,.7)),fx=cx,fy=cy-L.size*.9,R=W*.5*f;ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=.85*f;ctx.drawImage(spr,fx-R*.35,fy-R*.35,R*.7,R*.7);
    ctx.translate(fx,fy);ctx.rotate(.2+fq*.6);
    for(const [sx,sy] of [[1,.035],[.035,1],[.6,.025],[.025,.6]]){ctx.save();if(sx===.6||sx===.025)ctx.rotate(Math.PI/4);ctx.scale(sx,sy);ctx.globalAlpha=.9*f;ctx.drawImage(spr,-R,-R,R*2,R*2);ctx.restore();}
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=f;const c=W*.03*f;ctx.drawImage(spr,fx-c,fy-c,c*2,c*2);}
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
  const segs=T.slots.map(s=>{const room=s.to-s.from,need=v?v.dur+(s.end?.08:s.at!=null?s.at:PRE)+POST:room;return {from:s.from,to:s.to,out:Math.max(room,need),end:s.end,at:s.at};});
  const toOut=vt=>{let o=vt;for(const s of segs){if(vt<=s.from)break;o+=(Math.min(vt,s.to)-s.from)*(s.out/(s.to-s.from)-1);}return o;};
  const toVid=ot=>{let shift=0;for(const s of segs){const a=s.from+shift;if(ot<=a)break;if(ot<a+s.out)return s.from+(ot-a)*(s.to-s.from)/s.out;shift+=s.out-(s.to-s.from);}return ot-shift;};
  const rateAt=vt=>{for(const s of segs)if(vt>=s.from&&vt<s.to)return (s.to-s.from)/s.out;return 1;};
  // cuándo suena el nombre en cada hueco (tiempo final)
  const names=v?segs.map(s=>{const a=toOut(s.from),b=a+s.out;return s.end?Math.max(a+.08,b-POST-v.dur):a+(s.at!=null?s.at:PRE);}):[];
  return {segs,toOut,toVid,rateAt,names};
}

/* Escena: video + voz sincronizados en un lienzo. Devuelve {canvas, done, stop()}; con record:true, done = {blob, ext, aac}. */
async function scene({template='saludo-santa-vertical',nombre='',voice=null,music=null,canvas,record=false,onProgress}={}){
  const T=TEMPLATES[template];if(!T)throw new Error('Plantilla no encontrada.');
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error('Este navegador no puede reproducir la voz de Santa.');
  const actx=new AC();if(actx.state==='suspended')await actx.resume().catch(()=>{});
  const [base,nb,mb]=await Promise.all([decode(actx,T.voz),voice?.src?decode(actx,voice.src).catch(()=>null):null,music?.src?decode(actx,music.src).catch(()=>null):null]);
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
  if(v)for(const at of TL.names)play(nb,t0+at,v.off,v.dur,nameVol);
  /* Música de fondo, suave bajo la voz. Las canciones duran unos 24 s: se encadena otra vuelta con un fundido cruzado
     hasta cubrir todo el video, y al final se apaga despacio. */
  if(mb){const mg=actx.createGain(),M=.28,X=2,fin=t0+end;mg.connect(gain);
    mg.gain.setValueAtTime(0,t0);mg.gain.linearRampToValueAtTime(M,t0+.6);mg.gain.setValueAtTime(M,fin-1.8);mg.gain.linearRampToValueAtTime(0,fin);
    for(let at=t0,first=true;at<fin;first=false){const off=first?0:Math.min(music.start||0,mb.duration/3),len=mb.duration-off,s=actx.createBufferSource(),fg=actx.createGain();
      s.buffer=mb;s.connect(fg);fg.connect(mg);fg.gain.setValueAtTime(first?1:0,at);if(!first)fg.gain.linearRampToValueAtTime(1,at+X);
      fg.gain.setValueAtTime(1,at+len-X);fg.gain.linearRampToValueAtTime(0,at+len);s.start(at,off,len);srcs.push(s);at+=len-X;}}   // el nombre tal cual fue grabado (solo se iguala el volumen)
  // la grabación empieza justo cuando arranca la voz (sin espera al inicio del video)
  if(recorder)setTimeout(()=>{if(recorder.state==='inactive')recorder.start(500);},Math.max(0,(t0-actx.currentTime-.03)*1000));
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
    if(recorder){if(recorder.state!=='inactive'){recorder.stop();await recStopped;}const type=(mime||'video/webm').split(';')[0];result={blob:new Blob(chunks,{type}),ext:type.includes('mp4')?'mp4':'webm',aac:mime.includes('mp4a')};}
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
function stopScene(){musicPrev?.pause();namePrev.pause();if(sc){sc.stop();sc=null;}$('#sn-play').textContent='Ver mi animación';}
const CAPTION='¡Santa dijo mi nombre! 🎅✨ #laaldeamagica #cubas.ia';let blobName='';
/* Descargar y compartir (también el QR) solo se activan cuando el video ya está creado. */
function syncReady(){$('#sn-download').disabled=!blob;window.SANTA_VIDEO_SHARE?.update('sn',blob,blobName,CAPTION);}
function invalidate(){stopScene();blob=null;blobName='';syncReady();$('#sn-export').textContent='✨ Crear mi video';if(resultUrl)URL.revokeObjectURL(resultUrl);resultUrl='';result.pause();result.removeAttribute('src');result.hidden=true;drawCover();}
function valid(){if(!nameIn.value.trim()){status.textContent='Escribe el nombre del niño o niña.';nameIn.focus();return false;}return true;}
let typing=0;nameIn.addEventListener('input',()=>{nameInfo();clearTimeout(typing);typing=setTimeout(invalidate,180);});
// música de fondo (las mismas canciones de las otras plantillas)
const musicSel=$('#sn-music'),musicPrev=$('#sn-music-preview'),tracks=window.SANTA_MUSIC||[];
for(const tr of tracks)musicSel.append(new Option(tr.title,tr.id));musicSel.append(new Option('Sin música','none'));
const musicTrack=()=>tracks.find(tr=>tr.id===musicSel.value)||null;
function musicState(){musicPrev.pause();const tr=musicTrack();musicPrev.hidden=!tr;if(tr){musicPrev.src=tr.src;musicPrev.setAttribute('aria-label',`Escuchar ${tr.title}`);}else musicPrev.removeAttribute('src');}
musicSel.addEventListener('change',()=>{musicState();invalidate();});musicState();
const opts=()=>({template:tpl,nombre:nameIn.value.trim(),voice:voice(),music:musicTrack(),canvas});

$('#sn-play').addEventListener('click',async()=>{
  if(busy)return;if(sc){stopScene();drawCover();return;}if(!valid())return;
  $('#sn-loading').hidden=false;status.textContent='Preparando la plantilla…';
  try{const s=sc=await scene(opts());$('#sn-loading').hidden=true;$('#sn-play').textContent='Detener';status.textContent='▶ Así se verá tu video (dura unos 32 segundos).';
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
  if(busy)return;if(blob){result.hidden=false;result.scrollIntoView({block:'center',behavior:'smooth'});status.textContent='✓ Tu video ya está creado. Descárgalo o compártelo con los botones de abajo.';return;}if(!valid())return;
  stopScene();busy=true;progress.hidden=false;progress.value=0;$('#sn-cancel').hidden=false;
  for(const b of root.querySelectorAll('button:not(#sn-cancel)'))b.disabled=true;
  status.textContent='Creando tu video… quédate en esta pestaña (dura unos 32 segundos).';
  try{
    sc=await scene({...opts(),record:true,onProgress:v=>{progress.value=v*70;}});
    const r=await sc.done;sc=null;if(!busy||!r)return;
    let out=r.blob,ext=r.ext;
    if(!r.aac){const fast=ext==='mp4';status.textContent=fast?'Preparando el sonido del video…':'Convirtiendo a MP4… (en este navegador tarda un poco más)';
      try{out=await toMp4(r.blob,fast);ext='mp4';}catch{status.textContent=`No se pudo convertir: se descarga tal cual (${ext.toUpperCase()}).`;}}
    blob=out;blobName=`${fileName()}.${ext}`;progress.value=100;
    resultUrl=URL.createObjectURL(out);result.src=resultUrl;result.hidden=false;
    $('#sn-export').textContent='✓ Video creado';status.textContent='✓ ¡Tu video está listo! Míralo aquí abajo y luego descárgalo o compártelo (también con código QR).';
    setTimeout(()=>result.scrollIntoView({block:'center',behavior:'smooth'}),100);
  }catch(e){status.textContent=e.message||'No se pudo crear el video.';}
  finally{busy=false;progress.hidden=true;$('#sn-cancel').hidden=true;for(const b of root.querySelectorAll('button'))b.disabled=false;syncReady();drawCover();}
});
$('#sn-download').addEventListener('click',()=>{if(blob)save(blob,blobName||fileName()+'.mp4');});
$('#sn-cancel').addEventListener('click',()=>{busy=false;stopScene();status.textContent='Video cancelado.';drawCover();});
window.addEventListener('aldea:navigate',e=>{if(e.detail?.page!=='lista-buenos')stopScene();});
nameInfo();drawCover();
})();
