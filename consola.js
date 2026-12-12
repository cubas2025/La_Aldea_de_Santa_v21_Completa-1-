/* 🎛 Consola del presentador: habla con la ventana de transmisión (en-vivo-youtube.html / en-vivo-vertical.html abiertas
   en este mismo navegador) por BroadcastChannel «aldea-conductor». Manda un latido cada 1,5 s con el estado del control;
   si deja de llegar 12 s (cerraste la consola), la transmisión vuelve sola al sistema. */
(() => {
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(!window.BroadcastChannel){document.body.innerHTML='<p style="padding:20px">Este navegador no sirve para la consola. Usa Edge o Chrome actualizados.</p>';return;}
const ch=new BroadcastChannel('aldea-conductor');
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem('aldea-consola-'+k);localStorage.setItem('aldea-consola-'+k,v);}catch{}return null;};
const S={control:false,manual:false,autoOn:localStorage.getItem('aldea-consola-vozDet')==='1',autoT:0,narra:false,lay:'',d1:LS('cam1')||'',d2:LS('cam2')||'',mirror:LS('mirror')!=='0',rot:LS('rot')!=='0',n1:(LS('n1')==null||LS('n1')==='cubas.ia')?'':LS('n1'),n2:LS('n2')??'',logo:LS('rlogo')!=='0',cx:+(LS('cx')??2),cy:+(LS('cy')??49),cw:+(LS('cw')??38)};
let seen=0,paused=false,lista=[],srcs=[],cur=-1,pide=true,last=null;
const mmss=x=>{x=Math.max(0,Math.round(x));return Math.floor(x/60)+':'+String(x%60).padStart(2,'0');};
const hablar=()=>HAB!=='manual'&&(S.manual||(S.autoOn&&performance.now()-S.autoT<900));let HAB='auto';
const duckV=()=>Math.max(0,Math.min(100,+($('#duck')?.value??22)))/100;
function hola(){ch.postMessage({t:'hola',control:S.control,hablar:hablar(),narra:S.narra,dj:$('#djOn')?.checked!==false,solo:soloOn&&!solo.paused&&!pasando,pide,duck:duckV(),
  cam:{on:!!S.lay,layout:S.lay,esc:S.esc||'c1',mc:S.mc||null,d1:S.sw?S.d2:S.d1,d2:S.sw?S.d1:S.d2,mirror:S.mirror,x:S.cx,y:S.cy,w:S.cw},rot:{on:S.rot,logo:S.logo,n1:S.n1.trim(),n2:S.n2.trim()}});pide=false;}
setInterval(hola,1500);
let lastTalk=false;setInterval(()=>{const h=hablar();if(h!==lastTalk){lastTalk=h;$('#talk').classList.toggle('on',h&&S.control);hola();}},120);
let PRI='';const TVS={};let extDJ=null;   // 🎚 Mesa DJ al aire
/* Cartel EN VIVO: solo se toca si cambia (evita parpadeos) */
function oaSet(c,t){const oa=document.getElementById('onair');if(!oa)return;if(oa.className!==c)oa.className=c;if(oa.textContent!==t)oa.textContent=t;}
ch.onmessage=e=>{const d=e.data;
  if(d?.tv){const n=Date.now();TVS[d.tv]={t:n,mudo:!!d.mudo};const P=TVS[PRI];if(!P||n-P.t>5000||(P.mudo&&!d.mudo))PRI=d.tv;if(d.tv!==PRI)return;}
  if(d?.t==='tv-hola'){hola();return;}   // se abrió una transmisión: sabe enseguida si aquí ya suena una canción
  if(d?.t==='adios'){seen=0;PRI='';delete TVS[d.tv];rescate();return;}
  if(d?.t==='media'||d?.t==='media-fin'||d?.t==='media-err'){document.dispatchEvent(new CustomEvent('consola-media',{detail:d}));return;}
  if(d?.t==='dj-ok'&&pasando){paseFin(true);return;}if(d?.t==='dj-err'&&pasando){paseFin(false);return;}
  if(d?.t==='dj-ok'){clearTimeout(djWait);aviso(`▶ Suena «${d.title}» en la transmisión.`);return;}
  if(d?.t==='dj-err'){clearTimeout(djWait);aviso(d.why==='bloqueo'?'🔇 La ventana de transmisión no tiene permiso de sonido: ve a esa ventana y toca «▶ Iniciar transmisión con sonido». Luego vuelve a tocar la canción.':d.why==='vacio'?`⚠️ «${d.title}» llegó vacía. Vuelve a abrir la carpeta.`:`⚠️ La transmisión no pudo reproducir «${d.title}»: el formato no es compatible. Prueba con MP3 o M4A.`,true);return;}
  if(d?.t==='cmd'&&d.cmd==='dj-ext'){extDJ=d.on?{t:String(d.title||'Mesa DJ'),ct:+d.ct||0,dur:+d.dur||0,at:Date.now()}:null;if(d.on&&soloOn){soloStop();aviso('🎚 La Mesa DJ está al aire: detuve la canción de la consola para que no suenen dos a la vez.');}return;}
  if(d?.t==='fin'){next();return;}if(!d||d.t!=='estado')return;seen=Date.now();tvSnd=d.snd!==false;tvVivo=true;
  if(d.srcs)srcs=d.srcs;if(soloOn){if(tvSnd)pase(d);Object.assign(d,soloEst());}
  last=d;render(d);};
function render(d){if(d.solo)last=d;document.dispatchEvent(new CustomEvent('consola-estado',{detail:d}));
  if(d.lista){lista=d.lista;srcs=d.srcs||srcs;sysList();qList();}if(d.i!==cur){cur=d.i;sysList();}paused=!!d.paused;
  const songKey=d.local?'m:'+d.song:d.src?'u:'+d.src:'s:'+d.i;if(songKey!==waveKey)waveLoad(songKey,d);
  $('#song').textContent=d.song||'—';
  $('#npK').textContent=!d.song?'⏹ DETENIDO':paused?'⏸ EN PAUSA':'⏵ REPRODUCIENDO';$('#npK').style.color=paused||!d.song?'var(--mut)':'';
  $('#npSub').textContent=d.song?(d.ext?'🎚 Suena la Mesa DJ':d.local?'':'🎵 Música del sistema · La aldea mágica')+(d.titulo?` · ${d.titulo}`:''):'Toma el control y elige una canción de la cola o de la Biblioteca.';
  {const h=paused||!d.song?'<i>▶</i><span>Reproducir</span>':'<i>⏸</i><span>Pausa</span>';if($('#pp')._h!==h){$('#pp')._h=h;$('#pp').innerHTML=h;}}$('#noSnd').hidden=d.snd!==false;
  const left=Math.max(0,(d.dur||0)-(d.ct||0));$('#npLeft').textContent=d.dur?mmss(left):'--:--';$('#npEnd').textContent=d.dur&&d.song&&!paused?hhmmss(Date.now()+left*1000):'--:--:--';airTrack(d);$('#tEl').textContent=mmss(d.ct||0);$('#tDur').textContent=d.dur?mmss(d.dur):'0:00';
  wavePos=d.dur?Math.min(1,(d.ct||0)/d.dur):0;waveDraw();
  $('#camErr').textContent=d.camErr||'';if(d.mode!==undefined&&!d.solo){curMode=d.mode;$('.mon-bg').textContent=(d.titulo?'📺 '+d.titulo:'📺 '+(MODO_N[d.mode]||'Programa del canal'));$$('#camModos [data-cm]').forEach(b=>b.classList.toggle('on',!!S.lay&&(b.dataset.cm?b.dataset.cm===d.mode:S.lay==='full'&&!b.dataset.cm)));}
  if(document.activeElement!==$('#knob')){for(const id of ['#mvol','#mvol2'])if(document.activeElement!==$(id))$(id).value=d.musica;volTxt(d.musica);window.__paintK?.();}
  if(d.prox){$('#proxH').textContent=d.prox.h;$('#proxT').textContent=`${d.prox.e||''} ${d.prox.t}`.trim();}
  if(d.ahora){$('#ahora').textContent=`Ahora en la parrilla: ${d.ahora.e||''} ${d.ahora.t}`;evNowSet(`${d.ahora.e||''} ${d.ahora.t}`);}
  if(d.hoy){hoyList(d.hoy);evList(d.hoy);}
  if(d.solo){oaSet(soloOn?'onair live':'onair off',soloOn?'🔈 SUENA EN LA CONSOLA':'FUERA DEL AIRE');qList();return;}
  oaSet('onair '+(d.on?'live':''),d.on?'EN VIVO · TÚ':'EN VIVO · SISTEMA');
  const e2=$('#estado');e2.className='';const eh=`Transmisión: <b>conectada</b> · ${esc(d.titulo||d.mode||'')}${d.on?' · 🎛 <b>tú tienes el control</b>':' · 🤖 sistema'}`;if(e2._h!==eh){e2._h=eh;e2.innerHTML=eh;}
  qList();}
setInterval(()=>{if(Date.now()-seen>6000){const e=$('#estado');e.className='off';const t='Transmisión: <b>no encontrada</b> · lo que pongas suena aquí, en la consola (OBS lo capta con «Audio del escritorio»)';if(e.innerHTML!==t)e.innerHTML=t;if(!soloOn)oaSet('onair off','FUERA DEL AIRE');}$('#solo').hidden=tvOk();sysList();},2000);
/* Pestañas */
$$('[role=tab]').forEach(t=>t.addEventListener('click',()=>tab(t.id)));
function tab(id){$$('[role=tab]').forEach(t=>{const on=t.id===id;t.setAttribute('aria-selected',on);$('#'+t.getAttribute('aria-controls')).hidden=!on;});LS('tab',id);}
if(LS('tab')&&$('#'+LS('tab')))tab(LS('tab'));
/* Reloj (hora de Lima) */
const limaF=new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const dateF=new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',weekday:'short',day:'numeric',month:'short'});
setInterval(()=>{const n=new Date(),c=limaF.format(n);$('#clk').textContent=c;$('#clk2').textContent=c;const df=dateF.format(n).replace(/\./g,'');$('#nxDate').textContent=df.charAt(0).toUpperCase()+df.slice(1)+' · Hora de Lima';},500);
/* Parrilla de hoy */
let hoyKey='';function hoyList(h){const k=JSON.stringify(h);if(k===hoyKey)return;hoyKey=k;
  const now=limaF.format(new Date()).slice(0,5);let cur=-1;h.forEach((x,i)=>{if(x.h<=now)cur=i;});
  $('#hoy').innerHTML=h.map((x,i)=>`<li class="${i===cur?'now':''}"><b>${esc(x.h)}</b><span>${esc(x.e)} ${esc(x.t)}</span></li>`).join('');}
/* Volumen y nivel de la música al hablar (en dB, como un mezclador) */
const dB=v=>v<=0?'−∞ dB':(20*Math.log10(v/100)).toFixed(0).replace('-','−')+' dB';
function volTxt(v){$('#volPct').textContent=Math.round(v)+'%';$('#mvolDb').textContent=dB(v);}
$('#duck').value=LS('duck')??22;$('#duckDb').textContent=dB(+$('#duck').value);
$('#duck').addEventListener('input',e=>{LS('duck',e.target.value);$('#duckDb').textContent=dB(+e.target.value);hola();});
$('#mvol2').addEventListener('input',e=>{$('#mvol').value=e.target.value;volTxt(+e.target.value);cmd('musicvol',{v:+e.target.value,show:true});});
/* Medidores LED */
const LEDN=26;for(const id of ['#vuMic','#vuMus','#vuMusR'])$(id).innerHTML='<i></i>'.repeat(LEDN);
function leds(id,pct){(window.__lv||(window.__lv={}))[id]=pct;const n=Math.round(pct/100*LEDN),el=$(id);if(el._n===n)return;el._n=n;[...$(id).children].forEach((x,k)=>{x.className=k<n?(k>=LEDN-3?'r':k>=LEDN-8?'y':'g'):'';});}
let vmL=0,vmR=0;setInterval(()=>{const v=last&&!paused&&last.song?(+last.musica||0)*(hablar()&&S.control?duckV():1):0,t=performance.now()/1000;
  const tL=v*(.84+.08*Math.sin(t*2.3)+.04*Math.sin(t*5.1)),tR=v*(.82+.08*Math.sin(t*2.1+1)+.04*Math.sin(t*4.7));vmL+=(tL-vmL)*.35;vmR+=(tR-vmR)*.35;leds('#vuMus',vmL);leds('#vuMusR',vmR);},140);
/* Forma de onda real de la canción (se decodifica una vez y se guarda) */
const WAVES=new Map();let waveKey='',waveData=null,wavePos=0;const cv=$('#wv');
async function waveLoad(key,d){waveKey=key;waveData=WAVES.get(key)||null;waveDraw();if(waveData)return;
  try{let buf;if(key.startsWith('m:')){const y=soloOn?soloX:airM,m=(y?.k==='m'&&y.t===d.song&&MINE[y.i])||MINE.find(x=>x.t===d.song);if(!m)return;const f=await fileOf(m);buf=await f.arrayBuffer();}
    else{const u=d.src||srcs[d.i];if(!u)return;buf=await fetch(u).then(r=>r.arrayBuffer());}
    const ac=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,2,44100);const ab=await ac.decodeAudioData(buf);
    const ch0=ab.getChannelData(0),N=180,step=Math.floor(ch0.length/N),out=[];
    for(let i=0;i<N;i++){let m=0;for(let j=i*step;j<(i+1)*step;j+=16){const v=Math.abs(ch0[j]);if(v>m)m=v;}out.push(m);}
    const mx=Math.max(...out)||1;WAVES.set(key,out.map(v=>v/mx));if(waveKey===key){waveData=WAVES.get(key);waveDraw();}
    if(key.startsWith('s:'))DUR.set('s'+d.i,ab.duration);
  }catch{}}
function waveDraw(){const w=cv.clientWidth||600,h=cv.clientHeight||70,r=devicePixelRatio||1;if(cv.width!==w*r){cv.width=w*r;cv.height=h*r;}
  const g=cv.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);
  const N=waveData?waveData.length:120,bw=w/N;
  for(let i=0;i<N;i++){const v=waveData?Math.max(.06,waveData[i]):.12,bh=v*(h-10);g.fillStyle=i/N<wavePos?'#ff7a3d':'#34435f';g.fillRect(i*bw+1,(h-bh)/2,Math.max(1,bw-2),bh);}
  const x=wavePos*w;g.fillStyle='#ffd2c4';g.fillRect(x-1,0,2,h);}
addEventListener('resize',waveDraw);
$('#wave').addEventListener('click',e=>{if(!last?.dur)return;const b=cv.getBoundingClientRect();cmd('dj-seek',{t:(e.clientX-b.left)/b.width*last.dur});});
ch.postMessage({t:'quien'});

function paint(){$('#take').classList.toggle('on',S.control);$('#take').textContent=S.control?'↩ Devolver al sistema':'🎛 Tomar el control';
  $$('[data-lay]').forEach(b=>b.classList.toggle('on',b.dataset.lay===S.lay));document.title=(S.control?'🔴 ':'')+'🎛 Control de emisión · CUBAS TV';}
