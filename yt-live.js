(() => {
'use strict';
/* Transmisión para OBS: horizontal (YouTube, 1920 × 1080, en-vivo-youtube.html) o vertical
   (TikTok, 1080 × 1920, en-vivo-vertical.html: <body data-formato="vertical">).
   - Lista de los buenos: los mismos nombres, voz de Santa y polvo de estrellas que el vertical,
     con los videos de Santa con su bolsa en 16:9 (sin sonido, como en el vertical).
   - Música: la canción destacada suena primero y vuelve entre cada canción de la lista general.
   - Episodio 1: videos de Santa hablando con su propio audio y subtítulos palabra por palabra;
     al terminar, sigue la lista de los buenos.
   - Contador a Navidad, hora digital en tiempo real, fecha, nombres leídos y cintillo. */
const kit=window.ALDEA_LIVE_KIT,all=window.ALDEA_LIVE||{},cfg=all.horizontal||{};
if(!kit)return;
const {STR,countdown,channelAt,p2,esc,fmtN}=kit;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const params=new URLSearchParams(location.search);
const stage=$('#yt-stage'),video=$('#yt-video'),bgVideo=$('#yt-bg');
/* 📺 Época: del 26 de diciembre al 14 de noviembre el canal es «CUBAS TV todo el año» (sin Santa ni Navidad).
   Se decide al abrir la página (programacion.js). Si la época cambia (a medianoche, o desde /admin), la página se recarga sola. */
const ANUAL=(()=>{let f='';try{f=localStorage.getItem('cubastv-epoca')||'';}catch{}try{return window.ALDEA_PROGRAMA?.epoca({epoca:f})==='anual';}catch{return false;}})();
const AN=window.CUBASTV_ANUAL||{};
if(ANUAL)document.body.classList.add('anual');
if(ANUAL){const br=document.querySelector('.yt-brand');if(br)br.innerHTML='<img src="assets/marca/cubastv.svg" alt="CUBAS TV" style="height:1.25em;vertical-align:middle">';}
const NAVRX=/santa|navid|nochebuena|duende|estelvia|polo norte|\brenos?\b|trineo|jo, jo|reyes? mag|bel[eé]n|villancico|pesebre|olentzero|befana|cascanueces|pap[aá] noel|muérdago|abeto|niño jes/i;
const sinNav=x=>!ANUAL||!NAVRX.test(typeof x==='string'?x:JSON.stringify(x));
const marca=t=>ANUAL&&typeof t==='string'?t.replace(/[Ll]a aldea mágica/g,'CUBAS TV').replace(/Genios de la Aldea/g,'Genios de CUBAS TV').replace(/[Ff]amilia de la aldea/g,'familia de CUBAS TV').replace(/Academia Mágica de Santa/g,'Academia CUBAS TV').replace(/Academia Mágica/g,'Academia CUBAS TV'):t;
/* Fuera de Navidad, todo texto que aparezca en pantalla pasa por la marca CUBAS TV */
if(ANUAL){const fix=root=>{if(!root||!root.nodeType)return;if(root.nodeType===3){const v=marca(root.nodeValue);if(v!==root.nodeValue)root.nodeValue=v;return;}const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const v=marca(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v;}};
  const go=()=>{const st=document.querySelector('.yt-stage')||document.body;fix(st);new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')fix(m.target.parentNode||st);else m.addedNodes.forEach(x=>x.nodeType===3?fix(x.parentNode):x.nodeType===1&&fix(x));}}).observe(st,{subtree:true,childList:true,characterData:true});};
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',go):go();}
const slugT=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ñ/g,'n').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80);
const PORT=new Set(AN.portadas||[]);
const V=document.body.dataset.formato==='vertical',W=V?1080:1920,H=V?1920:1080;
stage.classList.toggle('vertical',V);
if(params.get('borde')!=='0'){const fr=document.createElement('div');fr.className='aldea-border';fr.setAttribute('aria-hidden','true');stage.append(fr);}   // borde decorativo para el recorte de TikTok Studio

const X={
  es:{noche:'Nochebuena · Santa visita a',nocheTk:'🛷 ¡Santa ya salió del Polo Norte y está repartiendo regalos por el mundo!',from:'EN VIVO DESDE EL POLO NORTE',hora:'Hora en la aldea',h:'horas',m:'min',s:'seg',recent:'Santa acaba de nombrar',playing:'♪ Suena:',ep:'Estreno',noEp:'Ese episodio todavía no está listo. Mientras tanto se transmite la lista de los buenos.',all:'Todos los episodios',start:'▶ Iniciar transmisión con sonido',blocked:'El navegador pide un clic para activar el sonido. En OBS suena solo.'},
  en:{noche:'Christmas Eve · Santa visits',nocheTk:'🛷 Santa has left the North Pole and is delivering gifts around the world!',from:'LIVE FROM THE NORTH POLE',hora:'Village time',h:'hours',m:'min',s:'sec',recent:'Santa just named',playing:'♪ Now playing:',ep:'Premiere',noEp:'That episode is not ready yet. Meanwhile, the nice list is streaming.',all:'All episodes',start:'▶ Start stream with sound',blocked:'The browser needs a click to turn the sound on. In OBS it plays by itself.'},
  pt:{noche:'Noite de Natal · Papai Noel visita',nocheTk:'🛷 O Papai Noel já saiu do Polo Norte e está entregando presentes pelo mundo!',from:'AO VIVO DO POLO NORTE',hora:'Hora na vila',h:'horas',m:'min',s:'seg',recent:'O Papai Noel acabou de dizer',playing:'♪ Tocando:',ep:'Estreia',noEp:'Esse episódio ainda não está pronto. Enquanto isso, a lista dos bonzinhos está no ar.',all:'Todos os episódios',start:'▶ Iniciar transmissão com som',blocked:'O navegador pede um clique para ativar o som. No OBS toca sozinho.'}
};
let lang=STR[params.get('lang')]?params.get('lang'):'es';
if(params.get('obs')==='1')document.body.classList.add('obs');
const EMBED=params.get('embed')==='1';if(EMBED)document.body.classList.add('embed');
const STUDIO=params.get('estudio')==='1'&&!EMBED;if(STUDIO)document.body.classList.add('estudio');
/* Público de la web: dentro de la página (embed) o en «Modo estudio». Ven la radio y el en vivo del creador.
   La ventana de transmisión del creador (la que captura OBS) no, para no mezclar sonidos. */
const VIEWER=EMBED||STUDIO||params.get('ver')==='1';   // ver=1: «Abrir aparte» desde la web
const REC=params.get('grabar')==='1'?window.ALDEA_GRABAR||null:null;   // 🎬 estudio de grabación (grabador.js)
const SILENCIO=params.get('silencio')==='1';const TVID=Math.random().toString(36).slice(2,8);   // cada ventana de transmisión se identifica ante la consola
/* 🎛 Consola del presentador (consola.html): cuando el creador toma el control, él habla y conduce; si la suelta o cierra la consola, vuelve el sistema. */
let webLive=false,radioLive=false;   // 🔴 en la web: se ve el en vivo de YouTube del creador mientras conduce
let dj=null;   // 🎧 canción elegida por el locutor desde su laptop ({title}); null = canción de la lista del sistema
const djMode=()=>CONDUCTOR.on&&CONDUCTOR.dj;   // el locutor pasa la música: nada avanza solo
const CONDUCTOR={on:false,dj:true,hablar:false,narra:false,last:0,cam:null,rot:null};let hostDuck=1;   // copia muda (p. ej. el vertical para TikTok junto al horizontal, que pone el sonido)   // modo estudio: transmisión limpia + botones al costado (para recortar en TikTok Studio)   // dentro de la web: los botones están fuera

/* ---------- Escenario a escala de la ventana ---------- */
/* Sin OBS y fuera de la web, los controles van en una barra debajo de la pantalla de transmisión. */
const bar=()=>document.body.classList.contains('obs')||EMBED?0:($('#yt-controls')?.offsetHeight||0);
const SIDE=()=>STUDIO&&!document.body.classList.contains('obs')?($('#yt-controls')?.offsetWidth||0):0;
function fit(){if(STUDIO){const w=innerWidth-SIDE(),h=innerHeight;stage.style.setProperty('--s',Math.min(w/W,h/H));stage.style.top=(h/2)+'px';stage.style.left=(w/2)+'px';return;}
  const h=innerHeight-bar();stage.style.setProperty('--s',Math.min(innerWidth/W,h/H));stage.style.top=(h/2)+'px';}
addEventListener('resize',fit);fit();
if(window.ResizeObserver)new ResizeObserver(fit).observe($('#yt-controls'));

/* ---------- Música: la destacada primero y luego la lista en orden; la destacada suena 1 de cada 6 ---------- */
/* Orden fijo: siempre empieza «Christmas & New Year 2026» (la destacada, más larga), luego las canciones de la lista
   una tras otra en el orden de live-data.js, y la destacada vuelve cada 5 canciones. Igual en vertical y horizontal. */
const general=((ANUAL&&AN.musica?.length)?AN.musica:(all.musica||[])).filter(t=>t.src);
const featured=!ANUAL&&cfg.musicaDestacada?.src?cfg.musicaDestacada:null;
let seq=general.slice(),seqName='general',genI=0;
const bg=new Audio();bg.preload='auto';
let bgI=0,bgLoaded=-1,base=.5,duck=1,fade=1,duckTimer=0,wanted=false,lastT=-1,stuck=0,featuredOk=false;
function buildSeq(){
  if(seqName!=='general')return;
  seq=featuredOk?general.flatMap((t,i)=>i%5===0?[featured,t]:[t]):general.slice();
  if(!seq.length&&featuredOk)seq=[featured];
}
if(featured){featuredOk=true;buildSeq();}   // la destacada va primero desde el arranque (si el archivo falla, se salta sola)
async function checkFeatured(){
  if(!featured)return;
  try{const r=await fetch(featured.src,{method:'HEAD'});featuredOk=r.ok;}catch{featuredOk=false;}
  buildSeq();
}
/* Volumen de la MÚSICA (0–100 %): la voz del narrador y los videos de Santa no cambian. Se guarda en este equipo;
   en OBS se fija con &musica=40 en la dirección o con las teclas ↑ ↓ (o + −) y M (silenciar) usando «Interactuar». */
let musicLevel=(()=>{const q=params.get('musica');if(q!=null&&q!==''&&!isNaN(+q))return Math.max(0,Math.min(100,+q))/100;
  try{const s=localStorage.getItem('aldea-live-musica');if(s!=null&&!isNaN(+s))return Math.max(0,Math.min(1,+s));}catch{}return 1;})();
let musicBefore=musicLevel||1;
let fundeK=1,fundeT=0;   // «Fundir y seguir» de la consola
function vol(){const t=dj?{gain:1}:seq[bgI%seq.length]||{gain:1};bg.volume=Math.max(0,Math.min(1,(radioLive?0:1)*base*musicLevel*(t.gain||1)*duck*fade*hostDuck*fundeK*dispDuck*extK*(rzMute?0:1)*mediaDuck));}
let extK=1,extCt=0,extDur=0,extAt=0,bgVivo=false,extRel=performance.now();let soloH=0;const djExt=()=>Date.now()<extDJ,extNow=()=>djExt()||Date.now()<soloH;   // soloH: la consola tiene su propia canción sonando
let dispDuck=1,extDJ=0,extTitle='',rzMute=0,mediaDuck=1;   // 🎚 Mesa DJ: mientras mezcla, la música propia de la transmisión se calla
bg.addEventListener('playing',()=>{bgVivo=true;$('#yt-tap')?.remove();});bg.addEventListener('pause',()=>{bgVivo=false;});
/* La entrada y la salida de la Mesa DJ son suaves (1 s y 2 s) y la canción del canal espera en pausa donde quedó */
setInterval(()=>{const n=performance.now(),dt=(n-extRel)/1000;extRel=n;const on=extNow(),m=on?0:1;
  if(extK!==m){extK=on?Math.max(0,extK-dt):Math.min(1,extK+dt/2);vol();}
  if(on&&extK===0&&bgVivo&&!bg.paused)bg.pause();else if(!on&&wanted&&bg.paused&&!bg.ended&&extK<1)bg.play().catch(()=>{});},60);
let recSongAt=0;   // 🎬 cuándo empezó la última canción (el estudio corta la música al final de una canción)
function load(i){if(!seq.length)return;recSongAt=Date.now();djDrop();clearInterval(fundeT);fundeK=1;bgI=((i%seq.length)+seq.length)%seq.length;bg.src=seq[bgI].src;bgLoaded=bgI;fade=0;if(seq===REGM)window.ALDEA_REGALOS_SUENA?.anota(seq[bgI]);$('#yt-music').textContent=`${X[lang].playing} ${seq[bgI].title}`;}
bg.addEventListener('timeupdate',()=>{const left=bg.duration-bg.currentTime;fade=Math.max(0,Math.min(1,bg.currentTime/1.5,Number.isFinite(left)?left/2:1));vol();});
bg.addEventListener('ended',()=>{if(djMode()){wanted=false;hostCh?.postMessage({tv:TVID,mudo:SILENCIO,t:'fin'});hostState(true);return;}load(bgI+1);vol();bg.play().catch(()=>{});});
bg.addEventListener('error',()=>{if(bgLoaded<0)return;if(seq[bgI]===featured){featuredOk=false;const next=general.indexOf(seq[bgI+1]);buildSeq();load(Math.max(0,next));}else load(bgI+1);bg.play().catch(()=>{});});
function musicPlay(){wanted=true;if(bgLoaded<0)load(seq===REGM?regSigue():0);vol();return bg.play();}
function duckFor(sec){duck=.6;vol();clearTimeout(duckTimer);duckTimer=setTimeout(()=>{duck=1;duckTimer=0;vol();},Math.max(.5,sec)*1000);}
setInterval(()=>{   // vigilante: reanuda si se pausó y salta si se trabó
  if(!wanted||!seq.length||extNow())return;
  if(djMode()){if(bg.paused&&!bg.ended)bg.play().catch(()=>{});lastT=bg.currentTime;vol();return;}   // con el locutor no se salta nada
  if(bg.ended){load(bgI+1);bg.play().catch(()=>{});stuck=0;return;}
  if(bg.paused){bg.play().catch(()=>{});return;}
  if(Math.abs(bg.currentTime-lastT)<.05){if(++stuck>=8){load(bgI+1);bg.play().catch(()=>{});stuck=0;}}else stuck=0;
  lastT=bg.currentTime;vol();
},1000);
/* Lista según lo que suena en pantalla: «Música · Laponia» usa su carpeta propia (live-data.js → laponiaMusica)
   y cada cuento con canción propia (cuentos-extras.js) suena con ella mientras se cuenta; al terminar vuelve la lista general. */
const EXTRAS=ANUAL?{}:window.ALDEA_CUENTO_EXTRAS||{},LAPM=((ANUAL&&AN.musica?.length)?AN.musica:(all.laponiaMusica||[])).filter(t=>t.src);
const MISM=(all.misterioMusica||[]).filter(t=>t.src);
const REGM=(window.ALDEA_REGALOS_MUSICA||[]).filter(t=>t.src);   // Entrega de regalos: instrumental, sin voces
/* La previa (4:00 am) usa la misma música; a las 4:25 am, con la pista iluminada, abre la primera canción de la lista */
{const T=Date.UTC(2026,11,24,9,25)-Date.now();if(T>0&&T<864e5*20)setTimeout(()=>{if(mode==='regalos'&&seq===REGM&&!dj&&!radioLive&&bgI!==0){const on=!bg.paused;load(0);vol();if(on)bg.play().catch(()=>{});}},T);}
const regSigue=()=>window.ALDEA_REGALOS_SUENA?.sigue()??0;   // nunca empieza siempre por la misma
const LAPI=LAPM.filter(t=>!t.voz);   // Laponia sin canciones con voz   // Terror: su música de misterio
const extrasOf=t=>t?EXTRAS[String(t).toLowerCase()]||null:null;
function useSeq(name,list){
  if(name===seqName||djMode()||dj)return;
  if(seqName==='general')genI=bgI;
  seqName=name;
  if(name==='general')buildSeq();else seq=list;
  if(bgLoaded<0)return;
  load(name==='general'?genI+1:name==='regalos'?regSigue():Math.floor(Math.random()*seq.length));
  if(wanted)bg.play().catch(()=>{});
}
function storyTitleNow(){
  if(mode==='mundo'){const P=mundoPos(mNow());return P.cl&&P.part!=='corte'?CMUNDO[P.cl.i].titulo:'';}
  if(mode==='ninos'&&NCU.length){const P=ninPos(qNow());return /^(cintro|page|ana|cqi|cq)$/.test(P.type)?NCU[P.c].titulo:'';}
  return '';
}
setInterval(()=>{
  let name='general',list=null;
  try{
    /* Las canciones con voz (voz: true) suenan solo en «Música · Laponia»; en la Biblioteca y en Misterio, solo instrumentales. */
    if(mode==='musica'&&LAPM.length){name='laponia';list=LAPM;}
    else if((mode==='biblioteca'||mode==='medianoche')&&LAPI.length){name='laponia-inst';list=LAPI;}
    else if(mode==='regalos'&&REGM.length){name='regalos';list=REGM;}
    else if(mode==='terror'&&MISM.length){name='misterio';list=MISM;}
    else{const t=storyTitleNow(),x=extrasOf(t);
      if(x?.cancion?.length){name='c:'+t;list=x.cancion.map((c,i)=>({...c,title:`Canción de «${t}»${x.cancion.length>1?` · ${i+1}`:''}`}));}}
  }catch{}
  useSeq(name,list);
},1000);

/* ---------- Efectos de sonido de las narraciones (efectos.js): el texto que se narra elige el efecto ---------- */
const FXD=window.ALDEA_EFECTOS||{cat:{},reglas:[]},FXR=(FXD.reglas||[]).map(r=>({fx:r.fx,re:new RegExp(r.re,'i')}));
const fxAmb=[new Audio(),new Audio()];fxAmb.forEach(a=>{a.loop=true;a.preload='auto';a.volume=0;});
let fxA=0,fxAmbTag='',fxFade=0;
const fxNight=()=>mode==='terror'||mode==='medianoche';
const fxOk=t=>{const c=FXD.cat?.[t];return !!(c&&c.files?.length&&(!c.miedo||fxNight()));};
function fxPick(t,word){const f=FXD.cat[t].files;const w=String(word||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const hit=w&&f.filter(x=>x.toLowerCase().includes(w.slice(0,4)));return (hit&&hit.length?hit:f)[Math.floor(Math.random()*(hit&&hit.length?hit.length:f.length))];}
function fxTags(text,extra){
  const amb=[],shot=[];
  const add=(t,word)=>{const c=FXD.cat?.[t];if(!c||!fxOk(t))return;(c.tipo==='amb'?amb:shot).push([t,word]);};
  (extra||[]).forEach(t=>add(t));
  if(!extra?.length)for(const r of FXR){const m=r.re.exec(String(text||''));if(m)add(r.fx,m[0]);}
  return {amb:amb[0]||null,shot:shot.slice(0,2)};
}
function fxLevel(){return (fxNight()?.35:mode==='biblioteca'?.28:.2)*musicLevel*(soundOn?1:0);}   // bajito: el efecto acompaña, nunca tapa la voz
function fxAmbSet(tag,word){
  if(tag===fxAmbTag)return;fxAmbTag=tag;
  const old=fxAmb[fxA];fxA=1-fxA;const nu=fxAmb[fxA];
  if(tag){nu.src=fxPick(tag,word);nu.dataset.vol=FXD.cat[tag].vol;nu.volume=0;nu.play().catch(()=>{});}else{nu.pause();nu.removeAttribute('src');nu.dataset.vol=0;}
  clearInterval(fxFade);let k=0;
  fxFade=setInterval(()=>{k++;const p=Math.min(1,k/20),L=fxLevel();
    old.volume=Math.max(0,Math.min(1,(1-p)*(+old.dataset.vol||0)*L));if(tag)nu.volume=Math.max(0,Math.min(1,p*(+nu.dataset.vol||0)*L));
    if(p>=1){clearInterval(fxFade);fxFade=0;old.pause();}},100);
}
function fxScene(text,extra){
  const {amb,shot}=fxTags(text,extra);
  fxAmbSet(amb?amb[0]:'',amb?.[1]);
  shot.forEach(([t,w],i)=>setTimeout(()=>{if(!soundOn)return;const a=new Audio(fxPick(t,w));a.volume=Math.max(0,Math.min(1,FXD.cat[t].vol*fxLevel()*.8));a.play().catch(()=>{});},1500+i*4000));
}
function fxStop(){fxAmbSet('');}
setInterval(()=>{const a=fxAmb[fxA];if(fxAmbTag&&!fxFade)a.volume=Math.max(0,Math.min(1,(+a.dataset.vol||0)*fxLevel()));},1000);

/* ---------- Lista de los buenos (voz + polvo de estrellas en el cielo ancho) ---------- */
const recent=[];
const namer=window.ALDEA_LIVE_NAMES?.create({canvas:$('#yt-sky'),onSpeak:duckFor,
  layout:V?null:{scale:1.4,x:204,y:-40,headerY:136,nameY:318,size:170,maxWidth:1000},   // el título queda debajo de la barra de arriba
  onName:name=>{if(paseOn)bagRise(name);showPhoto(name);if(recent[0]===name)return;recent.unshift(name);recent.splice(5);renderRecent();refreshTicker();}});
namer?.setLang(lang);
function renderRecent(){$('#yt-recent').innerHTML=recent.map(n=>`<li>${esc(n)}</li>`).join('');}

/* ---------- Videos de Santa sincronizados con la hora (todos ven lo mismo) ---------- */
const items=((V?all.playlist:cfg.playlist)||[]).filter(i=>i.src&&i.duration>0).map(i=>({...i,repeat:Math.max(1,i.repeat||1),span:i.duration*Math.max(1,i.repeat||1)}));
const mk=list=>(list||[]).filter(i=>i.src&&i.duration>0).map(i=>({...i,src:V&&i.srcV?i.srcV:i.src,repeat:1,span:i.duration}));
/* Orden aleatorio pero igual para todos (semilla fija): varias vueltas barajadas, sin repetir el mismo video seguido. */
const mix=(list,seed,rounds=6)=>{if(list.length<3)return list;let x=seed>>>0;const r=()=>(x=(x*1664525+1013904223)>>>0)/4294967296,out=[];
  for(let k=0;k<rounds;k++){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    if(out.length&&out.at(-1).src===a[0].src)a.push(a.shift());out.push(...a);}
  return out;};
const LAP=mix(mk(ANUAL?(AN.videos||[]).concat((all.laponia||[]).filter(v=>!/laponia-(1[6-9]|20)-/.test(v.src))):all.laponia),20261128),NB=mix(mk(all.nochebuena?.videos),20261224);
let mode='lista',current=-1;
const titleOf=it=>{const t=it['title_'+lang]||it.title||'';return ANUAL&&/santa|pap[aá]i? noel|reno|navid|elfo|duende/i.test(t)?'':t;};
/* Dos videos: mientras uno se ve, el siguiente ya se carga, y el cambio cae justo al empezar cada nombre. */
const video2=$('#yt-video2');let act=video,idle=video2;
function showVid(el){video.classList.toggle('off',el!==video);video2.classList.toggle('off',el!==video2);}
/* Corrección suave del desfase: acelera o frena un poco el video (no se nota) y solo salta si se fue más de 3 s. */
function softSync(el,target,dur){
  if(!el||el.seeking||el.readyState<3){if(el)el.playbackRate=1;return;}
  let d=target-el.currentTime;if(el.loop&&dur){if(d>dur/2)d-=dur;else if(d<-dur/2)d+=dur;}
  const now=performance.now();
  if(Math.abs(d)>3&&now-(el._seekAt||0)>8000&&target>.3&&target<dur-.6){el._seekAt=now;el.playbackRate=1;el.currentTime=target;return;}
  el.playbackRate=Math.abs(d)<.12?1:Math.max(.92,Math.min(1.08,1+d*.12));
}
function syncLista(){
  if(paseOn&&PASE_VIDS.length)return;   // durante el pase a Santa mandan los videos del pase (paseVideo)
  const list=mode==='musica'||(ANUAL&&mode!=='nochebuena')?LAP:mode==='nochebuena'?NB:items;   // en el quiz, Santa sigue de fondo
  if(!['lista','quiz','musica','nochebuena'].includes(mode)||!list.length)return;
  const pos=channelAt(list);
  if(pos.index!==current){
    current=pos.index;
    const ready=idle.dataset.src===pos.item.src&&idle.readyState>=2,el=ready?idle:act;
    if(!ready){el.src=pos.item.src;el.dataset.src=pos.item.src;}
    el.loop=pos.item.repeat>1;el.muted=true;
    const go=()=>{el.currentTime=channelAt(list).offset;el.play().catch(()=>{});};
    if(el.readyState>=1)go();else el.addEventListener('loadedmetadata',go,{once:true});
    if(el!==act){idle=act;act=el;}
    showVid(act);idle.pause();
    $('#yt-title').textContent=titleOf(pos.item);
  }else softSync(act,pos.offset,pos.item.duration);   // antes saltaba con 0,3 s de desfase y eso congelaba el video
  if(pos.left<3){const nx=list[(pos.index+1)%list.length];if(nx.src!==act.dataset.src&&idle.dataset.src!==nx.src){idle.src=nx.src;idle.dataset.src=nx.src;idle.muted=true;idle.load();}}
  if(act.paused&&act.readyState>=2&&!act.ended)act.play().catch(()=>{});
}

/* ---------- Episodio 1: Santa habla, subtítulos palabra por palabra ---------- */
/* Episodios: horizontal.episodio1, episodio2… · ?modo=episodio3 o ?modo=episodios (todos seguidos y luego la lista). */
const EPS=Object.keys(cfg).filter(k=>/^episodio\d+$/.test(k)&&(cfg[k].videos||[]).some(v=>v.src)).sort((a,b)=>parseInt(a.slice(8))-parseInt(b.slice(8)));
let ep={videos:[]},epVideos=[],epQueue=[],epI=0,lines=[];
const isEp=()=>mode==='episodio';
function makeLines(words){
  const out=[];let cur=[];
  for(let i=0;i<words.length;i++){
    const [a,b,w]=words[i],gap=i?a-words[i-1][1]:0;
    if(cur.length&&(cur.length>=8||gap>.8)){out.push(cur);cur=[];}
    cur.push({a,b,w});
    if(/[.!?¡¿…]$/.test(w)&&cur.length>=3){out.push(cur);cur=[];}
  }
  if(cur.length)out.push(cur);
  return out.map(ws=>({a:ws[0].a,b:ws[ws.length-1].b,ws}));
}
function playEpisode(i){
  epI=i;const it=epVideos[i];
  if(!it){if(epQueue.length){loadEpisode(epQueue.shift());return;}startLista();return;}
  lines=makeLines(it.palabras||[]);
  video.loop=false;video.muted=false;video.volume=1;video.src=it.src;bgVideo.src=it.src;
  video.play().catch(()=>{video.muted=true;video.play().catch(()=>{});});bgVideo.play().catch(()=>{});
  $('#yt-ep-title').textContent=ep['titulo_'+lang]||ep.titulo||'';
  $('#yt-title').textContent=it.titulo||'';
  const next=epVideos[i+1];if(next)fetch(next.src).catch(()=>{});   // precarga la parte siguiente
}
video.addEventListener('loadedmetadata',()=>{stage.classList.toggle('vertical-src',!V&&isEp()&&video.videoWidth<video.videoHeight);});
video.addEventListener('ended',()=>{if(isEp())playEpisode(epI+1);});
function captions(){
  const box=$('#yt-captions');
  if(!isEp()||!lines.length){box.hidden=true;return;}
  const t=video.currentTime,line=lines.find(l=>t>=l.a-.25&&t<=l.b+.7);
  if(!line){box.hidden=true;return;}
  box.hidden=false;
  const html=line.ws.map(w=>`<span class="${t>=w.a?(t<w.b+.05?'on now':'on'):''}">${esc(w.w)}</span>`).join(' ');
  if(box.innerHTML!==html)box.innerHTML=html;
  if(!bgVideo.paused&&Math.abs(bgVideo.currentTime-t)>.3)bgVideo.currentTime=t;
}
(function capLoop(){captions();requestAnimationFrame(capLoop);})();

/* ---------- Quiz, cuentos y solo música ---------- */
const QUIZ=(window.SANTA_QUIZ||[]).filter(sinNav),STORIES=window.SANTA_STORIES||[],CARDS=window.SANTA_CHRISTMAS_CARDS||[];
const AUDIO_STORIES=(all.cuentosAudio||[]).filter(c=>c.src);
const show=$('#yt-show');let showTimer=0,showAudio=null,actx=null;
const SCENES={village:'aldea-luces.webp',cabin:'cabana-cuentos.webp',reindeer:'renos-establo.webp',correo:'santa-correo.webp',mirador:'santa-mirador.webp',bosque:'santa-bosque.webp'};
const CAT={renos:'Renos',duendes:'Duendes',ciudades:'Ciudades',tradiciones:'Tradiciones',matematico:'Matemática',verbal:'Palabras',biblia:'Biblia',ciencias:'Ciencias',geografia:'Geografía',historia:'Historia',vida:'Vida diaria',cultura:'Cultura general',
  peliculas:'Películas',entretenimiento:'Entretenimiento',literatura:'Literatura',mundo:'Culturas del mundo',curiosidades:'Curiosidades',efemerides:'Efemérides',extintas:'Criaturas extintas',razonamiento:'Razonamiento',
  animales:'Reino animal',arte:'Arte y arquitectura',espacio:'Astronomía y espacio',guardianes:'Guardianes',deportes:'Deportes',
  idiomas:'Idiomas y etimología',filosofia:'Filosofía y ética',psicologia:'Psicología',sociedad:'Sociedad, economía y leyes',mitologia:'Mitología y folclore',
  musica:'Música',gastronomia:'Gastronomía',tecnologia:'Tecnología',transporte:'Transporte',mitos:'¿Mito o realidad?',orden:'Orden y secuencias'};
const Y={es:{quiz:'Quiz navideño',chat:'¡Escribe A, B o C en el chat!',ok:'¡Respuesta correcta!',story:'Cuento de la aldea',page:(a,b)=>`Página ${a} de ${b}`,music:'Música de la aldea',listen:'🔊 Escucha el cuento'},
         en:{quiz:'Christmas quiz',chat:'Write A, B or C in the chat!',ok:'Correct answer!',story:'Village story',page:(a,b)=>`Page ${a} of ${b}`,music:'Village music',listen:'🔊 Listen to the story'},
         pt:{quiz:'Quiz de Natal',chat:'Escreva A, B ou C no chat!',ok:'Resposta certa!',story:'Conto da vila',page:(a,b)=>`Página ${a} de ${b}`,music:'Música da vila',listen:'🔊 Ouça o conto'}};
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
/* Orden del quiz: igual en todas las pantallas, sin repetir ninguna pregunta hasta pasar por todas.
   Cada partida de 10 mezcla temas: normalmente 2 preguntas como máximo del mismo tema. */
const quizOrder=(()=>{const r=rng(20261129),B={};
  QUIZ.forEach((q,i)=>(B[q.category]||(B[q.category]=[])).push(i));
  for(const a of Object.values(B))for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  const out=[];let left=QUIZ.length;
  while(left>0){const cnt={},games=Math.ceil(left/10),cap=k=>Math.max(2,Math.ceil(B[k].length/games));   // el tope sube solo si un tema se está quedando atrás
    for(let g=0;g<10&&left>0;g++){
      let keys=Object.keys(B).filter(k=>B[k].length&&(cnt[k]||0)<cap(k));if(!keys.length)keys=Object.keys(B).filter(k=>B[k].length);
      let x=r()*keys.reduce((s,k)=>s+B[k].length,0),k=keys[0];for(const kk of keys){x-=B[kk].length;if(x<0){k=kk;break;}}
      out.push(B[k].pop());cnt[k]=(cnt[k]||0)+1;left--;}}
  return out;})();
function chime(){if(!soundOn)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const t=actx.currentTime;[1047,1319,1568].forEach((f,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;g.gain.setValueAtTime(.0001,t+i*.1);g.gain.exponentialRampToValueAtTime(.18,t+i*.1+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.1+.8);o.connect(g).connect(actx.destination);o.start(t+i*.1);o.stop(t+i*.1+.9);});}catch{}}
/* Quiz: una pregunta cada 20 s (14 s para responder y 6 s para ver la respuesta), igual para todos. */
/* Narrador del quiz: voz del navegador (la mejor en español que haya: en Edge, «Jorge»/«Dalia» naturales).
   Dentro de la web, quien habla es la página (tiene el permiso del clic); aquí solo se le pide. */
let narr=params.get('narrador')!=='0';
function bestVoice(){
  const vs=(window.speechSynthesis?.getVoices?.()||[]).filter(v=>/^es([-_]|$)/i.test(v.lang));
  const score=v=>(/natural|online|neural/i.test(v.name)?6:0)+(/google/i.test(v.name)?3:0)+(/mx|us|419/i.test(v.lang)?2:/es[-_]es/i.test(v.lang)?1:0)+(/jorge|pablo|alvaro|álvaro|raul|raúl|diego|gerardo|male|hombre/i.test(v.name)?1:0);
  return vs.sort((a,b)=>score(b)-score(a))[0]||null;
}
/* Cola de voz: cada frase espera a que termine la anterior. say() devuelve una promesa que se cumple cuando la frase
   terminó de decirse (aviso del navegador, o de la página que la contiene; con un tope de seguridad).
   Prioridad del quiz: la pregunta y la respuesta (sayQuiz) se leen EN EL MOMENTO en que salen en pantalla. Pasan delante
   de la fila; si la voz estaba leyendo una pregunta o respuesta anterior, se corta (ya no corresponde); si leía otra cosa
   (un nombre, un aviso), se corta y vuelve a leerse completa justo después. Así el narrador nunca se desfasa. */
let sayGen=0,sayId=0,sayQ=[],sayCur=null;const sayWait=new Map();
const speechBusy=()=>sayWait.size>0||sayQ.length>0;
let corte=null,sayCorte=false;   // tanda en curso (ver «📺 Tandas»): mientras dura, solo habla la tanda
let sayForce=false;   // 🌦 el clima pedido desde la consola habla aunque el presentador tenga el control
function say(text,pitch=.95,quiz=false){
  text=marca(text);
  if(((CONDUCTOR.on&&!CONDUCTOR.narra)||webLive||radioLive)&&!sayForce)return Promise.resolve();   // 🎛 el presentador tiene el control: habla él
  if(!soundOn||!narr||!text||(corte&&!sayCorte))return Promise.resolve();
  return new Promise(res=>{
    const it={text,pitch,quiz,res,gen:sayGen,again:0};
    if(quiz){
      sayQ=sayQ.filter(x=>{if(x.quiz){x.res();return false;}return true;});   // preguntas/respuestas viejas: fuera
      sayQ.unshift(it);
      const c=sayCur;if(c){if(!c.quiz&&c.again<1){c.cut=true;sayQ.splice(1,0,{text:c.text,pitch:c.pitch,quiz:false,res:c.res,gen:c.gen,again:1});}c.stop?.();}
    }else sayQ.push(it);
    sayPump();
  });
}
const sayQuiz=text=>say(text,.95,true);
function sayPump(){
  if(sayCur||!sayQ.length)return;
  const it=sayQ.shift();if(it.gen!==sayGen){it.res();sayPump();return;}
  sayCur=it;
  speakNow(it.text,it.pitch,it).then(()=>{if(sayCur===it)sayCur=null;if(!it.cut)it.res();sayPump();});
}
/* Vigilante de la voz: en transmisiones largas Chrome/Edge a veces se «atascan» (dicen que siguen hablando pero no
   suena nada) y todas las frases siguientes quedan en cola para siempre. Si una frase no empieza a sonar en 6 s, o
   no termina a tiempo, se cancela la voz para destrabarla y se vuelve a intentar. */
let speakStuck=0;
/* Las voces del navegador (sobre todo las de Google en Chrome) se cortan solas en los textos largos (~15 s):
   se leen frase por frase, en trozos cortos, para que cada página del cuento se escuche completa. */
const voiceChunks=t=>{const out=[];let cur='';for(const f of String(t).split(/(?<=[.!?…;:»])\s+/)){if(cur&&(cur+' '+f).length>170){out.push(cur);cur=f;}else cur=cur?cur+' '+f:f;}if(cur)out.push(cur);return out.flatMap(x=>x.length<=230?[x]:x.split(/(?<=,)\s+/));};
/* La voz lee las horas como se dicen: «1:00 am» → «la una de la mañana», «a las 1» → «a la una», «8:15 pm» → «las ocho y
   cuarto de la noche». Solo cambia lo que se dice (la pantalla sigue con 1:00 am). Las citas bíblicas (Juan 3:16) no se tocan:
   solo se cambian las horas con am/pm o con «la/las/de/desde/a/hasta» delante. */
const HNUM=['doce','una','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once'];
const hDicha=(h,m,per)=>{const w=HNUM[h%12],mm=m===0?'':m===15?' y cuarto':m===30?' y media':` y ${m}`;
  const p=per==null?'':h===0?' de la noche':h<12?' de la mañana':h===12?' del mediodía':h<19?' de la tarde':' de la noche';
  return {art:h%12===1?'la':'las',txt:`${w}${mm}${p}`};};
function habla(t){
  return String(t)
    .replace(/(\b(?:[Aa]|[Dd]e|[Dd]esde|[Hh]asta)\s+)?(?:\b(?:[Ll]as?)\s+)?(\d{1,2}):(\d{2})\s*([ap])\.?\s?m\.?(?![\p{L}])/gu,(all,pre,h,m,ap)=>{
      let H=+h%12;if(ap.toLowerCase()==='p')H+=12;const d=hDicha(H,+m,true);return `${pre||''}${d.art} ${d.txt}`;})
    .replace(/(\b(?:[Aa]|[Dd]e|[Dd]esde|[Hh]asta)\s+)(?:\b[Ll]as?\s+)?(\d{1,2}):(\d{2})(?!\d)/g,(all,pre,h,m)=>{const d=hDicha(+h%12||12,+m,null);return `${pre}${d.art} ${d.txt}`;})
    .replace(/\b([Ll])as\s+(1|uno)\b(?![:\d])/g,'$1a una').replace(/\b([Ll])a\s+(1|uno)\b(?![:\d])/g,'$1a una')
    .replace(/\b([ap])\.\s?m\.(?=\s|$)/g,(x,a)=>a==='a'?'de la mañana':'de la tarde');
}
/* ✨ Karaoke: mientras el narrador lee, se pinta en pantalla la palabra que está diciendo (y quedan encendidas las ya
   dichas). Con las voces que avisan cada palabra (las de Microsoft en Edge, las de Windows) va exacto; con las que no
   avisan (las de Google en Chrome) se calcula al ritmo de la voz. Si el texto dicho no está en pantalla, no pasa nada. */
const kwNorm=w=>w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\p{L}\p{N}]/gu,'');
function kwWrap(el){
  if(el.__kw)return el.__kw;
  const words=[],tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[];
  for(let n;(n=tw.nextNode());)if(n.nodeValue.trim())nodes.push(n);
  for(const n of nodes){const f=document.createDocumentFragment();
    for(const part of n.nodeValue.split(/(\s+)/)){if(!part)continue;if(/^\s+$/.test(part)){f.append(part);continue;}
      const w=document.createElement('k-w');w.textContent=part;f.append(w);const k=kwNorm(part);if(k)words.push({el:w,k});}
    n.replaceWith(f);}
  el.classList.add('kw-box');return el.__kw={words,pos:0};
}
function kwFind(chunk){
  const sw=chunk.split(/\s+/).map(kwNorm).filter(Boolean);if(sw.length<2)return null;
  const head=sw.slice(0,3).join(' ');
  const cands=[...document.querySelectorAll('#yt-stage .ys-page,#yt-stage .ys-nin-page,#yt-stage .ys-line,#yt-stage .ys-expl,#yt-stage .ys-text p,#yt-stage .ys-text h2,#yt-stage .ys-quiz h2,#yt-stage .ys-quiz p,#yt-stage .ys-corte p,#yt-stage .ys-corte b,#yt-stage .yt-captions')]
    .filter(e=>e.offsetParent!==null||e.getClientRects().length);
  for(const el of cands){const t=(el.textContent||'').split(/\s+/).map(kwNorm).filter(Boolean);
    const from=el.__kw?.pos||0;
    for(let i=from;i<=t.length-Math.min(3,sw.length);i++)if(t.slice(i,i+3).join(' ')===head){const K=kwWrap(el);return {K,start:i,sw};}
    if(from)for(let i=0;i<from;i++)if(t.slice(i,i+3).join(' ')===head){const K=kwWrap(el);return {K,start:i,sw};}}
  return null;
}
function kwStart(chunk){
  const f=kwFind(chunk);if(!f)return null;const {K,start,sw}=f;
  const offs=[];{const re=/\S+/g;let m;while((m=re.exec(chunk)))if(kwNorm(m[0]))offs.push(m.index);}
  let last=-1;
  const paint=i=>{i=Math.max(0,Math.min(sw.length-1,i));if(i===last)return;last=i;
    const d=Math.min(K.words.length-1,start+i);
    for(let j=0;j<K.words.length;j++){const c=K.words[j].el.classList;c.toggle('kw-on',j<d);c.toggle('kw-now',j===d);}
    K.pos=d+1;};
  return {paint,atChar:ci=>{let i=0;while(i+1<offs.length&&offs[i+1]<=ci)i++;paint(i);},n:sw.length,
    done:()=>{for(let j=start;j<Math.min(K.words.length,start+sw.length);j++){const c=K.words[j].el.classList;c.add('kw-on');c.remove('kw-now');}K.pos=Math.min(K.words.length,start+sw.length);}};
}
/* 🎙 Tu voz grabada (Estudio de voz, ?voz=1): si el texto que va a decir el narrador ya está grabado con tu voz, suena tu
   grabación en lugar de la voz de la computadora (con las palabras pintándose al ritmo de la grabación). La clave sale del
   texto tal como se dice, así que el estudio y el en vivo siempre coinciden. */
const vozNorm=t=>habla(t).toLowerCase().replace(/[«»"“”]/g,'').replace(/\s+/g,' ').trim();
const vozKey=t=>{const str=vozNorm(t);let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (h2>>>0).toString(16).padStart(8,'0')+(h1>>>0).toString(16).padStart(8,'0');};
const VOZ=new Map();let vozUrl=r=>r;
async function vozLoad(){try{const db=window.ALDEA_DB;if(!db?.configured||params.get('mivoz')==='0')return;const sb=await db.client();
  const {data,error}=await sb.from('voz_narrador').select('clave,ruta,dur_ms');if(error)return;
  vozUrl=r=>sb.storage.from('voz-narrador').getPublicUrl(r).data.publicUrl;VOZ.clear();for(const r of data||[])VOZ.set(r.clave,{url:vozUrl(r.ruta),dur:r.dur_ms});}catch{}}
window.ALDEA_VOZ={key:vozKey,norm:vozNorm,reload:vozLoad,map:VOZ};
function speakRecorded(text,rv,id,item,res){
  const a=new Audio(rv.url);a.preload='auto';a.volume=1;let done=false,T=0;const kw=kwStart(text);
  const fin=()=>{if(done)return;done=true;clearInterval(T);clearTimeout(guard);kw?.done();sayWait.delete(id);if(item)item.stop=null;res();};
  const guard=setTimeout(()=>{try{a.pause();}catch{}fin();},(rv.dur||speakMs(text))*1.5+8000);sayWait.set(id,fin);
  if(item)item.stop=()=>{try{a.pause();}catch{}fin();};
  duckFor(Math.min(30,(rv.dur||speakMs(text))/1000+.5));
  a.onended=fin;a.onerror=fin;
  a.onplaying=()=>{if(kw&&!T)T=setInterval(()=>{const d=a.duration||rv.dur/1000;if(d)kw.paint(Math.floor(a.currentTime/d*kw.n));},90);};
  a.play().catch(fin);
}
function speakNow(text,pitch,item){text=habla(marca(text));
  const rv=VOZ.get(vozKey(text));if(rv&&soundOn)return new Promise(res=>speakRecorded(text,rv,++sayId,item,res));
  return new Promise(res=>{
  const est=speakMs(text),id=++sayId;duckFor(Math.min(20,est/1000+.5));
  const s=window.speechSynthesis,local=!(EMBED&&parent!==window)&&s;
  let done=false,started=false,kick=0;
  const fin=()=>{if(done)return;done=true;clearTimeout(t);clearTimeout(kick);sayWait.delete(id);if(item)item.stop=null;res();};
  /* Cortar esta frase (la pregunta nueva tiene prioridad). */
  if(item)item.stop=()=>{if(done)return;if(local){u0&&(u0.onend=u0.onerror=u0.onstart=null);try{s.cancel();}catch{}}else if(EMBED&&parent!==window)parent.postMessage({yt:'speak-stop'},'*');fin();};
  let u0=null;
  const t=setTimeout(()=>{if(local&&!done){speakStuck++;try{s.cancel();}catch{}}fin();},est*1.6+2500);sayWait.set(id,fin);
  if(!local&&EMBED&&parent!==window){parent.postMessage({yt:'speak',text,pitch,id},'*');   // dentro de la web habla la página: el karaoke va al ritmo calculado
    const kw=kwStart(text);if(kw){const t0=performance.now(),ms=Math.max(800,est-1500),T=setInterval(()=>{if(done){clearInterval(T);kw.done();return;}kw.paint(Math.floor((performance.now()-t0)/ms*kw.n));},90);}
    return;}
  if(!s){clearTimeout(t);setTimeout(fin,est);return;}
  const v=bestVoice(),parts=voiceChunks(text);let k=0;
  const part=()=>{if(done)return;if(k>=parts.length){fin();return;}
    const txt=parts[k++],u=new SpeechSynthesisUtterance(txt);u0=u;if(v)u.voice=v;u.lang=v?.lang||'es-MX';u.rate=1;u.pitch=pitch;
    let kw=null,kwT=0,kwB=false;const kwEnd=()=>{clearInterval(kwT);kw?.done();kw=null;};
    u.onstart=()=>{started=true;kw=kwStart(txt);if(!kw)return;kw.paint(0);const t0=performance.now(),ms=Math.max(600,speakMs(txt)-1800);
      kwT=setInterval(()=>{if(kwB||!kw)return;kw.paint(Math.floor((performance.now()-t0)/ms*kw.n));},90);};
    u.onboundary=e=>{if(!kw||e.name&&e.name!=='word')return;kwB=true;kw.atChar(e.charIndex);};
    u.onend=()=>{kwEnd();part();};u.onerror=()=>{kwEnd();part();};try{s.resume();}catch{}s.speak(u);};
  part();
  // si no empieza a sonar, se destraba la voz y se intenta una vez más desde el principio
  kick=setTimeout(()=>{if(done||started)return;speakStuck++;if(u0)u0.onend=u0.onerror=u0.onstart=null;try{s.cancel();}catch{}k=0;setTimeout(part,150);},6000);
});}
// Chrome corta las frases largas de sus voces en línea a los ~15 s: un pausa/sigue cada 10 s lo evita.
setInterval(()=>{const s=window.speechSynthesis;if(s?.speaking&&!s.paused&&/google/i.test(bestVoice()?.name||'')){s.pause();s.resume();}},10000);
addEventListener('message',e=>{if(e.source===parent&&e.data?.yt==='speak-end')sayWait.get(e.data.id)?.();});
function hush(){sayGen++;for(const x of sayQ.splice(0))x.res();const c=sayCur;sayCur=null;if(c){c.cut=false;c.stop?.();}for(const f of [...sayWait.values()])f();try{window.speechSynthesis?.cancel();}catch{}if(EMBED&&parent!==window)parent.postMessage({yt:'speak-stop'},'*');}
window.speechSynthesis?.getVoices?.();
/* Partidas: 60 s de presentador y luego 10 preguntas. Cada pregunta dura lo que necesita:
   lectura (según sus palabras) + 8 s para responder + respuesta y explicación (según sus palabras).
   El calendario es igual en todas las pantallas: todos ven la misma pregunta en el mismo segundo. */
/* Reloj de los quiz: igual a la hora real, salvo en el Estudio de grabación, que lo corre para empezar justo en una partida. */
let QOFF=0;const qNow=()=>Date.now()+QOFF;
const HOSTS=window.SANTA_QUIZ_HOST||null,PER=10,HOST=HOSTS?.duracion||60000,THINK=8000;
const wc=x=>String(x||'').split(/\s+/).filter(Boolean).length;
/* ⏱ Tiempo para leer cada pregunta y su respuesta COMPLETAS con la voz real (≈0,55 s por palabra y una pausa por cada
   punto o coma). Los números se dicen con varias palabras («1945» → «mil novecientos cuarenta y cinco») y las citas
   bíblicas aún más («Juan 3:16» → «Juan capítulo tres, versículo dieciséis»): se cuentan así para que la voz no se corte. */
const vozW=t=>{let w=0;for(const x of String(t||'').split(/\s+/)){if(!x)continue;if(/\d+:\d+/.test(x)){w+=5;continue;}const d=x.replace(/\D/g,'').length;w+=d>=4?4:d>=2?2:1;}return w;};
const vozP=t=>(String(t||'').match(/[.,!?;:¡¿]/g)||[]).length;
const vozMs=t=>(vozW(t)*.55+vozP(t)*.3)*1000;
const READ=q=>{const o=[q.answer,...q.wrong],t=`Pregunta 10. ${q.question} ${o.map(x=>`A: ${x}.`).join(' ')}`;return Math.max(5000,vozMs(t)+2500);};
const ANS=q=>Math.max(7000,vozMs(`¡La respuesta correcta es la A: ${q.answer}! ${q.explanation||''}`)+3500);
/* Antes de cada partida hay animación de Sabelín. Cada 5 partidas, ese tiempo es el «pase a Santa» (lee 20 nombres en
   Niños Buenos); cada 10, el pase empieza con el «Portal del mundo» (hora y temperatura de los países y días para Navidad).
   Cada 8 partidas (si no toca pase) hay especial: biografías, culturas, obras y cuentos. */
/* Entre partidas: animación corta de Sabelín (3 frases al azar). Cada 3 partidas, el «pase a Santa»; cada 5, el especial
   de 3 minutos; cada 10, el «Portal del mundo» antes de lo que toque. Si coinciden pase y especial, va el pase.
   Todo se calcula de antemano: cada bloque dura lo justo y el en vivo de Santa empieza siempre a su hora. */
const PASE_CADA=ANUAL?1e9:3,PASE=285000,MUNDO_CADA=ANUAL?1e9:10,MUNDO=90000,SEG_CADA=5;
const CORTA=r=>HOSTS?.corta?HOSTS.corta(r,0).total:HOST;
const SCHED=(()=>{const rounds=[];let t=0;const n=Math.floor(QUIZ.length/PER);
  for(let r=0;r<n;r++){const st=t,pase=r%PASE_CADA===PASE_CADA-1,world=r%MUNDO_CADA===MUNDO_CADA-1,seg=!pase&&r%SEG_CADA===SEG_CADA-1;
    const h=(world?MUNDO:0)+(pase?PASE:seg?HOST:CORTA(r));t+=h;const qs=[];
    for(let i=0;i<PER;i++){const q=QUIZ[quizOrder[r*PER+i]],sh=READ(q)+THINK,d=sh+ANS(q);qs.push({s:t,show:sh,d});t+=d;}
    rounds.push({s:st,h,pase,world,seg,qs});}
  return {rounds,total:t};})();
function quizPos(now){
  const R=SCHED.rounds,c=Math.floor(now/SCHED.total),p=now%SCHED.total;let lo=0,hi=R.length-1;
  while(lo<hi){const m=(lo+hi+1)>>1;if(R[m].s<=p)lo=m;else hi=m-1;}
  const r=R[lo],round=c*R.length+lo,startAbs=c*SCHED.total+r.s,prevAbs=lo>0?c*SCHED.total+R[lo-1].s:(c-1)*SCHED.total+R[R.length-1].s;
  if(p-r.s<r.h)return {host:true,round,pos:p-r.s,startAbs,prevAbs,pase:r.pase,world:r.world,seg:r.seg,h:r.h};
  let qn=r.qs.findIndex(x=>p>=x.s&&p<x.s+x.d);if(qn<0)qn=PER-1;const x=r.qs[qn];
  return {host:false,round,qn,t:p-x.s,show:x.show,k:lo*PER+qn};
}
let quizIdx=-1,quizQ=null,quizOpts=[],hostKey='',hostSaid=-1,adminPlan=null;
function partidaDelDia(now,round){if(REC?.partida&&REC.base!=null)return (REC.partida-1)*REC.np+round-REC.base+1;const d=new Date(now),m=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();return round-quizPos(m).round+1;}
let champs=[],champSeen=new Set(),champPending=[],scoreWatch=false;
let champT=null;
function scoreRow(r,old){if(!r||champSeen.has(r.id))return;champSeen.add(r.id);champs.unshift(r);champs.length=Math.min(champs.length,8);if(old)return;
  champPending.push(r);clearTimeout(champT);champT=setTimeout(()=>{const list=champPending.splice(0);if(!list.length)return;
    popShow({cls:'champ',title:'🏆 Campeones de la partida',html:`<div class="ys-pop-champs">${list.map(x=>`<span>${esc(x.nombre)} <b>${x.puntaje}/10</b>${x.lugar?` <small>📍 ${esc(x.lugar)}</small>`:''}</span>`).join('')}</div>`,speech:champText(list,8)});},1500);}
/* Avisos al aire (campeones, frases y preguntas de /admin): uno tras otro, se ven y se leen en voz alta */
let popQ=[],popBusy=false,msgWatch=false;
const speakMs=t=>HOSTS?.dur?HOSTS.dur(t):Math.round((String(t).split(/\s+/).length*.43+2.2)*1000);
function popShow(it){popQ.push(it);if(!popBusy)popNext();}
function popNext(){const it=popQ.shift();if(!it){popBusy=false;return;}popBusy=true;
  const el=document.createElement('div');el.className='ys-pop ys-pop-'+it.cls;
  el.innerHTML=`<div class="ys-pop-card"><span class="ys-chip">${esc(it.title)}</span>${it.html}${it.foot?`<p class="ys-pop-foot">${esc(it.foot)}</p>`:''}</div>`;
  stage.append(el);say(it.speech);const ms=Math.max(9000,speakMs(it.speech)+(it.extra||3000));
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>{el.remove();popNext();},600);},ms);}
/* Desde /admin: 'animacion' = frases para la animación entre partidas (en fila, salen en la siguiente animación;
   si no hay, salen las del sistema) · 'promo' = promoción de libros (sale en grande en el en vivo «Colores»). */
const animQ=[],promoQ=[];
function msgRow(r){const preg=r.tipo==='pregunta',t=String(r.texto||'').trim();if(!t)return;
  if(r.tipo==='animacion'){animQ.push(t);return;}
  if(r.tipo==='promo'){promoQ.push(t);return;}
  popShow(preg?{cls:'preg',title:'❓ Pregunta para el público',html:`<p class="ys-pop-text">${esc(t)}</p>`,foot:'¡Respondan en los comentarios!',speech:`Pregunta para el público: ${t} ¡Respondan en los comentarios!`,extra:12000}
    :{cls:'frase',title:'💬 Mensaje de la aldea',html:`<p class="ys-pop-text">${esc(t)}</p>`,speech:t});}
function startMsgWatch(){if(!msgWatch&&window.ALDEA_DB?.configured&&window.ALDEA_DB.watchMessages){msgWatch=true;window.ALDEA_DB.watchMessages(msgRow).catch(()=>{msgWatch=false;});}}
function startScoreWatch(){if(!scoreWatch&&window.ALDEA_DB?.configured&&window.ALDEA_DB.watchScores){scoreWatch=true;window.ALDEA_DB.watchScores(scoreRow).catch(()=>{scoreWatch=false;});}}
function champText(list,max=6){const t=list.slice(0,max).map(r=>`${r.nombre}${r.lugar?`, desde ${r.lugar},`:''} con ${r.puntaje} de 10`);
  const mas=list.length-t.length,y=mas?`; y a ${mas===1?'1 campeón más':mas+' campeones más'}: ¡miren sus nombres en pantalla!`:'.';
  return `¡Campeones de la partida! Felicidades a ${mas||t.length<2?t.join('; a '):t.slice(0,-1).join('; a ')+' y a '+t.at(-1)}${y} ¡Los estamos escuchando y Santa está muy orgulloso!`;}
function startElfWatch(){if(!elfWatch&&window.ALDEA_DB?.configured&&window.ALDEA_DB.watchElf){elfWatch=true;window.ALDEA_DB.watchElf(elfRow).catch(()=>{elfWatch=false;});}}
/* 📺 Cinta única: la antigua franja «Lista de los buenos» ya no se muestra.
   Los nombres que llegan pasan a la cinta principal (verde «📜 EN VIVO») durante 15 minutos. */
let tkNames=[];
function renderBand(){
  const band=$('#yt-names');if(band)band.hidden=true;
  if(bandQ.length&&!letterBusy){const list=bandQ.splice(0);const now=Date.now();
    list.forEach(r=>tkNames.unshift({texto:r.nombre,lugar:r.lugar,t:now}));tkNames.length=Math.min(tkNames.length,30);
    try{refreshTicker(true);}catch(e){}}
}
/* Especial de la Academia Mágica (cada 5 partidas, en lugar de la animación de 3 minutos):
   biografías, culturas del mundo, obras literarias y cuentos cortos (segmentos-data.js).
   Orden al azar pero igual en todas las pantallas; no se repite ninguno hasta pasar por todos. */
const SEGS=(window.SANTA_SEGMENTS||[]).filter(sinNav);
const SEG_T={bio:'📜 Biografía',cultura:'🌍 Culturas del mundo',obra:'📚 Obra literaria',cuento:'📖 Cuento corto'};
const segOrder=(()=>{const r=rng(20261130),a=SEGS.map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;})();
function segIntro(s){return s.tipo==='bio'?`¡Llegó el especial de la Academia Mágica! Cada cinco partidas, Sabelín les cuenta algo distinto. Hoy conoceremos la vida de ${s.titulo}.`
  :s.tipo==='cultura'?`¡Llegó el especial de la Academia Mágica! Hoy viajamos por el mundo para conocer ${s.titulo}.`
  :s.tipo==='obra'?`¡Llegó el especial de la Academia Mágica! Hoy les cuento de qué trata una obra muy famosa: ${s.titulo}.`
  :`¡Llegó el especial de la Academia Mágica! Pónganse cómodos, que Sabelín les cuenta un cuento: ${s.titulo}.`;}
function segPlan(s,num){
  const outro=`Y así termina nuestro especial. Si les gustó, compartan La aldea mágica con sus amigos y familiares y juntos seamos más. ¡Prepárense, Genios de la Aldea, que la partida ${num} empieza en unos segundos!`;
  const mid=s.tipo==='cuento'?'¿Qué creen que pasará después? Escríbanlo en el chat mientras seguimos con el cuento.':'¿Qué les parece hasta ahora? Escriban en el chat qué dato les sorprendió más.';
  const ps=[...s.parrafos],half=Math.ceil(ps.length/2),items=[segIntro(s),...ps.slice(0,half),mid,...ps.slice(half)];
  const lim=HOST-1000-HOSTS.dur(outro),plan=[];let t=1500;
  for(const text of items){const d=HOSTS.dur(text);if(t+d>lim)break;plan.push({t,text,d,extra:text===mid});t+=d;}
  // el tiempo que sobra se reparte en pausas iguales entre las partes, para que el especial llene los 3 minutos
  const gap=Math.max(0,(lim-t)/plan.length);plan.forEach((it,i)=>{it.t+=Math.round(gap*i);});
  plan.push({t:lim,text:outro,fin:true});return plan;}
function segTick(P,num){
  const s=SEGS[segOrder[Math.floor(P.round/SEG_CADA)%SEGS.length]],plan=segPlan(s,num),key='s'+P.round,pos=P.pos;
  if(hostKey!==key){hostKey=key;quizIdx=-1;hostSaid=-1;
    show.innerHTML=`<div class="ys-quiz ys-host ys-seg"><span class="ys-chip">${SEG_T[s.tipo]||'✨ Especial'} · Especial de la Academia Mágica</span><h2 class="ys-seg-title">${esc(s.titulo.charAt(0).toUpperCase()+s.titulo.slice(1))}</h2>${s.sub?`<p class="ys-seg-sub">${esc(s.sub)}</p>`:''}<p class="ys-line"></p><p class="ys-seg-prog"></p><p class="ys-chat ys-start"></p></div>`;}
  let idx=-1;for(let i=0;i<plan.length;i++)if(pos>=plan[i].t)idx=i;
  const line=show.querySelector('.ys-line');
  if(line&&idx>=0&&line.dataset.i!==String(idx)){const it=plan[idx];line.dataset.i=idx;line.textContent=it.text;
    line.classList.remove('in');void line.offsetWidth;line.classList.add('in');
    const partes=plan.filter((p,i)=>i>0&&!p.fin&&!p.extra),n=partes.indexOf(it)+1;
    show.querySelector('.ys-seg-prog').textContent=idx===0?'':it.fin?'✨ Fin del especial':it.extra?'💬 ¡Cuéntanos en el chat!':`Parte ${n} de ${partes.length}`;
    if(pos-it.t<1500&&hostSaid!==idx){hostSaid=idx;say(it.text);}}
  const left=Math.ceil((HOST-pos)/1000),st=show.querySelector('.ys-start');
  if(st)st.textContent=`⏱ La partida ${num} empieza en ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;
}
/* ---------- Pase a Santa (cada 3 partidas, en lugar de la animación antes de la partida) ----------
   0–7 s: anuncio mágico en toda la pantalla · 7–25 s: Sabelín da el pase · 25 s: Niños Buenos y Santa saluda (audio)
   · 20 nombres (10 s cada uno) · Santa se despide (audio) · vuelve el quiz: Sabelín agradece y empieza la partida. */
const PASE_SRC='assets/en-vivo/pase-santa/',PASE_INI=['santa-inicio-1.mp3','santa-inicio-2.mp3'],PASE_FIN=['santa-cierre-1.mp3','santa-cierre-2.mp3'];
const PT={sab:7000,lista:25000,nombres:44000,cierre:244000,vuelta:262000,regreso:263000};
const PASE_SAB=['¡Genios de la Aldea, atención! Vamos a hacer una breve pausa en nuestro en vivo para dar pase a Santa Claus, que tiene saludos muy especiales para los niños del mundo. ¡Adelante, querido Santa!',
  '¡Una pausa mágica, Genios de la Aldea! Desde su taller en el Polo Norte, Santa Claus quiere saludar a los niños del mundo. ¡Te damos el pase, Santa!',
  '¡Atención, familia de la aldea! Las campanas anuncian una visita muy especial: Santa Claus tiene saludos para todos los niños. ¡Adelante, Santa!',
  '¡Shhh! Escuchen… ¡son los cascabeles del trineo! Hacemos una pausa en el quiz porque Santa Claus tiene un mensaje para los niños buenos. ¡Adelante, Santa!',
  '¡Qué emoción, Genios de la Aldea! Llegó la actualización de los Niños Buenos. Pausamos un momentito el quiz y le damos el pase a nuestro querido Santa Claus.',
  '¡Atención, atención! El gran libro de la Lista de los Buenos acaba de abrirse. Santa Claus quiere leer nombres de niños de todo el mundo. ¡Te escuchamos, Santa!'];
const PASE_VUELTA=['¡Gracias, mi querido Santa! Genios de la Aldea, continuamos compartiendo conocimiento. Preparen la mente, que el quiz sigue ahora mismo.',
  '¡Gracias, Santa! ¡Qué bonito escuchar tantos nombres! Genios de la Aldea, volvemos a la Academia Mágica: ¡que empiece la siguiente partida!',
  '¡Muchas gracias, querido Santa! Y ahora, Genios de la Aldea, seguimos aprendiendo juntos. Compartan La aldea mágica con sus amigos y familiares, y juntos seamos más. ¡A jugar!',
  '¡Gracias, Santa Claus! Felicidades a todos los niños que escucharon su nombre. Y ahora, Genios de la Aldea, ¡volvemos al quiz!',
  '¡Qué lindo momento! Gracias, Santa. Genios de la Aldea, cuenten sus aciertos desde cero, porque empieza una nueva partida.'];
let paseOn=false,paseKey='',paseDone=new Set(),paseAudio=null;
/* Videos del pase (sin sonido, para no cruzarse con las voces): cada uno se repite 3 veces seguidas y se alternan.
   Van con el reloj del pase, así todas las pantallas ven el mismo cuadro. Solo estos videos (no los del polvo). */
const PASE_VIDS=(V?['pase-vertical-1.mp4','pase-vertical-2.mp4']:['pase-horizontal-1.mp4']).map(f=>({src:PASE_SRC+f,dur:7.93,rep:3}));
/* Nombres del pase: salen del bolso de Santa. Se abre un pequeño portal de luz en el bolso y el nombre sube hasta el cielo,
   justo cuando Santa lo dice; al llegar arriba se escribe con polvo de estrellas como siempre (live-names con setRise). */
const BAG_RISE=1.4,BAG=V?{bx:540,by:1330,nx:540,ny:440,fs:112,w:980}:{bx:1015,by:755,nx:960,ny:405,fs:120,w:1300};
function bagRise(name){
  const n=String(name||'').trim();if(!n)return;
  const fs=Math.round(Math.min(BAG.fs,BAG.w/Math.max(1,[...n].length*.52)));
  const el=document.createElement('div');el.className='ys-bag';
  ['bx','by','nx','ny'].forEach(k=>el.style.setProperty('--'+k,BAG[k]+'px'));el.style.setProperty('--fs',fs+'px');el.style.setProperty('--rise',BAG_RISE+'s');
  let sp='';for(let i=0;i<22;i++)sp+=`<i style="--a:${(i*360/22)|0}deg;--d:${(60+(i*37)%90)}px;--t:${((i*.07)%.6).toFixed(2)}s;--z:${12+(i%4)*7}px">✦</i>`;
  let tr='';for(let i=0;i<10;i++)tr+=`<i style="--f:${(i/10).toFixed(2)};--t:${(i*BAG_RISE/12).toFixed(2)}s">✧</i>`;
  el.innerHTML=`${PORTAL_FX?`<video class="ys-bag-fx" src="${esc(vcSrc(PORTAL_FX))}" muted playsinline autoplay></video>`:''}<div class="ys-bag-glow"></div><div class="ys-bag-sparks">${sp}</div><div class="ys-bag-trail">${tr}</div><p class="ys-bag-name">${esc(n)}</p>`;
  stage.append(el);el.querySelector('.ys-bag-fx')?.play().catch(()=>{});
  setTimeout(()=>el.remove(),BAG_RISE*1000+1400);
}function paseVideo(posMs){
  const total=PASE_VIDS.reduce((s,v)=>s+v.dur*v.rep,0);if(!total)return;
  let t=(((posMs-PT.lista)/1000)%total+total)%total,it=PASE_VIDS[0];
  for(const v of PASE_VIDS){if(t<v.dur*v.rep){it=v;break;}t-=v.dur*v.rep;}
  const off=t%it.dur,el=act,now=Date.now();
  const setSrc=(url,stage)=>{el.src=url;el.dataset.src=it.src;el.dataset.pv=stage;el._pvAt=now;el.loop=true;el.muted=true;
    const go=()=>{el.currentTime=(((Date.now()-now)/1000)+off)%it.dur;el.play().catch(()=>{});};if(el.readyState>=1)go();else el.addEventListener('loadedmetadata',go,{once:true});};
  if(el.dataset.src!==it.src){setSrc(vcSrc(it.src),'1');   // desde la memoria si ya se descargó
    idle.pause();current=-1;$('#yt-title').textContent='🎅 Santa saluda a los niños del mundo';}
  else if(el.dataset.pv==='alt'){}   // video de respaldo: corre solo, sin sincronizar
  else if(el.dataset.pv!=='ok'){
    /* Vigilante: si el video del pase no arranca en 4 s (o da error), se pide por la dirección normal;
       si tampoco, se muestra un video normal de Santa para que la pantalla nunca quede negra. */
    const bad=el.error||(el.readyState<2&&now-(el._pvAt||now)>4000);
    if(el.readyState>=2&&!el.error)el.dataset.pv='ok';
    else if(bad&&el.dataset.pv==='1'){console.warn('[pase] el video no carga, uso la dirección normal',it.src);setSrc(it.src,'2');}
    else if(bad&&el.dataset.pv==='2'){const alt=items[0]||LAP[0];console.warn('[pase] el video del pase no carga, muestro otro video de Santa');
      if(alt){el.src=alt.src;el.dataset.pv='alt';el.loop=true;el.muted=true;el.play().catch(()=>{});}}
  }else{
    if(el.readyState<2||el.error){el._stall=el._stall||now;if(now-el._stall>6000){el._stall=0;console.warn('[pase] el video se trabó, lo recargo');setSrc(it.src,'2');}}   // se trabó a mitad: se recarga
    else{el._stall=0;softSync(el,off,it.dur);}
  }
  if(el.classList.contains('off')||!idle.classList.contains('off'))showVid(el);   // el video del pase siempre visible
  el.muted=true;el.loop=true;if(el.paused&&el.readyState>=2)el.play().catch(()=>{});
}
const paseAt=(P,i,list)=>list[(P.round*7+i)%list.length];
function pasePlay(src,sec){if(!soundOn)return;try{paseAudio?.pause();paseAudio=new Audio(PASE_SRC+src);paseAudio.volume=1;paseAudio.play().catch(()=>{});duckFor(sec);}catch{}}
function paseOnce(k,fn){const key=paseKey+'|'+k;if(paseDone.has(key))return;paseDone.add(key);fn();}
function paseMagic(on){let m=$('#ys-magic');
  if(on&&!m){m=document.createElement('div');m.id='ys-magic';m.className='ys-magic';
    const words='Santa solicita hacer un anuncio especial'.split(' ');let d=0;
    m.innerHTML=`<div class="ys-magic-stars">${Array.from({length:40},(_,i)=>`<i style="left:${(i*37)%100}%;top:${(i*53)%100}%;--t:${(i%8)*.35}s;--z:${18+(i%5)*10}px">${'✦✧✨★'[i%4]}</i>`).join('')}</div>
      <p class="ys-magic-top">✨ ¡Atención, Genios de la Aldea! ✨</p>
      <h2 class="ys-magic-title">${words.map(w=>`<span class="w">${[...w].map(ch=>`<span style="--d:${(d++)*.06}s">${esc(ch)}</span>`).join('')}</span>`).join(' ')}</h2>
      <p class="ys-magic-sub">🎅 El Polo Norte tiene noticias para los niños del mundo 🎄</p>`;
    stage.append(m);requestAnimationFrame(()=>m.classList.add('in'));destello(.6);}
  else if(!on&&m){m.classList.add('out');setTimeout(()=>m.remove(),700);}}
function paseCard(P,num,kind,text){const k=kind+P.round;if(show.dataset.pase===k)return;show.dataset.pase=k;hostKey='p'+P.round;
  show.innerHTML=`<div class="ys-quiz ys-host ys-pase"><span class="ys-chip">🎅 Pase especial · Actualización de los Niños Buenos</span><p class="ys-kind">${kind==='ida'?'🎙️ Sabelín da el pase a Santa':'🎙️ Sabelín agradece a Santa'}</p><p class="ys-line in">${esc(text)}</p><p class="ys-chat ys-start"></p></div>`;}
function paseTick(P,num){
  if(paseKey!=='r'+P.round){paseKey='r'+P.round;paseDone=new Set();}
  // cada 10 partidas: primero el Portal del mundo y después el pase de siempre
  if(P.world){if(P.pos<MUNDO){if(paseOn){paseOn=false;route('quiz',undefined,true);}worldTick(P,num);return;}worldClose();P={...P,pos:P.pos-MUNDO,h:P.h-MUNDO};}
  const pos=P.pos;
  // fase 1: anuncio mágico
  if(pos<PT.sab){if(paseOn){paseOn=false;route('quiz',undefined,true);}paseMagic(true);return;}
  paseMagic(false);
  // fase 2: Sabelín da el pase
  if(pos<PT.lista){if(mode!=='quiz')return;const t=paseAt(P,0,PASE_SAB);paseCard(P,num,'ida',t);if(pos-PT.sab<2500)paseOnce('sab',()=>say(t));return;}
  // fases 3 a 5: en vivo de los Niños Buenos con Santa
  if(pos<PT.vuelta){
    if(mode!=='lista'){paseOn=true;route('lista',undefined,true);}
    const tag=$('#ys-pase-tag')||(()=>{const e=document.createElement('div');e.id='ys-pase-tag';e.className='ys-pase-tag';e.innerHTML='<span>🎅</span><b>Mensaje especial de Santa en vivo</b>';stage.append(e);return e;})();tag.hidden=false;
    paseVideo(pos);
    /* Ningún nombre en pantalla mientras Santa no lo diga: el cielo de nombres solo corre en la fase de nombres. */
    if(pos<PT.nombres){namer?.stop();if(pos-PT.lista<2500)paseOnce('ini',()=>pasePlay(paseAt(P,1,PASE_INI),19));}
    else if(pos<PT.cierre){paseOnce('nombres',()=>{namer?.setRise(BAG_RISE);namer?.setSound(soundOn);namer?.start({fresh:true});});}
    else{namer?.stop();if(pos-PT.cierre<2500)paseOnce('fin',()=>pasePlay(paseAt(P,2,PASE_FIN),17));}
    return;}
  // fase 6: vuelve el quiz y Sabelín agradece
  const tag=$('#ys-pase-tag');if(tag)tag.hidden=true;
  if(mode!=='quiz'){paseOn=false;route('quiz',undefined,true);return;}
  const t=paseAt(P,3,PASE_VUELTA);paseCard(P,num,'vuelta',t);if(pos-PT.regreso<2500)paseOnce('vuelta',()=>say(t));
  const left=Math.ceil((P.h-pos)/1000),st=show.querySelector('.ys-start');if(st)st.textContent=`⏱ La partida ${num} empieza en ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;
}
/* Prueba: con ?pase=1 el pase empieza al abrir la página (para ensayarlo sin esperar). */
const PASE_TEST=params.get('pase')==='1'||params.get('mundo')==='1'?Date.now():0,MUNDO_TEST=params.get('mundo')==='1';
function pasePos(now){const P=quizPos(now),h=PASE+(MUNDO_TEST?MUNDO:0);if(PASE_TEST&&now-PASE_TEST<h)return {...P,host:true,pase:true,world:MUNDO_TEST,pos:now-PASE_TEST,h,round:P.round};return P;}
/* ---------- Portal del mundo (cada 10 partidas, antes del pase o del especial): hora y temperatura de los países y días para Navidad ----------
   La hora se calcula aquí con la zona horaria de cada capital; la temperatura viene de Open-Meteo (sin clave), una vez por portal. */
const MUNDO_P=window.ALDEA_MUNDO||[],MUNDO_INTRO=7000,MUNDO_OUT=6000,MUNDO_PAGE=V?12:16;
const MUNDO_PAGES=Math.max(1,Math.ceil(MUNDO_P.length/MUNDO_PAGE)),MUNDO_PT=(MUNDO-MUNDO_INTRO-MUNDO_OUT)/MUNDO_PAGES;
const FLAGS_LOCAL=new Set('ad,ar,at,au,be,bo,br,ca,ch,cl,cn,co,cr,cu,de,do,ec,es,fr,gb,gq,gt,hn,ie,il,in,it,jp,kr,ma,mx,ni,nl,no,nz,pa,pe,ph,pr,pt,py,se,sv,us,uy,ve,za'.split(','));
const flagUrl=c=>FLAGS_LOCAL.has(c)?`assets/banderas/${c}.svg`:`https://cdn.jsdelivr.net/gh/lipis/flag-icons@7.2.3/flags/4x3/${c}.svg`;
const wIcon=c=>c==null?'':c===0?'☀️':c<=2?'🌤️':c===3?'☁️':c<=48?'🌫️':c<=57?'🌦️':c<=67?'🌧️':c<=77?'❄️':c<=82?'🌧️':c<=86?'🌨️':'⛈️';
let worldKey='',worldTemps=null,worldSaid=new Set(),worldFetchAt=0;
const tzFmt={};function tzTime(tz){try{return (tzFmt[tz]||(tzFmt[tz]=new Intl.DateTimeFormat('es',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}))).format(new Date());}catch{return '--:--';}}
async function worldFetch(){
  if(worldTemps&&Date.now()-worldFetchAt<1800000)return;worldFetchAt=Date.now();
  try{const lat=MUNDO_P.map(p=>p[3]).join(','),lon=MUNDO_P.map(p=>p[4]).join(',');
    const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`);
    const j=await r.json(),arr=Array.isArray(j)?j:[j];
    worldTemps=arr.map(x=>x?.current?{t:Math.round(x.current.temperature_2m),c:x.current.weather_code}:null);
  }catch{worldTemps=worldTemps||[];}
}
function worldClose(){const m=$('#ys-world');if(m&&!m.classList.contains('out')){m.classList.add('out');setTimeout(()=>m.remove(),800);}worldKey='';}
function worldTick(P,num){
  const pos=P.pos,d=countdown(),dias=d.xmas?0:d.days,key='w'+P.round;let m=$('#ys-world');
  if(worldKey!==key||!m){worldKey=key;worldSaid=new Set();m?.remove();worldFetch();
    m=document.createElement('div');m.id='ys-world';m.className='ys-world';
    let sp='';for(let i=0;i<36;i++)sp+=`<i style="--a:${i*10}deg;--r:${(36+(i*7)%30)}%;--t:${((i*.13)%1.4).toFixed(2)}s;--z:${16+(i%5)*8}px">✦</i>`;
    m.innerHTML=`<div class="ys-world-portal"><div class="ys-world-swirl"></div><div class="ys-world-ring"></div><div class="ys-world-sparks">${sp}</div>${PORTAL_FX?`<video class="ys-world-fx" src="${esc(vcSrc(PORTAL_FX))}" muted playsinline autoplay></video>`:''}</div>
      <div class="ys-world-in"><p class="ys-world-kicker">✨ Portal del mundo ✨</p><h2 class="ys-world-title">🌍 La hora y el clima en el mundo, ahora</h2>
      <p class="ys-world-xmas">🎄 ${d.xmas?'¡Hoy es Navidad!':`Faltan <b>${dias}</b> ${dias===1?'día':'días'} para Navidad`} 🎁</p>
      <div class="ys-world-grid"></div><p class="ys-world-foot"></p></div>`;
    stage.append(m);requestAnimationFrame(()=>m.classList.add('in'));m.querySelector('.ys-world-fx')?.play().catch(()=>{});destello(.6);chime();}
  m.classList.toggle('show',pos>=2200);
  // páginas de países: bandera, país, capital, hora local y temperatura
  const page=Math.max(0,Math.min(MUNDO_PAGES-1,Math.floor((pos-MUNDO_INTRO)/MUNDO_PT))),grid=m.querySelector('.ys-world-grid'),pk=String(page)+(worldTemps?'t':'');
  if(pos>=MUNDO_INTRO-1500&&grid.dataset.p!==pk){const first=grid.dataset.page!==String(page);grid.dataset.p=pk;grid.dataset.page=String(page);
    grid.innerHTML=MUNDO_P.slice(page*MUNDO_PAGE,(page+1)*MUNDO_PAGE).map((p,i)=>{const w=worldTemps?.[page*MUNDO_PAGE+i];
      return `<div class="ys-wc" style="--i:${i}"><img src="${esc(flagUrl(p[0]))}" alt="" loading="eager"><span class="ys-wc-n"><b>${esc(p[1])}</b><small>${esc(p[2])}</small></span><span class="ys-wc-t" data-tz="${esc(p[5])}">${tzTime(p[5])}</span><span class="ys-wc-c">${w?`${wIcon(w.c)} ${w.t}°C`:worldTemps?'—':'···'}</span></div>`;}).join('');
    if(first){grid.classList.remove('flip');void grid.offsetWidth;grid.classList.add('flip');}}
  for(const el of grid.querySelectorAll('.ys-wc-t'))el.textContent=tzTime(el.dataset.tz);
  m.querySelector('.ys-world-foot').textContent=pos<MUNDO_INTRO?'Abriendo el portal…':`Página ${page+1} de ${MUNDO_PAGES} · ${MUNDO_P.length} países · ¿Qué hora es donde estás? ¡Escríbelo en el chat!`;
  const once=(k,f)=>{if(!worldSaid.has(k)){worldSaid.add(k);f();}};
  if(pos<4000)once('in',()=>say(`¡Se abre el Portal del mundo, Genios de la Aldea! Veamos qué hora es y qué clima hace ahora mismo en todos los países. ${d.xmas?'¡Y hoy es Navidad!':`¡Y recuerden: faltan ${dias} ${dias===1?'día':'días'} para Navidad!`}`));
  if(pos>=MUNDO-MUNDO_OUT&&pos<MUNDO-2000)once('out',()=>say('¿Qué hora es en tu país? Escríbelo en el chat. ¡Y ahora, atención, que Santa Claus tiene un anuncio especial!'));
}
/* Mientras el pase muestra a los Niños Buenos, el reloj del quiz sigue mandando (para volver a tiempo). */
setInterval(()=>{if(!paseOn)return;const now=qNow(),P=pasePos(now);if(P.host&&P.pase)paseTick(P,partidaDelDia(now,P.round));else{paseOn=false;const tag=$('#ys-pase-tag');if(tag)tag.hidden=true;route('quiz',undefined,true);}},250);
function quizTick(){
  if(!QUIZ.length||!SCHED.rounds.length)return;
  startElfWatch();startScoreWatch();renderBand();
  const now=qNow(),L=Y[lang];let P=pasePos(now);const num=partidaDelDia(now,P.round);
  if(P.host&&P.pase){paseTick(P,num);return;}   // cada 3 partidas: pase a Santa con los Niños Buenos (el portal va dentro)
  if(P.host&&P.world){if(P.pos<MUNDO){worldTick(P,num);return;}worldClose();P={...P,pos:P.pos-MUNDO,h:P.h-MUNDO};}   // cada 10: Portal del mundo
  if(P.host&&HOSTS&&SEGS.length&&P.seg){segTick(P,num);return;}   // cada 5 partidas: especial de 3 minutos
  if(P.host&&HOSTS){
    const cp=HOSTS.corta?HOSTS.corta(P.round,num):null,HL=P.h,key='h'+P.round,pos=P.pos;
    if(hostKey!==key){
      hostKey=key;quizIdx=-1;hostSaid=-1;adminPlan=null;
      // frases escritas en /admin: reemplazan a las del sistema (las que no caben, quedan para la siguiente animación)
      if(animQ.length&&cp){const fin=cp.plan.at(-1),dF=HOSTS.dur(fin.texto),lim=HL-600-dF,pl=[];let t=1200;
        while(animQ.length){const d=HOSTS.dur(animQ[0]);if(pl.length&&t+d>lim)break;pl.push({t,tipo:'admin',texto:animQ.shift()});t+=d;}
        pl.push({t:Math.max(Math.min(t,HL-dF-300),pl.at(-1).t+1500),tipo:'final',texto:fin.texto});adminPlan=pl;}
      show.innerHTML=`<div class="ys-quiz ys-host"><span class="ys-chip">🎅 Sabelín · ${esc(L.quiz)} · Partida ${num}</span><p class="ys-kind"></p><p class="ys-line"></p>${window.YT_CHAT?.boardHtml()||''}<div class="ys-score">🏆 ¿Cuántas acertaste? Escríbelo en los comentarios: <b>__ / 10</b></div><div class="ys-champs" hidden></div><p class="ys-chat ys-start"></p></div>`;
      {const bs=window.YT_CHAT?.boardSpeech();if(bs)say(bs);}
    }
    const plan=adminPlan||(cp?cp.plan:HOSTS.build(P.round,num,false));
    let idx=-1;for(let i=0;i<plan.length;i++)if(pos>=plan[i].t)idx=i;
    const line=show.querySelector('.ys-line');
    if(line&&idx>=0&&line.dataset.i!==String(idx)){
      const it=plan[idx],slot=(plan[idx+1]?.t??HL)-it.t,champNow=false&&slot,text=champNow?champText(champPending.splice(0),Math.max(1,Math.floor((slot/1000-7)/4.5))):typeof it.texto==='function'?it.texto():it.texto;
      line.dataset.i=idx;line.textContent=text;show.querySelector('.ys-kind').textContent=champNow?'🏆 Campeones de la partida':it.tipo==='admin'?'💬 Mensaje de la aldea':HOSTS.tipos[it.tipo]||'';
      line.classList.remove('in');void line.offsetWidth;line.classList.add('in');
      if(pos-it.t<1500&&hostSaid!==idx){hostSaid=idx;say(text);}
    }
    const ch=show.querySelector('.ys-champs'),sc=show.querySelector('.ys-score');
    if(ch){const recent=champs.filter(r=>Date.now()-new Date(r.creado).getTime()<15*60000),k=recent.map(r=>r.id).join(',');
      if(ch.dataset.k!==k){ch.dataset.k=k;ch.hidden=!recent.length;sc.hidden=!!recent.length;ch.innerHTML=`<strong>🏆 Campeones de la partida</strong>${recent.map(r=>`<span>${esc(r.nombre)} <b>${r.puntaje}/10</b>${r.lugar?` <small>${esc(r.lugar)}</small>`:''}</span>`).join('')}`;}}
    const left=Math.max(0,Math.ceil((HL-pos)/1000)),st=show.querySelector('.ys-start');
    if(st)st.textContent=`⏱ La partida ${num} empieza en ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;
    return;
  }
  if(P.host)return;
  const {qn,t,show:QSHOW}=P,k=P.round*PER+qn;
  if(k!==quizIdx){
    quizIdx=k;hostKey='';const q=QUIZ[quizOrder[P.k]],r=rng(P.k*7919+13);
    const opts=[q.answer,...q.wrong].map(o=>[r(),o]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);quizQ=q;quizOpts=opts;
    if(t<4000)sayQuiz(citaVoz(`Pregunta ${qn+1}. ${q.question} ${opts.map((o,i)=>`${'ABCD'[i]}: ${o}.`).join(' ')}`));
    show.innerHTML=`<div class="ys-quiz"><span class="ys-chip">🎯 Partida ${num} · Pregunta ${qn+1} de ${PER} · ${esc(CAT[q.category]||q.category)}</span><h2>${esc(q.question)}</h2><ol class="ys-opts">${opts.map((o,i)=>`<li data-ok="${o===q.answer}"><b>${'ABCD'[i]}</b><span>${esc(o)}</span></li>`).join('')}</ol><div class="ys-timer"><i></i><span></span></div><p class="ys-expl"><strong>${esc(L.ok)}</strong> ${esc(q.explanation||'')}</p><p class="ys-chat">${esc(L.chat)}</p></div>`;
  }
  window.YT_CHAT?.open('q'+P.round+'-'+qn,'q'+P.round,'Partida '+num,quizOpts.length,quizOpts.indexOf(quizQ.answer),now-t,show.firstElementChild);
  const box=show.firstElementChild;if(!box||box.classList.contains('ys-host'))return;
  let ban=box.querySelector('.ys-banner');const showBan=now%300000<15000;
  if(showBan&&!ban){ban=document.createElement('p');ban.className='ys-banner';ban.textContent='📤 Invita a tu familia: comparte La aldea mágica con tus amigos y familiares y juntos seamos más.';box.prepend(ban);}
  else if(!showBan&&ban)ban.remove();
  box.querySelector('.ys-timer span').textContent=t<QSHOW?Math.ceil((QSHOW-t)/1000):'✓';
  box.querySelector('.ys-timer i').style.width=Math.max(0,(QSHOW-t)/QSHOW*100)+'%';
  if(t>=QSHOW&&!box.classList.contains('reveal')){box.classList.add('reveal');chime();window.YT_CHAT?.reveal(now-(t-QSHOW),say);
    if(quizQ&&t<QSHOW+2500){const i=quizOpts.indexOf(quizQ.answer);setTimeout(()=>sayQuiz(citaVoz(`¡La respuesta correcta es la ${'ABCD'[i]}: ${quizQ.answer}! ${quizQ.explanation||''}`)),600);}}
}
/* ---------- Quiz Bíblico: 500 preguntas de la Biblia hebrea (de Génesis a Malaquías) ----------
   Misma ventana que el quiz, pero sin nada de Santa: fondo de imagen bíblica según el tema de cada pregunta
   (assets/biblia/<tema>.webp; si aún no existe, un fondo de pergamino y cielo nocturno). Partidas de 10 preguntas con
   una presentación corta entre partidas. Va con el reloj: todas las pantallas ven la misma pregunta al mismo tiempo. */
const BIB=window.ALDEA_QUIZ_BIBLIA||[],BIBL=window.ALDEA_LIBROS_BIBLIA||{},BIB_INTRO=22000;
const bibOrder=(()=>{const r=rng(20261201),a=BIB.map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  for(let i=1;i<a.length;i++)if(BIB[a[i]].category===BIB[a[i-1]].category){const j=a.findIndex((x,k)=>k>i&&BIB[x].category!==BIB[a[i-1]].category);if(j>0)[a[i],a[j]]=[a[j],a[i]];}   // nunca dos seguidas del mismo libro
  return a;})();
const BSCHED=(()=>{const rounds=[];let t=0;const n=Math.floor(BIB.length/PER);
  for(let r=0;r<n;r++){const st=t;t+=BIB_INTRO;const qs=[];
    for(let i=0;i<PER;i++){const q=BIB[bibOrder[r*PER+i]],sh=READ(q)+THINK,d=sh+ANS(q);qs.push({s:t,show:sh,d});t+=d;}
    rounds.push({s:st,qs});}
  return {rounds,total:t||1};})();
function bibPos(now){
  const R=BSCHED.rounds,c=Math.floor(now/BSCHED.total),p=now%BSCHED.total;let lo=0,hi=R.length-1;
  while(lo<hi){const m=(lo+hi+1)>>1;if(R[m].s<=p)lo=m;else hi=m-1;}
  const r=R[lo],round=c*R.length+lo;
  if(p-r.s<BIB_INTRO)return {intro:true,round,pos:p-r.s};
  let qn=r.qs.findIndex(x=>p>=x.s&&p<x.s+x.d);if(qn<0)qn=PER-1;const x=r.qs[qn];
  return {intro:false,round,qn,t:p-x.s,show:x.show,k:lo*PER+qn};
}
const bibNum=(now,round)=>{if(REC?.partida&&REC.base!=null)return (REC.partida-1)*REC.np+round-REC.base+1;const d=new Date(now);return round-bibPos(new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()).round+1;};
const BIB_FRASES=['¡Bienvenidos al Quiz Bíblico! Preguntas de la Biblia hebrea, de Génesis a Malaquías.',
  'Escribe A, B o C en el chat antes de que termine el tiempo. ¡Cuenta tus aciertos!',
  'Al final de la partida, escribe en los comentarios cuántas acertaste de diez.',
  'Comparte este en vivo con tu familia, tus amigos y tu grupo de la iglesia.',
  'Cada respuesta trae su cita bíblica para que la busques y la leas en casa.',
  'Hay preguntas fáciles y difíciles: patriarcas, reyes, profetas, salmos y sabiduría.'];
/* Las 40 escenas (assets/biblia/v/01-20.jpg verticales 9:16 · assets/biblia/h/21-40.jpg horizontales 16:9; los PNG
   originales están en videos/Santa_Biblia_Quiz_40_Imagenes). Cada tema de pregunta tiene sus escenas; si la escena
   tiene la misma forma que la pantalla llena todo el fondo, si no se muestra como cuadro con marco dorado sobre la
   misma imagen difuminada. Entre partidas van pasando las 40. */
const BIB_SC=['','El paraíso del Edén','La creación de Adán','Moisés abre el mar Rojo','Josué y el sol detenido','Abraham e Isaac en Moriah','El sueño de Jacob','El rey Saúl','David y Goliat','El rey Salomón','Jesús calma la tormenta',
  'Elías y el fuego del cielo','Jonás y el gran pez','El arca de Noé','Ester ante el rey','Sansón y las columnas del templo','Daniel en el foso de los leones','David toca el arpa','Moisés y las tablas de la ley','La caída de Jericó','Abraham y el cielo estrellado',
  'Moisés y la zarza ardiente','José interpreta el sueño del faraón','Elías y el carro de fuego','El nacimiento de Jesús','Jesús camina sobre el agua','La transfiguración de Jesús','La multiplicación de los panes y peces','La resurrección de Lázaro','La tumba vacía de Jesús','Pentecostés',
  'Los tres jóvenes en el horno de fuego','Gedeón y sus trescientos hombres','Balaam y su asna ante el ángel','Ezequiel y el valle de huesos secos','Débora y Barac','El bautismo de Jesús','El sermón del monte','La entrada triunfal en Jerusalén','La última cena','La conversión de Saulo'];
const BIB_TEMA={creacion:[2,1],eden:[1,2],noe:[13],babel:[20,13],abraham:[5,20],jacob:[6],jose:[22],moises:[21,18,3],exodo:[3,21],
  desierto:[33,18,3],sinai:[18,21],tabernaculo:[18,9],josue:[19,4],jueces:[32,35,15],sanson:[15],rut:[20,6],samuel:[7],david:[8,17],
  salomon:[9],templo:[9],reyes:[7,9,11],elias:[11,23],eliseo:[23],exilio:[31,16],jerusalen:[9,19],ester:[14],job:[20,6],salmos:[17],
  sabiduria:[9,17],profeta:[34,11,23,12,16,31],jeremias:[31,34],ezequiel:[34],daniel:[16,31],jonas:[12]};
const bibSrc=n=>`assets/biblia/${n<=20?'v':'h'}/${String(n).padStart(2,'0')}.jpg`;
const bibPick=(tema,k)=>{const c=BIB_TEMA[tema]||BIB_TEMA.profeta;return c[k%c.length];};
const bibImgOk=new Map();   // número → true (cargó) / false (falta el archivo)
function bibBg(n){
  const box=show.querySelector('.ys-bib-bgs');if(!box)return;
  const put=ok=>{if(!show.contains(box)||box.dataset.n===String(n))return;box.dataset.n=n;
    const el=document.createElement('div'),src=bibSrc(n),fit=ok&&(n<=20)!==V;   // fit: la forma de la escena no es la de la pantalla
    el.className='ys-bib-bg'+(ok?'':' none')+(fit?' fit '+(n<=20?'port':'land'):'');
    if(ok)el.innerHTML=fit?`<div class="ys-bib-blur" style="background-image:url('${src}')"></div><figure class="ys-bib-pic"><img src="${src}" alt=""><figcaption>🎨 ${esc(BIB_SC[n])}</figcaption></figure>`
      :`<div class="ys-bib-full" style="background-image:url('${src}')"></div><p class="ys-bib-cap">🎨 ${esc(BIB_SC[n])}</p>`;
    stage.classList.toggle('bib-fit-port',fit&&n<=20);stage.classList.toggle('bib-fit-land',fit&&n>20);
    box.append(el);requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')));
    const old=[...box.children].slice(0,-1);setTimeout(()=>old.forEach(o=>o.remove()),1600);};
  if(bibImgOk.has(n))return put(bibImgOk.get(n));
  const im=new Image();im.onload=()=>{bibImgOk.set(n,true);put(true);};im.onerror=()=>{bibImgOk.set(n,false);put(false);};im.src=bibSrc(n);
}
/* Voz del narrador: las citas se leen como capítulo y versículo, no como hora.
   «Esdras 5:1» → «Esdras capítulo 5, versículo 1» · «1:3-5» → «capítulo 1, versículos 3 al 5» ·
   «1 Reyes» → «Primero de Reyes». Solo para la voz; en pantalla la cita queda escrita igual. */
const bibVoz=t=>String(t||'')
  .replace(/\b1 y 2 (Samuel|Reyes|Crónicas)\b/g,'primero y segundo de $1')
  .replace(/\b([12]) (Samuel|Reyes|Crónicas)\b/g,(_,n,l)=>(n==='1'?'Primero':'Segundo')+' de '+l)
  .replace(/(\d+):(\d+)\s*[-–]\s*(\d+)(?![\d:])/g,'capítulo $1, versículos $2 al $3')
  .replace(/(\d+):(\d+) y (\d+)(?![\d:])/g,'capítulo $1, versículos $2 y $3')
  .replace(/(\d+):(\d+)/g,'capítulo $1, versículo $2');
/* En el quiz normal también hay horas («las 8:00»): ahí solo se convierte lo que va detrás del nombre de un libro bíblico. */
const LIBROS_VOZ=[...Object.values(BIBL),'Salmo','Mateo','Marcos','Lucas','Juan','Hechos','Romanos','Corintios','Gálatas','Efesios','Filipenses','Colosenses','Tesalonicenses','Timoteo','Tito','Filemón','Hebreos','Santiago','Pedro','Judas','Apocalipsis'];
const CITA_RE=new RegExp(`((?:${LIBROS_VOZ.join('|')})\\s)(\\d+:\\d+(?:\\s*[-–]\\s*\\d+)?(?:\\s+y\\s+\\d+(?::\\d+)?)?)`,'g');
const citaVoz=t=>String(t||'').replace(CITA_RE,(_,l,r)=>bibVoz(l+r));
let bibIdx=-1,bibQ=null,bibOpts=[],bibKey='',bibSaid=-1;
function bibliaTick(){
  if(!BIB.length)return;
  if(!show.querySelector('.ys-biblia')){bibIdx=-1;bibKey='';
    show.innerHTML=`<div class="ys-biblia"><div class="ys-bib-bgs"></div><div class="ys-bib-veil"></div><div class="ys-bib-brand"><span aria-hidden="true">📖</span><b>QUIZ BÍBLICO</b><small>Biblia hebrea · de Génesis a Malaquías</small></div><div class="ys-bib-box"></div></div>`;}
  const now=qNow(),P=bibPos(now),num=bibNum(now,P.round),L=Y[lang],box=show.querySelector('.ys-bib-box');
  if(P.intro){
    const key='i'+P.round;
    if(bibKey!==key){bibKey=key;bibIdx=-1;bibSaid=-1;bibBg(P.round%40+1);
      box.innerHTML=`<div class="ys-quiz ys-host ys-bib-card"><span class="ys-chip">📖 Quiz Bíblico · Partida ${num}</span><p class="ys-kind">✨ Prepárate para la siguiente partida</p><p class="ys-line"></p>${window.YT_CHAT?.boardHtml()||'<div class="ys-score">🏆 ¿Cuántas acertaste? Escríbelo en los comentarios: <b>__ / 10</b></div>'}<p class="ys-chat ys-start"></p></div>`;
      {const bs=window.YT_CHAT?.boardSpeech();if(bs)say(bs);}}
    const per=BIB_INTRO/2,i=Math.min(1,Math.floor(P.pos/per)),line=box.querySelector('.ys-line');
    if(line&&line.dataset.i!==String(i)){line.dataset.i=i;const t=BIB_FRASES[(P.round*2+i)%BIB_FRASES.length];line.textContent=t;line.classList.remove('in');void line.offsetWidth;line.classList.add('in');
      if(P.pos-i*per<1500&&bibSaid!==i){bibSaid=i;say(t);}}
    const left=Math.max(0,Math.ceil((BIB_INTRO-P.pos)/1000)),st=box.querySelector('.ys-start');if(st)st.textContent=`⏱ La partida ${num} empieza en 0:${String(left).padStart(2,'0')}`;
    return;
  }
  const {qn,t,show:QSHOW}=P;
  if(P.k!==bibIdx){bibIdx=P.k;bibKey='';const q=BIB[bibOrder[P.k]],r=rng(P.k*7919+101);
    const opts=[q.answer,...q.wrong].map(o=>[r(),o]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);bibQ=q;bibOpts=opts;bibBg(bibPick(q.tema,P.k));
    const nq=BIB[bibOrder[(P.k+1)%BIB.length]];if(nq){const n2=bibPick(nq.tema,P.k+1);if(!bibImgOk.has(n2)){const im=new Image();im.onload=()=>bibImgOk.set(n2,true);im.src=bibSrc(n2);}}   // precarga la escena de la siguiente pregunta
    if(t<4000)sayQuiz(bibVoz(`Pregunta ${qn+1}. ${q.question} ${opts.map((o,i)=>`${'ABC'[i]}: ${o}.`).join(' ')}`));
    box.innerHTML=`<div class="ys-quiz ys-bib-card"><span class="ys-chip">📖 Partida ${num} · Pregunta ${qn+1} de ${PER} · ${esc(BIBL[q.category]||q.category)}</span><h2>${esc(q.question)}</h2><ol class="ys-opts">${opts.map((o,i)=>`<li data-ok="${o===q.answer}"><b>${'ABC'[i]}</b><span>${esc(o)}</span></li>`).join('')}</ol><div class="ys-timer"><i></i><span></span></div><p class="ys-expl"><strong>${esc(L.ok)}</strong> ${esc(q.explanation||'')}</p><p class="ys-chat">${esc(L.chat)}</p></div>`;}
  if(bibQ)window.YT_CHAT?.open('b'+P.round+'-'+qn,'b'+P.round,'Partida '+num,bibOpts.length,bibOpts.indexOf(bibQ.answer),now-t,box.firstElementChild);
  const card=box.firstElementChild;if(!card||card.classList.contains('ys-host'))return;
  card.querySelector('.ys-timer span').textContent=t<QSHOW?Math.ceil((QSHOW-t)/1000):'✓';
  card.querySelector('.ys-timer i').style.width=Math.max(0,(QSHOW-t)/QSHOW*100)+'%';
  if(t>=QSHOW&&!card.classList.contains('reveal')){card.classList.add('reveal');chime();window.YT_CHAT?.reveal(now-(t-QSHOW),say);
    if(bibQ&&t<QSHOW+2500){const i=bibOpts.indexOf(bibQ.answer);setTimeout(()=>sayQuiz(bibVoz(`¡La respuesta correcta es la ${'ABC'[i]}: ${bibQ.answer}! ${bibQ.explanation||''}`)),600);}}
}
/* ---------- Quiz Niños: 1000 preguntas fáciles de primaria (9 materias) y, cada 3 partidas, un cuento de Navidad ----------
   Gratis. Partidas de 10 preguntas con 3 opciones (A, B, C). Después de cada 3 partidas el narrador cuenta un cuento clásico
   de Navidad página por página, luego el análisis (personajes, lugar, mensaje y valores) y un quiz de 10 preguntas del cuento.
   Va con el reloj, como el Quiz Bíblico: todas las pantallas ven lo mismo al mismo tiempo. La cinta muestra el ranking semanal
   del Quiz Niños (las partidas que los niños juegan en la web). */
const NIN=(window.ALDEA_QUIZ_NINOS||[]).filter(sinNav),NMAT=window.ALDEA_MATERIAS_NINOS||{},NCU=ANUAL?[]:window.ALDEA_CUENTOS_NAVIDAD||[],NIN_INTRO=16000;
const NIN_BG=ANUAL&&AN.fondos?.length?AN.fondos:['assets/aldea-hero.webp','assets/aldea-luces.webp','assets/santa-bosque.webp','assets/cabana-cuentos.webp','assets/renos-establo.webp','assets/santa-mirador.webp','assets/santa-correo.webp',...Array.from({length:10},(_,i)=>`assets/navidad/diseno-${String(i+1).padStart(2,'0')}.webp`)];
const NIN_ICO={mat:'➕',cyt:'🔬',arte:'🎨',rel:'🙏',com:'📚',ing:'🔠',ps:'🌎',rm:'🧮',rv:'🔤'};
const ninOrder=(()=>{const r=rng(20261206),a=NIN.map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  for(let i=1;i<a.length;i++)if(NIN[a[i]].category===NIN[a[i-1]].category){const j=a.findIndex((x,k)=>k>i&&NIN[x].category!==NIN[a[i-1]].category);if(j>0)[a[i],a[j]]=[a[j],a[i]];}   // nunca dos seguidas de la misma materia
  return a;})();
/* ---------- Presentador: introducción y cierre de 45 s a 1 min entre cuento y cuento (cuentos-presentador.js) ---------- */
const PRES=window.ALDEA_PRESENTADOR||{},presOf=t=>PRES[String(t||'').toLowerCase()]||null;
const P_SALUDO=['¡Hola, hola, Genios de la Aldea! Qué alegría tenerlos aquí otra vez.','Buenas, buenas, familia de La aldea mágica. Acomódense, que empieza la hora del cuento.','¡Bienvenidos! Si acabas de llegar, saluda en el chat y dinos desde qué país nos acompañas.','Aquí estamos de nuevo, junto a la chimenea de la Aldea, con una historia nueva para compartir.','Hola a todos los que nos escuchan desde casa, desde el carro o antes de dormir. Qué bueno que estén aquí.','¡Atención, Genios de la Aldea! El libro mágico se vuelve a abrir.','Bienvenidos a esta noche de cuentos. Bajen un poquito la luz y prepárense para viajar.','Hola, familia. Les tengo guardada una historia muy especial.'];
const P_PUENTE=['Pónganse cómodos, abracen su almohada o su taza de chocolate, y escuchen con el corazón.','Si están en familia, siéntense juntos: los cuentos se disfrutan más compartidos.','Cierren un momento los ojos e imaginen el lugar donde empieza esta historia.','Escriban en el chat un emoji de libro si ya están listos para escuchar.','Y recuerden: en un buen cuento, cada detalle tiene un porqué.','Esta historia ha viajado de boca en boca durante muchos años, y hoy llega hasta ustedes.'];
const P_DESP=['Compartan La aldea mágica con sus amigos y familiares, y juntos seamos más. En un momento, el siguiente cuento.','Gracias por quedarse conmigo. No se vayan, que en un ratito abrimos otro libro.','Si les gustó, dejen un corazón en el chat y compártanlo con alguien que quieran. Ya viene la próxima historia.','Y una nota de programación: el veinticuatro de diciembre, a las cuatro y media de la mañana, hora de Perú, abrimos señal en vivo para seguir en tiempo real el recorrido de Santa por el mundo. Ahora, el siguiente cuento.'];
function autorFrase(a){a=String(a||'').trim();if(!a)return 'un cuento de siempre';const l=a[0].toLowerCase()+a.slice(1);
  if(/^(Leyenda|Fábula|Tradición|Historia)\b/.test(a))return 'una '+l;
  if(/^(Cuento|Relato|Poema)\b/.test(a))return 'un '+l;
  if(/^(Del|De)\b/.test(a))return 'un relato '+l;
  return 'una historia de '+a;}
const hashT=t=>{let h=0;for(const ch of String(t))h=(h*31+ch.charCodeAt(0))>>>0;return h;};
function presIntro(c,quiz){const t=c.titulo,x=presOf(t),h=hashT(t);
  return `${P_SALUDO[h%P_SALUDO.length]} ${quiz?'Es la hora del cuento en el Quiz Niños.':'Bienvenidos a Cuentos del mundo, aquí en La aldea mágica.'} Hoy les traigo «${t}», ${autorFrase(c.autor)}. ${x?.pista?`Mientras escuchan, fíjense muy bien en ${x.pista}, porque al final lo vamos a conversar.`:''} ${quiz?'Y escuchen con atención: al terminar habrá un quiz de diez preguntas sobre el cuento.':P_PUENTE[(h>>3)%P_PUENTE.length]} ¿Listos? Abrimos el libro: «${t}».`.replace(/\s+/g,' ');}
function presCierre(c,an){const t=c.titulo,x=presOf(t),h=hashT(t),m=(x?.mensaje||an?.mensaje||'').replace(/\.?$/,'.');
  return `Y así termina «${t}». ¿Qué nos deja este cuento? ${m} ${an?.valores?`Los valores que brillan en esta historia: ${an.valores.replace(/\.?$/,'.')}`:''} ${x?.pregunta?`Y ahora les pregunto: ${x.pregunta} Escríbanlo en el chat, que me encanta leerlos.`:''} ${P_DESP[(h>>5)%P_DESP.length]}`.replace(/\s+/g,' ');}
const presDur=txt=>Math.round(Math.min(60,Math.max(45,wc(txt)*.5+6)))*1000;   // 45 s a 1 min: la voz termina con música de fondo
const ninAna=cu=>`Analicemos el cuento. Personajes: ${cu.analisis.personajes} Lugar: ${cu.analisis.lugar} Mensaje: ${cu.analisis.mensaje} Valores: ${cu.analisis.valores} ${presOf(cu.titulo)?.pregunta?`Y ahora les pregunto: ${presOf(cu.titulo).pregunta} Escríbanlo en el chat.`:''}`;
const NSCHED=(()=>{const seg=[];let t=0,story=0;const add=(type,d,x)=>{seg.push({s:t,d,type,...x});t+=d;};
  const nR=Math.floor(NIN.length/PER);
  for(let r=0;r<nR;r++){
    add('intro',NIN_INTRO,{round:r});
    for(let i=0;i<PER;i++){const k=r*PER+i,q=NIN[ninOrder[k]],sh=READ(q)+THINK;add('q',sh+ANS(q),{round:r,qn:i,k,show:sh});}
    if((r+1)%3===0&&NCU.length){const c=story%NCU.length,cu=NCU[c];
      add('cintro',presDur(presIntro(cu,true)),{round:r,c});
      cu.paginas.forEach((p,i)=>add('page',Math.max(10000,(wc(p)*.5+4)*1000),{round:r,c,pg:i}));   // ~2 palabras por segundo: la voz termina cada página
      add('ana',Math.max(45000,Math.min(60000,(wc(ninAna(cu))*.5+6)*1000)),{round:r,c});
      add('cqi',9000,{round:r,c});
      for(let i=0;i<PER;i++){const q=cu.preguntas[i],sh=READ(q)+THINK;add('cq',sh+ANS(q),{round:r,c,qn:i,show:sh});}
      story++;}
  }
  return {seg,total:t||1,rounds:nR};})();
function ninPos(now){
  const S=NSCHED.seg,cyc=Math.floor(now/NSCHED.total),p=now%NSCHED.total;let lo=0,hi=S.length-1;
  while(lo<hi){const m=(lo+hi+1)>>1;if(S[m].s<=p)lo=m;else hi=m-1;}
  const x=S[lo];return {...x,i:lo,cyc,t:p-x.s,key:cyc+':'+lo,gr:cyc*NSCHED.rounds+x.round};
}
const ninNum=(now,gr)=>{if(REC?.partida&&REC.base!=null)return (REC.partida-1)*REC.np+gr-REC.base+1;const d=new Date(now);return gr-ninPos(new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()).gr+1;};
const NIN_FRASES=['¡Bienvenidos al Quiz Niños! Preguntas fáciles de primaria para jugar en familia.',
  'Escribe A, B o C en el chat antes de que termine el tiempo. ¡Cuenta tus aciertos!',
  'Hay preguntas de matemática, ciencia, arte, religión, comunicación, inglés, personal social y razonamiento.',
  'Cada tres partidas, ¡la hora del cuento! Escucharemos un cuento de Navidad y jugaremos un quiz del cuento.',
  'Juega el Quiz Niños gratis en la web de La aldea mágica y aparece en el ranking de la cinta.',
  'Si no sabes una respuesta, no pasa nada: ¡así se aprende! Lo importante es participar.'];
const flagEmoji=c=>/^[a-z]{2}$/.test(c||'')?String.fromCodePoint(...[...c.toUpperCase()].map(x=>127397+x.charCodeAt(0))):'';
let ninRank=[],ninRankT=0;
function ninRankLoad(){
  if(Date.now()-ninRankT<55000||!window.ALDEA_DB?.configured)return;ninRankT=Date.now();
  window.ALDEA_DB.client().then(sb=>sb.rpc('ranking_quiz_ninos',{p_periodo:'semana',p_limite:10})).then(({data,error})=>{if(error||!Array.isArray(data))return;
    const was=JSON.stringify(ninRank);ninRank=data.map(r=>({p:Number(r.puesto),n:String(r.apodo||''),f:flagEmoji(r.pais),pts:Number(r.puntos)}));
    if(mode==='ninos'&&JSON.stringify(ninRank)!==was)refreshTicker(was==='[]');}).catch(()=>{});
}
const ninMedal=n=>n===1?'🥇':n===2?'🥈':n===3?'🥉':n+'.º';
function ninBg(src,fit){
  const box=show.querySelector('.ys-bib-bgs');if(!box||box.dataset.src===src)return;box.dataset.src=src;
  const el=document.createElement('div');el.className='ys-bib-bg';el.innerHTML=fit?`<div class="ys-bib-blur" style="background-image:url('${esc(src)}')"></div><div class="ys-bib-full ys-fit kb${ninKb++%4}" style="background-image:url('${esc(src)}')"></div>`:`<div class="ys-bib-full" style="background-image:url('${esc(src)}')"></div>`;
  box.append(el);requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')));
  const old=[...box.children].slice(0,-1);setTimeout(()=>old.forEach(o=>o.remove()),1600);
}
let ninKey='',ninQ=null,ninOpts=[],ninSaid=-1,ninKb=0,ninReel=0;
/* Fotos propias del cuento (cuentos-extras.js): en cada página pasan sus ilustraciones con movimiento y fundidos. */
const fotosOf=t=>{const f=extrasOf(t)?.fotos;return Array.isArray(f)&&f.length?f:null;};
function ninPhotos(list,ms){
  clearInterval(ninReel);ninReel=0;if(!list?.length)return;
  let i=0;ninBg(list[0],true);
  if(list.length>1){const slot=Math.max(4000,ms/list.length);ninReel=setInterval(()=>{if(mode!=='ninos'||!show.querySelector('.ys-ninos')){clearInterval(ninReel);ninReel=0;return;}i=(i+1)%list.length;ninBg(list[i],true);},slot);}
}
function ninosTick(){
  if(!NIN.length)return;
  if(!show.querySelector('.ys-ninos')){ninKey='';
    show.innerHTML=`<div class="ys-biblia ys-ninos"><div class="ys-bib-bgs"></div><div class="ys-bib-veil"></div><div class="ys-bib-brand"><span aria-hidden="true">🧒</span><b>QUIZ NIÑOS</b><small>Primaria · 9 materias · ¡Gratis para todos!</small></div><div class="ys-bib-box"></div></div>`;}
  ninRankLoad();
  const now=qNow(),P=ninPos(now),num=ninNum(now,P.gr),L=Y[lang],box=show.querySelector('.ys-bib-box'),cu=NCU[P.c];
  const fresh=ninKey!==P.key;if(fresh){ninKey=P.key;ninSaid=-1;}
  if(P.type==='intro'){
    if(fresh){ninBg(NIN_BG[P.gr%NIN_BG.length]);
      const top=ninRank.slice(0,5);
      box.innerHTML=`<div class="ys-quiz ys-host ys-bib-card"><span class="ys-chip">🧒 Quiz Niños · Partida ${num}</span><p class="ys-kind">✨ Prepárate para la siguiente partida</p><p class="ys-line"></p>${window.YT_CHAT?.boardHtml()||''}${top.length?`<ol class="ys-nin-rank">${top.map(r=>`<li><b>${ninMedal(r.p)}</b><span>${r.f} ${esc(r.n)}</span><em>${r.pts} pts</em></li>`).join('')}</ol>`:'<p class="ys-nin-rank-empty">🏆 Juega en la web y aparece aquí en el ranking de la semana</p>'}<p class="ys-chat ys-start"></p></div>`;
      {const bs=window.YT_CHAT?.boardSpeech();if(bs)say(bs);}}
    const per=NIN_INTRO/2,i=Math.min(1,Math.floor(P.t/per)),line=box.querySelector('.ys-line');
    if(line&&line.dataset.i!==String(i)){line.dataset.i=i;const t=NIN_FRASES[(P.gr*2+i)%NIN_FRASES.length];line.textContent=t;line.classList.remove('in');void line.offsetWidth;line.classList.add('in');
      if(P.t-i*per<1500&&ninSaid!==i){ninSaid=i;say(t);}}
    const left=Math.max(0,Math.ceil((NIN_INTRO-P.t)/1000)),st=box.querySelector('.ys-start');if(st)st.textContent=`⏱ La partida ${num} empieza en 0:${String(left).padStart(2,'0')}`;
    return;
  }
  if(P.type==='cintro'||P.type==='page'||P.type==='ana'||P.type==='cqi'){
    if(fresh){const F=fotosOf(cu.titulo);
      if(F){const all=F.flat();ninPhotos(P.type==='page'?F[P.pg]||[all.at(-1)]:P.type==='cintro'?[all[0]]:P.type==='ana'?all:[all.at(-1)],P.d-P.t);}
      else{clearInterval(ninReel);ninReel=0;ninBg(cu.img||NIN_BG[0]);}
      let html='',speech='';
      if(P.type==='cintro'){html=`<span class="ys-chip">📖 La hora del cuento</span><p class="ys-kind">Un cuento de Navidad</p><h2>${esc(cu.titulo)}</h2><p class="ys-line in">✍️ ${esc(cu.autor)}</p><p class="ys-chat">🎧 Escucha con atención: al final habrá un quiz de 10 preguntas sobre el cuento.</p>`;
        speech=presIntro(cu,true);if(presOf(cu.titulo)?.pista)html+=`<p class="ys-chat">👀 Fíjate en: ${esc(presOf(cu.titulo).pista)}</p>`;}
      else if(P.type==='page'){const pg=cu.paginas[P.pg];html=`<span class="ys-chip">📖 ${esc(cu.titulo)} · Página ${P.pg+1} de ${cu.paginas.length}</span><p class="ys-nin-page">${esc(pg)}</p>`;speech=pg;}
      else if(P.type==='ana'){const a=cu.analisis;html=`<span class="ys-chip">🔎 Analicemos el cuento · ${esc(cu.titulo)}</span><dl class="ys-nin-ana"><dt>👥 Personajes</dt><dd>${esc(a.personajes)}</dd><dt>📍 Lugar</dt><dd>${esc(a.lugar)}</dd><dt>💡 Mensaje</dt><dd>${esc(a.mensaje)}</dd><dt>💛 Valores</dt><dd>${esc(a.valores)}</dd>${presOf(cu.titulo)?.pregunta?`<dt>💬 Pregunta</dt><dd>${esc(presOf(cu.titulo).pregunta)}</dd>`:''}</dl>`;speech=ninAna(cu);}
      else{html=`<span class="ys-chip">📖 Quiz del cuento</span><p class="ys-kind">¿Cuánto recuerdas?</p><h2>${esc(cu.titulo)}</h2><p class="ys-chat">✍️ 10 preguntas · Escribe A, B o C en el chat</p>`;speech=`¡Ahora el quiz del cuento ${cu.titulo}! Diez preguntas. ¿Cuánto recuerdas?`;}
      box.innerHTML=`<div class="ys-quiz ys-host ys-bib-card ys-nin-story">${html}</div>`;if(P.type==='page')fxScene(cu.paginas[P.pg]);else fxStop();
      if(P.t<3000)sayQuiz(speech);}
    return;
  }
  /* Pregunta: de la partida ('q') o del quiz del cuento ('cq') */
  const story=P.type==='cq',q=story?cu.preguntas[P.qn]:NIN[ninOrder[P.k]],QSHOW=P.show,t=P.t;
  if(fresh){fxStop();const r=rng((story?90000+P.c*100+P.qn:P.k)*7919+101);
    const opts=[q.answer,...q.wrong].map(o=>[r(),o]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);ninQ=q;ninOpts=opts;
    clearInterval(ninReel);ninReel=0;
    if(story){const F=fotosOf(cu.titulo);if(F){const all=F.flat();ninBg(all[P.qn%all.length],true);}else ninBg(cu.img||NIN_BG[0]);}else if(P.qn%3===0)ninBg(NIN_BG[(P.gr*4+P.qn/3+1)%NIN_BG.length]);
    if(t<4000)sayQuiz(`Pregunta ${P.qn+1}. ${q.question} ${opts.map((o,i)=>`${'ABC'[i]}: ${o}.`).join(' ')}`);
    const chip=story?`📖 Quiz del cuento · ${esc(cu.titulo)} · Pregunta ${P.qn+1} de ${PER}`:`🧒 Partida ${num} · Pregunta ${P.qn+1} de ${PER} · ${NIN_ICO[q.category]||''} ${esc(NMAT[q.category]||q.category)}`;
    box.innerHTML=`<div class="ys-quiz ys-bib-card"><span class="ys-chip">${chip}</span><h2>${esc(q.question)}</h2><ol class="ys-opts">${opts.map((o,i)=>`<li data-ok="${o===q.answer}"><b>${'ABC'[i]}</b><span>${esc(o)}</span></li>`).join('')}</ol><div class="ys-timer"><i></i><span></span></div><p class="ys-expl"><strong>${esc(L.ok)}</strong> ${esc(q.explanation||'')}</p><p class="ys-chat">${esc(L.chat)}</p></div>`;}
  if(ninQ)window.YT_CHAT?.open('n'+P.key,'n'+P.gr+(story?'c':''),story?cu.titulo:'Partida '+num,ninOpts.length,ninOpts.indexOf(ninQ.answer),now-t,box.firstElementChild);
  const card=box.firstElementChild;if(!card||card.classList.contains('ys-host'))return;
  card.querySelector('.ys-timer span').textContent=t<QSHOW?Math.ceil((QSHOW-t)/1000):'✓';
  card.querySelector('.ys-timer i').style.width=Math.max(0,(QSHOW-t)/QSHOW*100)+'%';
  if(t>=QSHOW&&!card.classList.contains('reveal')){card.classList.add('reveal');chime();window.YT_CHAT?.reveal(now-(t-QSHOW),say);
    if(ninQ&&t<QSHOW+2500){const i=ninOpts.indexOf(ninQ.answer);setTimeout(()=>sayQuiz(`¡La respuesta correcta es la ${'ABC'[i]}: ${ninQ.answer}! ${ninQ.explanation||''}`),600);}}
}
/* Solo música: las 25 tarjetas pasan cada 12 s con movimiento suave, igual para todos. */
let slideIdx=-1;
function musicTick(){
  if(!CARDS.length)return;
  const k=Math.floor(Date.now()/12000);
  if(k!==slideIdx){
    slideIdx=k;const c=CARDS[k%CARDS.length],el=document.createElement('div');el.className='ys-slide';
    el.innerHTML=`<div class="ys-bg" style="background-image:url('${esc(c.image)}')"></div><img class="ys-card" src="${esc(c.image)}" alt=""><div class="ys-text"><small>🎵 ${esc(Y[lang].music)}</small><h2>${esc(c.title)}</h2><p>${esc(c.phrase)}</p><span class="ys-song"></span></div>`;
    show.append(el);requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')));
    const old=[...show.children].slice(0,-1);setTimeout(()=>old.forEach(o=>o.remove()),1700);
  }
  const s=show.lastElementChild?.querySelector('.ys-song'),txt=bgLoaded>=0&&seq[bgI]?`${X[lang].playing} ${seq[bgI].title}`:'';
  if(s&&s.textContent!==txt)s.textContent=txt;
}
/* Cuentos: página por página al ritmo de lectura (o con su audio, si es un cuento en audio). */
let storyQueue=[],storyActive=false,storyAll=false;   // storyActive: hay un cuento contándose (no se corta)
const storyAllQueue=()=>[...AUDIO_STORIES.map((_,i)=>'a'+i),...STORIES.map(s=>s.id)];
/* Duración de un cuento de la fila (ms), para saber si alcanza antes del siguiente programa. */
function storyDur(item){
  if(item==null)return 0;
  if(typeof item==='string'&&item.startsWith('a')){const a=AUDIO_STORIES[Number(item.slice(1))],w=a?.palabras;return ((w?.length?w[w.length-1][1]:240)+3)*1000;}
  const s=STORIES[Number(item)]||STORIES[0];if(!s)return 0;
  return storyPagesFor(s,'Nico','boy').reduce((t,p)=>t+Math.max(10,p.split(/\s+/).length*.42+4)*1000,0);
}
function storyPagesFor(s,name,g,o={}){
  const who=name||'Nico',ch=o.ch===0||o.ch===1?o.ch:s.id%2,edad=o.edad?`${o.edad} ${Number(o.edad)===1?'año':'años'}`:'siete años',nino=g==='girl'?'una niña de ':g==='boy'||!o.edad?'un niño de ':'de ';
  return [`Aquella tarde, ${who}, ${nino}${edad}, miró el cielo desde ${o.lugar||'su casa'}. Una chispa dorada cruzó la ventana y dejó una invitación: «Te esperamos en La aldea mágica». En un abrir y cerrar de ojos, un sendero nevado apareció entre faroles y tejados iluminados.`,
    `${s.discovery} Santa saludó a ${who} con una sonrisa y le invitó a observar con atención. En aquella aldea, las mejores aventuras empezaban con una pregunta.`,
    `${s.problem} ${who} pensó un momento. Había dos caminos posibles: «${s.choices[0]}» o «${s.choices[1]}». ¿Qué elegirías tú? ¡Escríbelo en el chat!`,
    `${who} eligió: «${s.choices[ch]}». ${s.outcomes[ch]} Santa acompañó la decisión, dejando espacio para que todos aportaran una idea.`,
    `${s.ending} ${who} comprendió que no hacía falta una varita para hacer algo bueno. A veces una decisión pequeña podía cambiar una tarde entera.`,
    `Antes de regresar a casa, Santa abrió su bolsito rojo. Una pizca de polvo de estrellas escribió «${who}» en el cielo. «Lleva esta historia contigo —dijo— y mañana busca una nueva ocasión para ayudar».`];
}
let reelT=0;
function photoReel(list,ms){
  clearInterval(reelT);reelT=0;
  const card=show.querySelector('.ys-story .ys-card'),bgEl=show.querySelector('.ys-story .ys-bg');if(!card||!list?.length)return;
  const slot=Math.max(4000,ms/list.length),r=document.createElement('div');r.className='ys-card ys-reel';
  r.innerHTML=list.map((src,i)=>`<img src="${esc(src)}" alt="" class="kb${i%4}" style="animation-duration:${Math.round(slot+1600)}ms">`).join('');
  card.replaceWith(r);let i=0;
  const paint=()=>{[...r.children].forEach((im,k)=>{if(k===i){im.style.animationName='none';void im.offsetWidth;im.style.animationName='';}im.classList.toggle('on',k===i);});
    if(bgEl)bgEl.style.backgroundImage=`url('${list[i]}')`;};
  paint();
  if(list.length>1)reelT=setInterval(()=>{if(!r.isConnected){clearInterval(reelT);reelT=0;return;}i=(i+1)%list.length;paint();},slot);
}
/* Fotos de una parte de «Cuentos del mundo»: la página se reparte entre sus cuadros de texto */
function mundoFotos(c,P){
  const F=fotosOf(c.titulo);if(!F)return null;const all=F.flat();
  if(P.part==='intro')return [all[0]];
  if(P.part!=='page')return [all.at(-1)];
  const bx=P.cl.boxes,b=bx[P.page];if(!b)return null;const ph=F[b.src]||[all.at(-1)];
  const same=bx.map((x,k)=>[x,k]).filter(([x])=>x.src===b.src),n=same.length,idx=same.findIndex(([,k])=>k===P.page);
  if(n<=ph.length)return ph.slice(Math.floor(idx*ph.length/n),Math.floor((idx+1)*ph.length/n));
  return [ph[Math.floor(idx*ph.length/n)]];
}
function storyCard(img,title,kicker,text){
  show.innerHTML=`<div class="ys-story"><div class="ys-bg" style="background-image:url('${esc(img)}')"></div><img class="ys-card" src="${esc(img)}" alt=""><div class="ys-text"><small>📖 ${esc(kicker)}</small><h2>${esc(title)}</h2><p class="ys-page">${text}</p></div></div>`;
}
/* Cuento en audio: a un lado el avatar narrador (habla cuando suena la voz y queda quieto en las pausas)
   o, si el cuento tiene «imagenes», una película de imágenes con movimiento y transiciones; al otro lado el texto palabra por palabra. */
const AV=all.cuentoAvatar||null;
function audioStory(a){
  const words=a.palabras||[],lines=words.length?makeLines(words):[],imgs=(a.imagenes||[]).filter(x=>x[1]);
  const speech=[];for(const w of words){const l=speech.at(-1);if(l&&w[0]-l[1]<.8)l[1]=Math.max(l[1],w[1]);else speech.push([w[0],w[1]]);}
  const av=AV?.hablando?.length?`<div class="ys-av${imgs.length?' mini':''}"><video class="ys-av-idle" src="${esc(AV.quieto||AV.hablando[0])}" muted loop playsinline autoplay></video>${AV.hablando.map((v,i)=>`<video class="ys-av-talk" data-i="${i}" src="${esc(v)}" muted loop playsinline preload="auto"></video>`).join('')}</div>`:'';
  const left=imgs.length?`<div class="ys-film"><img class="ys-film-a" alt=""><img class="ys-film-b" alt=""><div class="ys-film-glow"></div><div class="ys-film-dust"></div>${av}</div>`
    :av?`<div class="ys-av-frame">${av}</div>`:`<img class="ys-card" src="${esc(a.imagen||'assets/cabana-cuentos.webp')}" alt="">`;
  const bg=imgs[0]?.[1]||a.imagen||'assets/cabana-cuentos.webp';
  show.innerHTML=`<div class="ys-story ys-astory${imgs.length?' film':''}"><div class="ys-bg" style="background-image:url('${esc(bg)}')"></div>${left}<div class="ys-text"><small>📖 ${esc(Y[lang].story)}</small><h2>${esc(a.titulo)}</h2><p class="ys-page">${esc(Y[lang].listen)}</p><div class="ys-prog"><i></i></div></div></div>`;
  const root=show.querySelector('.ys-astory'),page=root.querySelector('.ys-page'),prog=root.querySelector('.ys-prog i');
  let imgI=-1,flip=false,talking=null,talkN=0;
  const setImg=i=>{if(i===imgI||i<0)return;imgI=i;flip=!flip;const on=root.querySelector(flip?'.ys-film-a':'.ys-film-b'),off=root.querySelector(flip?'.ys-film-b':'.ys-film-a');
    on.src=imgs[i][1];on.className=(flip?'ys-film-a':'ys-film-b')+' on kb'+(i%4);off.classList.remove('on');root.querySelector('.ys-bg').style.backgroundImage=`url('${imgs[i][1]}')`;
    const nx=imgs[i+1];if(nx){const pre=new Image();pre.src=nx[1];}};
  const setTalk=on=>{if(!AV||on===talking)return;talking=on;const vids=[...root.querySelectorAll('.ys-av-talk')];
    if(on){const v=vids[talkN++%vids.length];for(const x of vids)x.classList.toggle('on',x===v);v.play().catch(()=>{});}else for(const x of vids){x.classList.remove('on');setTimeout(()=>{if(!x.classList.contains('on'))x.pause();},400);}};
  /* Efectos de radionovela: cada oración de la grabación elige su sonido (el ambiente sigue hasta que otra escena lo cambie). */
  const sents=[];{let cur=null;for(const w of words){if(!cur){cur={a:w[0],t:[]};sents.push(cur);}cur.t.push(w[2]);if(/[.!?…»]$/.test(w[2]))cur=null;}}
  let sentI=-1,lastShot=-99;
  const fxAt=t=>{let k=-1;for(let i=0;i<sents.length;i++)if(t>=sents[i].a)k=i;if(k===sentI||k<0)return;sentI=k;
    const {amb,shot}=fxTags(sents[k].t.join(' '));if(amb)fxAmbSet(amb[0],amb[1]);
    if(shot[0]&&t-lastShot>8){lastShot=t;const [tg,w]=shot[0],x=new Audio(fxPick(tg,w));x.volume=Math.max(0,Math.min(1,FXD.cat[tg].vol*fxLevel()*.8));if(soundOn)x.play().catch(()=>{});}};
  if(imgs.length)setImg(0);
  fxStop();showAudio=new Audio(a.src);showAudio.volume=1;showAudio.play().catch(()=>{});
  showAudio.addEventListener('timeupdate',e=>{if(e.target!==showAudio)return;const t=showAudio.currentTime;   // un audio anterior ya detenido no hace nada
    if(showAudio.duration)prog.style.width=(t/showAudio.duration*100)+'%';
    if(imgs.length){let k=0;for(let i=0;i<imgs.length;i++)if(t>=imgs[i][0])k=i;setImg(k);}
    setTalk(speech.some(x=>t>=x[0]-.1&&t<=x[1]+.15));fxAt(t);
    const l=lines.find(x=>t>=x.a-.25&&t<=x.b+.7);if(l)page.innerHTML=l.ws.map(w=>`<span class="${t>=w.a?(t<w.b+.05?'on now':'on'):''}">${esc(w.w)}</span>`).join(' ');});
  showAudio.addEventListener('ended',()=>{setTalk(false);fxStop();nextStory();});base=.1;vol();
}
/* ---------- Cuentos creados por los niños en la web («📡 Transmitir mi cuento en el en vivo») ----------
   En el en vivo de cuentos se abre un portal: «¡Atención, mis Genios de la Aldea! Se ha creado un nuevo cuento de Navidad»,
   se lee el nombre y el lugar con una bienvenida mágica y el narrador cuenta su cuento página por página.
   En todos los en vivos, la cinta anuncia los cuentos nuevos de la última hora. Solo llegan nombre, lugar, edad y cuento (nunca fotos). */
/* ---------- 🌍 Cuentos del mundo ----------
   Los niños transmiten su cuento desde la web y el servidor le da un TURNO (inicio y fin). Todas las pantallas leen
   la misma fila y la hora del servidor, así que en todos los dispositivos se ve el mismo cuento en el mismo segundo.
   Entre turno y turno se cuentan los cuentos clásicos (cuentos-mundo-data.js), también por reloj.
   Solo llegan nombre, lugar, edad, cuento y elección (nunca fotos). */
/* Imágenes de los cuentos: un número N es assets/navidad/diseno-NN.webp; si falta, se elige una por página. */
const cimg=(c,i)=>{if(ANUAL&&PORT.has(slugT(c.titulo)))return `assets/portadas-cuentos/${slugT(c.titulo)}.jpg`;if(typeof c.img==='string'&&i===0)return c.img;const l=Array.isArray(c.img)?c.img:[];let x=l[Math.min(i,l.length-1)];if(x===undefined)x=1+((c.titulo.length*7+i*5)%25);return 'assets/'+(typeof x==='number'?`navidad/diseno-${String(x).padStart(2,'0')}.webp`:x);};
// Primero los 12 cuentos del Quiz Niños y luego los de Cuentos del mundo (sin repetir títulos)
const CMUNDO=(()=>{const seen=new Set(),out=[];for(const c of [...NCU.map(({titulo,autor,img,paginas})=>({titulo,autor,img,paginas})),...(window.CUENTOS_MUNDO||[])]){const k=String(c.titulo).toLowerCase();if(!c.paginas?.length||seen.has(k))continue;if(ANUAL&&(!sinNav(c.titulo+' '+c.autor+' '+c.paginas.join(' '))||!PORT.has(slugT(c.titulo))))continue;seen.add(k);out.push(c);}return out;})(),MINE=Number(params.get('mio'))||0;
let kidRows=[],kidTotal=0,mOff=0,mPollT=0,mWatch=false,mKey='',mBusy=false;
const mNow=()=>Date.now()+mOff;
const KID_INTRO=20000,KID_END=13000;
const clPage=t=>Math.round(Math.max(12,wc(t)*.5+5))*1000;   // ~2 palabras por segundo: la voz siempre termina el cuadro
/* Sin límite de páginas: el texto del cuento se reparte en CUADROS que caben completos en pantalla (máx. BOX_WORDS
   palabras, cortando entre oraciones). Si una parte es larga, «cambia de cuadro» y sigue; el cuento se cuenta entero.
   El reparto depende solo del texto, así que es idéntico en todas las pantallas (vertical, horizontal y la web). */
const BOX_WORDS=55;
function chunkText(text,max=BOX_WORDS){
  const t=String(text||'').replace(/\s+/g,' ').trim();if(!t)return [];
  const total=wc(t);if(total<=max)return [t];
  const n=Math.ceil(total/max),target=total/n;   // cuadros parejos (no uno lleno y otro con 3 palabras)
  const sent=t.split(/(?<=[.!?…][»"”')\]]*)\s+/);   // corta solo donde termina la oración (no en «¡Hola!», dijo)
  const out=[];let cur='',cw=0;
  const push=()=>{if(cur){out.push(cur.trim());cur='';cw=0;}};
  for(const raw of sent){const s=raw.trim();if(!s)continue;const w=wc(s);
    if(w>max){push();const ws=s.split(' ');const k=Math.ceil(w/max),per=Math.ceil(w/k);for(let i=0;i<ws.length;i+=per)out.push(ws.slice(i,i+per).join(' '));continue;}
    if(cw&&(cw+w>max||(cw>=target&&out.length<n-1)))push();
    cur+=(cur?' ':'')+s;cw+=w;}
  push();return out;
}
/* Cuadros de un cuento: [{t: texto, src: parte original}] (src sirve para elegir la imagen de esa parte). */
const toBoxes=parts=>parts.flatMap((p,i)=>chunkText(p).map(t=>({t,src:i})));
const CL_TL=CMUNDO.map((c,i)=>{const boxes=toBoxes(c.paginas),pages=boxes.map(b=>clPage(b.t)),an=NCU.find(n=>n.titulo===c.titulo)?.analisis,introT=presIntro(c),endT=presCierre(c,an),intro=presDur(introT),end=presDur(endT);return {i,dur:intro+pages.reduce((a,b)=>a+b,0)+end,pages,boxes,intro,end,introT,endT};});
/* El cuento de un niño dura lo que necesite: TODAS sus páginas, cada una con el tiempo para leerla completa (sin límite de páginas). */
const kidPlans=new Map();
function kidPlan(r){let p=kidPlans.get(r.id);if(!p){const {pages}=kidPages(r),boxes=toBoxes(pages),durs=boxes.map(b=>clPage(b.t));p={pages:durs,boxes,parts:pages.length,total:KID_INTRO+durs.reduce((a,b)=>a+b,0)+KID_END};kidPlans.set(r.id,p);}return p;}
/* ---------- La programación (igual en todas las pantallas) ----------
   Desde las 4:00 de Lima (9:00 UTC) cada día se reconstruye la misma secuencia en todos los dispositivos:
   un cuento NUNCA corta al que se está contando. Si llega un cuento de un niño, espera a que termine el cuento
   en curso (clásico u otro niño) y sale después, en orden de llegada. Sin cuentos en la fila, siguen los clásicos. */
const DAY=86400000,ANCHOR=9*3600000,anchorOf=t=>Math.floor((t-ANCHOR)/DAY)*DAY+ANCHOR;
let sched=null;
const MUNDO_TANDA=30000,MUNDO_TANDA_CADA=3,HALF=30*60000;
const MIN_CL=CL_TL.reduce((m,c)=>Math.min(m,c.dur),Infinity)+MUNDO_TANDA;   // si tras este cuento ya no cabe ni el más corto, se elige el que mejor llene
function buildSched(now){
  if(REC?.cuento){const L=recCuentos();if(L.length){let t=REC.t0;return {key:'rec',segs:L.map(c=>{const g={cl:c,t0:t,dur:c.dur};t+=c.dur;return g;}),until:Infinity};}}   // 🎬 grabar un solo cuento, desde el inicio
  const A=anchorOf(now),key=A+'|'+kidRows.map(r=>r.id+':'+r.av).join(',');
  if(sched&&sched.key===key&&now<sched.until)return sched;
  const kids=kidRows.filter(r=>r.av>=A).sort((a,b)=>a.av-b.av||a.id-b.id);
  for(const r of kidRows){r.t0=r.t1=r.av;}   // los de antes de las 4:00 ya pasaron
  const segs=[],horizon=Math.max(now,kids.length?kids[kids.length-1].av:0)+4*3600000;
  let t=A,k=0,nc=0;
  /* Cada media hora en punto (:00 y :30) empieza un cuento nuevo, así el programa de la parrilla nunca entra con un
     cuento a la mitad: antes de esa hora se elige un clásico que alcance a terminar y lo poco que sobra es tanda. */
  const ci0=Math.floor(A/DAY)%Math.max(1,CL_TL.length),order=CL_TL.map((_,i)=>CL_TL[(ci0+i)%CL_TL.length]);let oi=0;
  while(t<horizon&&segs.length<6000){
    if(k<kids.length&&kids[k].av<=t){const r=kids[k++],p=kidPlan(r);segs.push({kid:r,t0:t,dur:p.total,pages:p.pages});r.t0=t;r.t1=t+p.total;t+=p.total;continue;}
    if(!CL_TL.length){if(k<kids.length){t=kids[k].av;continue;}break;}
    const room=Math.ceil((t+1)/HALF)*HALF-t;   // hasta la próxima media hora
    const look=order.length,next=j=>order[(oi+j)%look];
    let pickJ=-1;
    if(next(0).dur<=room-MIN_CL)pickJ=0;   // hay espacio de sobra: sigue el orden
    else{let best=-1;for(let j=0;j<Math.min(look,60);j++){const d=next(j).dur;if(d<=room&&(best<0||d>next(best).dur))best=j;}pickJ=best;}   // el que mejor llena el espacio
    if(pickJ<0){segs.push({corte:true,t0:t,dur:room});t+=room;continue;}   // ningún cuento cabe: tanda hasta la media hora
    if(pickJ>0){const a=(oi)%look,b=(oi+pickJ)%look;[order[a],order[b]]=[order[b],order[a]];}   // se adelanta; el otro sale después
    const c=order[oi%look];oi++;segs.push({cl:c,t0:t,dur:c.dur});t+=c.dur;
    if(++nc%MUNDO_TANDA_CADA===0&&Math.ceil((t+1)/HALF)*HALF-t>=MUNDO_TANDA+MIN_CL){segs.push({corte:true,t0:t,dur:MUNDO_TANDA});t+=MUNDO_TANDA;}   // tanda de 30 s cada 3 cuentos clásicos (entre cuento y cuento, nunca a la mitad)
  }
  sched={key,segs,until:Math.min(t,A+DAY)};
  return sched;
}
/* Consultas LIGERAS para que aguanten cientos de pantallas a la vez:
   - Al abrir: se pide la fila del día una sola vez.
   - Cuando alguien transmite un cuento, llega al instante por tiempo real CON sus datos (no se vuelve a consultar).
   - Cada pocos minutos (con un desfase al azar, para que no pregunten todas juntas) solo se piden los cuentos
     con número mayor al último que ya tenemos (normalmente nada) y la hora del servidor. Cada 3 horas, la fila completa. */
const kidMap=new Map();let kidMaxId=0,kidFullAt=0;
const avOf=x=>x.creado?new Date(x.creado).getTime()+15000:new Date(x.inicio).getTime();   // 15 s después de enviarlo (hora del servidor)
function kidMerge(list,replace){
  if(replace)kidMap.clear();let added=false;
  for(const x of list||[]){if(!x||!x.id||(!x.creado&&!x.inicio))continue;if(!kidMap.has(x.id))added=true;const av=avOf(x);kidMap.set(x.id,{...x,av,t0:av,t1:av});kidMaxId=Math.max(kidMaxId,Number(x.id)||0);}
  const old=mNow()-26*3600000;for(const [id,r] of kidMap)if(r.av<old)kidMap.delete(id);
  kidRows=[...kidMap.values()].sort((a,b)=>a.av-b.av||a.id-b.id);
  buildSched(mNow());if(added)refreshTicker(true);
}
async function mundoPoll(){
  if(mBusy||!window.ALDEA_DB?.configured||!window.ALDEA_DB.mundo)return;mBusy=true;
  try{const full=!kidFullAt||Date.now()-kidFullAt>3*3600000;
    const r=await window.ALDEA_DB.mundo(full?0:kidMaxId);mOff=r.offset||0;if(r.cuentos&&r.cuentos!==kidTotal){kidTotal=r.cuentos;refreshTicker(true);}
    if(full||!r.incremental){kidFullAt=Date.now();kidMerge(r.filas,true);}else kidMerge(r.filas,false);
    if(!mWatch&&window.ALDEA_DB.watchMundo){mWatch=true;window.ALDEA_DB.watchMundo(row=>kidMerge([row],false)).catch(()=>{mWatch=false;});}
  }catch{}finally{mBusy=false;}
}
/* En Cuentos del mundo, cada ~2 min; en los demás modos, cada ~5 min (el tiempo real avisa al instante de los nuevos). */
function startKidWatch(){if(mPollT)return;mundoPoll();const next=()=>{mPollT=setTimeout(()=>{mundoPoll();next();},(mode==='mundo'?120000:300000)*(0.75+Math.random()*0.5));};next();}
function kidTicker(){
  const now=mNow(),rows=kidRows.filter(r=>r.t1>now-3600000&&r.t0<now+3600000);
  const live=rows.find(r=>r.t0<=now&&now<r.t1),next=rows.filter(r=>r.t0>now).slice(0,3),past=rows.filter(r=>r.t1<=now).slice(-2).reverse();
  const T=r=>`${r.nombre}${r.lugar?` desde ${r.lugar}`:''}`;
  return [...(kidTotal?[`📚 ¡Ya son ${kidTotal.toLocaleString('es-PE')} ${kidTotal===1?'niño o niña que creó':'niños y niñas que crearon'} su cuento de Navidad en La aldea mágica! Crea el tuyo y míralo en 🌍 Cuentos del mundo`]:[]),...(live?[`🌍 AHORA en Cuentos del mundo: el cuento de ${T(live)}`]:[]),...next.map(r=>`📖 ¡Nuevo cuento de Navidad! ${T(r)} · muy pronto en 🌍 Cuentos del mundo`),...past.map(r=>`📖 Ya se contó el cuento de ${T(r)} en 🌍 Cuentos del mundo`)];
}
const fmtWait=ms=>{const s=Math.max(0,Math.round(ms/1000)),m=Math.floor(s/60);return m?`${m} min ${String(s%60).padStart(2,'0')} s`:`${s} s`;};
/* Dónde estamos ahora: un cuento de un niño (por su turno) o un clásico (por el reloj). */
function mundoPos(now){
  const seg=buildSched(now).segs.find(s=>now>=s.t0&&now<s.t0+s.dur);
  if(!seg)return {key:'none',part:'none',e:0,left:5000};
  let e=now-seg.t0;
  if(seg.corte)return {key:`t@${seg.t0}`,part:'corte',e,left:seg.dur-e};
  if(seg.kid){const k=seg.kid,n=seg.pages.length;
    if(e<KID_INTRO)return {key:`k${k.id}-i`,kid:k,part:'intro',e,left:KID_INTRO-e};e-=KID_INTRO;
    for(let p=0;p<n;p++){if(e<seg.pages[p])return {key:`k${k.id}-p${p}`,kid:k,part:'page',page:p,n,e,left:seg.pages[p]-e};e-=seg.pages[p];}
    return {key:`k${k.id}-f`,kid:k,part:'end',e,left:KID_END-e};}
  const c=seg.cl,id=`c${c.i}@${seg.t0}`;
  if(e<c.intro)return {key:`${id}-i`,cl:c,part:'intro',e,left:c.intro-e};e-=c.intro;
  for(let p=0;p<c.pages.length;p++){if(e<c.pages[p])return {key:`${id}-p${p}`,cl:c,part:'page',page:p,e,left:c.pages[p]-e};e-=c.pages[p];}
  return {key:`${id}-f`,cl:c,part:'end',e,left:c.end-e};
}
/* Portada del cuento (assets/portadas-cuentos/, ver cuentos-portadas.js): si existe, reemplaza la ilustración en todo el cuento. */
function applyCover(key,titulo){
  window.ALDEA_PORTADAS?.find(titulo).then(url=>{if(!url||mKey!==key||mode!=='mundo')return;
    const card=show.querySelector('.ys-card'),bg=show.querySelector('.ys-bg');if(card)card.src=url;if(bg)bg.style.backgroundImage=`url('${url}')`;});
}
function kidPages(r){const s=STORIES[r.cuento]||STORIES[0];return {s,pages:storyPagesFor(s,String(r.nombre||''),r.genero,{edad:r.edad,lugar:String(r.lugar||''),ch:r.eleccion})};}
function mundoTick(){
  if(mode!=='mundo')return;
  const now=mNow(),P=mundoPos(now),fresh=P.e<4000;   // la voz solo empieza si la parte acaba de empezar: así nunca se desfasa
  if(P.key!==mKey){mKey=P.key;if(P.part==='intro'||P.part==='end')refreshTicker(true);if(P.part!=='page')fxStop();
    if(P.part==='corte'){if(P.left>5000&&!corte)corteTanda(P.left-700);return;}   // termina un poquito antes, para que el cuento siguiente se escuche desde el inicio
    if(P.kid){const r=P.kid,{s,pages}=kidPages(r),name=String(r.nombre||''),place=String(r.lugar||'');
      if(P.part==='intro'){kidPortal(r,s);chime();if(fresh)sayQuiz(`¡Atención, mis Genios de la Aldea! Se ha creado un nuevo cuento de Navidad. Su protagonista es ${name}${place?`, desde ${place}`:''}. ¡Bienvenidos a La aldea mágica! Que se abra el portal mágico: ${s.title}.`);}
      else if(P.part==='page'){const pl=kidPlan(r),b=pl.boxes[P.page]||{t:'',src:0};storyCard('assets/'+SCENES[b.src===0?'village':b.src===pl.parts-1?'mirador':s.scene],s.title,`El cuento de ${name}${place?` · ${place}`:''} · ${Y[lang].page(P.page+1,P.n)}`,esc(b.t));if(fresh)sayQuiz(b.t);fxScene(b.t);}
      else{const fin=`¡Y colorín colorado, el cuento de ${name} se ha terminado! Comparte La aldea mágica con tus amigos y familiares y juntos seamos más.`;storyCard('assets/santa-mirador.webp',s.title,'Cuentos del mundo · Fin',esc(fin));if(fresh)sayQuiz(fin);}
    }else if(P.cl){const c=CMUNDO[P.cl.i];   // cuentos del sistema: sin numerar páginas, solo «Cuentos del mundo» y el título
      if(P.part==='intro'){const x=presOf(c.titulo);storyCard(cimg(c,0),c.titulo,'Cuentos del mundo · Ya empieza',`✍️ ${esc(c.autor)}${x?.pista?`<br><br>👀 Fíjate en: ${esc(x.pista)}`:''}<br><br>✨ ¿Quieres que tu cuento salga aquí? Crea tu cuento con tu nombre en la web y toca «📡 Transmitir mi cuento en el en vivo».`);if(fresh)sayQuiz(P.cl.introT);}
      else if(P.part==='page'){const b=P.cl.boxes[P.page]||{t:'',src:0};storyCard(cimg(c,b.src),c.titulo,'Cuentos del mundo',esc(b.t));if(fresh)sayQuiz(b.t);fxScene(b.t);}
      else{const x=presOf(c.titulo),an=NCU.find(n=>n.titulo===c.titulo)?.analisis,m=x?.mensaje||an?.mensaje||'';storyCard(cimg(c,99),c.titulo,'Cuentos del mundo · ¿Qué nos deja?',`${m?`💡 ${esc(m)}`:''}${x?.pregunta?`<br><br>💬 ${esc(x.pregunta)}`:''}<br><br>📤 Comparte La aldea mágica con tus amigos y familiares y juntos seamos más.`);if(fresh)sayQuiz(P.cl.endT);}
      {const ph=mundoFotos(c,P);if(ph)photoReel(ph,P.left);else applyCover(P.key,c.titulo);}
    }else storyCard('assets/aldea-luces.webp','Cuentos del mundo','Cuentos del mundo','Muy pronto empieza el próximo cuento…');
    show.firstElementChild?.insertAdjacentHTML('beforeend','<div class="ys-mq"></div>');
  }
  mundoQueue(now,P);
}
/* Recuadro de la fila: qué cuento viene y en cuánto (si la pantalla se abrió con ?mio=ID, «¡Tu cuento!»). */
function mundoQueue(now,P){
  const box=show.querySelector('.ys-mq');if(!box)return;
  const next=kidRows.filter(r=>r.t0>now).slice(0,3),mine=MINE&&kidRows.find(r=>r.id===MINE);
  let h='';
  if(mine&&mine.t0>now)h+=`<p class="ys-mq-mine">⭐ ¡Tu cuento sale en ${fmtWait(mine.t0-now)}!</p>`;
  else if(mine&&mine.t0<=now&&now<mine.t1)h+=`<p class="ys-mq-mine">⭐ ¡Este es tu cuento!</p>`;
  h+=next.length?`<b>🌍 En la fila</b>${next.map(r=>`<span>${esc(r.nombre)}${r.lugar?` · ${esc(r.lugar)}`:''} <i>en ${fmtWait(r.t0-now)}</i></span>`).join('')}`
    :`<b>🌍 Cuentos del mundo</b><span>Crea tu cuento en la web y toca «📡 Transmitir»</span>`;
  if(kidTotal)h+=`<span class="ys-mq-total">📚 ${kidTotal.toLocaleString('es-PE')} cuentos creados por niños</span>`;
  if(box.innerHTML!==h)box.innerHTML=h;
}
function kidPortal(r,s){const name=String(r.nombre||''),place=String(r.lugar||'');
  show.innerHTML=`<div class="ys-kidportal"><div class="ys-bg" style="background-image:url('assets/santa-mirador.webp')"></div><div class="ys-kp-ring"></div><div class="ys-kp-ring b"></div><div class="ys-kp-dust"></div><div class="ys-kp-text"><small>✨ ¡Atención, mis Genios de la Aldea! ✨</small><p>Se ha creado un nuevo cuento de Navidad</p><h2>${esc(name)}</h2>${place?`<em>📍 desde ${esc(place)}</em>`:''}<b>«${esc(s.title)}»</b><i>¡Bienvenidos, bienvenidas! Que se abra el portal mágico de los cuentos.</i></div></div>`;}
function nextStory(){
  clearTimeout(showTimer);showAudio?.pause();showAudio=null;storyActive=false;
  if(!storyQueue.length&&storyAll&&progOn)storyQueue=storyAllQueue();   // en la programación, «todos los cuentos» vuelve a empezar
  if(storyGate())return;   // tanda, cambio de programa o un cuento que sí alcanza (ver «📺 Tandas»)
  const item=storyQueue.shift();
  if(item===undefined){startLista();return;}
  storyActive=true;
  const name=($('#yt-story-name')?.value||params.get('nombre')||'').trim().slice(0,20),g=params.get('genero')||'boy';
  if(typeof item==='string'&&item.startsWith('a')){   // cuento en audio
    const a=AUDIO_STORIES[Number(item.slice(1))];if(!a){nextStory();return;}
    audioStory(a);return;
  }
  const s=STORIES[Number(item)]||STORIES[0],pages=storyPagesFor(s,name,g);let i=0;base=.32;vol();
  const page=()=>{
    const img='assets/'+SCENES[i===0?'village':i===5?'mirador':s.scene];
    storyCard(img,s.title,`${Y[lang].story} · ${Y[lang].page(i+1,pages.length)}`,esc(pages[i]));
    const words=pages[i].split(/\s+/).length;showTimer=setTimeout(()=>{i++;if(i<pages.length)page();else nextStory();},Math.max(10,words*.42+4)*1000);
  };page();
}
/* Nombres en vivo (transmisión independiente, no vuelve al quiz): Estelvia, la guardiana de las cartas, lee lo que
   llega desde /admin (nombres con lugar, fotos, frases y agradecimientos). Cada nombre se abre en el portal mágico
   debajo del cuadro verde —con su foto o con la bandera de su país— y el nombre en letras grandes durante 5 s.
   Cuando no llega nada, Estelvia anima con más de 300 frases (nombres-frases.js), barajadas y sin repetir. */
const ELF=all.duende||{},PAIS=window.ALDEA_PAISES||null;
/* Efectos en video sobre el portal (fondo negro, se mezclan en modo «pantalla»): la espiral dorada estalla justo cuando
   se abre la ventana, y el polvo de estrellas se deshace al cerrarse. Se pueden cambiar en live-data.js → duende:{portal,portalCierre}. */
const vcSrc=s=>window.ALDEA_VCACHE?.ready(s)||s;   // la copia en memoria del video si ya se descargó
const PORTAL_FX=ELF.portal??'assets/efectos/portal-abrir.mp4',PORTAL_FX_OUT=ELF.portalCierre??'assets/efectos/portal-cerrar.mp4';
const PORTAL_OPEN=1300,PORTAL_HOLD=5000,PORTAL_TAIL=1800,PORTAL_ALL=PORTAL_OPEN+PORTAL_HOLD+PORTAL_TAIL;
const pick=a=>a[Math.floor(Math.random()*a.length)];
const ELF_INTRO=['¡Hola, hola! Soy Estelvia, la guardiana de las cartas, y la duende encargada de enviar los nombres a Santa Claus. ¡Empieza la actualización de los nombres!',
  '¡Atención, Polo Norte! Aquí Estelvia, desde la Gran Oficina Postal. Voy a leer los nombres que me escriben y los enviaré directo a Santa.',
  '¡Bienvenidos a la actualización de los nombres! El portal mágico está listo. Escriban su nombre completo y desde dónde nos ven.'];
const ELF_BONITO=['Tu nombre ya brilla en la gran lista de Santa.','Santa va a sonreír muchísimo cuando lo lea.','Que la magia de la Navidad llene tu casa de alegría.',
  'Sigue siendo bondadoso, que Santa lo nota todo.','Tu nombre ya va volando hacia el Polo Norte en mi bolso de cartas viajeras.','Los renos ya conocen tu nombre.',
  'Recuerda: las pequeñas buenas acciones iluminan el mundo entero.','Elarina lo guardará con cariño en el pergamino dorado.'];
const ELF_FOTO=['¡Qué foto tan linda!','¡Miren esa sonrisa tan brillante!','Santa guardará esta foto en su álbum mágico.','¡El portal se iluminó con esa carita tan bonita!','¡Los duendes están aplaudiendo!'];
const ELF_GRACIAS=['Santa te manda un abrazo enorme.','Los duendes bailan de alegría por tu regalito.','Gracias por mantener viva la magia de la aldea.','Tu nombre queda en el libro dorado de los amigos de Santa.'];
const ELF_RELLENO=(window.ALDEA_NOMBRES_FRASES||[]).length?window.ALDEA_NOMBRES_FRASES:['¿Quieres que tu nombre llegue hoy a Santa? Escribe tu nombre completo y desde dónde nos ves en los comentarios.',
  'Una pequeña carta puede guardar un universo de sueños. ¡Escríbanme sus nombres!','Recuerden portarse bien, ayudar en casa y abrazar mucho a la familia.'];
let elfDeck=[];
function nextFrase(){if(!elfDeck.length){elfDeck=ELF_RELLENO.slice();for(let i=elfDeck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[elfDeck[i],elfDeck[j]]=[elfDeck[j],elfDeck[i]];}}return elfDeck.pop();}
let elfQ=[],elfSeen=new Set(),elfWatch=false,elfIdx=-1,elfNext=0,elfCount=0,elfN=Math.floor(Math.random()*8),portalT=[];
let elfBand=[],bandKey='',letterQ=[],letterBusy=false,bandT0=Date.now(),archived=0;
const BAND_EMPTY=['🏡 Toca la flechita y comparte La aldea mágica con tus amigos y familiares: juntos seamos más.','💛 Comparte La aldea mágica con tus amigos y familiares y juntos seamos más.',
  '🤝 ¡Comparte La aldea mágica con tus amigos y familiares y juntos seamos más!','🎄 Genios de la Aldea: comparte La aldea mágica con tus amigos y familiares y juntos seamos más.','✨ Si te gusta la aldea, comparte La aldea mágica con tus amigos y familiares y juntos seamos más.'];
let bandQ=[],bandPass=false;
function playLetter(r){
  if(mode!=='quiz')return;letterQ.push(r);if(letterBusy)return;
  const next=()=>{const it=letterQ.shift();if(!it||mode!=='quiz'){letterBusy=false;return;}letterBusy=true;
    const band=$('#yt-names'),el=document.createElement('div');el.className='ys-letter';band?.classList.add('busy');
    const dx=V?415:790,dy=V?170:135,rnd=(a,b)=>a+Math.random()*(b-a);
    let stars='';for(let i=0;i<18;i++)stars+=`<i class="ys-spark" style="left:${rnd(28,72)}%;top:${rnd(5,85)}%;animation-delay:${rnd(0,1.2).toFixed(2)}s;font-size:${rnd(18,38)|0}px">✦</i>`;
    let trail='';for(let k=1;k<=9;k++){const f=k/10;trail+=`<i class="ys-trail" style="--x:${(f*dx)|0}px;--y:${(-4*190*f*(1-f)+dy*f*f)|0}px;animation-delay:${(8.0+f*1.5).toFixed(2)}s">✦</i>`;}
    el.style.setProperty('--dx',dx+'px');el.style.setProperty('--dy',dy+'px');
    /* Nombre y lugar grandes (mitad del tamaño anterior), con el estallido dorado de assets/efectos.
       Vertical: debajo del cuadro del quiz (sobre las franjas de abajo). Horizontal: en una columna al costado del cuadro. */
    const nombre=String(it.nombre||'').trim(),lugar=String(it.lugar||'').trim(),code=String(it.pais||'').trim()||PAIS?.detect?.(lugar)||'',flag=code&&PAIS?.flag?PAIS.flag(code):'';
    const SW=stage.offsetWidth||(V?1080:1920),SH=stage.offsetHeight||(V?1920:1080);
    const y0=e=>{let y=0;while(e&&e!==stage){y+=e.offsetTop;e=e.offsetParent;}return y;},x0=e=>{let x=0;while(e&&e!==stage){x+=e.offsetLeft;e=e.offsetParent;}return x;};
    const card=stage.querySelector('.ys-quiz'),hasCard=!!(card&&card.offsetHeight);
    let colL=0,colW=SW;
    const rel=e=>{const s=stage.getBoundingClientRect(),r=e.getBoundingClientRect(),k=(s.width/SW)||1;return {l:(r.left-s.left)/k,t:(r.top-s.top)/k,r:(r.right-s.left)/k,b:(r.bottom-s.top)/k};},cR=hasCard?rel(card):null;   // medidas reales (el cuadro está centrado con transform)
    if(!V){const cl=cR?cR.l:SW*.25,cr=cR?cR.r:SW*.75;
      if(SW-cr-28>=cl-28){colL=cr+14;colW=SW-cr-28;}else{colL=14;colW=cl-28;}colW=Math.max(260,colW);}
    const W=V?1000:colW-20,words=nombre.split(/\s+/).filter(Boolean),longW=Math.max(1,...words.map(w=>[...w].length));
    const nfs=V?Math.round(Math.min(132,W/Math.max(1,[...nombre].length*.5))):Math.round(Math.min(110,W/(longW*.56)));
    const pWords=lugar.split(/\s+/).filter(Boolean),pLong=Math.max(1,...pWords.map(w=>[...w].length));
    const pfs=V?Math.round(Math.min(51,W/Math.max(1,([...lugar].length+2)*.56))):Math.round(Math.min(46,W/((pLong+2)*.6)));
    el.style.setProperty('--nfs',nfs+'px');el.style.setProperty('--pfs',pfs+'px');
    if(!V){el.classList.add('side');el.style.left=colL+'px';el.style.right='auto';el.style.width=colW+'px';}
    /* el video va directo en el escenario (fuera de .ys-letter) para que el modo «pantalla» se mezcle con lo que hay detrás */
    const fx=PORTAL_FX?document.createElement('video'):null;
    if(fx){fx.className='ys-letter-fx'+(V?' v':' side');fx.src=vcSrc(PORTAL_FX);fx.muted=true;fx.playsInline=true;stage.append(fx);fx.play().catch(()=>{});setTimeout(()=>fx.remove(),10000);}
    el.innerHTML=`<div class="ys-sparks">${stars}</div><div class="ys-halo"></div><p class="ys-letter-name">${esc(nombre)}</p>${lugar?`<p class="ys-letter-place">${flag?`<img src="${esc(flag)}" alt="">`:'📍'} ${esc(lugar)}</p>`:''}${trail}<div class="ys-fly"><div class="ys-env"><span class="ys-paper">${esc(nombre)}</span><span class="ys-env-front"></span><span class="ys-env-flap"></span><span class="ys-env-seal">✦</span><span class="ys-ring"></span></div></div>`;
    stage.append(el);destello(.55);
    try{
      const elTop=y0(el),nm=el.querySelector('.ys-letter-name'),pl=el.querySelector('.ys-letter-place');
      const nH=nm?nm.offsetHeight:nfs*1.1,pH=pl?pl.offsetHeight+10:0,blockH=nH+10+pH,band0=band?y0(band):SH*.72;
      let top;
      if(V){top=cR?cR.b+40:SH-blockH-80;top=Math.max(top,band0+60);top=Math.min(top,SH-blockH-30);}   // siempre por debajo del cuadro, más abajo
      else{const yA=110,yB=band0-14;top=Math.max(yA,yA+(yB-yA-blockH)/2);}
      const nt=top-elTop,ft=nt+nH/2;
      el.style.setProperty('--nt',nt+'px');el.style.setProperty('--pt',(nt+nH+10)+'px');el.style.setProperty('--ft',ft+'px');el.style.setProperty('--sy','0px');el.style.setProperty('--bh',blockH+'px');
      if(fx){fx.style.bottom='auto';fx.style.top=(top+blockH/2)+'px';fx.style.left=(V?SW/2:colL+colW/2)+'px';}
      const ar=band?.querySelector('.ys-archive');
      if(ar){const ax=x0(ar)+ar.offsetWidth/2,ay=y0(ar)+ar.offsetHeight/2,cx=V?SW/2:colL+colW/2;
        const ndx=Math.round(ax-cx),ndy=Math.round(ay-(elTop+ft));
        el.style.setProperty('--dx',ndx+'px');el.style.setProperty('--dy',ndy+'px');
        el.querySelectorAll('.ys-trail').forEach((t,i)=>{const f=(i+1)/10;t.style.setProperty('--x',((f*ndx)|0)+'px');t.style.setProperty('--y',((-4*190*f*(1-f)+ndy*f*f)|0)+'px');});}
    }catch{}
    setTimeout(()=>{archived++;bandKey='';renderBand();try{refreshTicker();}catch(e){}const a=band?.querySelector('.ys-archive');if(a){a.classList.remove('got');void a.offsetWidth;a.classList.add('got');}},9500);
    setTimeout(()=>{el.remove();band?.classList.remove('busy');next();},10000);};
  next();
}
const elfRead=(()=>{try{return new Set(JSON.parse(localStorage.getItem('aldea-elf-leidos')||'[]'));}catch{return new Set();}})();
function markRead(id){elfRead.add(id);try{localStorage.setItem('aldea-elf-leidos',JSON.stringify([...elfRead].slice(-400)));}catch{}}
const kindOf=r=>['foto','frase','gracias'].includes(r?.tipo)?r.tipo:'nombre';
function elfRow(r,old){if(!r||elfSeen.has(r.id))return;elfSeen.add(r.id);const k=kindOf(r),age=Date.now()-new Date(r.creado).getTime();
  if((k==='nombre'||k==='foto')&&r.nombre&&!String(r.lugar||'').trim()&&PAIS?.split){const sp=PAIS.split(r.nombre);if(sp.lugar)r={...r,nombre:sp.nombre,lugar:sp.lugar};}   // «Mateo, Lima, Perú» escrito todo junto
  if(r.lugar&&!r.pais&&PAIS)r={...r,pais:PAIS.detect(r.lugar)};
  if((k==='nombre'||k==='foto')&&r.nombre){elfCount++;elfBand.unshift(r);elfBand.length=Math.min(elfBand.length,15);
    if(!old||age<180000){bandQ.push(r);if(mode==='quiz')renderBand();}
    if(age<60000&&Date.now()-bandT0>3000)playLetter(r);else archived++;}
  if(old&&(elfRead.has(r.id)||age>600000))return;elfQ.push(r);}
function startElf(){
  stopShow();mode='duende';elfIdx=-1;elfNext=0;
  stage.classList.remove('episode','vertical-src');stage.classList.add('show','show-duende');show.hidden=false;$('#yt-ep').hidden=true;namer?.stop();
  video.pause();video2.pause();base=.3;vol();
  if(ELF.video){video.loop=true;video.muted=true;video.src=V&&ELF.videoV?ELF.videoV:ELF.video;video.classList.remove('off');video2.classList.add('off');video.play().catch(()=>{});}
  show.innerHTML=`<div class="ys-elf">${ELF.video?'':`<div class="ys-bg" style="background-image:url('${esc(ELF.imagen||'assets/santa-correo.webp')}')"></div>`}<div class="ys-elf-card"><span class="ys-chip">📜 Estelvia · Guardiana de las cartas</span><h2>Actualización de los nombres para Santa</h2><p class="ys-elf-ico">📜</p><p class="ys-elf-line"></p><p class="ys-chat ys-elf-left"></p></div><div class="ys-portal" hidden></div></div>`;
  startElfWatch();renderMode('duende');elfTick();
}
/* Portal mágico: se abre un remolino, se vuelve un cuadro dorado y aparece la foto (o la bandera); debajo, el nombre letra por letra. */
function portalShow(it){
  const box=show.querySelector('.ys-portal');if(!box)return;portalT.forEach(clearTimeout);portalT=[];
  const nombre=String(it.nombre||'').trim(),lugar=String(it.lugar||'').trim(),code=String(it.pais||'').trim()||PAIS?.detect(lugar)||'',flag=PAIS?.flag(code)||'';
  let kind,inner;
  if(it.kind==='foto'&&it.foto){kind='foto';inner=`<img class="ys-portal-photo" src="${esc(it.foto)}" alt="">`;}
  else if(it.kind==='gracias'){kind='gracias';inner=`<div class="ys-portal-icon">💝<small>¡Gracias!</small></div>`;}
  else if(flag){kind='flag';inner=`<img class="ys-portal-flag" src="${esc(flag)}" alt=""><span class="ys-portal-country">${esc(PAIS.name(code))}</span>`;}
  else{kind='carta';inner=`<div class="ys-portal-icon">${lugar?'🌎':'✉️'}</div>`;}
  const n=[...nombre].length,fs=n<=10?1:n<=16?.86:n<=24?.72:.6;let d=0;
  const letters=nombre.split(/\s+/).filter(Boolean).map(w=>`<b class="w">${[...w].map(c=>`<span style="--d:${(PORTAL_OPEN/1000*.75+(d++)*.055).toFixed(2)}s">${esc(c)}</span>`).join('')}</b>`).join(' ');
  let sparks='';for(let i=0;i<26;i++)sparks+=`<i style="--a:${(Math.random()*360)|0}deg;--r:${(48+Math.random()*30)|0}%;--t:${(Math.random()*1.1).toFixed(2)}s;--z:${(14+Math.random()*26)|0}px">✦</i>`;
  const place=lugar?`<p class="ys-portal-place">${kind!=='flag'&&flag?`<img src="${esc(flag)}" alt="">`:'📍'} ${esc(lugar)}</p>`:'';
  box.className='ys-portal k-'+kind;box.style.setProperty('--fs',fs);box.hidden=false;
  box.innerHTML=`<div class="ys-portal-stage"><div class="ys-portal-swirl"></div><div class="ys-portal-win">${inner}<div class="ys-portal-shine"></div></div><div class="ys-portal-ring"></div><div class="ys-portal-sparks">${sparks}</div></div><p class="ys-portal-name">${letters}</p>${place}${PORTAL_FX?`<video class="ys-portal-fx fx-in" src="${esc(vcSrc(PORTAL_FX))}" muted playsinline autoplay></video>`:''}${PORTAL_FX_OUT?`<video class="ys-portal-fx fx-out" src="${esc(vcSrc(PORTAL_FX_OUT))}" muted playsinline preload="auto"></video>`:''}`;
  void box.offsetWidth;box.classList.add('open');chime();
  const fin=box.querySelector('.fx-in'),fout=box.querySelector('.fx-out');fin?.play().catch(()=>{});
  portalT.push(setTimeout(()=>{box.classList.add('close');if(fout){fout.currentTime=0;fout.play().catch(()=>{});}},PORTAL_OPEN+PORTAL_HOLD));
  portalT.push(setTimeout(()=>{box.hidden=true;box.innerHTML='';box.className='ys-portal';},PORTAL_ALL));
}
/* Fotos: en pantalla completa con la plantilla de pantalla verde (Santa abre el portal y aparece la foto con el nombre).
   Vertical: portal; horizontal: se alternan la puerta mágica y el cuadro «Feliz Navidad». Se puede fijar con duende:{plantillaFoto:'…'}.
   Si el navegador no tiene WebGL o la foto no carga, se usa el portal pequeño. */
let tplScene=null,tplFlip=false;
const tplFor=()=>ELF.plantillaFoto||(V?'portal-vertical':(tplFlip=!tplFlip)?'puerta-horizontal':'cuadro-horizontal');
async function photoTemplate(it,id){
  const C=window.ALDEA_CHROMA,host=show.querySelector('.ys-elf');if(!C?.supported()||!host||!it.foto)return false;
  const lugar=String(it.lugar||'').trim(),code=String(it.pais||'').trim()||PAIS?.detect(lugar)||'';
  try{
    const scene=await C.create({template:id,photo:it.foto,nombre:String(it.nombre||'').trim(),lugar,flag:PAIS?.flag(code)||'',muted:!soundOn,volume:.85,hold:900});
    if(mode!=='duende'||!host.isConnected){scene.stop();return true;}
    tplScene?.stop();tplScene=scene;const wrap=document.createElement('div');wrap.className='ys-tpl';wrap.append(scene.canvas);host.append(wrap);
    void wrap.offsetWidth;wrap.classList.add('on');stage.classList.add('tpl-on');duckFor(scene.video.duration||8);chime();
    scene.play().catch(()=>{scene.video.muted=true;scene.play().catch(()=>{});});
    scene.done.then(()=>{wrap.classList.remove('on');stage.classList.remove('tpl-on');setTimeout(()=>{wrap.remove();if(tplScene===scene){scene.stop();tplScene=null;}},700);});
    return true;
  }catch{return false;}
}
let elfRetry=0;
function elfTick(){
  if(mode!=='duende')return;
  if(!elfWatch&&Date.now()-elfRetry>10000){elfRetry=Date.now();startElfWatch();}   // si la conexión falló, se vuelve a intentar
  const now=Date.now(),lf=show.querySelector('.ys-elf-left');
  if(lf){const t=`🔴 En vivo · ${elfCount} ${elfCount===1?'nombre recibido':'nombres recibidos'} · ¡Escribe el tuyo en los comentarios!`;if(lf.textContent!==t)lf.textContent=t;}
  if(now<elfNext||speechBusy())return;
  const ico=show.querySelector('.ys-elf-ico'),ln=show.querySelector('.ys-elf-line');if(!ln)return;
  let text,icon='📜',wait;
  if(elfIdx<0){elfIdx=0;text=pick(ELF_INTRO);wait=Math.max(8000,speakMs(text)+1500);}
  else if(elfQ.length){
    const r=elfQ.shift();markRead(r.id);const k=kindOf(r),nombre=String(r.nombre||'').trim(),lugar=String(r.lugar||'').trim(),texto=String(r.texto||'').trim();
    if(k==='frase'){icon='💬';text=texto||nombre;wait=Math.max(7000,speakMs(text)+1500);}
    else if(k==='gracias'){icon='💝';text=texto||(nombre?`¡Muchísimas gracias, ${nombre}${lugar?`, desde ${lugar},`:''} por tu regalito! ${pick(ELF_GRACIAS)}`:`¡Muchísimas gracias a todos por sus regalitos! ${pick(ELF_GRACIAS)}`);
      if(nombre)portalShow({...r,kind:'gracias'});wait=Math.max(nombre?PORTAL_ALL+400:7000,speakMs(text)+1500);}
    else if(nombre){icon=k==='foto'?'📸':'✉️';
      text=k==='foto'?`¡Miren quién llegó por el portal mágico! ${nombre}${lugar?`, desde ${lugar}`:''}. ${pick(ELF_FOTO)}`
        :elfQ.length>=2?(lugar?`¡${nombre}, desde ${lugar}!`:`¡${nombre}!`)   // con fila de nombres esperando, Estelvia los dice cortito
        :lugar?`¡Recibí el nombre de ${nombre}, que nos ve desde ${lugar}! ${ELF_BONITO[(elfN++)%ELF_BONITO.length]}`:`¡Recibí el nombre de ${nombre}! ${ELF_BONITO[(elfN++)%ELF_BONITO.length]}`;
      if(k==='foto'&&r.foto&&window.ALDEA_CHROMA?.supported()){const id=tplFor(),T=window.ALDEA_CHROMA.TEMPLATES[id];
        photoTemplate(r,id).then(ok=>{if(!ok)portalShow({...r,kind:k});});wait=Math.max(((T?.dur||8)+2.4)*1000,speakMs(text)+1200);}
      else{portalShow({...r,kind:k});wait=Math.max(PORTAL_ALL+400,speakMs(text)+1200);}}
    else return;
  }
  else{text=nextFrase();wait=Math.max(9000,speakMs(text)+2500);}
  elfNext=now+wait;
  ico.textContent=icon;ln.textContent=text;ln.classList.remove('in');void ln.offsetWidth;ln.classList.add('in');
  say(text,1.3);
}
/* ---------- En vivo «📷 Fotos» (independiente de la Lista de los buenos y de «Nombres») ----------
   Cada foto enviada desde /admin (tabla fotos_aire): Santa dice «Quién acaba de ingresar es…», el nombre con su voz grabada
   y «¡Felicidades! …»; la foto aparece en la pantalla verde justo cuando Santa dice el nombre. Entre foto y foto, vuelos en trineo.
   Vertical: plantilla a pantalla completa. Horizontal: plantillas horizontales a pantalla completa o verticales al centro con paneles. */
const FT=window.ALDEA_FOTOS||{},SPEECH=window.SANTA_LIST_SPEECH;
let fotoQ=[],fotoSeen=new Set(),fotoWatch=false,fotoBusy=false,fotoScene=null,fotoCount=0,fotoRecent=[],fotoAud=[],fotoTimers=[],fotoLastTpl='',fotoLet=-1;
let vueloI=Math.floor(Math.random()*Math.max(1,(FT.vuelos||[]).length));
const fotoRead=(()=>{try{return new Set(JSON.parse(localStorage.getItem('aldea-fotos-leidas')||'[]'));}catch{return new Set();}})();
function fotoMark(id){fotoRead.add(id);try{localStorage.setItem('aldea-fotos-leidas',JSON.stringify([...fotoRead].slice(-300)));}catch{}}
let fotoGQ=[],fotoNextAt=0,fotoInvitaAt=0,fotoPhr=0,fotoDeckG=[],fotoDeckA=[];
const fotoToday=new Map();let fotoMeta=FT.metaDia||100,fotoMetaParty=false,fotoMuroAt=0,fotoRachaT=[],fotoRachaParty=false,fotoTodayLoaded=false;
const FF=window.ALDEA_FOTOS_FRASES||{frases:FT.letreros||[],gracias:[]};
const fotoDeal=(deck,list)=>{if(!deck.length){deck.push(...list);for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}}return deck.pop()||'';};
const GRACIAS_TPL=[(n,l)=>`¡Muchísimas gracias, ${n}${l?`, desde ${l},`:''} por tu regalito! Santa y toda la aldea te mandan un abrazo enorme.`,
  (n)=>`${n}, ¡gracias de corazón por tu apoyo! Gracias a ti la magia de la aldea sigue encendida.`,
  (n)=>`¡Un aplauso para ${n}! Gracias por tu regalito: los duendes están bailando de alegría.`,
  (n,l)=>`Gracias, ${n}${l?`, desde ${l}`:''}, por ayudarnos a llevar la Navidad a más hogares. ¡Santa te tiene en su lista dorada!`];
function fotoRow(r,old){if(!r||fotoSeen.has(r.id))return;fotoSeen.add(r.id);
  const stale=old&&(fotoRead.has(r.id)||Date.now()-new Date(r.creado).getTime()>600000);
  if(r.tipo==='gracias'){if(!stale)fotoGQ.push(r);return;}
  if(!r.foto)return;fotoCount++;fotoToday.set(r.id,r);
  if(stale){fotoAddRecent(r);return;}
  fotoQ.push(r);fotoPanels();}   // entra en su turno, cuando Estelvia termina la frase que está diciendo
function startFotoWatch(){if(!fotoWatch&&window.ALDEA_DB?.configured&&window.ALDEA_DB.watchFotos){fotoWatch=true;window.ALDEA_DB.watchFotos(fotoRow).catch(()=>{fotoWatch=false;});}
  if(!fotoTodayLoaded&&window.ALDEA_DB?.fotosHoy){fotoTodayLoaded=true;window.ALDEA_DB.fotosHoy().then(rows=>{for(const r of rows)fotoToday.set(r.id,r);if(!fotoRecent.length)fotoRecent=rows.slice(0,4);
    while(fotoToday.size>=fotoMeta)fotoMeta+=FT.metaDia||100;fotoPanels();}).catch(()=>{fotoTodayLoaded=false;});}}
function fotoAddRecent(r){fotoRecent.unshift(r);fotoRecent.length=Math.min(fotoRecent.length,4);fotoPanels();}
function fotoPanels(){
  const n=Math.max(fotoToday.size,fotoCount),pct=Math.min(100,Math.round(n/fotoMeta*100));
  for(const c of show.querySelectorAll('.ys-fx-meta')){c.querySelector('b').textContent=`⭐ ${n} de ${fotoMeta}`;c.querySelector('i').style.width=pct+'%';}
  const r=show.querySelector('.ys-fx-recent');if(r)r.innerHTML=fotoRecent.length?fotoRecent.map(x=>`<li><img src="${esc(x.foto)}" alt=""><span><b>${esc(x.nombre)}</b>${x.lugar?`<small>📍 ${esc(x.lugar)}</small>`:''}</span></li>`).join(''):'<li class="empty">📷 ¡Las fotos que lleguen aparecerán aquí!</li>';
}
function fotoVuelo(){const v=show.querySelector('.ys-fx-vuelo'),list=FT.vuelos||[];if(!v||!list.length)return;
  v.src=list[vueloI%list.length];vueloI++;v.play().catch(()=>{});}
function startFotos(){
  stopShow();mode='fotos';
  stage.classList.remove('episode','vertical-src');stage.classList.add('show','show-fotos');show.hidden=false;$('#yt-ep').hidden=true;namer?.stop();
  video.pause();video2.pause();base=.35;vol();
  show.innerHTML=`<div class="ys-fotos"><div class="ys-fx-bg"></div>
    <div class="ys-fx-screen"><video class="ys-fx-vuelo" muted playsinline></video><p class="ys-fx-letrero"><small>🎙️ Estelvia · guardiana de las cartas</small><span></span></p></div><div class="ys-fx-thanks" hidden></div>
    <aside class="ys-fx-side ys-fx-l"><span class="ys-chip">📷 Fotos en vivo</span><h2>Lista de los buenos</h2><p class="ys-fx-now">🛷 Esperando la próxima foto…</p><p class="ys-fx-place"></p><div class="ys-fx-meta"><b></b><span>niños buenos hoy · meta del día</span><div class="bar"><i></i></div></div><p class="ys-fx-how">Pide a un adulto que envíe tu foto con tu nombre</p></aside>
    <aside class="ys-fx-side ys-fx-r"><h3>✨ Acaban de ingresar</h3><ul class="ys-fx-recent"></ul></aside>
    <div class="ys-fx-chip"><span class="ys-chip">📷 Fotos en vivo · Lista de los buenos</span><div class="ys-fx-meta"><b></b><span>niños hoy</span><div class="bar"><i></i></div></div></div><div class="ys-fx-muro" hidden></div><div class="ys-fx-rain" hidden></div><div class="ys-fx-tpl"></div></div>`;
  const v=show.querySelector('.ys-fx-vuelo');v.addEventListener('ended',fotoVuelo);v.addEventListener('error',()=>setTimeout(fotoVuelo,500));fotoVuelo();
  fotoNextAt=Date.now()+1500;fotoInvitaAt=Date.now()+(FT.invitaCada||360000);fotoMuroAt=Date.now()+Math.min(240000,FT.muroCada||600000);
  fotoPanels();startFotoWatch();renderMode('fotos');fotoTick();
}
/* Turnos del en vivo «Fotos» (cada cosa espera a que termine la anterior, nada se corta a la mitad):
   1) foto nueva → aviso de Estelvia + bienvenida de Santa; 2) agradecimiento a un donador (lo lee Estelvia);
   3) cada cierto tiempo, la invitación de Santa; 4) si no, una frase de animación (cada 4, un agradecimiento a quienes comparten). */
function fotoLine(text,cls=''){const el=show.querySelector('.ys-fx-letrero');if(!el)return;el.className='ys-fx-letrero'+(cls?' '+cls:'');el.querySelector('span').textContent=text;void el.offsetWidth;el.classList.add('in');}
function fotoSpeak(text){const t0=Date.now();fotoNextAt=Infinity;return say(text,1.3).then(()=>new Promise(res=>{const end=Math.max(Date.now(),t0+speakMs(text));fotoNextAt=end+900;setTimeout(res,end-Date.now());}));}   // termina cuando acaba la voz (o el tiempo de lectura, si no hay voz)
function fotoRain(ms){const el=show.querySelector('.ys-fx-rain');if(!el)return;let h='';for(let i=0;i<46;i++)h+=`<i style="left:${(Math.random()*100).toFixed(1)}%;animation-delay:${(Math.random()*2.5).toFixed(2)}s;animation-duration:${(2.6+Math.random()*2.4).toFixed(2)}s;font-size:${(18+Math.random()*30)|0}px">${'✦★❄✨'[i%4]}</i>`;
  el.innerHTML=h;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>{el.hidden=true;el.innerHTML='';},ms);}
/* Muro de los niños buenos de hoy: mosaico con las fotos del día mientras Estelvia lo presenta. */
function fotoMuro(){const box=show.querySelector('.ys-fx-muro');if(!box)return;const list=[...fotoToday.values()].sort((a,b)=>new Date(b.creado)-new Date(a.creado)).slice(0,V?20:24);
  box.innerHTML=`<h3>🌟 Muro de los niños buenos de hoy</h3><div class="grid">${list.map((r,i)=>`<figure style="animation-delay:${(i*.08).toFixed(2)}s"><img src="${esc(r.foto)}" alt=""><figcaption>${esc(r.nombre)}</figcaption></figure>`).join('')}</div><p>⭐ ${fotoToday.size} niños buenos hoy · ¡envía tu foto y aparece aquí!</p>`;
  box.hidden=false;box.classList.remove('on');void box.offsetWidth;box.classList.add('on');show.querySelector('.ys-fotos')?.classList.add('busy');
  const text=`¡Miren el muro de los niños buenos de hoy! Ya son ${fotoToday.size}. ¡Felicidades a todos! ¿Y tú? ¡Envía tu foto!`;
  fotoLine(text,'gracias');const t0=Date.now();fotoSpeak(text).then(()=>{fotoNextAt=Infinity;return new Promise(res=>setTimeout(res,Math.max(0,12000-(Date.now()-t0))));}).then(()=>{fotoNextAt=Date.now()+900;box.classList.remove('on');show.querySelector('.ys-fotos')?.classList.remove('busy');setTimeout(()=>{if(!box.classList.contains('on'))box.hidden=true;},700);});}
function fotoTick(){
  if(mode!=='fotos'||fotoBusy||speechBusy()||Date.now()<fotoNextAt)return;
  if(fotoQ.length){fotoNext();return;}
  if(fotoGQ.length){const r=fotoGQ.shift();fotoMark(r.id);const n=String(r.nombre||'').trim(),l=String(r.lugar||'').trim();
    const text=String(r.texto||'').trim()||(n?GRACIAS_TPL[Math.floor(Math.random()*GRACIAS_TPL.length)](n,l):'¡Muchísimas gracias a todos por sus regalitos!');
    const box=show.querySelector('.ys-fx-thanks');if(box){box.innerHTML=`<span class="ys-chip">💝 Gracias de la aldea</span><b>${esc(n||'¡Gracias!')}</b>${l?`<small>📍 ${esc(l)}</small>`:''}<i></i><i></i><i></i><i></i><i></i><i></i>`;box.hidden=false;box.classList.remove('on');void box.offsetWidth;box.classList.add('on');}
    fotoLine(text,'gracias');fotoSpeak(text).then(()=>{const b=show.querySelector('.ys-fx-thanks');if(b){b.classList.remove('on');setTimeout(()=>{if(!b.classList.contains('on'))b.hidden=true;},600);}});return;}
  const n=Math.max(fotoToday.size,fotoCount);
  if(n>=fotoMeta&&!fotoMetaParty){fotoMetaParty=true;const meta=fotoMeta;fotoMeta+=FT.metaDia||100;fotoRain(9000);fotoPanels();
    const text=`¡Lo logramos! Ya son ${meta} niños buenos en la lista de hoy. ¡Gracias a todos! Vamos por la siguiente meta: ${fotoMeta}.`;fotoLine(text,'gracias');fotoSpeak(text).then(()=>{fotoMetaParty=false;});return;}
  if(fotoRachaParty){fotoRachaParty=false;fotoRain(7000);const text=FF.racha?fotoDeal([],FF.racha):'¡Racha de bienvenidas! Tres niños buenos seguidos entraron a la lista. ¡Santa está feliz!';fotoLine(text,'gracias');fotoSpeak(text);return;}
  if(Date.now()>=fotoMuroAt&&fotoToday.size>=4){fotoMuroAt=Date.now()+(FT.muroCada||600000);fotoMuro();return;}
  if(FT.invita&&Date.now()>=fotoInvitaAt&&(!FT.invitaHasta||Date.now()<Date.parse(FT.invitaHasta))){fotoInvitaAt=Date.now()+(FT.invitaCada||360000);fotoBusy=true;fotoLine('🎅 Santa tiene un mensaje para ti…','santa');
    const a=new Audio(FT.invita);a.muted=!soundOn;fotoAud.push(a);duckFor(32);
    audEnd(a).then(()=>{fotoAud=fotoAud.filter(x=>x!==a);if(mode!=='fotos')return;fotoBusy=false;fotoNextAt=Date.now()+900;});return;}
  const thanks=FF.gracias?.length&&(++fotoPhr%4===0);
  const text=thanks?fotoDeal(fotoDeckA,FF.gracias):fotoDeal(fotoDeckG,FF.frases||[]);if(!text){fotoNextAt=Date.now()+5000;return;}
  fotoLine(text,thanks?'gracias':'');fotoSpeak(text);
}
function fotoStop(){for(const t of fotoTimers)clearTimeout(t);fotoTimers=[];for(const a of fotoAud){a.pause();a.removeAttribute('src');}fotoAud=[];fotoScene?.stop();fotoScene=null;fotoBusy=false;}
async function fotoNext(){
  if(mode!=='fotos'||fotoBusy||!fotoQ.length)return;
  fotoBusy=true;const r=fotoQ.shift();fotoMark(r.id);
  try{await fotoPlay(r);}catch{}
  if(mode!=='fotos')return;
  fotoBusy=false;fotoNextAt=Date.now()+1200;fotoAddRecent(r);
  {const lim=(FT.rachaMinutos||6)*60000,k=FT.rachaFotos||3;fotoRachaT.push(Date.now());fotoRachaT=fotoRachaT.filter(t=>Date.now()-t<lim);if(fotoRachaT.length>=k){fotoRachaT=[];fotoRachaParty=true;}}const now=show.querySelector('.ys-fx-now');if(now){now.textContent='🛷 Esperando la próxima foto…';show.querySelector('.ys-fx-place').textContent='';}
}
/* Cuándo termina de hablar Santa, contado desde que empieza el video: el nombre suena en el segundo «from» del video,
   luego 0,15 s de pausa y «¡Felicidades!…». La plantilla usa este dato para ir en cámara lenta y no congelarse. */
const voiceEnd=(from,an,a2)=>{const d=a=>a&&Number.isFinite(a.duration)?a.duration:0;return from+(an?d(an)||1:1.3)+.15+(d(a2)||7)+.25;};
const audReady=a=>new Promise(res=>{if(a.readyState>=3)return res();const t=setTimeout(res,5000);a.addEventListener('canplaythrough',()=>{clearTimeout(t);res();},{once:true});a.addEventListener('error',()=>{clearTimeout(t);res();},{once:true});a.load();});
const audEnd=a=>new Promise(res=>{const d=(Number.isFinite(a.duration)?a.duration:4)*1000+1500,t=setTimeout(res,d);a.addEventListener('ended',()=>{clearTimeout(t);res();},{once:true});a.play().catch(()=>{clearTimeout(t);setTimeout(res,1500);});});
function findVoice(nombre){const cat=window.SANTA_NAME_AUDIO||[];if(!SPEECH||!cat.length||!nombre)return null;const w=nombre.split(/\s+/);
  return SPEECH.find(cat,nombre)||(w.length>2&&SPEECH.find(cat,w.slice(0,2).join(' ')))||SPEECH.find(cat,w[0])||null;}
async function fotoPlay(r){
  const C=window.ALDEA_CHROMA,nombre=String(r.nombre||'').trim(),lugar=String(r.lugar||'').trim(),code=String(r.pais||'').trim()||PAIS?.detect(lugar)||'';
  const pool=((V?FT.vertical:FT.horizontal)||['portal-vertical']).filter(id=>C?.TEMPLATES[id]);
  let id=pool[Math.floor(Math.random()*pool.length)]||'portal-vertical';if(pool.length>1&&id===fotoLastTpl)id=pool[(pool.indexOf(id)+1)%pool.length];fotoLastTpl=id;
  const T=C?.TEMPLATES[id],rec=findVoice(nombre),girl=(r.genero||rec?.gender)==='girl';
  const mk=src=>{const a=new Audio(src);a.preload='auto';a.muted=!soundOn;a.volume=1;fotoAud.push(a);return a;};
  const a1=mk(girl&&FT.frase1Nina?FT.frase1Nina:FT.frase1),a2=mk(girl&&FT.frase2Nina?FT.frase2Nina:FT.frase2),an=rec?mk(rec.src):null;   // niño o niña, cada uno con su audio
  const avisoP=Promise.all([a1,a2,an].filter(Boolean).map(audReady));
  // Estelvia anuncia: «¡Hemos recibido un nuevo nombre! …» (o el audio grabado, si lo hay) y da pase a Santa
  const aviso=FT.avisoTexto||'¡Hemos recibido un nuevo nombre! Le doy pase a Santa Claus para la bienvenida.';
  fotoLine(aviso,'aviso');
  if(FT.avisoAudio){const av=mk(FT.avisoAudio);await audReady(av);await audEnd(av);}
  else{const t0=Date.now();await say(aviso,1.3);const rest=t0+speakMs(aviso)-Date.now();if(!soundOn||!narr)await new Promise(res=>setTimeout(res,Math.max(0,rest)));}
  await avisoP;if(mode!=='fotos')return;
  await new Promise(res=>setTimeout(res,350));
  const lead=(Number.isFinite(a1.duration)?a1.duration:2.53)+.05,from=T?.from??1;
  const phraseDelay=Math.max(0,from-lead),videoDelay=Math.max(0,lead-from);
  let audioDone;const audioP=new Promise(res=>{audioDone=res;});
  const box=show.querySelector('.ys-fx-tpl');
  let scene=null;
  if(C?.supported()&&T){try{scene=await C.create({template:id,photo:r.foto,nombre,lugar,flag:PAIS?.flag(code)||'',muted:!soundOn,volume:.45,hold:700,holdUntil:audioP,nameAt:from+.05,endAt:voiceEnd(from,an,a2)});}catch{scene=null;}}
  if(mode!=='fotos'){scene?.stop();return;}
  if(!scene){// sin WebGL o sin plantilla: la foto en un marco dorado
    const el=document.createElement('div');el.className='ys-fx-plain';el.innerHTML=`<img src="${esc(r.foto)}" alt=""><b>${esc(nombre)}</b>${lugar?`<small>📍 ${esc(lugar)}</small>`:''}`;
    scene={canvas:el,template:{vertical:true},play(){return Promise.resolve();},stop(){},done:audioP.then(()=>new Promise(res=>setTimeout(res,900)))};}
  fotoScene=scene;
  // si el video se traba, la voz espera con él (y sigue cuando el video sigue): así no se desincronizan
  if(scene.video){const held=[];
    scene.video.addEventListener('waiting',()=>{for(const a of fotoAud)if(!a.paused&&!a.ended){a.pause();held.push(a);}});
    scene.video.addEventListener('playing',()=>{while(held.length)held.shift().play().catch(()=>{});});}
  const wrap=document.createElement('div');wrap.className='ys-fx-layer'+(scene.template.vertical?'':' wide');wrap.append(scene.canvas);
  const total=lead+(an?an.duration||1:1.2)+(a2.duration||7)+.4;duckFor(total+1);
  // 1) «Quién acaba de ingresar es…»  2) el nombre (voz grabada; si no hay, el narrador)  3) «¡Felicidades! …»
  fotoTimers.push(setTimeout(async()=>{
    await audEnd(a1);if(mode!=='fotos')return;
    destello(.5);   // la foto aparece: polvo de destello
    const now=show.querySelector('.ys-fx-now');if(now){now.textContent=`✨ ${nombre}`;show.querySelector('.ys-fx-place').textContent=lugar?`📍 ${lugar}`:'';}
    if(an)await audEnd(an);else{say(nombre,1);await new Promise(res=>setTimeout(res,1300));}
    if(mode!=='fotos')return;await new Promise(res=>setTimeout(res,150));await audEnd(a2);audioDone();
  },phraseDelay*1000));
  fotoTimers.push(setTimeout(()=>{if(mode!=='fotos')return;box.append(wrap);void wrap.offsetWidth;wrap.classList.add('on');show.querySelector('.ys-fotos')?.classList.add('busy');if(!scene.template.vertical)stage.classList.add('tpl-on');
    show.querySelector('.ys-fx-vuelo')?.pause();scene.play().catch(()=>{scene.video&&(scene.video.muted=true,scene.play().catch(()=>{}));});},videoDelay*1000));
  await Promise.race([scene.done,new Promise(res=>setTimeout(res,30000))]);
  if(mode!=='fotos')return;
  wrap.classList.remove('on');stage.classList.remove('tpl-on');show.querySelector('.ys-fotos')?.classList.remove('busy');show.querySelector('.ys-fx-vuelo')?.play().catch(()=>{});
  await new Promise(res=>setTimeout(res,650));wrap.remove();scene.stop();fotoScene=null;for(const a of fotoAud)a.removeAttribute('src');fotoAud=[];
}
/* ---------- En vivo «✨ Portal» (independiente de Nombres y de Fotos) ----------
   Santa recorre solo la lista de nombres grabados: «¿Quién acaba de ingresar es…?» + el nombre con su voz + «¡Felicidades!…»
   (versión niño o niña según la grabación). Santa abre el portal (plantilla de pantalla verde) y dentro aparece un paisaje
   mágico de la aldea con el nombre en letras doradas. No necesita /admin ni Supabase. */
/* Las 7 plantillas de pantalla verde: portales, cuadros «Feliz Navidad» y el holograma que proyecta la máquina de Santa.
   Vertical: las 5 verticales. Horizontal: las 2 horizontales a pantalla completa y las 5 verticales al centro con paneles. */
const PORTAL_TPL={v:['portal-vertical','portal2-vertical','navidad-vertical','navidad-santa-vertical','holograma-vertical'],
  h:['puerta-horizontal','cuadro-horizontal','portal-vertical','portal2-vertical','navidad-vertical','navidad-santa-vertical','holograma-vertical']};
const PORTAL_IMGS=['assets/aldea-luces.webp','assets/renos-establo.webp','assets/aldea-hero.webp'];
let ptDeck=[],ptTplDeck=[],ptBusy=false,ptCount=0,ptTpl='',ptImg=0,ptAud=[],ptScene=null,ptT=0,ptQ=[],ptSeen=new Set(),ptWatch=false,ptRetry=0;
const DESTELLO=FT.destello||'assets/efectos/destello.mp3';
function destello(vol=.55){if(!soundOn)return;try{const a=new Audio(DESTELLO);a.volume=vol;a.play().catch(()=>{});}catch{}}   // sonido de polvo de destello
const ptRead=(()=>{try{return new Set(JSON.parse(localStorage.getItem('aldea-portal-leidos')||'[]'));}catch{return new Set();}})();
function ptMark(id){ptRead.add(id);try{localStorage.setItem('aldea-portal-leidos',JSON.stringify([...ptRead].slice(-300)));}catch{}}
function ptRow(r,old){if(!r?.nombre||ptSeen.has(r.id))return;ptSeen.add(r.id);
  if(old&&(ptRead.has(r.id)||Date.now()-new Date(r.creado).getTime()>600000))return;
  if(!String(r.lugar||'').trim()&&PAIS?.split){const sp=PAIS.split(r.nombre);if(sp.lugar)r={...r,nombre:sp.nombre,lugar:sp.lugar};}
  ptQ.push(r);ptQueueInfo();}
function startPortalWatch(){if(!ptWatch&&window.ALDEA_DB?.configured&&window.ALDEA_DB.watchPortal){ptWatch=true;ptRetry=Date.now();window.ALDEA_DB.watchPortal(ptRow).catch(()=>{ptWatch=false;});}}
function ptName(){const cat=(window.SANTA_NAME_AUDIO||[]).filter(r=>r.src);if(!cat.length)return null;
  if(!ptDeck.length){ptDeck=cat.slice();for(let i=ptDeck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ptDeck[i],ptDeck[j]]=[ptDeck[j],ptDeck[i]];}}return ptDeck.pop();}
/* Pantalla entre escena y escena: frase en letras doradas grandes, letra por letra, con remolino y polvo de estrellas. */
const PT_FRASES=['Santa está abriendo el portal mágico…','¿Quién será el próximo niño bueno?','El portal mágico se está encendiendo…','Los duendes preparan el polvo de estrellas…'];
let ptFr=0;
function ptMagic(text){const box=show.querySelector('.ys-pt-magic');if(!box)return;
  let d=0;const letters=text.split(' ').map(w=>`<b class="w">${[...w].map(c=>`<span style="--d:${((d++)*.045).toFixed(2)}s">${esc(c)}</span>`).join('')}</b>`).join(' ');
  let st='';for(let i=0;i<34;i++)st+=`<i style="left:${(Math.random()*100).toFixed(1)}%;top:${(Math.random()*100).toFixed(1)}%;--t:${(Math.random()*3).toFixed(2)}s;--z:${(14+Math.random()*30)|0}px">${'✦✧★✨'[i%4]}</i>`;
  box.innerHTML=`<div class="ys-pt-swirl"></div><div class="ys-pt-stars">${st}</div><p class="ys-pt-title">${letters}</p><p class="ys-pt-sub">✨ Portal mágico · Lista de los buenos ✨</p>`;
  box.classList.remove('in');void box.offsetWidth;box.classList.add('in');}
function ptQueueInfo(){const el=show.querySelector('.ys-pt-queue');if(el)el.textContent=ptQ.length?`💌 ${ptQ.length} ${ptQ.length===1?'nombre enviado espera':'nombres enviados esperan'} su turno`:'';}
function startPortal(){
  stopShow();mode='portal';ptBusy=false;
  stage.classList.remove('episode','vertical-src');stage.classList.add('show','show-fotos','show-portal');show.hidden=false;$('#yt-ep').hidden=true;namer?.stop();
  video.pause();video2.pause();base=.3;vol();
  show.innerHTML=`<div class="ys-fotos ys-portal-live"><div class="ys-fx-bg"></div>
    <div class="ys-fx-screen ys-pt-wait"><div class="ys-pt-magic"></div></div>
    <aside class="ys-fx-side ys-fx-l"><span class="ys-chip">✨ Portal mágico</span><h2>Lista de los buenos</h2><p class="ys-fx-now">✨</p><p class="ys-fx-place"></p><p class="ys-pt-count"></p><p class="ys-pt-queue"></p><p class="ys-fx-how">Santa recibe a los niños de su lista, uno por uno</p></aside>
    <aside class="ys-fx-side ys-fx-r"><h3>✨ Acaban de ingresar</h3><ul class="ys-fx-recent ys-pt-recent"><li class="empty">El portal se está abriendo…</li></ul></aside>
    <div class="ys-fx-chip"><span class="ys-chip">✨ Portal mágico · Lista de los buenos</span></div><div class="ys-fx-tpl"></div></div>`;
  ptMagic(PT_FRASES[0]);startPortalWatch();renderMode('portal');ptT=setTimeout(ptNext,3200);
}
function ptStop(){clearTimeout(ptT);for(const a of ptAud){a.pause();a.removeAttribute('src');}ptAud=[];ptScene?.stop();ptScene=null;ptBusy=false;}
const ptRecent=[];
async function ptNext(){
  if(mode!=='portal'||ptBusy)return;
  if(!ptWatch&&Date.now()-ptRetry>10000)startPortalWatch();
  let item;
  if(ptQ.length){const r=ptQ.shift();ptMark(r.id);ptQueueInfo();item={nombre:String(r.nombre).trim(),lugar:String(r.lugar||'').trim(),pais:r.pais||PAIS?.detect(r.lugar)||'',foto:r.foto||'',genero:r.genero||'',voice:findVoice(String(r.nombre).trim())};}
  else{const rec=ptName();if(!rec){ptMagic('Todavía no hay nombres grabados');return;}item={nombre:rec.name,lugar:'',pais:'',foto:'',genero:rec.gender,voice:rec};}
  ptBusy=true;try{await ptPlay(item);}catch{}
  if(mode!=='portal')return;ptBusy=false;ptCount++;ptRecent.unshift(item);ptRecent.length=Math.min(ptRecent.length,6);
  const c=show.querySelector('.ys-pt-count');if(c)c.textContent=`⭐ ${ptCount} ${ptCount===1?'niño recibido':'niños recibidos'} en esta transmisión`;
  const now=show.querySelector('.ys-fx-now');if(now)now.textContent='✨';const pl=show.querySelector('.ys-fx-place');if(pl)pl.textContent='';
  const r=show.querySelector('.ys-pt-recent');if(r)r.innerHTML=ptRecent.map(x=>`<li>${x.foto?`<img src="${esc(x.foto)}" alt="">`:''}<span><b>${esc(x.nombre)}</b>${x.lugar?`<small>${x.pais&&PAIS?`<img class="fl" src="${esc(PAIS.flag(x.pais))}" alt=""> `:'📍 '}${esc(x.lugar)}</small>`:''}</span></li>`).join('');
  ptMagic(ptQ.length?'¡Llega un nombre nuevo al portal!':PT_FRASES[ptFr++%PT_FRASES.length]);
  ptT=setTimeout(ptNext,3400);
}
async function ptPlay(it){
  const C=window.ALDEA_CHROMA,nombre=it.nombre,girl=(it.genero||it.voice?.gender)==='girl';
  const pool=(V?PORTAL_TPL.v:PORTAL_TPL.h).filter(id=>C?.TEMPLATES[id]);
  if(!ptTplDeck.length){ptTplDeck=pool.slice();for(let i=ptTplDeck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ptTplDeck[i],ptTplDeck[j]]=[ptTplDeck[j],ptTplDeck[i]];}if(ptTplDeck.length>1&&ptTplDeck.at(-1)===ptTpl)ptTplDeck.unshift(ptTplDeck.pop());}
  const id=ptTplDeck.pop()||'portal-vertical';ptTpl=id;const T=C?.TEMPLATES[id];   // salen todas antes de repetir
  const mk=src=>{const a=new Audio(src);a.preload='auto';a.muted=!soundOn;ptAud.push(a);return a;};
  const a1=mk(girl&&FT.frase1Nina?FT.frase1Nina:FT.frase1),a2=mk(girl&&FT.frase2Nina?FT.frase2Nina:FT.frase2),an=it.voice?mk(it.voice.src):null;
  await Promise.all([a1,a2,an].filter(Boolean).map(audReady));if(mode!=='portal')return;
  const lead=(Number.isFinite(a1.duration)?a1.duration:2.4)+.05,from=T?.from??1,phraseDelay=Math.max(0,from-lead),videoDelay=Math.max(0,lead-from);
  let audioDone;const audioP=new Promise(res=>{audioDone=res;});
  let scene=null;const photo=it.foto||PORTAL_IMGS[ptImg++%PORTAL_IMGS.length],flag=it.pais&&PAIS?PAIS.flag(it.pais):'';
  if(C?.supported()&&T){try{scene=await C.create({template:id,photo,nombre,lugar:it.lugar,flag,hold:600,holdUntil:audioP,nameAt:from+.05,endAt:voiceEnd(from,an,a2)});}catch{scene=null;}}
  if(mode!=='portal'){scene?.stop();return;}
  if(!scene){const el=document.createElement('div');el.className='ys-fx-plain';el.innerHTML=`<img src="${esc(photo)}" alt=""><b>${esc(nombre)}</b>${it.lugar?`<small>📍 ${esc(it.lugar)}</small>`:''}`;
    scene={canvas:el,template:{vertical:true},play(){return Promise.resolve();},stop(){},done:audioP.then(()=>new Promise(res=>setTimeout(res,900)))};}
  ptScene=scene;const box=show.querySelector('.ys-fx-tpl'),wrap=document.createElement('div');wrap.className='ys-fx-layer'+(scene.template.vertical?'':' wide');wrap.append(scene.canvas);
  duckFor(lead+(an?.duration||1.3)+(a2.duration||7)+1.5);
  setTimeout(async()=>{await audEnd(a1);if(mode!=='portal')return;
    destello(.5);   // la foto aparece en el portal: polvo de destello
    const now=show.querySelector('.ys-fx-now');if(now)now.textContent=`✨ ${nombre}`;const pl=show.querySelector('.ys-fx-place');if(pl)pl.textContent=it.lugar?`📍 ${it.lugar}`:'';
    if(an)await audEnd(an);else{const t0=Date.now();await say(nombre,1);const rest=t0+1300-Date.now();if(rest>0)await new Promise(res=>setTimeout(res,rest));}
    if(mode!=='portal')return;await new Promise(res=>setTimeout(res,150));await audEnd(a2);audioDone();},phraseDelay*1000);
  setTimeout(()=>{if(mode!=='portal')return;box.append(wrap);void wrap.offsetWidth;wrap.classList.add('on');show.querySelector('.ys-fotos')?.classList.add('busy');if(!scene.template.vertical)stage.classList.add('tpl-on');
    scene.play().catch(()=>{scene.play().catch(()=>{});});},videoDelay*1000);
  await Promise.race([scene.done,new Promise(res=>setTimeout(res,30000))]);if(mode!=='portal')return;
  wrap.classList.remove('on');stage.classList.remove('tpl-on');show.querySelector('.ys-fotos')?.classList.remove('busy');
  await new Promise(res=>setTimeout(res,600));wrap.remove();scene.stop();ptScene=null;for(const a of ptAud)a.removeAttribute('src');ptAud=[];
}
/* 👑 Regalos de los Reyes (reyes.js): del 26 de diciembre al 6 de enero. */
const reyesShow=window.ALDEA_REYES?.create({host:show,vertical:V,say:(t,p)=>say(t,p),chime})||null;
function startNoche(){
  stopShow();mode='nochebuena';current=-1;act=video;idle=video2;video.dataset.src='';stage.classList.remove('episode','vertical-src');stage.classList.add('noche');
  bgVideo.pause();bgVideo.removeAttribute('src');$('#yt-ep').hidden=true;base=.5;vol();
  namer?.setLabel(X[lang].noche);namer?.start();namer?.setSound(soundOn);syncLista();renderMode('nochebuena');refreshTicker(true);
}
function stopShow(){fxStop();fotoStop();reyesShow?.stop();storyActive=false;if(typeof ptStop==='function')ptStop();const nb=$('#yt-names');if(nb)nb.hidden=true;if(mode==='duende'){video.pause();video.removeAttribute('src');video.loop=false;}hush();hostKey='';clearTimeout(showTimer);portalT.forEach(clearTimeout);portalT=[];tplScene?.stop();tplScene=null;stage.classList.remove('tpl-on');clearTimeout(phraseT);phrase?.pause();stage.classList.remove('noche');namer?.setLabel('');showAudio?.pause();showAudio=null;show.innerHTML='';show.hidden=true;quizIdx=-1;slideIdx=-1;stage.classList.remove('show','show-quiz','show-musica','show-tarjetas','show-cuento','show-duende','show-fotos','show-portal','show-colores','show-biblia','show-ninos','show-mundo','show-reyes','show-regalos','show-biblioteca','show-terror','show-medianoche','show-serie','bib-fit-port','bib-fit-land');}
function startShow(kind,arg){
  stopShow();if(isEp()){video.pause();}bgVideo.pause();bgVideo.removeAttribute('src');
  mode=kind;stage.classList.remove('episode','vertical-src');stage.classList.add('show','show-'+(kind==='cuentos'?'cuento':kind));show.hidden=false;$('#yt-ep').hidden=true;
  namer?.stop();
  if(kind==='quiz'){refreshTicker(true);current=-1;act=video;idle=video2;video.dataset.src='';base=.45;vol();syncLista();quizTick();}
  else if(kind!=='musica'){video.pause();video2.pause();}
  if(kind==='tarjetas'){base=.85;vol();musicTick();}
  if(kind==='colores'){base=.55;vol();colorTick();}
  if(kind==='biblia'){base=.35;vol();refreshTicker(true);bibliaTick();}
  if(kind==='ninos'){base=.35;vol();ninRankT=0;refreshTicker(true);ninosTick();}
  if(kind==='musica'){current=-1;act=video;idle=video2;video.dataset.src='';base=.85;vol();syncLista();laponiaTick();}
  if(kind==='reyes'){base=.45;vol();refreshTicker(true);reyesShow?.start();}
  if(kind==='regalos'){video.pause();video2.pause();base=.6;vol();const f=document.createElement('iframe');f.className='ys-regalos';f.title='Entrega de regalos';f.allow='autoplay';f.onload=regalosSon;f.src='entrega-de-regalos/index.html?envivo=1';show.appendChild(f);}   // 🎁 globo 3D (entrega-de-regalos/)
  if(kind==='mundo'){base=.3;vol();mKey='';startKidWatch();mundoPoll();refreshTicker(true);}
  if(SERIES[kind]){stage.classList.add('show-mundo','show-serie');video.pause();video2.pause();base=SERIES[kind].base;vol();serPK='';serKey='';serManual=Date.now();refreshTicker(true);serialTick();}
  if(kind==='cuento'||kind==='cuentos'){mode='cuento';storyAll=kind==='cuentos';storyQueue=storyAll?storyAllQueue():[arg??'0'];nextStory();}
  renderMode(kind);
}
setInterval(()=>{if(SERIES[mode])serialTick();else if(mode==='mundo')mundoTick();else if(mode==='fotos')fotoTick();else if(mode==='duende')elfTick();else if(mode==='quiz')quizTick();else if(mode==='tarjetas')musicTick();else if(mode==='musica')laponiaTick();else if(mode==='nochebuena')nocheTick();else if(mode==='colores')colorTick();else if(mode==='biblia')bibliaTick();else if(mode==='ninos')ninosTick();},250);
/* Música · Laponia: paisajes de Laponia con la canción que suena. */
function laponiaTick(){
  if(!show.firstElementChild)show.innerHTML=`<div class="ys-now"><small>🎵 ${esc(Y[lang].music)}</small><strong class="ys-song"></strong></div>`;
  const s=show.querySelector('.ys-song'),txt=dj?dj.title:bgLoaded>=0&&seq[bgI]?seq[bgI].title:'';if(s&&s.textContent!==txt)s.textContent=txt;
}
/* ---------- Colores: pasan las páginas de los libros para colorear (y los cuentos con el nombre del niño) ----------
   Cada página se «pinta» con un barrido de color. Cada 24 s Sabelín lee una frase de promoción (libros para colorear y
   cuentos con nombre, alternadas). Las frases enviadas desde /admin («📚 Promocionar libros», con el precio que pongas)
   salen primero, en grande. Igual en todas las pantallas (va con el reloj). */
const PROMO=window.ALDEA_LIBROS_PROMO||{colorear:[],cuentos:[]};
const COLOR_SLIDES=(()=>{const out=[];for(const b of (window.SANTA_BOOKS||[])){
  if(b.pages?.length)b.pages.forEach((p,i)=>out.push({src:p,title:b.title,box:b.nameBox||null,page:i+1,pages:b.pages.length}));
  else out.push({src:`assets/colorear/libro-${b.id}.webp`,title:b.title,box:null,page:0,pages:0});}return out;})();
const COLOR_SLIDE=5000,COLOR_PROMO=25000;   // una hoja cada 5 s (la mano la pasa); una frase cada 5 hojas
/* Guante de Santa que pasa las hojas (dibujado aquí para que se vea igual en OBS, TikTok y celulares). */
const COLOR_HAND=`<svg viewBox="0 0 220 170" aria-hidden="true"><g stroke="#a8876f" stroke-width="4" stroke-linejoin="round">
<rect x="150" y="38" width="62" height="96" rx="14" fill="#c8102e"/><rect x="136" y="30" width="28" height="112" rx="14" fill="#fff" stroke="#d8cfc4"/>
<rect x="62" y="46" width="86" height="82" rx="32" fill="#fffaf2"/>
<rect x="8" y="50" width="84" height="22" rx="11" fill="#fffaf2"/><rect x="18" y="74" width="72" height="21" rx="10.5" fill="#fffaf2"/>
<rect x="28" y="97" width="62" height="20" rx="10" fill="#fffaf2"/><rect x="42" y="119" width="48" height="18" rx="9" fill="#fffaf2"/>
<ellipse cx="104" cy="40" rx="30" ry="13" transform="rotate(-28 104 40)" fill="#fffaf2"/></g>
<path d="M150 52v68M206 52v68" stroke="#ffffff55" stroke-width="5" stroke-linecap="round"/></svg>`;
const promoDeck=(list,seed)=>{const r=rng(seed),a=list.map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const PD={colorear:promoDeck(PROMO.colorear,2026120),cuentos:promoDeck(PROMO.cuentos,2026121)};
let colorSlide=-1,colorPromoK=-1,colorAdmin=null;
function colorTick(){
  if(!show.querySelector('.ys-colores')){colorSlide=-1;colorPromoK=-1;
    show.innerHTML=`<div class="ys-colores"><div class="ys-col-head"><span class="ys-chip">🖍 Libros para colorear de La aldea mágica</span><h2 class="ys-col-title"></h2><p class="ys-col-badge" hidden>✨ Este cuento lleva el nombre de tu niño o niña</p></div>
      <div class="ys-col-stage"><div class="ys-col-book"><div class="ys-col-page"><img alt=""><div class="ys-col-tint"></div><span class="ys-col-name" hidden>Aquí va el nombre de tu niño</span></div>
        <div class="ys-col-turn" hidden><div class="ys-col-front"><img alt=""><div class="ys-col-tint full"></div></div><div class="ys-col-back"></div></div>
        <div class="ys-col-hand">${COLOR_HAND}</div></div><p class="ys-col-count"></p></div>
      <div class="ys-col-promo"><span class="ys-col-pkind"></span><p class="ys-col-ptext"></p><p class="ys-col-pcta">💬 Escribe «quiero mi libro» en los comentarios</p></div></div>`;}
  const now=Date.now();
  if(COLOR_SLIDES.length){const i=Math.floor(now/COLOR_SLIDE)%COLOR_SLIDES.length;
    if(i!==colorSlide){const first=colorSlide<0;colorSlide=i;const s=COLOR_SLIDES[i],book=show.querySelector('.ys-col-book'),pg=book.querySelector('.ys-col-page'),img=pg.querySelector('img'),nm=pg.querySelector('.ys-col-name');
      const turn=book.querySelector('.ys-col-turn'),hand=book.querySelector('.ys-col-hand');
      show.querySelector('.ys-col-title').textContent=s.title;show.querySelector('.ys-col-badge').hidden=!s.box;
      show.querySelector('.ys-col-count').textContent=s.pages?`Página ${s.page} de ${s.pages}`:'Libro para colorear';
      // la hoja anterior queda encima (ya pintada) y la mano la pasa cuando la nueva está lista
      if(!first&&img.getAttribute('src')){turn.querySelector('img').src=img.getAttribute('src');turn.classList.remove('go');hand.classList.remove('go');turn.hidden=false;}
      pg.classList.remove('paint');nm.hidden=true;
      img.onload=()=>{book.style.aspectRatio=`${img.naturalWidth} / ${img.naturalHeight}`;pg.classList.add('in');void pg.offsetWidth;pg.classList.add('paint');
        if(!turn.hidden){turn.classList.add('go');hand.classList.add('go');turn.onanimationend=e=>{if(e.target===turn){turn.hidden=true;turn.classList.remove('go');}};}
        if(s.box){Object.assign(nm.style,{left:s.box.x*100+'%',top:s.box.y*100+'%',width:s.box.w*100+'%',height:Math.max(s.box.h*100,4)+'%'});nm.hidden=false;}};
      img.src=s.src;
      const nx=COLOR_SLIDES[(i+1)%COLOR_SLIDES.length];if(nx)new Image().src=nx.src;}}   // precarga la siguiente página
  // promoción: primero las enviadas desde /admin; si no hay, las del sistema cada 24 s
  const box=show.querySelector('.ys-col-promo'),kind=box.querySelector('.ys-col-pkind'),txt=box.querySelector('.ys-col-ptext');
  if(colorAdmin&&now>colorAdmin.until)colorAdmin=null;
  if(!colorAdmin&&promoQ.length){const t=promoQ.shift();colorAdmin={t,until:now+Math.max(16000,speakMs(t)+5000)};
    box.classList.add('admin');kind.textContent='📣 ¡Mensaje especial!';txt.textContent=t;box.classList.remove('pop');void box.offsetWidth;box.classList.add('pop');say(t);chime();colorPromoK=-1;}
  if(colorAdmin)return;
  const k=Math.floor(now/COLOR_PROMO);
  if(k!==colorPromoK){colorPromoK=k;const cuentos=k%2===1,list=cuentos?PROMO.cuentos:PROMO.colorear,deck=cuentos?PD.cuentos:PD.colorear;if(!list.length)return;
    const t=list[deck[Math.floor(k/2)%deck.length]];box.classList.remove('admin');
    kind.textContent=cuentos?'📖 Cuentos con su nombre':'🖍 Libros para colorear';txt.textContent=t;box.classList.remove('pop');void box.offsetWidth;box.classList.add('pop');
    if(now%COLOR_PROMO<3000)say(t);}
}
/* Nochebuena: Santa vuela y dice nombres; cada 4 minutos cuenta su secreto (los nombres siguen escritos en el cielo). */
const phrase=all.nochebuena?.frase?new Audio(all.nochebuena.frase):null;let phraseSlot=-1,phraseT=0;
function nocheTick(){
  if(!phrase||!soundOn)return;
  const slot=Math.floor(Date.now()/10000);
  if(slot%24===0&&phraseSlot!==slot){phraseSlot=slot;namer?.setSound(false);phrase.currentTime=0;phrase.play().catch(()=>{});duckFor(19);
    clearTimeout(phraseT);phraseT=setTimeout(()=>{if(mode==='nochebuena'&&soundOn)namer?.setSound(true);},19500);}
}
function route(m,arg,fromPase){
  if(m==='programa'){startPrograma();return;}
  if(!progRouting){corteEnd(true);progWait=0;}   // elegir otro programa a mano quita la tanda
  if(!progRouting&&!fromPase)progOn=false;   // si eliges un modo a mano, la programación se detiene hasta que vuelvas a «📺 Programación»
  if(!fromPase){paseOn=false;paseMagic(false);worldClose();const tg=$('#ys-pase-tag');if(tg)tg.hidden=true;}   // si eliges otro modo a mano, el pase se detiene
  if(m==='lista')startLista();else if(/^episodio/.test(m))startEpisode(m);
  else if(m==='quiz'||m==='musica'||m==='tarjetas'||m==='colores'||m==='biblia'||m==='ninos'||m==='mundo'||(m==='reyes'&&reyesShow)||m==='regalos'||SERIES[m])startShow(m);else if(m==='nochebuena')startNoche();else if(m==='duende')startElf();else if(m==='fotos')startFotos();else if(m==='portal')startPortal();
  else if(m==='cuento')startShow('cuento',arg??$('#yt-story').value);else if(m==='cuentos')startShow('cuentos');
  else startLista();
  refreshTicker(true);   // la cinta de abajo cambia con el modo (el Quiz Bíblico tiene la suya)
}

/* ---------- 📺 Programación: el en vivo como un canal de TV (horarios en hora de Perú, programacion.js) ----------
   La pantalla cambia sola de programa según la parrilla (editable en /admin). «Transmitir ahora» desde el panel cambia
   todas las pantallas al instante y, al vencer, vuelven a la parrilla. Cortinilla al cambiar, aviso 5 min antes,
   guía del día cada 20 min y «AHORA / A CONTINUACIÓN» en la cinta. */
const PG=window.ALDEA_PROGRAMA;
let progOn=false,progRouting=false,progKey='',progRow=null,progData=PG?PG.normalize(null):null,progWatch=false,progCardT=0,progLastBump=0;
const progSaid=new Set();
/* Relatos de misterio (1 a 3 am): sus avisos se dicen con palabras de misterio, nunca con «solo adultos»
   (también limpia una parrilla vieja guardada en /admin que todavía diga «Biblioteca de medianoche» o «solo adultos»). */
const MISTERIO=['Cuando la casa duerme, despiertan los libros que guardan secretos.','Textos antiguos, enigmas y leyendas que cruzaron los siglos… ¿te atreves a abrir tu mente?',
  'Hay preguntas que la humanidad lleva miles de años susurrando. Esta noche, las escuchamos juntos.','Apaga las luces y enciende la curiosidad: se abre la puerta de lo desconocido.',
  'Piedras grabadas, libros prohibidos y voces del pasado. Lo que nunca te contaron, a la luz de una vela.','Hay historias que solo se cuentan de madrugada. Quédate, y abre tu mente.'];
const misterioDe=n=>MISTERIO[Math.abs(Math.floor(n/60000))%MISTERIO.length];
const fixProg=x=>x?{...x,titulo:String(x.titulo||'').replace(/^(🖍\s*)?hora de colorear$/i,'🎨 Taller en vivo').replace(/\s*\(\s*solo\s+(para\s+)?adultos\s*\)/ig,'').replace(/biblioteca de medianoche/ig,'Relatos de misterio: abre tu mente'),
  d:x.modo==='medianoche'?(PG?.MODOS?.medianoche?.d||x.d):x.d}:x;
const plainT=s=>String(s||'').replace(/[\p{Extended_Pictographic}️‍]/gu,'').replace(/\s+/g,' ').trim();
const tempName=s=>/^temporada/i.test(s)?s:'Temporada '+s;
const progTalk=()=>!['cuento','cuentos','mundo'].includes(mode);   // durante un cuento con voz, el narrador no lo interrumpe
function progTarget(now=Date.now()){
  if(!PG||!progData)return null;
  const R=PG.resolve(progData,now),ov=PG.override(progRow,now);
  if(!ov)return {...fixProg(R.now),next:fixProg(R.next),later:(R.later||[]).map(fixProg)};
  const A=PG.resolve(progData,ov.end),back=fixProg({...A.now,start:ov.end});   // al terminar el especial, vuelve la parrilla
  return {...fixProg(ov),start:now,ov:true,next:back,later:[back,...(A.later||[]).map(fixProg)]};
}
function progBump(t,first){
  progLastBump=Date.now();$$('.ys-prog-bump').forEach(x=>x.remove());
  const el=document.createElement('div');el.className='ys-prog-bump';
  const when=t.ov?`Especial en vivo · hasta las ${PG.ampm(t.end)}`:`${PG.ampm(t.start)} – ${PG.ampm(t.end)} · hora de Perú`;
  el.innerHTML=`<div class="ys-prog-bump-in"><span class="ys-prog-k">📺 ${t.ov?'Especial en La aldea mágica':t.temp?esc(t.temp)+' · Ahora':'Ahora en La aldea mágica'}</span><b>${esc(t.e)} ${esc(t.titulo)}</b><small>${esc(when)}</small>${t.next?`<em>⏭ Después, a las ${esc(PG.ampm(t.next.start))}: ${esc(t.next.titulo)}</em>`:''}</div>`;
  stage.append(el);requestAnimationFrame(()=>el.classList.add('in'));
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),900);},first?4500:6000);
  destello(.5);
  if(!first&&progTalk())say(`Y ahora, en La aldea mágica: ${plainT(t.titulo)}.`);
}
function progCard(kind,t){
  $('#ys-prog-card')?.remove();
  /* El público ve qué sigue solo en la cinta de abajo: sin tarjetas en pantalla (queda el aviso con voz). */
  if(kind==='next'){if(progTalk())say(t.next.modo==='medianoche'?`En cinco minutos… ${misterioDe(t.next.start)} Llegan los Relatos de misterio. Abre tu mente.`:`En cinco minutos: ${plainT(t.next.titulo)}. ¡No te vayas!`);refreshTicker(true);}
  return;
  const el=document.createElement('div');el.id='ys-prog-card';el.className='ys-prog-card '+kind;
  if(kind==='next'){const n=t.next;
    el.innerHTML=`<span class="ys-prog-k">⏰ En 5 minutos</span><b>${esc(n.e)} ${esc(n.titulo)}</b><small>A las ${esc(PG.ampm(n.start))} · hora de Perú · ¡No te vayas!</small>`;
    if(progTalk())say(`En cinco minutos: ${plainT(n.titulo)}. ¡No te vayas!`);}
  else{const rows=[{...t,now:true},...(t.later||[]).slice(0,3)];
    el.innerHTML=`<span class="ys-prog-k">📺 ${t.temp?esc(tempName(t.temp)):'Hoy en La aldea mágica'} · hora de Perú</span><ul>${rows.map(r=>`<li class="${r.now?'now':''}"><i>${r.now?'AHORA':esc(PG.ampm(r.start))}</i><b>${esc(r.e)} ${esc(r.titulo)}</b></li>`).join('')}</ul>`;}
  stage.append(el);requestAnimationFrame(()=>el.classList.add('in'));
  clearTimeout(progCardT);progCardT=setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),800);},kind==='next'?10000:12000);
}
function progTicker(){
  if(!progOn)return '';const t=progTarget();if(!t)return '';
  if(progWait)return `📚 Terminamos este cuento y enseguida: ${t.e} ${t.titulo}`;
  return (t.temp&&!t.ov?`🎉 ${tempName(t.temp).toUpperCase()}     ✦     `:'')+`📺 AHORA: ${t.e} ${t.titulo}`+(t.next?`     ✦     ⏭ A LAS ${PG.ampm(t.next.start).toUpperCase()} (hora de Perú): ${t.next.e} ${t.next.titulo}`:'')
    +((t.later||[]).slice(1,3).map(x=>`     ✦     🕒 MÁS TARDE, ${PG.ampm(x.start).toUpperCase()}: ${x.e} ${x.titulo}`).join(''));
}
const progKeyOf=t=>t.modo+'|'+(t.arg||'')+'|'+(t.ov?'ov':'');
function progTick(){
  if(!progOn||!PG)return;
  /* 📻 La radio en vivo toma el control: el programa de la parrilla queda en pausa y se ven los paisajes de Laponia.
     Al terminar la radio, la programación automática vuelve sola. */
  if(radioLive){if(progKey!=='📻radio'){progWait=0;corteEnd(true);progKey='📻radio';progRouting=true;try{route('musica');}finally{progRouting=false;}refreshTicker(true);}return;}
  const now=Date.now(),t=progTarget(now);if(!t)return;
  const key=progKeyOf(t);
  if(key!==progKey){
    const first=!progKey,soft=!first&&!t.ov;   // «Transmitir ahora» desde el panel cambia al instante
    if(soft&&corte?.forKey===key)return;   // la tanda «A continuación» termina justo antes de cambiar
    /* Un cuento NUNCA se corta: el cambio espera a que termine (como máximo HOLD_MAX) */
    if(soft&&storyBusy()&&(!progWait||now-progWait<HOLD_MAX)){if(!progWait){progWait=now;refreshTicker(true);}return;}
    if(soft&&progWait&&!corte){progWait=0;corteSigue(t,key,20000);return;}   // el cuento terminó tarde: tanda corta y luego el programa
    progWait=0;corteEnd(true);progKey=key;
    if(!(paseOn&&t.modo==='quiz')){progRouting=true;try{route(t.modo,t.arg||undefined);}finally{progRouting=false;}}
    renderMode('programa');progBump(t,first);refreshTicker(true);return;
  }
  const nx=t.next;
  /* Tanda «A continuación»: empieza 30 s antes, así el programa siguiente sale a su hora */
  if(nx&&!t.ov&&!corte&&!(nx.modo===t.modo&&nx.titulo===t.titulo)){const left=nx.start-now;
    if(left<=CORTE_MS&&left>4000&&corteFor!==nx.start&&!storyBusy()){corteFor=nx.start;corteSigue(nx,progKeyOf(nx),left,t);return;}}
  /* Tanda cada ~15 min en los programas que se pueden pausar (en los cuentos, entre cuento y cuento) */
  if(!corte&&CORTE_OK.includes(mode)&&!paseOn&&now-lastCorte>CORTE_CADA&&!(nx&&nx.start-now<6*60000)){corteTanda();return;}
  /* Aviso 5 minutos antes del siguiente programa */
  if(nx&&!(nx.modo===t.modo&&nx.titulo===t.titulo)){const left=nx.start-now,k='a'+nx.start;
    if(left<=300000&&left>240000&&!progSaid.has(k)){progSaid.add(k);progCard('next',t);refreshTicker(true);return;}}
  /* Guía del día: a los :10, :30 y :50 de cada hora (hora de Perú), si no hay otro aviso cerca */
  const L=PG.lima(now),k='g'+Math.floor(now/60000);
  if(L.min%20===10&&!progSaid.has(k)&&now-progLastBump>120000&&!(nx&&nx.start-now<420000)){progSaid.add(k);progCard('guide',t);}
}
function startPrograma(){
  if(!PG){startLista();return;}
  progOn=true;progKey='';
  progWatchOn();
  progTick();
}
/* Escucha la fila «transmision» de Supabase (parrilla, en vivo del creador, radio). En la web se escucha siempre,
   aunque se esté viendo otro programa, para que la radio en vivo llegue a todos. */
function progWatchOn(){
  if(!progWatch&&window.ALDEA_DB?.configured&&window.ALDEA_DB.watchPrograma){progWatch=true;
    window.ALDEA_DB.watchPrograma(row=>{progRow=row;webLiveCheck();radioCheck();progData=PG?PG.normalize(row?.programa||null):progData;if(progOn){progTick();refreshTicker();}}).catch(()=>{progWatch=false;});}
}
if(VIEWER){progWatchOn();setTimeout(progWatchOn,1500);setTimeout(progWatchOn,5000);}   // aldea-db.js puede cargar después
setInterval(progTick,1000);

/* ---------- 📺 Tandas: cortes de ~30 s, como en un canal de TV ----------
   - «A continuación»: empieza 30 s antes de cada programa (o justo después del cuento, si terminó tarde).
   - Cada ~15 min en Lista, Reyes, Música y Colores; en Cuentos con voz, entre cuento y cuento; en Cuentos del mundo,
     cada 3 cuentos clásicos (va en su calendario, igual en todas las pantallas).
   - Cada tanda muestra la agenda del día («a las 6 pm…»), la promo de un programa que viene o un tema de la aldea.
   - Un cuento NUNCA se corta: si el próximo cuento no alcanza a terminar antes del siguiente programa, se busca uno
     que sí quepa; si ninguno cabe, la tanda acompaña hasta el cambio. Si un cuento ya está sonando, el cambio espera. */
const CORTE_MS=30000,CORTE_CADA=15*60000,CORTE_CARD=15000,HOLD_MAX=20*60000;
const CORTE_OK=['lista','reyes','musica','tarjetas','colores'];   // se pueden pausar en cualquier momento
let corteN=0,corteFor=0,lastCorte=Date.now(),progWait=0;
const CORTE_TEMAS=[
  ['🤝 Juntos seamos más','Comparte La aldea mágica con tus amigos y familiares: ¡entre más seamos, más brilla la aldea!'],
  ['📖 Tu propio cuento','En la web puedes crear un cuento de Navidad con tu nombre y verlo en Cuentos del mundo, en todas las pantallas a la vez.'],
  ['🖍 Para colorear','Los libros para colorear de La aldea mágica te esperan en la web. ¡A pintar en familia!'],
  ['🧒 Quiz Niños','Juega gratis el Quiz Niños en la web y aparece en el ranking de la semana.'],
  ['🔔 No te lo pierdas','¿Te gusta el canal? Síguenos y activa las notificaciones para no perderte ningún programa.']];
const FACTS=QUIZ.filter(q=>String(q.explanation||'').length>70);
function storyBusy(){
  if(mode==='cuento')return storyActive;
  if(mode==='mundo'){const P=mundoPos(mNow());return P.part==='intro'||P.part==='page';}
  return false;
}
/* «6 de la tarde», «8 y 30 de la noche»: así lo dice el narrador */
function horaDicha(ms){const L=PG.lima(ms),h=Math.floor(L.min/60),m=L.min%60;
  return hDicha(h,m,true).txt;}
/* «mañana» si el programa es del día siguiente (hora de Perú) */
const esManana=ms=>{const a=PG.lima(),b=PG.lima(ms);return a.d!==b.d||a.mo!==b.mo;};
const cuandoDicho=ms=>{const L=PG.lima(ms),h=Math.floor(L.min/60);return `${esManana(ms)?'mañana ':''}a ${h%12===1?'la':'las'} ${horaDicha(ms)}`;};
const cuandoTxt=ms=>`${esManana(ms)?'Mañana · ':''}${PG.ampm(ms)}`;
const corteSay=t=>{sayCorte=true;try{return say(t);}finally{sayCorte=false;}};
function upcoming(){const t=progTarget();return t?(t.later||[]).filter(r=>r.start>Date.now()).slice(0,3):[];}
function cardAgenda(){const rows=upcoming();if(!rows.length)return null;
  return {k:'📺 Más tarde en La aldea mágica · hora de Perú',html:`<ul class="ys-corte-agenda">${rows.map(r=>`<li><i>${esc(cuandoTxt(r.start))}</i><b>${esc(r.e)} ${esc(r.titulo)}</b></li>`).join('')}</ul>`,
    speech:'Más tarde en La aldea mágica: '+rows.map(r=>`${cuandoDicho(r.start)}, ${plainT(r.titulo)}`).join('; ')+'.'};}
function cardPromo(n){const rows=upcoming();if(!rows.length)return null;const r=rows[n%rows.length];
  if(r.modo==='medianoche'){const m=misterioDe(r.start+n*60000);return {k:`🌒 ${esManana(r.start)?'Mañana a':'A'} ${/^1:/.test(PG.ampm(r.start))?'la':'las'} ${PG.ampm(r.start)} · hora de Perú`,html:`<b class="ys-corte-big">🌒 Relatos de misterio: abre tu mente</b><p>${esc(m)}</p>`,
    speech:`${m} Relatos de misterio: abre tu mente, ${cuandoDicho(r.start)}.`};}
  return {k:`⏰ ${esManana(r.start)?'Mañana a':'A'} las ${PG.ampm(r.start)} · hora de Perú`,html:`<b class="ys-corte-big">${esc(r.e)} ${esc(r.titulo)}</b>${r.d?`<p>${esc(r.d)}</p>`:''}`,
    speech:`No te pierdas ${plainT(r.titulo)}, ${cuandoDicho(r.start)}. ${r.d||''}`};}
function cardTema(n){
  const k=n%(CORTE_TEMAS.length+2);
  if(k===0){const R=window.ALDEA_REYES,d=countdown();const temporada=PG.seasonOf(progData)?.nombre||'';
    if(R&&/reyes/i.test(temporada)){const s=R.countdownSpeech();return {k:'👑 Noche de Reyes',html:`<p class="ys-corte-text">${esc(s)}</p>`,speech:s};}
    if(!d.xmas&&d.days>0){const s=`¡Faltan ${d.days===1?'un día':d.days+' días'} para Navidad! Santa y los duendes ya están preparando los regalos.`;return {k:'🎄 Cuenta regresiva',html:`<p class="ys-corte-text">${esc(s)}</p>`,speech:s};}}
  if(k===1&&FACTS.length){const q=FACTS[(n*37)%FACTS.length],s=String(q.explanation);return {k:'✨ ¿Sabías que…?',html:`<p class="ys-corte-text">${esc(s)}</p>`,speech:`¿Sabías que...? ${s}`};}
  const [h,s]=CORTE_TEMAS[n%CORTE_TEMAS.length];return {k:h,html:`<p class="ys-corte-text">${esc(s)}</p>`,speech:s};
}
function cardSigue(nx,prev){
  if(nx.modo==='medianoche'){const m=misterioDe(nx.start);return {k:'🌒 A continuación',html:`<b class="ys-corte-big">🌒 Relatos de misterio: abre tu mente</b><p>${esc(m)}</p>${prev?`<small>Gracias por acompañarnos en ${esc(prev.titulo)}</small>`:''}`,
    speech:`${prev?`Gracias por acompañarnos en ${plainT(prev.titulo)}. `:''}${m} A continuación: Relatos de misterio. Abre tu mente.`};}
  return {k:'⏭ A continuación',html:`<b class="ys-corte-big">${esc(nx.e)} ${esc(nx.titulo)}</b>${nx.d?`<p>${esc(nx.d)}</p>`:''}${prev?`<small>Gracias por acompañarnos en ${esc(prev.titulo)}</small>`:''}`,
    speech:`${prev?`Gracias por acompañarnos en ${plainT(prev.titulo)}. `:''}A continuación: ${plainT(nx.titulo)}. ${nx.d||''}`};
}
/* Tanda: una tarjeta cada 15 s; pick(i, quedan) elige la tarjeta. Mientras dura, el programa de abajo no habla. */
function corteStart({ms,pick,label,forKey='',after=null,talkEvery=1}){
  corteEnd(true);fxStop();
  const el=document.createElement('div');el.className='ys-corte';
  el.innerHTML=`<div class="ys-corte-in"><div class="ys-corte-logo"><span>📺</span><b>La aldea mágica</b><small>${esc(label)}</small></div><div class="ys-corte-card"></div><div class="ys-corte-bar"><i></i></div></div>`;
  stage.insertBefore(el,$('.yt-top'));   // la barra de arriba y la cinta siguen a la vista
  const now=Date.now();corte={el,until:now+ms,next:0,i:0,pick,forKey,after,talkEvery,lastCard:null};
  el.querySelector('.ys-corte-bar i').style.animationDuration=ms+'ms';
  hush();namer?.setSound(false);requestAnimationFrame(()=>el.classList.add('in'));
  corteN++;corteTick();refreshTicker(true);
}
function corteTick(){
  const c=corte;if(!c)return;const now=Date.now();
  if(now>=c.until){corteEnd();return;}
  if(now<c.next)return;
  const left=c.until-now,card=c.pick(c.i,left)||c.lastCard||cardTema(corteN+c.i);
  c.next=left-CORTE_CARD<8000?c.until:now+CORTE_CARD;   // la última tarjeta se queda hasta el final
  const box=c.el.querySelector('.ys-corte-card');
  box.innerHTML=`<span class="ys-chip">${esc(card.k)}</span>${card.html}`;box.classList.remove('pop');void box.offsetWidth;box.classList.add('pop');
  if(c.i%c.talkEvery===0||card.sigue)corteSay(card.speech);
  c.lastCard=card;c.i++;
}
setInterval(corteTick,250);
function corteEnd(silent){
  const c=corte;if(!c)return;corte=null;lastCorte=Date.now();
  c.el.classList.add('out');setTimeout(()=>c.el.remove(),700);
  if((mode==='lista'||mode==='nochebuena')&&soundOn)namer?.setSound(true);
  if(!silent)c.after?.();
}
/* Tanda normal (~30 s): agenda del día + promo de un programa o un tema */
/* Anuncios del recorrido de Santa por el mundo (24 de diciembre en vivo): salen hasta que termina el recorrido */
const RECORRIDO=[
  ['🛷 Santa recorre el mundo','El veinticuatro de diciembre, desde las cuatro y media de la mañana, hora de Perú, inicia nuestra transmisión especial en vivo: seguimiento del recorrido completo de Santa, país por país, con su posición en tiempo real.'],
  ['🌍 Vuelo mágico por el mundo','Más de once mil lugares y ciento noventa y cinco países: el veinticuatro verás en vivo cómo Santa entrega regalos en cada rincón del planeta. ¡No te lo pierdas!'],
  ['🎁 Entrega de regalos en vivo','¿Cuándo pasará Santa por tu país? Descúbrelo el veinticuatro de diciembre en nuestra transmisión en vivo. Activa la campanita y comparte con tu familia.'],
  ['⏰ Activa el recordatorio','Veinticuatro de diciembre, cuatro y media de la mañana, hora de Perú: apertura de señal desde el Polo Norte y cobertura en vivo de todo el viaje de Santa. Activa la campanita para recibir el aviso.'],
  ['🗺️ ¿Por dónde va Santa?','En Nochebuena, mira en el globo mágico por dónde va Santa, cuántos regalos lleva entregados y cuánto falta para que llegue a tu ciudad.'],
  ['🦌 Rudolph ya calienta motores','Los renos ya practican su gran vuelo. El veinticuatro de diciembre, acompáñanos en vivo en el recorrido de Santa por el mundo.']];
function cardRecorrido(n){
  const fin=Date.UTC(2026,11,24,9,30,0);if(Date.now()>fin)return null;
  const [k,s]=RECORRIDO[n%RECORRIDO.length];return {k,html:`<p class="ys-corte-text">${esc(s)}</p>`,speech:s};
}
function corteTanda(ms=CORTE_MS,after=null){
  const n=corteN;
  corteStart({ms,label:'Ya volvemos',after,pick:(i)=>i===0?(n%2===0?cardAgenda():cardPromo(n))||cardTema(n):i===1?cardRecorrido(n)||cardTema(n+i):(n%3===2?cardPromo(n+1):null)||cardTema(n+i)});
}
/* Tanda «A continuación» hasta el cambio de programa (si es larga, rota agenda, promos y temas) */
function corteSigue(nx,key,ms,prev){
  const n=corteN,long=ms>60000;
  corteStart({ms,label:'Ya regresamos con',forKey:key,talkEvery:long?3:1,after:()=>progTick(),
    pick:(i,left)=>{if(left<=CORTE_CARD+8000)return {...cardSigue(nx,prev),sigue:true};
      const k=(n+i)%4;return (k===0?cardAgenda():k===1?cardPromo(n+i):k===2?cardRecorrido(n+i):null)||cardTema(n+i);}});
}
/* Entre cuento y cuento (Cuentos con voz): ¿toca cambiar de programa, una tanda, o el próximo cuento no alcanza? */
function storyGate(){
  if(!progOn||!PG||corte)return false;
  if(progWait)return true;   // ya toca otro programa: progTick hace la tanda y cambia
  const now=Date.now(),t=progTarget(now),nx=t?.next;
  const left=nx&&!t.ov&&!(nx.modo===t.modo&&nx.titulo===t.titulo)?nx.start-now:Infinity;
  if(left<Infinity){
    const room=left-CORTE_MS,i=storyQueue.findIndex(it=>storyDur(it)<=room);
    if(i<0){corteFor=nx.start;corteSigue(nx,progKeyOf(nx),Math.max(5000,left),t);return true;}   // ningún cuento alcanza: la tanda acompaña hasta el cambio
    if(i>0)storyQueue.unshift(...storyQueue.splice(i,1));   // uno más corto que sí termina a tiempo
  }
  if(now-lastCorte>CORTE_CADA*.8&&left>storyDur(storyQueue[0])+CORTE_MS*2){corteTanda(CORTE_MS,()=>{if(mode==='cuento')nextStory();});return true;}
  return false;
}

/* ---------- 📚 Series por capítulos: La Biblioteca (8:15 pm), Cuentos de terror (9 pm) y Relatos de misterio: abre tu mente (1 am) ----------
   Las obras están en obras/*.js (adaptaciones propias de obras de dominio público). Cada noche de estreno avanza un episodio
   (Medianoche: dos). El bloque se llena como un canal de TV: estreno → tanda → repetición del anterior → tanda → repetición del estreno.
   Si el bloque se llama «Repetición…», pasa el episodio de la noche anterior. Los domingos (Biblioteca y Terror): «Ponte al día»
   con los episodios de la semana. El 24 y el 25 de diciembre no hay estreno (manda la Entrega de regalos). */
const OBRAS=(window.ALDEA_OBRAS||[]).slice().sort((a,b)=>(a.orden||0)-(b.orden||0));
const SERIES={
  biblioteca:{n:'La Biblioteca de La Aldea Mágica',e:'📚',k:1,dom:true,base:.16,cuando:'mañana a las ocho y cuarto de la noche',
    saludo:'Bienvenidos a La Biblioteca de La Aldea Mágica, donde cada noche abrimos un capítulo nuevo de una gran obra.'},
  terror:{n:'Cuentos de terror',e:'🕯️',k:1,dom:true,base:0,cuando:'mañana a las nueve de la noche',
    saludo:'Bienvenidos a Cuentos de terror, aquí en La aldea mágica.',
    aviso:'Un aviso antes de empezar: este programa es para mayores de doce años. Si eres pequeño, pide a un adulto que te acompañe. Y ahora… apaguen la luz, si se atreven.'},
  medianoche:{n:'Relatos de misterio: abre tu mente',e:'🌒',k:2,dom:false,base:.12,cuando:'mañana a la una de la madrugada',
    saludo:'Bienvenidos a Relatos de misterio. Esta noche, abre tu mente.',
    aviso:'Esta noche viajamos por textos antiguos, enigmas y leyendas que han hecho pensar a la humanidad durante siglos, contados como historia y literatura, con respeto por todas las creencias.'}
};
const SER_SKIP=['12-24','12-25'],SER_DESDE=Date.UTC(2026,11,11);   // primer estreno: viernes 11 de diciembre de 2026
const serLima=ms=>{const d=new Date(ms-5*3600000);return {day:Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()),dow:d.getUTCDay()};};
const serEps=prog=>OBRAS.filter(o=>o.programa===prog).flatMap(o=>o.episodios.map((ep,i)=>({o,ep,i,n:o.episodios.length})));
function serNight(prog,ms){
  const S=SERIES[prog],L=serLima(ms);let n=0;
  for(let d=SER_DESDE;d<L.day;d+=86400000){const dt=new Date(d),md=String(dt.getUTCMonth()+1).padStart(2,'0')+'-'+String(dt.getUTCDate()).padStart(2,'0');
    if(SER_SKIP.includes(md)||(S.dom&&dt.getUTCDay()===0))continue;n++;}
  return {n,dow:L.dow};
}
function serItem(prog,idx,kind){
  const L=serEps(prog);if(!L.length)return null;const at=i=>L[((i%L.length)+L.length)%L.length];
  const x=at(idx),prev=at(idx-1),next=at(idx+1),S=SERIES[prog],o=x.o,ep=x.ep,num=x.i+1,de=x.n>1?` de ${x.n}`:'';
  const open=[ep.gancho,S.saludo,S.aviso||'',kind==='rep'?'Si te lo perdiste, aquí está la repetición.':kind==='resumen'?'Es domingo: ponte al día con los episodios de la semana.':'',
    `Esta noche: «${o.titulo}», de ${o.autor}. Episodio ${num}${de}: ${ep.t}.`,x.i===0?(o.autorIntro||''):(prev.o===o&&prev.ep.resumen?`Anteriormente: ${prev.ep.resumen}`:''),'Pónganse cómodos. Empezamos.'].filter(Boolean).join(' ');
  const avance=next.o===o?`En el próximo episodio: «${next.ep.t}».`:`Con este episodio termina «${o.titulo}». En el próximo episodio empieza «${next.o.titulo}», de ${next.o.autor}.`;
  const close=[`Así termina el episodio ${num} de «${o.titulo}».`,ep.valor||'',ep.pregunta?`Y ahora les pregunto: ${ep.pregunta} Escríbanlo en el chat.`:'',`${avance} No se lo pierdan: ${S.cuando}, hora de Perú, aquí en La aldea mágica.`].filter(Boolean).join(' ');
  const boxes=ep.paginas.map(p=>typeof p==='string'?{x:p}:p).flatMap(p=>chunkText(p.x).map(t=>({t,fx:p.fx})));
  const segs=[{part:'open',d:Math.round(Math.min(80,Math.max(35,wc(open)*.5+5)))*1000,text:open},
    ...boxes.map((b,k)=>({part:'page',d:clPage(b.t),text:b.t,fx:b.fx,k,nb:boxes.length})),
    {part:'close',d:Math.round(Math.min(200,Math.max(45,wc(close)*.5+6)))*1000,text:close}];
  return {x,kind,num,de,segs,dur:segs.reduce((a,b)=>a+b.d,0),key:`${prog}:${idx}:${kind}`};
}
function serPlan(prog,S0,E,titulo){
  if(REC?.ep){const out=[];let t=S0;for(let j=0;j<Math.max(1,REC.nc||1);j++){const it=serItem(prog,REC.ep-1+j,'estreno');if(!it)break;out.push({...it,t0:t,d:it.dur});t+=it.dur;}return out;}   // 🎬 grabar un episodio, sin tandas
  const S=SERIES[prog],{n,dow}=serNight(prog,S0),k=S.k,rng_=(a,kind)=>[...Array(k)].map((_,j)=>[a*k+j,kind]);
  let order;
  if(/repetici/i.test(titulo||''))order=rng_(Math.max(0,n-1),'rep');
  else if(S.dom&&dow===0){order=[];for(let w=Math.max(0,n-6);w<n;w++)order.push(...rng_(w,'resumen'));if(!order.length)order=rng_(0,'estreno');}
  else order=[...rng_(n,'estreno'),...(n>0?rng_(n-1,'rep'):[]),...rng_(n,'rep')];
  const items=[];let t=S0,i=0;
  while(t<E&&items.length<60){const [idx,kind]=order[i%order.length],it=serItem(prog,idx,kind);if(!it)break;
    if(t+it.dur>E){items.push({part:'espera',t0:t,d:E-t});break;}
    items.push({...it,t0:t,d:it.dur});t+=it.dur;
    if(t+40000<E){items.push({part:'corte',t0:t,d:40000});t+=40000;}
    i++;}
  return items;
}
let serPK='',serKey='',serPlanC=[],serManual=0;
function serSlot(now){
  const t=progOn&&PG?progTarget(now):null;
  if(t&&t.modo===mode&&!t.ov)return {S0:t.start,E:t.end,tit:t.titulo};
  if(t&&t.modo===mode&&t.ov)return {S0:serManual,E:t.end,tit:t.titulo};
  return {S0:serManual,E:serManual+(mode==='medianoche'?2:1)*3600000,tit:''};
}
function serialTick(){
  const S=SERIES[mode];if(!S)return;
  const now=Date.now(),sl=serSlot(now),pk=mode+':'+sl.S0+':'+sl.E+':'+sl.tit;
  if(pk!==serPK){serPK=pk;serKey='';serPlanC=serPlan(mode,sl.S0,sl.E,sl.tit);}
  const it=serPlanC.find(x=>now>=x.t0&&now<x.t0+x.d);
  if(!it){if(serKey!=='none'){serKey='none';fxStop();show.innerHTML=`<div class="ys-story ys-serie tema-${mode}"><div class="ys-bg"></div><div class="ys-text"><small>${S.e} ${esc(S.n)}</small><h2>${esc(S.n)}</h2><p class="ys-page">Muy pronto empieza el próximo episodio…</p></div></div>`;}return;}
  if(it.part==='corte'||it.part==='espera'){const key='c'+it.t0;if(serKey!==key){serKey=key;fxStop();const left=it.t0+it.d-now;if(left>5000&&!corte)corteTanda(left-500);}return;}
  let e=now-it.t0,sg=it.segs.at(-1);for(const g of it.segs){if(e<g.d){sg=g;break;}e-=g.d;}
  const key=it.key+'@'+it.t0+':'+it.segs.indexOf(sg);if(key===serKey)return;serKey=key;
  const o=it.x.o,ep=it.x.ep,tag=it.kind==='rep'?'Repetición':it.kind==='resumen'?'Ponte al día':'Estreno';
  const body=sg.part==='open'?`<b class="ys-ser-ep">${esc(ep.t)}</b><br><br>${esc(ep.gancho||'')}${S.aviso&&mode==='terror'?`<br><br><small class="ys-ser-aviso">⚠️ ${esc(S.aviso.split('.')[0])}.</small>`:''}`
    :sg.part==='close'?`${ep.valor?`💡 ${esc(ep.valor)}`:''}${ep.pregunta?`<br><br>💬 ${esc(ep.pregunta)}`:''}`:esc(sg.text);
  show.innerHTML=`<div class="ys-story ys-serie tema-${esc(o.tema||mode)}"><div class="ys-bg"></div><div class="ys-ser-fog"></div>
    <div class="ys-card ys-ser-cover"><small>${S.e} ${esc(S.n)}</small><b>${esc(o.titulo)}</b><em>${esc(o.autor)}</em><span>Episodio ${it.num}${it.de}</span><i>${esc(ep.t)}</i>${sg.part==='page'?`<u style="--p:${Math.round((sg.k+1)/sg.nb*100)}%"></u>`:''}</div>
    <div class="ys-text"><small>${S.e} ${esc(tag)} · Episodio ${it.num}${it.de}</small><h2>${esc(o.titulo)}</h2><p class="ys-page">${body}</p></div></div>`;
  if(e<4000)sayQuiz(sg.text);
  if(sg.part==='page')fxScene(sg.text,sg.fx);else fxStop();
  if(mode==='terror')$('#yt-music').textContent='🕯️ Silencio… escucha con atención';
}
function serTicker(){const S=SERIES[mode];const L=serEps(mode);const {n}=serNight(mode,Date.now());const x=L.length?L[(n*S.k)%L.length]:null;
  return [`${S.e} ${S.n}`,x?`📖 Esta noche: «${x.o.titulo}», de ${x.o.autor} · Episodio ${x.i+1} de ${x.n}: ${x.ep.t}`:'',
    mode==='biblioteca'?'📚 Estrenos de lunes a sábado a las 8:15 pm (hora de Perú) · Domingo: Ponte al día':mode==='terror'?'🕯️ Cuentos de terror: de lunes a sábado a las 9:00 pm · Domingo: maratón de la semana · Para mayores de 12 años':'🌒 Relatos de misterio: abre tu mente · de 1:00 a 3:00 am (hora de Perú) · Textos antiguos, enigmas y leyendas',
    '💬 Escribe en el chat qué te pareció el episodio','🤝 ¡Comparte La aldea mágica con tus amigos y familiares y juntos seamos más!'].filter(Boolean).join('     ✦     ');}

/* ---------- Modos ---------- */
let soundOn=false;
/* ---------- Nombres guardados en vivo: franja grande, foto junto al nombre y panel para agregar ---------- */
const SAVED_DEFAULT=['📤 Invita a tu familia: comparte La aldea mágica con tus amigos y familiares y juntos seamos más.','🏡 Toca la flechita y comparte La aldea mágica con tus amigos y familiares: juntos seamos más.',
  '💛 Comparte La aldea mágica con tus amigos y familiares y juntos seamos más.','✨ Cada nombre guardado en vivo queda en el gran libro de Santa',
  '🎅 Santa lee con cariño cada nombre que llega a la aldea','🤝 ¡Comparte La aldea mágica con tus amigos y familiares y juntos seamos más!',
  '🌎 Saludos a todas las familias que nos acompañan desde cualquier rincón del mundo','🦌 Los renos ya están practicando para la gran noche de Navidad',
  '📜 Estelvia sella cada carta con lacre dorado y la guarda en el Archivo mágico','🎄 Genios de la Aldea: comparte La aldea mágica con tus amigos y familiares y juntos seamos más.',
  '✨ Si te gusta la aldea, comparte La aldea mágica con tus amigos y familiares y juntos seamos más.','🎄 Comparte el en vivo con tu familia: ¡entre más seamos, más brilla la aldea!',
  '📤 Invita a tu familia: comparte La aldea mágica con tus amigos y familiares y juntos seamos más.','🏡 Toca la flechita y comparte La aldea mágica con tus amigos y familiares: juntos seamos más.',
  '💛 Comparte La aldea mágica con tus amigos y familiares y juntos seamos más.','🤝 ¡Comparte La aldea mágica con tus amigos y familiares y juntos seamos más!',
  '🔔 Toca la pantalla y llenemos el en vivo de corazones','🎄 Genios de la Aldea: comparte La aldea mágica con tus amigos y familiares y juntos seamos más.',
  '✨ Los duendes trabajan día y noche para que tu nombre brille en el cielo','✨ Si te gusta la aldea, comparte La aldea mágica con tus amigos y familiares y juntos seamos más.'];
let savedRows=[],savedWatch=false,savedKey='',savedDirty=true,svT=0;
const savedPhotos=new Map();
function startSavedWatch(){if(!savedWatch&&window.ALDEA_DB?.configured&&window.ALDEA_DB.watchStrip){savedWatch=true;window.ALDEA_DB.watchStrip(r=>{if(savedRows.some(x=>x.id===r.id))return;savedRows.unshift(r);savedRows.length=Math.min(savedRows.length,30);savedDirty=true;clearTimeout(svT);svT=setTimeout(()=>refreshTicker(true),400);}).catch(()=>{savedWatch=false;});}}
addEventListener('aldea:on-air',e=>{const d=e.detail||{};if(d.foto)savedPhotos.set(String(d.name).toLocaleLowerCase('es'),{foto:d.foto,lugar:d.lugar,slot:d.slot});});
function savedItems(){
  const def=SAVED_DEFAULT.map(t=>({tipo:'def',texto:t})),out=[];let k=Math.floor(Date.now()/60000)%def.length;
  if(!savedRows.length)return def;
  for(const r of savedRows){out.push(r);if(out.length%2===0)out.push(def[k++%def.length]);}
  out.push(def[k++%def.length],def[k%def.length]);return out;
}
function renderSaved(){
  let strip=$('#yt-saved');
  if(!strip){strip=document.createElement('div');strip.id='yt-saved';strip.className='ys-saved';strip.innerHTML='<b>📜 Nombres guardados en vivo</b><div class="ys-saved-track"><div class="ys-saved-move"></div></div>';stage.append(strip);
    strip.querySelector('.ys-saved-move').addEventListener('animationiteration',()=>{if(savedDirty)paintSaved(true);});}
  startSavedWatch();const on=false;strip.hidden=true;   // 📜 los nombres y frases del panel salen en la cinta única de abajo
    // en el pase no se muestran otros nombres: solo los que dice Santastage.classList.toggle('saved-on',on);if(!on)return;
  startSavedWatch();const mv=strip.querySelector('.ys-saved-move');if(!mv.childElementCount)paintSaved(true);
}
function paintSaved(){
  const mv=$('#yt-saved .ys-saved-move');if(!mv)return;savedDirty=false;
  const one=it=>it.tipo==='nombre'?`<span class="sv-name">✨ ${esc(it.texto)}${it.lugar?` <small>📍 ${esc(it.lugar)}</small>`:''}</span>`
    :it.tipo==='gracias'?`<span class="sv-thanks">💝 ${esc(it.texto)}</span>`:it.tipo==='frase'?`<span class="sv-phrase">💬 ${esc(it.texto)}</span>`:`<span class="sv-def">${esc(it.texto)}</span>`;
  const html=savedItems().map(one).join('<i>✦</i>')+'<i>✦</i>';
  mv.innerHTML=html+html;
  requestAnimationFrame(()=>{mv.style.animationDuration=Math.max(40,mv.scrollWidth/2/80)+'s';});
}
let photoT=0;
function showPhoto(name){
  const p=savedPhotos.get(String(name).toLocaleLowerCase('es'));if(!p||mode!=='lista')return;
  savedPhotos.delete(String(name).toLocaleLowerCase('es'));
  let el=$('#yt-photo');if(!el){el=document.createElement('div');el.id='yt-photo';el.className='ys-photo';stage.append(el);}
  el.innerHTML=`<div class="ys-photo-frame"><img src="${esc(p.foto)}" alt=""><i class="ys-photo-shine"></i></div><p class="ys-photo-name">${esc(name)}</p>${p.lugar?`<p class="ys-photo-place">📍 ${esc(p.lugar)}</p>`:''}`;
  el.classList.remove('on');void el.offsetWidth;el.classList.add('on');clearTimeout(photoT);photoT=setTimeout(()=>el.classList.remove('on'),8000);
}
setInterval(renderSaved,500);
/* Botón y panel para agregar nombres desde esta misma pantalla (con la sesión de /admin) */
if(params.get('obs')!=='1'&&!EMBED&&window.SAVED_LIVE_PANEL&&window.ALDEA_DB?.configured){
  const row=document.createElement('div');row.className='yt-row';row.innerHTML='<button type="button" id="yt-saved-open">📜 Agregar nombres guardados en vivo</button>';
  $('#yt-controls').insertBefore(row,$('#yt-note'));
  const drawer=document.createElement('aside');drawer.className='yt-saved-drawer';drawer.hidden=true;drawer.innerHTML='<button type="button" class="yt-saved-close" aria-label="Cerrar">✕</button><div></div>';document.body.append(drawer);
  let mounted=false;
  $('#yt-saved-open').addEventListener('click',()=>{drawer.hidden=!drawer.hidden;if(!mounted){mounted=true;window.SAVED_LIVE_PANEL.mount(drawer.lastElementChild,{getSb:()=>window.ALDEA_DB.adminClient(),login:true});}});
  drawer.querySelector('.yt-saved-close').addEventListener('click',()=>{drawer.hidden=true;});
}
function startLista(){
  stopShow();
  mode='lista';current=-1;act=video;idle=video2;video.dataset.src='';stage.classList.remove('episode','vertical-src');bgVideo.pause();bgVideo.removeAttribute('src');
  $('#yt-ep').hidden=true;base=.5;vol();
  namer?.setRise(0);namer?.start();namer?.setSound(soundOn);syncLista();renderMode();
}
function loadEpisode(key){ep=cfg[key];epVideos=(ep.videos||[]).filter(v=>v.src);playEpisode(0);}
function startEpisode(which='episodio1'){
  stopShow();
  const keys=which==='episodios'?EPS.slice():EPS.includes(which)?[which]:[];
  if(!keys.length){$('#yt-note').textContent=X[lang].noEp;startLista();return;}
  epQueue=keys;ep=cfg[epQueue.shift()];epVideos=ep.videos.filter(v=>v.src);
  mode='episodio';act=video;idle=video2;showVid(video);video2.pause();video2.removeAttribute('src');video2.dataset.src='';stage.classList.add('episode');$('#yt-ep').hidden=false;
  namer?.stop();base=0;vol();   // el audio del episodio ya trae su propia música de fondo
  playEpisode(0);renderMode(which);
}
let modeKey='lista';
function renderMode(key){
  modeKey=key||(isEp()?modeKey:'lista');
  for(const b of $$('[data-modo]'))b.setAttribute('aria-pressed',String(b.dataset.modo===modeKey));
  for(const b of $$('[data-lang]'))b.setAttribute('aria-pressed',String(b.dataset.lang===lang));
}

/* ---------- Textos, contador y reloj ---------- */
function texts(){
  const T=STR[lang],x=X[lang];
  document.documentElement.lang=lang==='pt'?'pt-BR':lang;
  $('#yt-live').textContent=T.live;$('#yt-tag').textContent=T.live;$('#yt-from').textContent=ANUAL?'CUBAS TV · EN VIVO':x.from;
  $('#yt-lh').textContent=x.h;$('#yt-lm').textContent=x.m;$('#yt-ls').textContent=x.s;
  $('#yt-hora-label').textContent=x.hora;$('#yt-recent-label').textContent=x.recent;
  $('#yt-kicker').textContent=T.kickerLista;$('#yt-ep-kicker').textContent=x.ep;$('#yt-start').textContent=x.start;
  if(mode==='lista'&&items.length&&!ANUAL)$('#yt-title').textContent=titleOf(channelAt(items).item);
  if(isEp())$('#yt-ep-title').textContent=ep['titulo_'+lang]||ep.titulo||'';
  if(bgLoaded>=0)$('#yt-music').textContent=`${x.playing} ${seq[bgI].title}`;
  refreshTicker(true);tick();
}
/* Hora en el Polo Norte: la de Rovaniemi (Laponia, Finlandia), el pueblo oficial de Santa. */
const POLO={es:'Polo Norte',en:'North Pole',pt:'Polo Norte'};
const poloFmt=(()=>{try{return new Intl.DateTimeFormat('es',{timeZone:'Europe/Helsinki',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});}catch{return null;}})();
function tick(){
  if(ANUAL){tickAnual();return;}
  const T=STR[lang],d=countdown(),now=new Date(),polo=poloFmt?poloFmt.format(now):'';
  $('#yt-faltan').textContent=d.xmas?'':T.faltan;
  $('#yt-days').textContent=d.xmas?T.xmas:T.days(d.days);
  $('#yt-h').textContent=p2(d.h);$('#yt-m').textContent=p2(d.m);$('#yt-s').textContent=p2(d.s);
  $('#yt-clock').textContent=`${p2(now.getHours())}:${p2(now.getMinutes())}:${p2(now.getSeconds())}`;
  const date=now.toLocaleDateString(T.loc,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  $('#yt-date').textContent=date.charAt(0).toLocaleUpperCase(T.loc)+date.slice(1);
  const pl=$('#yt-polo');if(pl)pl.textContent=polo?`❄️ ${POLO[lang]||POLO.es} ${polo}`:'';
  $('#yt-read').textContent='✨ '+T.namesRead(fmtN(window.ALDEA_LIVE_NAMES?.namesToday?.()||0,T.loc));
  let big=$('#yt-big');if(!big){big=document.createElement('div');big.id='yt-big';big.className='yt-big';big.innerHTML='<span class="yt-big-ico">🎄</span><b></b><i></i><span class="yt-big-time"></span><em></em>';stage.append(big);}
  big.querySelector('b').textContent=d.xmas?'🎁':d.days;big.querySelector('i').textContent=d.xmas?T.xmas:(d.days===1?'día para Navidad':'días para Navidad');
  big.querySelector('.yt-big-time').textContent=`${p2(d.h)}:${p2(d.m)}:${p2(d.s)}`;big.querySelector('em').textContent=`🕒 ${p2(now.getHours())}:${p2(now.getMinutes())}:${p2(now.getSeconds())}`;
  $('#yt-mini').textContent=`🎄 ${d.xmas?T.xmas:T.days(d.days)} · ${p2(d.h)}:${p2(d.m)}:${p2(d.s)}   🕒 ${p2(now.getHours())}:${p2(now.getMinutes())}:${p2(now.getSeconds())}`;
}
const limaFmt=(()=>{try{return new Intl.DateTimeFormat('es',{timeZone:'America/Lima',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});}catch{return null;}})();
function tickAnual(){
  const T=STR[lang],now=new Date(),hms=`${p2(now.getHours())}:${p2(now.getMinutes())}:${p2(now.getSeconds())}`,lima=limaFmt?limaFmt.format(now):hms;
  $('#yt-faltan').textContent='';$('#yt-days').textContent='CUBAS TV';
  $('#yt-h').textContent=p2(now.getHours());$('#yt-m').textContent=p2(now.getMinutes());$('#yt-s').textContent=p2(now.getSeconds());
  $('#yt-clock').textContent=hms;
  const date=now.toLocaleDateString(T.loc,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  $('#yt-date').textContent=date.charAt(0).toLocaleUpperCase(T.loc)+date.slice(1);
  const pl=$('#yt-polo');if(pl)pl.textContent=`🇵🇪 Lima ${lima}`;
  const rd=$('#yt-read');if(rd)rd.textContent='📺 CUBAS TV · en vivo todos los días';
  let big=$('#yt-big');if(!big){big=document.createElement('div');big.id='yt-big';big.className='yt-big';big.innerHTML='<span class="yt-big-ico">📺</span><b></b><i></i><span class="yt-big-time"></span><em></em>';stage.append(big);}
  big.querySelector('.yt-big-ico').textContent='📺';big.querySelector('b').textContent=lima.slice(0,5);big.querySelector('i').textContent='Hora de Perú';
  big.querySelector('.yt-big-time').textContent='';big.querySelector('em').textContent=`🕒 ${hms}`;
  $('#yt-mini').textContent=`📺 CUBAS TV · 🇵🇪 ${lima}   🕒 ${hms}`;
}
setInterval(()=>{try{const P=window.ALDEA_PROGRAMA;if(!P||!progData)return;try{localStorage.setItem('cubastv-epoca',progData.epoca||'');}catch{}
  const e=P.epoca(progData);if((e==='anual')!==ANUAL){const k='cubastv-recarga',t=+sessionStorage.getItem(k)||0;if(Date.now()-t>120000){sessionStorage.setItem(k,Date.now());location.reload();}}}catch{}},60000);
const move=$('#yt-move');let pending=null;
/* 📺 Cinta única: si desde el panel llegan nombres o frases (últimas 6 horas), salen aquí con publicidad del canal entre ellos;
   si no llega nada, la cinta lleva la programación y la publicidad de CUBAS TV. */
const TK_SEP='<i class="tk-sep">✦</i>';
const CANAL_PROMO=['📺 Estás viendo CUBAS TV · La aldea mágica, en vivo todos los días','🔔 Suscríbete y activa la campanita para no perderte ningún en vivo',
  '🤝 Comparte La aldea mágica con tus amigos y familiares: juntos seamos más','📜 Escribe tu nombre en la web y Santa lo lee en vivo','🎁 Pide tu video personalizado de Santa en la web de La aldea mágica'];
const CANAL_PROMO_ANUAL=['📺 Estás viendo CUBAS TV, en vivo todos los días','🔔 Suscríbete y activa la campanita para no perderte ningún en vivo',
  '🤝 Comparte CUBAS TV con tus amigos y familiares: juntos seamos más','✝️ El Poder de la Fe: la Biblia de Génesis a Apocalipsis, muy pronto en CUBAS TV',
  '🎵 Escucha CUBASTV Music y la radio en vivo desde la web','💬 Escríbenos en el chat: te saludamos en vivo'];
const ANUAL_TK={
  quiz:['🎯 Academia de genios en vivo: cultura general para toda la familia','✍️ Escribe A, B o C en el chat','🏆 Al final de cada partida, escribe cuántas acertaste de 10'],
  ninos:['🧒 Quiz Niños en vivo: preguntas fáciles de primaria · ¡gratis!','✍️ Escribe A, B o C en el chat','📚 Aprender en familia es el mejor plan'],
  biblia:['📖 Quiz Bíblico en vivo: preguntas de la Biblia con su cita','✍️ Escribe A, B o C en el chat','🤝 Comparte el en vivo con tu familia y tu iglesia'],
  mundo:['🌍 Cuentos del mundo: cuentos clásicos, fábulas y leyendas narrados','💬 Cuéntanos en el chat qué cuento quieres escuchar','📖 Cada cuento termina con su mensaje'],
  musica:['🎵 Música · Paisajes: música instrumental con paisajes de todo el mundo','💬 Pide tu canción o tu saludo en el chat','📻 La radio de CUBAS TV también suena en la web'],
  reyes:['👑 Los Reyes Magos de Oriente: Melchor, Gaspar y Baltasar en vivo hasta el 6 de enero','✍️ Escribe tu nombre en el chat y los Reyes lo leen','⭐ Siguiendo la estrella, de Oriente a Belén','🤝 Comparte CUBAS TV con tus amigos y familiares: juntos seamos más'],
  colores:['🎨 Taller en vivo: pintamos, dibujamos y jugamos','🖍️ Descarga los libros para colorear en la web']
};
let tkSaved=false;
const svRecent=()=>savedRows.filter(r=>!r.creado||Date.now()-Date.parse(r.creado)<6*3600e3);
const svHtml=r=>r.tipo==='gracias'?`<span class="tk-thanks">💝 ${esc(r.texto)}</span>`:r.tipo==='frase'?`<span class="tk-phrase">💬 ${esc(r.texto)}</span>`
  :`<span class="tk-name">✨ ${esc(r.texto)}${r.lugar?` <small>📍 ${esc(r.lugar)}</small>`:''}</span>`;
function tickerText(){const nw=tkNames.filter(r=>Date.now()-r.t<15*60e3);const sv=paseOn?[]:[...nw,...svRecent()];let k0=Math.floor(Date.now()/60000);const CP=ANUAL?CANAL_PROMO_ANUAL:CANAL_PROMO;const promo=()=>`<span class="tk-promo">${esc(CP[k0++%CP.length])}</span>`;
  tkSaved=sv.length>0;
  if(tkSaved){const out=[];sv.slice(0,24).forEach((r,i)=>{out.push(svHtml(r));if(i%3===2)out.push(promo());});out.push(promo());return out.join(TK_SEP)+TK_SEP;}
  if(ANUAL){const pg=progTicker(),t=SERIES[mode]?serTicker():(ANUAL_TK[mode]||ANUAL_TK.musica).join('     ✦     ');
    return [pg,t].filter(Boolean).map(x=>esc(marca(x)).split('     ✦     ').join(TK_SEP)).join(TK_SEP)+TK_SEP+promo()+TK_SEP+promo()+TK_SEP;}
  const k=kidTicker(),t=tickerBase(),pg=progTicker(),rc=Date.now()<Date.UTC(2026,11,24,9,30,0)?'🛷 24 DE DICIEMBRE, 4:30 AM (hora de Perú): INICIO DE TRANSMISIÓN EN VIVO · Seguimiento en tiempo real del recorrido de Santa, país por país':'';
  return [pg,rc,...k,t].filter(Boolean).map(x=>esc(x).split('     ✦     ').join(TK_SEP)).join(TK_SEP)+TK_SEP+promo()+TK_SEP+promo()+TK_SEP;}
function tickerBase(){if(SERIES[mode])return serTicker();if(mode==='mundo')return ['🌍 Cuentos del mundo: cuentos clásicos de Navidad y los cuentos que crean los niños','📡 Crea tu cuento con tu nombre en la web y toca «Transmitir mi cuento en el en vivo»','⏳ Tu cuento entra en la fila y sale en todas las pantallas a la vez','🤝 ¡Comparte La aldea mágica con tus amigos y familiares y juntos seamos más!'].join('     ✦     ');
  if(mode==='ninos')return ['🧒 Quiz Niños en vivo: preguntas fáciles de primaria · ¡gratis!','✍️ Escribe A, B o C en el chat',
    ninRank.length?'🏆 Ranking de la semana: '+ninRank.map(r=>`${ninMedal(r.p)} ${r.f} ${r.n} (${r.pts})`).join('  ·  '):'🏆 Juega el Quiz Niños en la web y aparece en el ranking de la semana',
    '📖 Cada 3 partidas, un cuento de Navidad con su quiz','🎮 Juega gratis en laaldeadesanta.vercel.app → Juegos → Quiz Niños'].join('     ✦     ');
  if(mode==='reyes'){const R=window.ALDEA_REYES?.reyesInfo?.()||{};return ['👑 Regalos de los Reyes: Melchor, Gaspar y Baltasar leen la Lista de los buenos',R.today?'🎁 ¡Hoy es Día de Reyes! Feliz Día de Reyes a todas las familias':R.eve?'⭐ ¡Esta noche llegan los Reyes Magos!':`⭐ Faltan ${R.days+1} días para la noche de Reyes`,
    '👟 La noche del 5 de enero, deja tus zapatos junto a la puerta… ¡y agua y hierba para los camellos!','🤝 ¡Comparte La aldea mágica con tus amigos y familiares y juntos seamos más!'].join('     ✦     ');}
  if(mode==='biblia')return ['📖 Quiz Bíblico en vivo: preguntas de la Biblia hebrea, de Génesis a Malaquías','✍️ Escribe A, B o C en el chat','🏆 Al final de cada partida, cuéntanos cuántas acertaste de 10','📜 Cada respuesta trae su cita bíblica','🤝 Comparte el en vivo con tu familia y tu iglesia'].join('     ✦     ');
  const T=STR[lang],d=countdown(),list=T.ticker(d.xmas?-1:d.days);if(mode==='nochebuena')list.unshift(X[lang].nocheTk);if(mode==='quiz'){if(HOSTS?.cintillo)list.unshift(...HOSTS.cintillo);list.push(`📖 Archivo mágico de Santa: ${archived} ${archived===1?'carta guardada':'cartas guardadas'}`,BAND_EMPTY[Math.floor(Date.now()/60000)%BAND_EMPTY.length]);}if(recent.length)list.splice(1,0,`${T.recent} ${recent.join(' · ')}`);return list.join('     ✦     ');}
function applyTicker(t,sv=tkSaved){move.innerHTML=`<span>${t}</span><span>${t}</span>`;const n=t.replace(/<[^>]+>/g,'').length;move.style.animationDuration=Math.max(36,Math.round(n*.24))+'s';
  const tg=$('#yt-tag');tg.classList.toggle('tk-saved',sv);tg.textContent=sv?'📜 EN VIVO':STR[lang].live;}
move.addEventListener('animationiteration',()=>{if(pending){applyTicker(pending.t,pending.sv);pending=null;}});
function refreshTicker(force){const t=tickerText(),sv=tkSaved;if(force||!move.childElementCount)applyTicker(t,sv);else pending={t,sv};}

/* ---------- Controles ---------- */
const controls=$('#yt-controls');let hideT=0;
function showControls(){controls.classList.remove('hide');clearTimeout(hideT);if(soundOn)hideT=setTimeout(()=>controls.classList.add('hide'),3000);}
addEventListener('mousemove',showControls);addEventListener('touchstart',showControls,{passive:true});
/* 🎁 El globo no tiene música, pero sí el galope de los renos (bajito): sigue el botón de sonido del en vivo. */
function regalosSon(){$('.ys-regalos')?.contentWindow?.postMessage({regalosSonido:soundOn},location.origin);}
function enableSound(){
  if(SILENCIO)return;
  soundOn=true;regalosSon();
  musicPlay().then(()=>{$('#yt-start').hidden=true;$('#yt-note').textContent='';showControls();tell('sound-on');}).catch(e=>{if(e?.name==='AbortError'){$('#yt-start').hidden=true;return;}   // solo cambió de canción: no está bloqueado
    $('#yt-start').hidden=false;$('#yt-note').textContent=X[lang].blocked;tell('sound-blocked');tapToStart();});
  if(mode==='lista'||mode==='nochebuena')namer?.setSound(true);
  if(isEp()){video.muted=false;video.play().catch(()=>{});}
}
$('#yt-start').addEventListener('click',enableSound);
const narrBtn=$('#yt-narr');if(narrBtn){const paint=()=>{narrBtn.textContent=narr?'🗣 Narrador: sí':'🗣 Narrador: no';narrBtn.setAttribute('aria-pressed',String(narr));};paint();narrBtn.addEventListener('click',()=>{narr=!narr;if(!narr)hush();paint();});}
/* Con ?obs=1 no hay controles: si el navegador bloquea el sonido, un aviso grande pide un toque (OBS no lo necesita). */
function tapToStart(){
  if(!document.body.classList.contains('obs')||$('#yt-tap'))return;
  const b=document.createElement('button');b.id='yt-tap';b.type='button';b.className='yt-tap';b.textContent=X[lang].start;
  b.addEventListener('click',()=>{b.remove();enableSound();});document.body.append(b);
}
function mute(){hush();soundOn=false;wanted=false;bg.pause();namer?.setSound(false);video.muted=true;regalosSon();tell('sound-off');}
/* Perilla de la música: en la barra de controles (al costado en modo estudio) y, si no se ve (OBS), con el teclado. */
function setMusicLevel(v,show){
  musicLevel=Math.max(0,Math.min(1,Math.round(v*100)/100));if(musicLevel>0)musicBefore=musicLevel;
  try{localStorage.setItem('aldea-live-musica',String(musicLevel));}catch{}
  vol();syncVolUI();if(show)volPill();
  if(EMBED&&parent!==window)parent.postMessage({yt:'musicvol',v:Math.round(musicLevel*100)},'*');
}
window.ALDEA_MUSICVOL={get:()=>musicLevel,set:v=>setMusicLevel(v,true)};   // el Estudio de grabación usa esta perilla
function syncVolUI(){const r=$('#yt-mvol'),o=$('#yt-mvol-out'),m=$('#yt-mmute'),p=Math.round(musicLevel*100);
  if(r&&+r.value!==p)r.value=p;if(o)o.textContent=p+' %';if(m){m.textContent=p?'🔇 Silenciar música':'🔊 Volver a poner';m.setAttribute('aria-pressed',String(!p));}
  if(r)r.style.setProperty('--p',p+'%');}
let volPillT=0;
function volPill(){let el=$('#yt-volpill');if(!el){el=document.createElement('div');el.id='yt-volpill';el.setAttribute('role','status');document.body.append(el);}
  const p=Math.round(musicLevel*100);el.innerHTML=`<span>🎵 Música</span><i style="--p:${p}%"></i><b>${p?p+' %':'Silenciada'}</b>`;el.classList.add('on');clearTimeout(volPillT);volPillT=setTimeout(()=>el.classList.remove('on'),1400);}
(()=>{const box=$('#yt-controls');if(!box)return;
  const row=document.createElement('div');row.className='yt-row yt-vol';
  row.innerHTML=`<label for="yt-mvol">🎵 Volumen de la música</label><input type="range" id="yt-mvol" min="0" max="100" step="5" aria-describedby="yt-mvol-help"><output id="yt-mvol-out" for="yt-mvol"></output><button type="button" id="yt-mmute" aria-pressed="false"></button><small id="yt-mvol-help">Solo la música: la voz y los videos de Santa no cambian.</small>`;
  const start=$('#yt-start');start?start.after(row):box.prepend(row);
  $('#yt-mvol').addEventListener('input',e=>setMusicLevel(+e.target.value/100));
  $('#yt-mmute').addEventListener('click',()=>setMusicLevel(musicLevel>0?0:musicBefore,true));
  syncVolUI();})();
addEventListener('keydown',e=>{if(e.target.closest?.('input,select,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='ArrowUp'||e.key==='+'||e.key==='='){setMusicLevel(musicLevel+.05,true);e.preventDefault();}
  else if(e.key==='ArrowDown'||e.key==='-'){setMusicLevel(musicLevel-.05,true);e.preventDefault();}
  else if(e.key==='m'||e.key==='M')setMusicLevel(musicLevel>0?0:musicBefore,true);});
/* Dentro de la web, los botones de fuera mandan órdenes a esta pantalla. */
function tell(state){if(EMBED&&parent!==window)parent.postMessage({yt:state},'*');}
addEventListener('message',e=>{
  const desde=(parent!==window&&e.source===parent)||(window.opener&&e.source===window.opener);
  if(!desde||!e.data||typeof e.data.cmd!=='string')return;   // solo obedece a la página que la contiene o al panel que la abrió
  onCmd(e.data);
});
/* 🌦 Clima y hora en vivo pedido desde la Consola del presentador: tarjeta en pantalla + el narrador lo dice. */
let wxT=0;
function climaOff(){clearTimeout(wxT);const c=$('#yt-clima');if(c){c.classList.remove('on');setTimeout(()=>{if(!c.classList.contains('on'))c.hidden=true;},600);}}
function climaShow(w){
  if(!w||typeof w!=='object')return;const T=v=>String(v??'').slice(0,80);
  let c=$('#yt-clima');if(!c){c=document.createElement('div');c.id='yt-clima';c.className='yt-clima';c.hidden=true;c.setAttribute('aria-live','polite');stage.appendChild(c);}
  if(w.card!==false){
    c.innerHTML=`<small>🌦 Clima ahora en</small><b class="yt-clima-l"></b><div class="yt-clima-r"><span class="yt-clima-i"></span><strong class="yt-clima-t"></strong><span class="yt-clima-d"></span></div><p class="yt-clima-m"></p>`;
    c.querySelector('.yt-clima-l').textContent=T(w.lugar);c.querySelector('.yt-clima-i').textContent=T(w.ico);
    c.querySelector('.yt-clima-t').textContent=Number.isFinite(+w.t)?Math.round(+w.t)+' °C':'';
    c.querySelector('.yt-clima-d').textContent=T(w.desc)+(w.hora?` · 🕒 ${T(w.hora)}`:'');
    c.querySelector('.yt-clima-m').textContent=`Sensación ${Math.round(+w.st||0)} °C · Humedad ${Math.round(+w.hum||0)} % · Viento ${Math.round(+w.vto||0)} km/h`;
    c.hidden=false;requestAnimationFrame(()=>c.classList.add('on'));clearTimeout(wxT);wxT=setTimeout(climaOff,12000);
  }
  if(w.dicho&&typeof w.dicho==='string'){if(CONDUCTOR.on)hush();sayForce=true;try{say(w.dicho.slice(0,600));}finally{sayForce=false;}}
}
/* ⏱ Por ratos, alineado al reloj (así la ventana horizontal y la vertical van iguales), cada 5 minutos:
   · minuto 0:00–0:10 → la hora en vivo (cuenta regresiva + reloj) y el reloj del Polo Norte;
   · minuto 2:30–2:40 → el clima de un país (va recorriendo todos los países, uno por vez, sin voz).
   El botón de la consola muestra el clima en cualquier momento. */
const RATO=300e3,RATO_VER=10e3,WX_DESF=150e3;
const WXL={0:'Despejado',1:'Mayormente despejado',2:'Parcialmente nublado',3:'Nublado',45:'Niebla',48:'Niebla helada',51:'Llovizna ligera',53:'Llovizna',55:'Llovizna intensa',56:'Llovizna helada',57:'Llovizna helada',61:'Lluvia ligera',63:'Lluvia',65:'Lluvia fuerte',66:'Lluvia helada',67:'Lluvia helada',71:'Nevada ligera',73:'Nieve',75:'Nevada fuerte',77:'Granizo fino',80:'Chubascos',81:'Chubascos',82:'Chubascos fuertes',85:'Chubascos de nieve',86:'Chubascos de nieve',95:'Tormenta eléctrica',96:'Tormenta con granizo',99:'Tormenta con granizo'};
const wxIco=(c,day)=>c>=95?'⛈️':(c>=71&&c<=77)||c===85||c===86?'❄️':(c>=51&&c<=67)||c>=80?'🌧️':c===45||c===48?'🌫️':c===3?'☁️':c===1||c===2?(day?'⛅':'☁️'):(day?'☀️':'🌙');
const wxHoraFmt={};const wxHoraDe=tz=>{try{return (wxHoraFmt[tz]||(wxHoraFmt[tz]=new Intl.DateTimeFormat('es-PE',{timeZone:tz,hour:'numeric',minute:'2-digit',hour12:true}))).format(new Date()).replace(/\s*a\.\s*m\./,' am').replace(/\s*p\.\s*m\./,' pm');}catch{return '';}};
let wxRato=-1,wxManual=0,hudHasta=0;
async function wxAuto(n){
  const L=window.ALDEA_MUNDO||[];if(!L.length)return;const p=L[n%L.length];
  try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p[3]}&longitude=${p[4]}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day`);
    const c=(await r.json())?.current;if(!c)return;
    if(Date.now()-wxManual<60e3)return;
    climaShow({lugar:`${p[2]}, ${p[1]}`,t:c.temperature_2m,st:c.apparent_temperature,hum:c.relative_humidity_2m,vto:c.wind_speed_10m,ico:wxIco(c.weather_code,c.is_day),desc:WXL[c.weather_code]||'',hora:wxHoraDe(p[5]),card:true});
    clearTimeout(wxT);wxT=setTimeout(climaOff,RATO_VER);
  }catch{}
}
setInterval(()=>{
  const now=Date.now(),f=now%RATO;
  // 🎛 con el control del presentador no pasa nada automático: solo lo que él pulsa en la consola
  stage.classList.toggle('hud-ver',CONDUCTOR.on?now<hudHasta:(f<RATO_VER||now<hudHasta));
  const n=Math.floor((now-WX_DESF)/RATO);
  if(f>=WX_DESF&&f<WX_DESF+RATO_VER&&n!==wxRato){wxRato=n;
    if(!REC&&!CONDUCTOR.on&&!stage.classList.contains('episode')&&!$('#ys-world')&&!$('#yt-clima.on')&&now-wxManual>60e3)wxAuto(n);}
},500);
/* Marca arriba a la izquierda: se despliega un rato y se esconde para no tapar el paisaje; alterna con CUBAS TV. */
(()=>{const b=document.querySelector('.yt-brand');if(!b)return;
  const marcas=ANUAL?[['tv','<img src="assets/marca/cubastv.svg" alt="CUBAS TV">',11000]]:[['','La aldea mágica',11000],['tv','<img src="assets/marca/cubastv.svg" alt="CUBAS TV">',9000]];let k=0;
  const paso=()=>{const [cls,html,ms]=marcas[k++%marcas.length];b.className='yt-brand'+(cls?' '+cls:'');b.innerHTML=html;
    requestAnimationFrame(()=>requestAnimationFrame(()=>b.classList.add('on')));
    setTimeout(()=>{b.classList.remove('on');setTimeout(paso,22000);},ms);};
  paso();
  window.__marcaTV=()=>{b.className='yt-brand tv';b.innerHTML='<img src="assets/marca/cubastv.svg" alt="CUBAS TV">';requestAnimationFrame(()=>requestAnimationFrame(()=>b.classList.add('on')));setTimeout(()=>{if(b.classList.contains('tv'))b.classList.remove('on');},7000);};})();
/* ⚡ Disparo rápido de la consola: cortina, campanas, identificación CUBAS TV y cierre (la música baja mientras suenan) */
const DISPAROS={cortina:{f:'cortina.mp3'},campanas:{f:'campanas.mp3'},id:{f:'id.mp3',voz:ANUAL?'Estás viendo CUBAS TV.':'Estás viendo CUBAS TV. La aldea mágica.'},cierre:{f:'cierre.mp3',voz:'Gracias por acompañarnos en CUBAS TV. ¡Nos vemos en la próxima emisión!'},
  aplausos:{f:'aplausos.mp3'},transicion:{f:'transicion.mp3'},separador:{f:'separador.mp3'},aviso:{f:'aviso.mp3'},
  hora:{f:'hora.mp3',voz:()=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Lima',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());
    const H=+p.find(x=>x.type==='hour').value%24,M=+p.find(x=>x.type==='minute').value,d=hDicha(H,M,true);return `En CUBAS TV ${d.art==="la"?"es":"son"} ${d.art} ${d.txt}, hora de Perú.`;}}};
let dispAud=null;
/* La canción que sonaba en la consola sigue aquí en el mismo segundo */
function desde(d){if(!(+d.desde>0))return;soloH=0;extK=1;const t0=performance.now();bg.addEventListener('loadedmetadata',()=>{bg.currentTime=Math.min(+d.desde+(performance.now()-t0)/1000,Math.max(0,bg.duration-1));},{once:true});}
function disparo(k){const D=DISPAROS[k];try{dispAud?.pause();}catch{}
  const a=new Audio('assets/en-vivo/disparos/'+D.f);dispAud=a;a.volume=SILENCIO?0:Math.min(1,.55+musicLevel*.45);
  dispDuck=.25;vol();const fin=()=>{if(dispAud===a){dispDuck=1;vol();}};a.addEventListener('ended',fin);a.addEventListener('error',fin);
  if(!SILENCIO&&soundOn)a.play().catch(fin);else fin();
  if(D.voz){setTimeout(()=>{if(CONDUCTOR.on)hush();sayForce=true;try{say(typeof D.voz==='function'?D.voz():D.voz);}finally{sayForce=false;}},k==='id'?1200:k==='hora'?900:2500);}
  if(k==='hora')hudHasta=Date.now()+RATO_VER;
  if(k==='id')window.__marcaTV?.();
}
function onCmd(d){
  if(d.cmd==='dj-ext'){const was=Date.now()<extDJ;if(d.on){extDJ=Date.now()+9000;extCt=+d.ct||0;extDur=+d.dur||0;extAt=Date.now();const t=String(d.title||'').slice(0,120);if(t&&t!==extTitle){extTitle=t;$('#yt-music').textContent=`${X[lang].playing} ${t}`;}}else{extDJ=0;extTitle='';if(bgLoaded>=0&&seq[bgI])$('#yt-music').textContent=`${X[lang].playing} ${seq[bgI].title}`;}
    if(was!==extNow())hostState(true);return;}
  if(d.cmd==='clima'){wxManual=Date.now();climaShow(d.w);return;}if(d.cmd==='clima-off'){climaOff();return;}if(d.cmd==='hora'){hudHasta=Date.now()+RATO_VER;return;}
  if(d.cmd==='sound')enableSound();else if(d.cmd==='mute')mute();
  else if(d.cmd==='lista'){progOn=false;startLista();}else if(d.cmd==='episodio'){progOn=false;startEpisode(typeof d.which==='string'?d.which:'episodio1');}
  else if(['programa','quiz','biblia','ninos','mundo','musica','tarjetas','colores','cuentos','nochebuena','duende','fotos','portal','reyes','regalos','biblioteca','terror','medianoche'].includes(d.cmd))route(d.cmd);
  else if(d.cmd==='cuento')route('cuento',typeof d.arg==='string'&&/^a?\d+$/.test(d.arg)?d.arg:undefined);
  else if(d.cmd==='narrador'){narr=!!d.on;if(!narr)hush();}
  else if(d.cmd==='musicvol'&&Number.isFinite(+d.v))setMusicLevel(+d.v/100,!!d.show);
  else if(d.cmd==='lang'&&STR[d.lang]){lang=d.lang;namer?.setLang(lang);texts();renderMode();}
  /* 🎧 Locutor: el presentador pasa la música como en la radio */
  else if(d.cmd==='dj-next'){load(bgI+1);musicPlay().catch(()=>{});}
  else if(d.cmd==='dj-prev'){load(bgI-1);musicPlay().catch(()=>{});}
  else if(d.cmd==='dj-song'&&Number.isInteger(d.i)&&d.i>=0&&d.i<seq.length){load(d.i);desde(d);const t=seq[d.i].title,p=musicPlay();if(d.pase)p.then(()=>hostCh?.postMessage({tv:TVID,mudo:SILENCIO,t:'dj-ok',title:t})).catch(()=>hostCh?.postMessage({tv:TVID,mudo:SILENCIO,t:'dj-err',title:t,why:'bloqueo'}));else p.catch(()=>{});}
  else if(d.cmd==='dj-pause'){wanted=false;bg.pause();}
  else if(d.cmd==='dj-file'&&d.file instanceof Blob&&!d.file.size)hostCh?.postMessage({tv:TVID,mudo:SILENCIO,t:'dj-err',title:String(d.title||''),why:'vacio'});
  else if(d.cmd==='dj-file'&&d.file instanceof Blob){djDrop();clearInterval(fundeT);fundeK=1;dj={title:String(d.title||'Canción').slice(0,120),url:URL.createObjectURL(d.file)};
    bg.src=dj.url;bgLoaded=Math.max(bgLoaded,0);fade=0;$('#yt-music').textContent=`${X[lang].playing} ${dj.title}`;desde(d);musicPlay().then(()=>hostCh?.postMessage({tv:TVID,mudo:SILENCIO,t:'dj-ok',title:dj?.title||''})).catch(e=>hostCh?.postMessage({tv:TVID,mudo:SILENCIO,t:'dj-err',title:dj?.title||'',why:e?.name==='NotAllowedError'?'bloqueo':'formato'}));}
  else if(d.cmd==='dj-play')musicPlay().catch(()=>{});
  else if(d.cmd==='dj-stop'){wanted=false;clearInterval(fundeT);fundeK=1;bg.pause();try{bg.currentTime=0;}catch{}}
  else if(d.cmd==='dj-seek'&&Number.isFinite(+d.t)){try{bg.currentTime=Math.max(0,+d.t);}catch{}}
  else if(d.cmd==='dj-fade'){clearInterval(fundeT);const ms=Math.max(500,Math.min(10000,+d.ms||3000)),t0=performance.now();
    fundeT=setInterval(()=>{fundeK=Math.max(0,1-(performance.now()-t0)/ms);vol();if(fundeK<=0){clearInterval(fundeT);wanted=false;bg.pause();fundeK=1;hostCh?.postMessage({tv:TVID,mudo:SILENCIO,t:'fin',fundido:true});hostState(true);}},60);}
  else if(d.cmd==='disparo'&&DISPAROS[d.k])disparo(d.k);
  else if(d.cmd==='trans')rzTrans(d.k,d.ms);
  else if(d.cmd==='media-file'&&d.file instanceof Blob){if(MEDIA?.own)URL.revokeObjectURL(MEDIA.url);MEDIA={kind:d.kind==='video'||d.kind==='audio'?'video':'img',aud:d.kind==='audio',url:URL.createObjectURL(d.file),own:true};MCTL.play=true;mediaPaint();}
  else if(d.cmd==='media-url'&&/^https:\/\//.test(String(d.url||''))){if(MEDIA?.own)URL.revokeObjectURL(MEDIA.url);const u=String(d.url);MEDIA={kind:ytId(u)?'yt':/\.(mp4|webm|m4v|mov)(\?|$)/i.test(u)?'video':'img',url:u};MCTL.play=true;mediaPaint();}
  else if(d.cmd==='media-ctl'){for(const k of ['play','mute','loop','movie'])if(k in d)MCTL[k]=!!d[k];if(Number.isFinite(+d.vol))MCTL.vol=+d.vol;
    const v=multiBox?.querySelector('.mm video');if(v&&d.restart){try{v.currentTime=0;}catch{}}if(v&&Number.isFinite(+d.seek)&&d.seek!==null){try{v.currentTime=Math.max(0,+d.seek);}catch{}}mediaPaint();}
  else if(d.cmd==='media-clear'){if(MEDIA?.own)URL.revokeObjectURL(MEDIA.url);MEDIA=null;mediaDuck=1;vol();mediaPaint();}
  else if(d.cmd==='tbar')rzTbar(+d.p);
  else if(d.cmd==='ftb'){RZ.ftb=!!d.on;rzMute=RZ.ftb?1:0;if(RZ.ftb)hush();vol();rzPaint();}
  else if(d.cmd==='ov'&&['logo','cinta'].includes(d.k)){RZ[d.k]=!!d.on;rzPaint();}
  else if(d.cmd==='slate'){RZ.slate=SLATES[d.k]?d.k:'';rzPaint();}
  hostState(true);
}
/* 🎬 Realización (mezclador tipo vMix desde la consola): transiciones, fundido a negro, placas y capas */
const RZ={ftb:false,logo:false,cinta:true,slate:''};let rzT=0;
const SLATES={id:{t:'Estás viendo CUBAS TV',s:'La aldea mágica · en vivo'},inicio:{t:'En instantes comenzamos',s:'CUBAS TV · La aldea mágica'},
  volvemos:{t:'Ya volvemos',s:'Quédate con nosotros: la transmisión sigue en unos minutos'},fin:{t:'Gracias por acompañarnos',s:'CUBAS TV · Nos vemos en la próxima transmisión'}};
function rzEl(){let o=$('#yt-rz');if(!o){o=document.createElement('div');o.id='yt-rz';o.setAttribute('aria-hidden','true');
  o.innerHTML='<div class="rz-black"></div><div class="rz-wipe"><img src="assets/marca/cubastv.svg" alt=""></div><div class="rz-slate"><img src="assets/marca/cubastv.svg" alt=""><b></b><span></span></div><img class="rz-bug" src="assets/marca/cubastv.svg" alt="">';stage.append(o);}return o;}
function rzPaint(){const o=rzEl();o.classList.toggle('ftb',RZ.ftb);o.classList.toggle('bug',RZ.logo);stage.classList.toggle('rz-sin-cinta',!RZ.cinta);
  const sl=SLATES[RZ.slate];o.classList.toggle('slate',!!sl);if(sl){o.querySelector('.rz-slate b').textContent=sl.t;o.querySelector('.rz-slate span').textContent=sl.s;}}
function rzTrans(k,ms){const o=rzEl();ms=Math.max(200,Math.min(3000,+ms||900));o.style.setProperty('--rz',ms+'ms');
  o.classList.remove('t-fade','t-wipe','t-iris');void o.offsetWidth;if(!['fade','wipe','iris'].includes(k))return;o.classList.add('t-'+k);clearTimeout(rzT);rzT=setTimeout(()=>o.classList.remove('t-'+k),ms+60);}
function rzTbar(p){const o=rzEl(),b=o.querySelector('.rz-black');if(!(p>0&&p<1)){o.classList.remove('tbar');b.style.opacity='';return;}o.classList.add('tbar');b.style.opacity=String(p<.5?p*2:(1-p)*2);}
/* ---------- 🔴 El en vivo del creador dentro de la web ----------
   Mientras el creador conduce desde la consola, ella renueva transmision.conduce_hasta (+2 min) y conduce_video (su en vivo
   de YouTube). En la web (embed=1) se ve ese en vivo encima de la programación y se calla todo lo automático; al vencer
   o al soltar el control, vuelve la programación. En OBS (las ventanas de transmisión) nunca se muestra: sería un eco. */
function ytEmbed(u){u=String(u||'').trim();
  const id=(u.match(/(?:[?&]v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/)||u.match(/^([\w-]{11})$/)||[])[1];
  if(id)return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`;
  const ch=(u.match(/(UC[\w-]{22})/)||[])[1];return ch?`https://www.youtube.com/embed/live_stream?channel=${ch}&autoplay=1&playsinline=1`:'';}
function webLiveCheck(){
  if(!VIEWER)return;const r=progRow,src=r?.conduce_hasta&&Date.parse(r.conduce_hasta)>Date.now()?ytEmbed(r.conduce_video):'';
  let el=$('#yt-envivo');
  if(!src){if(el){el.remove();webLive=false;hostDuck=1;vol();refreshTicker(true);}return;}
  if(el&&el.dataset.src===src)return;
  el?.remove();el=document.createElement('div');el.id='yt-envivo';el.className='yt-envivo';el.dataset.src=src;
  el.innerHTML=`<iframe src="${esc(src)}" title="En vivo ahora" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe><span class="yt-envivo-tag">🔴 EN VIVO AHORA · cubas.ia</span>`;
  stage.append(el);webLive=true;hush();hostDuck=0;vol();
}
setInterval(webLiveCheck,5000);

/* ---------- 📻 Radio en vivo del creador dentro de la web ----------
   Mientras el creador transmite desde la consola («📻 Radio app»), la fila transmision trae radio_sesion y radio_hasta
   (se renueva cada 20 s). En la web (embed=1) aparece la tarjeta «Radio en vivo» y, para quien inició sesión, suena su
   música y su voz por Cloudflare Realtime; lo automático calla. Al terminar (o si vence), vuelve la programación. */
let RADIO=null;
/* 🔁 Sin eco: si la consola transmite desde este mismo navegador, aquí no debe sonar la radio: se volvería a capturar y la
   canción se repetiría con cortes. Dentro de la web se ve sin sonido; el Modo estudio (que es la propia transmisión) no la abre. */
let airAt=0;const airHere=()=>Date.now()-airAt<15000,ECO='🔇 Transmites desde esta computadora: aquí va sin sonido para que no haga eco.';
function airPaint(){const h=airHere();if(RVIEJA)RVIEJA.au.muted=h;if(h&&!EMBED){if(RADIO)radioEnd();return;}if(RADIO&&RADIO.au.muted!==h){RADIO.au.muted=h;radioUI('','');}}
if(VIEWER&&window.BroadcastChannel){const ch=new BroadcastChannel('aldea-radio-aire');ch.onmessage=e=>{if(typeof e.data?.on!=='boolean')return;airAt=e.data.on?Date.now():0;airPaint();};ch.postMessage({q:1});setInterval(airPaint,1000);}
/* radio_titulo: texto simple (versión anterior) o {c:canción,p:programa,l:locutor,m:habla}. */
function radioInfo(r){const t=r?.radio_titulo||'';let o=null;if(t.startsWith('{'))try{o=JSON.parse(t);}catch{}
  return o?{c:o.c||'CUBAS TV Radio',p:o.p||'Radio CUBAS TV',l:o.l||'cubas.ia',m:!!o.m,tv:o.t!==false,f:+o.f||0}:{c:t||'CUBAS TV Radio',p:'Radio CUBAS TV',l:'cubas.ia',m:true};}
function radioPaint(r){const e=RADIO?.el;if(!e)return;const i=radioInfo(r);
  e.querySelector('.yr-song').textContent=i.c;e.querySelector('.yr-prog').textContent=i.p+' · EN VIVO';
  e.querySelector('.yr-host').textContent=i.m?`🎙 ${i.l} al micrófono`:`🎶 Solo música · presenta ${i.l}`;
  const vt=e.querySelector('.yr-vtag');if(vt)vt.lastChild.textContent='EN VIVO · '+i.p;}
function radioCheck(){
  // La radio solo entra en el en vivo de la Programación; en Quiz, Cuentos u otro modo elegido a mano no aparece.
  if(!VIEWER)return;const r=progRow,on=progOn&&(EMBED||!airHere())&&!!(r?.radio_sesion&&r?.radio_hasta&&Date.parse(r.radio_hasta)>Date.now())&&radioInfo(r).tv!==false;   // la consola puede transmitir solo a Music
  if(!on){radEsp=0;if(RADIO)radioEnd();return;}
  const f=!r.radio_video&&window.RADIO_FLUJO&&Date.now()>radNoF?radioInfo(r).f:0;   // 📻 transmisión continua con reserva (radio-flujo.js)
  if(f&&RADIO?.fj){RADIO.sesion=r.radio_sesion;radioPaint(r);return;}   // cambia el locutor, no la conexión
  if(f===2&&!RADIO){radEsp=radEsp||Date.now();if(Date.now()-radEsp<28000)return;}radEsp=0;
  if(RADIO&&RADIO.sesion===r.radio_sesion&&RADIO.video===!!r.radio_video&&!!RADIO.fj===(f===1)){radioPaint(r);return;}
  if(RADIO)radioRelevo();radioStart(r,f===1);}
let radEsp=0,radNoF=0;
/* 🤝 Relevo de locutores: la señal anterior sigue sonando hasta que llega la nueva, y se cruzan suave */
let RVIEJA=null;
function rvFin(){const o=RVIEJA;if(!o)return;RVIEJA=null;if(RADIO){RADIO.au.volume=1;RADIO.el.style.opacity='';}clearInterval(o.ft);clearTimeout(o.lim);try{o.pc?.close();}catch{}o.au.pause();o.au.srcObject=null;o.el.remove();}
function radioRelevo(){const o=RADIO;if(o.pc?.connectionState!=='connected'||o.au.paused||!o.au.srcObject){radioEnd();return;}
  rvFin();o.dead=true;clearTimeout(o.timer);RADIO=null;RVIEJA=o;o.lim=setTimeout(rvFin,14000);}
function rvCruza(R){const o=RVIEJA;if(!o||o.ft)return;R.au.volume=0;o.ft=-1;setTimeout(()=>{if(RVIEJA!==o||RADIO!==R){R.au.volume=1;return;}clearTimeout(o.lim);const t0=performance.now();
  o.ft=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/3000);R.au.volume=Math.sin(k*Math.PI/2);o.au.volume=Math.cos(k*Math.PI/2);R.el.style.opacity=k;if(k>=1){R.el.style.opacity='';rvFin();}},50);},2200);}
setInterval(radioCheck,5000);
function radioUI(t,btn){const e=RADIO?.el;if(!e)return;e.querySelector('.yr-msg').textContent=t||(RADIO.au.muted?ECO:'');const b=e.querySelector('.yr-play');b.hidden=!btn;if(btn)b.textContent=btn;}
function radioStart(r,fl){
  const video=!!r.radio_video;const el=document.createElement('div');el.id='yt-radio';el.className='yt-radio'+(video?' vid':'');
  el.innerHTML=`<div class="yr-card"><span class="yr-tag"><i></i>EN VIVO</span><div class="yr-ico" aria-hidden="true">📻</div><div class="yr-txt"><small class="yr-prog"></small><b class="yr-song"></b><span class="yr-host"></span></div><div class="yr-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div><p class="yr-msg" role="status"></p><button type="button" class="yr-play" hidden></button><button type="button" class="yr-chat">💬 Enviar mensaje a la radio</button>`;
  let au;if(video){au=document.createElement('video');au.className='yr-video';au.autoplay=true;au.playsInline=true;au.setAttribute('playsinline','');el.prepend(au);
    const tag=document.createElement('span');tag.className='yr-vtag';tag.innerHTML='<i></i><span>EN VIVO · CUBAS TV</span>';el.append(tag);}
  else{au=new Audio();au.autoplay=true;au.playsInline=true;}
  au.muted=airHere();RADIO={sesion:r.radio_sesion,video,el,au,pc:null,tries:0,timer:0,dead:false};
  el.querySelector('.yr-chat').addEventListener('click',()=>window.RadioChat?.open({origen:'web'}));
  el.querySelector('.yr-play').addEventListener('click',()=>{if(RADIO?.fj){RADIO.fj.tocar();return;}if(RADIO?.pc&&RADIO.au.srcObject)RADIO.au.play().then(()=>radioUI('',''),()=>{});else radioJoin();});
  if(RVIEJA){au.volume=0;el.style.opacity=0;au.addEventListener('playing',()=>rvCruza(RADIO),{once:true});}
  radioPaint(r);stage.append(el);radioLive=true;
  progTick();   // el programa que tocaba queda en pausa mientras suena la radio
document.body.classList.add('radio-on');hush();vol();refreshTicker?.(true);
  if(!fl){radioJoin();return;}
  const R=RADIO;let mal=0;radioUI('Conectando con la radio…','');
  R.fj=window.RADIO_FLUJO.oyente(au,{estado(x){if(RADIO!==R)return;if(x==='suena'){mal=0;radioUI('','');}else if(x==='toca')radioUI('Toca para escuchar la radio en vivo.','🔊 Escuchar la radio');
    else if(x==='espera'){radioUI('Señal débil: reconectando…','');if(++mal>=5){radNoF=Date.now()+300000;radioEnd();radioCheck();}}}});R.fj.tocar();}
async function radioJoin(){
  const R=RADIO;if(!R||R.dead)return;clearTimeout(R.timer);try{R.pc?.close();}catch{}
  radioUI(R.video?'Conectando con el en vivo…':'Conectando con la radio…','');
  try{
    const api=async(u,b)=>{const x=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});const v=await x.json().catch(()=>({}));if(!x.ok){const e=new Error(v.error||'radio');e.reason=v.reason;e.status=x.status;throw e;}return v;};
    const pc=R.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'});
    window.__radioPc=pc;window.__radioAu=R.au;pc.ontrack=e=>{try{const r=e.receiver;if('jitterBufferTarget' in r)r.jitterBufferTarget=R.video?1200:2000;else r.playoutDelayHint=R.video?1.2:2;}catch{}const ms=R.au.srcObject instanceof MediaStream?R.au.srcObject:new MediaStream();if(!ms.getTracks().includes(e.track))ms.addTrack(e.track);if(R.au.srcObject!==ms)R.au.srcObject=ms;R.au.play().then(()=>radioUI('',''),()=>radioUI(R.video?'Toca para ver y escuchar el en vivo.':'Toca para escuchar la radio en vivo.',R.video?'🔊 Ver con sonido':'🔊 Escuchar la radio'));};
    pc.addEventListener('connectionstatechange',()=>{if(RADIO!==R||R.dead)return;if(R.pc!==pc)return;clearTimeout(R.timer);if(pc.connectionState==='connected'){R.tries=0;if(!R.au.paused)radioUI('','');}
      else if(pc.connectionState==='disconnected'){radioUI('Señal débil: esperando que vuelva…','');R.timer=setTimeout(radioJoin,8000);}
      else if(pc.connectionState==='failed'){radioUI('Se cortó la señal. Reconectando…','');R.timer=setTimeout(radioJoin,Math.min(20000,3000*(++R.tries)));}});
    const o=await api('/api/radio/escuchar',{sesion:R.sesion,video:R.video});
    await pc.setRemoteDescription({type:'offer',sdp:o.sdp});
    await pc.setLocalDescription(await pc.createAnswer());
    await api('/api/radio/responder',{sesion:o.sesion,firma:o.firma,sdp:pc.localDescription.sdp});
    setTimeout(()=>{if(RADIO!==R||R.dead||R.pc!==pc)return;if(pc.connectionState!=='connected'){radioUI(`La señal no llega (conexión: ${pc.connectionState}). Reintentando…`,'');R.timer=setTimeout(radioJoin,2000);}
      else if(!R.au.srcObject||R.au.paused)radioUI('Conectado. Toca para escuchar.',R.video?'🔊 Ver con sonido':'▶ Escuchar la radio');},12000);
  }catch(e){if(RADIO!==R)return;
    if(e.reason==='noKey'){radioUI('La radio todavía no está activada.','');return;}
    radioUI(`No se pudo conectar con la radio (${e.reason==='off'?'la consola no está enviando señal':e.message&&e.message!=='radio'?e.message:'sin respuesta'}). Reintentando…`,'');R.timer=setTimeout(radioJoin,Math.min(20000,3000*(++R.tries)));}}
function radioEnd(){rvFin();const R=RADIO;if(!R)return;R.dead=true;clearTimeout(R.timer);R.fj?.parar();try{R.pc?.close();}catch{}R.au.pause();R.au.srcObject=null;R.el.remove();RADIO=null;
  radioLive=false;document.body.classList.remove('radio-on');vol();
  if(progOn){progKey='';progTick();}   // vuelve la programación automática
  refreshTicker?.(true);}


/* ---------- 🎛 Consola del presentador ----------
   La consola (consola.html) se abre en OTRA ventana del mismo navegador y no sale en la transmisión. Se comunica con esta
   ventana por BroadcastChannel. Mientras el presentador tiene el control:
   - el narrador del sistema calla (salvo que pida que siga) y la música baja sola cuando él habla;
   - su cámara (webcam o el celular como cámara) sale dentro del diseño del canal, con su rótulo;
   - maneja la música como locutor (siguiente, anterior, elegir canción, pausa).
   Si suelta el control o cierra la consola (12 s sin señal), todo vuelve al sistema automáticamente.
   El micrófono no pasa por aquí: va directo a OBS («Mic/Aux»), así se escucha limpio y sin eco. */
const CAMS=new Map();
let camBox=null,hostCh=null,hostListSent='';
function camEl(){if(camBox)return camBox;camBox=document.createElement('div');camBox.className='yt-cam';camBox.hidden=true;
  camBox.innerHTML='<video class="c1" autoplay muted playsinline></video><video class="c2" autoplay muted playsinline></video><p class="yt-cam-msg"></p>';
  stage.insertBefore(camBox,stage.querySelector('.yt-top'));
  const r=document.createElement('div');r.className='yt-rotulo';r.id='yt-rotulo';r.hidden=true;r.innerHTML='<b></b><span></span>';stage.insertBefore(r,stage.querySelector('.yt-ticker'));
  return camBox;}
async function camStream(id){
  if(CAMS.has(id))return CAMS.get(id);
  const p=navigator.mediaDevices.getUserMedia({audio:false,video:{...(id?{deviceId:{exact:id}}:{}),width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}}});
  CAMS.set(id,p);p.catch(()=>CAMS.delete(id));return p;}
function camStopAll(keep=[]){for(const [id,p] of CAMS)if(!keep.includes(id)){p.then(s=>s.getTracks().forEach(t=>t.stop())).catch(()=>{});CAMS.delete(id);}}
let camKey='';
async function hostCam(){
  const c=CONDUCTOR.on?CONDUCTOR.cam:null,box=camEl(),lay=c?.on?c.layout||'full':'';
  stage.classList.toggle('cam-full',lay==='full'||lay==='dos');stage.classList.toggle('cam-pip',lay==='pip');stage.classList.toggle('cam-dos',lay==='dos');stage.classList.toggle('cam-baja',lay==='baja');stage.classList.toggle('cam-libre',lay==='libre');
  box.hidden=!lay;box.classList.toggle('mirror',!!c?.mirror);
  let cp=null;if(lay==='libre'){const W=stage.clientWidth||1920,H=stage.clientHeight||1080,w=Math.max(.15,Math.min(.9,(+c.w||38)/100))*W,h=w*9/16;
    const x=Math.max(0,Math.min(W-w,(+c.x||0)/100*W)),y=Math.max(0,Math.min(H-h,(+c.y||0)/100*H));cp={x,y,w,h,W,H};
    Object.assign(box.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});}else box.style.left=box.style.top=box.style.width=box.style.height='';
  const R=$('#yt-rotulo'),RT=CONDUCTOR.rot||{};const rot=CONDUCTOR.on&&RT.on&&(RT.logo||RT.n1||RT.n2);R.hidden=!rot;
  if(rot){R.classList.toggle('logo',!!RT.logo);R.querySelector('b').innerHTML=(RT.logo?'<img src="assets/marca/cubastv.svg" alt="CUBAS TV">':'')+(RT.n1?`<em>${String(RT.n1).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"})[c])}</em>`:'');R.querySelector('span').textContent=RT.n2||'';R.querySelector('span').hidden=!RT.n2;}
  R.classList.toggle('on-cam',!!cp);if(cp)Object.assign(R.style,{left:(cp.x+22)+'px',bottom:(cp.H-cp.y-cp.h+22)+'px',top:'auto'});else R.style.left=R.style.bottom=R.style.top='';
  stage.classList.toggle('cam-multi',lay==='multi');
  if(lay==='multi'){box.hidden=true;multiPaint(c);if(camKey!=='multi'){camKey='multi';box.querySelector('.c1').srcObject=box.querySelector('.c2').srcObject=null;}return;}
  multiOff();multiPre(CONDUCTOR.on?CONDUCTOR.cam?.mc:null);
  const k=lay?`${lay}|${c.d1||''}|${c.d2||''}`:'';if(k===camKey)return;camKey=k;
  const v1=box.querySelector('.c1'),v2=box.querySelector('.c2'),msg=box.querySelector('.yt-cam-msg');msg.textContent='';
  if(!lay){v1.srcObject=v2.srcObject=null;camStopAll();CONDUCTOR.camErr='';return;}
  const ids=[c.d1||''];if(lay==='dos')ids.push(c.d2||'');camStopAll(ids);
  try{v1.srcObject=await camStream(ids[0]);v1.play().catch(()=>{});
    if(lay==='dos'){v2.srcObject=await camStream(ids[1]);v2.play().catch(()=>{});}else v2.srcObject=null;CONDUCTOR.camErr='';}
  catch(e){CONDUCTOR.camErr=e.name==='NotAllowedError'?'Permite la cámara en esta ventana (candado de la barra de direcciones).':'No se pudo abrir la cámara: '+(e.message||e.name);msg.textContent='📷 '+CONDUCTOR.camErr;camKey='';}
  hostState(true);
}
function djDrop(){if(dj){URL.revokeObjectURL(dj.url);dj=null;}}
/* ---------- 📹 Varias cámaras, celulares (VDO.Ninja) y ventana de imagen o video, como en un noticiero ----------
   La consola manda cam.layout='multi' con cam.esc (diseño) y cam.mc (las 4 fuentes). Cada fuente se queda abierta
   mientras dure el modo, así los cortes entre cámaras son instantáneos. */
const ML={c1:[['c1',0,0,100,100]],c2:[['c2',0,0,100,100]],c3:[['c3',0,0,100,100]],c4:[['c4',0,0,100,100]],m:[['m',0,0,100,100]],
  lado:[['c1',0,0,50,100],['c2',50,0,50,100]],mosaico:[['c1',0,0,50,50],['c2',50,0,50,50],['c3',0,50,50,50],['c4',50,50,50,50]],
  main2:[['c1',0,0,100,100],['c2',74,40,23,23],['c3',74,65,23,23]],noticia:[['c1',3,26,32,32],['m',37,12,60,60]],
  entrevista:[['c1',3,12,32,32],['c2',3,48,32,32],['m',37,12,60,60]]};
const MLV={c1:ML.c1,c2:ML.c2,c3:ML.c3,c4:ML.c4,m:ML.m,lado:[['c1',0,0,100,50],['c2',0,50,100,50]],mosaico:ML.mosaico,
  main2:[['c1',0,0,100,100],['c2',52,46,44,14],['c3',52,62,44,14]],noticia:[['m',4,11,92,29],['c1',4,43,92,29]],
  entrevista:[['m',4,9,92,29],['c1',4,41,45,26],['c2',51,41,45,26]]};
const escH=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let multiBox=null,MEDIA=null,MCTL={play:true,vol:80,mute:false,loop:true,movie:false};
/* 🎞 Películas: la consola sigue el avance del video y sabe cuándo termina */
function mediaTell(v,t){hostCh?.postMessage({tv:TVID,mudo:SILENCIO,t,cur:v.currentTime||0,dur:Number.isFinite(v.duration)?v.duration:0,paused:v.paused});}
function multiEl(){if(multiBox)return multiBox;multiBox=document.createElement('div');multiBox.id='yt-multi';multiBox.hidden=true;
  multiBox.innerHTML=[0,1,2,3].map(i=>`<div class="mt" data-s="c${i+1}"><div class="ms"></div><div class="mn"></div></div>`).join('')+'<div class="mt mm" data-s="m"><div class="ms"></div><div class="mh"><i></i><span></span></div></div>';
  stage.insertBefore(multiBox,stage.querySelector('.yt-top'));return multiBox;}
function srcInner(s,i){
  if(s.t==='dev')return `<video autoplay muted playsinline></video><p class="mx-err"></p>`;
  if(s.t==='ninja'&&/^[\w-]{4,40}$/.test(s.nid||''))return `<iframe allow="autoplay;camera;microphone;fullscreen" src="https://vdo.ninja/?view=${s.nid}&solo&cleanoutput&cover&transparent${s.aud&&!SILENCIO?'':'&noaudio'}"></iframe>`;
  return `<div class="mx"><img src="assets/marca/cubastv.svg" alt=""><small>Cámara ${i+1} sin señal</small></div>`;}
function multiPaint(c){const mc=c.mc||{},ly=ML[c.esc]?c.esc:'c1',vert=stage.classList.contains('vertical'),L=(vert?MLV:ML)[ly];
  const box=multiEl();box.hidden=false;box.classList.toggle('stu',ly==='noticia'||ly==='entrevista');
  const cams=Array.isArray(mc.cams)?mc.cams.slice(0,4):[],keep=[];
  [...box.querySelectorAll('.mt[data-s^="c"]')].forEach((el,i)=>{const s=cams[i]||{},k=JSON.stringify([s.t,s.t==='dev'?s.id||'':s.nid||'',!!s.aud]);
    if(s.t==='dev')keep.push(s.id||'');
    if(el._k!==k){el._k=k;el.querySelector('.ms').innerHTML=srcInner(s,i);const v=el.querySelector('video');
      if(v)camStream(s.id||'').then(st=>{v.srcObject=st;v.play().catch(()=>{});}).catch(e=>{el.querySelector('.mx-err').textContent='📷 '+(e.name==='NotAllowedError'?'Permite la cámara en esta ventana':'No se pudo abrir la cámara '+(i+1));el._k='';});}
    el.querySelector('.mn').textContent=s.n||'';el.classList.toggle('noname',mc.names===false||!s.n);el.classList.toggle('mir',!!s.mir&&s.t==='dev');});
  const mm=box.querySelector('.mm');mm.querySelector('.mh span').textContent=mc.mt||'';mm.classList.toggle('notitle',!mc.mt);
  box.querySelectorAll('.mt').forEach(el=>el.classList.remove('on','win'));
  for(const [sl,x,y,w,h] of L){const el=box.querySelector(`.mt[data-s="${sl}"]`);Object.assign(el.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});el.classList.add('on');if(w<100||h<100)el.classList.add('win');}
  if(ly==='lado'||ly==='mosaico')box.querySelectorAll('.mt.win').forEach(el=>el.classList.add('tile'));else box.querySelectorAll('.mt').forEach(el=>el.classList.remove('tile'));
  camStopAll(keep);mediaPaint();}
function multiOff(){if(!multiBox||multiBox.hidden)return;multiBox.hidden=true;mediaPaint();}
/* Los celulares por enlace se conectan antes de salir al aire: al elegirlos aparecen al instante. Los que llevan audio no
   (se oirían sin estar en pantalla). */
function multiPre(mc){const cams=Array.isArray(mc?.cams)?mc.cams.slice(0,4):[],pre=s=>s?.t==='ninja'&&!s.aud;if(!multiBox&&!cams.some(pre))return;
  [...multiEl().querySelectorAll('.mt[data-s^="c"]')].forEach((el,i)=>{const s=cams[i],k=pre(s)?JSON.stringify([s.t,s.nid||'',false]):'';if((el._k||'')===k)return;el._k=k;el.querySelector('.ms').innerHTML=k?srcInner(s,i):'';});}
/* Ventana de imagen o video */
function ytId(u){const m=String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);return m?m[1]:'';}
function mediaPaint(){if(!multiBox)return;const mm=multiBox.querySelector('.mm'),ms=mm.querySelector('.ms'),shown=!multiBox.hidden&&mm.classList.contains('on');
  const k=MEDIA?MEDIA.kind+'|'+MEDIA.url:'';
  if(ms._k!==k){ms._k=k;if(!MEDIA)ms.innerHTML='<div class="mx"><img src="assets/marca/cubastv.svg" alt=""><small>Ventana vacía: carga una imagen o un video desde la consola</small></div>';
    else if(MEDIA.kind==='img')ms.innerHTML=`<img alt="" src="${escH(MEDIA.url)}">`;
    else if(MEDIA.kind==='yt'){const id=ytId(MEDIA.url);ms.innerHTML=`<iframe allow="autoplay;encrypted-media" src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&controls=0&rel=0&modestbranding=1&loop=1&playlist=${id}${SILENCIO||MCTL.mute?'&mute=1':''}"></iframe>`;}
    else{ms.innerHTML=`<video playsinline${MEDIA.aud?' poster="assets/marca/cubastv.svg" class="aud"':''} src="${escH(MEDIA.url)}"></video>`;const v=ms.querySelector('video');
      const dk=()=>{mediaDuck=!v.paused&&!v.muted&&v.volume>0?(MCTL.movie?0:.35):1;vol();};for(const e of ['play','pause','ended','volumechange'])v.addEventListener(e,dk);
      let tt=0;v.addEventListener('timeupdate',()=>{const n=Date.now();if(n-tt>900){tt=n;mediaTell(v,'media');}});
      for(const e of ['play','pause','loadedmetadata','seeked'])v.addEventListener(e,()=>mediaTell(v,'media'));
      v.addEventListener('ended',()=>{if(!v.loop)mediaTell(v,'media-fin');});
      v.addEventListener('error',()=>hostCh?.postMessage({tv:TVID,mudo:SILENCIO,t:'media-err'}));}}
  const v=ms.querySelector('video');
  if(v){v.loop=!!MCTL.loop;v.muted=SILENCIO||!!MCTL.mute||!soundOn;v.volume=Math.max(0,Math.min(1,(+MCTL.vol||0)/100));if(shown&&MCTL.play){if(v.paused)v.play().catch(()=>{});}else if(!v.paused)v.pause();}
  else if(mediaDuck!==1){mediaDuck=1;vol();}
  stage.classList.toggle('cine',!!(MCTL.movie&&MEDIA&&shown));}   // 🎞 película: pantalla limpia, solo el logo encima
function hostSet(on){
  if(on===CONDUCTOR.on)return;CONDUCTOR.on=on;
  if(on){hush();}else{Object.assign(RZ,{ftb:false,logo:false,cinta:true,slate:''});rzMute=0;rzTbar(0);rzPaint();CONDUCTOR.hablar=false;hostDuck=1;if(dj||bg.ended||!wanted){load(bgI+1);if(soundOn)musicPlay().catch(()=>{});}vol();}   // vuelve la lista del sistema
  document.body.classList.toggle('host-on',on);hostCam();hostState(true);
}
let hostProgAt=0;
/* 🎚 La Mesa DJ puede enviar su mezcla a esta ventana (RTC entre ventanas del mismo navegador): así sale en lo que captures de aquí */
let DR=null;const djrOk=()=>!!(DR?.ok&&soundOn&&!DR.el.paused&&DR.pc.connectionState==='connected');
function djrFin(){if(!DR)return;try{DR.pc.close();}catch{}DR.el.pause();DR.el.srcObject=null;DR=null;}
async function djrMsg(d){const di=(k,x)=>hostCh.postMessage({t:'djrtc',k,id:d.id,tv:TVID,...x});
  if(d.k==='offer'&&typeof d.sdp==='string'){if(!soundOn||SILENCIO)return;djrFin();const pc=new RTCPeerConnection(),el=new Audio(),R=DR={id:d.id,pc,el,ok:false};el.volume=0;
    pc.ontrack=e=>{el.srcObject=new MediaStream([e.track]);};
    pc.onconnectionstatechange=()=>{if(DR!==R)return;if(pc.connectionState==='connected')el.play().then(()=>di('lista')).catch(()=>{if(DR===R)djrFin();});else if(pc.connectionState==='failed')djrFin();};
    try{await pc.setRemoteDescription({type:'offer',sdp:d.sdp});await pc.setLocalDescription(await pc.createAnswer());
      await new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,1500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r();}});});
      if(DR===R)di('answer',{sdp:pc.localDescription.sdp});}catch{if(DR===R)djrFin();}}
  else if(DR?.id!==d.id)return;
  else if(d.k==='con'){if(d.tv!==TVID)djrFin();}else if(d.k==='sube'){DR.ok=true;DR.el.volume=1;hostState(true);}else if(d.k==='fin')djrFin();}
function hostState(force){
  if(!hostCh)return;const list=seq.map(t=>t.title||''),lk=list.join('|');
  const msg={tv:TVID,mudo:SILENCIO,t:'estado',on:CONDUCTOR.on,mode,prog:!!progOn,rz:{...RZ},titulo:progOn&&PG?(progTarget()?.titulo||''):'',song:dj?dj.title:seq[bgI]?.title||'',local:!!dj,i:dj?-1:bgI,ct:bg.currentTime||0,dur:Number.isFinite(bg.duration)?bg.duration:0,paused:bg.paused||!wanted,snd:!!soundOn&&!SILENCIO,camErr:CONDUCTOR.camErr||'',musica:Math.round(musicLevel*100),djr:djrOk()?DR.id:''};
  if(djExt())Object.assign(msg,{ext:true,song:extTitle,local:false,i:-1,ct:extCt+(Date.now()-extAt)/1000,dur:extDur,paused:false});
  if(force||lk!==hostListSent){msg.lista=list;msg.srcs=seq.map(t=>t.src||'');hostListSent=lk;}
  if(PG&&progData&&(force||Date.now()-hostProgAt>20000)){hostProgAt=Date.now();try{const R=PG.resolve(progData);msg.prox=R.next?{h:PG.ampm(R.next.start),t:R.next.titulo,e:R.next.e}:null;msg.ahora={t:R.now.titulo,e:R.now.e};
    msg.hoy=PG.dayList(progData).map(x=>({h:x.h,t:x.titulo||PG.MODOS[x.modo]?.t||x.modo,e:PG.MODOS[x.modo]?.e||'',n:PG.MODOS[x.modo]?.t||'',m:x.modo}));}catch{}}
  hostCh.postMessage(msg);
}
if(!EMBED&&window.BroadcastChannel&&!REC){
  hostCh=new BroadcastChannel('aldea-conductor');
  hostCh.onmessage=e=>{const d=e.data;if(!d||typeof d!=='object')return;
    if(d.t==='hola'){CONDUCTOR.last=Date.now();if(d.solo){if(!soloH&&bg.currentTime<2){extK=0;vol();}soloH=Date.now()+4000;}else soloH=0;CONDUCTOR.narra=!!d.narra;CONDUCTOR.dj=d.dj!==false;CONDUCTOR.cam=d.cam||null;CONDUCTOR.rot=d.rot||null;
      const dk=Number.isFinite(+d.duck)?Math.max(0,Math.min(1,+d.duck)):.22;CONDUCTOR.duckTo=dk;
      const h=!!(d.control&&d.hablar);if(h!==CONDUCTOR.hablar){CONDUCTOR.hablar=h;if(h&&!CONDUCTOR.narra)hush();}
      const hd=CONDUCTOR.hablar?dk:1;if(hd!==hostDuck&&!webLive&&!radioLive){hostDuck=hd;vol();}
      hostSet(!!d.control);hostCam();if(d.pide)hostState(true);}
    else if(d.t==='cmd'&&typeof d.cmd==='string')onCmd(d);
    else if(d.t==='djrtc'&&!d.tv||d.t==='djrtc'&&d.k==='con')djrMsg(d);
    else if(d.t==='quien')hostState(true);};
  hostCh.postMessage({t:'tv-hola'});addEventListener('pagehide',()=>hostCh.postMessage({tv:TVID,mudo:SILENCIO,t:'adios'}));
  setInterval(()=>{if(CONDUCTOR.on&&Date.now()-CONDUCTOR.last>12000)hostSet(false);if(extDJ&&Date.now()>extDJ){extDJ=0;extTitle='';}hostState(false);},1000);
}
for(const b of $$('[data-lang]'))b.addEventListener('click',()=>{lang=b.dataset.lang;namer?.setLang(lang);texts();renderMode();});
$('#yt-eps').innerHTML='';   // los episodios ya no tienen botón (siguen con ?modo=episodios); en su lugar está «Quiz Niños»
$('#yt-story').innerHTML=[...AUDIO_STORIES.map((a,i)=>`<option value="a${i}">🔊 ${esc(a.titulo)}</option>`),...STORIES.map(s=>`<option value="${s.id}">${esc(s.title)}</option>`)].join('');
if(params.get('nombre'))$('#yt-story-name').value=params.get('nombre');
for(const b of $$('[data-modo]'))b.addEventListener('click',()=>route(b.dataset.modo));
$('#yt-full').addEventListener('click',()=>{const el=document.documentElement;(el.requestFullscreen||el.webkitRequestFullscreen)?.call(el);});
addEventListener('keydown',e=>{if(e.target.matches?.('input,select,textarea'))return;if(e.key==='f')$('#yt-full').click();if(e.key==='i')route('ninos');if(e.key==='l')route('lista');if(e.key==='g')route('programa');if(e.key==='q')route('quiz');if(e.key==='m')route('musica');if(e.key==='t')route('tarjetas');if(e.key==='n')route('nochebuena');if(e.key==='a')route('duende');if(e.key==='p')route('fotos');if(e.key==='o')route('portal');if(e.key==='c')route('cuentos');if(e.key==='k')route('colores');if(e.key==='b')route('biblia');if(e.key==='r')route('reyes');});

/* ---------- Arranque ---------- */
/* Videos cortos que se repiten: se guardan en memoria al abrir (de a uno, en segundo plano), primero los del pase
   del quiz y luego las plantillas de las bienvenidas. Así no se traban aunque el internet baje durante la transmisión. */
setTimeout(()=>{const VC=window.ALDEA_VCACHE,C=window.ALDEA_CHROMA;if(!VC)return;
  const tpl=[...new Set([...(V?FT.vertical:FT.horizontal)||['portal-vertical'],...(V?PORTAL_TPL.v:PORTAL_TPL.h),ELF.plantillaFoto,...(V?[]:['puerta-horizontal','cuadro-horizontal'])].filter(Boolean))];
  VC.warm([...PASE_VIDS.map(v=>v.src),PORTAL_FX,PORTAL_FX_OUT,C?.RELLENO?.h.src,C?.RELLENO?.v.src,...tpl.map(id=>C?.TEMPLATES[id]?.src)]);},4000);
setInterval(tick,1000);setInterval(syncLista,250);
setInterval(()=>refreshTicker(),60000);
texts();
/* 🎬 Estudio de grabación: listas para elegir, duración y «empezar desde el inicio». */
/* Partidas para grabar (videos de 8 a 12 min): bloques de N partidas seguidas sin pase a Santa, Portal ni cuento en medio.
   Cada bloque da {n: número de video, a: inicio dentro del ciclo, d: duración}. */
function recPartidas(modo,N){
  const out=[];N=Math.max(1,Math.min(4,N||2));
  if(modo==='quiz'){const R=SCHED.rounds;for(let r=0;r+N<=R.length&&out.length<300;r++){if(r%PASE_CADA!==0)continue;let ok=true;
      for(let k=r;k<r+N;k++){const x=R[k];if(x.pase||x.world||x.seg)ok=false;}if(!ok)continue;const end=r+N<R.length?R[r+N].s:SCHED.total;out.push({a:R[r].s,d:end-R[r].s});}}
  else if(modo==='biblia'){const R=BSCHED.rounds;for(let r=0;r+N<=R.length&&out.length<300;r+=N){const end=r+N<R.length?R[r+N].s:BSCHED.total;out.push({a:R[r].s,d:end-R[r].s});}}
  else if(modo==='ninos'){const S=NSCHED.seg;for(let r=0;r+N<=NSCHED.rounds&&out.length<300;r+=3){if(N>3)break;
      const first=S.find(x=>x.round===r&&x.type==='intro'),qs=S.filter(x=>x.type==='q'&&x.round>=r&&x.round<r+N),last=qs[qs.length-1];
      if(first&&last)out.push({a:first.s,d:last.s+last.d-first.s});}}
  return out.map((x,i)=>({...x,n:i+1}));
}
/* Shorts: 1 o 2 preguntas (lectura + tiempo para pensar + respuesta), desde la pregunta número REC.preg. */
function recQs(modo){if(modo==='quiz')return SCHED.rounds.flatMap(r=>r.qs);if(modo==='biblia')return BSCHED.rounds.flatMap(r=>r.qs);
  return NSCHED.seg.filter(x=>x.type==='q').map(x=>({s:x.s,d:x.d}));}
function recPreg(){const Q=recQs(REC.modo),i=(REC.preg-1)*REC.nq;const a=Q[i],b=Q[Math.min(Q.length-1,i+REC.nq-1)];return a&&b?{a:a.s,d:b.s+b.d-a.s}:null;}
const QTOTAL=m=>m==='quiz'?SCHED.total:m==='biblia'?BSCHED.total:NSCHED.total;
function recCuento(){const k=kwNorm(REC.cuento);return CL_TL.find(c=>kwNorm(CMUNDO[c.i].titulo)===k)||null;}
/* Colección: el cuento elegido y los que le siguen en la lista (orden alfabético, como en el estudio). */
const recCLsorted=()=>CL_TL.slice().sort((a,b)=>CMUNDO[a.i].titulo.localeCompare(CMUNDO[b.i].titulo,'es'));
function recCuentos(){const L=recCLsorted(),k=kwNorm(REC.cuento),i=L.findIndex(c=>kwNorm(CMUNDO[c.i].titulo)===k);if(i<0)return [];
  const n=Math.max(1,REC.nc||1);return [...Array(Math.min(n,L.length))].map((_,j)=>L[(i+j)%L.length]);}
if(REC){
  REC.t0=mNow();
  REC.durMs=()=>{if(REC.partida){const b=recPartidas(REC.modo,REC.np)[REC.partida-1];return b?b.d:0;}if(REC.preg){const P=recPreg();return P?P.d:0;}if(REC.cuento)return recCuentos().reduce((a,c)=>a+c.dur,0);if(REC.ep&&SERIES[REC.modo]){let d=0;for(let j=0;j<Math.max(1,REC.nc||1);j++)d+=serItem(REC.modo,REC.ep-1+j,'estreno')?.dur||0;return d;}return REC.min*60000;};
  const recSync=()=>{if(!REC.partida&&!REC.preg)return;const b=REC.preg?recPreg():recPartidas(REC.modo,REC.np)[REC.partida-1];if(b){const T=QTOTAL(REC.modo),c=Math.floor(Date.now()/T);QOFF=c*T+b.a-Date.now()+50;const n=qNow();REC.base=REC.modo==='quiz'?quizPos(n).round:REC.modo==='biblia'?bibPos(n).round:ninPos(n).gr;}};recSync();   // la vista previa ya muestra esa partida
  if(REC.modo==='musica'&&REC.min){const T=REC.min*60000;REC.endWhen=el=>el>=T*1.5||(el>=T*.85&&Date.now()-recSongAt<3000&&el>20000);}   // ~30 min: corta cuando empieza una canción nueva
  REC.restart=()=>{REC.t0=mNow();recSync();if(REC.modo==='musica')setTimeout(()=>{load(bgI+1);vol();bg.play().catch(()=>{});},400);sched=null;mKey='';serPK='';serKey='';hush();$('#yt-tap')?.remove();enableSound();route(REC.modo);};
  REC.init({cuentos:CL_TL.map(c=>({t:CMUNDO[c.i].titulo,d:c.dur})).sort((a,b)=>a.t.localeCompare(b.t,'es')),
    partidas:Object.fromEntries(['quiz','biblia','ninos'].map(m=>[m,recPartidas(m,REC.np)])),
    preguntas:Object.fromEntries(['quiz','biblia','ninos'].map(m=>[m,recQs(m).length])),
    eps:Object.fromEntries(Object.keys(SERIES).map(k=>[k,serEps(k).map((x,i)=>({n:i+1,t:`${x.o.titulo} · Ep. ${x.i+1}: ${x.ep.t}`,d:serItem(k,i,'estreno')?.dur||0}))]))});
}
/* Guiones para el Estudio de voz: todo lo que dice el narrador en Cuentos del mundo y en las series, en orden. */
window.ALDEA_GUIONES=()=>{
  const g=[{g:'🌍 Cuentos del mundo',items:CL_TL.map(c=>({t:CMUNDO[c.i].titulo,parts:[{n:'Introducción',x:c.introT},...c.boxes.map((b,i)=>({n:`Página ${i+1}`,x:b.t})),{n:'Cierre',x:c.endT}]})).sort((a,b)=>a.t.localeCompare(b.t,'es'))}];
  for(const k of Object.keys(SERIES)){const S=SERIES[k];
    g.push({g:`${S.e} ${S.n}`,items:serEps(k).map((x,i)=>{const it=serItem(k,i,'estreno');let pg=0;
      return {t:`${x.o.titulo} · Ep. ${x.i+1}: ${x.ep.t}`,parts:(it?.segs||[]).map(sg=>({n:sg.part==='open'?'Apertura':sg.part==='close'?'Cierre':`Página ${++pg}`,x:sg.text}))};})});}
  return g;};
vozLoad();setInterval(vozLoad,10*60000);
checkFeatured().then(()=>{
  const hoy=new Date(),navidad=hoy.getMonth()===11&&(hoy.getDate()===24||hoy.getDate()===25);
  /* Sin ?modo: arranca la «📺 Programación» (canal con horarios), en OBS y también dentro de la web. */
  route(params.get('modo')||(PG?'programa':navidad?'nochebuena':'lista'),params.get('cuento')||undefined);startKidWatch();   // la cinta de todos los en vivos anuncia los cuentos nuevos
  if(params.get('carta'))setTimeout(()=>{const [n,l]=params.get('carta').split('|');playLetter({nombre:n,lugar:l||''});},2500);   // prueba: ?modo=quiz&carta=Nombre|Lugar
  const watchAll=()=>{startScoreWatch();startMsgWatch();};watchAll();setTimeout(watchAll,3000);
  enableSound();   // en OBS suena solo; en el navegador, si lo bloquea, aparece el botón
  startFx();
});
/* Efectos de ambiente: nieve que cae, destellos dorados y luces que suben, para que la pantalla nunca se vea quieta.
   Cuentos → nieve + destellos · Quizzes → luces doradas que suben + poca nieve. ?efectos=0 los apaga. */
function startFx(){
  if(params.get('efectos')==='0')return;
  const cv=document.createElement('canvas');cv.className='yt-fx';cv.width=V?1080:1920;cv.height=V?1920:1080;cv.setAttribute('aria-hidden','true');
  stage.append(cv);const g=cv.getContext('2d'),Wd=cv.width,Ht=cv.height,R=Math.random;
  const STORY=['cuento','cuentos','mundo','tarjetas','musica','nochebuena','lista','colores'],QUIZ=['quiz','biblia','ninos','reyes'];   // en el desierto de los Reyes: luces doradas, casi sin nieve
  const flake=(y)=>({x:R()*Wd,y:y??-20,r:1.2+R()**2*5,vy:.5+R()*1.3,ph:R()*6.3,sw:.4+R()*1.2,a:.45+R()*.5});
  const mote=(y)=>({x:R()*Wd,y:y??Ht+20,r:1.5+R()*3.5,vy:.35+R()*.8,ph:R()*6.3,a:0,life:0,max:400+R()*500,hue:R()<.7?'255,214,92':'255,240,200'});
  let flakes=[],motes=[],sparks=[],kind='',t=0;
  function setKind(k){if(k===kind)return;kind=k;
    const nf=ANUAL?0:k==='story'?110:k==='quiz'?35:60,nm=k==='quiz'?45:k==='story'?14:20;
    flakes=Array.from({length:nf},()=>flake(R()*Ht));motes=Array.from({length:nm},()=>mote(R()*Ht));sparks=[];}
  function star(x,y,s,a){g.globalAlpha=a;g.beginPath();for(let i=0;i<8;i++){const rr=i%2?s*.28:s,an=i*Math.PI/4-Math.PI/2;g.lineTo(x+Math.cos(an)*rr,y+Math.sin(an)*rr);}g.closePath();g.fill();}
  function frame(){
    requestAnimationFrame(frame);t++;
    if(t%2)return;   // 30 fps: suave y liviano para OBS
    setKind(QUIZ.includes(mode)?'quiz':STORY.includes(mode)?'story':'soft');
    g.clearRect(0,0,Wd,Ht);
    // nieve
    g.fillStyle='#fff';
    for(const f of flakes){f.y+=f.vy*2;f.ph+=.02;f.x+=Math.sin(f.ph)*f.sw;
      if(f.y>Ht+10||f.x<-20||f.x>Wd+20)Object.assign(f,flake());
      g.globalAlpha=f.a;g.beginPath();g.arc(f.x,f.y,f.r,0,6.283);g.fill();
      if(f.r>4.5){g.globalAlpha=f.a*.25;g.beginPath();g.arc(f.x,f.y,f.r*2.2,0,6.283);g.fill();}}
    // luces doradas que suben
    for(const m of motes){m.y-=m.vy*2;m.ph+=.03;m.x+=Math.sin(m.ph)*.6;m.life+=2;
      m.a=Math.min(1,m.life/60,(m.max-m.life)/80);if(m.life>m.max||m.y<-20)Object.assign(m,mote());
      const gr=g.createRadialGradient(m.x,m.y,0,m.x,m.y,m.r*4);gr.addColorStop(0,`rgba(${m.hue},${.85*m.a})`);gr.addColorStop(1,`rgba(${m.hue},0)`);
      g.globalAlpha=1;g.fillStyle=gr;g.beginPath();g.arc(m.x,m.y,m.r*4,0,6.283);g.fill();}
    // destellos (estrellitas que brillan y se apagan)
    if(R()<(kind==='quiz'?.05:.035))sparks.push({x:R()*Wd,y:R()*Ht*.85,s:8+R()*16,life:0,max:50+R()*40});
    g.fillStyle='#fff6d6';
    sparks=sparks.filter(s=>{s.life+=2;const p=s.life/s.max;if(p>=1)return false;star(s.x,s.y,s.s*Math.sin(p*Math.PI),Math.sin(p*Math.PI)*.9);return true;});
    g.globalAlpha=1;
  }
  requestAnimationFrame(frame);
}
})();
