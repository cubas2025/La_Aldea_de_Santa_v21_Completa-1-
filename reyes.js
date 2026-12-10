(() => {
'use strict';
/* «👑 Regalos de los Reyes»: programa del en vivo para la temporada del 26 de diciembre al 6 de enero.
   Escena de noche en el desierto con la estrella de Belén y los tres Reyes Magos (dibujados aquí, en SVG,
   para que se vean igual en OBS, TikTok y celulares).
   - Cada 15 s un Rey da un paso al frente, abre su cofre y anuncia un regalo para un niño de la Lista de los buenos;
     el nombre se escribe con polvo de estrellas. Los nombres enviados al aire desde /admin pasan primero.
   - Cada 3 minutos (30 s): una curiosidad sobre los Reyes o la cuenta regresiva a la noche de Reyes.
   - Todo va con el reloj: todas las pantallas ven el mismo Rey y el mismo nombre al mismo tiempo.
   Lo usa yt-live.js (en-vivo-youtube.html y en-vivo-vertical.html) con el modo «reyes». */
const SLOT=15,CYCLE=12,NAMES_PER=10,SPEAK_AT=.5,FADE_AT=13.6;
const REYES=[
  {nombre:'Melchor',regalo:'oro',pitch:.8,skin:'#f3c9a5',beard:'#f4f1ea',robe:'#d4a72c',robe2:'#a87d12',cape:'#1f6b45',crown:'alta',chest:'#c9a227'},
  {nombre:'Gaspar',regalo:'incienso',pitch:1.02,skin:'#eebd96',beard:'#8a5a2b',robe:'#2e5fa8',robe2:'#1d3f78',cape:'#b3202f',crown:'picos',chest:'#8b5a2b'},
  {nombre:'Baltasar',regalo:'mirra',pitch:.72,skin:'#7a4a2a',beard:'#24160d',robe:'#6d2e8f',robe2:'#4a1d63',cape:'#e08a1e',crown:'turbante',chest:'#5a3a6e'}
];
const FRASES=[
  k=>`¡${k} trae un regalo muy especial para...`,
  k=>`Esta noche, ${k} deja un regalo para...`,
  k=>`¡Miren! ${k} tiene un regalo para...`,
  k=>`Siguiendo la estrella, ${k} llegó con un regalo para...`,
  k=>`${k} abre su cofre y saca un regalo para...`,
  k=>`De muy lejos, ${k} viene con un regalo para...`
];
const CURIOSIDADES=[
  'Según la tradición, los Reyes Magos siguieron una estrella brillante desde Oriente hasta Belén para conocer al Niño Jesús.',
  'Melchor llevó oro, Gaspar llevó incienso y Baltasar llevó mirra: tres regalos para el Niño.',
  'El Evangelio de Mateo cuenta que unos magos de Oriente visitaron al Niño. Los nombres Melchor, Gaspar y Baltasar llegaron siglos después, por la tradición.',
  'En muchos países, la noche del 5 de enero los niños dejan sus zapatos junto a la puerta para que los Reyes dejen allí sus regalos.',
  'En Puerto Rico, la víspera de Reyes los niños llenan cajitas con hierba para los camellos, que llegan cansados después del largo viaje.',
  'En el Perú, el 6 de enero se celebra la Bajada de Reyes: muchas familias desarman el nacimiento y comparten chocolate caliente y panetón.',
  'En México se comparte la Rosca de Reyes. Quien encuentra el muñequito escondido invita los tamales el 2 de febrero, Día de la Candelaria.',
  'En España, la tarde del 5 de enero hay cabalgatas: desfiles donde los Reyes saludan a los niños y lanzan caramelos.'
];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');

/* ---------- Dibujos ---------- */
function crownSVG(k){
  if(k.crown==='turbante')return `<path d="M64 70c4-30 68-30 72 0z" fill="#f2e6c9" stroke="#c9b48a" stroke-width="2"/><path d="M66 68c20-8 48-8 68 0" fill="none" stroke="#e08a1e" stroke-width="7"/>
    <path d="M70 66l6-26 10 18 14-28 14 28 10-18 6 26z" fill="#ffcf3f" stroke="#a87d12" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="56" r="6" fill="#d7263d"/><path d="M100 30v-10" stroke="#fff" stroke-width="3"/><circle cx="100" cy="18" r="4" fill="#fff"/>`;
  if(k.crown==='alta')return `<path d="M66 70l-4-42 18 18 20-30 20 30 18-18-4 42z" fill="#ffcf3f" stroke="#a87d12" stroke-width="2.5" stroke-linejoin="round"/><rect x="64" y="62" width="72" height="11" rx="3" fill="#e6b325" stroke="#a87d12" stroke-width="2"/>
    <circle cx="100" cy="46" r="6" fill="#1f8a4c"/><circle cx="80" cy="56" r="4" fill="#d7263d"/><circle cx="120" cy="56" r="4" fill="#2e5fa8"/><circle cx="100" cy="16" r="4.5" fill="#fff6c8"/>`;
  return `<path d="M66 70l2-30 12 14 10-20 10 20 10-20 10 20 12-14 2 30z" fill="#ffcf3f" stroke="#a87d12" stroke-width="2.5" stroke-linejoin="round"/><rect x="64" y="63" width="72" height="10" rx="3" fill="#e6b325" stroke="#a87d12" stroke-width="2"/>
    <circle cx="90" cy="56" r="4" fill="#d7263d"/><circle cx="110" cy="56" r="4" fill="#1f8a4c"/><circle cx="100" cy="62" r="3.5" fill="#fff"/>`;
}
function kingSVG(k,i){
  return `<svg viewBox="0 0 200 320" aria-hidden="true"><defs><linearGradient id="rr${i}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${k.robe}"/><stop offset="1" stop-color="${k.robe2}"/></linearGradient></defs>
  <ellipse cx="100" cy="308" rx="70" ry="10" fill="#0006"/>
  <path d="M58 118c-26 40-34 120-38 186h160c-4-66-12-146-38-186z" fill="${k.cape}"/>
  <path d="M70 116c-14 50-22 120-24 188h108c-2-68-10-138-24-188z" fill="url(#rr${i})"/>
  <path d="M100 120v184" stroke="#ffcf3f" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" opacity=".8"/>
  <path d="M60 210c20 8 60 8 80 0" stroke="#ffcf3f" stroke-width="6" fill="none"/>
  <g class="rk-arms"><path d="M70 130c-12 30-10 56 4 68M130 130c12 30 10 56-4 68" stroke="${k.robe2}" stroke-width="20" stroke-linecap="round" fill="none"/>
    <circle cx="76" cy="198" r="9" fill="${k.skin}"/><circle cx="124" cy="198" r="9" fill="${k.skin}"/></g>
  <g class="rk-chest"><rect x="68" y="176" width="64" height="40" rx="6" fill="${k.chest}" stroke="#ffcf3f" stroke-width="3"/><rect x="96" y="186" width="8" height="12" rx="2" fill="#ffcf3f"/>
    <g class="rk-glow"><ellipse cx="100" cy="176" rx="30" ry="8" fill="#fff3b0"/><path d="M84 174l-10-34M100 172v-42M116 174l10-34" stroke="#ffe680" stroke-width="5" stroke-linecap="round"/></g>
    <g class="rk-lid"><path d="M66 178c0-18 68-18 68 0z" fill="${k.chest}" stroke="#ffcf3f" stroke-width="3"/></g></g>
  <circle cx="100" cy="88" r="32" fill="${k.skin}"/>
  <path d="M68 92c0 44 22 58 32 58s32-14 32-58c-8 12-20 16-32 16s-24-4-32-16z" fill="${k.beard}"/>
  <path d="M86 108c8 5 20 5 28 0" stroke="${k.beard==='#f4f1ea'?'#d8d2c4':'#0004'}" stroke-width="4" fill="none" stroke-linecap="round"/>
  <circle cx="88" cy="86" r="3.6" fill="#2a1a10"/><circle cx="112" cy="86" r="3.6" fill="#2a1a10"/><circle cx="89.2" cy="84.8" r="1.1" fill="#fff"/><circle cx="113.2" cy="84.8" r="1.1" fill="#fff"/>
  <path d="M92 101c5 4 11 4 16 0" stroke="#7a2a20" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="80" cy="97" r="5" fill="#e88a7a" opacity=".35"/><circle cx="120" cy="97" r="5" fill="#e88a7a" opacity=".35"/>
  ${crownSVG(k)}</svg>`;
}
const CAMELLO=`<svg viewBox="0 0 120 70" aria-hidden="true"><path fill="currentColor" d="M8 30c4-8 12-10 16-6l4 4c6-12 16-16 22-8 4-10 16-12 22-2 4 6 6 10 12 10 6 0 6-12 12-14 6-2 10 2 12 4l6 2-2 3-6-1c-4 2-6 8-8 12-2 6-6 8-10 10l2 22h-4l-3-18-4 18h-4l1-20c-12 2-26 2-36-2l-3 22h-4l-1-20-4 20h-4l2-24c-6-4-10-12-12-18z"/></svg>`;

/* ---------- Fecha de los Reyes (hora de Perú) ---------- */
const OFF=-5*3600000;
function reyesInfo(now=Date.now()){
  const d=new Date(now+OFF),y=d.getUTCFullYear(),mo=d.getUTCMonth()+1,day=d.getUTCDate();
  if(mo===1&&day===6)return {today:true};
  const ty=mo===1&&day<6?y:y+1,target=Date.UTC(ty,0,6)-OFF,ms=Math.max(0,target-now);
  return {today:false,days:Math.floor(ms/86400000),h:Math.floor(ms/3600000)%24,m:Math.floor(ms/60000)%60,s:Math.floor(ms/1000)%60,eve:mo===1&&day===5};
}
function countdownSpeech(){
  const r=reyesInfo();
  if(r.today)return '¡Hoy es Día de Reyes! Melchor, Gaspar y Baltasar ya pasaron por todas las casas. ¡Feliz Día de Reyes a todas las familias!';
  if(r.eve)return '¡Esta noche llegan los Reyes Magos! No olviden dejar sus zapatos junto a la puerta, y un poquito de agua y hierba para los camellos.';
  const dd=r.days+(r.h||r.m?1:0);
  return `¡Faltan ${dd===1?'un día':dd+' días'} para la noche de Reyes! Melchor, Gaspar y Baltasar ya vienen en camino, siguiendo la estrella.`;
}
const INVITA='¿Quieres escuchar tu nombre? Los Reyes leen la Lista de los buenos de La aldea mágica. ¡Comparte el en vivo con tu familia y acompáñanos hasta el 6 de enero!';

/* ---------- Programa ---------- */
function create({host,vertical=false,say=()=>Promise.resolve(),chime=()=>{}}={}){
  const W=vertical?1080:1920,H=vertical?1920:1080;
  const L=vertical?{scale:1,x:0,y:0,nameY:560,size:200,maxWidth:930}:{scale:1.25,x:285,y:-60,nameY:385,size:165,maxWidth:1000};
  let root=null,cv=null,ctx=null,raf=0,running=false,names=[],slotNow=-1,spoken=-1,opened=-1,cur=null,clockT=0;
  const queue=[];   // nombres enviados al aire desde /admin: pasan primero
  const onAir=e=>{const n=String(e.detail?.name||'').trim();if(n&&!queue.includes(n))queue.push(n);};
  async function loadNames(){
    try{const l=await window.ALDEA_LIVE_NAMES?.loadList?.();names=(l||[]).map(x=>x.name).filter(Boolean);}catch{names=[];}
    if(!names.length)names=['Sofía','Mateo','Valentina','Santiago','Camila','Thiago','Luciana','Gael','Mía','Liam'];
  }
  function build(){
    root=document.createElement('div');root.className='ys-reyes'+(vertical?' v':'');
    root.innerHTML=`<div class="rk-sky"></div><div class="rk-stars"></div>
      <div class="rk-star"><i></i><b></b></div>
      <svg class="rk-dunes" viewBox="0 0 1920 420" preserveAspectRatio="none" aria-hidden="true"><path d="M0 170C260 90 520 120 760 170s520 60 760-20 300-40 400 0V420H0z" fill="#3b2a52"/><path d="M0 250c300-70 600-40 900 10s620 40 1020-40V420H0z" fill="#5a3b4f"/><path d="M0 330c360-50 760-30 1100 10s560 20 820-20V420H0z" fill="#7a4e3c"/></svg>
      <div class="rk-caravan">${CAMELLO}${CAMELLO}${CAMELLO}</div>
      <div class="rk-head"><span class="rk-chip">👑 Regalos de los Reyes</span><p class="rk-who"></p></div>
      <canvas class="rk-name" width="${W}" height="${H}" aria-hidden="true"></canvas>
      <p class="rk-sub"></p>
      <div class="rk-kings">${REYES.map((k,i)=>`<figure class="rk-king" data-i="${i}">${kingSVG(k,i)}<figcaption>${k.nombre}<small>${k.regalo}</small></figcaption></figure>`).join('')}</div>
      <div class="rk-count"><small>👑 Noche de Reyes</small><b></b></div>
      <div class="rk-card" hidden><span class="rk-chip"></span><p></p></div>`;
    host.append(root);cv=root.querySelector('.rk-name');ctx=cv.getContext('2d');
  }
  function pick(n){return names.length?names[((n*7+3)%names.length+names.length)%names.length]:'';}
  function plan(slot){
    const c=Math.floor(slot/CYCLE),k=((slot%CYCLE)+CYCLE)%CYCLE;
    if(k>=NAMES_PER){const curio=c%2===0,txt=curio?CURIOSIDADES[(c/2|0)%CURIOSIDADES.length]:countdownSpeech()+' '+INVITA;
      return {kind:'card',first:k===NAMES_PER,chip:curio?'✨ ¿Sabías que…?':'⏳ Cuenta regresiva de los Reyes',text:txt};}
    const n=c*NAMES_PER+k,king=REYES[n%3],intro=FRASES[(n*5+1)%FRASES.length](king.nombre);
    const name=queue.length?queue.shift():pick(n);
    const words=intro.split(/\s+/).length;
    return {kind:'name',king,ki:n%3,intro,name,revealAt:SPEAK_AT+words*.36+.5};
  }
  function enter(slot){
    const p=plan(slot);
    if(p.kind==='card'&&!p.first&&cur?.kind==='card'){cur={...cur,cont:true};return;}   // la tarjeta dura dos turnos (30 s)
    cur=p;spoken=-1;opened=-1;
    const kings=[...root.querySelectorAll('.rk-king')],card=root.querySelector('.rk-card');
    kings.forEach((el,i)=>{el.classList.remove('on','open');el.classList.toggle('dim',p.kind==='name'&&i!==p.ki);});
    root.classList.toggle('all',p.kind==='card');
    if(p.kind==='name'){kings[p.ki].classList.add('on');card.hidden=true;card.classList.remove('in');
      root.querySelector('.rk-who').textContent=`${p.king.nombre} · trae ${p.king.regalo}`;root.querySelector('.rk-sub').textContent='';}
    else{root.querySelector('.rk-who').textContent='Melchor, Gaspar y Baltasar';
      card.querySelector('.rk-chip').textContent=p.chip;card.querySelector('p').textContent=p.text;card.hidden=false;card.classList.remove('in');void card.offsetWidth;card.classList.add('in');}
  }
  function frame(){
    if(!running)return;raf=requestAnimationFrame(frame);
    const now=Date.now(),slot=Math.floor(now/1000/SLOT),t=(now/1000)%SLOT;
    if(slot!==slotNow){slotNow=slot;enter(slot);}
    const p=cur;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);
    if(!p)return;
    if(p.kind==='card'){if(!p.cont&&spoken!==slot&&t>=SPEAK_AT&&t<SPEAK_AT+2){spoken=slot;say(p.text,.95);}return;}
    if(spoken!==slot&&t>=SPEAK_AT&&t<SPEAK_AT+2){spoken=slot;say(`${p.intro} ${p.name}.`,p.king.pitch);}
    if(opened!==slot&&t>=p.revealAt){opened=slot;root.querySelector(`.rk-king[data-i="${p.ki}"]`)?.classList.add('open');chime();
      root.querySelector('.rk-sub').textContent='🎁 ¡Feliz Día de Reyes!';}
    const fade=t>FADE_AT?Math.max(0,1-(t-FADE_AT)/(SLOT-FADE_AT)):1;
    if(fade<1)root.querySelector('.rk-sub').textContent=t>FADE_AT+.6?'':root.querySelector('.rk-sub').textContent;
    const sd=window.SANTA_STARDUST;if(!sd)return;
    ctx.setTransform(L.scale,0,0,L.scale,L.x,L.y);ctx.globalAlpha=fade;
    sd.draw(ctx,p.name,t,p.revealAt,1.6,{size:L.size,maxWidth:L.maxWidth,y:L.nameY});ctx.globalAlpha=1;
  }
  function clock(){
    const b=root?.querySelector('.rk-count b');if(!b)return;const r=reyesInfo();
    b.textContent=r.today?'¡Hoy es Día de Reyes!':`${r.days} ${r.days===1?'día':'días'} · ${p2(r.h)}:${p2(r.m)}:${p2(r.s)}`;
  }
  return {
    async start(){if(running)return;running=true;build();clock();clockT=setInterval(clock,1000);addEventListener('aldea:on-air',onAir);
      await loadNames();if(!running)return;slotNow=-1;raf=requestAnimationFrame(frame);},
    stop(){running=false;cancelAnimationFrame(raf);clearInterval(clockT);removeEventListener('aldea:on-air',onAir);root?.remove();root=null;cur=null;queue.length=0;},
    get running(){return running;}
  };
}
window.ALDEA_REYES={create,reyesInfo,countdownSpeech};
})();
