/* 🎚 Mesa DJ de CUBAS TV: dos decks (A y B), ecualizador de 3 bandas, volumen de canal, crossfader, CUE por audífonos,
   tempo, SYNC, bucles y detección de BPM. La mezcla sale por esta ventana (OBS la capta con «Audio del escritorio»);
   mientras suena, la ventana de transmisión calla su propia música (BroadcastChannel «aldea-conductor», orden dj-ext). */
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
function libList(){const q=$('#q').value.trim().toLowerCase();const k=q+LIB.length+LIB.map(x=>(x.bpm||0)+(x.dur||0)).join();if(k===libKey)return;libKey=k;
  $('#lib').innerHTML=LIB.map((x,i)=>q&&!x.t.toLowerCase().includes(q)?'':`<tr draggable="true" data-i="${i}"><td>${esc(x.t)}</td><td class="src">${esc(x.origen)}</td><td class="m">${x.bpm?x.bpm.toFixed(1):'—'}</td><td class="m">${x.dur?mmss(x.dur):'—'}</td><td class="x"><button type="button" class="la" data-load="A${i}" aria-label="Cargar en el deck A">A</button> <button type="button" class="lbB" data-load="B${i}" aria-label="Cargar en el deck B">B</button></td></tr>`).join('')||'<tr><td colspan="5" class="src">Sin resultados.</td></tr>';}