$('#take').addEventListener('click',()=>{S.control=!S.control;if(!S.control)S.lay='';pide=true;paint();hola();});
$$('[data-lay]').forEach(b=>b.addEventListener('click',async()=>{S.lay=b.dataset.lay;S.sw=false;if(S.lay&&!S.control)S.control=true;paint();hola();if(S.lay)await camList();}));
/* Hablar: botón o barra espaciadora (mantener) */
const talk=$('#talk');
talk.addEventListener('pointerdown',()=>{S.manual=true;});['pointerup','pointerleave','pointercancel'].forEach(t=>talk.addEventListener(t,()=>{S.manual=false;}));
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.target.closest('input,select,button')){e.preventDefault();S.manual=true;}});
addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.target.closest('input,select,button,textarea,dialog')&&SELQ>=0&&Q[SELQ]){e.preventDefault();playFrom(SELQ);}});   // Enter: suena la seleccionada
addEventListener('keyup',e=>{if(e.code==='Space')S.manual=false;});
$('#auto').checked=S.autoOn;
$('#auto').addEventListener('change',e=>{S.autoOn=e.target.checked;try{localStorage.setItem('aldea-consola-vozDet',S.autoOn?'1':'0');}catch{}if(S.autoOn)micOn();else micOff();});
function micOff(){micN++;micClose();micSay(MIC_OFF);}
$('#narra').addEventListener('change',e=>{S.narra=e.target.checked;hola();});
/* Detección de voz con el micrófono (no se transmite: solo mide el nivel) */
let micS=null,micAc=null,meterT=0,micN=0;
const MIC_OFF='🎙 Micrófono apagado: marca «Detectar mi voz» para que la consola te escuche.';
const MIC_ERR={NotAllowedError:'Está bloqueado para esta página. Toca el 🔒 junto a la dirección → Micrófono → Permitir, y vuelve a marcar «Detectar mi voz».',NotFoundError:'No hay ningún micrófono conectado.',NotReadableError:'Otro programa lo está usando (TikTok LIVE Studio, OBS, una llamada…). Ciérralo y vuelve a marcar «Detectar mi voz».'};
function micSay(t){const e=$('#lvlTxt');if(e.title===t)return;e.textContent=e.title=t;$('#micMsg').textContent=t;if(t.startsWith('⚠️'))aviso(t);}
function micClose(){clearInterval(meterT);try{micS?.getTracks().forEach(t=>t.stop());}catch{}micS=null;try{micAc?.close();}catch{}micAc=null;window.__micp=0;$('#lvl').style.width='0%';leds('#vuMic',0);}
/* El navegador deja el medidor dormido si la página se abrió sin tocar nada: despierta con el primer clic o tecla */
const micWake=()=>{if(micAc?.state==='suspended')micAc.resume().catch(()=>{});};
['pointerdown','keydown'].forEach(t=>addEventListener(t,micWake,true));
async function micOn(){
  const yo=++micN;micClose();micSay('🎙 Abriendo el micrófono…');
  try{const id=$('#mic').value||LS('micId')||'',pedir=d=>navigator.mediaDevices.getUserMedia({audio:{deviceId:d?{exact:d}:undefined,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    let s;try{s=await pedir(id);}catch(e){if(!id||e.name==='NotAllowedError')throw e;s=await pedir('');}   // el elegido ya no está conectado: usa el predeterminado
    if(yo!==micN){s.getTracks().forEach(t=>t.stop());return;}
    micS=s;const tr=s.getAudioTracks()[0];tr.addEventListener('ended',()=>{if(yo===micN){micClose();micSay('⚠️ El micrófono se desconectó. Conéctalo y vuelve a marcar «Detectar mi voz».');}});
    const ac=micAc=new AudioContext(),an=ac.createAnalyser();an.fftSize=1024;ac.createMediaStreamSource(s).connect(an);micWake();const buf=new Float32Array(an.fftSize);
    let ruido=2,ult=performance.now();
    meterT=setInterval(()=>{const now=performance.now();
      if(ac.state!=='running'){ult=now;micSay('👆 Haz clic en cualquier parte de la consola para activar el micrófono.');return;}
      an.getFloatTimeDomainData(buf);let q=0;for(const v of buf)q+=v*v;const pct=Math.min(100,Math.sqrt(q/buf.length)*400);
      window.__micp=pct;$('#lvl').style.width=pct+'%';leds('#vuMic',Math.min(100,pct*1.6));
      ruido+=(pct-ruido)*(pct<ruido?.2:.004);   // ruido de fondo: baja rápido y sube despacio, para no confundirlo con tu voz
      const voz=pct>Math.max(+$('#sens').value*.8,ruido*2);if(voz)S.autoT=now;if(pct>.2)ult=now;
      micSay(now-ult>4000?'⚠️ El micrófono está abierto, pero no llega sonido. Elige otro en «Tu micrófono», quita el silencio o sube su volumen en Windows.':voz?'🟢 Te escucho: hablando':'🎙 Micrófono encendido. Habla para probar.');},60);
    await devs();
  }catch(e){if(yo===micN){micClose();micSay('⚠️ Sin micrófono. '+(MIC_ERR[e.name]||e.message));}}
}
$('#mic').addEventListener('change',()=>{LS('micId',$('#mic').value);micOn();});
/* Cámaras */
async function devs(){
  const ds=await navigator.mediaDevices.enumerateDevices();
  const cams=ds.filter(d=>d.kind==='videoinput'),mics=ds.filter(d=>d.kind==='audioinput');
  const fill=(sel,list,v,def,nom='Cámara')=>{sel.innerHTML=(def?`<option value="">${def}</option>`:'')+list.map((d,i)=>`<option value="${esc(d.deviceId)}">${esc(d.label||`${nom} ${i+1}`)}</option>`).join('');if([...sel.options].some(o=>o.value===v))sel.value=v;};
  fill($('#cam1'),cams,S.d1,'Predeterminada');fill($('#cam2'),cams,S.d2,'Predeterminada');
  const mv=$('#mic').value||LS('micId')||'';fill($('#mic'),mics,mv,'Predeterminado','Micrófono');
  const outs=ds.filter(d=>d.kind==='audiooutput'&&d.deviceId!=='default'),po=$('#preOut'),pv=po.value||LS('preOut')||'';po.innerHTML='<option value="">Salida predeterminada</option>'+outs.map((d,i)=>`<option value="${esc(d.deviceId)}">${esc(d.label||'Salida '+(i+1))}</option>`).join('');if([...po.options].some(o=>o.value===pv))po.value=pv;
}
let camAsked=false;
async function camList(){if(camAsked)return;camAsked=true;try{const s=await navigator.mediaDevices.getUserMedia({video:true});s.getTracks().forEach(t=>t.stop());}catch{}await devs();}
$('#cam1').addEventListener('change',e=>{S.d1=e.target.value;LS('cam1',S.d1);hola();});
$('#cam2').addEventListener('change',e=>{S.d2=e.target.value;LS('cam2',S.d2);hola();});
$('#cam1').addEventListener('focus',camList);$('#cam2').addEventListener('focus',camList);
$('#mirror').checked=S.mirror;$('#mirror').addEventListener('change',e=>{S.mirror=e.target.checked;LS('mirror',S.mirror?'1':'0');hola();});
/* Rótulo */
$('#n1').value=S.n1;$('#n2').value=S.n2;$('#rot').checked=S.rot;$('#rlogo').checked=S.logo;$('#rlogo').addEventListener('change',e=>{S.logo=e.target.checked;LS('rlogo',S.logo?'1':'0');hola();});
$('#n1').addEventListener('input',e=>{S.n1=e.target.value;LS('n1',S.n1);hola();});
$('#n2').addEventListener('input',e=>{S.n2=e.target.value;LS('n2',S.n2);hola();});
$('#rot').addEventListener('change',e=>{S.rot=e.target.checked;LS('rot',S.rot?'1':'0');hola();});
/* Música y programa */
const cmdTV=(c,x={})=>ch.postMessage({t:'cmd',cmd:c,...x});
const cmd=(c,x={})=>{if((soloOn||!tvOk()||!tvSnd)&&soloCmd(c,x)&&!(c==='musicvol'&&tvOk()))return;cmdTV(c,x);};
$$('[data-dj]').forEach(b=>b.addEventListener('click',()=>cmd(b.dataset.dj)));
$('#pp').addEventListener('click',()=>{if(!last?.song){if(!S.control){S.control=true;paint();hola();}next();return;}cmd(paused?'dj-play':'dj-pause');});
/* 🎧 Radio: cola + música del sistema + música de la laptop (como SAM Broadcaster / Winamp) */
/* MINE nunca se reordena ni se recorta: la lista guarda el número de cada canción. Lo que ya no está se marca con x.
   c = viene de la nube · pre = copia ya descargada (para que no se corte al aire) */
const MINE=[];let Q=[],qid=0;
const fileOf=async m=>m.f||m.pre||await m.h.getFile();
const esNube=x=>x?.k==='m'&&!!MINE[x.i]?.c,orgOf=x=>x.k!=='m'?'Música':esNube(x)?'Nube':'Laptop',orgCl=x=>x.k!=='m'?'mus':esNube(x)?'nub':'lap';
const verMias=()=>MINE.map((m,i)=>[i,m]).filter(([,m])=>!m.x).sort((a,b)=>a[1].t.localeCompare(b[1].t,'es'));
const PRE=[];async function bajar(x){const m=MINE[x.i];if(!m||m.pre||m.bajando||(m.falla&&Date.now()-m.falla<20000))return;m.bajando=true;nxPanel();
  try{const f=await m.h.getFile(),b=await f.arrayBuffer();m.pre=new File([b],f.name,{type:f.type});m.falla=0;PRE.push(m);while(PRE.length>3)PRE.shift().pre=null;DUR.get('m'+x.i)===undefined&&DUR.delete('m'+x.i);}
  catch(e){m.falla=Date.now();aviso(`⚠️ No pude descargar «${m.t}» de la nube. Revisa tu internet y que el programa de la nube esté abierto.`,true);}finally{m.bajando=false;qList();}}
const AUD=/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|webm)$/i,nameOf=f=>f.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim();
let sysKey='';
function sysList(){const tv=tvOk()&&lista.length;const k=(tv?'tv':'loc')+cur+(soloInfo?.src||'')+lista.length;if(k===sysKey)return;sysKey=k;
  $('#songs').innerHTML=tv?lista.map((t,i)=>`<li data-i="${i}" class="${i===cur?'now':''}"><span>${esc(t)}</span><button type="button" data-add="s${i}" title="A la cola">＋</button></li>`).join('')
    :SYS.map((t,i)=>`<li data-u="${i}" class="${soloInfo?.src===t.src?'now':''}"><span>${esc(t.title)}</span><button type="button" data-add="u${i}" title="A la cola">＋</button></li>`).join('');}
function mineList(){const q=$('#q').value.trim().toLowerCase();
  $('#mine').innerHTML=verMias().map(([i,m])=>q&&!m.t.toLowerCase().includes(q)?'':`<li data-m="${i}"><span>${esc(m.t)}</span><button type="button" data-add="m${i}" title="A la cola">＋</button></li>`).join('');}
const DUR=new Map();const durKey=x=>x.k+x.i;const durOf=x=>DUR.get(durKey(x));
function durLoad(x){const key=durKey(x);if(DUR.has(key))return;DUR.set(key,undefined);
  (async()=>{try{let u;if(x.k==='s')u=srcs[x.i];else if(x.k==='u')u=SYS[x.i]?.src;else{const m=MINE[x.i];if(!m)return;u=URL.createObjectURL(await fileOf(m));}if(!u)return;
    const a=new Audio();a.preload='metadata';a.src=u;a.onloadedmetadata=()=>{DUR.set(key,a.duration);if(x.k==='m')URL.revokeObjectURL(u);qList();};}catch{}})();}
const hhmmss=ms=>limaF.format(new Date(ms));
let qKey='',SELQ=-1,airKey='',airStart=0,dragging=false;
const fmtT=x=>{x=Math.round(x);const h=Math.floor(x/3600),m=Math.floor(x%3600/60),z=x%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(z).padStart(2,'0')}`:`${m}:${String(z).padStart(2,'0')}`;};
function airTrack(d){const k=(d.song||'')+'|'+(d.src||d.i);if(k!==airKey||d.paused){airKey=k;airStart=Date.now()-(d.ct||0)*1000;}}
const airTag=()=>!last.local?['mus','Música']:esNube(soloOn?soloX:airM)&&(soloOn?soloX:airM).t===last.song?['nub','Nube']:['lap','Laptop'];
function qList(){if(dragging)return;Q.forEach((x,k)=>{if(!esNube(x))durLoad(x);else if(MINE[x.i].pre)durLoad(x);else if(k===0)bajar(x);});   // de la nube solo se baja la que sigue
  const on=!!last?.song,rem=on&&last.dur?Math.max(0,last.dur-(last.ct||0)):0;
  let t=on&&last.dur&&!paused?airStart+last.dur*1000:Date.now()+rem*1000,tot=0;
  let rows=on?`<tr class="air"><td class="o">▶</td><td><span class="tt">${esc(last.song)}</span><span class="onb">AL AIRE</span></td><td class="h hh">${hhmmss(airStart)}</td><td><span class="tag ${airTag()[0]}">${airTag()[1]}</span></td><td class="d">${last.dur?mmss(last.dur):'--:--'}</td></tr>`:'';
  rows+=Q.map((x,k)=>{const du=durOf(x),h=hhmmss(t);if(du){t+=du*1000;tot+=du;}
    return `<tr data-q="${k}" draggable="true" class="${k===0?'nx':''}${k===SELQ?' sel':''}" aria-selected="${k===SELQ}"><td class="o"><button type="button" class="qplay" data-play="${k}" title="Poner esta canción al aire ahora y seguir con las de abajo" aria-label="Reproducir ahora: ${esc(x.t)}">▶</button><span class="qn">${k+1}</span></td><td><span class="tt">${esc(x.t)}</span>${k===0?'<span class="sig">SIGUE</span>':''}</td><td class="h hh">${h}</td><td><span class="tag ${orgCl(x)}">${orgOf(x)}</span></td><td class="d">${du?mmss(du):'--:--'}</td></tr>`;}).join('');
  nxPanel();
  if(rows===qKey)return;qKey=rows;$('#queue').innerHTML=rows;$('#qempty').hidden=Q.length>0;
  $('#qn').textContent=Q.length+(Q.length===1?' pista':' pistas');
  const unk=Q.some(x=>!durOf(x)&&!esNube(x)),nub=Q.some(x=>!durOf(x)&&esNube(x));$('#qTot').textContent=`${Q.length} ${Q.length===1?'pista':'pistas'} · Duración total ${fmtT(tot)}${unk&&Q.length?' (calculando…)':nub?' + las de la nube':''}`;}
function nxPanel(){const x=Q[0],du=x&&durOf(x);
  $('#nxT').textContent=$('#nx1').textContent=x?x.t:'Música del sistema';$('#nxT').title=x?x.t:'';
  let t2=0;$('#nxMore').innerHTML=Q.slice(1,11).map((y,k)=>`<li><b>${k+2}</b><span>${esc(y.t)}</span><i>${durOf(y)?mmss(durOf(y)):'--:--'}</i></li>`).join('')+(Q.length>11?`<li><b></b><span class="muted">y ${Q.length-11} más en la lista</span></li>`:'');
  $('#nxS').textContent=x?`Duración ${du?mmss(du):'--:--'} · ${x.k!=='m'?'Música del sistema':!esNube(x)?'Laptop':MINE[x.i].pre?'☁️ Nube · lista para sonar':MINE[x.i].bajando?'☁️ Descargando de la nube…':'☁️ Nube'}`:'La lista está vacía: al terminar sigue la música del sistema';}
async function playItem(x){if(extDJ){aviso('🎚 La Mesa DJ está al aire. Para poner música desde aquí, toca «🏁 Devolver al canal» en la mesa.',true);return;}if(!S.control){S.control=true;paint();hola();}
  if(!tvOk()||!tvSnd)return soloItem(x);   // sin transmisión, o con su sonido apagado: suena aquí
  if(soloOn||pasando){clearTimeout(paseT);pasando=false;soloStop();hola();}airM=x;
  if(x.k==='u'){const u=SYS[x.i]?.src,j=srcs.indexOf(u);if(j>=0)return cmdTV('dj-song',{i:j});
    try{const b=await fetch(u).then(r=>r.blob());return cmdTV('dj-file',{file:b,title:SYS[x.i].title});}catch{return;}}
  if(x.k==='s')cmd('dj-song',{i:x.i});else{const m=MINE[x.i];if(!m)return;try{const f=await fileOf(m);aviso(`⏳ Cargando «${m.t}»…`);
    // copia en memoria: así la ventana de transmisión la recibe siempre, venga de una carpeta o de «Agregar canciones»
    const buf=await f.arrayBuffer(),ext=(f.name.split('.').pop()||'').toLowerCase();
    const type=f.type||({mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',wav:'audio/wav',ogg:'audio/ogg',oga:'audio/ogg',opus:'audio/ogg',flac:'audio/flac',webm:'audio/webm'}[ext]||'audio/mpeg');
    cmd('dj-file',{file:new Blob([buf],{type}),title:m.t});djWait=setTimeout(()=>aviso('⚠️ La ventana de transmisión no respondió. ¿Está abierta en este mismo navegador?',true),5000);}
  catch(e){aviso(`⚠️ No pude leer «${m.t}» de ${m.c?'la nube':'tu laptop'} (${e.name||e}). Vuelve a abrir la carpeta o agrégala con «➕ Agregar canciones».`,true);}}}
let djWait=0;
function aviso(t,mal){const el=$('#djMsg');if(!el)return;el.textContent=t;el.style.color=mal?'#ff9a9a':'';el.hidden=!t;clearTimeout(el._t);if(!mal)el._t=setTimeout(()=>{el.hidden=true;},4000);}
function next(){if(Q.length){playItem(Q.shift());qList();}else cmd('dj-next');}
/* ▶ Reproducir desde aquí: la canción elegida sale al aire ya y la lista sigue con las de abajo, en orden, hasta el final.
   Las que estaban antes no se pierden: pasan al final de la lista. */
function playFrom(k){if(!Q[k])return;const before=Q.splice(0,k),x=Q.shift();Q.push(...before);SELQ=-1;qKey='';qList();playItem(x);
  aviso(`▶ Al aire: «${x.t}». Sigue la lista en orden${before.length?` (las ${before.length} de arriba pasaron al final)`:''}.`);}
const itemOf=code=>code[0]==='s'?{k:'s',i:+code.slice(1),t:lista[+code.slice(1)]||''}:code[0]==='u'?{k:'u',i:+code.slice(1),t:SYS[+code.slice(1)]?.title||''}:{k:'m',i:+code.slice(1),t:MINE[+code.slice(1)]?.t||''};
document.addEventListener('click',e=>{const aa=e.target.closest('[data-addall]');if(aa){e.preventDefault();e.stopPropagation();const cs=aa.dataset.addall.split(',').filter(Boolean);
  for(const c of cs){const it=itemOf(c);if(it)Q.push({...it,id:++qid});}qList();aviso(`＋ ${cs.length} ${cs.length===1?'canción':'canciones'} de la carpeta a la lista.`);aa.textContent='✅ Agregadas';setTimeout(()=>{aa.textContent='＋ Todo';},1600);return;}
  const a=e.target.closest('[data-add]');if(a){e.stopPropagation();const it=itemOf(a.dataset.add);Q.push({...it,id:++qid});qList();aviso(`＋ «${it.t}» a la lista.`);return;}
  const up=e.target.closest('[data-up]');if(up){const k=+up.dataset.up;if(k>0){[Q[k-1],Q[k]]=[Q[k],Q[k-1]];qList();}return;}
  const rm=e.target.closest('[data-rm]');if(rm){Q.splice(+rm.dataset.rm,1);qList();return;}
  const li=e.target.closest('#songs [data-i]');if(li){playItem({k:'s',i:+li.dataset.i});return;}
  const lu=e.target.closest('#songs [data-u]');if(lu){playItem({k:'u',i:+lu.dataset.u,t:SYS[+lu.dataset.u]?.title||''});return;}
  const lm=e.target.closest('#mine [data-m]');if(lm){playItem({k:'m',i:+lm.dataset.m});return;}
  const qp=e.target.closest('#queue [data-play]');if(qp){e.stopPropagation();playFrom(+qp.dataset.play);return;}
  const lq=e.target.closest('#queue tr[data-q]');if(lq){const k=+lq.dataset.q,dbl=dblTest('q'+k);if(dbl){playFrom(k);return;}SELQ=k;TSEL=null;qKey='';qList();treeSel();return;}
  const tf=e.target.closest('#tree .f');if(tf){const c=tf.dataset.t;if(dblTest('t'+c)){Q.push({...itemOf(c),id:++qid});qList();aviso(`＋ «${itemOf(c).t}» a la lista.`);return;}TSEL=c;SELQ=-1;qKey='';qList();treeSel();}});
let dblLast={k:'',t:0};function dblTest(k){const n=performance.now(),r=dblLast.k===k&&n-dblLast.t<380;dblLast={k:r?'':k,t:n};return r;}
$('#nx').addEventListener('click',next);
$('#stop').addEventListener('click',()=>cmd('dj-stop'));
$('#fade').addEventListener('click',()=>{if(!S.control){S.control=true;paint();hola();}if(paused||!last?.song)next();else cmd('dj-fade',{ms:3000});});
$('#addTrack').addEventListener('click',()=>{const d=document.querySelector('#tree details[data-k="mine"]');if(d)d.open=true;$('#treeQ').focus();aviso('Elige canciones en el Explorador de audio: doble clic, ＋ o arrástralas a la lista.');});
/* Disparo rapido (F1-F4) */
function shoot(k){cmd('disparo',{k});const b=$(`[data-sh="${k}"]`);b?.classList.add('fire');setTimeout(()=>b?.classList.remove('fire'),600);}
$$('[data-sh]').forEach(b=>b.addEventListener('click',()=>shoot(b.dataset.sh)));
const CUNAS=['id','cortina','campanas','aplausos','transicion','separador','aviso','cierre','hora'];
addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea,dialog'))return;let k={F1:'cortina',F2:'campanas',F3:'id',F4:'cierre'}[e.key];
  if(!k&&/^[1-9]$/.test(e.key)&&!e.ctrlKey&&!e.altKey&&!e.metaKey)k=CUNAS[+e.key-1];if(k){e.preventDefault();shoot(k);return;}
  if((e.key==='Delete'||e.key==='Supr')&&SELQ>=0){e.preventDefault();$('#tbDel').click();}});$('#qclear').addEventListener('click',()=>{Q=[];SELQ=-1;qList();});$('#q').addEventListener('input',()=>{mineList();});
$('#djOn').addEventListener('change',hola);
$('#files').addEventListener('change',e=>{let n=0;for(const f of e.target.files)if(AUD.test(f.name)||/^audio\//.test(f.type)){MINE.push({t:nameOf(f),f,d:'Agregadas'});n++;}e.target.value='';mineList();treeList(true);if(n)aviso(`💻 ${n} ${n===1?'canción agregada':'canciones agregadas'} al Explorador de audio.`);});
/* Carpeta de música: se recuerda (IndexedDB) para abrirla con un toque la próxima vez */
const idb=()=>new Promise((ok,ko)=>{const r=indexedDB.open('aldea-consola',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);});
const kv=async(k,v)=>{const db=await idb();return new Promise(ok=>{const tx=db.transaction('kv',v===undefined?'readonly':'readwrite'),st=tx.objectStore('kv');const r=v===undefined?st.get(k):st.put(v,k);r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null);});};
/* Lee una carpeta (laptop o nube). Al volver a leerla, cada canción conserva su número; las que faltan se ocultan. */
async function leer(h,base,c){const name=h.name||'Carpeta',ya=new Map(MINE.filter(m=>m.key?.startsWith(base)).map(m=>[m.key,m])),vis=new Set();let n=0;
  const anda=async(dir,pre)=>{for await(const [f,e] of dir.entries()){if(e.kind==='directory')await anda(e,(pre?pre+' / ':'')+f);else if(AUD.test(f)){const key=base+name+'|'+pre+'|'+f,m=ya.get(key);vis.add(key);n++;
    if(m){m.h=e;m.x=false;}else MINE.push({t:f.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim(),h:e,d:pre?name+' / '+pre:name,key,c});}}};
  await anda(h,'');for(const m of MINE)if(m.key?.startsWith(base)&&!vis.has(m.key))m.x=true;return n;}
let dirName='Carpeta',dirH=null;
async function openDir(h){dirH=h;dirName=h.name||'Carpeta';const n=await leer(h,'d|');mineList();treeList(true);$('#dirAgain').hidden=true;aviso(`📂 «${dirName}»: ${n} canciones en el Explorador de audio.`);}
$('#dir').addEventListener('click',async()=>{if(!window.showDirectoryPicker){$('#files').click();return;}try{const h=await showDirectoryPicker({id:'aldea-musica',mode:'read'});await kv('dir',h);await openDir(h);}catch{}});
(async()=>{try{const h=await kv('dir');if(!h)return;const b=$('#dirAgain');b.hidden=false;b.textContent=`📂 Volver a abrir «${h.name}»`;
  b.onclick=async()=>{if((await h.requestPermission?.({mode:'read'}))==='granted'||(await h.queryPermission?.({mode:'read'}))==='granted')openDir(h);};}catch{}})();
/* ☁️ Nube: carpetas de Google Drive, OneDrive, Dropbox o iCloud tal como las muestra su programa en esta computadora */
let NUBE=[];const nubeSave=()=>kv('nube',NUBE.map(({id,h})=>({id,h})));
async function nubeLeer(u){u.lee=true;treeList(true);try{u.n=await leer(u.h,'c'+u.id+'|',true);u.ok=true;}catch(e){u.ok=false;throw e;}finally{u.lee=false;mineList();treeList(true);}}
async function nubeAbrir(u){try{if((await u.h.requestPermission?.({mode:'read'}))==='denied')return;await nubeLeer(u);aviso(`☁️ «${u.h.name}»: ${u.n} ${u.n===1?'canción':'canciones'} en «Mi nube».`);}catch(e){aviso(`⚠️ No pude leer «${u.h.name}». ¿Está abierto el programa de la nube?`,true);}}
$('#tbNube').addEventListener('click',()=>$('#dlgNube').showModal());$('#nubeX').addEventListener('click',()=>$('#dlgNube').close());
$('#nubeGo').addEventListener('click',async()=>{if(!window.showDirectoryPicker){$('#dlgNube').close();aviso('Para usar la nube abre la consola en Chrome o Edge, en una computadora.',true);return;}
  let h;try{h=await showDirectoryPicker({id:'aldea-nube',mode:'read'});}catch(e){if(e.name!=='AbortError')aviso('⚠️ No se pudo abrir esa carpeta. Elige una carpeta que esté dentro de tu nube.',true);return;}
  $('#dlgNube').close();for(const u of NUBE)if(await u.h.isSameEntry?.(h)){await nubeAbrir(u);return;}
  const u={id:Date.now().toString(36),h};NUBE.push(u);nubeSave();await nubeAbrir(u);const d=document.querySelector('#tree details[data-k="nube"]');if(d){d.open=true;d.scrollIntoView({block:'nearest'});}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-nube]');if(!b)return;e.preventDefault();const [a,id]=b.dataset.nube.split(':'),u=NUBE.find(x=>x.id===id);
  if(a==='add')$('#dlgNube').showModal();else if(a==='abrir'&&u)nubeAbrir(u);
  else if(a==='quitar'&&u){NUBE=NUBE.filter(x=>x!==u);nubeSave();for(const m of MINE)if(m.key?.startsWith('c'+u.id+'|'))m.x=true;mineList();treeList(true);aviso(`«${u.h.name}» ya no está en el Explorador. Tus archivos siguen en la nube.`);}});
(async()=>{try{NUBE=(await kv('nube'))||[];for(const u of NUBE)if((await u.h.queryPermission?.({mode:'read'}))==='granted')await nubeLeer(u).catch(()=>{});treeList(true);}catch{}})();
qList();
$('#mvol').addEventListener('input',e=>{$('#mvol2').value=e.target.value;volTxt(+e.target.value);cmd('musicvol',{v:+e.target.value,show:true});});
$$('[data-m]').forEach(b=>b.addEventListener('click',()=>cmd(b.dataset.m)));
addEventListener('pagehide',()=>{S.control=false;S.lay='';hola();});
/* 🌐 En la web: renueva transmision.conduce_hasta cada 45 s mientras tienes el control (vence a los 2 min si cierras). */
$('#ytl').value=LS('ytl')||'';$('#web').checked=LS('web')!=='0';
$('#ytl').addEventListener('change',e=>{LS('ytl',e.target.value.trim());webSync(true);});
$('#web').addEventListener('change',e=>{LS('web',e.target.checked?'1':'0');webSync(true);});
let webOn=false,webT=0,sbA=null;
async function adm(){if(sbA)return sbA;const db=window.ALDEA_DB;if(!db?.configured)throw new Error('Supabase no está conectado.');
  if(!(await db.adminVerified?.()))throw new Error('Entra primero a /admin en este navegador para mostrar tu en vivo en la web.');return sbA=await db.adminClient();}
async function webSync(force){
  const want=S.control&&$('#web').checked&&!!$('#ytl').value.trim(),w=$('#webSt');
  if(!want&&!webOn&&!force){w.textContent=S.control&&$('#web').checked&&!$('#ytl').value.trim()?'Pega el enlace de tu en vivo de YouTube para que salga en la web.':'';return;}
  try{const c=await adm();
    const {error}=await c.from('transmision').update(want?{conduce_hasta:new Date(Date.now()+120000).toISOString(),conduce_video:$('#ytl').value.trim()}:{conduce_hasta:null}).eq('id',1);
    if(error)throw error;webOn=want;w.style.color='';w.textContent=want?'🔴 Tu en vivo se está viendo dentro de la web.':'La web muestra la programación automática.';}
  catch(e){w.style.color='#ff9a9a';w.textContent=/conduce_|column/i.test(e.message||'')?'Falta preparar Supabase: ejecuta supabase/actualizacion-en-vivo-web.sql.':(e.message||String(e));}
}
setInterval(()=>webSync(false),45000);
const take0=$('#take');take0.addEventListener('click',()=>setTimeout(()=>webSync(true),50));
$$('[data-lay]').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>webSync(true),50)));
addEventListener('pagehide',()=>{if(webOn&&sbA)sbA.from('transmision').update({conduce_hasta:null}).eq('id',1).then(()=>{},()=>{});});

/* 🌦 Clima y hora en vivo (Open-Meteo, sin clave): el narrador de la transmisión dice lugar, hora, clima y temperatura. */
const WMO={0:['Despejado','el cielo está despejado'],1:['Mayormente despejado','el cielo está mayormente despejado'],2:['Parcialmente nublado','el cielo está parcialmente nublado'],3:['Nublado','el cielo está nublado'],45:['Niebla','hay niebla'],48:['Niebla helada','hay niebla helada'],51:['Llovizna ligera','cae una llovizna ligera'],53:['Llovizna','cae una llovizna'],55:['Llovizna intensa','cae una llovizna intensa'],56:['Llovizna helada','cae una llovizna helada'],57:['Llovizna helada','cae una llovizna helada'],61:['Lluvia ligera','cae una lluvia ligera'],63:['Lluvia','está lloviendo'],65:['Lluvia fuerte','llueve con fuerza'],66:['Lluvia helada','cae una lluvia helada'],67:['Lluvia helada','cae una lluvia helada fuerte'],71:['Nevada ligera','cae una nevada ligera'],73:['Nieve','está nevando'],75:['Nevada fuerte','nieva con fuerza'],77:['Granizo fino','cae granizo fino'],80:['Chubascos','hay chubascos'],81:['Chubascos','hay chubascos'],82:['Chubascos fuertes','hay chubascos fuertes'],85:['Chubascos de nieve','hay chubascos de nieve'],86:['Chubascos de nieve','hay chubascos de nieve fuertes'],95:['Tormenta eléctrica','hay tormenta eléctrica'],96:['Tormenta con granizo','hay tormenta con granizo'],99:['Tormenta con granizo','hay tormenta con granizo']};
const WICO=(c,day)=>c>=95?'⛈️':c>=71&&c<=77||c===85||c===86?'❄️':c>=51&&c<=67||c>=80?'🌧️':c===45||c===48?'🌫️':c===3?'☁️':c===2||c===1?(day?'⛅':'☁️'):(day?'☀️':'🌙');
const WX_PLACES=[['santa','🛷 Donde está Santa ahora (24 de diciembre)'],['-12.046,-77.043','Lima, Perú'],['-13.532,-71.967','Cusco, Perú'],['-16.409,-71.537','Arequipa, Perú'],['-8.112,-79.029','Trujillo, Perú'],['-3.749,-73.253','Iquitos, Perú'],['-6.771,-79.841','Chiclayo, Perú'],['-15.84,-70.02','Puno, Perú'],
 ['66.503,25.729','Rovaniemi, Laponia (Finlandia)'],['89.9,0','Polo Norte'],['19.433,-99.133','Ciudad de México, México'],['4.711,-74.072','Bogotá, Colombia'],['-0.18,-78.468','Quito, Ecuador'],['-16.5,-68.15','La Paz, Bolivia'],['-33.449,-70.669','Santiago, Chile'],['-34.604,-58.382','Buenos Aires, Argentina'],['-23.55,-46.633','São Paulo, Brasil'],['10.481,-66.904','Caracas, Venezuela'],['40.417,-3.704','Madrid, España'],['40.713,-74.006','Nueva York, Estados Unidos'],['25.762,-80.192','Miami, Estados Unidos'],['31.778,35.235','Jerusalén'],['35.68,139.69','Tokio, Japón']];
let wxExtra=[],wxLast=null,wxRuta=null;
const wxSel=$('#wxSel');
function wxOpts(){const v=wxSel.value||LS('wx')||'santa';wxSel.innerHTML=[...wxExtra,...WX_PLACES].map(([k,n])=>`<option value="${esc(k)}">${esc(n)}</option>`).join('');wxSel.value=[...wxExtra,...WX_PLACES].some(x=>x[0]===v)?v:'santa';}
wxOpts();wxSel.addEventListener('change',()=>LS('wx',wxSel.value));
async function wxSanta(){
  if(!wxRuta)wxRuta=await fetch('entrega-de-regalos/ruta.json').then(r=>r.json());
  const R=wxRuta,t=Date.now()/1e3-R.start;
  if(t<0||t>R.end)return{lat:89.9,lon:0,name:'el Polo Norte',label:'Polo Norte',santa:t<0?'antes':'despues'};
  let lo=0,hi=R.places.length-1;if(t<R.places[0][4])return{lat:89.9,lon:0,name:'el Polo Norte',label:'Polo Norte',santa:'despega'};
  while(lo<hi){const m=(lo+hi+1)>>1;if(R.places[m][4]<=t)lo=m;else hi=m-1;}
  const p=R.places[lo],c=R.countries[p[1]][0];return{lat:p[2],lon:p[3],name:`${p[0]}, ${c}`,label:`${p[0]}, ${c}`,santa:'vuela'};
}
async function wxPlace(){
  const v=wxSel.value;if(v==='santa')return wxSanta();
  const [lat,lon]=v.split(',').map(Number);const n=wxSel.selectedOptions[0]?.textContent||'';return{lat,lon,name:n.replace(/ \(.*\)$/,''),label:n};
}
function wxHora(off){const d=new Date(Date.now()+off*1e3);const h=d.getUTCHours(),m=d.getUTCMinutes();const h12=h%12||12,ap=h<12?'am':'pm';
  return{txt:`${h12}:${String(m).padStart(2,'0')} ${ap}`,dicho:`${h12===1?'Es la':'Son las'} ${h12}:${String(m).padStart(2,'0')} ${ap}`};}
async function wxGet(){
  const P=await wxPlace();$('#wxBox').textContent='Consultando el clima de '+P.label+'…';
  const u=`https://api.open-meteo.com/v1/forecast?latitude=${P.lat}&longitude=${P.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&timezone=auto`;
  const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();const c=j.current;if(!c)throw new Error('sin datos');
  const w={lugar:P.label,t:Math.round(c.temperature_2m),st:Math.round(c.apparent_temperature),hum:Math.round(c.relative_humidity_2m),vto:Math.round(c.wind_speed_10m),code:c.weather_code,day:!!c.is_day};
  const [lab,frase]=WMO[w.code]||['',''];w.desc=lab;w.ico=WICO(w.code,w.day);const H=wxHora(j.utc_offset_seconds||0);w.hora=H.txt;
  const g=x=>Math.abs(x)===1?`${x} grado`:`${x} grados`;
  const intro=P.santa==='vuela'?`¡Santa va volando ahora mismo sobre ${P.name}! `:P.santa==='antes'?'Santa todavía está en el Polo Norte, preparando el trineo. ':P.santa==='despues'?'Santa ya volvió a casa, al Polo Norte. ':P.santa==='despega'?'¡Santa está por despegar del Polo Norte! ':'';
  const lugar=P.santa==='vuela'?'Allí':P.santa?'En el Polo Norte':`En ${P.name},`;
  const hora=$('#wxHora').checked?H.dicho.replace(/^Es/,'es').replace(/^Son/,'son'):'';
  const cielo=frase?(hora?` y ${frase}`:` ${frase}`):'';
  w.dicho=`${intro}${lugar} ${hora}${cielo}. La temperatura es de ${g(w.t)}, con una sensación térmica de ${g(w.st)}. Humedad del ${w.hum} por ciento y viento de ${w.vto} kilómetros por hora.`.replace(/\s+/g,' ').replace(/, \./,'.').replace(/ \./,'.');
  wxLast=w;$('#wxBox').innerHTML=`${w.ico} <b>${w.t} °C</b> · ${esc(w.lugar)}<br>${esc(w.desc)} · sensación ${w.st} °C · humedad ${w.hum} % · viento ${w.vto} km/h${$('#wxHora').checked?' · 🕒 '+esc(w.hora):''}`;
  $('#wxTxt').textContent='🗣 '+w.dicho;return w;
}
async function wxGo(decir){
  const b=$('#wxSay');b.disabled=true;
  try{const w=await wxGet();cmd('clima',{w:{lugar:w.lugar,t:w.t,st:w.st,hum:w.hum,vto:w.vto,ico:w.ico,desc:w.desc,hora:$('#wxHora').checked?w.hora:'',dicho:decir?w.dicho:'',card:$('#wxCard').checked}});}
  catch(e){$('#wxBox').textContent='No se pudo consultar el clima ('+(e.message||e)+'). Revisa tu internet y vuelve a intentar.';}
  finally{b.disabled=false;}
}
$('#wxSay').addEventListener('click',()=>wxGo(true));$('#wxShow').addEventListener('click',()=>wxGo(false));$('#wxHide').addEventListener('click',()=>cmd('clima-off'));$('#hora').addEventListener('click',()=>cmd('hora'));
async function wxFind(){const q=$('#wxQ').value.trim();const ol=$('#wxRes');if(q.length<2)return;ol.innerHTML='<li>Buscando…</li>';
  try{const j=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=es&format=json`).then(r=>r.json());
    const rs=j.results||[];if(!rs.length){ol.innerHTML='<li>No encontré ese lugar. Prueba con otro nombre.</li>';return;}
    ol.innerHTML=rs.map((x,i)=>`<li data-i="${i}"><span>${esc([x.name,x.admin1,x.country].filter(Boolean).filter((v,k,a)=>a.indexOf(v)===k).join(', '))}</span></li>`).join('');
    ol.querySelectorAll('li').forEach(li=>li.addEventListener('click',()=>{const x=rs[+li.dataset.i];const k=`${x.latitude.toFixed(3)},${x.longitude.toFixed(3)}`;
      wxExtra=[[k,`${x.name}, ${x.country||''}`.replace(/, $/,'')],...wxExtra.filter(e=>e[0]!==k)].slice(0,6);wxSel.value='';wxOpts();wxSel.value=k;LS('wx',k);ol.innerHTML='';$('#wxQ').value='';}));}
  catch{ol.innerHTML='<li>No se pudo buscar. Revisa tu internet.</li>';}}
$('#wxFind').addEventListener('click',wxFind);$('#wxQ').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();wxFind();}});
let wxAutoT=0;setInterval(()=>{if(!$('#wxAuto').checked||!S.control){wxAutoT=Date.now();return;}if(Date.now()-wxAutoT>=(+$('#wxMin').value||15)*60e3){wxAutoT=Date.now();wxGo(true);}},5000);
paint();devs().catch(()=>{});if(S.autoOn)micOn();else micSay(MIC_OFF);if(LS('sens'))$('#sens').value=LS('sens');$('#sens').addEventListener('input',e=>LS('sens',e.target.value));   // 🎙 la detección de voz solo se activa si marcas la casilla (se recuerda en este dispositivo)
/* 🔈 Sin ventana de transmisión, la consola suena sola (como Winamp): OBS la capta con «Audio del escritorio».
   En cuanto abres la ventana de transmisión, lo que pongas suena allí y se ve en pantalla. */
function tvOk(){return Date.now()-seen<6000;}
const SYS=(()=>{const L=window.ALDEA_LIVE||{},seenS=new Set(),out=[];for(const [g,arr] of [['Laponia',L.laponiaMusica||[]],['Música navideña',L.musica||[]]])for(const t of arr)if(t?.src&&!seenS.has(t.src)){seenS.add(t.src);out.push({title:t.title||t.src,src:t.src,g});}return out;})();
const solo=new Audio();solo.preload='auto';let soloOn=false,soloInfo=null,soloUrl='',soloFadeT=0;
function soloStop(){soloOn=false;clearInterval(soloFadeT);solo.pause();if(soloUrl){URL.revokeObjectURL(soloUrl);soloUrl='';}soloInfo=null;}
function soloVol(){solo.volume=Math.max(0,Math.min(1,(+$('#mvol').value||0)/100*(hablar()&&S.control?duckV():1)*(soloInfo?.k??1)));}
async function soloItem(x,desde=0){
  if(extDJ){aviso('🎚 La Mesa DJ está al aire. Para poner música desde aquí, toca «🏁 Devolver al canal» en la mesa.',true);return;}
  try{let src,title=x.t;
    if(x.k==='m'){const m=MINE[x.i];if(!m)return;const f=await fileOf(m);title=m.t;if(soloUrl)URL.revokeObjectURL(soloUrl);soloUrl=URL.createObjectURL(f);src=soloUrl;}
    else if(x.k==='u'){src=SYS[x.i]?.src;title=SYS[x.i]?.title;}
    else if(x.k==='s'){src=srcs[x.i];title=lista[x.i];}
    if(!src)return;clearInterval(soloFadeT);soloInfo={t:title,src:x.k==='m'?'':src,local:x.k==='m',k:1};soloOn=true;soloX=x;solo.src=src;soloVol();hola();
    if(desde>0)solo.addEventListener('loadedmetadata',()=>{solo.currentTime=Math.min(desde,Math.max(0,solo.duration-1));},{once:true});
    await solo.play();aviso(desde>0?`🔈 «${title}» sigue sonando aquí: la ventana de transmisión se cerró.`:`🔈 Suena «${title}» aquí en la consola.`);sysList();hola();
  }catch(e){aviso(`⚠️ No se pudo reproducir «${x.t}» (${e.name||e}). Prueba con MP3 o M4A.`,true);}
}
solo.addEventListener('ended',()=>{next();soloFading=false;});
/* 🔁 Pase sin cortes: si abres la transmisión con una canción sonando aquí, la misma canción sigue allá en el mismo segundo;
   recién cuando ya suena allá, se apaga aquí. Si la ventana se cierra, la canción vuelve a la consola. */
let tvSnd=true,tvVivo=false,pasando=false,paseT=0,paseAt=0,soloX=null,airM=null;
const soloEst=()=>({song:soloInfo?.t||'',local:!!soloInfo?.local,src:soloInfo?.src||'',i:-1,ct:solo.currentTime||0,dur:Number.isFinite(solo.duration)?solo.duration:0,paused:solo.paused,snd:true});
async function pase(d){if(pasando||solo.paused||extDJ||!S.control||!d.on||Date.now()-paseAt<8000)return;paseAt=Date.now();
  const inf=soloInfo,j=inf?.src?srcs.indexOf(inf.src):-1;let file=null;
  if(j<0)try{file=await fetch(solo.src).then(r=>r.blob());}catch{return;}
  if(!soloOn||soloInfo!==inf||pasando||solo.paused)return;
  if(Number.isFinite(solo.duration)&&solo.duration-solo.currentTime<6)return;   // ya termina: la siguiente sale directo en la transmisión
  pasando=true;airM=soloX;cmdTV(j>=0?'dj-song':'dj-file',{...(j>=0?{i:j}:{file,title:inf.t}),desde:solo.currentTime,pase:true});paseT=setTimeout(()=>paseFin(false),6000);}
function paseFin(ok){clearTimeout(paseT);if(!pasando)return;if(!ok){pasando=false;hola();return;}
  const t0=performance.now(),inf=soloInfo;clearInterval(soloFadeT);soloFadeT=setInterval(()=>{if(soloInfo!==inf){clearInterval(soloFadeT);return;}const k=Math.max(0,1-(performance.now()-t0)/500);inf.k=k;soloVol();if(k<=0){soloStop();pasando=false;hola();aviso(`📺 «${inf.t}» sigue en la ventana de transmisión.`);}},40);}
function rescate(){if(!tvVivo)return;tvVivo=false;const L=last;if(soloOn){if(pasando)paseFin(false);return;}
  if(!L?.song||L.paused||L.ext||L.solo||extDJ||!(S.control||window.RADIO_APP?.on))return;
  if(L.local){if(airM)soloItem(airM,L.ct||0);}else if(srcs[L.i])soloItem({k:'s',i:L.i,t:L.song},L.ct||0);}
let soloFading=false;
function soloCmd(c,x){
  if(c==='disparo'){const f=CUNAS.includes(x.k)?x.k+'.mp3':'';const vz={id:'Estás viendo CUBAS TV. La aldea mágica.',cierre:'Gracias por acompañarnos en CUBAS TV. ¡Nos vemos en la próxima emisión!',hora:'En CUBAS TV '+horaDicha()+', hora de Perú.'}[x.k];if(vz)setTimeout(()=>hablaLocal(vz),x.k==='id'?1200:x.k==='hora'?900:2500);if(f){const a=new Audio('assets/en-vivo/disparos/'+f);a.volume=.9;if(soloInfo){soloInfo.k=.3;soloVol();}a.onended=a.onerror=()=>{if(soloInfo){soloInfo.k=1;soloVol();}};a.play().catch(()=>{});}return true;}
  if(c==='musicvol'){soloVol();return true;}
  if(!soloOn&&c!=='dj-next')return false;
  if(c==='dj-pause'){solo.pause();return true;}
  if(c==='dj-play'){solo.play().catch(()=>{});return true;}
  if(c==='dj-stop'){solo.pause();solo.currentTime=0;return true;}
  if(c==='dj-seek'){solo.currentTime=Math.max(0,+x.t||0);return true;}
  if(c==='dj-fade'){clearInterval(soloFadeT);const t0=performance.now();soloFadeT=setInterval(()=>{const k=Math.max(0,1-(performance.now()-t0)/3000);if(soloInfo){soloInfo.k=k;soloVol();}if(k<=0){clearInterval(soloFadeT);solo.pause();next();}},60);return true;}
  if(c==='dj-next'||c==='dj-prev'){if(!SYS.length)return true;const j=SYS.findIndex(t=>t.src===soloInfo?.src);const n=((j<0?0:j+(c==='dj-next'?1:-1))%SYS.length+SYS.length)%SYS.length;soloItem({k:'u',i:n,t:SYS[n].title});return true;}
  return false;
}
setInterval(()=>{if(extDJ&&Date.now()-extDJ.at>9000)extDJ=null;if(!tvOk())rescate();if(soloOn&&!pasando)soloVol();
  if(tvOk()){if(soloOn&&last)render(last=Object.assign({...last,lista:null,solo:false},soloEst()));return;}
  if(extDJ&&!soloOn){render({song:extDJ.t,ext:true,local:false,src:'',i:-1,ct:extDJ.ct+(Date.now()-extDJ.at)/1000,dur:extDJ.dur,paused:false,musica:+$('#mvol').value,on:S.control,snd:true,solo:true});return;}
  render({song:soloOn?soloInfo?.t||'':'',local:!!soloInfo?.local,src:soloInfo?.src||'',i:-1,ct:solo.currentTime||0,dur:Number.isFinite(solo.duration)?solo.duration:0,paused:!soloOn||solo.paused,musica:+$('#mvol').value,on:S.control,snd:true,solo:true});},300);
$('#openTv').addEventListener('click',()=>window.open('en-vivo-youtube.html?obs=1&lang=es','santa-horizontal','popup=yes,width=1280,height=760'));
$('#mvol').value=LS('mvol')||80;$('#mvol').addEventListener('change',e=>LS('mvol',e.target.value));$('#mvol2').addEventListener('change',e=>LS('mvol',e.target.value));$('#mvol2').value=$('#mvol').value;volTxt(+$('#mvol').value);

/* 📹 Vista previa de la cámara en la consola (solo la ves tú) + «Salir en cámara ahora» */
let pvS={1:null,2:null},pvIds={1:'',2:''};
async function pvCam(n,id){if(pvS[n]&&pvIds[n]===id)return;pvS[n]?.getTracks().forEach(t=>t.stop());pvS[n]=null;
  try{pvS[n]=await navigator.mediaDevices.getUserMedia({video:{deviceId:id?{exact:id}:undefined,width:{ideal:1280},height:{ideal:720}},audio:false});pvIds[n]=id;$('#pv'+n).srcObject=pvS[n];$('#pvMsg').textContent='';}
  catch(e){$('#pvMsg').textContent=e.name==='NotAllowedError'?'Permite la cámara en esta consola para ver la vista previa (candado de la barra de direcciones).':'No se pudo abrir la cámara '+n+': '+(e.message||e.name);}}
function pvStop(){for(const n of [1,2]){pvS[n]?.getTracks().forEach(t=>t.stop());pvS[n]=null;pvIds[n]='';$('#pv'+n).srcObject=null;}}
function pvPaint(){const m=$('#mon');m.dataset.lay=S.lay;m.classList.toggle('mirror',S.mirror);
  const r=$('#pvRot');r.classList.toggle('on',!!(S.lay&&S.rot&&(S.logo||S.n1.trim()||S.n2.trim())));r.classList.toggle('logo',S.logo);
  r.querySelector('b').innerHTML=(S.logo?'<img src="assets/marca/cubastv.svg" alt="CUBAS TV">':'')+esc(S.n1);r.querySelector('span').textContent=S.n2;
  const p1=$('#pv1');if(S.lay==='libre'){Object.assign(p1.style,{left:S.cx+'%',top:S.cy+'%',width:S.cw+'%',height:S.cw+'%'});Object.assign(r.style,{left:(S.cx+1.2)+'%',top:(S.cy+S.cw-2)+'%',transform:'translateY(-100%)'});}
  else{p1.style.left=p1.style.top=p1.style.width=p1.style.height='';r.style.left=r.style.top=r.style.transform='';}
  $('#camLibre').hidden=S.lay!=='libre';$('#camSize').value=S.cw;$('#camSizeT').textContent=Math.round(S.cw)+'%';
  $('#monTag').textContent=S.lay?(tvOk()&&S.control?'🔴 AL AIRE · así se ve':'VISTA PREVIA · solo tú la ves'):'CÁMARA APAGADA';
  const vis=!$('#p-estudio').hidden;
  if(vis&&S.lay){pvCam(1,S.d1);if(S.lay==='dos')pvCam(2,S.d2);else if(pvS[2]){pvS[2].getTracks().forEach(t=>t.stop());pvS[2]=null;pvIds[2]='';}}else pvStop();
  $('#camSolo').hidden=tvOk();}
setInterval(pvPaint,1000);
for(const ev of ['click','input','change'])document.addEventListener(ev,()=>setTimeout(pvPaint,30));
$('#goCam2').addEventListener('click',()=>{tab('t-estudio');$('#goCam').click();});
$$('.openTv2').forEach(b=>b.addEventListener('click',()=>$('#openTv').click()));
$('#goCam').addEventListener('click',async()=>{
  if(!tvOk())$('#openTv').click();
  S.lay=S.lay||'full';S.control=true;paint();hola();await camList();pvPaint();
  setTimeout(()=>webSync?.(true),50);
  $('#pvMsg').textContent=tvOk()?'🔴 Estás en cámara.':'Abriendo la ventana de transmisión… tócala una vez y permite la cámara.';});


/* 🗂 Explorador de audio: carpetas de tu laptop + música del sistema (doble clic, ＋ o arrastrar = a la lista) */
let TSEL=null,treeKey='';
function treeSel(){$$('#tree .f').forEach(x=>x.classList.toggle('sel',x.dataset.t===TSEL));}
function treeList(force){const q=($('#treeQ').value||'').trim().toLowerCase();
  const k=q+'|'+MINE.length+'|'+SYS.length+'|'+(soloInfo?.src||'')+'|'+(last?.song||'');if(!force&&k===treeKey)return;treeKey=k;
  const open=new Set([...$$('#tree details[open]')].map(d=>d.dataset.k)),first=!$('#tree').children.length;
  const f=(code,t,isNow)=>`<div class="f${TSEL===code?' sel':''}${isNow?' now':''}" role="treeitem" draggable="true" data-t="${code}" title="${esc(t)}"><span>${isNow?'▶ ':''}${esc(t)}</span><button type="button" data-add="${code}" title="Agregar a la lista" aria-label="Agregar a la lista">＋</button></div>`;
  const match=t=>!q||t.toLowerCase().includes(q);
  const det=(key,label,n,inner,def,codes)=>`<details data-k="${esc(key)}"${open.has(key)||(first&&def)||q?' open':''}><summary>${label}<small>${n}</small>${codes&&codes.length?`<button type="button" class="addall" data-addall="${codes.join(',')}" title="Agregar las ${codes.length} canciones de esta carpeta a la lista">＋ Todo</button>`:''}</summary><div class="kids">${inner}</div></details>`;
  const mias=verMias(),nTot=c=>mias.filter(([,m])=>!!m.c===c).length;
  const arma=(c,pk)=>{const groups=new Map();for(const [i,m] of mias){if(!!m.c!==c||!match(m.t))continue;const d=m.d||'Agregadas';if(!groups.has(d))groups.set(d,[]);groups.get(d).push([i,m]);}
  let mine='',nm=0;for(const [d,items] of [...groups].sort((a,b)=>a[0].localeCompare(b[0],'es'))){nm+=items.length;mine+=det(pk+d,'📁 '+esc(d),items.length,items.map(([i,m])=>f('m'+i,m.t,!!last?.local&&last.song===m.t)).join(''),groups.size===1,items.map(([i])=>'m'+i));}return [mine,nm];};
  const [mine,nm]=arma(false,'m/'),[nub,nn]=arma(true,'c/');
  const nubF=NUBE.map(u=>`<div class="nubf"><span>${u.lee?'⏳ Leyendo':u.ok?'✅':'🔒'} ${esc(u.h.name)}</span>${u.ok||u.lee?'':`<button type="button" data-nube="abrir:${u.id}">Reconectar</button>`}<button type="button" data-nube="quitar:${u.id}" title="Quitar del Explorador" aria-label="Quitar ${esc(u.h.name)}">✕</button></div>`).join('')+`<button type="button" class="nubadd" data-nube="add">＋ Conectar ${NUBE.length?'otra carpeta':'Drive, OneDrive o Dropbox'}</button>`;
  const sg=new Map();SYS.forEach((t,i)=>{if(!match(t.title))return;const g=t.g||'Sistema';if(!sg.has(g))sg.set(g,[]);sg.get(g).push([i,t]);});
  let sys='';for(const [g,items] of sg)sys+=det('s/'+g,'📁 '+esc(g),items.length,items.map(([i,t])=>f('u'+i,t.title,soloInfo?.src===t.src||(!!last&&!last.local&&last.song===t.title))).join(''),false,items.map(([i])=>'u'+i));
  $('#tree').innerHTML=det('mine','💻 Mi música (laptop)',nm,mine||`<div class="empty">${nTot(false)?'Sin resultados.':'Toca «📂 Abrir carpeta» o «➕ Añadir audio».'}</div>`,true)+det('nube','☁️ Mi nube',nn,(q?'':nubF)+(nub||(nTot(true)?'<div class="empty">Sin resultados.</div>':'')),true)+det('sys','🎵 Música del sistema',SYS.length,sys||'<div class="empty">Sin resultados.</div>',true);}
$('#treeQ').addEventListener('input',()=>treeList(true));
$('#treeRef').addEventListener('click',async()=>{for(const u of NUBE)await nubeAbrir(u);if(dirH){try{if((await dirH.requestPermission?.({mode:'read'}))!=='denied')await openDir(dirH);}catch{}}else{const h=await kv('dir').catch(()=>null);if(h){try{if((await h.requestPermission?.({mode:'read'}))==='granted')await openDir(h);}catch{}}else treeList(true);}});
setInterval(()=>treeList(false),1000);

/* Arrastrar: del explorador a la lista, y reordenar la lista */
document.addEventListener('dragstart',e=>{const t=e.target.closest?.('#tree .f');if(t){e.dataTransfer.setData('text/plain','add:'+t.dataset.t);e.dataTransfer.effectAllowed='copy';return;}
  const r=e.target.closest?.('#queue tr[data-q]');if(r){dragging=true;e.dataTransfer.setData('text/plain','mv:'+r.dataset.q);e.dataTransfer.effectAllowed='move';}});
document.addEventListener('dragend',()=>{dragging=false;$$('#queue tr.drop').forEach(x=>x.classList.remove('drop'));qKey='';qList();});
const qw=document.querySelector('.qwrap');
/* Soltar una canción del explorador sobre «En el aire» = suena ahora */
(()=>{const air=document.querySelector('.page.emi .air')||document.querySelector('.air');if(!air)return;
  air.addEventListener('dragover',e=>{if(!dragging){e.preventDefault();air.classList.add('dropok');}});
  air.addEventListener('dragleave',e=>{if(!air.contains(e.relatedTarget))air.classList.remove('dropok');});
  air.addEventListener('drop',e=>{air.classList.remove('dropok');const v=e.dataTransfer.getData('text/plain')||'';if(!v.startsWith('add:'))return;e.preventDefault();const it=itemOf(v.slice(4));if(it){playItem(it);aviso(`▶ «${it.t||''}» al aire.`);}});})();
qw.addEventListener('dragover',e=>{e.preventDefault();$$('#queue tr.drop').forEach(x=>x.classList.remove('drop'));e.target.closest('#queue tr[data-q]')?.classList.add('drop');});
qw.addEventListener('drop',e=>{e.preventDefault();const v=e.dataTransfer.getData('text/plain')||'';const r=e.target.closest('#queue tr[data-q]');let at=r?+r.dataset.q:Q.length;
  if(v.startsWith('add:')){const it=itemOf(v.slice(4));Q.splice(at,0,{...it,id:++qid});aviso(`＋ «${it.t}» a la lista.`);}
  else if(v.startsWith('mv:')){const from=+v.slice(3);if(from!==at&&Q[from]){const [x]=Q.splice(from,1);if(from<at)at--;Q.splice(at,0,x);SELQ=at;}}
  dragging=false;qKey='';qList();});

/* Barra de herramientas */
$('#tbNew').addEventListener('click',()=>{if(Q.length&&!confirm('¿Empezar una lista nueva? Se vacía la lista de reproducción.'))return;Q=[];SELQ=-1;qKey='';qList();});
$('#tbDir').addEventListener('click',()=>$('#dir').click());
$('#tbAdd').addEventListener('click',()=>$('#files').click());
$('#tbDel').addEventListener('click',()=>{if(SELQ<0||!Q[SELQ]){aviso('Selecciona primero una pista de la lista (un clic).');return;}Q.splice(SELQ,1);SELQ=Math.min(SELQ,Q.length-1);qKey='';qList();});
$('#qUp').addEventListener('click',()=>{if(SELQ>0){[Q[SELQ-1],Q[SELQ]]=[Q[SELQ],Q[SELQ-1]];SELQ--;qKey='';qList();}});
$('#qDown').addEventListener('click',()=>{if(SELQ>=0&&SELQ<Q.length-1){[Q[SELQ+1],Q[SELQ]]=[Q[SELQ],Q[SELQ+1]];SELQ++;qKey='';qList();}});
$('#plan').addEventListener('click',()=>tab('t-prog'));
const srcOfItem=x=>x.k==='u'?SYS[x.i]?.src:x.k==='s'?srcs[x.i]:'';
$('#tbSave').addEventListener('click',()=>{if(!Q.length){aviso('La lista está vacía: no hay nada que guardar.');return;}
  LS('lista',JSON.stringify(Q.map(x=>({k:x.k,t:x.t,src:srcOfItem(x)||''}))));
  const m3u=['#EXTM3U',...Q.flatMap(x=>{const du=Math.round(durOf(x)||-1),u=srcOfItem(x);return [`#EXTINF:${du},${x.t}`,u?new URL(u,location.href).href:x.t];})].join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([m3u],{type:'audio/x-mpegurl'}));a.download=`lista-cubastv-${new Date().toISOString().slice(0,10)}.m3u`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  aviso(`💾 Lista guardada (${Q.length} pistas). Se recupera con «Cargar lista».`);});
$('#tbLoad').addEventListener('click',()=>{let L=[];try{L=JSON.parse(LS('lista')||'[]');}catch{}if(!L.length){aviso('Todavía no guardaste ninguna lista.');return;}
  let falt=0;const out=[];for(const x of L){if(x.k==='m'){const i=MINE.findIndex(m=>!m.x&&m.t===x.t);if(i>=0)out.push({k:'m',i,t:x.t,id:++qid});else falt++;}
    else{const i=SYS.findIndex(t=>t.src===x.src);if(i>=0)out.push({k:'u',i,t:SYS[i].title,id:++qid});else{const j=srcs.indexOf(x.src);if(j>=0)out.push({k:'s',i:j,t:x.t,id:++qid});else falt++;}}}
  Q=out;SELQ=-1;qKey='';qList();aviso(falt?`🗂 Lista cargada: ${out.length} pistas. ${falt} de tu laptop no están cargadas: abre su carpeta y vuelve a «Cargar lista».`:`🗂 Lista cargada: ${out.length} pistas.`,!!falt);});
$('#modo').value=LS('modo')||'manual';$('#djAuto').checked=$('#modo').value==='auto';
$('#modo').addEventListener('change',e=>{LS('modo',e.target.value);$('#djAuto').checked=e.target.value==='auto';nxPanel();aviso(e.target.value==='auto'?'🔁 Modo automático: al terminar cada canción entra sola la siguiente de la lista.':'✋ Modo manual: tú eliges y pasas las canciones. Si no intervienes, al terminar entra sola la siguiente de la lista (o la música del sistema), para que nunca quede en silencio.');});

/* 🎧 Preescucha: suena solo en tus audífonos (salida elegida en Ajustes de audio), nunca al aire */
const pre=new Audio();let preUrl='';
function preStop(){pre.pause();if(preUrl){URL.revokeObjectURL(preUrl);preUrl='';}$('#tbPre').setAttribute('aria-pressed','false');}
pre.addEventListener('ended',preStop);
$('#tbPre').addEventListener('click',async()=>{if(!pre.paused){preStop();return;}
  const x=SELQ>=0?Q[SELQ]:TSEL?itemOf(TSEL):null;if(!x){aviso('Selecciona una pista (en la lista o en el explorador) para preescucharla.');return;}
  try{let u=srcOfItem(x);if(x.k==='m'){const m=MINE[x.i];const f=await fileOf(m);preUrl=URL.createObjectURL(f);u=preUrl;}if(!u)return;
    const out=$('#preOut').value;if(out&&pre.setSinkId)await pre.setSinkId(out).catch(()=>{});
    pre.src=u;pre.volume=(+$('#preVol').value||80)/100;await pre.play();$('#tbPre').setAttribute('aria-pressed','true');
    aviso(`🎧 Preescuchando «${x.t}»${out?' en tus audífonos':''}. Toca otra vez «Preescuchar» para parar.`);}
  catch(e){preStop();aviso('⚠️ No se pudo preescuchar: '+(e.message||e.name),true);}});
$('#preVol').addEventListener('input',e=>{pre.volume=(+e.target.value)/100;});
$('#preOut').addEventListener('change',async e=>{LS('preOut',e.target.value);if(pre.setSinkId)await pre.setSinkId(e.target.value).catch(()=>{});});
if(!HTMLMediaElement.prototype.setSinkId)$('#preOutTxt').textContent='Este navegador no deja elegir la salida: usa Edge o Chrome en la laptop.';
$('#tbAudio').addEventListener('click',async()=>{try{await devs();}catch{}$('#dlgAudio').showModal();});
$('#goEstudio').addEventListener('click',()=>{$('#dlgAudio').close();tab('t-estudio');});

/* 📅 Eventos próximos: la parrilla del canal (de la transmisión, o la de la consola si no está abierta) */
const ap12=h=>{const [H,M]=h.split(':').map(Number);return `${H%12||12}:${String(M).padStart(2,'0')} ${H<12?'am':'pm'}`;};
let evKey='';
function evNowSet(t){const e=document.getElementById('evNow');t=(t||'').trim()||'—';if(e&&e.textContent!==t){e.textContent=t;e.title=t;}}
function evList(h){const k=JSON.stringify(h)+limaF.format(new Date()).slice(0,5);if(k===evKey)return;evKey=k;
  const now=limaF.format(new Date()).slice(0,5);let cur=-1;h.forEach((x,i)=>{if(x.h<=now)cur=i;});
  const rows=h.slice(Math.max(0,cur),Math.max(0,cur)+6);
  if(cur>=0)evNowSet(`${h[cur].e||''} ${h[cur].t}`);
  $('#evs').innerHTML=rows.length?rows.map((x,i)=>`<tr class="${i===0&&cur>=0?'now':''}"><td>${esc(ap12(x.h))}</td><td>${esc(x.e||'')} ${esc(x.t)}${i===0&&cur>=0?' <span class="onb">AHORA</span>':''}</td><td class="ty">${esc(x.n||'Programa')}</td></tr>`).join(''):'<tr><td colspan="3" class="muted">Sin eventos para hoy.</td></tr>';}
function evLocal(){if(tvOk())return;const PG=window.ALDEA_PROGRAMA;if(!PG)return;try{
  const h=PG.dayList(null).map(x=>({h:x.h,t:x.titulo||PG.MODOS[x.modo]?.t||x.modo,e:PG.MODOS[x.modo]?.e||'',n:PG.MODOS[x.modo]?.t||''}));evList(h);hoyList(h);
  const R=PG.resolve(null);if(R.next){$('#proxH').textContent=PG.ampm(R.next.start);$('#proxT').textContent=`${R.next.e||''} ${R.next.titulo}`.trim();}
  $('#ahora').textContent=`Ahora en la parrilla: ${R.now.e||''} ${R.now.titulo}`;evNowSet(`${R.now.e||''} ${R.now.titulo}`);}catch{}}
setTimeout(evLocal,400);setInterval(evLocal,30000);

/* 🗣 Voz local (cuando no hay ventana de transmisión) */
function horaDicha(){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Lima',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());
  const H=+p.find(x=>x.type==='hour').value%24,M=+p.find(x=>x.type==='minute').value,h=H%12||12;
  const N=['','una','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce'];
  const mm=M===0?' en punto':M===15?' y cuarto':M===30?' y media':` y ${M}`,per=H<12?' de la mañana':H<19?' de la tarde':' de la noche';
  return `${h===1?'es la':'son las'} ${N[h]}${mm}${per}`;}
function hablaLocal(t){try{const u=new SpeechSynthesisUtterance(t);u.lang='es-PE';const v=speechSynthesis.getVoices().find(v=>/^es/i.test(v.lang));if(v)u.voice=v;speechSynthesis.cancel();speechSynthesis.speak(u);}catch{}}

/* 🎚 Mesa DJ (ventana aparte) */
$('#djOpen').addEventListener('click',()=>{const w=window.open('dj.html','cubastv-dj','popup=yes,width=1600,height=940');if(!w)location.href='dj.html';});
treeList(true);

/* 📺 Cámara en cada en vivo: elige el programa y la cámara sale encima con el diseño sugerido */
let curMode='';const MODO_N={programa:'Programación',colores:'Taller en vivo',musica:'Música',mundo:'Cuentos del mundo',ninos:'Quiz Niños',biblia:'Quiz Bíblico',quiz:'Quiz de genios',biblioteca:'La Biblioteca',terror:'Cuentos de terror',medianoche:'Relatos de misterio'};
$$('#camModos [data-cm]').forEach(b=>b.addEventListener('click',async()=>{
  if(!tvOk()){$('#openTv').click();$('#pvMsg').textContent='Abriendo la ventana de transmisión… tócala una vez, permite la cámara y vuelve a elegir el programa.';}
  S.control=true;S.sw=false;if($('#camSug').checked||!S.lay)S.lay=b.dataset.lay2;paint();hola();await camList();
  if(b.dataset.cm)setTimeout(()=>cmdTV(b.dataset.cm),tvOk()?0:2500);
  pvPaint();setTimeout(()=>webSync?.(true),50);
  $$('#camModos [data-cm]').forEach(x=>x.classList.toggle('on',x===b));
  $('#pvMsg').textContent=tvOk()?`🔴 En cámara · ${b.textContent.replace(b.querySelector('small').textContent,'').trim()} · ${b.querySelector('small').textContent}`:$('#pvMsg').textContent;}));
$('#camOff').addEventListener('click',()=>{S.lay='';paint();hola();pvPaint();$$('#camModos [data-cm]').forEach(x=>x.classList.remove('on'));$('#pvMsg').textContent='Cámara quitada. El programa sigue en pantalla.';});

/* ✋ Cámara libre: arrástrala en el monitor, cambia el tamaño o usa un lugar rápido */
const TK=13;   // espacio de la cinta de abajo (% del alto)
function camSet(x,y,w){S.cw=Math.max(18,Math.min(80,w));S.cx=Math.max(0,Math.min(100-S.cw,x));S.cy=Math.max(0,Math.min(100-S.cw,y));LS('cx',S.cx);LS('cy',S.cy);LS('cw',S.cw);pvPaint();hola();}
$('#camSize').addEventListener('input',e=>{const w=+e.target.value,bottom=S.cy+S.cw>=100-TK-1;camSet(S.cx,bottom?100-TK-w:S.cy,w);});
$$('[data-pos]').forEach(b=>b.addEventListener('click',()=>{const w=S.cw,m=1.5,p=b.dataset.pos;camSet(p[1]==='l'?m:p[1]==='r'?100-w-m:(100-w)/2,p[0]==='b'?100-TK-w:9,w);}));
(()=>{const mon=$('#mon'),v=$('#pv1');let d=null;
  v.addEventListener('pointerdown',e=>{if(S.lay!=='libre')return;v.setPointerCapture(e.pointerId);const r=mon.getBoundingClientRect();d={x0:e.clientX,y0:e.clientY,cx:S.cx,cy:S.cy,W:r.width,H:r.height};});
  v.addEventListener('pointermove',e=>{if(!d)return;camSet(d.cx+(e.clientX-d.x0)/d.W*100,d.cy+(e.clientY-d.y0)/d.H*100,S.cw);});
  const up=()=>{d=null;};v.addEventListener('pointerup',up);v.addEventListener('pointercancel',up);
  mon.addEventListener('wheel',e=>{if(S.lay!=='libre')return;e.preventDefault();camSet(S.cx,S.cy,S.cw+(e.deltaY<0?2:-2));},{passive:false});})();

/* 🎚 Perilla grande de la música y modo «Al hablar»: Automático (baja sola al detectar tu voz) o Manual (tú la mueves) */
(()=>{const mv=$('#mvol'),knob=$('#knob'),A0=-135,A1=135,R=50,P=a=>{const r=(a-90)*Math.PI/180;return [60+R*Math.cos(r),60+R*Math.sin(r)];};
  const arc=(a0,a1)=>{const [x0,y0]=P(a0),[x1,y1]=P(a1);return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 ${a1-a0>180?1:0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;};
  $('#knobT').setAttribute('d',arc(A0,A1));
  function paintK(){const v=+mv.value,a=A0+(A1-A0)*v/100;$('#knobArc').setAttribute('d',v>0?arc(A0,Math.max(A0+.5,a)):'');$('#knobP').setAttribute('transform',`rotate(${a} 60 60)`);$('#knobV').textContent=Math.round(v);knob.setAttribute('aria-valuenow',Math.round(v));}
  function setV(v){v=Math.max(0,Math.min(100,Math.round(v)));if(v===+mv.value)return;mv.value=v;mv.dispatchEvent(new Event('input'));paintK();clearTimeout(setV.t);setV.t=setTimeout(()=>mv.dispatchEvent(new Event('change')),400);}
  let ramp=0;function rampTo(v){clearInterval(ramp);const v0=+mv.value,t0=performance.now();ramp=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/700);setV(v0+(v-v0)*k);if(k>=1)clearInterval(ramp);},60);}
  let drag=null;knob.addEventListener('pointerdown',e=>{e.preventDefault();knob.focus();knob.setPointerCapture(e.pointerId);drag={y:e.clientY,v:+mv.value};clearInterval(ramp);});
  knob.addEventListener('pointermove',e=>{if(drag)setV(drag.v+(drag.y-e.clientY)*.5);});const up=()=>{drag=null;};knob.addEventListener('pointerup',up);knob.addEventListener('pointercancel',up);
  knob.addEventListener('wheel',e=>{e.preventDefault();setV(+mv.value+(e.deltaY<0?3:-3));},{passive:false});
  knob.addEventListener('keydown',e=>{const d={ArrowUp:2,ArrowRight:2,ArrowDown:-2,ArrowLeft:-2,PageUp:10,PageDown:-10}[e.key];if(d){e.preventDefault();e.stopPropagation();setV(+mv.value+d);}});
  mv.addEventListener('input',paintK);$('#mvol2').addEventListener('input',paintK);
  let antes=+(LS('kprev')||80);
  /* «Voy a hablar» guarda el volumen solo si de verdad lo baja (pulsarlo dos veces ya no borra el nivel de antes);
     «Subir música» vuelve a ese nivel y, si la música ya está ahí o más abajo por otra razón, la sube al menos a 80. */
  $('#kDown').addEventListener('click',()=>{const cur=+mv.value,tg=Math.min(cur,+$('#duck').value||20);if(cur>tg+2){antes=cur;LS('kprev',antes);}rampTo(tg);});
  $('#kUp').addEventListener('click',()=>{const cur=+mv.value;let tg=Math.max(antes||0,40);if(tg<=cur+2)tg=Math.max(cur,80);if(tg<=cur){$('#kUp').animate([{transform:'scale(1)'},{transform:'scale(.95)'},{transform:'scale(1)'}],{duration:220});return;}rampTo(tg);});
  function habSet(m){HAB=m;LS('hab',m);$$('[data-hab]').forEach(b=>b.classList.toggle('on',b.dataset.hab===m));$('#mixer').classList.toggle('mxman',m==='manual');
    $('#habTxt').textContent=m==='manual'?'Manual: la música no baja sola. Muévela tú con la perilla o con «Bajar para hablar».':'Automático: cuando hablas, la música baja sola al nivel de «Música al hablar».';hola();}
  $$('[data-hab]').forEach(b=>b.addEventListener('click',()=>habSet(b.dataset.hab)));habSet(HAB);paintK();window.__paintK=paintK;})();
/* 🎚 Mezclador al estilo OBS: barras verticales con medidor de nivel (usa las mismas barras de antes, ocultas) */
(()=>{const box=$('#obsmx');if(!box)return;const mv=$('#mvol'),dk=$('#duck'),sens=$('#sens');
  const SC='<div class="os"><span>0</span><span>-12</span><span>-24</span><span>-36</span><span>-48</span><span>-60</span></div>';
  const CH=[{id:'mus',g:'Global',n:'🎵 Música',inp:mv,mL:'#vuMus',mR:'#vuMusR',nt:'Lo que suena al aire'},
    {id:'duk',g:'Al hablar',n:'🔉 Música al hablar',inp:dk,nt:'Nivel cuando hablas (Automático)'},
    {id:'mic',g:'Mic/Aux',n:'🎙 Micrófono',inp:sens,inv:true,mL:'#vuMic',mR:'#vuMic',nt:'Barra: sensibilidad. Su volumen se sube en OBS'}];
  box.innerHTML=CH.map(c=>`<div class="oc" data-oc="${c.id}"><div class="og">${c.g}</div><div class="on" title="${esc(c.n)}">${c.n}</div><div class="odb" id="odb-${c.id}">--</div>
    <div class="obody"><div class="om"><i><b id="ml-${c.id}"></b></i><i><b id="mr-${c.id}"></b></i></div>${SC}<input type="range" class="vf" id="of-${c.id}" min="${c.inp?.min||0}" max="${c.inp?.max||100}" step="1" aria-label="${esc(c.n)}"></div>
    <div class="ob"><button type="button" id="om-${c.id}" title="${c.id==='mic'?'Detectar mi voz (encendido/apagado)':'Silenciar'}">🔊</button></div><div class="nt">${esc(c.nt)}</div></div>`).join('');
  const pctOf=c=>{const v=+c.inp.value,mn=+c.inp.min||0,mx=+c.inp.max||100;return c.inv?(mx-v)/(mx-mn)*100:(v-mn)/(mx-mn)*100;};
  let antes=80;
  function sync(){for(const c of CH){if(!c.inp)continue;const f=$('#of-'+c.id);if(document.activeElement!==f)f.value=c.inv?(+c.inp.min)+(+c.inp.max)-(+c.inp.value):c.inp.value;
      $('#odb-'+c.id).textContent=c.id==='mic'?`Sens. ${Math.round(pctOf(c))}%`:dB(+c.inp.value);}
    const man=HAB==='manual';$('#of-duk').disabled=man;box.querySelector('[data-oc="duk"]').classList.toggle('off',man);box.querySelector('[data-oc="duk"] .og').textContent=man?'Manual: no baja':'Al hablar';
    $('#om-mus').classList.toggle('mut',+mv.value===0);$('#om-mus').textContent=+mv.value===0?'🔇':'🔊';
    const det=$('#auto').checked;$('#om-mic').classList.toggle('mut',!det);$('#om-mic').textContent=det?'🎙':'🚫';
    box.querySelector('[data-oc="mus"]').classList.toggle('act',S.control);
    $('#airVol').value=mv.value;$('#airVolT').textContent=mv.value;if(document.activeElement!==$('#airDuck'))$('#airDuck').value=dk.value;$('#airDuckT').textContent=dk.value;$('#airDuck').disabled=HAB==='manual';$('#airDuck').title=HAB==='manual'?'En modo Manual la música no baja sola: usa «Voy a hablar»':'';}
  for(const c of CH){$('#of-'+c.id).addEventListener('input',e=>{c.inp.value=c.inv?(+c.inp.min)+(+c.inp.max)-(+e.target.value):e.target.value;c.inp.dispatchEvent(new Event('input'));sync();});
    $('#of-'+c.id).addEventListener('change',()=>c.inp.dispatchEvent(new Event('change')));}
  $('#airDuck').addEventListener('input',e=>{dk.value=e.target.value;dk.dispatchEvent(new Event('input'));dk.dispatchEvent(new Event('change'));sync();});
  $('#airDown').addEventListener('click',()=>{$('#kDown').click();setTimeout(sync,800);});$('#airUp').addEventListener('click',()=>{$('#kUp').click();setTimeout(sync,800);});
  $('#airVol').addEventListener('input',e=>{mv.value=e.target.value;mv.dispatchEvent(new Event('input'));sync();});$('#airVol').addEventListener('change',()=>mv.dispatchEvent(new Event('change')));
  $('#om-mus').addEventListener('click',()=>{if(+mv.value>0){antes=+mv.value;mv.value=0;}else mv.value=antes||80;mv.dispatchEvent(new Event('input'));mv.dispatchEvent(new Event('change'));sync();});
  $('#om-duk').addEventListener('click',()=>{dk.value=+dk.value>0?0:22;dk.dispatchEvent(new Event('input'));sync();});
  $('#om-mic').addEventListener('click',()=>{const a=$('#auto');a.checked=!a.checked;a.dispatchEvent(new Event('change'));sync();});
  for(const el of [mv,$('#mvol2'),dk,sens,$('#auto')])el?.addEventListener('input',sync),el?.addEventListener('change',sync);
  document.addEventListener('click',e=>{if(e.target.closest('[data-hab],#kDown,#kUp'))setTimeout(sync,800);});
  const L=window.__lv||(window.__lv={});
  setInterval(()=>{const m=L['#vuMus']||0,r=L['#vuMusR']||0,mic=Math.min(100,(window.__micp||0)*1.6),dkv=m&&!(HAB==='manual')?(+dk.value/Math.max(1,+mv.value))*m:0;
    const set=(id,p)=>{const e=$(id);if(e)e.style.height=Math.max(0,Math.min(100,p))+'%';};
    set('#ml-mus',m);set('#mr-mus',r);set('#ml-duk',hablar()&&S.control?dkv:0);set('#mr-duk',hablar()&&S.control?dkv*.92:0);set('#ml-mic',mic);set('#mr-mic',mic*.94);},120);
  setInterval(sync,1500);sync();})();
/* API para la Realización y la Escaleta (realizacion.js) */
window.CONSOLA={S,hola,cmd,cmdTV,tvOk,paint,pvPaint,camList,LS,esc,tab,shoot,aviso,MODO_N,get last(){return last},get seen(){return seen}};
})();
/* Alto de la cabecera, para que Emisión y Películas quepan en una sola pantalla */
(()=>{const h=document.querySelector('header'),ft=document.querySelector('body>footer');if(!h)return;const f=()=>document.documentElement.style.setProperty('--hh',(h.offsetHeight+(ft?.offsetHeight||0))+'px');addEventListener('resize',f);f();const ro=new ResizeObserver(f);ro.observe(h);if(ft)ro.observe(ft);})();
/* 📢 Cuñas: se abren y se cierran con su botón; la consola recuerda cómo las dejaste */
(()=>{const b=document.getElementById('cuOpen'),p=document.getElementById('cunas'),LS=window.CONSOLA?.LS;if(!b||!p||!LS)return;
  const set=on=>{p.hidden=!on;b.setAttribute('aria-expanded',on);LS('cunas',on?'1':'0');};set(LS('cunas')==='1');
  b.addEventListener('click',()=>set(p.hidden));
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!p.hidden)set(false);});})();
/* 📺 Botón de la barra de abajo: abre la ventana de transmisión cuando no está */
(()=>{const b=document.getElementById('ftTv');if(!b)return;b.addEventListener('click',()=>document.getElementById('openTv')?.click());
  setInterval(()=>{const ok=window.CONSOLA?.tvOk?.();if(b.hidden!==!!ok)b.hidden=!!ok;},1000);})();

