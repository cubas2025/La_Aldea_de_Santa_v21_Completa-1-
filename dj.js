/* 🎚 Mesa DJ de CUBAS TV: dos decks (A y B), ecualizador de 3 bandas, volumen de canal, crossfader, CUE por audífonos,
   tempo, SYNC, bucles y detección de BPM. La mezcla sale por esta ventana (OBS la capta con «Audio del escritorio»);
   mientras suena, la ventana de transmisión calla su propia música (BroadcastChannel «aldea-conductor», orden dj-ext).
   «Nunca en silencio» carga y mezcla la siguiente antes de que acabe la que suena. La mezcla también puede salir por la
   ventana de transmisión (RTC entre ventanas, orden djrtc): hace falta cuando la radio con video comparte solo esa pestaña. */
(() => {
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mmss=x=>{x=Math.max(0,Math.floor(x||0));return String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');};
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem('aldea-dj-'+k);localStorage.setItem('aldea-dj-'+k,v);}catch{}return null;};
const msg=t=>{$('#msg').textContent=t;};
const AUD=/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|webm)$/i;

/* ---------- Biblioteca ---------- */
const LIB=[];   // {t, src?, file?, h?, origen, bpm?, dur?}
(()=>{const L=window.ALDEA_LIVE||{},seen=new Set();for(const [o,arr] of [['Laponia',L.laponiaMusica||[]],['Música navideña',L.musica||[]]])for(const x of arr)if(x?.src&&!seen.has(x.src)){seen.add(x.src);LIB.push({t:x.title||x.src,src:x.src,origen:o});}})();
let libKey='';
const COLA=[],HIST=[];let dragX=null,nId=0;const idOf=x=>x.id||(x.id='p'+(++nId)),byId=id=>LIB.find(x=>x.id===id);
function libList(){const q=$('#q').value.trim().toLowerCase();const k=q+LIB.length+LIB.map(x=>(x.bpm||0)+(x.dur||0)).join();if(k===libKey)return;libKey=k;
  $('#lib').innerHTML=LIB.map(x=>q&&!x.t.toLowerCase().includes(q)?'':`<tr draggable="true" data-i="${idOf(x)}"><td>${esc(x.t)}</td><td class="src">${esc(x.origen)}</td><td class="m">${x.bpm?x.bpm.toFixed(1):'—'}</td><td class="m">${x.dur?mmss(x.dur):'—'}</td><td class="x"><button type="button" class="la" data-load="A${x.id}" aria-label="Cargar en el deck A">A</button> <button type="button" class="lbB" data-load="B${x.id}" aria-label="Cargar en el deck B">B</button> <button type="button" data-cola="${x.id}" title="Agregar a la cola" aria-label="Agregar a la cola">＋</button></td></tr>`).join('')||'<tr><td colspan="5" class="src">Sin resultados.</td></tr>';}