$('#q').addEventListener('input',libList);
$('#addF').addEventListener('click',()=>$('#files').click());
$('#files').addEventListener('change',e=>{let n=0;for(const f of e.target.files)if(AUD.test(f.name)||/^audio\//.test(f.type)){LIB.unshift({t:f.name.replace(/\.[^.]+$/,'').replace(/_+/g,' '),file:f,origen:'Laptop'});n++;}e.target.value='';libKey='';libList();if(n)msg(`💻 ${n} ${n===1?'canción agregada':'canciones agregadas'} a la biblioteca.`);});
async function scan(dir,pre){for await(const [n,h] of dir.entries()){if(h.kind==='directory')await scan(h,pre+' / '+n);else if(AUD.test(n))LIB.unshift({t:n.replace(/\.[^.]+$/,'').replace(/_+/g,' '),h,origen:pre});}}
$('#dir').addEventListener('click',async()=>{if(!window.showDirectoryPicker){$('#files').click();return;}try{const h=await showDirectoryPicker({id:'aldea-musica',mode:'read'});const n0=LIB.length;await scan(h,h.name);libKey='';libList();msg(`📂 «${h.name}»: ${LIB.length-n0} canciones en la biblioteca.`);}catch{}});
document.addEventListener('dragstart',e=>{const r=e.target.closest?.('#lib tr[data-i]');if(r){e.dataTransfer.setData('text/plain','lib:'+r.dataset.i);e.dataTransfer.effectAllowed='copy';}});
for(const d of ['A','B']){const el=$('#deck'+d);
  el.addEventListener('dragover',e=>{e.preventDefault();el.classList.add('drag');});el.addEventListener('dragleave',()=>el.classList.remove('drag'));
  el.addEventListener('drop',async e=>{e.preventDefault();el.classList.remove('drag');const v=e.dataTransfer.getData('text/plain')||'';
    if(v.startsWith('lib:'))return loadDeck(d,+v.slice(4));const f=[...(e.dataTransfer.files||[])].find(f=>AUD.test(f.name));if(f){LIB.unshift({t:f.name.replace(/\.[^.]+$/,''),file:f,origen:'Laptop'});libKey='';libList();loadDeck(d,0);}});}
document.addEventListener('click',e=>{const b=e.target.closest('[data-load]');if(b){loadDeck(b.dataset.load[0],+b.dataset.load.slice(1));}});

/* ---------- Motor de audio ---------- */
let ctx=null,master,masterVol,splitL,anL,anR,cueBus,hpMaster,hpDest,hpEl;
const D={};
function mkDeck(id){
  const el=new Audio();el.preload='auto';el.crossOrigin='anonymous';el.preservesPitch=false;
  const src=ctx.createMediaElementSource(el);
  const lo=ctx.createBiquadFilter();lo.type='lowshelf';lo.frequency.value=220;
  const mid=ctx.createBiquadFilter();mid.type='peaking';mid.frequency.value=1000;mid.Q.value=.8;
  const hi=ctx.createBiquadFilter();hi.type='highshelf';hi.frequency.value=3800;
  const ch=ctx.createGain(),xf=ctx.createGain(),cue=ctx.createGain(),an=ctx.createAnalyser();an.fftSize=1024;
  src.connect(lo);lo.connect(mid);mid.connect(hi);hi.connect(ch);ch.connect(an);ch.connect(xf);xf.connect(master);ch.connect(cue);cue.connect(cueBus);
  const k={id,el,lo,mid,hi,ch,xf,cue,an,title:'',bpm:0,beat0:0,cueAt:0,loop:null,tempo:0,kl:false,peaks:null,ang:0,nudge:0,lib:-1,ready:false};
  el.addEventListener('ended',()=>{paint(k);});el.addEventListener('play',()=>paint(k));el.addEventListener('pause',()=>paint(k));
  return k;}
async function start(){
  if(ctx){if(ctx.state!=='running')await ctx.resume();return;}
  ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
  master=ctx.createGain();masterVol=ctx.createGain();master.connect(masterVol);masterVol.connect(ctx.destination);
  splitL=ctx.createChannelSplitter(2);masterVol.connect(splitL);anL=ctx.createAnalyser();anR=ctx.createAnalyser();anL.fftSize=anR.fftSize=1024;splitL.connect(anL,0);splitL.connect(anR,1);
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
  const m=$('#outMaster').value;if(ctx.setSinkId){try{await ctx.setSinkId(m||'');}catch{}}
  const h=$('#outHp').value;if(h&&hpEl.setSinkId){try{await hpEl.setSinkId(h);hpEl.play().catch(()=>{});}catch(e){msg('⚠️ No pude usar esa salida de audífonos: '+(e.message||e.name));}}else{hpEl.pause();}}
$('#outMaster').addEventListener('change',e=>{LS('outM',e.target.value);applyOuts();});
$('#outHp').addEventListener('change',e=>{LS('outH',e.target.value);applyOuts();});
navigator.mediaDevices?.addEventListener?.('devicechange',devices);
if(!HTMLMediaElement.prototype.setSinkId)$('#outHp').disabled=true;

/* ---------- Cargar pista + BPM ---------- */
async function trackBlob(x){if(x.src)return{url:x.src,buf:()=>fetch(x.src).then(r=>r.arrayBuffer())};const f=x.file||await x.h.getFile();x.file=f;const url=URL.createObjectURL(f);return{url,buf:()=>f.arrayBuffer(),own:true};}
async function loadDeck(d,i){await start();const x=LIB[i];if(!x)return;const k=D[d];
  if(!k.el.paused&&audible(k)>.05&&!confirm(`El deck ${d} está sonando al público. ¿Cargar «${x.t}» de todas formas?`))return;
  try{if(k.own)URL.revokeObjectURL(k.el.src);const T=await trackBlob(x);k.own=!!T.own;k.el.src=T.url;k.title=x.t;k.lib=i;k.cueAt=0;k.loop=null;k.peaks=null;k.bpm=x.bpm||0;k.beat0=x.beat0||0;k.ready=false;
    $('#em'+d).hidden=true;paint(k);msg(`⏳ Analizando «${x.t}» (forma de onda y BPM)…`);
    const ab=await T.buf();const dec=await ctx.decodeAudioData(ab.slice(0));
    k.peaks=peaksOf(dec);x.dur=dec.duration;
    if(!x.bpm){const r=await bpmOf(dec);x.bpm=r.bpm;x.beat0=r.beat0;}k.bpm=x.bpm;k.beat0=x.beat0;k.ready=true;libKey='';libList();paint(k);
    msg(`✅ «${x.t}» en el deck ${d}: ${k.bpm?k.bpm.toFixed(1)+' BPM':'sin BPM claro'} · ${mmss(dec.duration)}.`);}
  catch(e){msg(`⚠️ No pude cargar «${x.t}»: ${e.message||e.name}. Prueba con MP3 o M4A.`);}}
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
$$('[data-xf]').forEach(b=>b.addEventListener('click',()=>xfTo(+b.dataset.xf,0)));
let xfAnim=0;function xfTo(v,ms){cancelAnimationFrame(xfAnim);const from=+$('#xf').value;if(!ms){$('#xf').value=v;mixAll();return;}const t0=performance.now();
  const step=()=>{const k=Math.min(1,(performance.now()-t0)/ms);$('#xf').value=from+(v-from)*k;mixAll();if(k<1)xfAnim=requestAnimationFrame(step);};step();}
$('[data-xfauto]').addEventListener('click',()=>xfTo(+$('#xf').value<50?100:0,8000));

/* Ecualizador: perillas (arrastra arriba/abajo, rueda del mouse, doble clic = 0 dB). Mínimo = corte total */
function setEq(d,b,v,quiet){v=Math.max(-26,Math.min(6,v));const k=D[d];if(k)k[b].gain.value=v<=-25.5?-40:v;LS(`eq-${d}-${b}`,v);
  const el=$(`.knob[data-k="${d}.${b}"]`);el.style.setProperty('--r',(v<0?v/26*135:v/6*135)+'deg');el.classList.toggle('kill',v<=-25.5);el.setAttribute('aria-valuenow',v.toFixed(1));el.title=`${v<=-25.5?'Corte':v.toFixed(1)+' dB'} · doble clic = 0 dB`;el.dataset.v=v;}
$$('.knob').forEach(el=>{const [d,b]=el.dataset.k.split('.');el.dataset.v=LS(`eq-${d}-${b}`)||0;setEq(d,b,+el.dataset.v,true);
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);const y0=e.clientY,v0=+el.dataset.v;const mv=ev=>setEq(d,b,v0+(y0-ev.clientY)*.2);const up=()=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);};el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);});
  el.addEventListener('wheel',e=>{e.preventDefault();setEq(d,b,+el.dataset.v+(e.deltaY<0?1:-1));},{passive:false});
  el.addEventListener('dblclick',()=>setEq(d,b,0));
  el.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowRight'){e.preventDefault();setEq(d,b,+el.dataset.v+1);}if(e.key==='ArrowDown'||e.key==='ArrowLeft'){e.preventDefault();setEq(d,b,+el.dataset.v-1);}});});

