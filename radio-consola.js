/* 📻 Radio en vivo en la app (Consola del presentador)
   Junta el sonido de tu laptop (la música de la consola, la transmisión, el narrador, las cuñas…) y tu micrófono, y lo envía
   UNA sola vez a Cloudflare Realtime, que lo reparte a quienes iniciaron sesión en la web. Tus canciones no se suben:
   solo sale el sonido en vivo, como en una llamada. Nada queda guardado. */
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const box=$('#radioP'),btn=$('#radioBtn');if(!box||!btn)return;
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem('aldea-radio-'+k);localStorage.setItem('aldea-radio-'+k,v);}catch{}};
let MODE=LS('modo')==='video'?'video':'radio';
const R={on:false,vid:null,pc:null,ac:null,mic:null,sys:null,micG:null,sysG:null,sesion:'',hb:0,an:null,raf:0,t0:0};
/* 🔁 Sin eco: mientras transmites, avisa a las otras ventanas de este navegador (Music, la web, Modo estudio) para que no
   reproduzcan aquí la radio. Si sonara en esta laptop, se volvería a capturar y la canción se repetiría una y otra vez. */
const airCh=window.BroadcastChannel?new BroadcastChannel('aldea-radio-aire'):null;let airT=0;
const airSay=on=>{try{airCh?.postMessage({on});}catch{}};
const airSet=on=>{clearInterval(airT);airT=0;airSay(on);if(on)airT=setInterval(()=>airSay(true),2000);};
if(airCh)airCh.onmessage=e=>{if(e.data?.q&&airT)airSay(true);};
/* Si se comparte solo una pestaña, la Mesa DJ (otra ventana) no se oiría: se le avisa para que salga por la transmisión */
const djCh=window.BroadcastChannel?new BroadcastChannel('aldea-conductor'):null;let tabT=0;
const tabSet=on=>{if(!on&&!tabT)return;clearInterval(tabT);tabT=0;const di=v=>{try{djCh?.postMessage({t:'radio-tab',on:v});}catch{}};di(on);if(on)tabT=setInterval(()=>di(true),2000);};
const esTab=t=>{try{return t?.getSettings().displaySurface==='browser';}catch{return false;}};
const st=(t,bad)=>{const e=$('#rdSt');e.textContent=t;e.classList.toggle('bad',!!bad);};
const modePaint=()=>{document.querySelectorAll('[data-rdm]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rdm===MODE?'true':'false'));
  $('#rdModeTxt').innerHTML=MODE==='video'?'Se ve y se escucha <b>la ventana de transmisión</b> (tu cámara, la realización, las películas…) más tu micrófono. Al compartir elige la <b>pestaña de la transmisión</b> y marca «Compartir audio de la pestaña».':'Solo sonido: tu música y tu voz. Al compartir elige <b>Pantalla completa</b> y marca «Compartir audio del sistema».';};
document.querySelectorAll('[data-rdm]').forEach(b=>b.addEventListener('click',()=>{if(R.on)return;MODE=b.dataset.rdm;LS('modo',MODE);modePaint();}));
modePaint();
const paint=()=>{document.querySelectorAll('[data-rdm]').forEach(b=>b.disabled=R.on);btn.setAttribute('aria-pressed',R.on?'true':'false');btn.classList.toggle('live',R.on);
  $('#rdGo').hidden=R.on;$('#rdStop').hidden=!R.on;$('#rdMicRow').classList.toggle('dim',!R.on);};
btn.addEventListener('click',()=>{box.hidden=!box.hidden;});
$('#rdX').addEventListener('click',()=>{box.hidden=true;});
/* 🪟 Ventana: mover arrastrando la barra, minimizar y maximizar (se recuerda en este navegador) */
(()=>{const bar=$('#rdDrag');if(!bar)return;
  const place=(x,y)=>{const w=box.offsetWidth,h=box.offsetHeight;x=Math.max(4,Math.min(innerWidth-Math.min(w,innerWidth)-4,x));y=Math.max(4,Math.min(innerHeight-40,y));
    box.style.left=x+'px';box.style.top=y+'px';box.style.right='auto';box.style.maxHeight=Math.max(220,innerHeight-y-10)+'px';return [x,y];};   // nunca queda cortada abajo
  const reset=()=>{box.style.left='';box.style.top='';box.style.right='';box.style.maxHeight='';LS('pos','');};
  const setMin=on=>{box.classList.toggle('min',on);if(on)box.classList.remove('max');$('#rdMin').textContent=on?'▭':'–';$('#rdMin').title=$('#rdMin').ariaLabel=on?'Restaurar':'Minimizar';LS('win',on?'min':'');syncMax();};
  const syncMax=()=>{const m=box.classList.contains('max');$('#rdMax').textContent=m?'❐':'▢';$('#rdMax').title=$('#rdMax').ariaLabel=m?'Restaurar tamaño':'Maximizar';};
  $('#rdMin').addEventListener('click',()=>setMin(!box.classList.contains('min')));
  $('#rdMax').addEventListener('click',()=>{const on=!box.classList.contains('max');box.classList.toggle('max',on);if(on){box.classList.remove('min');$('#rdMin').textContent='–';}LS('win',on?'max':'');syncMax();});
  let d=null;
  bar.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button'))return;const r=box.getBoundingClientRect();d={dx:e.clientX-r.left,dy:e.clientY-r.top};bar.setPointerCapture(e.pointerId);e.preventDefault();});
  bar.addEventListener('pointermove',e=>{if(!d)return;place(e.clientX-d.dx,e.clientY-d.dy);});
  const end=()=>{if(!d)return;d=null;LS('pos',JSON.stringify([parseInt(box.style.left),parseInt(box.style.top)]));};
  bar.addEventListener('pointerup',end);bar.addEventListener('pointercancel',end);
  bar.addEventListener('dblclick',e=>{if(!e.target.closest('button'))reset();});
  try{const p=JSON.parse(LS('pos')||'null');if(Array.isArray(p)&&p.every(Number.isFinite))requestAnimationFrame(()=>place(p[0],p[1]));}catch{}
  const w=LS('win');if(w==='min')setMin(true);else if(w==='max'){box.classList.add('max');syncMax();}
  addEventListener('resize',()=>{if(box.style.left)place(parseInt(box.style.left),parseInt(box.style.top));});
})();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden)box.hidden=true;});
/* 🎙 El micrófono sale al aire solo cuando hablas: si queda abierto, capta el parlante del celular (o de la laptop) donde
   suena la radio y la canción se repite con eco. Se abre con «Hablar al aire», «Voy a hablar», el botón Micrófono o la barra
   espaciadora, o solo si activaste «Detectar mi voz». «Siempre abierto» es para quien usa audífonos. */
