/* CUBASTV Music · 🔔 Escuchar la radio en vivo de CUBAS TV
   Campanita activada: Music escucha la radio (cuando la consola está al aire) y tu música queda en pausa.
   Campanita apagada: vuelves a tu música (cargar, reproducir, grabar). La elección se recuerda en este dispositivo. */
(()=>{
const $=s=>document.querySelector(s),body=document.body,au=$('#au');
const btn=$('#radioBtn'),panel=$('#rPanel'),play=$('#rPlay'),msg=$('#rMsg'),dot=$('#radioDot');
if(!btn||!panel)return;
const KEY='cubastv-music-radio';
const nuevoEl=()=>{const e=new Audio();e.autoplay=true;e.playsInline=true;return e;};
const R={on:false,sesion:'',pc:null,el:nuevoEl(),rel:null,timer:0,poll:0,tries:0,info:null};
/* 🔁 Sin eco: si la consola transmite desde este mismo navegador, la radio aquí va sin sonido (si no, se volvería a capturar). */
let airAt=0;const here=()=>Date.now()-airAt<15000,ECO='🔇 Estás transmitiendo desde esta computadora: aquí va sin sonido para que no haga eco. Escúchala en otro equipo, con audífonos.';
const airPaint=()=>{const h=here();if(R.rel)R.rel.el.muted=h;if(R.el.muted===h)return;R.el.muted=h;if(R.on&&R.el.srcObject&&!R.el.paused)say('🔊 Escuchando la radio en vivo.',true);};
if(window.BroadcastChannel){const ch=new BroadcastChannel('aldea-radio-aire');ch.onmessage=e=>{if(typeof e.data?.on!=='boolean')return;airAt=e.data.on?Date.now():0;airPaint();};ch.postMessage({q:1});setInterval(airPaint,1000);}
const vol=()=>{R.el.volume=Math.max(0,Math.min(1,(+($('#vol')?.value??85))/100));};
$('#vol')?.addEventListener('input',vol);
/* 🛟 Sin cortes: guarda 2 s de sonido antes de sonar (aguanta los baches del internet del locutor o del tuyo) */
const colchon=r=>{try{if('jitterBufferTarget' in r)r.jitterBufferTarget=2000;else r.playoutDelayHint=2;}catch{}};
let pausa=false;   // la pausaste tú
/* 🔒 Pantalla de bloqueo y audífonos: muestra la radio con su botón de pausa, como una app de música */
function bloqueo(){if(!('mediaSession' in navigator)||!R.on)return;const i=R.info||{},m=navigator.mediaSession,k=(i.c||'')+(i.p||'')+(i.l||'');
  try{m.playbackState=R.el.paused?'paused':'playing';if(bloqueo.k===k)return;bloqueo.k=k;
    m.metadata=new MediaMetadata({title:i.c||'CUBAS TV Radio',artist:`🔴 ${i.p||'Radio CUBAS TV'} · ${i.l||'cubas.ia'}`,album:'CUBAS TV · en vivo',artwork:[{src:'assets/marca/music-192.png',sizes:'192x192',type:'image/png'},{src:'assets/marca/music-512.png',sizes:'512x512',type:'image/png'}]});
    m.setPositionState?.();for(const a of ['previoustrack','nexttrack','seekto','seekbackward','seekforward'])try{m.setActionHandler(a,null);}catch{}
    m.setActionHandler('play',()=>{if(R.el.paused)play.click();});m.setActionHandler('pause',()=>{if(!R.el.paused)play.click();});}catch{}}
const oirEl=e=>{for(const ev of ['play','pause'])e.addEventListener(ev,()=>{if(R.el===e)bloqueo();});};oirEl(R.el);
const keep={};
function setNow(tag,title,sub){if(!keep.saved){keep.saved=true;keep.tag=$('#nowTag').textContent;keep.title=$('#nowTitle').textContent;keep.sub=$('#nowSub').textContent;}
  $('#nowTag').textContent=tag;$('#nowTitle').textContent=title;$('#nowSub').textContent=sub;document.title=`📻 ${title} · CUBASTV Music`;}
function restoreNow(){if(!keep.saved)return;keep.saved=false;$('#nowTag').textContent=keep.tag;$('#nowTitle').textContent=keep.title;$('#nowSub').textContent=keep.sub;document.title='CUBASTV Music';}
const say=(t,canPlay)=>{msg.textContent=R.el.muted&&t.startsWith('🔊')?ECO:t;play.disabled=!canPlay;};
function paint(){const i=R.info||{};
  setNow(`🔴 ${i.p||'Radio CUBAS TV'} · EN VIVO`,i.c||'CUBAS TV Radio',i.m?`🎙 ${i.l||'cubas.ia'} al micrófono`:`🎶 Solo música · presenta ${i.l||'cubas.ia'}`);}
function relFin(){const L=R.rel;if(!L)return;R.rel=null;clearInterval(L.t);try{L.pc.close();}catch{}L.el.pause();L.el.srcObject=null;vol();}
/* 📻 Transmisión continua (radio-flujo.js): como una radio por internet, con 12 s de reserva en el celular */
let FJ=null,noF=0,fallos=0;
function flujoIni(){clearTimeout(R.timer);fallos=0;vol();say('Conectando con la radio…',false);
  const F=FJ=window.RADIO_FLUJO.oyente(R.el,{estado(x){if(FJ!==F)return;if(x==='suena'){fallos=0;play.textContent='⏸';say('🔊 Escuchando la radio en vivo.',true);bloqueo();}
    else if(x==='toca'){play.textContent='▶';say('Toca ▶ para escuchar la radio.',true);}
    else if(x==='espera'){say('Señal débil: reconectando…',true);if(++fallos>=5){noF=Date.now()+300000;drop();check();}}}});F.tocar();}   // si no logra conectar, vuelve al camino de siempre
function drop(){if(FJ){FJ.parar();FJ=null;}relFin();clearTimeout(R.timer);try{R.pc?.close();}catch{}R.pc=null;R.el.pause();R.el.srcObject=null;R.sesion='';play.textContent='▶';}
const api=async(u,b)=>{const x=await fetch(u,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{cache:'no-store'});
  const v=await x.json().catch(()=>({}));if(!x.ok){const e=new Error(v.error||'radio');e.reason=v.reason;throw e;}return v;};
/* 🤝 Relevo de locutores: la señal nueva se conecta mientras sigue sonando la anterior, y se cruzan suave en 3 segundos */
async function relevo(ses){if(R.rel)relFin();const el=nuevoEl(),pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'}),L=R.rel={ses,el,pc,t:0};
  el.muted=here();el.volume=0;const duro=()=>{if(R.rel!==L)return;relFin();drop();R.sesion=ses;R.tries=0;join();};   // si algo falla, cambio normal
  const lim=setTimeout(duro,12000);
  try{pc.ontrack=e=>{colchon(e.receiver);el.srcObject=new MediaStream([e.track]);
      el.play().then(()=>setTimeout(()=>{if(R.rel!==L||pc.connectionState!=='connected')return;clearTimeout(lim);
        const t0=performance.now();L.t=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/3000),v=Math.max(0,Math.min(1,(+($('#vol')?.value??85))/100));el.volume=v*Math.sin(k*Math.PI/2);R.el.volume=v*Math.cos(k*Math.PI/2);
          if(k<1)return;clearInterval(L.t);const v0=R.el,p0=R.pc;R.rel=null;clearTimeout(R.timer);R.el=el;R.pc=pc;R.sesion=ses;R.tries=0;oirEl(el);try{p0.close();}catch{}v0.pause();v0.srcObject=null;vol();play.textContent='⏸';say('🔊 Escuchando la radio en vivo.',true);bloqueo();},50);},2200),duro);};
    pc.addEventListener('connectionstatechange',()=>{if(R.pc===pc)estado(pc);else if(pc.connectionState==='failed')duro();});
    const o=await api('api/radio/escuchar',{sesion:ses,video:false});await pc.setRemoteDescription({type:'offer',sdp:o.sdp});await pc.setLocalDescription(await pc.createAnswer());
    await api('api/radio/responder',{sesion:o.sesion,firma:o.firma,sdp:pc.localDescription.sdp});}catch{clearTimeout(lim);duro();}}
