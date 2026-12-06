(() => {
'use strict';
/* «Regalos en los techos»: Santa vuela sobre 5 escenarios reales de la aldea y suelta regalos.
   Chimenea = 3 puntos (con racha de 3 se duplican), tejado = 1 punto. Casa dorada (⭐) = puntos ×2 y +3 segundos.
   Partidas de 60 segundos: cada 12 s cambia el escenario (pintado) y el trineo vuela más rápido.
   Las casas, el trineo y los regalos se dibujan una sola vez en lienzos aparte (sprites) para que vaya fluido en celulares. */
const $=s=>document.querySelector(s);
const canvas=$('#game-canvas');if(!canvas)return;
const ctx=canvas.getContext('2d'),W=600,H=900;
const scoreEl=$('#game-score'),timeEl=$('#game-time'),bestEl=$('#game-best'),startBtn=$('#game-start'),overlay=$('#game-overlay'),msgEl=$('#game-message'),soundBtn=$('#game-sound');
const GROUND=830,SLEIGH_X=150,SLEIGH_Y=215,GRAV=1500,DURATION=60,STAGE_T=12;
const BEST_KEY='aldea-game-best';
let best=0;try{best=Number(localStorage.getItem(BEST_KEY))||0;}catch{}
let state='idle',raf=0,last=0,time=DURATION,elapsed=0,score=0,streak=0,delivered=0,speed=180,houses=[],gifts=[],pops=[],parts=[],trail=[],snow=[],cooldown=0,bob=0,sound=true,audio=null,stage=0,stageFade=1,banner=0,shake=0,shareText='';
const rnd=(a,b)=>a+Math.random()*(b-a),pickOf=a=>a[Math.floor(Math.random()*a.length)];
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};

/* ---------- Escenarios reales ---------- */
const STAGES=[
  {name:'Aldea del Polo Norte',img:'assets/navidad/diseno-04.webp',sky:['#0b1838','#1d2f63'],tint:'#0a1430',hills:'#1b2a52',walls:['#b5342e','#8e2a25','#c9873a','#2f6b4f']},
  {name:'Lago de las auroras',img:'assets/navidad/diseno-02.webp',sky:['#061a2a','#0f3d4a'],tint:'#06202a',hills:'#123a44',walls:['#9b2f2b','#3d6f8c','#c2a45c','#6c3b6e']},
  {name:'Bosque de la luna',img:'assets/navidad/diseno-05.webp',sky:['#0a1230','#25386e'],tint:'#0b1534',hills:'#18264d',walls:['#7a4a2c','#a8452f','#4f6d3a','#8a6a3b']},
  {name:'Puerto nevado',img:'assets/navidad/diseno-08.webp',sky:['#0c1636','#2a3d6e'],tint:'#0d1838',hills:'#1d2c55',walls:['#c23a33','#3c5f9e','#e0b54a','#2d7a63']},
  {name:'Faro del norte',img:'assets/navidad/diseno-06.webp',sky:['#04121c','#0f3b3d'],tint:'#051a1f',hills:'#0f3236',walls:['#b8302c','#e8e2d0','#3f6f8f','#9a5a2e']}];
const bgCache=[];   // por escenario: lienzo 600×900 ya recortado, oscurecido abajo y con un leve desenfoque
function loadStage(i){
  const st=STAGES[i];if(st.img===null||st.loading)return;st.loading=true;
  const im=new Image();im.decoding='async';
  im.onload=()=>{const c=mk(W,H),g=c.getContext('2d'),s=Math.max(W/im.width,H/im.height)*1.08,w=im.width*s,h=im.height*s;
    try{g.filter='blur(1.2px) saturate(1.1)';}catch{}
    g.drawImage(im,(W-w)/2,Math.min(0,(H-h)*.35),w,h);g.filter='none';
    const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(0,0,0,.05)');gr.addColorStop(.45,'rgba(0,0,0,.12)');gr.addColorStop(.7,st.tint+'b0');gr.addColorStop(1,st.tint+'f2');
    g.fillStyle=gr;g.fillRect(0,0,W,H);bgCache[i]=c;};
  im.onerror=()=>{st.img=null;};im.src=st.img;
}
loadStage(0);
/* fondo de respaldo (si la imagen aún no llegó): cielo, estrellas y luna */
const stars=Array.from({length:80},()=>({x:Math.random()*W,y:Math.random()*560,r:Math.random()*1.6+.4,t:Math.random()*6}));
function skyFallback(st){
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,st.sky[0]);g.addColorStop(.7,st.sky[1]);g.addColorStop(1,st.tint);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  for(const s of stars){ctx.globalAlpha=.5+.5*Math.sin(s.t+=.02);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();}ctx.globalAlpha=1;
  const m=ctx.createRadialGradient(470,120,10,470,120,120);m.addColorStop(0,'rgba(255,246,214,.9)');m.addColorStop(.35,'rgba(255,246,214,.25)');m.addColorStop(1,'rgba(255,246,214,0)');ctx.fillStyle=m;ctx.fillRect(330,0,280,260);
  ctx.fillStyle='#fff6d6';ctx.beginPath();ctx.arc(470,120,40,0,7);ctx.fill();
}
function background(){
  const st=STAGES[stage],prev=STAGES[(stage+STAGES.length-1)%STAGES.length];
  const z=1.05+.03*Math.sin(elapsed*.15),dw=W*z,dh=H*z,ox=(W-dw)/2-Math.sin(elapsed*.1)*Math.min(8,(dw-W)/2),oy=(H-dh)/2;   // siempre algo más grande que el lienzo: nunca quedan bordes
  const paint=(i,s)=>{if(bgCache[i])ctx.drawImage(bgCache[i],ox,oy,dw,dh);else skyFallback(s);};
  if(stageFade<1&&state==='play'){paint((stage+STAGES.length-1)%STAGES.length,prev);ctx.globalAlpha=stageFade;paint(stage,st);ctx.globalAlpha=1;}else paint(stage,st);
}
/* colinas nevadas en dos capas, con pinos, que se mueven más lento que las casas (paralaje) */
const hillTrees=[];for(let i=0;i<14;i++)hillTrees.push({x:i*70+rnd(0,40),s:rnd(.6,1.1),layer:i%2});
let hillOff=0;
function hills(){
  const st=STAGES[stage];
  for(const [layer,base,amp,col,par] of [[0,690,26,st.hills,.25],[1,750,18,'#e9f1ff',.45]]){
    ctx.fillStyle=col;ctx.globalAlpha=layer?1:.85;ctx.beginPath();ctx.moveTo(0,H);
    for(let x=0;x<=W+20;x+=20)ctx.lineTo(x,base+Math.sin((x+hillOff*par)*.011+layer*2)*amp+Math.sin((x+hillOff*par)*.027)*amp*.35);
    ctx.lineTo(W,H);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
    if(layer===0)for(const t of hillTrees){const x=((t.x-hillOff*par)%(W+140)+W+140)%(W+140)-70,y=base+Math.sin((x+hillOff*par)*.011)*amp;tree(x,y+6,38*t.s,'#16324a');}
  }
  const g=ctx.createLinearGradient(0,GROUND-30,0,H);g.addColorStop(0,'#f4f8ff');g.addColorStop(1,'#cfdcf5');ctx.fillStyle=g;ctx.fillRect(0,GROUND,W,H-GROUND);
}
function tree(x,y,h,col){ctx.fillStyle=col;for(let k=0;k<3;k++){const w=h*(.62-k*.14),yy=y-k*h*.28;ctx.beginPath();ctx.moveTo(x-w/2,yy);ctx.lineTo(x,yy-h*.5);ctx.lineTo(x+w/2,yy);ctx.closePath();ctx.fill();}
  ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.moveTo(x-h*.12,y-h*.82);ctx.lineTo(x,y-h*1.06);ctx.lineTo(x+h*.12,y-h*.82);ctx.closePath();ctx.fill();}