let hablo=false,micWas=null;
const micOpen=()=>{const S=window.CONSOLA?.S;return $('#rdMic').checked&&($('#rdMicAll').checked||hablo||!!S?.manual||!!(S?.autoOn&&performance.now()-S.autoT<900));};
const micSet=()=>{const op=micOpen();if(R.micG)R.micG.gain.setTargetAtTime(op?+$('#rdMicV').value/100:0,R.ac.currentTime,.02);
  const k=`${op}|${hablo}|${!!R.mic}|${$('#rdMic').checked}|${$('#rdMicAll').checked}`;if(k===micWas)return;micWas=k;
  const b=$('#rdTalk');b.disabled=!R.mic||!$('#rdMic').checked||$('#rdMicAll').checked;b.setAttribute('aria-pressed',String(hablo));b.textContent=hablo?'⏹ Cerrar micrófono':'🎙 Hablar al aire';
  $('#rdMicSt').textContent=!R.mic||!$('#rdMic').checked?'Micrófono apagado':op?'🔴 Micrófono ABIERTO: te escuchan':'🔇 Micrófono cerrado: solo sale la música';};
$('#rdMicAll').checked=LS('micAll')==='1';$('#rdMicAll').addEventListener('change',e=>{LS('micAll',e.target.checked?'1':'0');hablo=false;micSet();});
$('#rdTalk').addEventListener('click',()=>{hablo=!hablo;micSet();});
document.getElementById('kDown')?.addEventListener('click',()=>{if(R.mic){hablo=true;micSet();}});
document.getElementById('kUp')?.addEventListener('click',()=>{hablo=false;micSet();});
setInterval(micSet,50);
$('#rdMic').checked=LS('mic')!=='0';$('#rdMic').addEventListener('change',e=>{LS('mic',e.target.checked?'1':'0');micSet();});
$('#rdMicV').value=LS('micV')||'100';$('#rdMicV').addEventListener('input',e=>{LS('micV',e.target.value);micSet();});
$('#rdSysV').value=LS('sysV')||'100';$('#rdSysV').addEventListener('input',e=>{LS('sysV',e.target.value);if(R.sysG)R.sysG.gain.value=+e.target.value/100;});