$('#q').addEventListener('input',libList);
$('#addF').addEventListener('click',()=>$('#files').click());
$('#files').addEventListener('change',e=>{let n=0;for(const f of e.target.files)if(AUD.test(f.name)||/^audio\//.test(f.type)){LIB.unshift({t:f.name.replace(/\.[^.]+$/,'').replace(/_+/g,' '),file:f,origen:'Laptop'});n++;}e.target.value='';libKey='';libList();if(n)msg(`💻 ${n} ${n===1?'canción agregada':'canciones agregadas'} a la biblioteca.`);});
async function scan(dir,pre,out){for await(const [n,h] of dir.entries()){if(h.kind==='directory')await scan(h,pre+' / '+n,out);else if(AUD.test(n))out.push({t:n.replace(/\.[^.]+$/,'').replace(/_+/g,' '),h,origen:pre});}}
$('#dir').addEventListener('click',async()=>{if(!window.showDirectoryPicker){$('#files').click();return;}try{const h=await showDirectoryPicker({id:'aldea-musica',mode:'read'});const out=[];msg('⏳ Leyendo la carpeta…');await scan(h,h.name,out);LIB.unshift(...out);libKey='';libList();msg(`📂 «${h.name}»: ${out.length} canciones en la biblioteca.`);}catch(e){if(e?.name!=='AbortError')msg('⚠️ No pude leer la carpeta: '+(e.message||e.name));}});
document.addEventListener('dragstart',e=>{const r=e.target.closest?.('#lib tr[data-i]');if(r){dragX=byId(r.dataset.i);e.dataTransfer.setData('text/plain','lib:'+r.dataset.i);e.dataTransfer.effectAllowed='copy';}});
for(const d of ['A','B']){const el=$('#deck'+d);
  el.addEventListener('dragover',e=>{e.preventDefault();el.classList.add('drag');});el.addEventListener('dragleave',()=>el.classList.remove('drag'));
  el.addEventListener('drop',async e=>{e.preventDefault();el.classList.remove('drag');const v=e.dataTransfer.getData('text/plain')||'';
    if(v.startsWith('lib:'))return loadDeck(d,byId(v.slice(4))||dragX);const f=[...(e.dataTransfer.files||[])].find(f=>AUD.test(f.name));if(f){const x={t:f.name.replace(/\.[^.]+$/,''),file:f,origen:'Laptop'};LIB.unshift(x);libKey='';libList();loadDeck(d,x);}});}
document.addEventListener('click',e=>{const b=e.target.closest('[data-load]');if(b){loadDeck(b.dataset.load[0],byId(b.dataset.load.slice(1)));return;}
  const c=e.target.closest('[data-cola]');if(c){const x=byId(c.dataset.cola);if(x){COLA.push(x);colaPaint();msg(`➕ «${x.t}» queda en la cola (puesto ${COLA.length}).`);}return;}
  const q=e.target.closest('[data-quita]');if(q){COLA.splice(+q.dataset.quita,1);colaPaint();}});
function colaPaint(){$('#cola').innerHTML=COLA.map((x,i)=>`<li><b>${i+1}</b> ${esc(x.t)} <button type="button" data-quita="${i}" aria-label="Quitar de la cola">✕</button></li>`).join('')||'<li class="src">La cola está vacía: se elige una canción parecida de tu biblioteca.</li>';}

/* ---------- Motor de audio ---------- */
let ctx=null,duckG,salG,outBus,directG,rtcDest,master,masterVol,splitL,anL,anR,cueBus,hpMaster,hpDest,hpEl;
const D={};
function mkDeck(id){
  const el=new Audio();el.preload='auto';el.crossOrigin='anonymous';el.preservesPitch=false;
  const src=ctx.createMediaElementSource(el);
  const lo=ctx.createBiquadFilter();lo.type='lowshelf';lo.frequency.value=220;
  const mid=ctx.createBiquadFilter();mid.type='peaking';mid.frequency.value=1000;mid.Q.value=.8;
  const hi=ctx.createBiquadFilter();hi.type='highshelf';hi.frequency.value=3800;
  const ch=ctx.createGain(),xf=ctx.createGain(),cue=ctx.createGain(),an=ctx.createAnalyser();an.fftSize=1024;
  const tr=ctx.createGain(),xlo=ctx.createBiquadFilter();xlo.type='lowshelf';xlo.frequency.value=220;   // volumen parejo entre canciones · cambio de graves en la mezcla automática
  src.connect(tr);tr.connect(lo);lo.connect(mid);mid.connect(hi);hi.connect(xlo);xlo.connect(ch);ch.connect(an);ch.connect(xf);xf.connect(master);ch.connect(cue);cue.connect(cueBus);
  const k={id,el,tr,xlo,tok:0,inT:0,outT:0,done:true,largo:false,x:null,lo,mid,hi,ch,xf,cue,an,title:'',bpm:0,beat0:0,cueAt:0,loop:null,tempo:0,kl:false,peaks:null,ang:0,nudge:0,lib:-1,ready:false};
  el.addEventListener('ended',()=>{k.done=true;paint(k);});el.addEventListener('error',()=>{if(!el.getAttribute('src'))return;k.done=true;k.ready=false;msg(`⚠️ El deck ${id} no pudo seguir con «${k.title}».`);paint(k);});el.addEventListener('play',()=>paint(k));el.addEventListener('pause',()=>paint(k));
  return k;}
async function start(){
  if(ctx){if(ctx.state!=='running')await ctx.resume();return;}
  ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'balanced'});   // un poco más de reserva: sin chasquidos aunque la PC esté ocupada con OBS
  master=ctx.createGain();masterVol=ctx.createGain();master.connect(masterVol);
  duckG=ctx.createGain();salG=ctx.createGain();outBus=ctx.createGain();outBus.gain.value=.82;directG=ctx.createGain();rtcDest=ctx.createMediaStreamDestination();
  const lim=ctx.createDynamicsCompressor();lim.threshold.value=-3;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.002;lim.release.value=.15;   // limitador: dos canciones a la vez no distorsionan
  masterVol.connect(duckG);duckG.connect(salG);salG.connect(lim);lim.connect(outBus);outBus.connect(directG);directG.connect(ctx.destination);outBus.connect(rtcDest);
  ctx.addEventListener('statechange',()=>{if(ctx.state!=='running'&&ctx.state!=='closed')ctx.resume().catch(()=>{});});
  splitL=ctx.createChannelSplitter(2);outBus.connect(splitL);anL=ctx.createAnalyser();anR=ctx.createAnalyser();anL.fftSize=anR.fftSize=1024;splitL.connect(anL,0);splitL.connect(anR,1);
  cueBus=ctx.createGain();hpMaster=ctx.createGain();hpDest=ctx.createMediaStreamDestination();cueBus.connect(hpDest);masterVol.connect(hpMaster);hpMaster.connect(hpDest);
  hpEl=new Audio();hpEl.srcObject=hpDest.stream;
  D.A=mkDeck('A');D.B=mkDeck('B');
  for(const k of ['A','B'])for(const b of ['lo','mid','hi'])setEq(k,b,+(LS(`eq-${k}-${b}`)||0),true);
  mixAll();await devices();await applyOuts();
  $('#start').textContent='✅ Mesa encendida';$('#start').disabled=true;
  if(ctx.state!=='running')await ctx.resume();loop();
}
$('#start').addEventListener('click',start);
document.addEventListener('pointerdown',()=>{if(!ctx)start();},{once:true});

/* Salidas: master (público) y audífonos (CUE) */
async function devices(){try{const ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audiooutput'&&d.deviceId!=='default');
  const fill=(sel,def,key)=>{const v=sel.value||LS(key)||'';sel.innerHTML=`<option value="">${def}</option>`+ds.map((d,i)=>`<option value="${esc(d.deviceId)}">${esc(d.label||'Salida '+(i+1))}</option>`).join('');if([...sel.options].some(o=>o.value===v))sel.value=v;};
  fill($('#outMaster'),'Salida predeterminada de la PC (la que capta OBS)','outM');fill($('#outHp'),'— elige tus audífonos —','outH');}catch{}}
async function applyOuts(){if(!ctx)return;
  const m=$('#outMaster').value;if(ctx.setSinkId){try{await ctx.setSinkId(m||'');}catch{try{await ctx.setSinkId('');}catch{}msg('⚠️ Esa salida para el público ya no está: uso la predeterminada de la PC.');}}
  const h=$('#outHp').value;if(h&&hpEl.setSinkId){try{await hpEl.setSinkId(h);hpEl.play().catch(()=>{});}catch(e){msg('⚠️ No pude usar esa salida de audífonos: '+(e.message||e.name));}}else{hpEl.pause();}}
$('#outMaster').addEventListener('change',e=>{LS('outM',e.target.value);applyOuts();});
$('#outHp').addEventListener('change',e=>{LS('outH',e.target.value);applyOuts();});
navigator.mediaDevices?.addEventListener?.('devicechange',async()=>{await devices();applyOuts();});
if(!HTMLMediaElement.prototype.setSinkId)$('#outHp').disabled=true;

/* ---------- Cargar pista + BPM ---------- */
async function trackBlob(x){if(x.src)return{url:x.src,buf:()=>fetch(x.src).then(r=>r.arrayBuffer())};const f=x.file||await x.h.getFile();x.file=f;const url=URL.createObjectURL(f);return{url,buf:()=>f.arrayBuffer(),own:true};}
/* Carga una pista. Nunca toca el deck que el público está oyendo. */
async function loadDeck(d,x){await start();if(!x)return false;const k=D[d];
  if(!k.el.paused&&audible(k)>.03){msg(`🔒 El deck ${d} está al aire: carga «${x.t}» en el otro deck, o agrégala a la cola con ＋.`);return false;}
  const tok=++k.tok;
  try{const T=await trackBlob(x);if(tok!==k.tok){if(T.own)URL.revokeObjectURL(T.url);return false;}
    k.el.pause();if(k.own)URL.revokeObjectURL(k.url);k.own=!!T.own;k.url=T.url;Object.assign(k,{x,title:x.t,cueAt:0,loop:null,peaks:x.peaks||null,bpm:x.bpm||0,beat0:x.beat0||0,ready:false,done:false,largo:false,inT:0,outT:0,back:false});
    k.xlo.gain.value=0;k.tr.gain.value=x.tr||1;k.el.src=T.url;setTempo(k,0);
    $('#em'+d).hidden=true;msg(`⏳ Cargando «${x.t}»…`);
    await new Promise((ok,ko)=>{const t=setTimeout(()=>ko(new Error('tardó demasiado en abrir')),15000),fin=f=>()=>{clearTimeout(t);k.el.removeEventListener('loadedmetadata',a);k.el.removeEventListener('error',b);f();},a=fin(ok),b=fin(()=>ko(new Error('formato no compatible')));k.el.addEventListener('loadedmetadata',a);k.el.addEventListener('error',b);});
    if(tok!==k.tok)return false;
    x.dur=k.el.duration;k.outT=x.dur;k.ready=true;paint(k);
  }catch(e){if(tok!==k.tok)return false;k.ready=false;k.done=true;x.mala=true;paint(k);msg(`⚠️ No pude cargar «${x.t}»: ${e.message||e.name}. Prueba con MP3 o M4A.`);return false;}
  analiza(k,x,tok);return true;}
/* Forma de onda, BPM, volumen parejo y silencios del inicio y del final. Ya se puede reproducir mientras analiza. */
async function analiza(k,x,tok){
  const pon=()=>{if(tok!==k.tok)return;Object.assign(k,{peaks:x.peaks,bpm:x.bpm,beat0:x.beat0,inT:x.inT,outT:x.outT});k.tr.gain.setTargetAtTime(x.tr,ctx.currentTime,.4);libKey='';libList();paint(k);
    msg(`✅ «${x.t}» en el deck ${k.id}: ${x.bpm?x.bpm.toFixed(1)+' BPM':'sin BPM claro'} · ${mmss(x.dur)}.`);};
  if(x.peaks)return pon();
  if(x.dur>900||(x.file?.size||0)>150e6){k.largo=true;paint(k);msg(`✅ «${x.t}» lista. Es muy larga para dibujar la onda y medir el BPM, pero suena normal.`);return;}
  try{msg(`⏳ Analizando «${x.t}» (ya puedes reproducirla)…`);const ab=x.src?await fetch(x.src).then(r=>r.arrayBuffer()):await x.file.arrayBuffer();
    const dec=await new OfflineAudioContext(1,1,22050).decodeAudioData(ab);if(dec.duration<x.dur-5)throw new Error('incompleta');const r=await bpmOf(dec),n=nivel(dec);
    Object.assign(x,{peaks:peaksOf(dec),bpm:r.bpm,beat0:r.beat0},n);pon();
  }catch{if(tok===k.tok){k.largo=true;msg(`✅ «${x.t}» lista (no se pudo medir el BPM).`);paint(k);}}}
function nivel(buf){const c=buf.getChannelData(0),st=Math.floor(buf.sampleRate*.1),v=[];for(let i=0;i+st<=c.length;i+=st){let s=0,n=0;for(let j=i;j<i+st;j+=4){s+=c[j]*c[j];n++;}v.push(Math.sqrt(s/n));}
  if(!v.length)return{tr:1,inT:0,outT:buf.duration};const o=[...v].sort((a,b)=>a-b),f=o[Math.floor(o.length*.8)]||.16,u=f*.06;let a=v.findIndex(x=>x>u),b=v.length-1;while(b>0&&v[b]<=u)b--;if(a<0)a=0;
  return{tr:Math.max(.4,Math.min(1.8,.16/f)),inT:Math.max(0,a*.1-.1),outT:Math.min(buf.duration,(b+1)*.1+.2)};}
function peaksOf(buf){const c=buf.getChannelData(0),N=600,st=Math.floor(c.length/N),out=new Float32Array(N);let mx=0;
  for(let i=0;i<N;i++){let m=0;for(let j=i*st;j<(i+1)*st;j+=8){const v=Math.abs(c[j]);if(v>m)m=v;}out[i]=m;if(m>mx)mx=m;}for(let i=0;i<N;i++)out[i]/=mx||1;return out;}
/* BPM: envolvente de graves (filtro paso bajo, sin conexión) + autocorrelación entre 70 y 180 BPM */
async function bpmOf(buf){try{
  const sr=11025,len=Math.min(buf.duration,150),off0=Math.max(0,Math.min(buf.duration-len,buf.duration*.25));
  const off=new OfflineAudioContext(1,Math.ceil(len*sr),sr),s=off.createBufferSource();s.buffer=buf;const lp=off.createBiquadFilter();lp.type='lowpass';lp.frequency.value=160;s.connect(lp);lp.connect(off.destination);s.start(0,off0,len);
  const r=await off.startRendering(),x=r.getChannelData(0),H=256,fps=sr/H,n=Math.floor(x.length/H),env=new Float32Array(n),on=new Float32Array(n);
  for(let i=0;i<n;i++){let e=0;for(let j=i*H;j<(i+1)*H;j++)e+=x[j]*x[j];env[i]=Math.sqrt(e/H);}
  for(let i=1;i<n;i++)on[i]=Math.max(0,env[i]-env[i-1]);
  let best=0,bl=0;const sc=[];for(let bpm=70;bpm<=180;bpm+=.5){const lag=60/bpm*fps;let a=0;const L=Math.floor(lag);const fr=lag-L;for(let i=0;i+L+1<n;i++)a+=on[i]*(on[i+L]*(1-fr)+on[i+L+1]*fr);sc.push([bpm,a]);if(a>best){best=a;bl=bpm;}}
  if(!best)return{bpm:0,beat0:0};
  let bpm=bl;while(bpm<85)bpm*=2;while(bpm>170)bpm/=2;
  const per=60/bpm*fps;let bp=0,bph=0;for(let p=0;p<per;p+=.5){let a=0;for(let t=p;t<n;t+=per)a+=on[Math.round(t)]||0;if(a>bph){bph=a;bp=p;}}
  const beat0=((off0+bp/fps)%(60/bpm));
  return{bpm:Math.round(bpm*10)/10,beat0};}catch{return{bpm:0,beat0:0};}}

/* ---------- Mezcla ---------- */
const audible=k=>k.ch.gain.value*k.xf.gain.value;
function mixAll(){if(!ctx)return;const t=ctx.currentTime,x=+$('#xf').value/100;
  const gA=Math.cos(x*Math.PI/2),gB=Math.cos((1-x)*Math.PI/2);
  D.A.xf.gain.setTargetAtTime(gA,t,.015);D.B.xf.gain.setTargetAtTime(gB,t,.015);
  for(const d of ['A','B']){const v=+$('#vol'+d).value/100;D[d].ch.gain.setTargetAtTime(v*v,t,.015);}
  masterVol.gain.setTargetAtTime(Math.pow(+$('#mvol').value/100,1.6),t,.02);
  const hm=+$('#hmix').value/100;cueBus.gain.setTargetAtTime(1-hm,t,.02);hpMaster.gain.setTargetAtTime(hm,t,.02);
  D.A.cue.gain.setTargetAtTime($('#cueA').classList.contains('on')?1:0,t,.02);D.B.cue.gain.setTargetAtTime($('#cueB').classList.contains('on')?1:0,t,.02);
  $('#xfT').textContent=x<.08?'A':x>.92?'B':`A ${Math.round((1-x)*100)} · B ${Math.round(x*100)}`;
  const z=x<.08?0:x>.92?2:1;$$('.pz').forEach((p,i)=>p.classList.toggle('on',i===z));
  for(const d of ['A','B'])paintOut(D[d]);}
for(const id of ['#xf','#volA','#volB','#mvol','#hmix'])$(id).addEventListener('input',mixAll);
for(const d of ['A','B'])$('#cue'+d).addEventListener('click',e=>{const b=e.currentTarget;b.classList.toggle('on');b.setAttribute('aria-pressed',b.classList.contains('on'));mixAll();});
$$('[data-xf]').forEach(b=>b.addEventListener('click',()=>xfTo(+b.dataset.xf)));
function xfTo(v){mixStop();$('#xf').value=v;mixAll();}
$('#xf').addEventListener('pointerdown',()=>mixStop());
$('[data-xfauto]').addEventListener('click',async()=>{await start();const c=alAire();if(MIX)return;if(!c){msg('Primero pon una pista al aire y luego toca «Mezcla auto».');return;}
  const o=otro(c);if(!lista(o)&&o.el.paused&&!await cargaSig(o))return;mezclar(c,mixSeg());});

/* ---------- 🛟 Nunca en silencio: mezcla automática ---------- */
let MIX=null,cargando=false;
const otro=k=>D[k.id==='A'?'B':'A'],lista=k=>!!k.x&&k.ready&&!k.done,mixSeg=()=>+$('#mixS').value||8;
const alAire=()=>['A','B'].map(d=>D[d]).filter(k=>k&&!k.el.paused&&audible(k)>.03).sort((a,b)=>audible(b)-audible(a))[0]||null;
/* Siguiente: primero la cola; si está vacía, otra de la misma carpeta que no haya sonado hace poco, con el BPM más parecido */
function elige(c){while(COLA.length){const x=COLA.shift();colaPaint();if(!x.mala)return x;}
  const ok=LIB.filter(x=>!x.mala&&x!==c?.x),ig=ok.filter(x=>x.origen===c?.x?.origen),pool=ig.length>2?ig:ok,nv=pool.filter(x=>!HIST.slice(-Math.min(20,pool.length-1)).includes(x)),p=nv.length?nv:pool;if(!p.length)return null;
  const pr=c?.bpm?p.filter(x=>x.bpm&&Math.abs(tempoPct(x.bpm,c.bpm))<=6):[];const g=pr.length?pr:p;return g[Math.floor(Math.random()*g.length)];}
async function cargaSig(o){if(cargando)return false;cargando=true;try{for(let i=0;i<5;i++){if(!o.el.paused||lista(o))return true;const x=elige(otro(o));if(!x)break;if(await loadDeck(o.id,x))return true;}msg('⚠️ No encontré otra canción para seguir. Agrega música a la biblioteca.');return false;}finally{cargando=false;}}
const tempoPct=(b,meta)=>{let m=meta;while(m/b>1.4)m/=2;while(m/b<.7)m*=2;return (m/b-1)*100;};   // 70 y 140 BPM son el mismo pulso
/* Pone el golpe de k sobre el del otro deck */
function alinea(k,o){if(!k.bpm||!o.bpm)return;const bo=60/o.bpm,bk=60/k.bpm,po=(((o.el.currentTime-o.beat0)/bo)%1+1)%1,pk=(((k.el.currentTime-k.beat0)/bk)%1+1)%1;let dp=po-pk;if(dp>.5)dp-=1;if(dp<-.5)dp+=1;k.el.currentTime=Math.max(0,k.el.currentTime+dp*bk);}
async function mezclar(c,seg){const o=otro(c);if(MIX)return;const M=MIX={c,o,seg,t0:0,from:+$('#xf').value,to:c.id==='A'?100:0,swap:false};
  if(+$('#vol'+o.id).value<40)$('#vol'+o.id).value=85;
  if(o.el.paused){if(o.el.currentTime<.05)o.el.currentTime=o.inT;
    if(c.bpm&&o.bpm){const p=tempoPct(o.bpm,c.bpm*(1+c.tempo/100));if(Math.abs(p)<=6){setTempo(o,p);alinea(o,c);o.back=true;}}
    try{await o.el.play();}catch(e){if(MIX===M)MIX=null;o.done=true;msg('⚠️ No pude arrancar el deck '+o.id+': '+(e.message||e.name));return;}}
  if(MIX!==M)return;o.xlo.gain.setTargetAtTime(-18,ctx.currentTime,.02);M.t0=performance.now();msg(`🔀 Mezclando a «${o.title}» en ${Math.round(seg)} s.`);}
function mixStop(){if(!MIX)return;const t=ctx.currentTime;MIX.c.xlo.gain.setTargetAtTime(0,t,.1);MIX.o.xlo.gain.setTargetAtTime(0,t,.1);MIX=null;}
function mixTick(){const M=MIX;if(!M?.t0)return;const p=Math.min(1,(performance.now()-M.t0)/(M.seg*1000)),t=ctx.currentTime;
  $('#xf').value=M.from+(M.to-M.from)*p;mixAll();
  if(p>=.5&&!M.swap){M.swap=true;M.c.xlo.gain.setTargetAtTime(-18,t,.12);M.o.xlo.gain.setTargetAtTime(0,t,.12);}   // los graves pasan de una a otra: nunca dos bombos juntos
  if(p>=1){MIX=null;M.c.el.pause();M.c.done=true;M.c.xlo.gain.setTargetAtTime(0,t,.1);}}
function autoTick(){
  const c=alAire();if(c?.x&&HIST.at(-1)!==c.x)HIST.push(c.x);
  for(const d of ['A','B']){const k=D[d];if(k.back&&!MIX&&!k.el.paused&&k.tempo){const s=.0125*Math.sign(k.tempo);setTempo(k,Math.abs(k.tempo)<=.0125?0:k.tempo-s);if(!k.tempo)k.back=false;}}   // vuelve a su velocidad poco a poco
  if(!c||MIX||c.loop||!$('#auto').checked||performance.now()<relHasta){$('#autoT').textContent=$('#auto').checked?'':'Apagado: si la canción termina, vuelve la música del canal.';return;}
  const o=otro(c),fin=(c.outT||c.el.duration||0),rem=(fin-c.el.currentTime)/rate(c);if(!Number.isFinite(rem)||!fin)return;
  $('#autoT').textContent=lista(o)||!o.el.paused?`Sigue «${o.title}» en ${mmss(Math.max(0,rem-mixSeg()))}`:`Elige la siguiente en ${mmss(Math.max(0,rem-45))}`;
  if(rem<45&&!lista(o)&&o.el.paused&&!cargando)cargaSig(o);
  if(rem<=mixSeg()+.1&&(lista(o)||!o.el.paused))mezclar(c,Math.min(mixSeg(),Math.max(1.5,rem)));}
$('#auto').checked=LS('auto')!=='0';$('#auto').addEventListener('change',e=>LS('auto',e.target.checked?'1':'0'));
$('#mixS').value=LS('mixS')||'8';$('#mixS').addEventListener('change',e=>LS('mixS',e.target.value));

/* ---------- 🎙 La música baja al hablar, con las cuñas y con «fundido a negro» ---------- */
let hablo=false,hostHab=0,hostDk=.22,cunaH=0,negro=false,duckV=1,relHasta=0;
function duckTick(){const n=performance.now();let v=1;if(hablo)v=+$('#tkV').value/100;if(n<hostHab)v=Math.min(v,hostDk);if(n<cunaH)v=Math.min(v,.35);if(negro)v=0;
  if(v!==duckV){duckG.gain.setTargetAtTime(v,ctx.currentTime,v<duckV?.07:.3);duckV=v;}}
const talkSet=on=>{hablo=on;$('#talk').classList.toggle('on',on);$('#talk').setAttribute('aria-pressed',String(on));$('#talk').textContent=on?'⏹ Dejar de hablar':'🎙 Hablar encima';};
$('#talk').addEventListener('click',()=>talkSet(!hablo));$('#tkV').value=LS('tkV')||'22';$('#tkV').addEventListener('input',e=>LS('tkV',e.target.value));
/* 🏁 Devuelve el aire al canal: la mesa se apaga suave mientras sube la música de la transmisión */
$('#soltar').addEventListener('click',()=>{if(!ctx||!alAire()){msg('La mesa no está al aire.');return;}mixStop();relHasta=performance.now()+3600;const t=ctx.currentTime;salG.gain.cancelScheduledValues(t);salG.gain.setValueAtTime(1,t);salG.gain.linearRampToValueAtTime(0,t+3);msg('🏁 Entregando el aire al canal…');
  setTimeout(()=>{for(const d of ['A','B'])D[d].el.pause();salG.gain.cancelScheduledValues(0);salG.gain.setValueAtTime(1,ctx.currentTime+.1);msg('🏁 Listo: la música del canal sigue sola.');},3200);});

/* Ecualizador: perillas (arrastra arriba/abajo, rueda del mouse, doble clic = 0 dB). Mínimo = corte total */
function setEq(d,b,v){v=Math.max(-26,Math.min(6,v));const k=D[d];if(k)k[b].gain.value=v<=-25.5?-40:v;LS(`eq-${d}-${b}`,v);
  const el=$(`.knob[data-k="${d}.${b}"]`);el.style.setProperty('--r',(v<0?v/26*135:v/6*135)+'deg');el.classList.toggle('kill',v<=-25.5);el.setAttribute('aria-valuenow',v.toFixed(1));el.title=`${v<=-25.5?'Corte':v.toFixed(1)+' dB'} · doble clic = 0 dB`;el.dataset.v=v;}
$$('.knob').forEach(el=>{const [d,b]=el.dataset.k.split('.');el.dataset.v=LS(`eq-${d}-${b}`)||0;setEq(d,b,+el.dataset.v,true);
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);const y0=e.clientY,v0=+el.dataset.v;const mv=ev=>setEq(d,b,v0+(y0-ev.clientY)*.2);const up=()=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);};el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);});
  el.addEventListener('wheel',e=>{e.preventDefault();setEq(d,b,+el.dataset.v+(e.deltaY<0?1:-1));},{passive:false});
  el.addEventListener('dblclick',()=>setEq(d,b,0));
  el.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowRight'){e.preventDefault();setEq(d,b,+el.dataset.v+1);}if(e.key==='ArrowDown'||e.key==='ArrowLeft'){e.preventDefault();setEq(d,b,+el.dataset.v-1);}});});

