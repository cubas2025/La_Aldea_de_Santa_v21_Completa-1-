/* El Poder de la Fe · modo película (para los capítulos con fe/img/<cap>/escenas.json).
   - Cámara: cada imagen se mueve distinto (acercamiento, alejamiento, paneo) como en el cine.
   - Luces por escena: noche, arena del desierto, antorchas, chispas, rayos de luz, polvo dorado, resplandor.
   - La estrella animada: aparece, brilla y, cuando se detiene sobre la casa, baja y se queda quieta.
   - Mapas dibujados con el camino animado (Babilonia–Jerusalén–Belén, el destierro, el regreso, el mundo antiguo).
   - Sonido puesto a mano por escena (siempre bajito, debajo de la voz). Nada de humo ni de aves fuera de lugar.
   - ⏺ Grabar: graba el escenario con el sonido y descarga el video para YouTube (Chrome o Edge en computadora). */
(function(){
'use strict';
const $=id=>document.getElementById(id),stage=$('stage');
const fx=document.createElement('canvas'),mp=document.createElement('canvas'),bars=document.createElement('div');
fx.id='fx';mp.id='map';bars.className='bars';
stage.insertBefore(fx,stage.querySelector('.vign'));stage.insertBefore(mp,stage.querySelector('.vign'));
stage.insertBefore(bars,stage.querySelector('.top'));
const cx=fx.getContext('2d'),mx=mp.getContext('2d');
function size(){for(const c of [fx,mp]){c.width=stage.clientWidth*devicePixelRatio;c.height=stage.clientHeight*devicePixelRatio;}}
addEventListener('resize',size);size();
const R=Math.random,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

/* ---------- cámara (Ken Burns) ---------- */
const MOVES=[
  ['scale(1.02) translate(0,0)','scale(1.14) translate(-2%,-1.5%)'],
  ['scale(1.15) translate(2%,1%)','scale(1.03) translate(0,0)'],
  ['scale(1.10) translate(3%,0)','scale(1.10) translate(-3%,0)'],
  ['scale(1.10) translate(-3%,0)','scale(1.10) translate(3%,0)'],
  ['scale(1.12) translate(0,3%)','scale(1.08) translate(0,-3%)'],
  ['scale(1.04) translate(-1%,1%)','scale(1.16) translate(2%,-1%)']];
let lastMove=-1;
function kb(el){if(!document.body.classList.contains('cine'))return;let k;do k=Math.floor(R()*MOVES.length);while(k===lastMove);lastMove=k;
  el.style.setProperty('--a',MOVES[k][0]);el.style.setProperty('--b',MOVES[k][1]);el.style.animation='none';void el.offsetWidth;el.style.animation='';}

/* ---------- sonido por escena ---------- */
const SND={viento:'assets/fe/sonidos/viento-desierto.mp3',fogata:'assets/fe/sonidos/fogata.mp3',noche:'assets/en-vivo/efectos/bbc/noche/noche-grillos-1.mp3',
  palacio:'assets/en-vivo/efectos/bbc/iglesia/iglesia-1.mp3',mercado:'assets/en-vivo/efectos/bbc/mercado/mercado-voces-1.mp3'};
const SHOT={brillo:'assets/en-vivo/efectos/magia/magia-brillo.mp3'};
const VOL={viento:.16,fogata:.2,noche:.1,palacio:.12,mercado:.1};
let amb=null,ambK='',paused=false;
function fade(a,to,ms,done){const from=a.volume,t0=performance.now();(function st(){const p=Math.min(1,(performance.now()-t0)/ms);
  a.volume=clamp(from+(to-from)*p,0,1);if(p<1)requestAnimationFrame(st);else done&&done();})();}
function sound(k,shot){
  if(k!==ambK){if(amb){const a=amb;fade(a,0,1500,()=>a.pause());}amb=null;ambK=k||'';
    if(k&&SND[k]){const a=new Audio(SND[k]);a.loop=true;a.volume=0;amb=a;if(!paused)a.play().then(()=>fade(a,VOL[k]||.12,2500)).catch(()=>{});}}
  if(shot&&SHOT[shot])setTimeout(()=>{const a=new Audio(SHOT[shot]);a.volume=.22;a.play().catch(()=>{});},1200);
}

/* ---------- luces ---------- */
let S={fx:[],star:null},t0=performance.now(),P=[];
function seed(){P=[];const add=(n,f)=>{for(let i=0;i<n;i++)P.push(f(i));};
  for(const k of S.fx){
    if(k==='noche')add(130,()=>({k,x:R(),y:R()*.6,r:R()*1.3+.3,ph:R()*TAU,sp:R()*2+1}));
    if(k==='arena')add(170,()=>({k,x:R(),y:.35+R()*.65,l:R()*.05+.02,v:R()*.0045+.0025,ph:R()*TAU,a:R()*.35+.12}));
    if(k==='chispas')add(70,()=>({k,x:.15+R()*.7,y:1+R()*.4,v:R()*.003+.0015,ph:R()*TAU,r:R()*1.8+.6,life:R()}));
    if(k==='polvo'||k==='celestial'||k==='rayos')add(k==='polvo'?80:45,()=>({k:'mota',x:R(),y:R(),v:R()*.0004+.0001,ph:R()*TAU,r:R()*1.8+.4}));
  }}
function scene(c){
  S={fx:[].concat(c.fx||['polvo']),star:c.star?{...c.star}:null,mapa:c.mapa||null};t0=performance.now();seed();
  document.body.classList.toggle('calor',S.fx.includes('arena'));
  sound(c.snd||'',c.shot);
  if(S.mapa)map(S.mapa,c.mapaSeg||16);else hideMap();
}
function drawStar(w,h,t){
  const s=S.star;let x=s.x*w,y=s.y*h,a=1;const big=s.size||1,u=w/1920*big;
  if(s.modo==='baja'){const p=ease(clamp(t/9,0,1));y=(.04+(s.y-.04)*p)*h;x=(s.x0??s.x)*w+(s.x-(s.x0??s.x))*w*p;
    if(t>9){const q=clamp((t-9)/3,0,1);cx.save();cx.globalCompositeOperation='lighter';
      const g=cx.createLinearGradient(x,y,x,h);g.addColorStop(0,`rgba(255,225,150,${.28*q})`);g.addColorStop(1,'rgba(255,225,150,0)');
      cx.fillStyle=g;cx.beginPath();cx.moveTo(x-6*u,y);cx.lineTo(x+6*u,y);cx.lineTo(x+150*u,h);cx.lineTo(x-150*u,h);cx.fill();cx.restore();}}
  else a=clamp(t/3,0,1);
  const pul=1+.12*Math.sin(t*2.2)+.05*Math.sin(t*7.3);
  cx.save();cx.globalCompositeOperation='lighter';cx.globalAlpha=a;
  let g=cx.createRadialGradient(x,y,0,x,y,170*u*pul);g.addColorStop(0,'rgba(255,240,200,.75)');g.addColorStop(.18,'rgba(255,205,120,.35)');g.addColorStop(1,'rgba(255,180,80,0)');
  cx.fillStyle=g;cx.beginPath();cx.arc(x,y,170*u*pul,0,TAU);cx.fill();
  cx.translate(x,y);cx.rotate(t*.05);
  for(let i=0;i<8;i++){const L=(i%2?70:150)*u*pul,W=(i%2?3:5)*u;cx.rotate(TAU/8);
    const lg=cx.createLinearGradient(0,0,L,0);lg.addColorStop(0,'rgba(255,250,230,.95)');lg.addColorStop(1,'rgba(255,220,150,0)');
    cx.fillStyle=lg;cx.beginPath();cx.moveTo(0,-W);cx.lineTo(L,0);cx.lineTo(0,W);cx.fill();}
  g=cx.createRadialGradient(0,0,0,0,0,16*u);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,240,200,0)');cx.fillStyle=g;cx.beginPath();cx.arc(0,0,16*u,0,TAU);cx.fill();
  cx.restore();
}
function tick(){
  const w=fx.width,h=fx.height,t=(performance.now()-t0)/1000;cx.clearRect(0,0,w,h);
  if(document.body.classList.contains('cine')&&!paused){
    const f=S.fx;
    if(f.includes('antorchas')){const fl=.10+.05*Math.sin(t*9)+.04*Math.sin(t*23.7)+.03*R();cx.save();cx.globalCompositeOperation='lighter';
      for(const [px,py] of [[.08,.75],[.92,.7]]){const g=cx.createRadialGradient(px*w,py*h,0,px*w,py*h,w*.55);g.addColorStop(0,`rgba(255,140,50,${fl})`);g.addColorStop(1,'rgba(255,120,40,0)');cx.fillStyle=g;cx.fillRect(0,0,w,h);}cx.restore();}
    if(f.includes('rayos')){const ox=(S.star?S.star.x:.5)*w,oy=(S.star?S.star.y:-.1)*h;cx.save();cx.globalCompositeOperation='lighter';
      for(let i=0;i<7;i++){const ang=Math.PI/2+(i-3)*.17+.05*Math.sin(t*.25+i);const al=.045+.03*Math.sin(t*.6+i*1.7);
        cx.fillStyle=`rgba(255,215,140,${al})`;cx.beginPath();cx.moveTo(ox,oy);cx.lineTo(ox+Math.cos(ang-.05)*h*1.6,oy+Math.sin(ang-.05)*h*1.6);cx.lineTo(ox+Math.cos(ang+.05)*h*1.6,oy+Math.sin(ang+.05)*h*1.6);cx.fill();}cx.restore();}
    if(f.includes('celestial')){const al=.16+.07*Math.sin(t*.9);const g=cx.createRadialGradient(w/2,0,0,w/2,0,h*.95);g.addColorStop(0,`rgba(255,244,215,${al})`);g.addColorStop(1,'rgba(255,240,200,0)');
      cx.save();cx.globalCompositeOperation='lighter';cx.fillStyle=g;cx.fillRect(0,0,w,h);cx.restore();}
    if(f.includes('calor')||f.includes('arena')){const g=cx.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,170,80,.06)');g.addColorStop(1,'rgba(255,150,60,.13)');cx.fillStyle=g;cx.fillRect(0,0,w,h);}
    for(const p of P){
      if(p.k==='noche'){const al=.25+.55*Math.max(0,Math.sin(t*p.sp+p.ph));cx.fillStyle=`rgba(255,255,255,${al})`;cx.beginPath();cx.arc(p.x*w,p.y*h,p.r*w/1920,0,TAU);cx.fill();}
      else if(p.k==='arena'){p.x+=p.v;p.y+=Math.sin(t*1.5+p.ph)*.0004;if(p.x>1.05){p.x=-.05;p.y=.35+R()*.65;}
        cx.strokeStyle=`rgba(232,196,140,${p.a})`;cx.lineWidth=1.2*w/1920;cx.beginPath();cx.moveTo(p.x*w,p.y*h);cx.lineTo((p.x-p.l)*w,(p.y+.004)*h);cx.stroke();}
      else if(p.k==='chispas'){p.y-=p.v;p.x+=Math.sin(t*3+p.ph)*.0009;p.life+=.004;if(p.y<.2||p.life>1){p.y=1.02;p.x=.15+R()*.7;p.life=0;}
        const al=(1-p.life)*.9;cx.save();cx.globalCompositeOperation='lighter';cx.fillStyle=`rgba(255,${150+R()*60|0},60,${al})`;cx.beginPath();cx.arc(p.x*w,p.y*h,p.r*w/1920,0,TAU);cx.fill();cx.restore();}
      else if(p.k==='mota'){p.y-=p.v;p.x+=Math.sin(t*.7+p.ph)*.0002;if(p.y<-.02)p.y=1.02;const al=.25+.3*Math.sin(t*1.3+p.ph);
        cx.fillStyle=`rgba(255,214,140,${Math.max(0,al)})`;cx.beginPath();cx.arc(p.x*w,p.y*h,p.r*w/1920,0,TAU);cx.fill();}
    }
    if(S.star&&!mapOn)drawStar(w,h,t);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/* ---------- mapas ---------- */
const MED=[[8,44.4],[9.8,44.1],[12.4,41.7],[14.3,40.8],[15.7,40],[16.6,38.9],[15.7,38],[16.2,38],[17.1,39],[18.5,40.1],[16.9,41.3],[13.6,43.6],[12.3,45.3],[13.7,45.6],[15.2,44.3],[19.4,41.9],[19.4,40.3],[21.1,38.3],[21.7,36.8],[22.9,36.4],[23.2,38],[22.9,40.5],[24.4,40.9],[26,40.8],[26.6,40],[26.1,38.4],[27.3,37],[28.3,36.7],[30.6,36.8],[32.8,36],[34.6,36.8],[36.2,36.6],[35.95,35.9],[35.9,35],[35.5,33.9],[35.1,33.1],[34.75,32.1],[34.2,31.3],[32.3,31.2],[29.9,31.2],[25,31.6],[20,30.9],[19,30.3],[15.4,32.3],[11.1,33.3],[10.1,34.2],[11.1,35.2],[10.3,36.9],[8,36.9],[-20,36.9],[-20,38.5],[0,38.8],[3.2,41.9],[3.2,43.3],[6,43.1]];
const GULF=[[48,30],[50.3,30.2],[51.5,27.9],[54.4,26.6],[56.3,26.4],[56.4,24.5],[54,24.2],[51.6,24.6],[50.8,25.6],[49.6,26.9],[48.4,28.5]];
const RED=[[32.5,29.9],[33.6,27.2],[35.7,23.5],[37.5,23.5],[35,28],[34.9,29.5],[34.4,28],[32.6,29.9]];
const DEAD=[[35.52,31.78],[35.56,31.76],[35.58,31.6],[35.57,31.45],[35.55,31.3],[35.5,31.27],[35.54,31.2],[35.48,31.05],[35.4,31.1],[35.39,31.3],[35.38,31.45],[35.42,31.6],[35.47,31.72]];
const GALI=[[35.53,32.88],[35.65,32.88],[35.64,32.72],[35.55,32.71]];
const EUF=[[38,36.7],[38.3,36],[39,35.9],[40.1,35.2],[40.9,34.4],[41.9,34.4],[42.5,34],[43.3,33.3],[44,32.9],[44.4,32.5],[45,32],[46,31.3],[47.4,30.9],[48,30]];
const TIG=[[42.7,37.1],[43.1,36.3],[43.6,35],[44.2,33.9],[44.4,33.3],[45.3,32.6],[46.2,31.9],[47.4,31],[48,30]];
const JOR=[[35.6,32.71],[35.57,32.4],[35.55,32.1],[35.55,31.77]];
const C={Babilonia:[44.42,32.54],Jerusalén:[35.23,31.78],Belén:[35.2,31.705],Damasco:[36.3,33.51],Mari:[40.89,34.55],Tadmor:[38.27,34.56],Susa:[48.25,32.19],
  Roma:[12.5,41.9],Alejandría:[29.9,31.2],Antioquía:[36.16,36.2],Persépolis:[52.89,29.93],Jericó:[35.44,31.87],'Rabá de Amón':[35.93,31.95]};
const MAPS={
  exilio:{b:[33.6,29.4,48.6,37.4],t:'El destierro a Babilonia',st:'Unos 600 años antes de Cristo',col:'#b3402a',r:[C.Jerusalén,[35.6,32.6],C.Damasco,C.Tadmor,C.Mari,[41.9,34.4],[42.5,34],[43.3,33.3],C.Babilonia],
    c:['Jerusalén','Damasco','Tadmor','Mari','Babilonia'],w:{'Mar Mediterráneo':[34,33.6],'Desierto de Siria':[39.4,32.2],'Éufrates':[41.4,35]}},
  ruta:{b:[33.6,29.4,48.6,37.4],t:'De Babilonia a Jerusalén',st:'Unos 900 km en línea recta · cerca de 1 400 km por el camino del río',col:'#d79a2b',cam:1,
    r:[C.Babilonia,[43.3,33.3],[42.5,34],[41.9,34.4],C.Mari,C.Tadmor,C.Damasco,[35.6,32.6],C.Jerusalén],c:['Babilonia','Mari','Tadmor','Damasco','Jerusalén'],
    w:{'Mar Mediterráneo':[34,33.6],'Desierto de Siria':[39.4,32.2],'Éufrates':[41.4,35],'Tigris':[43.7,35.6]}},
  belen:{b:[34.9,31.48,35.7,32.05],t:'De Jerusalén a Belén',st:'Unos 9 km hacia el sur',col:'#d79a2b',star:1,r:[C.Jerusalén,[35.222,31.76],[35.212,31.735],C.Belén],
    c:['Jerusalén','Belén','Jericó'],w:{'Montes de Judea':[35.08,31.68],'Desierto de Judea':[35.38,31.7]}},
  regreso:{b:[33.6,29.4,48.6,37.4],t:'Por otro camino',st:'Sin volver a pasar por Jerusalén',col:'#7fb069',cam:1,
    r:[C.Belén,[35.42,31.6],[35.6,31.82],C['Rabá de Amón'],[37.5,31.9],[39.9,32.1],[42.3,32.6],C.Babilonia],c:['Belén','Jerusalén','Rabá de Amón','Babilonia'],
    w:{'Mar Mediterráneo':[34,33.6],'Desierto de Arabia':[39.6,30.8],'Éufrates':[41.4,35]}},
  mundo:{b:[6,19,58,51],t:'Una espera que llegó lejos',st:'Roma, Judea y Persia en tiempos de los magos',col:'#d79a2b',
    multi:[[C.Jerusalén,[24,36.2],C.Roma],[C.Jerusalén,C.Damasco,C.Babilonia,C.Susa,C.Persépolis],[C.Jerusalén,C.Alejandría]],
    c:['Roma','Jerusalén','Babilonia','Persépolis','Alejandría','Antioquía'],w:{'Mar Mediterráneo':[19,34.2],'Imperio romano':[22.5,42.6],'Persia':[53,33],'Judea':[37.4,30.6]}}
};
let mapOn=false,mapRaf=0,paper=null,mapHide=0;
function makePaper(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  const gr=g.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,w*.7);gr.addColorStop(0,'#ecd9ac');gr.addColorStop(.7,'#d1b47a');gr.addColorStop(1,'#8a6a3a');g.fillStyle=gr;g.fillRect(0,0,w,h);
  const im=g.getImageData(0,0,w,h),d=im.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*22;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}g.putImageData(im,0,0);
  for(let i=0;i<40;i++){g.fillStyle=`rgba(120,80,30,${Math.random()*.05})`;g.beginPath();g.arc(Math.random()*w,Math.random()*h,Math.random()*w*.12,0,TAU);g.fill();}
  return c;}
function map(id,secs){
  const M=MAPS[id];if(!M)return;mapOn=true;mp.classList.add('on');cancelAnimationFrame(mapRaf);clearTimeout(mapHide);
  const w=mp.width,h=mp.height;if(!paper||paper.width!==w)paper=makePaper(w,h);
  const [x0,y0,x1,y1]=M.b,mid=(y0+y1)/2*Math.PI/180,sx=w/((x1-x0)*Math.cos(mid)),sy=h/(y1-y0),s=Math.min(sx,sy)*.92;
  const ox=w/2-((x0+x1)/2)*Math.cos(mid)*s,oy=h/2+((y0+y1)/2)*s;
  const pr=([lo,la])=>[ox+lo*Math.cos(mid)*s,oy-la*s],u=w/1920;
  const poly=(pts,fill,stroke,lw)=>{mx.beginPath();pts.forEach((p,i)=>{const [x,y]=pr(p);i?mx.lineTo(x,y):mx.moveTo(x,y);});if(fill){mx.closePath();mx.fillStyle=fill;mx.fill();}
    if(stroke){mx.strokeStyle=stroke;mx.lineWidth=lw*u;mx.stroke();}};
  const routes=M.multi||[M.r],lens=routes.map(r=>{let L=0;for(let i=1;i<r.length;i++){const a=pr(r[i-1]),b=pr(r[i]);L+=Math.hypot(b[0]-a[0],b[1]-a[1]);}return L;});
  const T0=performance.now(),DUR=7;
  function frame(){
    const t=(performance.now()-T0)/1000,p=ease(clamp((t-1.2)/DUR,0,1));
    mx.clearRect(0,0,w,h);mx.drawImage(paper,0,0);
    const sea='rgba(86,118,128,.42)';poly(MED,sea,'rgba(70,45,20,.7)',2);poly(GULF,sea,'rgba(70,45,20,.7)',2);poly(RED,sea,'rgba(70,45,20,.7)',2);
    poly(DEAD,sea,'rgba(70,45,20,.7)',1.5);poly(GALI,sea,'rgba(70,45,20,.7)',1.5);
    for(const r of [EUF,TIG,JOR])poly(r,null,'rgba(70,110,130,.75)',3);
    mx.font=`italic ${26*u}px Georgia,serif`;mx.fillStyle='rgba(70,45,20,.62)';mx.textAlign='center';
    for(const [k,v] of Object.entries(M.w||{})){const [x,y]=pr(v);mx.fillText(k,x,y);}
    routes.forEach((r,ri)=>{const L=lens[ri],target=L*p;let acc=0,last=pr(r[0]);
      mx.save();mx.strokeStyle=M.col;mx.lineWidth=6*u;mx.lineCap='round';mx.setLineDash([16*u,12*u]);mx.shadowColor='rgba(255,210,120,.8)';mx.shadowBlur=10*u;
      mx.beginPath();mx.moveTo(...last);
      for(let i=1;i<r.length&&acc<target;i++){const b=pr(r[i]),seg=Math.hypot(b[0]-last[0],b[1]-last[1]);
        if(acc+seg>target){const q=(target-acc)/seg;last=[last[0]+(b[0]-last[0])*q,last[1]+(b[1]-last[1])*q];mx.lineTo(...last);acc=target;break;}
        mx.lineTo(...b);acc+=seg;last=b;}
      mx.stroke();mx.restore();
      if(M.cam&&p>0&&p<1){mx.font=`${44*u}px serif`;mx.textAlign='center';mx.fillText('🐪',last[0],last[1]-14*u);}
      if(M.star&&p>=1){const tt=t-1.2-DUR,[bx,by]=pr(C.Belén);mx.save();mx.globalCompositeOperation='lighter';const a=clamp(tt,0,1);
        const g=mx.createRadialGradient(bx,by-95*u,0,bx,by-95*u,60*u);g.addColorStop(0,`rgba(255,250,220,${a})`);g.addColorStop(1,'rgba(255,200,100,0)');mx.fillStyle=g;mx.beginPath();mx.arc(bx,by-95*u,60*u,0,TAU);mx.fill();mx.restore();}
    });
    for(const n of M.c){const [x,y]=pr(C[n]);mx.fillStyle='#5a2d0c';mx.beginPath();mx.arc(x,y,7*u,0,TAU);mx.fill();mx.strokeStyle='#f6e2b3';mx.lineWidth=2*u;mx.stroke();
      mx.font=`bold ${30*u}px Georgia,serif`;mx.textAlign='left';mx.lineWidth=5*u;mx.strokeStyle='rgba(246,226,179,.85)';mx.strokeText(n,x+12*u,y-10*u);mx.fillStyle='#3b1d08';mx.fillText(n,x+12*u,y-10*u);}
    /* rosa de los vientos */
    const rx=w-150*u,ry=h-170*u;mx.save();mx.translate(rx,ry);mx.fillStyle='rgba(90,45,12,.75)';for(let i=0;i<4;i++){mx.rotate(Math.PI/2);mx.beginPath();mx.moveTo(0,-60*u);mx.lineTo(10*u,0);mx.lineTo(-10*u,0);mx.fill();}
    mx.font=`bold ${24*u}px Georgia,serif`;mx.textAlign='center';mx.fillText('N',0,-70*u);mx.restore();
    /* título */
    mx.save();mx.textAlign='center';mx.fillStyle='rgba(40,22,8,.78)';mx.fillRect(w*.2,h*.09,w*.6,h*.13);mx.strokeStyle='#d79a2b';mx.lineWidth=3*u;mx.strokeRect(w*.2+6*u,h*.09+6*u,w*.6-12*u,h*.13-12*u);
    mx.font=`${50*u}px Georgia,serif`;mx.fillStyle='#ffd98a';mx.fillText(M.t,w/2,h*.09+h*.065);mx.font=`italic ${26*u}px Georgia,serif`;mx.fillStyle='#f3e3c0';mx.fillText(M.st,w/2,h*.09+h*.108);mx.restore();
    const vg=mx.createRadialGradient(w/2,h/2,h*.35,w/2,h/2,w*.65);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');mx.fillStyle=vg;mx.fillRect(0,0,w,h);
    if(mapOn)mapRaf=requestAnimationFrame(frame);
  }
  frame();mapHide=setTimeout(hideMap,secs*1000);
}
function hideMap(){if(!mapOn)return;mapOn=false;clearTimeout(mapHide);mp.classList.remove('on');setTimeout(()=>{if(!mapOn)cancelAnimationFrame(mapRaf);},1600);}

function stop(){sound('');S={fx:[],star:null};P=[];hideMap();}
function pause(on){paused=on;if(amb){on?amb.pause():amb.play().catch(()=>{});}}

/* ---------- ⏺ Grabar el capítulo (para YouTube) ---------- */
let rec=null,chunks=[],recStream=null;
function ended(){if(rec&&rec.state==='recording')setTimeout(()=>rec&&rec.state==='recording'&&rec.stop(),22000);}
async function grabar(btn){
  if(rec&&rec.state==='recording'){rec.stop();return;}
  if(!navigator.mediaDevices?.getDisplayMedia||!window.MediaRecorder){alert('Para grabar usa Chrome o Edge en una computadora.');return;}
  alert('Se abrirá la ventana de Chrome para compartir.\n\n1. Elige «Esta pestaña».\n2. Activa «Compartir también el audio» (o el audio del sistema).\n3. Pon la ventana en pantalla completa (⛶) para la mejor calidad.\n\nEl capítulo empieza desde el inicio y la grabación se detiene sola al final.');
  try{recStream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:30,width:1920,height:1080},audio:{suppressLocalAudioPlayback:false},preferCurrentTab:true,selfBrowserSurface:'include',systemAudio:'include'});}
  catch(e){return;}
  const vt=recStream.getVideoTracks()[0];
  try{if(window.CropTarget&&vt.cropTo)await vt.cropTo(await CropTarget.fromElement(stage));}catch(e){}
  const types=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'],type=types.find(t=>MediaRecorder.isTypeSupported(t))||'';
  chunks=[];rec=new MediaRecorder(recStream,{mimeType:type,videoBitsPerSecond:8e6,audioBitsPerSecond:192e3});
  rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  rec.onstop=()=>{recStream.getTracks().forEach(t=>t.stop());btn.classList.remove('on');btn.textContent='⏺ Grabar';
    const blob=new Blob(chunks,{type:rec.mimeType||'video/webm'}),a=document.createElement('a'),ext=/mp4/.test(rec.mimeType)?'mp4':'webm';
    const cap=new URLSearchParams(location.search).get('cap')||'capitulo';
    a.href=URL.createObjectURL(blob);a.download=`el-poder-de-la-fe-${cap}.${ext}`;document.body.appendChild(a);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);rec=null;};
  vt.addEventListener('ended',()=>rec&&rec.state==='recording'&&rec.stop());
  btn.classList.add('on');btn.textContent='⏹ Detener';document.body.classList.add('grabando');
  window.FE_CTL?.restart();setTimeout(()=>rec.start(1000),400);
}
addEventListener('DOMContentLoaded',()=>{const ctl=$('ctl');if(!ctl)return;const b=document.createElement('button');b.id='bRec';b.textContent='⏺ Grabar';
  b.title='Grabar el capítulo completo y descargarlo para YouTube';b.onclick=()=>grabar(b);ctl.insertBefore(b,$('bFull'));});

window.FE_CINE={kb,scene,stop,pause,ended};
})();