/* ---------- Casas (sprite dibujado una vez por casa) ---------- */
function houseSprite(h){
  const pad=40,cw=Math.ceil(h.w+pad*2),ch=Math.ceil(h.h+h.roof+h.chimH+pad*2),c=mk(cw,ch),g=c.getContext('2d');
  const X=pad,base=ch-pad,top=base-h.h,roofTop=top-h.roof,cx=X+h.w/2;
  g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(cx,base+4,h.w*.62,10,0,0,7);g.fill();
  /* paredes con tablas o ladrillos */
  const wall=g.createLinearGradient(X,0,X+h.w,0);wall.addColorStop(0,shade(h.color,-.18));wall.addColorStop(.5,h.color);wall.addColorStop(1,shade(h.color,-.3));
  g.fillStyle=wall;g.fillRect(X,top,h.w,h.h);
  g.strokeStyle='rgba(0,0,0,.14)';g.lineWidth=1;
  if(h.brick){for(let y=top+10,r=0;y<base;y+=12,r++){g.beginPath();g.moveTo(X,y);g.lineTo(X+h.w,y);g.stroke();for(let x=X+(r%2?12:0);x<X+h.w;x+=24){g.beginPath();g.moveTo(x,y-12);g.lineTo(x,y);g.stroke();}}}
  else for(let x=X+14;x<X+h.w;x+=14){g.beginPath();g.moveTo(x,top);g.lineTo(x,base);g.stroke();}
  /* chimenea de piedra */
  const chx=X+(h.chimX-h.x),chBase=roofY(h,h.chimX+17)-GROUND+base,chTop=chBase-h.chimH;
  g.fillStyle='#5b4a46';g.fillRect(chx,chTop,34,h.chimH+14);
  g.fillStyle='rgba(0,0,0,.18)';for(let y=chTop+6;y<chBase;y+=10)for(let x=chx+((y/10|0)%2?0:8);x<chx+34;x+=16)g.fillRect(x,y,12,7);
  g.fillStyle='#f6f9ff';g.beginPath();g.roundRect?g.roundRect(chx-5,chTop-8,44,12,6):g.rect(chx-5,chTop-8,44,12);g.fill();
  g.fillStyle='#1b1212';g.fillRect(chx+5,chTop-3,24,4);
  /* tejado con nieve y carámbanos */
  const roof=g.createLinearGradient(0,roofTop,0,top);roof.addColorStop(0,shade(h.roofC,.12));roof.addColorStop(1,shade(h.roofC,-.2));
  g.fillStyle=roof;g.beginPath();g.moveTo(X-14,top+2);g.lineTo(cx,roofTop);g.lineTo(X+h.w+14,top+2);g.closePath();g.fill();
  g.strokeStyle='rgba(0,0,0,.12)';for(let k=1;k<5;k++){const t=k/5;g.beginPath();g.moveTo(X-14+(cx-X+14)*t,top+2-(top-roofTop)*t);g.lineTo(X+h.w+14-(X+h.w+14-cx)*t,top+2-(top-roofTop)*t);g.stroke();}
  g.fillStyle='#f8fbff';g.beginPath();g.moveTo(X-18,top+4);g.lineTo(cx,roofTop-8);g.lineTo(X+h.w+18,top+4);
  for(let x=X+h.w+18;x>X-18;x-=12){const y=top+4+(x>cx?0:0);g.quadraticCurveTo(x-6,y+10+Math.random()*4,x-12,y);}g.closePath();g.fill();
  g.fillStyle='rgba(200,225,255,.9)';for(let x=X-8;x<X+h.w+8;x+=rnd(9,16)){const l=rnd(5,16);g.beginPath();g.moveTo(x,top+8);g.lineTo(x+3,top+8+l);g.lineTo(x+6,top+8);g.fill();}
  /* ventanas con luz cálida y cortinas */
  const ww=Math.min(40,h.w*.2),wy=top+28;
  for(const fx of [.14,.66]){const wx=X+h.w*fx;
    const glow=g.createRadialGradient(wx+ww/2,wy+ww/2,2,wx+ww/2,wy+ww/2,ww*1.4);glow.addColorStop(0,'rgba(255,214,120,.55)');glow.addColorStop(1,'rgba(255,214,120,0)');g.fillStyle=glow;g.fillRect(wx-ww,wy-ww,ww*3,ww*3);
    const lg=g.createLinearGradient(0,wy,0,wy+ww);lg.addColorStop(0,'#ffe9a8');lg.addColorStop(1,'#f5a83a');g.fillStyle=lg;g.fillRect(wx,wy,ww,ww);
    g.fillStyle='rgba(160,30,40,.55)';g.beginPath();g.moveTo(wx,wy);g.quadraticCurveTo(wx+ww*.28,wy+ww*.5,wx+ww*.12,wy+ww);g.lineTo(wx,wy+ww);g.fill();g.beginPath();g.moveTo(wx+ww,wy);g.quadraticCurveTo(wx+ww*.72,wy+ww*.5,wx+ww*.88,wy+ww);g.lineTo(wx+ww,wy+ww);g.fill();
    g.strokeStyle='#3a2416';g.lineWidth=3;g.strokeRect(wx,wy,ww,ww);g.beginPath();g.moveTo(wx+ww/2,wy);g.lineTo(wx+ww/2,wy+ww);g.moveTo(wx,wy+ww/2);g.lineTo(wx+ww,wy+ww/2);g.stroke();
    g.fillStyle='#f8fbff';g.fillRect(wx-3,wy+ww,ww+6,5);}
  /* puerta, corona y farol */
  const dw=Math.max(30,h.w*.18),dx=cx-dw/2,dh=Math.min(70,h.h*.42);
  g.fillStyle='#4a2a18';g.beginPath();g.moveTo(dx,base);g.lineTo(dx,base-dh+dw/2);g.arc(cx,base-dh+dw/2,dw/2,Math.PI,0);g.lineTo(dx+dw,base);g.closePath();g.fill();
  g.fillStyle='#2e1a0e';g.fillRect(dx+dw*.46,base-dh+dw/2,2,dh-dw/2);g.fillStyle='#e7c06a';g.beginPath();g.arc(dx+dw*.78,base-dh*.45,2.5,0,7);g.fill();
  g.strokeStyle='#1f6b3a';g.lineWidth=6;g.beginPath();g.arc(cx,base-dh+dw*.55,dw*.26,0,7);g.stroke();g.fillStyle='#c4162a';g.beginPath();g.arc(cx,base-dh+dw*.55+dw*.26,4,0,7);g.fill();
  const lx=dx+dw+10;g.fillStyle='#222';g.fillRect(lx,base-dh+6,3,14);const lamp=g.createRadialGradient(lx+1,base-dh+24,1,lx+1,base-dh+24,22);lamp.addColorStop(0,'rgba(255,226,140,.95)');lamp.addColorStop(1,'rgba(255,226,140,0)');g.fillStyle=lamp;g.fillRect(lx-22,base-dh+2,46,46);
  g.fillStyle='#ffe08a';g.fillRect(lx-3,base-dh+18,9,11);
  /* guirnalda debajo del tejado (las luces se encienden aparte) */
  g.strokeStyle='#1f5a34';g.lineWidth=4;g.beginPath();g.moveTo(X-6,top+6);for(let x=X;x<=X+h.w+6;x+=16)g.quadraticCurveTo(x-8,top+16,x,top+6);g.stroke();
  /* nieve al pie */
  g.fillStyle='#f4f8ff';g.beginPath();g.ellipse(cx,base,h.w*.6,9,0,Math.PI,0);g.fill();
  h.sprite=c;h.sx=X;h.sBase=base;h.lightsAt=[];for(let x=X;x<=X+h.w;x+=16)h.lightsAt.push(x-X);
}
function shade(hex,p){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const t=p<0?0:255,a=Math.abs(p);r=Math.round((t-r)*a+r);g=Math.round((t-g)*a+g);b=Math.round((t-b)*a+b);return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);}
const ROOFS=['#7a2f2a','#3b4f7a','#5a3a2a','#2f5a44','#6b2f4a'];
function newHouse(x){
  const st=STAGES[stage],w=rnd(150,230),hh=rnd(150,260),roof=rnd(58,92),chimH=rnd(38,54);
  const h={x,w,h:hh,roof,chimH,color:pickOf(st.walls),roofC:pickOf(ROOFS),brick:Math.random()<.4,got:false,gold:Math.random()<.14&&elapsed>4,tw:Math.random()*6};
  h.chimX=x+w*rnd(.18,.62);houseSprite(h);return h;
}
function roofY(h,x){const top=GROUND-h.h,roofTop=top-h.roof,mid=h.x+h.w/2,half=h.w/2+12,d=Math.abs(x-mid)/half;return d>1?null:roofTop+(top-roofTop)*d;}
function drawHouse(h){
  ctx.drawImage(h.sprite,h.x-h.sx,GROUND-h.sBase);
  const top=GROUND-h.h;
  for(let i=0;i<h.lightsAt.length;i++){const on=.55+.45*Math.sin(h.tw+bob*2+i*1.7);ctx.globalAlpha=on;ctx.fillStyle=['#ff5a4f','#ffd84d','#5fd38a','#5fb3ff'][i%4];ctx.beginPath();ctx.arc(h.x+h.lightsAt[i],top+13,3.2,0,7);ctx.fill();}ctx.globalAlpha=1;
  const cTop=roofY(h,h.chimX+17)-h.chimH;
  if(h.gold&&!h.got){const y=cTop-70+Math.sin(bob*2)*6;const g=ctx.createRadialGradient(h.chimX+17,y,2,h.chimX+17,y,40);g.addColorStop(0,'rgba(255,220,90,.9)');g.addColorStop(1,'rgba(255,220,90,0)');ctx.fillStyle=g;ctx.fillRect(h.chimX-23,y-40,80,80);ctx.font='34px serif';ctx.textAlign='center';ctx.fillText('⭐',h.chimX+17,y+12);}
  if(!h.got){for(let i=0;i<4;i++){const k=(bob*.6+i/4)%1;ctx.globalAlpha=(1-k)*.5;ctx.fillStyle='#e8eef8';ctx.beginPath();ctx.arc(h.chimX+17+Math.sin(bob+i*2)*8+k*-30,cTop-14-k*70,6+k*14,0,7);ctx.fill();}ctx.globalAlpha=1;}
  else{ctx.globalAlpha=.85;ctx.font='30px serif';ctx.textAlign='center';ctx.fillText('🎁',h.x+h.w/2,top+h.h*.68);ctx.globalAlpha=1;}
}