/* ---------- Transporte ---------- */
const rate=k=>(1+k.tempo/100)*(1+k.nudge);
function setTempo(k,v){k.tempo=Math.max(-16,Math.min(16,v));if(document.activeElement!==$('#tempo'+k.id)||k.back||!k.tempo)$('#tempo'+k.id).value=k.tempo;$('#tp'+k.id).textContent=(k.tempo>0?'+':'')+k.tempo.toFixed(1)+'%';k.el.playbackRate=rate(k);paint(k);}
async function act(d,a){await start();const k=D[d];if(!k.el.src){msg(`Carga primero una pista en el deck ${d}.`);return;}
  if(a==='play'){if(k.el.paused){const o=otro(k);if(k.sync&&!o.el.paused)alinea(k,o);k.el.playbackRate=rate(k);k.done=false;await k.el.play().catch(e=>msg('⚠️ '+(e.message||e.name)));}else k.el.pause();}
  else if(a==='cue'){if(!k.el.paused){k.el.pause();k.el.currentTime=k.cueAt;}else{k.cueAt=snap(k,k.el.currentTime);k.el.currentTime=k.cueAt;msg(`📍 Punto CUE del deck ${d} en ${mmss(k.cueAt)}.`);}}
  else if(a==='sync'){const o=D[d==='A'?'B':'A'];if(!k.bpm||!o.bpm){msg('Para SYNC, las dos pistas necesitan su BPM (espera a que terminen de analizarse).');return;}
    const target=o.bpm*(1+o.tempo/100);k.back=false;setTempo(k,tempoPct(k.bpm,target));k.sync=true;
    if(!o.el.paused&&!k.el.paused)alinea(k,o);
    $(`#deck${d} .sync`).classList.add('on');setTimeout(()=>$(`#deck${d} .sync`).classList.remove('on'),600);msg(Math.abs(k.tempo)>=16?`⚠️ Los tempos son muy distintos: el deck ${d} quedó al límite (±16 %, ${(k.bpm*(1+k.tempo/100)).toFixed(1)} BPM). Elige una pista de tempo más parecido.`:`🔗 Deck ${d} sincronizado a ${(k.bpm*(1+k.tempo/100)).toFixed(1)} BPM.`);}
  else if(a==='kl'){k.kl=!k.kl;k.el.preservesPitch=k.kl;$(`#deck${d} .kl`).classList.toggle('on',k.kl);}
  paint(k);}