/* 🔴 «En vivo ahora» plegable: recuerda si lo dejaste abierto o cerrado */
(()=>{const d=document.getElementById('evPane');if(!d)return;const L=window.CONSOLA?.LS;
  try{const v=L?L('evOpen'):localStorage.getItem('evOpen');if(v==='false'||v==='0')d.open=false;}catch{}
  d.addEventListener('toggle',()=>{try{L?L('evOpen',d.open):localStorage.setItem('evOpen',d.open?'1':'0');}catch{}});})();

/* 🪟 Explorador de audio: minimizar, alargar hacia arriba y cerrar (se pliega a un lado) */
(()=>{const P=document.getElementById('exPane');if(!P)return;const mid=P.closest('.mid'),L=window.CONSOLA?.LS||((k,v)=>{try{if(v===undefined)return localStorage.getItem('aldea-consola-'+k);localStorage.setItem('aldea-consola-'+k,v);}catch{}return null;});
  let st=L('exWin')||'';
  function place(){if(st!=='max'){P.style.cssText='';return;}P.style.cssText='';const r=(ph||P).getBoundingClientRect(),h=document.querySelector('header'),ft=document.querySelector('body>footer');
    const top=(h?h.getBoundingClientRect().bottom:0)+8,bot=(ft?ft.getBoundingClientRect().height:0)+8;
    P.style.left=r.left+'px';P.style.width=r.width+'px';P.style.top=top+'px';P.style.bottom=bot+'px';P.style.height='auto';P.classList.add('wmax');}
  let ph=null;
  function set(v){st=v;L('exWin',v);P.classList.remove('wmin','wmax','wclose');if(v==='max'){if(!ph){ph=document.createElement('div');ph.className='exPh';ph.setAttribute('aria-hidden','true');P.before(ph);}}else if(ph){ph.remove();ph=null;}mid&&mid.classList.toggle('exc',v==='close');P.style.cssText='';
    if(v==='min')P.classList.add('wmin');else if(v==='close')P.classList.add('wclose');else if(v==='max')requestAnimationFrame(place);
    const mx=P.querySelector('[data-w="max"]');if(mx){mx.textContent=v==='max'?'❐':'▢';mx.title=v==='max'?'Volver al tamaño normal':'Alargar hacia arriba';}
    const mn=P.querySelector('[data-w="min"]');if(mn){mn.textContent=v==='min'?'▭':'–';mn.title=v==='min'?'Restaurar':'Minimizar';}}
  P.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(b){const w=b.dataset.w;set(st===w?'':w);return;}if(e.target.closest('#exTab'))set('');});
  addEventListener('resize',()=>{if(st==='max')place();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&st==='max')set('');});
  set(st);})();