/* El creador (sesión de /admin) o un locutor con Pase Mágico de regalo (sesión de la web) */
async function adminClient(){const db=window.ALDEA_DB;if(!db?.configured)throw new Error('Supabase no está conectado.');return db.locutorClient();}
const title=()=>{const t=($('#song')?.textContent||'').trim();return t&&t!=='—'?t.slice(0,140):'CUBAS TV Radio';};
const prog=()=>($('#rdProg').value.trim()||'Radio CUBAS TV').slice(0,60),host=()=>($('#rdHost').value.trim()||'cubas.ia').slice(0,40);
/* radio_titulo lleva la canción, el programa, el locutor y si habla (sin cambiar Supabase). */
/* t: sale en el en vivo de la Programación · u: sale en la app CUBASTV Music */
const toTv=()=>$('#rdToTv').checked,toMusic=()=>$('#rdToMusic').checked;
const info=()=>JSON.stringify({c:title(),p:prog(),l:host(),m:!!R.mic&&$('#rdMic').checked,t:toTv(),u:toMusic()});
const destTxt=()=>{$('#rdDestTxt').textContent=toTv()&&toMusic()?'Se escucha en el en vivo y en Music.':toTv()?'Solo en el en vivo: Music sigue con la música de cada persona.':toMusic()?'Solo en Music: el en vivo sigue con su programación normal.':'⚠️ Elige al menos un destino.';};
$('#rdToTv').checked=LS('toTv')!=='0';$('#rdToMusic').checked=LS('toMusic')!=='0';destTxt();
['#rdToTv','#rdToMusic'].forEach(q=>$(q).addEventListener('change',e=>{LS(q==='#rdToTv'?'toTv':'toMusic',e.target.checked?'1':'0');$('.rd-dest').classList.remove('need');destTxt();
  if(R.on&&!toTv()&&!toMusic()){e.target.checked=true;LS(q==='#rdToTv'?'toTv':'toMusic','1');destTxt();st('Al aire tiene que quedar al menos un destino. Para terminar usa «⏹ Terminar radio».',true);return;}upNow();}));
async function setRow(c,on){const v=on?{radio_sesion:R.sesion,radio_titulo:info(),radio_hasta:new Date(Date.now()+60000).toISOString(),radio_video:!!R.vid}:{radio_sesion:'',radio_hasta:null,radio_video:false};
  const r=await c.rpc('radio_estado',{p_sesion:v.radio_sesion,p_titulo:v.radio_titulo??'',p_hasta:v.radio_hasta,p_video:v.radio_video});
  if(!r.error)return;
  const {error}=await c.from('transmision').update(v).eq('id',1);if(error)throw r.error.code==='PGRST202'?error:r.error;}   // sin el SQL de locutores: como antes (solo el creador)
/* El navegador elige la mejor calidad de Opus: estéreo y 128 kbps (como una radio por internet). */
const stereo=sdp=>sdp.replace(/a=fmtp:(\d+) (.*)\r\n/g,(m,pt,p)=>/opus/i.test((sdp.match(new RegExp('a=rtpmap:'+pt+' ([^/]+)'))||[])[1]||'')?`a=fmtp:${pt} ${p.replace(/;?(stereo|sprop-stereo|maxaveragebitrate)=[^;]*/g,'')};stereo=1;sprop-stereo=1;maxaveragebitrate=128000\r\n`:m);