const snap=(k,t)=>k.bpm?k.beat0+Math.round((t-k.beat0)/(60/k.bpm))*(60/k.bpm):t;
$$('.deck').forEach(dk=>{const d=dk.dataset.d;
  dk.querySelectorAll('[data-act]').forEach(b=>b.addEventListener('click',()=>act(d,b.dataset.act)));
  $('#tempo'+d).addEventListener('input',e=>{if(D[d]){D[d].back=D[d].sync=false;setTempo(D[d],+e.target.value);}});
  $('#tempo'+d).addEventListener('dblclick',()=>{if(D[d]){D[d].back=D[d].sync=false;setTempo(D[d],0);}});
  dk.querySelectorAll('[data-loop]').forEach(b=>b.addEventListener('click',()=>{const k=D[d];if(!k?.el.src)return;const n=+b.dataset.loop;
    if(k.loop&&k.loop.n===n){k.loop=null;}else{const bl=60/(k.bpm||120),s0=k.loop?k.loop.a:snap(k,k.el.currentTime);k.loop={n,a:Math.max(0,s0),b:Math.max(0,s0)+n*bl};}
    paint(k);}));
  /* Forma de onda: toca para saltar */
  $('#wf'+d).addEventListener('click',e=>{const k=D[d];if(!k?.el.duration)return;const r=e.currentTarget.getBoundingClientRect();k.el.currentTime=(e.clientX-r.left)/r.width*k.el.duration;});
  /* Rueda: reproduciendo = empuja (acelera/frena un poco) · en pausa = busca */
  const jog=$('#jog'+d);let a0=0,last=0,drag=false;
  const ang=e=>{const r=jog.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2));};
  jog.addEventListener('pointerdown',e=>{const k=D[d];if(!k?.el.src)return;drag=true;jog.setPointerCapture(e.pointerId);a0=last=ang(e);});
  jog.addEventListener('pointermove',e=>{if(!drag)return;const k=D[d],a=ang(e);let da=a-last;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;last=a;
    if(k.el.paused){k.el.currentTime=Math.max(0,k.el.currentTime+da/(2*Math.PI)*1.8);}else{k.nudge=Math.max(-.12,Math.min(.12,da*1.6));k.el.playbackRate=rate(k);clearTimeout(k.nT);k.nT=setTimeout(()=>{k.nudge=0;k.el.playbackRate=rate(k);},120);}});
  const end=()=>{if(!drag)return;drag=false;const k=D[d];if(k){k.nudge=0;k.el.playbackRate=rate(k);}};
  jog.addEventListener('pointerup',end);jog.addEventListener('pointercancel',end);
  jog.addEventListener('keydown',e=>{const k=D[d];if(!k?.el.src)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();k.el.currentTime=Math.max(0,k.el.currentTime+(e.key==='ArrowRight'?.05:-.05));}});
});

