/* 🎞 Películas de CUBAS TV: biblioteca de videos de tu laptop, lista de emisión y lanzamiento a una hora.
   Funciona como la radio: abres una carpeta, agregas películas a la lista y salen al aire en la ventana de
   transmisión a pantalla completa. Al terminar una, entra sola la siguiente. Usa la API de consola.js. */
(() => {
'use strict';
const C=window.CONSOLA;if(!C||!document.getElementById('p-cine'))return;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=C.esc,S=C.S;
const VID=/\.(mp4|m4v|webm|mov|mkv|ogv)$/i;
const limaT=new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const nowS=()=>limaT.format(new Date());
const toS=h=>{const [a,b,c]=String(h).split(':').map(Number);return (a||0)*3600+(b||0)*60+(c||0);};
const hms=x=>{x=Math.max(0,Math.round(x||0));const h=x/3600|0,m=(x%3600)/60|0,s=x%60;return (h?h+':':'')+String(m).padStart(h?2:1,'0')+':'+String(s).padStart(2,'0');};
const clk=x=>{x=((Math.round(x)%86400)+86400)%86400;return [x/3600|0,(x%3600)/60|0,x%60].map(v=>String(v).padStart(2,'0')).join(':');};
const nice=n=>n.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').replace(/\s+/g,' ').trim();

/* ---------- Guardado de la carpeta (igual que la música) ---------- */
const idb=()=>new Promise((ok,ko)=>{const r=indexedDB.open('aldea-consola',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);});
async function kv(k,v){const db=await idb();return new Promise((ok,ko)=>{const t=db.transaction('kv',v===undefined?'readonly':'readwrite'),st=t.objectStore('kv');const r=v===undefined?st.get(k):st.put(v,k);r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);});}

/* ---------- Estado ---------- */
const LIB=[];            // {id,t,dir,f?,h?,dur}
let dirH=null,dirName='',seq=0;
const O=(()=>{try{return JSON.parse(C.LS('cine-o'))}catch{return null}})()||{next:true,back:true,cinta:true,logo:true,vol:90,at:'',atOn:false,atDay:''};
const save=()=>C.LS('cine-o',JSON.stringify(O));
const Q=[];               // ids de LIB, en orden
let sel=-1,cur=-1,st={cur:0,dur:0,paused:true,seen:0},onAir=false,pausa=false;
const lib=id=>LIB.find(x=>x.id===id);

/* ---------- Leer carpetas y archivos ---------- */
async function scan(h,path){for await(const [n,e] of h.entries()){if(e.kind==='directory')await scan(e,path?path+'/'+n:n);else if(VID.test(n))LIB.push({id:'p'+(++seq),t:nice(n),file:n,dir:path||dirName,h:e,dur:0});}}
async function openDir(h){dirH=h;dirName=h.name||'Películas';for(let i=LIB.length-1;i>=0;i--)if(LIB[i].h)LIB.splice(i,1);
  try{await scan(h,'');}catch{msg('⚠️ No se pudo leer la carpeta. Vuelve a elegirla.');}
  LIB.sort((a,b)=>(a.dir+'/'+a.t).localeCompare(b.dir+'/'+b.t,'es',{numeric:true}));$('#cnAgain').hidden=true;
  msg(`📂 «${dirName}»: ${LIB.filter(x=>x.h).length} películas o videos.`);tree();probe();}
$('#cnDir').addEventListener('click',async()=>{if(!window.showDirectoryPicker){$('#cnFiles').click();return;}
  try{const h=await showDirectoryPicker({id:'aldea-peliculas',mode:'read'});await kv('dirPeli',h).catch(()=>{});await openDir(h);}catch{}});
(async()=>{try{const h=await kv('dirPeli');if(!h)return;const b=$('#cnAgain');b.hidden=false;b.textContent=`📂 Volver a abrir «${h.name}»`;
  b.onclick=async()=>{try{if((await h.requestPermission?.({mode:'read'}))==='granted')openDir(h);}catch{}};}catch{}})();
$('#cnAdd').addEventListener('click',()=>$('#cnFiles').click());
$('#cnFiles').addEventListener('change',e=>{const fs=[...e.target.files].filter(f=>VID.test(f.name)||f.type.startsWith('video'));
  fs.forEach(f=>LIB.push({id:'p'+(++seq),t:nice(f.name),file:f.name,dir:'Agregadas',f,dur:0}));e.target.value='';
  msg(`➕ ${fs.length} video${fs.length===1?'':'s'} agregado${fs.length===1?'':'s'} a la biblioteca.`);tree();probe();});
async function fileOf(x){if(x.f)return x.f;try{return await x.h.getFile();}catch{return null;}}

/* Duración de cada video (se lee en segundo plano, uno por uno) */
let probing=false;
async function probe(){if(probing)return;probing=true;const v=document.createElement('video');v.preload='metadata';v.muted=true;
  for(const x of LIB){if(x.dur)continue;const f=await fileOf(x);if(!f)continue;const u=URL.createObjectURL(f);
    x.dur=await new Promise(ok=>{const t=setTimeout(()=>ok(0),8000);v.onloadedmetadata=()=>{clearTimeout(t);ok(Number.isFinite(v.duration)?v.duration:0);};v.onerror=()=>{clearTimeout(t);x.bad=true;ok(0);};v.src=u;});
    URL.revokeObjectURL(u);if(Q.includes(x.id))list();}
  v.removeAttribute('src');probing=false;tree();list();}

/* ---------- Explorador ---------- */
function tree(){const q=$('#cnQ').value.trim().toLowerCase(),box=$('#cnTree');
  const it=LIB.filter(x=>!q||x.t.toLowerCase().includes(q)||x.dir.toLowerCase().includes(q));
  if(!LIB.length){box.innerHTML='<p class="empty">Toca <b>📂 Abrir carpeta</b> para cargar la carpeta donde guardas tus películas, o <b>➕ Añadir videos</b> para elegir archivos sueltos.</p>';return;}
  const g={};it.forEach(x=>(g[x.dir]=g[x.dir]||[]).push(x));
  box.innerHTML=Object.keys(g).map(d=>`<details open data-d="${esc(d)}"><summary>📁 <span>${esc(d)}</span><button type="button" class="addall" data-all="${g[d].map(x=>x.id).join(',')}" title="Agrega todos los videos de esta carpeta a la lista">＋ Todo</button><small>${g[d].length}</small></summary><div class="kids">`+
    g[d].map(x=>`<div class="f${x.bad?' bad':''}" data-id="${x.id}" title="${esc(x.file)}${x.bad?' · formato no compatible':''}"><span>🎞 ${esc(x.t)}</span><small>${x.dur?hms(x.dur):x.bad?'⚠️':'…'}</small><button type="button" data-add="${x.id}" title="Agregar a la lista">＋</button></div>`).join('')+'</div></details>').join('')||'<p class="empty">Sin resultados.</p>';}
$('#cnQ').addEventListener('input',tree);
$('#cnTree').addEventListener('click',e=>{const a=e.target.closest('[data-all]');if(a){e.preventDefault();const ids=a.dataset.all.split(',');ids.forEach(id=>Q.push(id));a.textContent='✅ Agregadas';setTimeout(tree,1200);msg(`＋ ${ids.length} videos a la lista.`);list();return;}
  const b=e.target.closest('[data-add]');if(b){Q.push(b.dataset.add);msg('＋ «'+lib(b.dataset.add).t+'» a la lista.');list();}});
$('#cnTree').addEventListener('dblclick',e=>{const f=e.target.closest('.f[data-id]');if(f){Q.push(f.dataset.id);list();}});

/* ---------- Lista de emisión ---------- */
function starts(){const base=O.atOn&&O.at&&cur<0?toS(O.at):toS(nowS())-(cur>=0?st.cur:0);let t=cur>=0?base:base;const r=[];
  Q.forEach((id,i)=>{if(i<Math.max(cur,0)){r.push(null);return;}r.push(t);t+=lib(id)?.dur||0;});return r;}
function list(){const tb=$('#cnRows'),s=starts();
  $('#cnEmpty').hidden=Q.length>0;
  tb.innerHTML=Q.map((id,i)=>{const x=lib(id)||{t:'(no encontrado)',dur:0};const cls=[i===cur?'air':'',i===sel?'sel':'',i===cur+1&&cur>=0?'nx':''].join(' ');
    return `<tr class="${cls}" data-i="${i}"><td class="o">${i+1}</td><td><span class="tt">${esc(x.t)}</span>${i===cur?'<span class="onb">AL AIRE</span>':i===(cur<0?0:cur+1)?'<span class="sig">SIGUE</span>':''}</td><td class="h">${s[i]==null?'—':clk(s[i]).slice(0,5)}</td><td class="d">${x.dur?hms(x.dur):'…'}</td></tr>`;}).join('');
  const tot=Q.reduce((a,id)=>a+(lib(id)?.dur||0),0);$('#cnTot').textContent=`${Q.length} video${Q.length===1?'':'s'} · Duración total ${hms(tot)}`;nxt();}
$('#cnRows').addEventListener('click',e=>{const r=e.target.closest('tr[data-i]');if(!r)return;sel=+r.dataset.i;list();});
$('#cnRows').addEventListener('dblclick',e=>{const r=e.target.closest('tr[data-i]');if(r)play(+r.dataset.i);});
const mv=d=>{if(sel<0||sel+d<0||sel+d>=Q.length)return;[Q[sel],Q[sel+d]]=[Q[sel+d],Q[sel]];if(cur===sel)cur+=d;else if(cur===sel+d)cur-=d;sel+=d;list();};
$('#cnUp').addEventListener('click',()=>mv(-1));$('#cnDown').addEventListener('click',()=>mv(1));
$('#cnDel').addEventListener('click',()=>{if(sel<0||sel===cur)return;Q.splice(sel,1);if(cur>sel)cur--;sel=Math.min(sel,Q.length-1);list();});
$('#cnClr').addEventListener('click',()=>{if(onAir){Q.splice(0,Q.length,Q[cur]);cur=0;}else{Q.length=0;cur=-1;}sel=-1;list();});

/* ---------- Al aire ---------- */
function msg(t,bad){const m=$('#cnMsg');m.textContent=t;m.classList.toggle('bad',!!bad);}
async function play(i){const id=Q[i],x=lib(id);if(!x)return;
  if(!C.tvOk()){msg('⚠️ Abre la ventana de transmisión: las películas se ven ahí, a pantalla completa.',true);$('#cnTv').hidden=false;return;}
  const f=await fileOf(x);if(!f){msg('⚠️ No se pudo abrir «'+x.t+'». Vuelve a abrir la carpeta.',true);return;}
  cur=i;sel=-1;onAir=true;pausa=false;st={cur:0,dur:x.dur||0,paused:false,seen:Date.now()};
  C.cmdTV('dj-pause');C.cmdTV('media-file',{file:f,kind:'video'});
  C.cmdTV('media-ctl',{play:true,vol:O.vol,mute:false,loop:false,movie:true});
  S.control=true;S.lay='multi';S.esc='m';S.sw=false;C.paint();C.hola();
  if(O.cinta)C.cmdTV('ov',{k:'cinta',on:false});if(O.logo)C.cmdTV('ov',{k:'logo',on:true});
  msg('🎞 Al aire: «'+x.t+'»');log('Película al aire: '+x.t);list();air();}
function stop(back){if(!onAir)return;const x=lib(Q[cur]);onAir=false;pausa=false;
  C.cmdTV('media-ctl',{play:false,movie:false});C.cmdTV('media-clear');
  if(O.cinta)C.cmdTV('ov',{k:'cinta',on:true});if(O.logo)C.cmdTV('ov',{k:'logo',on:false});
  if(back){S.control=false;S.lay='';S.sw=false;C.paint();C.hola();msg('↩ Fin de la lista: vuelve la programación del canal.');}
  else msg('⏹ Película terminada'+(x?': «'+x.t+'»':'')+'.');
  log('Fin de película'+(x?': '+x.t:''));cur=-1;list();air();}
function fin(){const n=cur+1;if(O.next&&n<Q.length){play(n);return;}stop(O.back);}
$('#cnPlay').addEventListener('click',()=>{if(onAir){pausa=!pausa;C.cmdTV('media-ctl',{play:!pausa,movie:true});air();return;}play(sel>=0?sel:0);});
$('#cnStop').addEventListener('click',()=>stop(O.back));
$('#cnNext').addEventListener('click',()=>{if(onAir&&cur+1<Q.length)play(cur+1);else if(!onAir&&Q.length)play(sel>=0?sel:0);});
$('#cnRe').addEventListener('click',()=>{if(onAir)C.cmdTV('media-ctl',{restart:true,play:true,movie:true});});
$('#cnBack').addEventListener('click',()=>{if(onAir)C.cmdTV('media-ctl',{seek:Math.max(0,st.cur-30),movie:true});});
$('#cnFwd').addEventListener('click',()=>{if(onAir)C.cmdTV('media-ctl',{seek:st.cur+30,movie:true});});
$('#cnBar').addEventListener('click',e=>{if(!onAir||!st.dur)return;const r=e.currentTarget.getBoundingClientRect();C.cmdTV('media-ctl',{seek:(e.clientX-r.left)/r.width*st.dur,movie:true});});
$('#cnVol').addEventListener('input',e=>{O.vol=+e.target.value;save();$('#cnVolT').textContent=O.vol+'%';if(onAir)C.cmdTV('media-ctl',{vol:O.vol,movie:true});});
$('#cnTv').addEventListener('click',()=>$('#openTv')?.click());
for(const [k,id] of [['next','cnONext'],['back','cnOBack'],['cinta','cnOCinta'],['logo','cnOLogo']]){const el=$('#'+id);el.checked=!!O[k];el.addEventListener('change',()=>{O[k]=el.checked;save();});}
$('#cnVol').value=O.vol;$('#cnVolT').textContent=O.vol+'%';

document.addEventListener('consola-media',e=>{const d=e.detail;if(!onAir)return;
  if(d.t==='media'){st={cur:d.cur,dur:d.dur||st.dur,paused:d.paused,seen:Date.now()};const x=lib(Q[cur]);if(x&&d.dur&&!x.dur){x.dur=d.dur;list();}air();}
  else if(d.t==='media-fin')fin();
  else if(d.t==='media-err'){msg('⚠️ La transmisión no pudo reproducir «'+(lib(Q[cur])?.t||'')+'»: el formato no es compatible. Usa MP4 (H.264) o WebM.',true);const x=lib(Q[cur]);if(x)x.bad=true;fin();}});

function air(){const x=onAir?lib(Q[cur]):null;$('#cnK').textContent=onAir?(pausa||st.paused?'⏸ EN PAUSA':'▶ AL AIRE'):'⏹ SIN PELÍCULA';$('#cnK').classList.toggle('red',onAir&&!pausa);
  $('#cnT').textContent=x?x.t:'—';$('#cnSub').textContent=x?(x.dir+' · '+x.file):'Abre tu carpeta de películas, agrégalas a la lista y toca «▶ Emitir».';
  const dur=st.dur||x?.dur||0,p=dur?Math.min(1,st.cur/dur):0;$('#cnFill').style.width=(onAir?p*100:0)+'%';
  $('#cnEl').textContent=onAir?hms(st.cur):'0:00';$('#cnDur').textContent=dur&&onAir?hms(dur):'0:00';
  $('#cnLeft').textContent=onAir&&dur?hms(dur-st.cur):'--:--';$('#cnEnd').textContent=onAir&&dur?clk(toS(nowS())+(dur-st.cur)):'--:--:--';
  $('#cnPlay').innerHTML=onAir?(pausa?'<i>▶</i><span>Seguir</span>':'<i>⏸</i><span>Pausa</span>'):'<i>▶</i><span>Emitir</span>';
  $('#cnTv').hidden=C.tvOk();}
function nxt(){const n=onAir?cur+1:(sel>=0?sel:0),x=lib(Q[n]);$('#cnNxT').textContent=x?x.t:'—';
  $('#cnNxS').textContent=x?(x.dur?hms(x.dur):'Leyendo duración…'):onAir?'Es la última de la lista':'La lista está vacía';}

/* ---------- Programar la lista a una hora ---------- */
const hoy=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima'}).format(new Date());
function atPaint(){$('#cnAt').value=O.at||'';$('#cnAtOn').textContent=O.atOn?'✖ Cancelar':'⏰ Programar';$('#cnAtOn').classList.toggle('acc',!O.atOn);
  $('#cnAtTxt').textContent=O.atOn&&O.at?`La lista empieza sola hoy a las ${O.at} (hora de Lima). Deja esta consola y la ventana de transmisión abiertas, con la carpeta cargada.`:'Elige una hora y la lista sale al aire sola, con esta consola abierta.';list();}
$('#cnAtOn').addEventListener('click',()=>{if(O.atOn){O.atOn=false;}else{const v=$('#cnAt').value;if(!v){msg('⚠️ Elige primero la hora.',true);return;}if(!Q.length){msg('⚠️ Agrega películas a la lista antes de programarla.',true);return;}O.at=v;O.atOn=true;O.atDay=hoy();log('Películas programadas a las '+v);}save();atPaint();});
setInterval(()=>{if(onAir&&!pausa&&!st.paused&&Date.now()-st.seen<4000)air();
  if(O.atOn&&O.at&&!onAir){const n=toS(nowS()),t=toS(O.at);if(O.atDay!==hoy()){O.atOn=false;save();atPaint();return;}
    if(n>=t&&n-t<120){O.atOn=false;save();atPaint();if(Q.length)play(0);else msg('⚠️ Era la hora de las películas, pero la lista está vacía.',true);}}},1000);
function log(t){C.log?.('🎞 '+t);}

addEventListener('keydown',e=>{if($('#p-cine').hidden||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(e.key==='Delete')$('#cnDel').click();});
tree();list();air();atPaint();
})();