/* ---------- Transporte ---------- */
const rate=k=>(1+k.tempo/100)*(1+k.nudge);
function setTempo(k,v){k.tempo=Math.max(-16,Math.min(16,v));$('#tempo'+k.id).value=k.tempo;$('#tp'+k.id).textContent=(k.tempo>0?'+':'')+k.tempo.toFixed(1)+'%';k.el.playbackRate=rate(k);paint(k);}
async function act(d,a){await start();const k=D[d];if(!k.el.src){msg(`Carga primero una pista en el deck ${d}.`);return;}
  if(a==='play'){if(k.el.paused){k.el.playbackRate=rate(k);await k.el.play().catch(e=>msg('⚠️ '+(e.message||e.name)));}else k.el.pause();}
  else if(a==='cue'){if(!k.el.paused){k.el.pause();k.el.currentTime=k.cueAt;}else{k.cueAt=snap(k,k.el.currentTime);k.el.currentTime=k.cueAt;msg(`📍 Punto CUE del deck ${d} en ${mmss(k.cueAt)}.`);}}
  else if(a==='sync'){const o=D[d==='A'?'B':'A'];if(!k.bpm||!o.bpm){msg('Para SYNC, las dos pistas necesitan su BPM (espera a que terminen de analizarse).');return;}
    const target=o.bpm*(1+o.tempo/100);setTempo(k,(target/k.bpm-1)*100);
    if(!o.el.paused&&!k.el.paused){const bo=60/o.bpm,bk=60/k.bpm,po=((o.el.currentTime-o.beat0)/bo)%1,pk=((k.el.currentTime-k.beat0)/bk)%1;let dp=po-pk;if(dp>.5)dp-=1;if(dp<-.5)dp+=1;k.el.currentTime+=dp*bk;}
    $(`#deck${d} .sync`).classList.add('on');setTimeout(()=>$(`#deck${d} .sync`).classList.remove('on'),600);msg(Math.abs(k.tempo)>=16?`⚠️ Los tempos son muy distintos: el deck ${d} quedó al límite (±16 %, ${(k.bpm*(1+k.tempo/100)).toFixed(1)} BPM). Elige una pista de tempo más parecido.`:`🔗 Deck ${d} sincronizado a ${target.toFixed(1)} BPM.`);}
  else if(a==='kl'){k.kl=!k.kl;k.el.preservesPitch=k.kl;$(`#deck${d} .kl`).classList.toggle('on',k.kl);}
  paint(k);}