/* Teclado */
addEventListener('keydown',e=>{const inp=e.target.closest('input,select,textarea');if((inp&&!/^(range|checkbox)$/.test(inp.type))||e.ctrlKey||e.metaKey||e.altKey||e.repeat&&!/^Arrow/.test(e.key))return;
  if(e.key.toLowerCase()==='v'){e.preventDefault();talkSet(!hablo);return;}
  const m={z:['A','play'],x:['A','cue'],c:['A','sync'],m:['B','play'],',':['B','cue'],'.':['B','sync']}[e.key.toLowerCase()];
  if(m){e.preventDefault();act(...m);return;}if(inp)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){if(e.target.closest('.jog,.knob'))return;e.preventDefault();mixStop();$('#xf').value=+$('#xf').value+(e.key==='ArrowRight'?5:-5);mixAll();}
  if(e.key==='Home'){e.preventDefault();xfTo(0);}if(e.key==='End'){e.preventDefault();xfTo(100);}});

/* ---------- Pintar ---------- */
function paintOut(k){const o=$('#out'+k.id),pub=audible(k)>.03&&!k.el.paused,pre=$('#cue'+k.id).classList.contains('on');
  o.className='out '+(pub&&pre?'both':pub?'onp':pre?'pre':'');o.textContent=pub&&pre?'🔊 AL PÚBLICO + 🎧':pub?'🔊 SALIDA AL PÚBLICO':pre?'🎧 PREESCUCHA':k.el.src?'EN ESPERA':'SIN PISTA';}