/* 🎨 Ventana del estudio: 10 estilos (las letras cambian con cada uno), fondo detrás (cámara, video, OBS), tamaño celular,
   arrastrar para ubicarla y ventanita flotante «Encima de todo» (Document Picture-in-Picture) que espeja la consola. */
(()=>{const page=document.querySelector('.page.emi');if(!page)return;
  const L=window.CONSOLA?.LS||((k,v)=>{try{if(v===undefined)return localStorage.getItem('aldea-consola-'+k);localStorage.setItem('aldea-consola-'+k,v);}catch{}return null;});
  const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],bg=$('#stBg'),pop=$('#stBgPop'),back=$('#stBack'),fx=$('#stFx'),al=$('#stAlpha');
  const THS=["oscuro", "transparente", "luces", "celeste", "claro", "neon", "navidad", "dorado", "noche", "menta"];
  let mode=L('stBgM')||'oscuro',th=L('stTh')||'oscuro',sz=L('stSz')||'normal',on=false,stream=null,vidURL='',pip=null;
  if(!THS.includes(th))th='oscuro';
  al.value=L('stAlpha')??60;const alpha=()=>{const v=+al.value;$('#stAlphaV').textContent=v+'%';page.style.setProperty('--sta',(1-v/100).toFixed(2));if(pip)pip.document.body.style.setProperty('--sta',(1-v/100).toFixed(2));};alpha();
  al.addEventListener('input',()=>{L('stAlpha',al.value);alpha();});
  function aviso2(t){const m=document.getElementById('djMsg');if(m){m.textContent=t;m.hidden=false;clearTimeout(m._t);m._t=setTimeout(()=>m.hidden=true,4500);}}
  function stopCam(){stream?.getTracks().forEach(t=>t.stop());stream=null;}
  async function camList(){try{const d=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='videoinput');const sel=$('#stCam'),cur=L('stCam')||'';
    sel.innerHTML='<option value="">Cámara predeterminada</option>'+d.map((x,i)=>`<option value="${x.deviceId}">${(x.label||'Cámara '+(i+1)).replace(/[<>&]/g,'')}</option>`).join('');sel.value=cur;}catch{}}
  function setTh(){THS.forEach(t=>page.classList.toggle('th-'+t,on&&t===th));page.classList.toggle('stw-host',on);
    $$('.stbgpop [data-th]').forEach(b=>b.classList.toggle('on',b.dataset.th===th));$$('.stbgpop [data-sz]').forEach(b=>b.classList.toggle('on',b.dataset.sz===sz));
    fx.hidden=!(on&&th==='luces'&&mode!=='obs');if(!fx.hidden)fx.play?.().catch(()=>{});else try{fx.pause();}catch{}
    if(pip){const b=pip.document.body;THS.forEach(t=>b.classList.toggle('th-'+t,t===th));const sel=pip.document.querySelector('.thsel');if(sel)sel.value=th;}}
  async function apply(){page.classList.remove('stglass','stobs');back.classList.remove('bg-camara','bg-video','bg-obs');bg.hidden=true;
    $$('.stbgpop [data-bgm]').forEach(b=>b.classList.toggle('on',b.dataset.bgm===mode));$$('.stbgpop .bgrow').forEach(r=>r.classList.toggle('on',r.dataset.for===mode));
    setTh();
    if(!on){stopCam();try{bg.pause();}catch{}return;}
    if(mode==='obs'){stopCam();back.classList.add('bg-obs');page.classList.add('stobs');fx.hidden=true;return;}
    if(mode==='camara'){back.classList.add('bg-camara');try{stopCam();const id=L('stCam');stream=await navigator.mediaDevices.getUserMedia({video:id?{deviceId:{exact:id}}:true,audio:false});bg.removeAttribute('src');bg.srcObject=stream;bg.hidden=false;bg.play().catch(()=>{});camList();}catch(e){aviso2('No se pudo abrir la cámara: revisa el permiso del navegador.');}return;}
    if(mode==='video'){stopCam();back.classList.add('bg-video');if(vidURL){bg.srcObject=null;bg.src=vidURL;bg.hidden=false;bg.play().catch(()=>{});}return;}
    stopCam();}
  pop.addEventListener('click',e=>{const t=e.target.closest('[data-th]');if(t){th=t.dataset.th;L('stTh',th);apply();return;}
    const b=e.target.closest('[data-bgm]');if(b){mode=b.dataset.bgm;L('stBgM',mode);apply();return;}
    const z=e.target.closest('[data-sz]');if(z){sz=z.dataset.sz;L('stSz',sz);if(sz==='celular'&&th!=='transparente'){th='transparente';L('stTh',th);}window.__stPlace?.(true);apply();return;}
    if(e.target.closest('#stPip'))openPip();});
  $('#stCam').addEventListener('change',e=>{L('stCam',e.target.value);if(mode==='camara')apply();});
  $('#stVidPick').addEventListener('click',()=>$('#stVidFile').click());
  $('#stVidFile').addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;if(vidURL)URL.revokeObjectURL(vidURL);vidURL=URL.createObjectURL(f);$('#stVidName').textContent=f.name;mode='video';L('stBgM',mode);apply();});
  window.__stSize=()=>sz;
  window.__stSetSize=z=>{sz=z;L('stSz',z);if(z==='celular'&&th!=='transparente'){th='transparente';L('stTh',th);}apply();};
  window.__stBg=v=>{on=v;if(!v)pop.hidden=true;apply();};
  window.__stBgPop=btn=>{pop.hidden=!pop.hidden;btn.setAttribute('aria-expanded',String(!pop.hidden));if(!pop.hidden){const r=btn.getBoundingClientRect();pop.style.top=Math.max(8,Math.min(innerHeight-200,r.bottom+8))+'px';pop.style.left=Math.max(8,Math.min(innerWidth-370,r.right-360))+'px';camList();}};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){pop.hidden=true;e.stopImmediatePropagation();}},true);

  /* 📌 Ventanita flotante: espeja «En el aire» y la Lista; sus botones mandan las órdenes a la consola */
  async function openPip(){
    if(pip){pip.focus?.();return;}
    if(!('documentPictureInPicture' in window)){aviso2('«Encima de todo» necesita Chrome o Edge actualizados (versión 116 o más).');return;}
    try{pip=await documentPictureInPicture.requestWindow({width:400,height:720});}catch(e){aviso2('El navegador no abrió la ventanita flotante.');return;}
    const d=pip.document;
    [...document.styleSheets].forEach(ss=>{try{const st=d.createElement('style');st.textContent=[...ss.cssRules].map(r=>r.cssText).join('\n');d.head.append(st);}catch{if(ss.href){const l=d.createElement('link');l.rel='stylesheet';l.href=ss.href;d.head.append(l);}}});
    d.title='CUBAS TV · En el aire';d.body.className='pipb';d.body.style.setProperty('--sta',getComputedStyle(page).getPropertyValue('--sta'));
    const opts=THS.map(t=>`<option value="${t}">${pop.querySelector(`[data-th="${t}"] span`)?.textContent||t}</option>`).join('');
    d.body.innerHTML=`<div class="pcard"><div class="ph1"><span class="dot"></span><b>EN EL AIRE</b><span class="k"></span><select class="thsel" aria-label="Estilo">${opts}</select></div>
      <h3 class="t">—</h3><div class="s"></div>
      <div class="tm"><div><small>Tiempo restante</small><b class="left">--:--</b></div><div style="text-align:right"><small>Termina a las</small><b class="end">--:--</b></div></div>
      <div class="bar" title="Toca para saltar"><i></i></div><div class="tt2"><span class="a">0:00</span><span class="b">0:00</span></div>
      <div class="tr"><button data-m="prev" title="Anterior">⏮</button><button data-m="pp" class="play" title="Reproducir o pausar">▶</button><button data-m="stop" title="Detener">⏹</button><button data-m="nx" title="Siguiente">⏭</button><button data-m="fade" title="Fundir y seguir">↝</button></div>
      <div class="ql"><table class="q"><tbody></tbody></table></div></div>`;
    setTh();
    const M={prev:'[data-dj="dj-prev"]',pp:'#pp',stop:'#stop',nx:'#nx',fade:'#fade'};
    d.body.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){document.querySelector(M[b.dataset.m])?.click();return;}
      const r=e.target.closest('tr[data-q]');if(r){document.querySelector(`#queue tr[data-q="${r.dataset.q}"]`)?.click();return;}
      const bar=e.target.closest('.bar');if(bar){const w=document.querySelector('#wave');if(w){const rb=bar.getBoundingClientRect(),rw=w.getBoundingClientRect(),f=(e.clientX-rb.left)/rb.width;
        w.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:rw.left+f*rw.width,clientY:rw.top+rw.height/2}));}}});
    d.querySelector('.thsel').addEventListener('change',e=>{th=e.target.value;L('stTh',th);apply();});
    const sec=t=>{const m=(t||'').trim().match(/^(\d+):(\d\d)$/);return m?+m[1]*60+ +m[2]:0;};
    let qk='';const tick=()=>{if(!pip)return;const g=s=>document.querySelector(s)?.textContent||'';
      const set=(s,v)=>{const e=d.querySelector(s);if(e&&e.textContent!==v)e.textContent=v;};
      set('.t',g('#song'));set('.s',g('#npSub'));set('.k',g('#npK'));set('.left',g('#npLeft'));set('.end',g('#npEnd'));set('.a',g('#tEl'));set('.b',g('#tDur'));
      const a=sec(g('#tEl')),b=sec(g('#tDur'));d.querySelector('.bar i').style.width=(b?Math.min(100,a/b*100):0)+'%';
      d.querySelector('[data-m="pp"]').textContent=/pausa/i.test(g('#pp'))?'⏸':'▶';
      const q=document.querySelector('#queue')?.innerHTML||'';if(q!==qk){qk=q;d.querySelector('tbody').innerHTML=q||'<tr><td>La lista está vacía.</td></tr>';}};
    tick();const iv=setInterval(tick,400);
    pip.addEventListener('pagehide',()=>{clearInterval(iv);pip=null;});
    pop.hidden=true;aviso2('📌 Ventanita flotante abierta: arrástrala sobre cualquier programa, video o página.');
  }
})();
/* ⏭ «Siguiente»: bajito por defecto; minimizar, desplegar las que siguen y cerrar (queda un botón arriba) */
(()=>{const P=document.getElementById('nxPane'),tb=document.getElementById('tbNx');if(!P)return;const L=window.CONSOLA?.LS||(()=>null);let st=L('nxWin')||'';
  function set(v){st=v;L('nxWin',v);for(const c of ['min','max','close'])P.classList.toggle('n'+c,v===c);tb.hidden=v!=='close';
    const mx=P.querySelector('[data-nw="max"]'),mn=P.querySelector('[data-nw="min"]');mx.textContent=v==='max'?'▴':'▾';mx.title=mx.ariaLabel=v==='max'?'Plegar':'Desplegar las canciones que siguen';mn.textContent=v==='min'?'▭':'–';mn.title=mn.ariaLabel=v==='min'?'Restaurar':'Minimizar';dispatchEvent(new Event('resize'));}
  P.addEventListener('click',e=>{const b=e.target.closest('[data-nw]');if(b)set(st===b.dataset.nw?'':b.dataset.nw);else if(e.target.closest('#nxLbl'))set(st==='max'?'':'max');});
  tb.addEventListener('click',()=>set(''));set(st);})();