function estado(pc){clearTimeout(R.timer);if(pc.connectionState==='connected'){R.tries=0;if(R.el.srcObject&&!R.el.paused)say('🔊 Escuchando la radio en vivo.',true);}
  else if(pc.connectionState==='disconnected'){say('Señal débil: esperando que vuelva…',true);R.timer=setTimeout(join,8000);}   // casi siempre vuelve sola en unos segundos
  else if(pc.connectionState==='failed'){say('Se cortó la señal. Reconectando…',false);R.timer=setTimeout(join,Math.min(20000,1500*(++R.tries)));}}
async function join(){const ses=R.sesion;clearTimeout(R.timer);try{R.pc?.close();}catch{}
  say('Conectando con la radio…',false);
  try{const pc=R.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'});
    pc.ontrack=e=>{colchon(e.receiver);if(R.pc!==pc)return;const m=R.el.srcObject instanceof MediaStream?R.el.srcObject:new MediaStream();if(!m.getTracks().includes(e.track))m.addTrack(e.track);if(R.el.srcObject!==m)R.el.srcObject=m;vol();
      R.el.play().then(()=>{play.textContent='⏸';say('🔊 Escuchando la radio en vivo.',true);},()=>{play.textContent='▶';say('Toca ▶ para escuchar la radio.',true);});};
    pc.addEventListener('connectionstatechange',()=>{if(R.pc===pc)estado(pc);});
    const o=await api('api/radio/escuchar',{sesion:ses,video:false});if(R.sesion!==ses)return;
    await pc.setRemoteDescription({type:'offer',sdp:o.sdp});await pc.setLocalDescription(await pc.createAnswer());
    await api('api/radio/responder',{sesion:o.sesion,firma:o.firma,sdp:pc.localDescription.sdp});
  }catch(e){if(R.sesion!==ses||!R.on)return;
    if(e.reason==='noKey'){say('La radio todavía no está activada.',false);return;}
    say('No se pudo conectar con la radio. Reintentando…',false);R.timer=setTimeout(join,Math.min(20000,3000*(++R.tries)));}}