function paint(k){const d=k.id;$('#t'+d).textContent=k.title||'Sin pista';
  $(`#deck${d} .play`).textContent=k.el.paused?'▶':'❚❚';
  const bpmNow=k.bpm?k.bpm*(1+k.tempo/100):0;$('#bpm'+d).textContent=bpmNow?bpmNow.toFixed(1):'---.-';$('#ob'+d).textContent=k.bpm?(k.tempo?`${k.bpm.toFixed(1)} BPM original`:'BPM original'):k.el.src&&!k.peaks&&!k.largo?'analizando…':'';
  $$(`#deck${d} [data-loop]`).forEach(b=>b.classList.toggle('on',!!k.loop&&k.loop.n===+b.dataset.loop));$('#lp'+d).textContent=k.loop?`${k.loop.n} ${k.loop.n===1?'tiempo':'tiempos'} · activo`:'';
  $('#l'+d).textContent=k.title||`Deck ${d} vacío`;$('#ls'+d).textContent=k.title?`${k.bpm?k.bpm.toFixed(1)+' BPM':'— BPM'}${k.tempo?' → '+bpmNow.toFixed(1):''} · ${mmss(k.el.duration)}`:'—';
  paintOut(k);}
function drawWave(k){const cv=$(`#wf${k.id} canvas`),w=cv.clientWidth,h=cv.clientHeight,r=devicePixelRatio||1;if(!w)return;if(cv.width!==w*r){cv.width=w*r;cv.height=h*r;}
  const g=cv.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);const dur=k.el.duration||0,pos=dur?k.el.currentTime/dur:0;
  const col=k.id==='A'?['#ff8a5b','#5a3a30']:['#4fd1c5','#24504c'];
  if(k.bpm&&dur){g.fillStyle='#ffffff10';const bar=60/k.bpm*4;for(let t=k.beat0;t<dur;t+=bar){const x=t/dur*w;g.fillRect(x,0,1,h);}}
  if(k.loop&&dur){g.fillStyle=k.id==='A'?'#ff8a5b33':'#4fd1c533';g.fillRect(k.loop.a/dur*w,0,(k.loop.b-k.loop.a)/dur*w,h);}
  const P=k.peaks;if(P){const N=P.length,bw=w/N;for(let i=0;i<N;i++){const v=Math.max(.04,P[i])*(h-10);g.fillStyle=i/N<pos?col[1]:col[0];g.fillRect(i*bw,(h-v)/2,Math.max(1,bw-.6),v);}}
  else if(k.el.src){g.fillStyle='#ffffff33';g.font='13px system-ui';g.fillText(k.largo?'Sin onda (pista larga)':'Analizando…',12,h/2+4);}
  if(dur){const cx=k.cueAt/dur*w;g.fillStyle='#fff8';g.fillRect(cx,0,2,8);g.fillStyle='#fff';g.fillRect(pos*w-1,0,2,h);}}