/* ---------- Trineo y renos (sprite) ---------- */
const SL=mk(330,170);
(function sleighSprite(){
  const g=SL.getContext('2d');g.translate(120,110);
  /* riendas */
  g.strokeStyle='#d7b46a';g.lineWidth=2;g.beginPath();g.moveTo(36,-14);g.quadraticCurveTo(80,-30,112,-30);g.stroke();
  /* trineo con degradado y adornos dorados */
  const body=g.createLinearGradient(0,-28,0,18);body.addColorStop(0,'#e0283a');body.addColorStop(1,'#8e0f1e');
  g.fillStyle=body;g.beginPath();g.moveTo(-62,-26);g.lineTo(34,-22);g.quadraticCurveTo(54,-22,50,0);g.lineTo(44,16);g.lineTo(-52,16);g.quadraticCurveTo(-76,-6,-62,-26);g.fill();
  g.strokeStyle='#f1cf72';g.lineWidth=3;g.beginPath();g.moveTo(-58,-20);g.lineTo(32,-17);g.stroke();
  g.lineWidth=2;g.beginPath();g.arc(-10,-2,9,0,7);g.stroke();g.beginPath();g.moveTo(-34,-2);g.quadraticCurveTo(-22,-12,-14,-2);g.moveTo(-6,-2);g.quadraticCurveTo(6,-12,18,-2);g.stroke();
  g.strokeStyle='#e7c06a';g.lineWidth=4;g.beginPath();g.moveTo(-58,26);g.lineTo(52,26);g.quadraticCurveTo(72,26,66,8);g.moveTo(-40,16);g.lineTo(-40,26);g.moveTo(30,16);g.lineTo(30,26);g.stroke();
  /* saco de regalos */
  const sack=g.createRadialGradient(-56,-44,4,-50,-36,26);sack.addColorStop(0,'#9a6a3e');sack.addColorStop(1,'#5a3a1e');g.fillStyle=sack;g.beginPath();g.ellipse(-50,-38,22,20,-.2,0,7);g.fill();
  for(const [x,y,c] of [[-60,-58,'#2f8a5a'],[-46,-62,'#3c6fd0'],[-36,-54,'#e0b54a']]){g.fillStyle=c;g.fillRect(x-7,y-7,14,14);g.fillStyle='#fff3c4';g.fillRect(x-1.5,y-7,3,14);}
  /* Santa */
  const coat=g.createLinearGradient(-20,-60,10,-10);coat.addColorStop(0,'#e8303f');coat.addColorStop(1,'#a3121f');
  g.fillStyle=coat;g.beginPath();g.ellipse(-8,-36,22,24,0,0,7);g.fill();
  g.fillStyle='#fff';g.fillRect(-30,-30,44,6);g.fillStyle='#222';g.fillRect(-30,-24,44,5);g.fillStyle='#e7c06a';g.fillRect(-12,-25,8,7);
  g.fillStyle='#a3121f';g.beginPath();g.ellipse(14,-40,8,14,-.9,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(22,-32,5,0,7);g.fill();g.fillStyle='#3a2a1a';g.beginPath();g.arc(25,-30,4,0,7);g.fill();
  g.fillStyle='#f3c9a8';g.beginPath();g.arc(-4,-64,13,0,7);g.fill();
  g.fillStyle='#fff';g.beginPath();g.moveTo(-17,-62);g.quadraticCurveTo(-4,-30,9,-62);g.quadraticCurveTo(-4,-54,-17,-62);g.fill();
  g.beginPath();g.ellipse(-8,-58,7,4,0,0,7);g.ellipse(0,-58,7,4,0,0,7);g.fill();
  g.fillStyle='#e58a7a';g.beginPath();g.arc(-4,-62,3.5,0,7);g.fill();g.fillStyle='#222';g.fillRect(-10,-68,3,3);g.fillRect(0,-68,3,3);
  g.fillStyle='#d4202f';g.beginPath();g.moveTo(-18,-72);g.quadraticCurveTo(-6,-98,14,-88);g.lineTo(10,-72);g.closePath();g.fill();g.fillStyle='#fff';g.fillRect(-20,-76,32,7);g.beginPath();g.arc(15,-88,5,0,7);g.fill();
})();
function reindeer(x,y,ph,lead){
  ctx.save();ctx.translate(x,y);
  const leg=Math.sin(ph)*9;ctx.strokeStyle='#5a3a20';ctx.lineWidth=4;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-14,6);ctx.lineTo(-20-leg,24);ctx.moveTo(-8,6);ctx.lineTo(-4+leg,24);ctx.moveTo(12,6);ctx.lineTo(18+leg,22);ctx.moveTo(18,4);ctx.lineTo(24-leg,22);ctx.stroke();
  const b=ctx.createLinearGradient(0,-14,0,12);b.addColorStop(0,'#a8754a');b.addColorStop(1,'#6e4526');ctx.fillStyle=b;ctx.beginPath();ctx.ellipse(0,0,28,12,-.05,0,7);ctx.fill();
  ctx.fillStyle='#f1e2c8';ctx.beginPath();ctx.ellipse(4,6,14,5,0,0,7);ctx.fill();
  ctx.fillStyle='#8a5a34';ctx.beginPath();ctx.moveTo(18,-6);ctx.lineTo(28,-20);ctx.lineTo(34,-16);ctx.lineTo(26,-2);ctx.fill();
  ctx.beginPath();ctx.ellipse(34,-22,11,8,-.3,0,7);ctx.fill();ctx.fillStyle='#222';ctx.beginPath();ctx.arc(36,-25,1.8,0,7);ctx.fill();
  ctx.fillStyle='#3a2414';ctx.beginPath();ctx.arc(45,-19,3,0,7);ctx.fill();
  if(lead){const g=ctx.createRadialGradient(17,6,1,17,6,18);g.addColorStop(0,'rgba(255,222,120,.7)');g.addColorStop(1,'rgba(255,222,120,0)');ctx.fillStyle=g;ctx.fillRect(-1,-12,36,36);}   // el reno guía lleva una campana que brilla
  ctx.strokeStyle='#d9c08a';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(30,-28);ctx.lineTo(26,-44);ctx.lineTo(20,-48);ctx.moveTo(27,-38);ctx.lineTo(33,-44);ctx.moveTo(34,-29);ctx.lineTo(38,-44);ctx.lineTo(44,-48);ctx.stroke();
  ctx.fillStyle='#c4162a';ctx.fillRect(14,-8,6,12);ctx.fillStyle='#ffd84d';ctx.beginPath();ctx.arc(17,6,3,0,7);ctx.fill();
  ctx.restore();
}
function sleigh(){
  const y=SLEIGH_Y+Math.sin(bob)*8,x=SLEIGH_X;
  reindeer(x+180,y-34+Math.sin(bob+1)*3,bob*5,true);reindeer(x+118,y-26+Math.sin(bob+.5)*3,bob*5+1.4,false);
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(bob)*.03);ctx.drawImage(SL,-120,-110);ctx.restore();
}