async function start(){
  if(R.on)return;
  const miss=['#rdProg','#rdHost'].filter(q=>!$(q).value.trim());
  document.querySelectorAll('#rdProg,#rdHost').forEach(x=>x.classList.toggle('need',miss.includes('#'+x.id)));
  if(miss.length){st('✍️ Escribe el nombre del programa y tu nombre o apelativo antes de salir al aire.',true);$(miss[0]).focus();return;}
  if(!toTv()&&!toMusic()){$('.rd-dest').classList.add('need');st('📡 Marca a dónde transmitir: 📺 En vivo, 🎵 App Music o los dos.',true);return;}
  $('#rdGo').disabled=true;
  // 🔊 El mezclador se crea YA, con el clic: si se crea después de la ventana de compartir, Chrome lo deja en pausa y envía silencio.
  try{R.ac=new AudioContext({latencyHint:'playback'});R.ac.resume().catch(()=>{});}catch{R.ac=null;}
  try{
    const c=await adminClient();
    const tok=(await c.auth.getSession()).data.session?.access_token;if(!tok)throw new Error('Tu sesión venció: entra otra vez con tu correo y vuelve a abrir la consola.');
    const AUD={echoCancellation:false,noiseSuppression:false,autoGainControl:false};
    if(MODE==='video'){
      const C=window.CONSOLA;
      if(C&&!C.tvOk()){document.getElementById('openTv')?.click();throw new Error('📺 Primero abre la ventana de transmisión (se acaba de abrir): tócala una vez para darle sonido y luego vuelve a tocar «Salir al aire».');}
      if(C&&!C.S.control)document.getElementById('take')?.click();   // 🎛 tomas el control: tú conduces
      st('1/3 · Elige la pestaña o ventana «La aldea mágica · en vivo» (la transmisión) y marca «Compartir audio de la pestaña».');
      const cap=await navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30,max:30}},audio:AUD,selfBrowserSurface:'exclude',preferCurrentTab:false,surfaceSwitching:'include'});
      R.vid=cap.getVideoTracks()[0]||null;if(!R.vid){cap.getTracks().forEach(t=>t.stop());throw new Error('No llegó la imagen. Vuelve a tocar «Salir al aire» y elige la transmisión.');}
      R.vid.contentHint='motion';R.vid.addEventListener('ended',()=>{if(R.on){stop();st('⏹ Se dejó de compartir la transmisión: el en vivo salió del aire.',true);}});
      if(cap.getAudioTracks().length){R.sys=new MediaStream(cap.getAudioTracks());tabSet(esTab(R.vid));}
      else{st('El sonido no vino con la imagen (pasa al elegir una «Ventana»). Ahora elige «Pantalla completa» y marca «Compartir audio del sistema»: solo se usa el sonido.');
        const snd=await navigator.mediaDevices.getDisplayMedia({video:true,audio:AUD,systemAudio:'include',selfBrowserSurface:'include',monitorTypeSurfaces:'include'});
        snd.getVideoTracks().forEach(t=>t.stop());if(!snd.getAudioTracks().length){R.vid.stop();R.vid=null;throw new Error('No llegó el sonido: marca «Compartir audio del sistema» o «Compartir audio de la pestaña».');}
        R.sys=snd;}
    }else{
    st('1/3 · Elige «Pantalla completa» y marca «Compartir audio del sistema» (o elige la pestaña de la transmisión con «Compartir audio de la pestaña»).');
    R.sys=await navigator.mediaDevices.getDisplayMedia({video:true,audio:AUD,systemAudio:'include',selfBrowserSurface:'include',surfaceSwitching:'include',monitorTypeSurfaces:'include'});
    if(!R.sys.getAudioTracks().length){R.sys.getTracks().forEach(t=>t.stop());R.sys=null;throw new Error('No llegó el sonido: al compartir, marca «Compartir audio del sistema» (Pantalla completa) o «Compartir audio de la pestaña». Vuelve a tocar «Salir al aire».');}
    tabSet(esTab(R.sys.getVideoTracks()[0]));R.sys.getVideoTracks().forEach(t=>t.stop());   // solo se usa el sonido
    }
    R.sys.getAudioTracks()[0].addEventListener('ended',()=>{if(R.on){stop();st('⏹ Se dejó de compartir el sonido: la radio salió del aire.',true);}});
    if($('#rdMic').checked){st('2/3 · Permite el micrófono para hablar al aire.');
      try{const mid=document.getElementById('mic')?.value;R.mic=await navigator.mediaDevices.getUserMedia({audio:{deviceId:mid?{ideal:mid}:undefined,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});}
      catch{R.mic=null;st('⚠️ Sin micrófono: la radio sale solo con la música. Revisa el permiso del micrófono si quieres hablar.',true);}}
    const ac=R.ac||(R.ac=new AudioContext({latencyHint:'playback'}));try{await ac.resume();}catch{}const dest=ac.createMediaStreamDestination();dest.channelCount=2;
    R.sysG=ac.createGain();R.sysG.gain.value=+$('#rdSysV').value/100;ac.createMediaStreamSource(R.sys).connect(R.sysG).connect(dest);
    R.micG=ac.createGain();R.micG.gain.value=0;hablo=false;   // empieza cerrado
    R.an=ac.createAnalyser();R.an.fftSize=512;
    if(R.mic){const ms=ac.createMediaStreamSource(R.mic);ms.connect(R.micG);R.micG.connect(dest);R.micG.connect(R.an);}
    R.sysG.connect(R.an);
    st('3/3 · Conectando con Cloudflare…');
    const pc=R.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'});
    // Si el mezclador no arrancó, se envía el sonido compartido directo (sin control de volumen), nunca silencio.
    const outTrack=ac.state==='running'?dest.stream.getAudioTracks()[0]:R.sys.getAudioTracks()[0];
    if(ac.state!=='running')st('⚠️ El mezclador de la consola no arrancó: sale el sonido compartido directo (sin tu micrófono).',true);
    const tr=pc.addTransceiver(outTrack,{direction:'sendonly'});
    const tv=R.vid?pc.addTransceiver(R.vid,{direction:'sendonly',sendEncodings:[{maxBitrate:2200000,maxFramerate:30}]}):null;
    await pc.setLocalDescription(await pc.createOffer());
    const tracks=[{mid:tr.mid,name:'radio'}];if(tv)tracks.push({mid:tv.mid,name:'video'});
    const r=await fetch('/api/radio/publicar',{method:'POST',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify({sdp:pc.localDescription.sdp,tracks})});
    const v=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(v.reason==='noKey'?'📻 La radio todavía no está activada en Cloudflare: falta crear la aplicación Realtime y guardar RT_APP_ID y RT_APP_TOKEN (mira la guía de abajo).':v.error||'No se pudo salir al aire.');
    await pc.setRemoteDescription({type:'answer',sdp:stereo(v.sdp)});
    R.sesion=v.sesion;
    await new Promise((ok,ko)=>{const t=setTimeout(()=>ko(new Error('Cloudflare no respondió. Revisa tu internet y vuelve a intentar.')),15000);
      const chk=()=>{if(pc.connectionState==='connected'){clearTimeout(t);ok();}else if(pc.connectionState==='failed'){clearTimeout(t);ko(new Error('No se pudo conectar el audio con Cloudflare.'));}};
      pc.addEventListener('connectionstatechange',chk);chk();});
    airSet(true);   // antes de anunciar la radio, para que ninguna ventana de aquí llegue a sonar
    await setRow(c,true).catch(e=>{throw new Error(/radio_|column/i.test(e.message||'')?'Falta preparar Supabase: ejecuta supabase/actualizacion-radio-en-vivo.sql.':(e.message||String(e)));});
    pc.addEventListener('connectionstatechange',()=>{if(R.on&&pc.connectionState==='failed'){stop();st('⚠️ Se cortó la conexión con Cloudflare: la radio salió del aire. Toca «Salir al aire» para volver.',true);}});
    R.on=true;R.t0=Date.now();
    R.hb=setInterval(()=>{setRow(c,true).catch(()=>{});},20000);
    st(R.vid?'🔴 AL AIRE en la app con video · los usuarios con sesión ven la transmisión y te escuchan.':'🔴 AL AIRE en la app · los usuarios con sesión te escuchan en «📻 Radio en vivo».');meter();
    window.CONSOLA?.log?.('📻 Radio en la app: al aire');
  }catch(e){cleanup();st(e.name==='NotAllowedError'?'Cancelaste el permiso. Toca «Salir al aire» para intentarlo otra vez.':(e.message||String(e)),true);}
  finally{$('#rdGo').disabled=false;paint();}
}
function cleanup(){airSet(false);tabSet(false);hablo=false;clearInterval(R.hb);cancelAnimationFrame(R.raf);try{R.pc?.close();}catch{}
  R.sys?.getTracks().forEach(t=>t.stop());R.vid?.stop();R.mic?.getTracks().forEach(t=>t.stop());try{R.ac?.close();}catch{}
  Object.assign(R,{on:false,vid:null,pc:null,ac:null,mic:null,sys:null,micG:null,sysG:null,an:null});$('#rdLvl').style.width='0%';$('#rdTime').textContent='';}