const LEDN=32;for(const id of ['#vuL','#vuR'])$(id).innerHTML='<i></i>'.repeat(LEDN);
function lvl(an){const b=new Float32Array(an.fftSize);an.getFloatTimeDomainData(b);let m=0;for(const v of b){const a=Math.abs(v);if(a>m)m=a;}return m;}
function leds(id,p){const n=Math.round(Math.min(1,p)*LEDN);[...$(id).children].forEach((x,i)=>{x.className=i<n?(i>=LEDN-3?'r':i>=LEDN-8?'y':'g'):'';});}
const ch=window.BroadcastChannel?new BroadcastChannel('aldea-conductor'):null;let extOn=false,extT=0,extTitle='',pubT=0;
/* Bucles, mezcla y aviso a la transmisión. Corre en un Worker: el navegador frena los relojes de las ventanas tapadas o
   minimizadas, y así la mezcla nunca se queda a medias. */
let lento=0;
function tick(){if(!ctx)return;
  for(const d of ['A','B']){const k=D[d],el=k.el;if(k.loop&&!el.paused&&el.currentTime>=k.loop.b-.005)el.currentTime=k.loop.a;if(!k.done&&k.outT&&el.paused&&el.currentTime>=k.outT-5)k.done=true;}
  mixTick();duckTick();if(++lento%4)return;autoTick();rutaTick();
  const n=performance.now(),c=n<relHasta?null:alAire();if(c)pubT=n;
  const on=n>=relHasta&&(!!c||(extOn&&n-pubT<1500)),title=c?c.title:on?extTitle:'';   // espera 1,5 s: si solo cambias de deck, la música del canal no se mete en medio
  const pt=on?`AL AIRE · ${title}`.slice(0,60):'FUERA DEL AIRE';if($('#air').textContent!==pt){$('#air').className='pill'+(on?' live':'');$('#air').textContent=pt;document.title=(on?'🔴 ':'')+'🎚 Mesa DJ · CUBAS TV';}
  if(ch&&(on!==extOn||title!==extTitle||(on&&n-extT>1000))){extOn=on;extTitle=title;extT=n;ch.postMessage({t:'cmd',cmd:'dj-ext',on,title,ct:c?c.el.currentTime:0,dur:c&&Number.isFinite(c.el.duration)?c.el.duration:0});}}
