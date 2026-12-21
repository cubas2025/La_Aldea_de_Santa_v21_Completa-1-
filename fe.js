/* El Poder de la Fe · en vivo de «La Gran Historia» (la Biblia de Génesis a Apocalipsis).
   Lee fe/<capítulo>.json (lo genera herramientas/fe_build.py desde fe/guiones/<capítulo>.txt) y lo narra
   con la voz del dispositivo: subtítulos que se pintan, fondo por escena, música bajita y efectos.
   Mientras está en revisión, solo el creador puede verlo. ?v=1 vertical · ?obs=1 sin controles · ?cap=t1c01 */
(()=>{
const $=id=>document.getElementById(id);
const Q=new URLSearchParams(location.search);
/* Capítulos listos (el último es el que se abre por defecto) */
const CAPS=[['t1c01','1 · Antes de todo'],['t1c02','2 · El jardín'],['t1c03','3 · Al este del Edén'],['mb01','⭐ Misterios de la Biblia · La estrella de Belén']];
const CAP_DEF='t1c03';
const CID=(Q.get('cap')||CAP_DEF).replace(/[^a-z0-9]/gi,'');
if(Q.get('v')==='1')document.body.classList.add('vert');
if(Q.has('obs'))document.body.classList.add('obs');
const ANDROID=/Android/i.test(navigator.userAgent);
const WPM=145, GAP=.8, GAPB=1.3;
const durOf=p=>p.split(/\s+/).length/WPM*60;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=s=>{s=Math.max(0,Math.round(s));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
let D=null,flat=[],idx=0,gen=0,paused=false,voice=null,showNote=false,started=false,total=0,starts=[];

/* ---------- datos ---------- */
async function load(){
  const r=await fetch(`fe/${CID}.json?v=${Date.now()>>16}`);if(!r.ok)throw new Error('No se encontró el capítulo.');
  D=await r.json();let n=0;
  D.secciones.forEach((s,si)=>s.bloques.forEach((b,bi)=>{n++;b.p.forEach((p,pi)=>flat.push({si,bi,n,p,img:b.img,tono:b.tono,
    first:pi===0,last:pi===b.p.length-1,secFirst:bi===0&&pi===0}));}));
  let t=0;flat.forEach(f=>{starts.push(t);t+=durOf(f.p)+(f.last?GAPB:GAP);});total=t;
  $('serie').textContent=`${D.serie} · T${D.temporada} · Cap. ${D.capitulo}`;
  $('parts').innerHTML=D.secciones.map((s,i)=>`<option value="${i}">${esc(s.ts)} · ${esc(s.titulo)}</option>`).join('');
  $('dGuion').href=D.descargas.guion;$('dVoz').href=D.descargas.narracion;$('dTxt').href=D.descargas.texto;
}

/* ---------- voz ---------- */
function voices(){return speechSynthesis.getVoices().filter(v=>/^es/i.test(v.lang));}
function pickVoice(){
  const vs=voices(),saved=localStorage.getItem('fe-voz');
  voice=vs.find(v=>v.name===saved)||vs.find(v=>/natural/i.test(v.name)&&/es-(MX|US|419|PE|CO|AR)/i.test(v.lang))
    ||vs.find(v=>/natural/i.test(v.name))||vs.find(v=>/google/i.test(v.name)&&/es-(US|MX)/i.test(v.lang))
    ||vs.find(v=>/es-(MX|US|419)/i.test(v.lang))||vs[0]||null;
}
speechSynthesis.onvoiceschanged=pickVoice;pickVoice();
setInterval(()=>{if(!ANDROID&&!paused&&speechSynthesis.speaking){speechSynthesis.pause();speechSynthesis.resume();}},10000);
function chunks(t){
  const out=[];let cur='';
  for(const s of t.split(/(?<=[.!?…»])\s+/)){if(cur&&(cur+' '+s).length>220){out.push(cur);cur=s;}else cur=cur?cur+' '+s:s;}
  if(cur)out.push(cur);return out;
}
function wait(ms,my){return new Promise(res=>{let left=ms;const t=setInterval(()=>{if(my!==gen){clearInterval(t);return res();}
  if(!paused)left-=100;if(left<=0){clearInterval(t);res();}},100);});}
function speakPara(text,my){
  const sub=$('sub');
  return chunks(text).reduce((pr,c)=>pr.then(()=>new Promise(res=>{
    if(my!==gen)return res();
    /* subtítulo: solo la frase que se narra, y se pinta palabra por palabra */
    const words=c.split(/\s+/);let pos=0;const offs=words.map(w=>{const o=pos;pos+=w.length+1;return o;});
    sub.innerHTML=words.map(w=>`<span>${esc(w)}</span>`).join(' ');const sp=[...sub.children];
    const mark=ch=>{const k=offs.findLastIndex(o=>o<=ch);sp.forEach((e,i)=>{e.classList.toggle('d',i<=k);e.classList.toggle('k',i===k);});};
    const u=new SpeechSynthesisUtterance(c);u.lang=voice?.lang||'es-MX';if(voice)u.voice=voice;u.rate=.92;u.pitch=1;
    let gotB=false,t0=Date.now();
    const fb=setInterval(()=>{if(gotB||paused)return;mark(Math.min(c.length,(Date.now()-t0)/1000*14));},250);
    u.onboundary=e=>{gotB=true;mark(e.charIndex);};
    const done=()=>{clearInterval(fb);mark(c.length);res();};
    u.onend=done;u.onerror=done;
    duck(true);speechSynthesis.speak(u);
  })),Promise.resolve()).then(()=>duck(false));
}

/* ---------- música y efectos ---------- */
const TRACKS=['assets/en-vivo/musica/ancient-tales-by-the-fire.mp3','assets/en-vivo/musica/celestial-winter-wonder.mp3'];
let mus=null,mi=0,ducked=false;
const mvol=()=>(+$('vol').value/100)*.3*(ducked?.5:1);
function music(){
  if(mus)return;mus=new Audio(TRACKS[mi]);mus.volume=mvol();
  mus.onended=()=>{mi=(mi+1)%TRACKS.length;mus.src=TRACKS[mi];mus.play().catch(()=>{});};
  mus.play().catch(()=>{});
}
function duck(on){ducked=on;if(mus)mus.volume=mvol();}
$('vol').oninput=()=>{if(mus)mus.volume=mvol();localStorage.setItem('fe-vol',$('vol').value);};
if(localStorage.getItem('fe-vol'))$('vol').value=localStorage.getItem('fe-vol');

/* ---------- escena ---------- */
let bgOn='bgA',lastN=0,lowT=0,imgT=0,LISTA=null;
fetch(`fe/img/${CID}/lista.json`).then(r=>r.ok?r.json():null).then(j=>{LISTA=j;}).catch(()=>{});
let ESC=null;fetch(`fe/img/${CID}/escenas.json`).then(r=>r.ok?r.json():null).then(j=>{ESC=j;if(j)document.body.classList.add('cine');}).catch(()=>{});
function bgShow(src,tono){
  const next=bgOn==='bgA'?'bgB':'bgA',el=$(next);
  const swap=()=>{$(bgOn).classList.remove('on');el.classList.add('on');bgOn=next;};
  el.className='bg t-'+(tono||'oscuro');el.style.backgroundImage='';window.FE_CINE?.kb(el);
  const im=new Image();im.onload=()=>{el.style.backgroundImage=`url("${src}")`;};im.src=src;
  requestAnimationFrame(swap);
}
function scene(f){
  if(f.n===lastN)return;lastN=f.n;
  const NN=String(f.n).padStart(2,'0'),list=(LISTA&&LISTA[f.n])||[NN+'.jpg'];
  clearInterval(imgT);let k=0;bgShow(`fe/img/${CID}/${list[0]}`,f.tono);
  if(list.length>1)imgT=setInterval(()=>{k=(k+1)%list.length;bgShow(`fe/img/${CID}/${list[k]}`,f.tono);},8000);
  dustMode(f.tono);
  $('note').innerHTML=f.img?`🖼 <b>Imagen ${f.n}:</b> ${esc(f.img)}`:'';$('note').hidden=!showNote||!f.img;
  const card=$('card');
  if(f.tono==='titulo'){card.innerHTML=`<div class="k">El Poder de la Fe presenta</div><div class="s">${esc(D.serie)} · Temporada ${esc(D.temporada)}: ${esc(D.temporada_titulo)}</div><div class="t">Capítulo ${esc(D.capitulo)}<br>${esc(D.titulo)}</div><div class="p">${esc(D.pasaje)}</div>`;card.hidden=false;}
  else card.hidden=true;
  const text=D.secciones[f.si].bloques[f.bi].p.join(' ');
  if(ESC&&window.FE_CINE)FE_CINE.scene(ESC[f.n]||{});else window.ALDEA_FX_WEB?.play(text);
}
function lower(f){
  const s=D.secciones[f.si];$('lowK').textContent=`Parte ${f.si} · ${s.ts}`;$('lowT').textContent=s.titulo;
  $('lower').classList.add('on');clearTimeout(lowT);lowT=setTimeout(()=>$('lower').classList.remove('on'),7000);
}
function show(f){scene(f);if(f.secFirst&&f.si>0)lower(f);$('parts').value=f.si;}

/* ---------- reproducción ---------- */
async function run(from){
  const my=++gen;speechSynthesis.cancel();paused=false;$('bPlay').textContent='⏸';
  for(idx=from;idx<flat.length;idx++){
    if(my!==gen)return;const f=flat[idx];show(f);
    await speakPara(f.p,my);if(my!==gen)return;
    await wait((f.last?GAPB:GAP)*1000,my);
  }
  if(my!==gen)return;
  window.ALDEA_FX_WEB?.stop();window.FE_CINE?.stop();$('sub').innerHTML='';window.FE_CINE?.ended();
  $('card').innerHTML=`<div class="k">Próximo capítulo</div><div class="t">${esc(D.siguiente||'')}</div><div class="p">${esc(D.serie)} · El Poder de la Fe · CUBAS TV</div>`;$('card').hidden=false;
  await wait(20000,my);if(my===gen&&live)joinLive();
}
let live=false;
const EPOCH=Date.UTC(2026,11,20,5,0,0); // medianoche de Lima: así todos ven el mismo punto del capítulo
function joinLive(){live=true;const pos=((Date.now()-EPOCH)/1000)%total;let i=starts.findLastIndex(s=>s<=pos);run(Math.max(0,i));}
function goSection(si){const i=flat.findIndex(f=>f.si===si);if(i>=0){live=false;run(i);}}
$('bPrev').onclick=()=>goSection(Math.max(0,flat[idx].si-(flat[idx].secFirst?1:0)));
$('bNext').onclick=()=>goSection(Math.min(D.secciones.length-1,flat[idx].si+1));
$('parts').onchange=e=>goSection(+e.target.value);
window.FE_CTL={restart:()=>{live=false;run(0);},stop:()=>{gen++;speechSynthesis.cancel();}};
$('bPlay').onclick=()=>{paused=!paused;if(paused){speechSynthesis.pause();mus?.pause();}else{speechSynthesis.resume();mus?.play().catch(()=>{});}window.FE_CINE?.pause(paused);
  $('bPlay').textContent=paused?'▶':'⏸';};
$('bNote').onclick=()=>{showNote=!showNote;$('bNote').classList.toggle('on',showNote);$('note').hidden=!showNote||!$('note').innerHTML;};
$('bVoice').onclick=()=>{const vs=voices();if(!vs.length)return;const i=(vs.indexOf(voice)+1)%vs.length;voice=vs[i];localStorage.setItem('fe-voz',voice.name);
  $('bVoice').title='Voz: '+voice.name;run(idx);};
$('bFull').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});
document.addEventListener('keydown',e=>{if(!started||e.target.tagName==='SELECT')return;
  if(e.key===' '){e.preventDefault();$('bPlay').click();}else if(e.key==='ArrowRight')$('bNext').click();else if(e.key==='ArrowLeft')$('bPrev').click();
  else if(e.key.toLowerCase()==='i')$('bNote').click();});
setInterval(()=>{if(started&&flat.length)$('time').textContent=`${fmt(starts[idx]||0)} / ${fmt(total)}`;},500);
let idleT=0;const wake=()=>{$('ctl').classList.remove('idle');document.body.style.cursor='';clearTimeout(idleT);
  idleT=setTimeout(()=>{$('ctl').classList.add('idle');document.body.style.cursor='none';},3500);};
['mousemove','touchstart','keydown'].forEach(ev=>document.addEventListener(ev,wake,{passive:true}));

/* ---------- polvo de luz ---------- */
const cv=$('dust'),cx=cv.getContext('2d');let P=[],mode='oscuro';
function dustMode(t){mode=t||'oscuro';}
function size(){cv.width=cv.clientWidth;cv.height=cv.clientHeight;}addEventListener('resize',size);size();
for(let i=0;i<90;i++)P.push({x:Math.random(),y:Math.random(),r:Math.random()*1.6+.3,v:Math.random()*.00025+.00005,a:Math.random()*6.28});
(function tick(){
  const w=cv.width,h=cv.height;cx.clearRect(0,0,w,h);
  const star=/noche|oscuro|abismo/.test(mode),gold=/luz|titulo|sol|antorchas/.test(mode),n=star?90:gold?70:35;
  for(let i=0;i<n;i++){const p=P[i];p.a+=.01;if(!star){p.y-=p.v;if(p.y<0)p.y=1;}
    const al=star?.35+.35*Math.sin(p.a*2):.45;cx.beginPath();cx.arc(p.x*w,p.y*h,p.r*(w/1280),0,6.28);
    cx.fillStyle=gold?`rgba(255,210,130,${al})`:`rgba(255,255,255,${al})`;cx.fill();}
  requestAnimationFrame(tick);
})();

/* ---------- acceso (en revisión: solo el creador) ---------- */
function box(html){$('gbox').innerHTML=html;$('gate').hidden=false;}
function begin(asLive){$('gate').hidden=true;$('ctl').hidden=false;started=true;wake();music();pickVoice();
  if(!voice)$('sub').innerHTML='<span class="d">Este navegador no tiene voces en español. Prueba en Chrome o Edge.</span>';
  asLive?joinLive():(live=false,run(0));}
async function gate(){
  try{await load();}catch(e){box(`<h2>El Poder de la Fe</h2><p>${esc(e.message)}</p>`);return;}
  let ok=false;for(let i=0;i<40&&!window.ALDEA_DB;i++)await new Promise(r=>setTimeout(r,100));
  try{ok=!!(await window.ALDEA_DB?.creadorVerified?.());}catch{}
  if(!ok){box(`<h2>El Poder de la Fe · En vivo</h2><h1>Muy pronto</h1><p>Estamos preparando <b>${esc(D.serie)}</b>: la Biblia contada de principio a fin, desde el Génesis hasta el Apocalipsis.</p><p>Vuelve pronto para el estreno.</p><small><a href="./">← Volver a CUBAS TV</a></small>`);return;}
  box(`<h2>${esc(D.serie)} · Temporada ${esc(D.temporada)}</h2><h1>Capítulo ${esc(D.capitulo)}: ${esc(D.titulo)}</h1>
    <p>${esc(D.pasaje)} · unos ${Math.round(total/60)} minutos</p>
    <div class="row"><button id="gStart">▶ Ver desde el inicio</button><button class="alt" id="gLive">📡 Entrar como en vivo (donde va ahora)</button></div>
    <div class="row"><label style="font-size:.9em">Capítulo: <select id="gCap">${CAPS.map(([id,t])=>`<option value="${id}"${id===CID?' selected':''}>${esc(t)}</option>`).join('')}</select></label></div>
    <small>👑 Solo tú puedes verlo mientras está en revisión. Toca 🖼 para ver la descripción de cada imagen.</small>`);
  $('gCap').onchange=e=>{const u=new URL(location.href);u.searchParams.set('cap',e.target.value);location.href=u.href;};$('gStart').onclick=()=>begin(false);$('gLive').onclick=()=>begin(true);
}
gate();
})();