let sinAire=0;const viva=()=>!!FJ||R.pc?.connectionState==='connected';let espF=0,tarde=0;
async function check(){if(!R.on)return;let s;try{s=await api('api/radio/estado');}catch{s=null;}
  if(!R.on)return;
  if(!s&&R.sesion)return;   // falló solo la consulta (celular dormido, internet flojo): la radio sigue sonando
  if(s&&!s.on&&viva()&&++sinAire<3)return;sinAire=0;   // hasta confirmarlo varias veces no se corta
  if(!s?.on){dot.hidden=true;$('#rChat').hidden=true;if(R.sesion)drop();R.info=null;
    setNow('📻 Radio CUBAS TV','La radio no está al aire ahora','Te avisamos aquí apenas empiece. Mientras, puedes volver a tu música.');say('⏳ Esperando que empiece la radio en vivo…',false);return;}
  dot.hidden=false;$('#rChat').hidden=false;const pinta=()=>{if(!R.on)return;R.info=s;paint();bloqueo();};
  if(FJ&&R.info){if((s.c||'')!==(R.info.c||'')){if(tarde!==s.c){tarde=s.c;setTimeout(pinta,11000);}}else pinta();}else pinta();   // el título cambia cuando la canción llega al oído
  const f=window.RADIO_FLUJO&&Date.now()>noF?+s.f||0:0;
  if(f&&FJ){R.sesion=s.sesion;return;}   // aunque cambie el locutor, la transmisión es la misma: no se corta
  if(f===1){if(pausa)return;drop();R.sesion=s.sesion;espF=0;flujoIni();return;}
  if(f===2&&!R.sesion&&++espF<12){say('Conectando con la radio…',false);setTimeout(check,2500);return;}
  if(FJ)drop();
  if(R.rel?.ses===s.sesion)return;
  if(s.sesion!==R.sesion&&viva()&&!R.el.paused&&R.el.srcObject){relevo(s.sesion);return;}
  if(s.sesion!==R.sesion){drop();R.sesion=s.sesion;R.tries=0;join();}}
function setOn(on,save=true){R.on=on;btn.setAttribute('aria-pressed',on);body.classList.toggle('radio-mode',on);panel.hidden=!on;if(save)try{localStorage.setItem(KEY,on?'1':'0');}catch{}
  btn.title=on?'Radio activada · toca para volver a tu música':'Escuchar la radio en vivo de CUBAS TV';
  clearInterval(R.poll);bloqueo.k='';pausa=false;
  if(on){try{au.pause();}catch{}say('Buscando la radio…',false);check();R.poll=setInterval(()=>{if(!FJ||Date.now()-(R.ult||0)>19000){R.ult=Date.now();check();}},8000);}
  else{drop();R.info=null;dot.hidden=true;restoreNow();window.MUSIC_MS?.();}}
btn.addEventListener('click',()=>setOn(!R.on));
$('#rOff').addEventListener('click',()=>setOn(false));
$('#rChat')?.addEventListener('click',()=>window.RadioChat?.open({origen:'music'}));
play.addEventListener('click',()=>{if(FJ){if(R.el.paused){pausa=false;vol();FJ.tocar();}else{pausa=true;R.el.pause();play.textContent='▶';say('Radio en pausa. Toca ▶ para seguir en vivo.',true);}return;}
  if(!R.el.srcObject){if(R.sesion)join();return;}
  if(R.el.paused){pausa=false;vol();R.el.play().then(()=>{play.textContent='⏸';say('🔊 Escuchando la radio en vivo.',true);},()=>say('Toca otra vez ▶ para escuchar.',true));}
  else{pausa=true;relFin();R.el.pause();play.textContent='▶';say('Radio en pausa. Toca ▶ para seguir.',true);}});
/* Si con la radio activada alguien pone su música, la radio se apaga para no sonar las dos */
au.addEventListener('play',()=>{if(R.on)setOn(false);});
/* Al encender la pantalla o volver el internet: si el celular la había callado, sigue sola */
const volver=()=>{if(!R.on||document.hidden)return;check();if(FJ){if(!pausa&&R.el.paused)FJ.tocar();return;}if(R.sesion&&R.pc&&['failed','closed'].includes(R.pc.connectionState)){join();return;}
  if(!pausa&&R.el.srcObject&&R.el.paused)R.el.play().then(()=>{play.textContent='⏸';say('🔊 Escuchando la radio en vivo.',true);},()=>{});};
document.addEventListener('visibilitychange',volver);addEventListener('online',volver);
let saved='0';try{saved=localStorage.getItem(KEY)||'0';}catch{}
if(new URLSearchParams(location.search).get('radio')==='1')saved='1';   // desde la portada de CUBAS TV: «Radio en vivo»
if(saved==='1')setTimeout(()=>setOn(true,false),700);   // después de que Music pinte su pantalla
})();
