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
const R={on:false,vid:null,pc:null,ac:null,mic:null,sys:null,micG:null,sysG:null,sesion:'',hb:0,an:null,raf:0,t0:0,espera:false,fin:false,callado:false,espT:0};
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
document.querySelectorAll('[data-rdm]').forEach(b=>b.addEventListener('click',()=>{if(R.on||R.espera)return;MODE=b.dataset.rdm;LS('modo',MODE);modePaint();}));
modePaint();
const paint=()=>{document.querySelectorAll('[data-rdm]').forEach(b=>b.disabled=R.on||R.espera);btn.setAttribute('aria-pressed',R.on?'true':'false');btn.classList.toggle('live',R.on);
  const oc=R.on||R.espera;$('#rdGo').hidden=oc;$('#rdStop').hidden=!oc;$('#rdStop').textContent=R.espera?'✕ Cancelar la espera':'⏹ Terminar radio';mesaPaint();$('#rdMicRow').classList.toggle('dim',!R.on);};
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
const micOpen=()=>{const S=window.CONSOLA?.S;return !R.callado&&$('#rdMic').checked&&($('#rdMicAll').checked||hablo||!!S?.manual||!!(S?.autoOn&&performance.now()-S.autoT<900));};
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
const info=()=>JSON.stringify({c:title(),p:prog(),l:host(),m:!!R.mic&&$('#rdMic').checked,t:toTv(),u:toMusic(),f:flE});
const destTxt=()=>{$('#rdDestTxt').textContent=toTv()&&toMusic()?'Se escucha en el en vivo y en Music.':toTv()?'Solo en el en vivo: Music sigue con la música de cada persona.':toMusic()?'Solo en Music: el en vivo sigue con su programación normal.':'⚠️ Elige al menos un destino.';};
$('#rdToTv').checked=LS('toTv')!=='0';$('#rdToMusic').checked=LS('toMusic')!=='0';destTxt();
['#rdToTv','#rdToMusic'].forEach(q=>$(q).addEventListener('change',e=>{LS(q==='#rdToTv'?'toTv':'toMusic',e.target.checked?'1':'0');$('.rd-dest').classList.remove('need');destTxt();
  if(R.on&&!toTv()&&!toMusic()){e.target.checked=true;LS(q==='#rdToTv'?'toTv':'toMusic','1');destTxt();st('Al aire tiene que quedar al menos un destino. Para terminar usa «⏹ Terminar radio».',true);return;}upNow();}));
async function setRow(c,on){const v=on?{radio_sesion:R.sesion,radio_titulo:info(),radio_hasta:new Date(Date.now()+60000).toISOString(),radio_video:!!R.vid}:{radio_sesion:R.sesion,radio_hasta:null,radio_video:false};
  const r=await c.rpc('radio_estado',{p_sesion:v.radio_sesion,p_titulo:v.radio_titulo??'',p_hasta:v.radio_hasta,p_video:v.radio_video});
  if(!r.error)return;if(r.error.code!=='PGRST202')throw r.error;   // p. ej. OCUPADO: otro locutor tiene el mando
  const {error}=await c.from('transmision').update(on?v:{...v,radio_sesion:''}).eq('id',1);if(error)throw error;}   // sin el SQL de locutores: como antes (solo el creador)
/* El navegador elige la mejor calidad de Opus: estéreo y 128 kbps (como una radio por internet). */
const stereo=sdp=>sdp.replace(/a=fmtp:(\d+) (.*)\r\n/g,(m,pt,p)=>/opus/i.test((sdp.match(new RegExp('a=rtpmap:'+pt+' ([^/]+)'))||[])[1]||'')?`a=fmtp:${pt} ${p.replace(/;?(stereo|sprop-stereo|maxaveragebitrate)=[^;]*/g,'')};stereo=1;sprop-stereo=1;maxaveragebitrate=128000\r\n`:m);

/* ---------- 📻 Transmisión continua para los oyentes (radio-flujo.js + worker/flujo.mjs) ----------
   flE viaja en radio_titulo: 1 = lista, 2 = empezando, 0 = no disponible (los oyentes usan Realtime, como siempre) */