async function stop(){const was=R.on;cleanup();paint();if(!was)return;$('#rdProg').value='';$('#rdHost').value='';st('⏹ Saliste del aire en la app. La web vuelve a la programación automática.');
  try{const c=await adminClient();await setRow(c,false);}catch{}window.CONSOLA?.log?.('📻 Radio en la app: fuera del aire');}
function meter(){const a=R.an;if(!a)return;const d=new Uint8Array(a.fftSize);
  const f=()=>{if(!R.an)return;a.getByteTimeDomainData(d);let m=0;for(const x of d)m=Math.max(m,Math.abs(x-128));$('#rdLvl').style.width=Math.min(100,m/1.1)+'%';
    // 🔇 Aviso si no entra sonido: así sabes que el público oiría silencio
    if(m>2){R.lastSnd=Date.now();if(R.silWarn){R.silWarn=false;st('🔊 Sonido llegando: el público te escucha.');}}
    else if(Date.now()-(R.lastSnd||R.t0)>8000&&!R.silWarn){R.silWarn=true;st('🔇 No entra sonido a la radio: el público oye silencio. Revisa que suene una canción y que al compartir marcaste «Compartir audio del sistema» o «…de la pestaña» (la pestaña donde suena la música). Si la música suena en la ventana de transmisión, comparte esa ventana o «Pantalla completa», no la consola.',true);}
    const s=Math.floor((Date.now()-R.t0)/1000);$('#rdTime').textContent=`${Math.floor(s/3600)}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;R.raf=requestAnimationFrame(f);};f();}
$('#rdProg').value='';$('#rdHost').value='';
let upT=0;const upNow=()=>{if(upT||!R.on)return;upT=setTimeout(()=>{upT=0;if(R.on)adminClient().then(c=>setRow(c,true)).catch(()=>{});},700);};
$('#rdProg').addEventListener('input',e=>{e.target.classList.remove('need');upNow();});$('#rdHost').addEventListener('input',e=>{e.target.classList.remove('need');upNow();});
$('#rdMic').addEventListener('change',upNow);
const songEl=document.getElementById('song');let lastSong=title();if(songEl)new MutationObserver(()=>{const t=title();if(t!==lastSong){lastSong=t;upNow();}}).observe(songEl,{childList:true,characterData:true,subtree:true});   // cambia la canción → la web lo ve al instante
$('#rdGo').addEventListener('click',start);$('#rdStop').addEventListener('click',stop);
addEventListener('pagehide',()=>{if(!R.on)return;airSet(false);const db=window.ALDEA_DB;db?.locutorClient?.().then(c=>c.rpc('radio_estado',{p_sesion:'',p_titulo:'',p_hasta:null,p_video:false}).then(r=>{if(r.error)return c.from('transmision').update({radio_sesion:'',radio_hasta:null}).eq('id',1);})).catch(()=>{});});
paint();
window.RADIO_APP={start,stop,get on(){return R.on;}};
})();