/* 📏 La Lista sube hasta «En el aire» y el Explorador hasta «Siguiente»: no queda espacio vacío entre cuadros */
(()=>{const page=document.querySelector('.page.emi'),top=page?.querySelector('.top'),mid=page?.querySelector('.mid');if(!top||!mid)return;
  const air=top.querySelector('.air'),nx=top.querySelector('.nxt'),mx=top.querySelector('.mxbox'),warn=document.getElementById('noSnd'),mq=matchMedia('(min-width:1100px) and (min-height:600px)');let id=0;
  const put=(k,v)=>{const t=v==null?'':Math.min(0,Math.round(v))+'px';if(page.style.getPropertyValue(k)!==t)t?page.style.setProperty(k,t):page.style.removeProperty(k);};
  function mide(){id=0;if(!mq.matches){put('--exm',null);put('--lpm',null);put('--sim',null);return;}if(!page.offsetHeight)return;
    const y=mid.getBoundingClientRect().top,t=top.getBoundingClientRect().top,free=!warn?.offsetHeight,a=air.getBoundingClientRect(),n=nx.getBoundingClientRect();
    put('--exm',free?(n.height?n.bottom+7:t)-y:0);
    const x=mx.getBoundingClientRect();put('--sim',free&&x.height?x.bottom+8-y:0);
    put('--lpm',!free||page.classList.contains('stmax')?0:(a.height?a.bottom+(page.classList.contains('stmin')?7:-1):t)-y);}
  const pide=()=>{if(!id)id=requestAnimationFrame(mide);};const ro=new ResizeObserver(pide);[page,top,air,nx,mx,warn].forEach(e=>e&&ro.observe(e));
  addEventListener('resize',pide);new MutationObserver(pide).observe(page,{attributes:true,attributeFilter:['class','hidden']});pide();})();