try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'],{type:'text/javascript'})));w.onmessage=tick;w.onerror=()=>setInterval(tick,50);}catch{setInterval(tick,50);}

/* ---------- 📺 Salida por la ventana de transmisión ---------- */
const TV={visto:0,id:'',djr:0,tab:0},RT={pc:null,id:'',tv:'',ok:false,t0:0,prox:0,desde:0};
const hifi=s=>s.replace(/a=fmtp:(\d+) (.*)\r\n/g,(m,pt,p)=>new RegExp('a=rtpmap:'+pt+' opus','i').test(s)?`a=fmtp:${pt} ${p.replace(/;?(stereo|sprop-stereo|maxaveragebitrate|usedtx)=[^;]*/g,'')};stereo=1;sprop-stereo=1;maxaveragebitrate=320000\r\n`:m);
function directo(on){directG.gain.setTargetAtTime(on?1:0,ctx.currentTime,.03);}
function rtcFin(aviso){if(RT.pc){ch?.postMessage({t:'djrtc',k:'fin',id:RT.id});try{RT.pc.close();}catch{}}if(RT.ok){directo(true);if(aviso)msg(aviso);}Object.assign(RT,{pc:null,id:'',tv:'',ok:false});}
async function rtcIni(){const id=Math.random().toString(36).slice(2,10),pc=new RTCPeerConnection();Object.assign(RT,{pc,id,tv:'',ok:false,t0:performance.now(),prox:performance.now()+6000});
  try{const tk=rtcDest.stream.getAudioTracks()[0];tk.contentHint='music';pc.addTrack(tk,rtcDest.stream);const of=await pc.createOffer();await pc.setLocalDescription({type:'offer',sdp:of.sdp});
    await new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,1500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r();}});});
    if(RT.id===id)ch.postMessage({t:'djrtc',k:'offer',id,sdp:pc.localDescription.sdp});}catch{if(RT.id===id)rtcFin();}}
async function rtcMsg(d){if(d.id!==RT.id||!RT.pc)return;
  if(d.k==='answer'&&!RT.tv){RT.tv=d.tv;try{await RT.pc.setRemoteDescription({type:'answer',sdp:hifi(d.sdp)});ch.postMessage({t:'djrtc',k:'con',id:d.id,tv:d.tv});}catch{rtcFin();}}
  else if(d.k==='lista'&&d.tv===RT.tv&&!RT.ok){RT.ok=true;RT.desde=TV.djr=performance.now();ch.postMessage({t:'djrtc',k:'sube',id:d.id});directo(false);}}
function rutaTick(){const n=performance.now(),m=$('#ruta').value,hayTv=n-TV.visto<4500,quiere=!!ch&&window.RTCPeerConnection&&hayTv&&(m==='tv'||(m==='auto'&&n-TV.tab<6000));
  if(!quiere){if(RT.pc)rtcFin('🔊 La mezcla vuelve a salir por la PC.');}
  else if(!RT.pc){if(n>RT.prox)rtcIni();}
  else if(!RT.ok){if(n-RT.t0>6000)rtcFin();}
  else if(n-TV.djr>4500||/failed|closed/.test(RT.pc.connectionState))rtcFin('⚠️ La ventana de transmisión dejó de recibir la mezcla: ahora sale directo por la PC.');
  const t=RT.ok?'📺 La mezcla sale por la ventana de transmisión.':m==='tv'?(hayTv?'⏳ Conectando con la transmisión… mientras tanto sale por la PC.':'⚠️ No encuentro la ventana de transmisión con sonido: sale por la PC.'):'🔊 La mezcla sale por la PC (OBS la capta con «Audio del escritorio»).';if($('#rutaT').textContent!==t)$('#rutaT').textContent=t;}
$('#ruta').value=LS('ruta')||'auto';$('#ruta').addEventListener('change',e=>{LS('ruta',e.target.value);RT.prox=0;});
if(ch)ch.onmessage=e=>{const d=e.data;if(!d||typeof d!=='object')return;const n=performance.now();
  if(d.t==='estado'&&d.tv&&!d.mudo&&d.snd){TV.visto=n;if(RT.id&&d.djr===RT.id)TV.djr=n;negro=!!d.rz?.ftb;}
  else if(d.t==='hola'){hostHab=d.control&&d.hablar?n+2500:0;if(Number.isFinite(+d.duck))hostDk=Math.max(.02,Math.min(1,+d.duck));}
  else if(d.t==='cmd'&&d.cmd==='disparo')cunaH=n+5000;
  else if(d.t==='cmd'&&d.cmd==='dj-soltar'){if(ctx&&alAire())$('#soltar').click();}   // otro locutor tomó el mando
  else if(d.t==='cmd'&&d.cmd==='ftb')negro=!!d.on;
  else if(d.t==='radio-tab')TV.tab=d.on?n:0;
  else if(d.t==='djrtc'&&d.tv)rtcMsg(d);};
function loop(){
  for(const d of ['A','B']){const k=D[d],el=k.el;
    $('#el'+d).textContent=mmss(el.currentTime);$('#du'+d).textContent=mmss(el.duration);
    $('#cp'+d).textContent=k.bpm?`Compás ${Math.max(1,Math.floor((el.currentTime-k.beat0)/(60/k.bpm)/4)+1)}`:'Compás –';
    if(!el.paused)k.ang=(k.ang+(360*33.33/60)/60*rate(k))%360;$(`#jog${d} .rot`).style.transform=`rotate(${k.ang}deg)`;
    drawWave(k);$('#m'+d).style.height=Math.min(100,lvl(k.an)*120)+'%';}
  leds('#vuL',lvl(anL)*1.15);leds('#vuR',lvl(anR)*1.15);
  for(const d of ['A','B'])paintOut(D[d]);
  requestAnimationFrame(loop);}
addEventListener('pagehide',()=>{ch?.postMessage({t:'cmd',cmd:'dj-ext',on:false});if(RT.pc)ch?.postMessage({t:'djrtc',k:'fin',id:RT.id});});
addEventListener('beforeunload',e=>{if(ctx&&alAire()){e.preventDefault();e.returnValue='';}});   // cerrar por error en pleno en vivo
$('#xf').value=0;libList();colaPaint();
})();