const snap=(k,t)=>k.bpm?k.beat0+Math.round((t-k.beat0)/(60/k.bpm))*(60/k.bpm):t;
$$('.deck').forEach(dk=>{const d=dk.dataset.d;
  dk.querySelectorAll('[data-act]').forEach(b=>b.addEventListener('click',()=>act(d,b.dataset.act)));
  $('#tempo'+d).addEventListener('input',e=>{if(D[d])setTempo(D[d],+e.target.value);});
  $('#tempo'+d).addEventListener('dblclick',()=>{if(D[d])setTempo(D[d],0);});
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
    if(k.el.paused){k.el.currentTime=Math.max(0,k.el.currentTime+da/(2*Math.PI)*1.8);}else{k.nudge=Math.max(-.12,Math.min(.12,da*1.6));k.el.playbackRate=rate(k);}});
  const end=()=>{if(!drag)return;drag=false;const k=D[d];if(k){k.nudge=0;k.el.playbackRate=rate(k);}};
  jog.addEventListener('pointerup',end);jog.addEventListener('pointercancel',end);
  jog.addEventListener('keydown',e=>{const k=D[d];if(!k?.el.src)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();k.el.currentTime=Math.max(0,k.el.currentTime+(e.key==='ArrowRight'?.05:-.05));}});
});

/* Teclado */
addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;
  const m={z:['A','play'],x:['A','cue'],c:['A','sync'],m:['B','play'],',':['B','cue'],'.':['B','sync']}[e.key.toLowerCase()];
  if(m){e.preventDefault();act(...m);return;}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){if(e.target.closest('.jog,.knob'))return;e.preventDefault();$('#xf').value=+$('#xf').value+(e.key==='ArrowRight'?5:-5);mixAll();}
  if(e.key==='Home'){e.preventDefault();xfTo(0,0);}if(e.key==='End'){e.preventDefault();xfTo(100,0);}});

/* ---------- Pintar ---------- */
function paintOut(k){const o=$('#out'+k.id),pub=audible(k)>.03&&!k.el.paused,pre=$('#cue'+k.id).classList.contains('on');
  o.className='out '+(pub&&pre?'both':pub?'onp':pre?'pre':'');o.textContent=pub&&pre?'🔊 AL PÚBLICO + 🎧':pub?'🔊 SALIDA AL PÚBLICO':pre?'🎧 PREESCUCHA':k.el.src?'EN ESPERA':'SIN PISTA';}
function paint(k){const d=k.id;$('#t'+d).textContent=k.title||'Sin pista';
  $(`#deck${d} .play`).textContent=k.el.paused?'▶':'❚❚';
  const bpmNow=k.bpm?k.bpm*(1+k.tempo/100):0;$('#bpm'+d).textContent=bpmNow?bpmNow.toFixed(1):'---.-';$('#ob'+d).textContent=k.bpm?(k.tempo?`${k.bpm.toFixed(1)} BPM original`:'BPM original'):k.el.src?'analizando…':'';
  $$(`#deck${d} [data-loop]`).forEach(b=>b.classList.toggle('on',!!k.loop&&k.loop.n===+b.dataset.loop));$('#lp'+d).textContent=k.loop?`${k.loop.n} ${k.loop.n===1?'tiempo':'tiempos'} · activo`:'';
  $('#l'+d).textContent=k.title||`Deck ${d} vacío`;$('#ls'+d).textContent=k.title?`${k.bpm?k.bpm.toFixed(1)+' BPM':'— BPM'}${k.tempo?' → '+bpmNow.toFixed(1):''} · ${mmss(k.el.duration)}`:'—';
  paintOut(k);}