/* ---------- Regalos y partículas ---------- */
const GIFT_C=[['#d9372b','#ffe08a'],['#2f8a5a','#fff3c4'],['#3c6fd0','#ffd84d'],['#8b4f8f','#ffe08a'],['#e0b54a','#c4162a']];
const giftSprites=GIFT_C.map(([b,r])=>{const c=mk(40,44),g=c.getContext('2d');g.translate(20,24);
  const gr=g.createLinearGradient(-13,-13,13,13);gr.addColorStop(0,shade(b,.2));gr.addColorStop(1,shade(b,-.25));g.fillStyle=gr;g.fillRect(-13,-12,26,24);
  g.fillStyle=r;g.fillRect(-3,-12,6,24);g.fillRect(-13,-3,26,6);g.beginPath();g.ellipse(-7,-15,7,4,-.5,0,7);g.ellipse(7,-15,7,4,.5,0,7);g.fill();
  g.fillStyle='rgba(255,255,255,.25)';g.fillRect(-13,-12,26,5);return c;});
function burst(x,y,col,n=22){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=rnd(80,320);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120,t:1,c:col,r:rnd(2,4.5)});}}
function pop(x,y,text,color){pops.push({x,y,text,color,t:1});}

/* ---------- Sonidos sintetizados (sin archivos) ---------- */
function beep(freq,dur,type='sine',vol=.08,when=0){
  if(!sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();const t=audio.currentTime+when,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+dur);}catch{}
}
const jingle=()=>{beep(880,.14,'triangle');beep(1175,.18,'triangle',.08,.09);beep(1568,.22,'triangle',.06,.18);};
const fanfare=()=>[523,659,784,1047].forEach((f,i)=>beep(f,.25,'triangle',.07,i*.11));