let FL=null,flE=0,flT=0;
const flPon=v=>{clearTimeout(flT);if(flE!==v){flE=v;upNow();}};
const flTarda=ms=>{clearTimeout(flT);flT=setTimeout(()=>flPon(0),ms);};
async function flujoOn(){const pc=R.pc;if(!flE)return;flTarda(15000);
  try{const e=await window.RADIO_FLUJO.emisor(R.salida,{sesion:R.sesion,token:async()=>(await (await adminClient()).auth.getSession()).data.session?.access_token,
      estado:x=>{if(R.pc!==pc)return;if(x==='aire'){clearTimeout(flT);if(flE!==1)flT=setTimeout(()=>{if(FL?.ok)flPon(1);else flTarda(15000);},12500);}   // primero junta la reserva de 12 s
      else if(x==='corte'){if(flE===1)flTarda(25000);}else if(x==='error')flPon(0);}});
    if(R.pc!==pc){e?.cerrar();return;}FL=e;if(e)e.aire();else flPon(0);}catch{flPon(0);}}
function flujoOff(){clearTimeout(flT);try{FL?.fin();}catch{}FL=null;flE=0;}

/* ---------- 🎙 El mando: solo transmite un locutor a la vez (supabase/actualizacion-turnos.sql) ----------
   Quien llega con otro al aire queda LISTO y en espera: su señal ya está conectada, pero nadie la oye. Entra cuando le ceden el
   mando, cuando empieza su turno o cuando el otro termina. El que sale sigue enviando unos segundos, para que no haya silencio,
   y después su lista queda en pausa. Sin esa actualización en Supabase, todo funciona como antes. */
let MESA=null,hayMesa=null,mesaAt=0;
async function mesa(a='ver'){const c=await adminClient();const r=await c.rpc('radio_mesa',{p_accion:a,p_nombre:host(),p_sesion:R.sesion||''});mesaAt=Date.now();
  if(r.error){if(r.error.code==='PGRST202'){hayMesa=false;MESA=null;mesaPaint();return null;}throw r.error;}
  hayMesa=true;MESA=r.data;mesaPaint();if(R.on&&!R.fin&&MESA.mando&&MESA.mando.sesion!==R.sesion)relevado();return MESA;}
async function tomar(c,forzar=false){const r=await c.rpc('radio_tomar',{p_sesion:R.sesion,p_titulo:info(),p_video:!!R.vid,p_forzar:forzar});
  if(r.error){if(r.error.code==='PGRST202')return null;throw r.error;}return r.data;}
const hhmm=t=>new Date(t).toLocaleTimeString('es-PE',{hour:'numeric',minute:'2-digit'});
function mesaPaint(){const e=$('#rdMesa');if(!e)return;e.hidden=!MESA;if(!MESA)return;const M=MESA,mia=!!M.mando&&M.mando.sesion===R.sesion&&R.on,esp=M.espera;
  const l=[M.mando?`🔴 Al aire: ${mia?'tú':M.mando.nombre} · desde las ${hhmm(M.mando.desde)}`:'⚪ El mando está libre'];
  if(M.turno)l.push(`📅 Turno de ${M.turno.mio?'ti':M.turno.nombre}${M.turno.programa?' · '+M.turno.programa:''} · hasta las ${hhmm(M.turno.termina)}`);
  if(M.sigue)l.push(`⏭ Sigue ${M.sigue.mio?'tú':M.sigue.nombre} · ${new Date(M.sigue.empieza).toLocaleDateString('es-PE',{weekday:'short'})} ${hhmm(M.sigue.empieza)}`);
  if(esp&&!esp.mio)l.push(`🙋 ${esp.nombre} está listo para entrar`);
  const t=l.join('\n');if($('#rdMesaT').textContent!==t)$('#rdMesaT').textContent=t;
  const ce=$('#rdCeder');ce.hidden=!(mia&&esp&&!esp.mio&&!R.fin);ce.disabled=!!esp?.acepta;ce.textContent=esp?.acepta?'⏳ Pasando el mando…':`🤝 Pasar el mando a ${esp?.nombre||''}`;
  $('#rdForzar').hidden=!(R.espera&&M.admin);}
/* Sale al aire: ya con el mando */
function alAire(c){clearInterval(R.espT);R.espera=false;airSet(true);R.on=true;R.t0=Date.now();
  R.hb=setInterval(()=>{if(!R.fin)setRow(c,true).catch(latido);},20000);
  st(R.vid?'🔴 AL AIRE en la app con video · los usuarios con sesión ven la transmisión y te escuchan.':'🔴 AL AIRE en la app · los usuarios con sesión te escuchan en «📻 Radio en vivo».');meter();paint();flujoOn();
  window.CONSOLA?.log?.('📻 Radio en la app: al aire');if(hayMesa)mesa().catch(()=>{});}