function drawWave(k){const cv=$(`#wf${k.id} canvas`),w=cv.clientWidth,h=cv.clientHeight,r=devicePixelRatio||1;if(!w)return;if(cv.width!==w*r){cv.width=w*r;cv.height=h*r;}
  const g=cv.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);const dur=k.el.duration||0,pos=dur?k.el.currentTime/dur:0;
  const col=k.id==='A'?['#ff8a5b','#5a3a30']:['#4fd1c5','#24504c'];
  if(k.bpm&&dur){g.fillStyle='#ffffff10';const bar=60/k.bpm*4;for(let t=k.beat0;t<dur;t+=bar){const x=t/dur*w;g.fillRect(x,0,1,h);}}
  if(k.loop&&dur){g.fillStyle=k.id==='A'?'#ff8a5b33':'#4fd1c533';g.fillRect(k.loop.a/dur*w,0,(k.loop.b-k.loop.a)/dur*w,h);}
  const P=k.peaks;if(P){const N=P.length,bw=w/N;for(let i=0;i<N;i++){const v=Math.max(.04,P[i])*(h-10);g.fillStyle=i/N<pos?col[1]:col[0];g.fillRect(i*bw,(h-v)/2,Math.max(1,bw-.6),v);}}
  else if(k.el.src){g.fillStyle='#ffffff33';g.font='13px system-ui';g.fillText('Analizando…',12,h/2+4);}
  if(dur){const cx=k.cueAt/dur*w;g.fillStyle='#fff8';g.fillRect(cx,0,2,8);g.fillStyle='#fff';g.fillRect(pos*w-1,0,2,h);}}
const LEDN=32;for(const id of ['#vuL','#vuR'])$(id).innerHTML='<i></i>'.repeat(LEDN);
function lvl(an){const b=new Float32Array(an.fftSize);an.getFloatTimeDomainData(b);let m=0;for(const v of b){const a=Math.abs(v);if(a>m)m=a;}return m;}
function leds(id,p){const n=Math.round(Math.min(1,p)*LEDN);[...$(id).children].forEach((x,i)=>{x.className=i<n?(i>=LEDN-3?'r':i>=LEDN-8?'y':'g'):'';});}
const ch=window.BroadcastChannel?new BroadcastChannel('aldea-conductor'):null;let extOn=false,extT=0,extTitle='';
/* Bucles y aviso a la transmisión: también con la ventana minimizada (sin requestAnimationFrame) */
function tick(){if(!ctx)return;
  for(const d of ['A','B']){const k=D[d],el=k.el;if(k.loop&&!el.paused&&el.currentTime>=k.loop.b-.005)el.currentTime=k.loop.a;}
  const pubs=['A','B'].map(d=>D[d]).filter(k=>!k.el.paused&&audible(k)>.03).sort((a,b)=>audible(b)-audible(a));
  const on=pubs.length>0,title=on?pubs[0].title:'';
  $('#air').className='pill'+(on?' live':'');$('#air').textContent=on?`AL AIRE · ${title}`.slice(0,60):'FUERA DEL AIRE';
  if(ch&&(on!==extOn||title!==extTitle||(on&&performance.now()-extT>3000))){extOn=on;extTitle=title;extT=performance.now();ch.postMessage({t:'cmd',cmd:'dj-ext',on,title});}}
setInterval(tick,200);
function loop(){tick();
  for(const d of ['A','B']){const k=D[d],el=k.el;
    $('#el'+d).textContent=mmss(el.currentTime);$('#du'+d).textContent=mmss(el.duration);
    $('#cp'+d).textContent=k.bpm?`Compás ${Math.max(1,Math.floor((el.currentTime-k.beat0)/(60/k.bpm)/4)+1)}`:'Compás –';
    if(!el.paused)k.ang=(k.ang+(360*33.33/60)/60*rate(k))%360;$(`#jog${d} .rot`).style.transform=`rotate(${k.ang}deg)`;
    drawWave(k);$('#m'+d).style.height=Math.min(100,lvl(k.an)*120)+'%';}
  leds('#vuL',lvl(anL)*1.15);leds('#vuR',lvl(anR)*1.15);
  for(const d of ['A','B'])paintOut(D[d]);
  requestAnimationFrame(loop);}
addEventListener('pagehide',()=>{ch?.postMessage({t:'cmd',cmd:'dj-ext',on:false});});
$('#xf').value=0;libList();
})();