/* ---------- Juego ---------- */
for(let i=0;i<90;i++)snow.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*2.4+.6,v:rnd(25,80),d:Math.random()});
function reset(){
  time=DURATION;elapsed=0;score=0;streak=0;delivered=0;speed=180;gifts=[];pops=[];parts=[];trail=[];cooldown=0;stage=0;stageFade=1;banner=2.2;shake=0;hillOff=0;
  houses=[];let x=270;while(x<W+420){const h=newHouse(x);houses.push(h);x+=h.w+rnd(50,110);}
  updateHud();
}
function updateHud(){scoreEl.textContent=score;timeEl.textContent=Math.ceil(time);bestEl.textContent=best;}
function drop(){
  if(state!=='play'||cooldown>0)return;
  cooldown=.3;gifts.push({x:SLEIGH_X-30,y:SLEIGH_Y-20+Math.sin(bob)*8,vy:40,vx:-speed*.08,s:Math.floor(Math.random()*giftSprites.length),rot:0});beep(520,.06,'square',.035);
}
function land(g){
  for(const h of houses){
    if(g.x<h.x-14||g.x>h.x+h.w+14)continue;
    const cTop=roofY(h,h.chimX+17)-h.chimH;
    if(g.x>h.chimX-8&&g.x<h.chimX+42&&g.y>=cTop-6&&g.y<cTop+36){
      if(h.got){pop(g.x,cTop,'Ya tiene regalo','#ffe7b0');streak=0;return true;}
      streak++;let pts=3*(streak>=3?2:1);if(h.gold){pts*=2;time=Math.min(DURATION,time+3);}
      score+=pts;delivered++;h.got=true;shake=.18;
      pop(h.chimX+17,cTop-14,h.gold?`⭐ +${pts} · +3 s`:streak>=3?`¡Racha! +${pts}`:`¡Chimenea! +${pts}`,'#ffd84d');burst(h.chimX+17,cTop,h.gold?'#ffd84d':'#fff1b0',h.gold?40:24);
      if(h.gold)fanfare();else jingle();return true;
    }
    const ry=roofY(h,g.x);
    if(ry!==null&&g.y>=ry-4){
      if(h.got){pop(g.x,ry,'Ya tiene regalo','#ffe7b0');streak=0;return true;}
      const pts=h.gold?2:1;score+=pts;delivered++;h.got=true;streak=0;pop(g.x,ry-12,'+'+pts,'#ffffff');burst(g.x,ry,'#ffffff',10);beep(660,.1,'triangle');return true;
    }
  }
  if(g.y>=GROUND-8){streak=0;pop(g.x,GROUND-24,'¡Ups!','#9fd3ff');burst(g.x,GROUND-6,'#e9f1ff',12);beep(200,.15,'sawtooth',.03);return true;}
  return false;
}
function update(dt){
  time-=dt;elapsed+=dt;if(time<=0){time=0;end();return;}
  const ns=Math.min(STAGES.length-1,Math.floor(elapsed/STAGE_T));
  if(ns!==stage){stage=ns;stageFade=0;banner=2.4;loadStage(Math.min(STAGES.length-1,stage+1));fanfare();}
  if(elapsed>STAGE_T*.5)loadStage(Math.min(STAGES.length-1,stage+1));   // precarga el siguiente escenario
  stageFade=Math.min(1,stageFade+dt/1.4);banner=Math.max(0,banner-dt);shake=Math.max(0,shake-dt);
  speed=180+elapsed*3.4;bob+=dt*3;cooldown=Math.max(0,cooldown-dt);hillOff+=speed*dt;
  for(const h of houses){h.x-=speed*dt;h.chimX-=speed*dt;}
  if(houses.length&&houses[0].x+houses[0].w<-60)houses.shift();
  const lastH=houses[houses.length-1];if(!lastH||lastH.x+lastH.w<W+80){const nx=(lastH?lastH.x+lastH.w:W)+rnd(50,120);houses.push(newHouse(nx));}
  gifts=gifts.filter(g=>{g.vy+=GRAV*dt;g.y+=g.vy*dt;g.x+=g.vx*dt;g.rot+=dt*5;return !land(g);});
  pops=pops.filter(p=>(p.t-=dt*1.1)>0);
  parts=parts.filter(p=>{p.vy+=600*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return (p.t-=dt*1.4)>0;});
  if(Math.random()<.7)trail.push({x:SLEIGH_X-60+rnd(-6,6),y:SLEIGH_Y+12+Math.sin(bob)*8+rnd(-8,8),t:1,r:rnd(1.5,3.5)});
  trail=trail.filter(p=>{p.x-=speed*dt*.9;p.y+=10*dt;return (p.t-=dt*1.2)>0;});
  for(const s of snow){s.y+=s.v*dt;s.x-=speed*dt*(.08+s.d*.18);if(s.y>H){s.y=-5;s.x=Math.random()*W;}if(s.x<0)s.x+=W;}
  updateHud();
}
function draw(){
  ctx.save();if(shake>0)ctx.translate(rnd(-3,3)*shake*5,rnd(-3,3)*shake*5);
  background();hills();
  for(const h of houses)drawHouse(h);
  for(const p of trail){ctx.globalAlpha=p.t*.9;ctx.fillStyle=p.t>.5?'#fff6c8':'#ffd84d';ctx.beginPath();ctx.arc(p.x,p.y,p.r*p.t,0,7);ctx.fill();}ctx.globalAlpha=1;
  sleigh();
  for(const g of gifts){ctx.save();ctx.translate(g.x,g.y);ctx.rotate(Math.sin(g.rot)*.35);ctx.drawImage(giftSprites[g.s],-20,-24);ctx.restore();}
  for(const p of parts){ctx.globalAlpha=Math.max(0,p.t);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();}ctx.globalAlpha=1;
  ctx.fillStyle='#fff';for(const s of snow){ctx.globalAlpha=.5+s.d*.45;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();}ctx.globalAlpha=1;
  ctx.restore();
  /* textos */
  ctx.textAlign='center';ctx.lineJoin='round';
  for(const p of pops){ctx.globalAlpha=Math.max(0,p.t);ctx.font='800 30px "DM Sans",sans-serif';ctx.fillStyle=p.color;ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=5;const y=p.y-(1-p.t)*55;ctx.strokeText(p.text,p.x,y);ctx.fillText(p.text,p.x,y);}ctx.globalAlpha=1;
  if(state==='play'||state==='paused'){
    ctx.font='700 18px "DM Sans",sans-serif';const label=`🎄 ${stage+1}/${STAGES.length} · ${STAGES[stage].name}`;const tw=ctx.measureText(label).width+28;
    ctx.fillStyle='rgba(10,16,40,.55)';rr(W/2-tw/2,72,tw,32,16);ctx.fill();ctx.fillStyle='#fff3c4';ctx.fillText(label,W/2,94);
    if(streak>=2){ctx.font='800 22px "DM Sans",sans-serif';ctx.fillStyle='#ffd84d';ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=4;ctx.strokeText(`🔥 Racha ×${streak}`,W/2,134);ctx.fillText(`🔥 Racha ×${streak}`,W/2,134);}
  }
  if(banner>0&&state==='play'){const a=Math.min(1,banner*1.5,(2.4-banner)*3+.2);ctx.globalAlpha=a;
    ctx.fillStyle='rgba(10,16,40,.72)';rr(70,360,W-140,120,24);ctx.fill();ctx.strokeStyle='#ffd84d';ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle='#ffd84d';ctx.font='800 20px "DM Sans",sans-serif';ctx.fillText(`ESCENARIO ${stage+1} DE ${STAGES.length}`,W/2,400);
    ctx.fillStyle='#fff';ctx.font='700 40px "Cormorant Garamond",Georgia,serif';ctx.fillText(STAGES[stage].name,W/2,450);ctx.globalAlpha=1;}
}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function loop(t){
  const dt=Math.min(.05,(t-last)/1000||0);last=t;
  if(state==='play')update(dt);
  draw();
  if(state==='play')raf=requestAnimationFrame(loop);
}
function start(){
  reset();state='play';overlay.hidden=true;last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);canvas.focus({preventScroll:true});loadStage(1);
}
function end(){
  state='over';cancelAnimationFrame(raf);
  const record=score>best;if(record){best=score;try{localStorage.setItem(BEST_KEY,String(best));}catch{}}
  updateHud();draw();if(record)fanfare();
  const who=($('#game-name')?.value||'').trim(),starsN=score>=70?3:score>=40?2:score>=15?1:0;
  msgEl.innerHTML=`<strong>${record?'¡Nuevo récord! 🏆':'¡Tiempo!'}</strong><span class="game-stars" aria-label="${starsN} de 3 estrellas">${'⭐'.repeat(starsN)}${'☆'.repeat(3-starsN)}</span><span>${who?who+', entregaste':'Entregaste'} ${delivered} regalo${delivered===1?'':'s'} y sumaste ${score} punto${score===1?'':'s'}. Llegaste al escenario «${STAGES[stage].name}».</span>`;
  startBtn.textContent='Jugar otra vez';overlay.hidden=false;
  window.dispatchEvent(new CustomEvent('aldea:game-over',{detail:{score,delivered}}));
  shareText=`🎅🎁 ${who?who+' entregó':'Entregué'} ${delivered} regalos con Santa y sumó ${score} puntos en La aldea de Santa. ¿Puedes superarlo? #cubas.ai #laaldeadesanta`;
}
function pause(){if(state==='play'){state='paused';cancelAnimationFrame(raf);draw();overlay.hidden=false;msgEl.innerHTML='<strong>Pausa</strong><span>Toca «Seguir jugando» para continuar.</span>';startBtn.textContent='Seguir jugando';}}
function resume(){state='play';overlay.hidden=true;last=performance.now();raf=requestAnimationFrame(loop);}