const latido=e=>{if(/OCUPADO/.test(e?.message||''))relevado();};
function esperar(c){R.espera=true;let ocupado=false;const paso=async(forzar=false)=>{if(!R.espera||ocupado)return;ocupado=true;
    try{const M=await mesa('pedir');if(!R.espera)return;
      if(forzar||!M?.mando||(M.espera?.mio&&M.espera.acepta)||M.turno?.mio){const r=await tomar(c,forzar);if(!R.espera)return;if(r?.ok){alAire(c);return;}}
      st(`🟡 Estás listo y en espera: todavía no te escuchan. Al aire: ${M?.mando?.nombre||'otro locutor'}. Entras cuando te pase el mando${M?.sigue?.mio?`, o solo a las ${hhmm(M.sigue.empieza)}, cuando empieza tu turno`:''}.`);}
    catch{st('🟡 En espera. No pude consultar el mando: reintento…',true);}finally{ocupado=false;}};
  R.espT=setInterval(paso,3000);R.paso=paso;paint();paso();}
/* Otro locutor tomó el mando: mi señal sigue unos segundos mientras los oyentes cambian, y se apaga suave */
function relevado(){if(R.fin||!R.on)return;R.fin=true;clearInterval(R.hb);const q=MESA?.mando?.nombre||'El siguiente locutor';
  st(`🤝 ${q} ya tiene el mando. Tu señal se apaga suave en unos segundos…`);mesaPaint();const pc=R.pc;
  setTimeout(()=>{if(R.pc!==pc)return;R.callado=true;try{R.sysG.gain.setTargetAtTime(0,R.ac.currentTime,.8);}catch{}},13000);
  setTimeout(()=>{if(R.pc!==pc)return;try{djCh?.postMessage({t:'cmd',cmd:'dj-soltar'});}catch{}window.CONSOLA?.cmd?.('dj-pause');cleanup();paint();$('#rdProg').value='';$('#rdHost').value='';
    st(`✅ ${q} está al aire. Tu música quedó en pausa donde iba; para volver, toca «Salir al aire».`);window.CONSOLA?.log?.('📻 Radio en la app: relevo a '+q);mesa().catch(()=>{});},17000);}
$('#rdCeder')?.addEventListener('click',()=>mesa('ceder').catch(e=>st('No se pudo pasar el mando: '+(e.message||e),true)));
$('#rdForzar')?.addEventListener('click',()=>R.paso?.(true));
setInterval(()=>{if(R.espera||Date.now()-mesaAt<(hayMesa===false?60000:R.on?4000:8000))return;if(R.on||!box.hidden)mesa().catch(()=>{mesaAt=Date.now();});},1000);

async function start(){
  if(R.on||R.espera)return;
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
      R.vid.contentHint='motion';R.vid.addEventListener('ended',()=>{if(R.on||R.espera){stop(true);st('⏹ Se dejó de compartir la transmisión: el en vivo salió del aire.',true);}});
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
    R.sys.getAudioTracks()[0].addEventListener('ended',()=>{if(R.on||R.espera){stop(true);st('⏹ Se dejó de compartir el sonido: la radio salió del aire.',true);}});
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
    R.salida=new MediaStream([outTrack]);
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
    pc.addEventListener('connectionstatechange',()=>{if(R.espera&&pc.connectionState==='failed'){stop(true);st('⚠️ Se cortó la conexión mientras esperabas. Toca «Salir al aire» otra vez.',true);}});
    pc.addEventListener('connectionstatechange',()=>{if(R.on&&pc.connectionState==='failed'){stop(true);st('⚠️ Se cortó la conexión con Cloudflare: la radio salió del aire. Toca «Salir al aire» para volver.',true);}});
    flE=await window.RADIO_FLUJO?.puede()?2:0;
    const tm=await tomar(c);
    if(tm&&!tm.ok){esperar(c);return;}
    if(!tm){airSet(true);   // antes de anunciar la radio, para que ninguna ventana de aquí llegue a sonar
      await setRow(c,true).catch(e=>{throw new Error(/radio_|column/i.test(e.message||'')?'Falta preparar Supabase: ejecuta supabase/actualizacion-radio-en-vivo.sql.':(e.message||String(e)));});}
    alAire(c);
  }catch(e){cleanup();st(e.name==='NotAllowedError'?'Cancelaste el permiso. Toca «Salir al aire» para intentarlo otra vez.':(e.message||String(e)),true);}
  finally{$('#rdGo').disabled=false;paint();}
}
function cleanup(){flujoOff();airSet(false);tabSet(false);hablo=false;clearInterval(R.hb);clearInterval(R.espT);cancelAnimationFrame(R.raf);try{R.pc?.close();}catch{}
  R.sys?.getTracks().forEach(t=>t.stop());R.vid?.stop();R.mic?.getTracks().forEach(t=>t.stop());try{R.ac?.close();}catch{}
  Object.assign(R,{on:false,espera:false,fin:false,callado:false,paso:null,vid:null,pc:null,ac:null,mic:null,sys:null,micG:null,sysG:null,an:null});$('#rdLvl').style.width='0%';$('#rdTime').textContent='';}