/* 🪟 Estudio: minimizar · ventana vertical independiente con borde de luces · cerrar a la barra de abajo */
(()=>{const page=document.querySelector('.page.emi');if(!page)return;const air=page.querySelector('.top>.air'),lp=page.querySelector('.mid>.list-pane');if(!air||!lp)return;
  const L=window.CONSOLA?.LS||((k,v)=>{try{if(v===undefined)return localStorage.getItem('aldea-consola-'+k);localStorage.setItem('aldea-consola-'+k,v);}catch{}return null;});
  const dock=document.getElementById('stDock'),back=document.getElementById('stBack'),fx=document.getElementById('stFx');
  let st=L('stWin')||'',ph1=null,ph2=null;
  const ft=document.querySelector('body>footer');
  let off=JSON.parse(L('stOff')||'{"x":0,"y":0}');
  function place(reset){if(reset){off={x:0,y:0};L('stOff',JSON.stringify(off));}const hd=document.querySelector('header'),top0=(hd?hd.getBoundingClientRect().bottom:0)+18,bot=(ft?ft.getBoundingClientRect().height:0)+18;
    const cel=window.__stSize?.()==='celular';page.classList.toggle('stcel',cel);let H=innerHeight-top0-bot;const W=cel?Math.min(400,innerWidth-(innerWidth<520?12:40)):Math.min(980,Math.max(560,innerWidth*.56));if(cel)H=Math.min(H,844);
    const left=Math.round((innerWidth-W)/2)+off.x,top=top0+off.y,tope=cel?Math.min(Math.round(H*.5),372):Math.min(Math.round(H*.42),300);
    Object.assign(air.style,{width:W+'px',height:'auto'});const ah=cel?tope:Math.min(tope,air.offsetHeight+2);   // solo el alto que necesita: el resto es para la lista
    Object.assign(air.style,{left:left+'px',top:top+'px',width:W+'px',height:ah+'px'});
    Object.assign(lp.style,{left:left+'px',top:(top+ah-1)+'px',width:W+'px',height:(H-ah+1)+'px'});
    const pad=26;Object.assign(fx.style,{left:(left-pad)+'px',top:(top-pad)+'px',width:(W+pad*2)+'px',height:(H+pad*2)+'px'});}
  function clear(){page.classList.remove('stcel');[air,lp,fx].forEach(e=>e.style.cssText='');ph1?.remove();ph2?.remove();ph1=ph2=null;}
  function set(v){st=v;L('stWin',v);page.classList.remove('stmin','stmax','stclose');clear();back.hidden=true;fx.hidden=true;if(v!=='max')window.__stBg?.(false);try{fx.pause();}catch{}dock.hidden=v!=='close';
    if(v==='min')page.classList.add('stmin');
    else if(v==='close')page.classList.add('stclose');
    else if(v==='max'){ph1=document.createElement('div');ph1.className='stph';ph1.style.gridColumn='2';ph1.style.gridRow='1';air.before(ph1);
      ph2=document.createElement('div');ph2.className='stph';ph2.style.gridColumn='2';lp.before(ph2);
      page.classList.add('stmax');back.hidden=false;place();window.__stBg?.(true);}
    const mx=air.querySelector('[data-sw="max"]');if(mx){mx.textContent=v==='max'?'❐':'▢';mx.title=v==='max'?'Volver a la consola':'Ventana vertical independiente';}
    const mn=air.querySelector('[data-sw="min"]');if(mn){mn.textContent=v==='min'?'▭':'–';mn.title=v==='min'?'Restaurar':'Minimizar';}
    dispatchEvent(new Event('resize'));}
  air.addEventListener('click',e=>{const b=e.target.closest('[data-sw]');if(!b)return;e.stopPropagation();const w=b.dataset.sw;if(w==='bg'){window.__stBgPop?.(b);return;}set(st===w?'':w);});
  document.getElementById('stDockOpen').addEventListener('click',()=>set(''));
  back.addEventListener('click',()=>{if(!document.getElementById('stBgPop').hidden){document.getElementById('stBgPop').hidden=true;return;}set('');});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&st==='max')set('');});
  addEventListener('resize',()=>{if(st==='max')place();});

  window.__stPlace=r=>{if(st==='max')place(r);};
  /* 📱 Botón «Celular» de la barra principal: abre (o cierra) el estudio en tamaño celular y transparente */
  const cb=document.getElementById('celBtn');
  const celOn=()=>st==='max'&&window.__stSize?.()==='celular';
  const celPaint=()=>cb?.setAttribute('aria-pressed',String(celOn()));
  cb?.addEventListener('click',()=>{if(celOn()){window.__stSetSize?.('normal');set('');celPaint();return;}
    document.getElementById("t-emision")?.click();window.__stSetSize?.('celular');if(st!=='max')set('max');else place(true);celPaint();});
  setInterval(celPaint,800);
  /* Arrastrar la ventana desde la barra «EN EL AIRE» */
  air.querySelector('.air-h')?.addEventListener('pointerdown',e=>{if(st!=='max'||e.target.closest('button'))return;e.preventDefault();const x0=e.clientX,y0=e.clientY,o0={...off};page.classList.add('stdrag');
    const mv=ev=>{off={x:o0.x+ev.clientX-x0,y:o0.y+ev.clientY-y0};place();},up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);page.classList.remove('stdrag');L('stOff',JSON.stringify(off));};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);});
  setInterval(()=>{if(st==='close'){const t=document.getElementById('song')?.textContent||'—';const d=document.getElementById('stDockT');if(d&&d.textContent!==t)d.textContent=t;}},1000);
  set(st);})();