startBtn.addEventListener('click',()=>{if(state==='paused')resume();else start();});
canvas.addEventListener('pointerdown',e=>{e.preventDefault();drop();});
canvas.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'||e.key==='ArrowDown'){e.preventDefault();drop();}});
document.addEventListener('keydown',e=>{if(document.body.dataset.page!=='juego-santa'||state!=='play')return;if(e.target.closest('input,textarea,select'))return;if(e.key===' '){e.preventDefault();drop();}});
soundBtn.addEventListener('click',()=>{sound=!sound;soundBtn.textContent=sound?'🔊 Sonido':'🔇 Sin sonido';soundBtn.setAttribute('aria-pressed',String(sound));});
$('#game-share')?.addEventListener('click',async()=>{
  const text=shareText||'🎅🎁 Juega gratis a entregar regalos con Santa en La aldea de Santa #cubas.ai #laaldeadesanta';const url=location.origin+location.pathname+'#juego-santa';
  if(navigator.share){try{await navigator.share({title:'Regalos en los techos',text,url});return;}catch(err){if(err.name==='AbortError')return;}}
  window.open(`https://wa.me/?text=${encodeURIComponent(text+' '+url)}`,'_blank','noopener');
});
window.addEventListener('aldea:navigate',e=>{if(e.detail.page!=='juego-santa')pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
reset();draw();
/* cuando llega la imagen del primer escenario, se redibuja la portada */
const wait=setInterval(()=>{if(bgCache[0]||STAGES[0].img===null){clearInterval(wait);if(state!=='play')draw();}},200);setTimeout(()=>clearInterval(wait),15000);
})();