async function stop(ya=false){if(R.fin&&!ya)return;
  if(R.espera){cleanup();paint();st('Cancelaste la espera.');mesa('cancelar').catch(()=>{});return;}
  // Si hay alguien listo, se le pasa el mando antes de apagar: así no hay silencio
  if(!ya&&R.on&&MESA?.espera&&!MESA.espera.mio){const n=MESA.espera.nombre;st(`🤝 ${n} está listo: le paso el mando…`);try{await mesa('ceder');for(let i=0;i<10&&R.on&&!R.fin;i++)await new Promise(r=>setTimeout(r,1000));}catch{}if(R.fin||!R.on)return;}
  const fin=R.fin,was=R.on&&!fin;cleanup();paint();if(!was)return;$('#rdProg').value='';$('#rdHost').value='';st('⏹ Saliste del aire en la app. La web vuelve a la programación automática.');
  try{const c=await adminClient();await setRow(c,false);}catch{}mesa().catch(()=>{});window.CONSOLA?.log?.('📻 Radio en la app: fuera del aire');}
function meter(){const a=R.an;if(!a)return;const d=new Uint8Array(a.fftSize);
  const f=()=>{if(!R.an)return;a.getByteTimeDomainData(d);let m=0;for(const x of d)m=Math.max(m,Math.abs(x-128));$('#rdLvl').style.width=Math.min(100,m/1.1)+'%';
    // 🔇 Aviso si no entra sonido: así sabes que el público oiría silencio
    if(m>2){R.lastSnd=Date.now();if(R.silWarn){R.silWarn=false;st('🔊 Sonido llegando: el público te escucha.');}}
    else if(Date.now()-(R.lastSnd||R.t0)>8000&&!R.silWarn){R.silWarn=true;st('🔇 No entra sonido a la radio: el público oye silencio. Revisa que suene una canción y que al compartir marcaste «Compartir audio del sistema» o «…de la pestaña» (la pestaña donde suena la música). Si la música suena en la ventana de transmisión, comparte esa ventana o «Pantalla completa», no la consola.',true);}
    const s=Math.floor((Date.now()-R.t0)/1000);$('#rdTime').textContent=`${Math.floor(s/3600)}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;R.raf=requestAnimationFrame(f);};f();}
$('#rdProg').value='';$('#rdHost').value='';
let upT=0;const upNow=()=>{if(upT||!R.on)return;upT=setTimeout(()=>{upT=0;if(R.on&&!R.fin)adminClient().then(c=>setRow(c,true)).catch(latido);},700);};
$('#rdProg').addEventListener('input',e=>{e.target.classList.remove('need');upNow();});$('#rdHost').addEventListener('input',e=>{e.target.classList.remove('need');upNow();});
$('#rdMic').addEventListener('change',upNow);
const songEl=document.getElementById('song');let lastSong=title();if(songEl)new MutationObserver(()=>{const t=title();if(t!==lastSong){lastSong=t;upNow();}}).observe(songEl,{childList:true,characterData:true,subtree:true});   // cambia la canción → la web lo ve al instante
$('#rdGo').addEventListener('click',start);$('#rdStop').addEventListener('click',()=>stop());
addEventListener('pagehide',()=>{if(!R.on||R.fin)return;airSet(false);const db=window.ALDEA_DB;db?.locutorClient?.().then(c=>c.rpc('radio_estado',{p_sesion:R.sesion,p_titulo:'',p_hasta:null,p_video:false}).then(r=>{if(r.error?.code==='PGRST202')return c.from('transmision').update({radio_sesion:'',radio_hasta:null}).eq('id',1);})).catch(()=>{});});
paint();
window.RADIO_APP={start,stop,get on(){return R.on;},get espera(){return R.espera;}};
})();
