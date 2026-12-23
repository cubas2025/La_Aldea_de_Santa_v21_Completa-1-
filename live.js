(() => {
'use strict';
/* Canal «Santa en vivo» (público) y panel del creador (modo presentador para transmitir).
   Sobre el video: panel con cuenta regresiva a Navidad, fecha, hora y nombres leídos (en tiempo real)
   y un cintillo de noticias que se desplaza. Idiomas: español, inglés y portugués (Brasil). */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const cfg=window.ALDEA_LIVE||{playlist:[]}, pay=window.ALDEA_PAY, cardMusic=window.SANTA_MUSIC||[];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const items=cfg.playlist.filter(i=>i.src&&i.duration>0).map(i=>({...i,repeat:Math.max(1,i.repeat||1),span:i.duration*Math.max(1,i.repeat||1)}));
/* Estado «en vivo»: valores de live-data.js, reemplazados por el interruptor de /admin (Supabase). */
const ttUrl=u=>u?`https://www.tiktok.com/@${encodeURIComponent(String(u).trim().replace(/^@/,''))}/live`:'';
const ytId=v=>{v=String(v||'').trim();const m=v.match(/(?:youtu\.be\/|[?&]v=|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/);return m?m[1]:/^[\w-]{11}$/.test(v)?v:'';};
const liveState={liveNow:!!cfg.liveNow,tiktokUser:cfg.tiktokUser||'',youtube:cfg.youtubeLiveId||''};
let tiktokUrl=ttUrl(liveState.tiktokUser);
/* Retransmisión: los saludos grabados de «Niños buenos», consecutivos y con su propio audio. */
const retrans=(window.NINOS_BUENOS?.items||[]).filter(it=>cfg.retransmision?.[it.id]>0).map(it=>({src:it.src,label:it.label.replace(/ · versión \d+$/,''),special:it.special,duration:cfg.retransmision[it.id],repeat:1,span:cfg.retransmision[it.id]}));
const CHANNELS={lista:items,retrans};
const totalOf=list=>list.reduce((s,i)=>s+i.span,0);
const liveMusic=cfg.musica?.length?cfg.musica:cardMusic.map(m=>({src:m.src,title:m.title,gain:1}));

/* ---------- Textos en tres idiomas ---------- */
const fmtN=(n,loc)=>Number(n).toLocaleString(loc);
const STR={
  es:{loc:'es-PE',fmtV:'▯ Vertical',fmtH:'▭ Horizontal',hSound:'🔊 Activar sonido',hMute:'🔇 Silenciar',hList:'🔴 Nombres guardados en vivo',hEp:'🎬 Episodios',hFull:'⛶ Pantalla completa',hOpen:'Abrir aparte ↗',eyebrow:'DESDE EL POLO NORTE · AHORA MISMO',h2:'Santa <em>en vivo.</em>',intro:'Mira a Santa en su aldea a cualquier hora. Cuando Santa transmite en TikTok, aquí aparece el botón para entrar a su en vivo y saludarlo.',
    tabLista:'🔴 Nombres guardados en vivo',tabRetrans:'📺 Retransmisión: saludos de Santa',langLabel:'Idioma de la lista:',live:'EN VIVO',replay:'RETRANSMISIÓN',kickerLista:'Ahora en la aldea',kickerRetrans:'Saludo grabado de Santa',
    soundOff:'🔇 Silenciar',soundLista:'🔊 Activar sonido · Santa lee los nombres',soundRetrans:'🔊 Activar sonido del saludo',full:'⛶ Pantalla completa',next:'A continuación',addName:'¿Quieres que Santa diga tu nombre? Escríbelo aquí',
    readToday:n=>`✨ Santa ya leyó ${n} nombres hoy`,approved:n=>n==='1'?'1 nombre en la lista de hoy':`${n} niños y niñas en la lista de hoy`,recorded:n=>`${n} nombres en la lista de los buenos`,
    noteEs:n=>`Solo los ${n} nombres grabados con la voz de Santa en español.`,noteOther:'Versión aparte, sin mezclarse con la voz en español.',
    faltan:'Faltan para Navidad',days:d=>d===1?'1 día':`${d} días`,xmas:'¡Feliz Navidad!',namesRead:n=>`${n} nombres leídos hoy`,greeting:x=>`Saludo de Santa para ${x}`,said:x=>`Santa nombra a ${x}`,
    askTitle:'¿Quieres que Santa salude a tu niño o niña en el en vivo?',askText:'Pide su saludo personalizado. Con tu autorización, Santa puede mostrarlo durante la transmisión.',askBtn:'Pedir su saludo',
    tiktokText:'Santa está transmitiendo ahora mismo. ¡Entra, salúdalo y escribe el nombre de tu niño o niña en el chat!',tiktokBtn:'Ver a Santa en TikTok LIVE',tiktokBadge:'EN VIVO EN TIKTOK',
    share:'Invita a tu familia a ver a Santa en vivo',shareText:'🎅🔴 Santa está en vivo desde el Polo Norte. ¡Míralo aquí!',recent:'Santa acaba de nombrar a:',
    ticker:d=>[d>0?`🎄 Faltan ${d===1?'1 día':d+' días'} para Navidad`:d===0?'🎄 ¡Mañana es Navidad!':'🎄 ¡Feliz Navidad desde La aldea mágica!','🎅 Bienvenidos al canal en vivo de La aldea mágica','🤝 ¡Comparte La aldea mágica con tus amigos y familiares y juntos seamos más!','🎄 Genios de la Aldea: comparte La aldea mágica con tus amigos y familiares y juntos seamos más.','✨ Escribe tu nombre en la web y Santa lo leerá en vivo','📬 Envía tu carta al Polo Norte desde la pestaña Gratis','🎁 Juega gratis «Regalos en los techos»','💬 Pide tu saludo personalizado de Santa por WhatsApp']},
  en:{loc:'en-US',fmtV:'▯ Vertical',fmtH:'▭ Horizontal',hSound:'🔊 Turn on sound',hMute:'🔇 Mute',hList:'🔴 Nice list',hEp:'🎬 Episodes',hFull:'⛶ Full screen',hOpen:'Open separately ↗',eyebrow:'FROM THE NORTH POLE · RIGHT NOW',h2:'Santa <em>live.</em>',intro:"Watch Santa in his village any time. When Santa streams on TikTok, a button appears here to join his live and say hi.",
    tabLista:"🔴 Santa's Nice List",tabRetrans:'📺 Replay: greetings from Santa',langLabel:'List language:',live:'LIVE',replay:'REPLAY',kickerLista:'Now in the village',kickerRetrans:"Santa's recorded greeting",
    soundOff:'🔇 Mute',soundLista:'🔊 Turn on sound · Santa reads the names',soundRetrans:'🔊 Turn on greeting sound',full:'⛶ Full screen',next:'Up next',addName:'Want Santa to say your name? Write it here',
    readToday:n=>`✨ Santa has read ${n} names today`,approved:n=>n==='1'?'1 name on today\'s list':`${n} children on today's list`,recorded:n=>`${n} names on the nice list`,
    noteEs:n=>`Only the ${n} names recorded in Santa's Spanish voice.`,noteOther:'Separate version, never mixed with the Spanish voice.',
    faltan:'Until Christmas',days:d=>d===1?'1 day':`${d} days`,xmas:'Merry Christmas!',namesRead:n=>`${n} names read today`,greeting:x=>`Santa's greeting for ${x}`,said:x=>`Santa names ${x}`,
    askTitle:'Want Santa to greet your child on the live?',askText:'Order a personalized greeting. With your permission, Santa can show it during the stream.',askBtn:'Order a greeting',
    tiktokText:'Santa is streaming right now. Join, say hi and write your child\'s name in the chat!',tiktokBtn:'Watch Santa on TikTok LIVE',tiktokBadge:'LIVE ON TIKTOK',
    share:'Invite your family to watch Santa live',shareText:'🎅🔴 Santa is live from the North Pole. Watch here!',recent:'Santa just named:',
    ticker:d=>[d>0?`🎄 ${d===1?'1 day':d+' days'} until Christmas`:d===0?'🎄 Christmas is tomorrow!':'🎄 Merry Christmas from La aldea mágica!',"🎅 Welcome to the La aldea mágica live channel",'✨ Write your name on the site and Santa will read it live','📬 Send your letter to the North Pole from the Free tab','🎁 Play «Gifts on the Rooftops» for free','💬 Order a personalized greeting from Santa on WhatsApp']},
  pt:{loc:'pt-BR',fmtV:'▯ Vertical',fmtH:'▭ Horizontal',hSound:'🔊 Ativar som',hMute:'🔇 Silenciar',hList:'🔴 Lista dos bonzinhos',hEp:'🎬 Episódios',hFull:'⛶ Tela cheia',hOpen:'Abrir à parte ↗',eyebrow:'DO POLO NORTE · AGORA MESMO',h2:'Papai Noel <em>ao vivo.</em>',intro:'Veja o Papai Noel na sua vila a qualquer hora. Quando ele transmitir no TikTok, aqui aparece o botão para entrar na live e dizer oi.',
    tabLista:'🔴 Lista dos bonzinhos',tabRetrans:'📺 Reprise: saudações do Papai Noel',langLabel:'Idioma da lista:',live:'AO VIVO',replay:'REPRISE',kickerLista:'Agora na vila',kickerRetrans:'Saudação gravada do Papai Noel',
    soundOff:'🔇 Silenciar',soundLista:'🔊 Ativar som · Papai Noel lê os nomes',soundRetrans:'🔊 Ativar som da saudação',full:'⛶ Tela cheia',next:'A seguir',addName:'Quer que o Papai Noel diga seu nome? Escreva aqui',
    readToday:n=>`✨ O Papai Noel já leu ${n} nomes hoje`,approved:n=>n==='1'?'1 nome na lista de hoje':`${n} crianças na lista de hoje`,recorded:n=>`${n} nomes na lista dos bonzinhos`,
    noteEs:n=>`Somente os ${n} nomes gravados na voz do Papai Noel em espanhol.`,noteOther:'Versão separada, nunca misturada com a voz em espanhol.',
    faltan:'Faltam para o Natal',days:d=>d===1?'1 dia':`${d} dias`,xmas:'Feliz Natal!',namesRead:n=>`${n} nomes lidos hoje`,greeting:x=>`Saudação do Papai Noel para ${x}`,said:x=>`Papai Noel diz ${x}`,
    askTitle:'Quer que o Papai Noel cumprimente seu filho na live?',askText:'Peça uma saudação personalizada. Com sua autorização, o Papai Noel pode mostrá-la durante a transmissão.',askBtn:'Pedir saudação',
    tiktokText:'O Papai Noel está transmitindo agora. Entre, diga oi e escreva o nome da criança no chat!',tiktokBtn:'Ver o Papai Noel no TikTok LIVE',tiktokBadge:'AO VIVO NO TIKTOK',
    share:'Convide sua família para ver o Papai Noel ao vivo',shareText:'🎅🔴 O Papai Noel está ao vivo do Polo Norte. Assista aqui!',recent:'O Papai Noel acabou de dizer:',
    ticker:d=>[d>0?`🎄 Faltam ${d===1?'1 dia':d+' dias'} para o Natal`:d===0?'🎄 Amanhã é Natal!':'🎄 Feliz Natal de La aldea mágica!','🎅 Bem-vindos ao canal ao vivo de La aldea mágica','✨ Escreva seu nome no site e o Papai Noel vai lê-lo ao vivo','📬 Envie sua carta ao Polo Norte na aba Grátis','🎁 Jogue grátis «Presentes nos telhados»','💬 Peça sua saudação personalizada do Papai Noel pelo WhatsApp']}
};
const titleOf=(it,l)=>it.label?(it.special?it.label:STR[l].greeting(l==='es'?it.label:window.ALDEA_LIVE_NAMES?.plain?.(it.label)||it.label)):(it['title_'+l]||it.title);

/* Cuenta regresiva a Navidad con la hora del dispositivo. */
function countdown(now=new Date()){
  const xmas=now.getMonth()===11&&now.getDate()===25;
  const year=now.getFullYear()+(now.getMonth()===11&&now.getDate()>25?1:0);
  const s=xmas?0:Math.max(0,Math.ceil((new Date(year,11,25)-now)/1000));
  return {xmas,days:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60};
}
const p2=n=>String(n).padStart(2,'0');

/* Panel sobre el video + cintillo animado (sirve para el canal y para el modo presentador). */
function mountOverlay(host,getLang){
  const el=document.createElement('div');el.className='live-overlay';el.setAttribute('aria-hidden','true');
  el.innerHTML='<div class="lo-hud"><small class="lo-faltan"></small><strong class="lo-days"></strong><span class="lo-time"></span><span class="lo-date"></span><span class="lo-names"></span></div><div class="live-ticker"><span class="lt-tag"></span><div class="lt-track"><div class="lt-move"></div></div></div>';
  host.append(el);
  const q=s=>el.querySelector(s),move=q('.lt-move');let recent=[],extra='',pending=null;
  function text(){const T=STR[getLang()],d=countdown(),list=T.ticker(d.xmas?-1:d.days);if(recent.length)list.splice(1,0,`${T.recent} ${recent.join(' · ')}`);if(extra)list.unshift(extra);return list.join('     ✦     ');}
  function apply(t){move.innerHTML=`<span>${esc(t)}</span><span>${esc(t)}</span>`;move.style.animationDuration=Math.max(28,Math.round(t.length*.22))+'s';}
  move.addEventListener('animationiteration',()=>{if(pending){apply(pending);pending=null;}});
  function refreshTicker(force){const t=text();if(force||!move.childElementCount)apply(t);else pending=t;}
  function tick(){
    const l=getLang(),T=STR[l],d=countdown(),now=new Date(),names=window.ALDEA_LIVE_NAMES?.namesToday?.()||0;
    q('.lo-faltan').textContent=d.xmas?'':T.faltan;
    q('.lo-days').textContent=d.xmas?T.xmas:T.days(d.days);
    q('.lo-time').textContent=d.xmas?'🎄':`${p2(d.h)}:${p2(d.m)}:${p2(d.s)}`;
    const date=now.toLocaleDateString(T.loc,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    q('.lo-date').textContent=date.charAt(0).toLocaleUpperCase(T.loc)+date.slice(1);
    q('.lo-names').textContent='✨ '+T.namesRead(fmtN(names,T.loc));
    q('.lt-tag').textContent=T.live;
  }
  refreshTicker(true);tick();
  const minute=setInterval(()=>refreshTicker(),60000);
  return {el,tick,addName(n){if(recent[0]===n)return;recent=[n,...recent.filter(x=>x!==n)].slice(0,6);refreshTicker();},setExtra(t){if(t===extra)return;extra=t;refreshTicker();},relang(){refreshTicker(true);tick();},destroy(){clearInterval(minute);el.remove();}};
}

/* Posición del canal según la hora: todos los visitantes ven lo mismo al mismo tiempo. */
function channelAt(list,ms=Date.now()){
  let t=(ms/1000)%totalOf(list);
  for(let i=0;i<list.length;i++){if(t<list[i].span)return {index:i,item:list[i],offset:t%list[i].duration,left:list[i].span-t};t-=list[i].span;}
  return {index:0,item:list[0],offset:0,left:list[0].span};
}
/* Piezas compartidas con la transmisión horizontal para YouTube (en-vivo-youtube.html). */
window.ALDEA_LIVE_KIT={STR,countdown,channelAt,titleOf,p2,esc,fmtN};
const pref={get(k,d){try{return localStorage.getItem(k)||d;}catch{return d;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
let mode=pref.get('aldea-live-mode','lista');if(!CHANNELS[mode]?.length)mode='lista';
function guessLang(){
  const saved=pref.get('aldea-live-lang','');if(STR[saved])return saved;
  const nav=(navigator.language||'').toLowerCase();
  if(pay?.country?.().id==='br'||nav.startsWith('pt'))return 'pt';
  if(nav.startsWith('en'))return 'en';
  return 'es';
}
let lang=guessLang();

/* ---------- Música de fondo: volumen igualado, transición suave y baja cuando habla Santa ---------- */
/* Todas las canciones en orden, una tras otra; al terminar la última, vuelve a empezar. */
const bg=new Audio();bg.preload='auto';
let bgIndex=0,bgLoaded=-1,duck=1,fade=1,duckTimer=0,bgBase=.5;
function bgVol(){const t=liveMusic[bgIndex%liveMusic.length]||{gain:1};bg.volume=Math.max(0,Math.min(1,bgBase*(t.gain||1)*duck*fade));}
bg.addEventListener('timeupdate',()=>{const left=bg.duration-bg.currentTime;fade=Math.max(0,Math.min(1,bg.currentTime/1.5,Number.isFinite(left)?left/2:1));bgVol();});
function loadTrack(i){bgIndex=((i%liveMusic.length)+liveMusic.length)%liveMusic.length;bg.src=liveMusic[bgIndex].src;bgLoaded=bgIndex;fade=0;}
bg.addEventListener('ended',()=>{loadTrack(bgIndex+1);bgVol();bg.play().catch(()=>{});});
bg.addEventListener('error',()=>{if(bgLoaded>=0){loadTrack(bgIndex+1);bg.play().catch(()=>{});}});   // si una canción falla, pasa a la siguiente
function startBg(){if(!liveMusic.length)return;if(bgLoaded<0)loadTrack(bgIndex);bgVol();bg.play().catch(()=>{});}
function duckFor(sec){duck=.6;bgVol();clearTimeout(duckTimer);duckTimer=setTimeout(()=>{duck=1;duckTimer=0;bgVol();},Math.max(.5,sec)*1000);}
/* Vigilante: si el celular pausó la música (cambio de canción en segundo plano, corte de red,
   bloqueo de pantalla), la reanuda; si se trabó, pasa a la siguiente canción. */
let bgWanted=false,bgLastTime=-1,bgStuck=0;
function ensureBg(){
  if(!bgWanted||!liveMusic.length||document.hidden)return;
  if(bgLoaded<0){startBg();return;}
  if(bg.ended){loadTrack(bgIndex+1);bgVol();bg.play().catch(()=>{});bgStuck=0;return;}
  if(bg.paused){bgVol();bg.play().catch(()=>{});return;}
  if(Math.abs(bg.currentTime-bgLastTime)<.05){if(++bgStuck>=8){loadTrack(bgIndex+1);bgVol();bg.play().catch(()=>{});bgStuck=0;}}else bgStuck=0;
  bgLastTime=bg.currentTime;
  if(duck<1&&!duckTimer){duck=1;}
  bgVol();
}
setInterval(ensureBg,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)ensureBg();});
const bgPlay=()=>{bgWanted=true;startBg();};
const bgStop=()=>{bgWanted=false;bg.pause();};

/* ---------- Canal público ---------- */
const root=$('#en-vivo');
let channelTimer=0,current=-1,soundOn=false,overlay=null,namer=null;
function playBg(){if(!soundOn)return;bgBase=.5;bgPlay();}
function buildChannel(){
  if(!root)return;
  root.innerHTML=`<div class="wrap"><div class="section-heading"><div><p class="eyebrow" data-s="eyebrow"></p><h2 id="live-heading" data-h="h2"></h2></div><p data-s="intro"></p></div>
<div class="live-format" role="group" aria-label="Formato"><button type="button" data-fmt="v" data-s="fmtV"></button><button type="button" data-fmt="h" data-s="fmtH"></button></div><button type="button" class="live-estudio-btn" id="live-studio" title="Abre una ventana solo con la transmisión y los botones al costado, para recortar en TikTok Studio u OBS">🎥 Modo estudio</button>
<div class="live-h" id="live-h" hidden><div class="live-modes" role="tablist" aria-label="Qué ver"><button type="button" role="tab" data-hcmd="lista" data-s="hList"></button><button type="button" role="tab" data-hcmd="programa" aria-selected="true">📺 Programación</button><button type="button" role="tab" data-hcmd="nochebuena">🎄 Nochebuena</button><button type="button" role="tab" data-hcmd="reyes">👑 Reyes</button><button type="button" role="tab" data-hcmd="quiz">🎯 Quiz</button><button type="button" role="tab" data-hcmd="biblia">📖 Quiz Bíblico</button><button type="button" role="tab" data-hcmd="ninos">🧒 Quiz Niños</button><button type="button" role="tab" data-hcmd="mundo">🌍 Cuentos del mundo</button><button type="button" role="tab" data-hcmd="cuentos">📖 Cuentos</button><select class="live-pick" data-hpick="cuento" aria-label="Elegir el cuento"></select><button type="button" role="tab" data-hcmd="musica">🎵 Música</button><button type="button" role="tab" data-hcmd="duende">📜 Nombres</button><button type="button" role="tab" data-hcmd="fotos">📷 Fotos</button><button type="button" role="tab" data-hcmd="portal">✨ Portal mágico</button><button type="button" role="tab" data-hcmd="colores">🎨 Taller en vivo</button></div><div class="live-h-frame"><iframe id="live-h-frame" title="Santa en vivo · horizontal" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe></div><div class="live-h-bar"><button type="button" class="button small" id="live-h-sound" data-s="hSound"></button><span class="live-h-lang" role="group" aria-label="Idioma"><button type="button" data-hlang="es">ES</button><button type="button" data-hlang="en">EN</button><button type="button" data-hlang="pt">PT</button></span><button type="button" class="button outline small" id="live-h-full" data-s="hFull"></button><a class="button outline small" id="live-h-open" target="_blank" rel="noopener" data-s="hOpen"></a></div></div>
<div class="live-v" id="live-v"><div class="live-modes" role="tablist" aria-label="Canal"><button type="button" role="tab" data-mode="lista" data-s="tabLista"></button><button type="button" role="tab" data-mode="retrans" data-s="tabRetrans"></button><button type="button" role="tab" data-show="programa">📺 Programación</button><button type="button" role="tab" data-show="nochebuena">🎄 Nochebuena</button><button type="button" role="tab" data-show="reyes">👑 Reyes</button><button type="button" role="tab" data-show="quiz">🎯 Quiz</button><button type="button" role="tab" data-show="biblia">📖 Quiz Bíblico</button><button type="button" role="tab" data-show="ninos">🧒 Quiz Niños</button><button type="button" role="tab" data-show="mundo">🌍 Cuentos del mundo</button><button type="button" role="tab" data-show="cuentos">📖 Cuentos</button><select class="live-pick" data-vpick="cuento" aria-label="Elegir el cuento"></select><button type="button" role="tab" data-show="musica">🎵 Música</button><button type="button" role="tab" data-show="duende">📜 Nombres</button><button type="button" role="tab" data-show="fotos">📷 Fotos</button><button type="button" role="tab" data-show="portal">✨ Portal mágico</button><button type="button" role="tab" data-show="colores">🖍 Colores</button></div>
<div class="live-vshow" id="live-vshow" hidden><div class="live-v-frame"><iframe id="live-v-frame" title="Santa en vivo · vertical" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe></div><div class="live-h-bar"><button type="button" class="button small" id="live-v-sound">🔇 Silenciar</button><button type="button" class="button outline small" id="live-v-full">⛶ Pantalla completa</button></div></div>
<div class="live-layout"><div class="live-player" id="live-player"><div class="aldea-border" aria-hidden="true"></div><video id="live-video" muted playsinline autoplay loop preload="auto" aria-label="Canal en vivo de Santa"></video><video id="live-video2" class="lv-off" muted playsinline preload="auto" aria-hidden="true"></video><canvas id="live-sky" class="live-sky" width="1080" height="1920" aria-hidden="true"></canvas><p class="sr-only" id="live-name-said" aria-live="polite"></p><span class="live-badge" id="live-badge"><i></i><b></b></span><span class="live-clock" id="live-clock"></span><div class="live-lower"><small id="live-kicker"></small><strong id="live-now"></strong></div></div>
<div class="live-side panel"><div class="live-lang" id="live-lang" role="group" aria-label="Idioma de la lista"><span data-s="langLabel"></span><button type="button" data-lang="es">🇪🇸 Español · voz de Santa</button><button type="button" data-lang="en">🇺🇸 English</button><button type="button" data-lang="pt">🇧🇷 Português</button></div><p class="fine" id="live-lang-note"></p><div class="live-tiktok" id="live-tiktok" hidden><span class="live-badge static"><i></i><b data-s="tiktokBadge"></b></span><p data-s="tiktokText"></p><a class="button" id="live-tiktok-link" target="_blank" rel="noopener noreferrer" data-s="tiktokBtn"></a></div>
<div class="live-buttons"><button type="button" class="button" id="live-sound"></button><button type="button" class="button outline" id="live-full" data-s="full"></button></div>
<div class="live-list"><strong id="live-list-count"></strong><span id="live-list-source"></span><button type="button" class="button green small" id="live-add-name" data-s="addName"></button></div>
<h3 data-s="next"></h3><ol class="live-next" id="live-next"></ol>
<div class="notice live-ask"><strong data-s="askTitle"></strong><p data-s="askText"></p><a class="button green small" href="#pedido" data-s="askBtn"></a></div></div></div>
</div><div class="live-youtube" id="live-youtube" hidden></div></div>`;
  /* Botón fijo a tu perfil de TikTok (live-data.js → tiktokPerfil): ahí están todos los videos publicados. */
  const ttPerfil=String(cfg.tiktokPerfil||'').trim();
  if(/^https:\/\/(www\.)?tiktok\.com\/@[\w.]+\/?$/i.test(ttPerfil)){
    const user=ttPerfil.match(/@[\w.]+/)[0],tt=document.createElement('a');
    tt.className='tiktok-btn';tt.href=ttPerfil;tt.target='_blank';tt.rel='noopener noreferrer';
    tt.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6z"/></svg><span>${{es:'Mira todos nuestros videos en TikTok',en:'Watch all our videos on TikTok',pt:'Veja todos os nossos vídeos no TikTok'}[lang]||'Mira todos nuestros videos en TikTok'}</span><small>${user}</small>`;
    root.querySelector('.wrap').append(tt);
  }
  /* Botones a los canales de WhatsApp y Telegram (live-data.js → whatsappCanal / telegramCanal). */
  const canales=window.ALDEA_CANALES?.botones({lang});if(canales)root.querySelector('.wrap').append(canales);
  root.querySelector('.wrap').append(pay.shareBar({heading:STR[lang].share,text:STR[lang].shareText,hash:'#en-vivo'}));
  overlay=mountOverlay($('#live-player'),()=>lang);
  $('#live-sound').addEventListener('click',()=>{soundOn=!soundOn;applyAudio();});
  $('#live-add-name').addEventListener('click',()=>{const chip=$('#kid-chip');if(chip)chip.click();else location.hash='gratis';});
  if(window.ALDEA_LIVE_NAMES){namer=window.ALDEA_LIVE_NAMES.create({canvas:$('#live-sky'),onName:(name)=>{$('#live-name-said').textContent=STR[lang].said(name);overlay?.addName(name);updateListInfo();},onSpeak:duckFor});namer.setLang(lang);}
  for(const b of $$('[data-mode]'))b.addEventListener('click',()=>setMode(b.dataset.mode));
  for(const b of $$('[data-lang]'))b.addEventListener('click',()=>setLang(b.dataset.lang));
  if(!retrans.length)$('[data-mode="retrans"]').hidden=true;
  renderTexts();renderMode();
  for(const b of $$('[data-show]'))b.addEventListener('click',()=>setShow(b.dataset.show));
  $('#live-v-sound').addEventListener('click',()=>{vSound=!vSound;vSend({cmd:vSound?'sound':'mute'});$('#live-v-sound').textContent=vSound?'🔇 Silenciar':'🔊 Activar sonido';});
  $('#live-v-full').addEventListener('click',()=>{const el=$('.live-v-frame');(el.requestFullscreen||el.webkitRequestFullscreen)?.call(el);});
  for(const b of $$('[data-fmt]'))b.addEventListener('click',()=>setFmt(b.dataset.fmt));
  $('#live-h-sound').addEventListener('click',()=>hSend({cmd:hSound?'mute':'sound'}));
  for(const b of $$('[data-hcmd]'))b.addEventListener('click',()=>{hSend(b.dataset.hcmd==='episodio'?{cmd:'episodio',which:'episodios'}:{cmd:b.dataset.hcmd});for(const x of $$('[data-hcmd]'))x.setAttribute('aria-selected',String(x===b));});
  /* Desplegables: elegir el cuento o el episodio a transmitir */
  const H=window.ALDEA_LIVE?.horizontal||{},EPK=Object.keys(H).filter(k=>/^episodio\d+$/.test(k)&&(H[k].videos||[]).some(v=>v.src)).sort((a,b)=>parseInt(a.slice(8))-parseInt(b.slice(8)));
  const AST=(window.ALDEA_LIVE?.cuentosAudio||[]).filter(c=>c.src);
  const storyOpts=`<option value="" selected>▾ Elegir cuento</option><option value="cuentos">📚 Todos los cuentos</option>${AST.map((c,i)=>`<option value="a${i}">🔊 ${esc(c.titulo)}</option>`).join('')}`;
  const epOpts=`<option value="" selected>▾ Elegir episodio</option><option value="episodios">🎬 Todos los episodios</option>${EPK.map(k=>`<option value="${k}">🎬 ${esc(H[k].titulo||H[k].corto||k)}</option>`).join('')}`;
  for(const sel of $$('[data-hpick],[data-vpick]')){sel.innerHTML=(sel.dataset.hpick||sel.dataset.vpick)==='cuento'?storyOpts:epOpts;}
  for(const sel of $$('[data-hpick]'))sel.addEventListener('change',()=>{const v=sel.value;if(!v)return;
    const isStory=sel.dataset.hpick==='cuento';hSend(isStory?(v==='cuentos'?{cmd:'cuentos'}:{cmd:'cuento',arg:v}):{cmd:'episodio',which:v});
    for(const x of $$('[data-hcmd]'))x.setAttribute('aria-selected',String(x.dataset.hcmd===(isStory?'cuentos':'episodio')));sel.value='';});
  for(const sel of $$('[data-vpick]'))sel.addEventListener('change',()=>{const v=sel.value;if(!v)return;
    if(sel.dataset.vpick==='cuento')setShow(v==='cuentos'?'cuentos':'cuento',v==='cuentos'?'':v);else setShow(v);sel.value='';});
  for(const b of $$('[data-hlang]'))b.addEventListener('click',()=>{setLang(b.dataset.hlang);hSoundBtn();});
  $('#live-h-full').addEventListener('click',()=>{const el=$('.live-h-frame');(el.requestFullscreen||el.webkitRequestFullscreen)?.call(el);});
  setFmt(fmt);
  /* Modo estudio: ventana aparte con la transmisión limpia (sin la web) y los botones al costado */
  $('#live-studio')?.addEventListener('click',()=>{const h=fmt==='h',sh=Math.round((screen.availHeight||900)*.92),side=210;
    const w=h?Math.min(screen.availWidth||1600,Math.round((sh-40)*16/9*.7)+side):Math.round((sh-60)*9/16)+side,hh=h?Math.round((w-side)*9/16)+60:sh;
    window.open(`en-vivo-${h?'youtube':'vertical'}.html?estudio=1&lang=${lang}`,'aldea-estudio',`popup=yes,width=${w},height=${hh}`);});
  $('#live-full').addEventListener('click',()=>{const p=$('#live-player');(p.requestFullscreen||p.webkitRequestFullscreen)?.call(p);});
}
let fmt=pref.get('aldea-live-fmt','')||(matchMedia('(min-width:900px)').matches?'h':'v'),pageOn=false;
const hUrl=(ep,embed=true)=>`en-vivo-youtube.html?lang=${lang}${ep?'&modo=episodios':''}${embed?'&embed=1':'&ver=1'}`;   // ver=1: «Abrir aparte» (público): recibe la radio en vivo
let hSound=false;
const hSend=msg=>$('#live-h-frame')?.contentWindow?.postMessage(msg,'*');   // solo órdenes (quiz, sonido…), sin datos privados
function hSoundBtn(){const b=$('#live-h-sound');if(b)b.textContent=STR[lang][hSound?'hMute':'hSound'];for(const x of $$('[data-hlang]'))x.setAttribute('aria-pressed',String(x.dataset.hlang===lang));}
function narrVoice(){const vs=(window.speechSynthesis?.getVoices?.()||[]).filter(v=>/^es([-_]|$)/i.test(v.lang));const sc=v=>(/natural|online|neural/i.test(v.name)?6:0)+(/google/i.test(v.name)?3:0)+(/mx|us|419/i.test(v.lang)?2:/es[-_]es/i.test(v.lang)?1:0)+(/jorge|pablo|alvaro|álvaro|raul|raúl|diego|gerardo|male|hombre/i.test(v.name)?1:0);return vs.sort((a,b)=>sc(b)-sc(a))[0]||null;}
window.speechSynthesis?.getVoices?.();
// Chrome corta las voces de Google a los ~15 s: un pausa/sigue cada 10 s lo evita (además, se lee frase por frase).
setInterval(()=>{const s=window.speechSynthesis;if(s?.speaking&&!s.paused&&/google/i.test(narrVoice()?.name||'')){s.pause();s.resume();}},10000);
let spGen=0;   // sube al cortar la voz: el vigilante no repite una frase ya cortada
/* Las voces del navegador (sobre todo las de Google en Chrome) se cortan solas en los textos largos (~15 s):
   se leen frase por frase, en trozos cortos, para que cada página del cuento se escuche completa. */
const lvChunks=t=>{const out=[];let cur='';for(const f of String(t).split(/(?<=[.!?…;:»])\s+/)){if(cur&&(cur+' '+f).length>170){out.push(cur);cur=f;}else cur=cur?cur+' '+f:f;}if(cur)out.push(cur);return out.flatMap(x=>x.length<=230?[x]:x.split(/(?<=,)\s+/));};

window.addEventListener('message',e=>{if(!e.data?.yt||(e.source!==$('#live-h-frame')?.contentWindow&&e.source!==$('#live-v-frame')?.contentWindow))return;
  if(e.data.yt==='speak'&&typeof e.data.text==='string'){const s=window.speechSynthesis,src=e.source,id=e.data.id,end=()=>src?.postMessage({yt:'speak-end',id},'*');if(!s){end();return;}const parts=lvChunks(e.data.text.slice(0,1500)),v=narrVoice(),g=spGen;let k=0,ok=false,cur=null;
    const next=()=>{if(g!==spGen)return;if(k>=parts.length){end();return;}const u=new SpeechSynthesisUtterance(parts[k++]);if(v)u.voice=v;u.lang=v?.lang||'es-MX';u.pitch=Math.min(2,Math.max(.5,Number(e.data.pitch)||.95));u.onstart=()=>{ok=true;};u.onend=u.onerror=next;cur=u;try{s.resume();}catch{}s.speak(u);};
    next();
    // vigilante: si la voz del navegador se atascó y la frase no empieza en 6 s, se destraba y se intenta otra vez
    setTimeout(()=>{if(ok||g!==spGen)return;if(cur)cur.onend=cur.onerror=cur.onstart=null;try{s.cancel();}catch{}k=0;setTimeout(next,150);},6000);return;}   // en cola: no corta la frase anterior; avisa al terminar
  if(e.data.yt==='speak-stop'){spGen++;window.speechSynthesis?.cancel();return;}hSound=e.data.yt==='sound-on';hSoundBtn();});
let vShow=null,vSound=true,goMode='',goMio=0,goScroll=false;
/* Abrir el en vivo directamente en un modo (lo usa «📡 Transmitir mi cuento»: abre 🌍 Cuentos del mundo y marca «tu cuento»). */
function applyGo(){
  if(!goMode||!root||!pageOn)return;const m=goMode;goMode='';
  if(fmt==='h'){const f=$('#live-h-frame');stopChannel();f.src=`${hUrl(false)}&modo=${m}${goMio?`&mio=${goMio}`:''}`;for(const x of $$('[data-hcmd]'))x.setAttribute('aria-selected',String(x.dataset.hcmd===m));}
  else setShow(m);
  if(goScroll){goScroll=false;setTimeout(()=>$('#en-vivo')?.scrollIntoView({behavior:'smooth',block:'start'}),300);}
}
/* Sin pase: el en vivo queda abierto, gratis para todos, en estos modos (ver aldea-cuenta.js). */
const LIVE_FREE=['programa','mundo','ninos','biblia'];
const FREE_MSG='Gratis con tu cuenta: 📺 Programación, 🌍 Cuentos del mundo, 🧒 Quiz Niños y 📖 Quiz Bíblico. Para elegir los demás en vivos, elige tu pase.';
const mundoOnly=()=>!!window.ALDEA_CUENTA?.mundoOnly?.();
function mundoNote(){let n=$('#live-mundo-note');const on=mundoOnly()&&pageOn;
  if(!n&&on){n=document.createElement('p');n.id='live-mundo-note';n.className='notice live-mundo-note';n.innerHTML='📺 <strong>Gratis con tu cuenta:</strong> la Programación del canal, Cuentos del mundo, Quiz Niños y Quiz Bíblico. Elegir los demás en vivos (Nombres, Quiz de genios, Música…) es con tu pase. <a href="#paquetes">Ver pases</a>';root.querySelector('.wrap')?.prepend(n);}
  if(n)n.hidden=!on;}
root?.addEventListener('click',e=>{if(!mundoOnly())return;
  if(e.target.closest('[data-fmt],[data-hlang],[data-lang]')){setTimeout(()=>{goMode='programa';applyGo();},50);return;}   // cambiar formato o idioma recarga el en vivo: vuelve a la Programación
  const b=e.target.closest('[data-hcmd],[data-show],[data-mode],#live-studio');if(!b||LIVE_FREE.includes(b.dataset.hcmd||b.dataset.show))return;
  e.preventDefault();e.stopImmediatePropagation();pay?.openGate?.(null,null,FREE_MSG);},true);
root?.addEventListener('change',e=>{if(!mundoOnly()||!e.target.matches('[data-hpick],[data-vpick]'))return;e.stopImmediatePropagation();e.target.value='';pay?.openGate?.(null,null,FREE_MSG);},true);
window.addEventListener('aldea:cuenta',()=>{if(pageOn&&root){if(mundoOnly()){goMode=goMode||'programa';applyGo();}mundoNote();}});
window.ALDEA_LIVE_GO=(m,mio)=>{goMode=String(m||'');goMio=Number(mio)||0;goScroll=true;if(location.hash==='#en-vivo'&&pageOn)applyGo();else location.hash='en-vivo';};
const vSend=msg=>$('#live-v-frame')?.contentWindow?.postMessage(msg,'*');
function setShow(m,arg=''){
  const frame=$('#live-v-frame');
  for(const b of $$('[data-show]'))b.setAttribute('aria-selected',String(b.dataset.show===(m==='cuento'?'cuentos':m)));
  if(m)for(const b of $$('[data-mode]'))b.setAttribute('aria-selected','false');
  if(fmt==='h'){if(m)hSend(m==='cuento'?{cmd:'cuento',arg}:/^episodio/.test(m)?{cmd:'episodio',which:m}:{cmd:m});return;}
  vShow=m;$('#live-vshow').hidden=!m;root.querySelector('.live-layout').hidden=!!m;
  if(m){stopChannel();vSound=true;$('#live-v-sound').textContent='🔇 Silenciar';frame.onload=()=>vSend({cmd:'sound'});frame.src=`en-vivo-vertical.html?lang=${lang}&modo=${m}${arg?`&cuento=${encodeURIComponent(arg)}`:''}${goMio?`&mio=${goMio}`:''}&embed=1`;}
  else{frame.removeAttribute('src');frame.src='about:blank';if(pageOn)startChannel();renderMode();}
}
function setFmt(next,ep){
  if(vShow&&next==='h')setShow(null);
  fmt=next;pref.set('aldea-live-fmt',fmt);
  for(const b of $$('[data-fmt]'))b.setAttribute('aria-pressed',String(b.dataset.fmt===fmt));
  const h=fmt==='h',frame=$('#live-h-frame');
  $('#live-h').hidden=!h;$('#live-v').hidden=h;
  $('#live-h-open').href=hUrl(false,false);hSound=false;hSoundBtn();
  for(const x of $$('[data-hcmd]'))x.setAttribute('aria-selected',String(x.dataset.hcmd===(ep?'episodio':'programa')));
  if(h&&pageOn){stopChannel();const url=hUrl(ep);const cur=frame.getAttribute('src')||'';if(ep||!cur||cur==='about:blank')frame.src=url;}
  else{frame.removeAttribute('src');frame.src='about:blank';
    /* En vertical también arranca la «📺 Programación» (gratis para todos) */
    if(pageOn&&!vShow)setShow('programa');}
}
function renderTexts(){
  const T=STR[lang];
  for(const el of root.querySelectorAll('[data-s]')){const v=T[el.dataset.s];if(typeof v==='string')el.textContent=v;}
  for(const el of root.querySelectorAll('[data-h]'))el.innerHTML=T[el.dataset.h];
  root.lang=lang==='pt'?'pt-BR':lang;
  const sh=root.querySelector('.ap-share-title');if(sh)sh.textContent=T.share;
}
/* Audio: en la lista, SOLO la voz de la lista (el video de Santa va siempre sin sonido, para no
   cruzarse con su audio en inglés). En la retransmisión, solo el audio propio de cada saludo grabado. */
function applyAudio(){
  vids();const v=vA;if(!v)return;
  const lista=mode==='lista',T=STR[lang];
  if(RD){v.muted=true;if(vB)vB.muted=true;namer?.setSound(false);bgStop();return;}   // 📻 la radio en vivo manda
  v.muted=lista?true:!soundOn;if(vB)vB.muted=true;
  namer?.setSound(lista&&soundOn);
  if(lista&&soundOn)playBg();else bgStop();
  $('#live-sound').textContent=soundOn?T.soundOff:lista?T.soundLista:T.soundRetrans;
}
function renderMode(){
  const T=STR[lang];
  for(const b of $$('[data-mode]'))b.setAttribute('aria-selected',String(b.dataset.mode===mode));
  for(const b of $$('[data-lang]'))b.setAttribute('aria-pressed',String(b.dataset.lang===lang));
  const lista=mode==='lista';
  $('#live-lang').hidden=!lista;$('.live-list').hidden=!lista;$('#live-lang-note').hidden=!lista;
  const size=window.ALDEA_LIVE_NAMES?.catalogSize||0;
  $('#live-lang-note').textContent=lang==='es'?T.noteEs(fmtN(size,T.loc)):T.noteOther;
  if(lang!=='es')window.ALDEA_LIVE_NAMES?.langStatus?.(lang).then(s=>{if(lang!=='es')$('#live-lang-note').textContent=`${T.noteOther} ${s.label}`;});
  $('#live-badge b').textContent=lista?T.live:T.replay;
  $('#live-badge').classList.toggle('replay',!lista);
  $('#live-kicker').textContent=lista?T.kickerLista:T.kickerRetrans;
  current=-1;syncChannel();updateListInfo();
}
function setMode(next){
  if(vShow){setShow(null);if(next===mode)return;}
  if(!CHANNELS[next]?.length||next===mode)return;
  mode=next;pref.set('aldea-live-mode',mode);
  if(mode==='lista')namer?.start();else namer?.stop();
  renderMode();applyAudio();
}
function setLang(next){
  if(!STR[next]||next===lang)return;
  lang=next;pref.set('aldea-live-lang',lang);namer?.setLang(lang);renderTexts();renderMode();applyAudio();overlay?.relang();if(fmt==='h'&&pageOn){$('#live-h-frame').src=hUrl(false);hSound=false;}$('#live-h-open').href=hUrl(false,false);hSoundBtn();
}
/* Dos reproductores: mientras uno se ve, el siguiente video ya se descarga; el cambio es instantáneo (sin congelarse).
   El desfase con la hora se corrige suave (acelerando o frenando un poco), y solo se salta si se fue muy lejos. */
let vA=null,vB=null;
function vids(){if(!vA){vA=$('#live-video');vB=$('#live-video2');}}
function softSync(el,target,dur){
  if(!el||el.seeking||el.readyState<3){if(el)el.playbackRate=1;return;}
  let d=target-el.currentTime;if(el.loop&&dur){if(d>dur/2)d-=dur;else if(d<-dur/2)d+=dur;}
  const now=performance.now();
  if(Math.abs(d)>3&&now-(el._seekAt||0)>8000&&target>.3&&target<dur-.6){el._seekAt=now;el.playbackRate=1;el.currentTime=target;return;}
  const k=el.muted?.08:.05;el.playbackRate=Math.abs(d)<.12?1:Math.max(1-k,Math.min(1+k,1+d*.12));
}
function syncChannel(){
  vids();const list=CHANNELS[mode];if(!vA||!list.length)return;
  const pos=channelAt(list),key=mode+':'+pos.index+':'+lang,lista=mode==='lista';
  if(key!==current){
    const sameItem=String(current).split(':').slice(0,2).join(':')===mode+':'+pos.index;current=key;
    if(!sameItem){
      const ready=vB&&vB.dataset.src===pos.item.src&&vB.readyState>=2,el=ready?vB:vA;
      if(!ready&&el.dataset.src!==pos.item.src){el.src=pos.item.src;el.dataset.src=pos.item.src;}
      el.loop=lista&&pos.item.repeat>1;
      const go=()=>{const p=channelAt(CHANNELS[mode]);if(el.dataset.src===p.item.src&&Math.abs(el.currentTime-p.offset)>.25)el.currentTime=p.offset;el.play().catch(()=>{});};
      if(el.readyState>=1)go();else el.addEventListener('loadedmetadata',go,{once:true});
      if(el!==vA){vB=vA;vA=el;}
      vA.classList.remove('lv-off');vB?.classList.add('lv-off');vB?.pause();
      vA.muted=RD||lista?true:!soundOn;if(vB)vB.muted=true;
    }
    $('#live-now').textContent=titleOf(pos.item,lang);
    const next=[];for(let k=1;k<=4;k++)next.push(titleOf(list[(pos.index+k)%list.length],lang));
    $('#live-next').innerHTML=next.map(t=>`<li>${esc(t)}</li>`).join('');
  }else softSync(vA,pos.offset,pos.item.duration);
  // precarga el siguiente video en el reproductor de reserva unos segundos antes del cambio
  if(vB&&pos.left<5){const nx=list[(pos.index+1)%list.length];if(nx.src!==vA.dataset.src&&vB.dataset.src!==nx.src){vB.src=nx.src;vB.dataset.src=nx.src;vB.muted=true;vB.preload='auto';vB.load();}}
  if(vA.paused&&vA.readyState>=2&&!vA.ended)vA.play().catch(()=>{});
  const clk=new Date().toLocaleTimeString(STR[lang].loc,{hour:'2-digit',minute:'2-digit',second:'2-digit'});
  if($('#live-clock').textContent!==clk){$('#live-clock').textContent=clk;overlay?.tick();}
}function updateListInfo(){
  const n=window.ALDEA_LIVE_NAMES;if(!n)return;
  const T=STR[lang],c=$('#live-list-count'),s=$('#live-list-source');
  if(c)c.textContent=T.readToday(fmtN(n.namesToday(),T.loc));
  if(s)s.textContent=n.count?(n.source==='aprobados'?T.approved(fmtN(n.count,T.loc)):T.recorded(fmtN(n.count,T.loc))):'';
}
window.addEventListener('aldea:live-names',updateListInfo);
/* ---------- 📻 Radio / en vivo de la consola, en el formato vertical (celulares) ----------
   En horizontal lo hace la ventana del canal (yt-live.js). Aquí, el reproductor vertical muestra la tarjeta,
   calla su propia música y reproduce la señal de Cloudflare Realtime. */
var RD=null;   // var: applyAudio puede llamarse antes de esta línea
function rdInfo(r){const t=r?.radio_titulo||'';let o=null;if(t.startsWith('{'))try{o=JSON.parse(t);}catch{}
  return o?{c:o.c||'CUBAS TV Radio',p:o.p||'Radio CUBAS TV',l:o.l||'cubas.ia',m:!!o.m}:{c:t||'CUBAS TV Radio',p:'Radio CUBAS TV',l:'cubas.ia',m:true};}
function rdPaint(r){const e=RD?.el;if(!e)return;const i=rdInfo(r);e.querySelector('.yr-song').textContent=i.c;e.querySelector('.yr-prog').textContent=i.p+' · EN VIVO';
  e.querySelector('.yr-host').textContent=i.m?`🎙 ${i.l} al micrófono`:`🎶 Solo música · presenta ${i.l}`;const vt=e.querySelector('.yr-vtag span');if(vt)vt.textContent='EN VIVO · '+i.p;}
function rdUI(t,btn){const e=RD?.el;if(!e)return;e.querySelector('.yr-msg').textContent=t||'';const b=e.querySelector('.yr-play');b.hidden=!btn;if(btn)b.textContent=btn;}
function rdCheck(){if(RD)rdEnd();return;   // la radio solo suena en el en vivo de la Programación (no en Nombres guardados ni Retransmisiones)
  const r=agRow,on=!!(r?.radio_sesion&&r?.radio_hasta&&Date.parse(r.radio_hasta)>Date.now())&&pageOn&&fmt==='v'&&!vShow;
  if(!on){if(RD)rdEnd();return;}
  if(RD&&RD.sesion===r.radio_sesion&&RD.video===!!r.radio_video){rdPaint(r);return;}
  if(RD)rdEnd();rdStart(r);}
function rdStart(r){const box=$('#live-player');if(!box)return;const video=!!r.radio_video;
  const el=document.createElement('div');el.className='lv-radio'+(video?' vid':'');
  el.innerHTML=`<div class="yr-card"><span class="yr-tag"><i></i>EN VIVO</span><div class="yr-ico" aria-hidden="true">📻</div><div class="yr-txt"><small class="yr-prog"></small><b class="yr-song"></b><span class="yr-host"></span></div><div class="yr-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div><p class="yr-msg" role="status"></p><button type="button" class="yr-play" hidden></button>`;
  let au;if(video){au=document.createElement('video');au.className='yr-video';au.autoplay=true;au.playsInline=true;au.setAttribute('playsinline','');el.prepend(au);
    const tag=document.createElement('span');tag.className='yr-vtag';tag.innerHTML='<i></i><span>EN VIVO · CUBAS TV</span>';el.append(tag);}
  else{au=document.createElement('audio');au.autoplay=true;el.append(au);}
  RD={sesion:r.radio_sesion,video,el,au,pc:null,tries:0,timer:0,dead:false};
  el.querySelector('.yr-play').addEventListener('click',()=>{if(RD?.pc&&RD.au.srcObject)RD.au.play().then(()=>rdUI('',''),()=>{});else rdJoin();});
  box.append(el);rdPaint(r);applyAudio();rdJoin();}
async function rdJoin(){
  const R=RD;if(!R||R.dead)return;clearTimeout(R.timer);try{R.pc?.close();}catch{}
  rdUI(R.video?'Conectando con el en vivo…':'Conectando con la radio…','');
  try{
    const api=async(u,b)=>{const x=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});const v=await x.json().catch(()=>({}));if(!x.ok){const e=new Error(v.error||'radio');e.reason=v.reason;throw e;}return v;};
    const pc=R.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'});
    pc.ontrack=e=>{const ms=R.au.srcObject instanceof MediaStream?R.au.srcObject:new MediaStream();if(!ms.getTracks().includes(e.track))ms.addTrack(e.track);if(R.au.srcObject!==ms)R.au.srcObject=ms;
      R.au.play().then(()=>rdUI('',''),()=>rdUI(R.video?'Toca para ver y escuchar el en vivo.':'Toca para escuchar la radio en vivo.',R.video?'🔊 Ver con sonido':'▶ Escuchar la radio'));};
    pc.addEventListener('connectionstatechange',()=>{if(RD!==R||R.dead)return;if(pc.connectionState==='connected')R.tries=0;
      if(pc.connectionState==='failed'||pc.connectionState==='disconnected'){rdUI('Se cortó la señal. Reconectando…','');R.timer=setTimeout(rdJoin,Math.min(20000,3000*(++R.tries)));}});
    const o=await api('/api/radio/escuchar',{sesion:R.sesion,video:R.video});
    await pc.setRemoteDescription({type:'offer',sdp:o.sdp});
    await pc.setLocalDescription(await pc.createAnswer());
    await api('/api/radio/responder',{sesion:o.sesion,firma:o.firma,sdp:pc.localDescription.sdp});
  }catch(e){if(RD!==R)return;
    if(e.reason==='noKey'){rdUI('La radio todavía no está activada.','');return;}
    rdUI('No se pudo conectar con la radio. Reintentando…','');R.timer=setTimeout(rdJoin,Math.min(20000,3000*(++R.tries)));}}
function rdEnd(){const R=RD;if(!R)return;R.dead=true;clearTimeout(R.timer);try{R.pc?.close();}catch{}R.au.pause();R.au.srcObject=null;R.el.remove();RD=null;applyAudio();}
setInterval(()=>{if(pageOn&&fmt==='v'&&!agWatch)renderAgenda();rdCheck();},5000);
function startChannel(){if(channelTimer||!items.length)return;current=-1;syncChannel();channelTimer=setInterval(syncChannel,250);if(mode==='lista')namer?.start();applyAudio();updateListInfo();}
function stopChannel(){clearInterval(channelTimer);channelTimer=0;for(const v of [$('#live-video'),$('#live-video2')])v?.pause();bgStop();namer?.stop();}

/* Cartel global y botones cuando Santa está en vivo en TikTok y/o YouTube */
let ytShown='';
function applyLive(){
  tiktokUrl=ttUrl(liveState.tiktokUser);
  const yt=liveState.liveNow?ytId(liveState.youtube):'',tt=liveState.liveNow&&tiktokUrl;
  const box=$('#live-tiktok');if(box){box.hidden=!tt;if(tt)$('#live-tiktok-link').href=tiktokUrl;}
  const ybox=$('#live-youtube');
  if(ybox&&yt!==ytShown){ytShown=yt;ybox.hidden=!yt;ybox.innerHTML=yt?`<h3>🔴 Santa en vivo en YouTube</h3><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt)}" title="Directo de Santa en YouTube" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe><p><a class="button small" href="https://www.youtube.com/watch?v=${encodeURIComponent(yt)}" target="_blank" rel="noopener noreferrer">Ver en YouTube y escribir en el chat</a></p>`:'';}
  document.querySelector('.live-banner')?.remove();
  if(!tt&&!yt)return;
  const where=tt&&yt?'TikTok y YouTube':tt?'TikTok':'YouTube';
  const b=document.createElement('a');b.className='live-banner';b.href=tt?tiktokUrl:`https://www.youtube.com/watch?v=${encodeURIComponent(yt)}`;b.target='_blank';b.rel='noopener noreferrer';
  b.innerHTML=`<i></i><strong>Santa está EN VIVO en ${where}</strong><span>Entrar ahora →</span>`;
  document.body.prepend(b);
}
async function loadLiveStatus(){
  const db=window.ALDEA_DB;if(!db?.configured||!db.liveStatus)return;
  try{const st=await db.liveStatus();if(st){Object.assign(liveState,st);applyLive();}}catch{}
}
function liveBanner(){applyLive();document.addEventListener('DOMContentLoaded',()=>{loadLiveStatus();setInterval(loadLiveStatus,120000);});}

/* ---------- Panel del creador ---------- */
const panel=$('#creador');
const queue=[];   // {kind:'client'|'santa', url, name, title, consent, file}
let presenter=null,pIndex=-1,pOrder=[],pTimer=0,pMusic=true,pNames=true,pLang='es',hideTimer=0;
const baseName=f=>{const words=f.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').replace(/\b(saludo|video|para|de|santa|final|mp4)\b/gi,' ').replace(/\s+\d+$/,'').trim().split(/\s+/).filter(Boolean);return words.length?words.map(w=>w[0].toUpperCase()+w.slice(1)).join(' '):f.name.replace(/\.[^.]+$/,'');};
/* Videos de promoción (assets/promo): 5 anuncios verticales con la voz del narrador, ejemplos reales y un QR al final.
   No muestran precios: llevan a la aldea, donde cada familia ve el precio en su moneda. */
const PROMOS=[
  {n:1,title:'La magia de La aldea',when:'Publícalo primero y fíjalo en tu perfil.',text:'¿Te imaginas que Santa dijera tu nombre? 🎅✨ En La aldea mágica, Santa escribe su nombre con polvo de estrellas, te llama desde su portal y te envía un saludo solo para ti. Entra por el enlace de mi perfil. #laaldeamagica #santaclaus #navidad #cubas.ia'},
  {n:2,title:'Santa dice su nombre',when:'El más fuerte para vender: úsalo en anuncios y estados.',text:'¡Santa está leyendo su lista de los buenos! 📜✨ Escribe el nombre de tu hijo y en segundos tienes su video con Santa. ¿Estará su nombre? #listadelosbuenos #santaclaus #navidad #laaldeamagica'},
  {n:3,title:'Santa en vivo y cuentos mágicos',when:'Ideal para familias que aún no conocen la web.',text:'📞 ¡Ring, ring! Es Santa. Llamadas, vuelos en trineo sobre tu país, decenas de cuentos ilustrados, juegos y Santa en vivo. Cada día hay una sorpresa nueva en La aldea mágica. #cuentosdenavidad #santaenvivo #navidad #laaldeamagica'},
  {n:4,title:'Crea y regala magia',when:'Para abuelos, tíos y padrinos que buscan un regalo.',text:'🎁 El regalo más mágico: escribe un nombre, sube una foto o un video y elige la música. Santa crea un video solo para esa persona. Compártelo por WhatsApp, TikTok o con un código QR. #regalodenavidad #santaclaus #laaldeamagica'},
  {n:5,title:'Cómo obtener tu Pase Mágico',when:'Mándalo a quien pregunte «¿cómo lo compro?».',text:'✨ Tu Pase Mágico en 5 pasos: 1) entra a La aldea mágica 2) entra con tu correo 3) toca Pase Mágico y elige tu país 4) paga con Yape, Plin, PayPal o Binance 5) escribe tu número de operación. ¡Listo! #pasemagico #laaldeamagica #navidad'},
  {n:6,title:'Quiz navideño en vivo',when:'Antes de cada en vivo de quiz, para llenar la sala.',text:'🎯 ¿Cuánto sabes de la Navidad? Santa transmite quizzes en vivo: Navidad, cultura general y Biblia. Responde A, B o C en el chat y entra al ranking. ¡Gratis! #quiznavideño #envivo #laaldeamagica'},
  {n:7,title:'Quiz Niños: aprende jugando',when:'Para mamás y profes de primaria.',text:'🧒 Quiz Niños: mil preguntas fáciles de matemática, ciencia y lenguaje… ¡y un cuento de Navidad entre partidas! Aprenden jugando y sorprenden a Santa. #quizniños #primaria #laaldeamagica'},
  {n:8,title:'Libros para colorear',when:'Fin de semana: planes en familia sin pantallas.',text:'🖍 30 libros para colorear llenos de Navidad, con su nombre en las páginas y listos para imprimir. ¡Horas de diversión sin pantallas! #colorear #navidad #laaldeamagica'},
  {n:9,title:'Sigue a Santa en Nochebuena',when:'Del 20 al 24 de diciembre, varias veces.',text:'🎄 Esta Nochebuena sigue a Santa en vivo: sale del Polo Norte, vuela sobre cada país y dice los nombres de los niños buenos. ¿Escucharás el de tu hijo? #nochebuena #santaclaus #laaldeamagica'},
  {n:10,title:'Cuentos mágicos en vivo',when:'De noche, a la hora de dormir.',text:'📖 Había una vez… un pájaro de oro, un tren de galletas y tres visitas misteriosas. ¿Qué pasará después? Descúbrelo en los cuentos en vivo de La aldea mágica. #cuentosinfantiles #cuentosdenavidad #laaldeamagica'},
  {n:11,title:'TikTok: la lista de cada día',when:'Para ganar seguidores en TikTok.',text:'📜 Cada día Santa lee nuevos nombres en su lista de los buenos. ¿Quién será el siguiente? Síguenos y activa la campanita 🔔 #listadelosbuenos #santaclaus #cubas.ia'},
  {n:12,title:'TikTok: Santa en vivo',when:'Un día antes de cada transmisión.',text:'🔴 ¡Santa hace en vivos en TikTok! Quizzes, cuentos, música y la lista de los niños buenos. Síguenos para no perderte ninguno. #santaenvivo #tiktoklive #cubas.ia'},
  {n:13,title:'TikTok: enamórate de la aldea',when:'Fíjalo en tu perfil de TikTok.',text:'✨ Esto es La aldea mágica: Santa conoce tu nombre, los cuentos cobran vida y la Navidad dura todo el mes. Síguenos y enamórate de la magia. #navidad #santaclaus #cubas.ia'},
  {n:14,title:'Ingresos desde casa',when:'Para emprendedores: Facebook, grupos y estados.',text:'💼 ¿Ingreso extra esta Navidad? Con el Pase Mágico creas saludos personalizados de Santa en minutos y los ofreces por WhatsApp a familia y vecinos. Empieza hoy desde casa. #emprendimiento #negociodesdecasa #laaldeamagica'},
  {n:15,title:'Tu negocio navideño paso a paso',when:'Mándalo a quien pregunte cómo empezar a vender.',text:'🎁 Tu negocio navideño en 4 pasos: 1) activa tu Pase Mágico 2) pide el nombre y la foto 3) crea el video con Santa 4) envíalo por WhatsApp o QR. Videos, tarjetas, cuentos y libros para colorear en un solo lugar. #emprendedores #navidad #laaldeamagica'}
];
const promoSrc=p=>`assets/promo/promo-${p.n}.mp4?v=voz3`;
function promoCard(){
  return `<div class="panel cr-card cr-wide cr-promo"><h3>📣 Videos de promoción</h3><p>Quince anuncios listos para TikTok, Instagram, Facebook y estados de WhatsApp, con narrador y ejemplos reales (Liam, María, Camila, Adriana…): la aldea, los en vivo del quiz y de los cuentos, los libros para colorear, Santa en Nochebuena, tu TikTok y el negocio desde casa. No muestran precios. Terminan con un código QR: a la aldea o, los de TikTok (11, 12 y 13), a tu perfil @cubas.ia.</p>
<div class="cr-promo-grid">${PROMOS.map(p=>`<figure class="cr-promo-item" data-promo="${p.n}"><video src="${promoSrc(p)}" poster="assets/promo/promo-${p.n}.jpg" preload="none" controls playsinline></video><figcaption><strong>${p.n}. ${p.title}</strong><span class="fine">${p.when}</span>
<div class="cr-row"><button type="button" class="button small" data-promo-share>Compartir</button><a class="button outline small" href="${promoSrc(p)}" download="la-aldea-magica-promo-${p.n}.mp4">Descargar</a><button type="button" class="button outline small" data-promo-copy>Copiar texto</button><button type="button" class="button outline small" data-promo-qr>📲 QR</button></div><img class="cr-promo-qr" alt="Código QR de La aldea mágica" hidden></figcaption></figure>`).join('')}</div>
<details><summary>Mi recomendación para publicarlos</summary><ol class="cr-steps"><li><strong>Orden:</strong> uno por día, empezando por el 1, 2, 13 y 9. Vuelve a subir el 2 y el 5 cada semana hasta Nochebuena; el 6, 10 y 12 el día antes de cada en vivo; el 14 y el 15 en grupos de emprendedores.</li><li><strong>Horario:</strong> entre 7 y 9 de la noche, cuando los papás miran el celular.</li><li><strong>Texto:</strong> usa «Copiar texto» y pon el enlace de la aldea en tu perfil. El precio no va en el video: cada familia lo ve en su moneda al tocar «Pase Mágico».</li><li><strong>WhatsApp:</strong> sube el 2 o el 4 a tus estados y manda el 5 a quien pregunte cómo comprar.</li><li><strong>Comentarios:</strong> responde con el nombre del niño («¡Santa ya tiene lista la magia de Sofía!») y fija el comentario con el enlace.</li></ol></details>
<p class="fine" role="status" id="cr-promo-status"></p></div>`;
}
function wirePromos(){
  const box=$('.cr-promo');if(!box)return;const status=$('#cr-promo-status');
  box.addEventListener('click',async e=>{
    const item=e.target.closest('[data-promo]');if(!item)return;const p=PROMOS.find(x=>x.n===+item.dataset.promo);
    if(e.target.closest('[data-promo-copy]')){try{await navigator.clipboard.writeText(p.text);status.textContent=`Texto del video ${p.n} copiado. Pégalo al publicar.`;}catch{status.textContent=p.text;}return;}
    if(e.target.closest('[data-promo-qr]')){const img=item.querySelector('.cr-promo-qr');if(!img.hidden){img.hidden=true;return;}
      const tiktok=[11,12,13].includes(p.n)&&/^https:\/\/(www\.)?tiktok\.com\/@[\w.]+\/?$/i.test(String(window.ALDEA_LIVE?.tiktokPerfil||''));
      try{const card=await window.SANTA_VIDEO_SHARE.qrCard(tiktok?window.ALDEA_LIVE.tiktokPerfil:window.SANTA_VIDEO_SHARE.SITE,tiktok?'Síguenos en TikTok y vive la magia':'Escanea y vive la magia de Santa');img.src=card.src;img.hidden=false;img.onclick=()=>window.SANTA_VIDEO_SHARE.download(card.blob,'codigo-qr-la-aldea-magica.png');status.textContent='Código QR listo: tócalo para guardarlo como imagen.';}
      catch(err){status.textContent=err.message||'No se pudo crear el código QR.';}return;}
    const share=e.target.closest('[data-promo-share]');if(!share)return;
    share.disabled=true;status.textContent='Preparando el video…';
    try{const blob=await (await fetch(promoSrc(p))).blob(),file=new File([blob],`la-aldea-magica-promo-${p.n}.mp4`,{type:'video/mp4'});
      try{await navigator.clipboard.writeText(p.text);}catch{}
      if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:p.title,text:p.text});status.textContent='Video enviado al menú para compartir. El texto también quedó copiado.';}
      else{window.SANTA_VIDEO_SHARE.download(blob,file.name);status.textContent='Video descargado y texto copiado: súbelo a TikTok, Instagram o tus estados.';}}
    catch(err){if(err.name!=='AbortError')status.textContent='No se pudo compartir. Usa «Descargar».';else status.textContent='';}
    finally{share.disabled=false;}
  });
}
function buildCreator(){
  if(!panel)return;
  panel.innerHTML=`<div class="wrap"><div class="section-heading"><div><p class="eyebrow">SOLO PARA TI · CREADOR</p><h2 id="creator-heading">Panel del <em>creador.</em></h2></div><p>Todo está ordenado por secciones: toca un título para abrirlo. Si es tu primera vez, sigue la guía «Empieza aquí».</p></div>
<div class="cr-secs">
<details class="cr-sec" data-sec="guia" open><summary><span class="cr-sec-ico">🚀</span><span><strong>Empieza aquí · guía paso a paso</strong><small>Qué hacer primero y dónde está cada cosa</small></span></summary><div class="cr-grid">
<div class="panel cr-card cr-wide cr-guide"><h3>🧭 Tu guía rápida</h3>
<p class="fine">Toca un paso para abrir su sección. Las secciones se abren y cierran tocando su título; el panel recuerda cuáles dejaste abiertas.</p>
<ol class="cr-steps">
<li><strong>Entra como administrador (una vez por navegador).</strong> Abre <a href="admin.html" target="_blank" rel="noopener">/admin</a>, entra con tu correo y toca «🔓 Abrir la app con acceso total». Sin esto no se pueden crear pases, ver conectados, guardar tu voz ni mostrar tu en vivo en la web.</li>
<li><strong>Prepara Supabase (solo la primera vez).</strong> En <a href="https://supabase.com/dashboard/project/mjoojcyhejtuypwoyyul/sql/new" target="_blank" rel="noopener">SQL Editor → New query</a> pega y ejecuta (Run) cada archivo que aún no hayas corrido:
<ul><li><code>supabase/actualizacion-conectados-en-vivo.sql</code> → debe salir <code>conectados_ok = true</code></li><li><code>supabase/actualizacion-voz-narrador.sql</code> → <code>voz_ok = true</code></li><li><code>supabase/actualizacion-en-vivo-web.sql</code> → <code>envivo_web_ok = true</code></li></ul></li>
<li><strong>Transmite en vivo.</strong> <a href="#" data-goto="envivo">📡 En vivo y transmisión</a> → «📡 Transmitir…»: abre la ventana en Edge, captúrala en OBS y sigue el «Paso a paso en OBS».</li>
<li><strong>Conduce tú (cámara, micrófono y radio).</strong> En la misma sección, «🎛 Consola del presentador» → «Abrir la consola» → «🎛 Tomar el control». Al terminar, «↩ Devolver al sistema».</li>
<li><strong>Muestra tu en vivo dentro de la web.</strong> En la consola, «🌐 Tu en vivo también dentro de la web»: pega el enlace de tu en vivo de YouTube y marca la casilla.</li>
<li><strong>Crea videos para subir.</strong> <a href="#" data-goto="crear">🎬 Crear contenido</a> → «🎬 Exportar video»: elige programa, duración y formato (horizontal o vertical) y graba.</li>
<li><strong>Graba tu voz.</strong> En la misma sección, «🎙 Estudio de voz»: lee cada texto con el micrófono y guarda. El en vivo usa tu grabación en lugar de la voz de la computadora.</li>
<li><strong>Regala pases y atiende clientes.</strong> <a href="#" data-goto="clientes">🎁 Clientes y pases</a> → «🎁 Pases Mágicos de regalo»: nombre, WhatsApp y «Generar». Ahí también cargas los saludos y verificas códigos.</li>
<li><strong>Programación y cartas.</strong> <a href="#" data-goto="admin">⚙️ Administración</a> → «📬 Panel privado»: parrilla del canal, «Transmitir ahora», cartas y códigos.</li>
</ol></div>
</div></details>
<details class="cr-sec" data-sec="envivo"><summary><span class="cr-sec-ico">📡</span><span><strong>En vivo y transmisión</strong><small>Consola, OBS, quién está viendo y la Entrega de regalos</small></span></summary><div class="cr-grid">
<div class="panel cr-card cr-wide"><h3>🎛 Consola del presentador · conduce en vivo</h3><p>Toma el control de cualquier en vivo: <strong>hablas</strong> y la música baja sola, el narrador del sistema calla, sale <strong>tu cámara</strong> (webcam o tu celular) dentro del diseño del canal con tu <strong>rótulo</strong>, y pasas la <strong>música como locutor</strong>. Cuando sueltas el control o cierras la consola, el sistema sigue solo.</p>
<div class="cr-row"><button type="button" class="button" id="cr-consola">🎛 Abrir la consola</button><button type="button" class="button" id="cr-dj">🎚 Abrir la Mesa DJ</button><button type="button" class="button outline" data-win="h">▭ Abrir la transmisión horizontal</button></div>
<details><summary>Cómo se usa</summary><ol class="cr-steps"><li>Abre la <strong>transmisión</strong> (botón de arriba o la tarjeta «📡 Transmitir») y la <strong>consola</strong>, las dos en el mismo navegador (Edge). OBS captura solo la ventana de transmisión; la consola no sale al aire.</li><li>En OBS agrega tu micrófono como <em>Mic/Aux</em>: tu voz entra limpia. La consola solo detecta cuándo hablas para bajar la música.</li><li>Toca <strong>«🎛 Tomar el control»</strong>. Elige la cámara: <em>Pantalla completa</em>, <em>Ventanita</em> (sobre el programa) o <em>Dos cámaras</em> (tu cara en un recuadro y tus manos pintando en grande). La primera vez, en la ventana de transmisión toca «Permitir».</li><li><strong>Celular como cámara:</strong> «Cámara del teléfono» de Windows (Enlace móvil) o la app gratis DroidCam: aparece como una cámara más.</li><li>En <strong>🎨 Taller en vivo</strong> (antes «Hora de colorear») pinta, prueba juguetes o haz juegos con tu cámara; si no estás, salen solos los libros para colorear.</li><li><strong>🎧 Radio:</strong> con el control, la música no avanza sola: tú eliges. Arma una <em>cola</em> con canciones del sistema y de <strong>tu laptop</strong> («📂 Abrir carpeta», se recuerda para la próxima), tócalas para que suenen y habla entre canciones; al hablar la música baja sola. Cámara <em>Abajo</em>: tu rostro en la parte baja con los videos de Laponia de fondo.</li><li>Toca <strong>«↩ Devolver al sistema»</strong> o cierra la consola: en 12 segundos vuelve todo a la programación automática.</li></ol><p class="fine">🔴 <strong>También en la web:</strong> pega en la consola el enlace de tu en vivo de YouTube (o el ID de tu canal) y, mientras tienes el control, todos los que ven el en vivo en la web te ven a ti. La primera vez ejecuta en Supabase <code>supabase/actualizacion-en-vivo-web.sql</code> (debe salir <code>envivo_web_ok = true</code>).</p></details></div>
<div class="panel cr-card cr-wide cr-share"><h3>📡 Transmitir en vivo en YouTube, Facebook y TikTok</h3><p>Todo gratis con <strong>OBS Studio</strong>: carga estas páginas a pantalla completa y las envía a tu cuenta. Una página web no puede iniciar un LIVE por sí sola: TikTok y YouTube lo exigen así.</p>
<div class="cr-share-grid">
<div><h4>1 · Abre tus cuentas</h4><div class="cr-row"><a class="button" href="https://www.youtube.com/live_dashboard" target="_blank" rel="noopener noreferrer">▶ YouTube Studio · En vivo</a><a class="button" href="https://www.facebook.com/live/producer" target="_blank" rel="noopener noreferrer">ⓕ Facebook Live Producer</a><a class="button" href="https://www.tiktok.com/studio/download" target="_blank" rel="noopener noreferrer">♪ TikTok LIVE Studio</a><a class="button outline small" href="https://www.tiktok.com/login" target="_blank" rel="noopener noreferrer">Iniciar sesión en TikTok</a></div></div>
<div><h4>2 · Programas gratis</h4><div class="cr-row"><a class="button outline small" href="https://obsproject.com/download" target="_blank" rel="noopener noreferrer">OBS Studio</a><a class="button outline small" href="https://obsproject.com/forum/resources/aitum-vertical.1715/" target="_blank" rel="noopener noreferrer">Plugin vertical + horizontal (Aitum Vertical)</a><a class="button outline small" href="https://obsproject.com/forum/resources/multiple-rtmp-outputs-plugin.964/" target="_blank" rel="noopener noreferrer">Plugin para transmitir a las dos a la vez</a></div></div>
</div>
<h4>3 · Elige qué transmitir y abre la ventana (TikTok LIVE Studio: «Captura de ventana»)</h4>
<div class="cr-pick"><label>¿Qué quieres transmitir?<select id="cr-win-mode"><option value="programa" selected>📺 Programación del canal (recomendado: cambia sola según el horario)</option><option value="mundo">🌍 Cuentos del mundo</option><option value="biblioteca">📚 La Biblioteca</option><option value="terror">🕯️ Cuentos de terror</option><option value="medianoche">🌒 Relatos de misterio</option><option value="lista">🔴 Nombres guardados en vivo</option><option value="nochebuena">🎄 Nochebuena (Santa vuela y dice nombres)</option><option value="reyes">👑 Regalos de los Reyes (26 dic – 6 ene)</option><option value="quiz">🎯 Quiz navideño</option><option value="biblia">📖 Quiz Bíblico (Biblia hebrea)</option><option value="ninos">🧒 Quiz Niños (primaria + cuentos de Navidad)</option><option value="cuento">📖 Un cuento</option><option value="cuentos">📚 Todos los cuentos seguidos</option><option value="musica">🎵 Música · Laponia</option><option value="tarjetas">🖼 Música · Tarjetas</option><option value="colores">🎨 Taller en vivo (cámara; sin ti: libros para colorear)</option></select></label>
<label class="cr-story" hidden>Cuento<select id="cr-win-story"></select></label><label class="cr-story" hidden>Protagonista <span class="optional">opcional, un niño del chat</span><input id="cr-win-name" maxlength="20" placeholder="Ej. Valentina"></label><label class="cr-story" hidden>Es<select id="cr-win-gender"><option value="girl">Niña</option><option value="boy">Niño</option></select></label></div>
<div class="cr-row"><button type="button" class="button green" id="cr-win-elf">📜 Actualización de nombres (3 min) en la ventana abierta</button><button type="button" class="button outline small" id="cr-win-quiz">🎯 Volver al quiz</button></div>
<div class="cr-row"><button type="button" class="button" data-win="v">▯ Abrir vertical 9:16 (TikTok)</button><button type="button" class="button" data-win="h">▭ Abrir horizontal 16:9 (YouTube · Facebook)</button><button type="button" class="button outline small" data-win="vs">▯ Vertical sin sonido (TikTok a la vez que YouTube)</button><button type="button" class="button outline small" id="cr-win-copy">Copiar enlace para OBS</button></div><p class="fine">Se abre una ventana con la medida justa, sin botones encima: la transmisión se ve completa. Toca la ventana una vez para activar el sonido y elige esa ventana en «Captura de ventana».</p>
<h4>🎵 Volumen de la música</h4><div class="cr-pick"><label>Música de fondo del en vivo <span class="optional">solo la música; la voz y los videos de Santa no cambian</span><input type="range" id="cr-mvol" min="0" max="100" step="5"></label><output id="cr-mvol-out" style="font-weight:800;align-self:end;padding-bottom:10px"></output></div><p class="fine">Mueve la perilla y cambia al instante en las ventanas que abriste desde aquí; los enlaces para OBS de abajo también la llevan (por ejemplo <code>&amp;musica=40</code>). En la ventana también hay una perilla, y en OBS puedes usar <strong>Interactuar</strong> y las teclas ↑ ↓ y M (silenciar).</p>
<h4>💬 Chat de YouTube en los quizzes</h4><p>Pega el enlace de tu en vivo de YouTube: los quizzes (navideño, bíblico y niños) leen las respuestas A, B o C del chat, muestran cuántos eligieron cada opción, felicitan a los que acertaron y, entre partidas, anuncian a los campeones del chat.</p>
<div class="cr-pick"><label>Enlace del en vivo de YouTube<input id="cr-yt-live" inputmode="url" placeholder="https://www.youtube.com/live/… o youtu.be/…"></label><label>Retraso de tu transmisión<select id="cr-yt-delay"><option value="3">Latencia ultrabaja (3 s)</option><option value="6" selected>Latencia baja (6 s)</option><option value="15">Latencia normal (15 s)</option></select></label></div>
<div class="cr-row"><button type="button" class="button small" id="cr-yt-test">Probar conexión con el chat</button><a class="button outline small" href="en-vivo-vertical.html?modo=quiz&amp;ytsim=1&amp;ytdelay=2" target="_blank" rel="noopener">Ver demo con espectadores simulados</a></div><p class="fine" id="cr-yt-status" role="status">Con el enlace puesto, los botones «Abrir…», «Copiar enlace para OBS» y los enlaces de quiz de abajo ya llevan el chat.</p>
<details><summary>Activarlo por primera vez (5 minutos, gratis)</summary><ol class="cr-steps"><li>Entra a <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener">Google Cloud → YouTube Data API v3</a> con tu cuenta de Google, crea un proyecto y toca <strong>Habilitar</strong>.</li><li>Ve a <strong>Credenciales → Crear credenciales → Clave de API</strong>. En «Restricciones de API» elige solo <em>YouTube Data API v3</em>.</li><li>En Cloudflare: tu Worker <code>la-aldea-magica</code> → <strong>Settings → Variables and Secrets → Add</strong>, tipo <strong>Secret</strong>, nombre <code>YT_API_KEY</code>, y pega la clave. Guarda y despliega.</li><li>Inicia tu en vivo en YouTube (público o no listado, con el chat activado), pega aquí su enlace y toca «Probar conexión».</li></ol><p class="fine">YouTube da una cuota gratis diaria: alcanza para varias horas de quiz al día (el chat solo se lee mientras hay preguntas). Si un día se acaba, el quiz sigue normal sin el chat y se renueva a medianoche (hora del Pacífico). Puedes pedir más cuota gratis a Google en la misma consola.</p></details>
<h4>Enlaces para OBS (fuente «Navegador»)</h4><div class="cr-links" id="cr-links"></div>
<h4>4 · Avisa en la web que estás en vivo</h4><div class="cr-row"><a class="button green" href="admin.html#transmision" target="_blank" rel="noopener">🔴 Encender «Santa está EN VIVO»</a><button type="button" class="button outline" id="cr-share-live">Compartir el en vivo con las familias</button></div>
<details open><summary>Paso a paso en OBS (YouTube + Facebook + TikTok a la vez)</summary><ol class="cr-steps">
<li><strong>Instala</strong> OBS Studio y los dos plugins de arriba: <em>Aitum Vertical</em> (lienzo vertical para TikTok) y <em>Multiple RTMP outputs</em> (para enviar también a Facebook).</li>
<li><strong>Abre la transmisión en Edge</strong> con «▭ Abrir horizontal» (elige «📺 Programación del canal») y toca la ventana una vez para activar el sonido. Usa Edge: sus voces «Jorge» y «Dalia» suenan naturales y el resaltado de palabras va exacto.</li>
<li><strong>Video:</strong> en OBS, <em>Ajustes → Video</em>: resolución base y de salida 1920 × 1080, 30 FPS. Si la laptop se calienta o se traba, salida 1280 × 720.</li>
<li><strong>Imagen:</strong> en la escena agrega <em>Captura de ventana</em> → la ventana «Santa en vivo · YouTube 16:9» [msedge.exe], método <em>Windows 10 (1903 y superior)</em>, sin «Capturar cursor». Clic derecho → <em>Transformar → Ajustar a la pantalla</em>.</li>
<li><strong>Sonido:</strong> <em>Ajustes → Audio → Audio del escritorio: Predeterminado</em>. Así entran la voz del narrador, la música y los efectos. Silencia el micrófono si no vas a hablar y apaga las notificaciones de la laptop. (La fuente «Navegador» de OBS no lleva la voz del narrador: por eso se usa la ventana de Edge.)</li>
<li><strong>YouTube:</strong> <em>Ajustes → Emisión → Servicio: YouTube → Conectar cuenta</em>. En YouTube marca «Sí, es contenido para niños» en los programas infantiles (YouTube apaga el chat en esos en vivo).</li>
<li><strong>Facebook:</strong> en Facebook Live Producer elige «Software de transmisión» y activa la <em>clave persistente</em>. En OBS: <em>Docks → Multiple RTMP outputs → Agregar destino</em>: servidor <code>rtmps://live-api-s.facebook.com:443/rtmp/</code> y tu clave. Así sale en YouTube y en Facebook a la vez.</li>
<li><strong>TikTok (vertical):</strong> con «▯ Vertical sin sonido» abre una segunda ventana muda (el sonido ya lo pone la horizontal). En el lienzo vertical de Aitum agrega <em>Captura de ventana</em> de esa ventana y, si tu cuenta tiene clave de transmisión de TikTok, ponla en los ajustes de Aitum Vertical. Si no la tiene, usa TikTok LIVE Studio con <em>Captura de ventana</em>.</li>
<li><strong>Codificador:</strong> <em>Ajustes → Salida → Codificador por hardware</em> (NVIDIA NVENC, Intel QuickSync o AMD), unos 4500 kbps. Tres transmisiones a la vez cansan la laptop: si se traba, deja YouTube + Facebook en una laptop y TikTok en el celular.</li>
<li>Pulsa <em>Iniciar transmisión</em> y enciende «Santa está EN VIVO» (paso 4).</li></ol>
<p class="fine">Las dos ventanas siguen el mismo reloj, así que horizontal y vertical muestran lo mismo al mismo tiempo. TikTok pide requisitos para el LIVE y para la clave de transmisión (por ejemplo, ser mayor de edad y un mínimo de seguidores). YouTube pide verificar el canal; la primera vez tarda hasta 24 horas.</p></details></div>
<div class="panel cr-card cr-wide"><h3>🎬 Modo presentador</h3><p>Reproduce a pantalla completa los saludos de tus clientes intercalados con videos de Santa, con el cartel «EN VIVO», la cuenta regresiva, la fecha, la hora, el cintillo de noticias y el nombre de cada niño o niña en pantalla.</p><div class="cr-row"><button type="button" class="button" id="cr-start">▶ Abrir modo presentador</button><label class="vc-check"><input type="checkbox" id="cr-music" checked>Música navideña en los videos de Santa</label><label class="vc-check"><input type="checkbox" id="cr-names" checked>Santa lee la lista de los buenos (voz + polvo de estrellas)</label><label>Idioma<select id="cr-lang"><option value="es">Español</option><option value="en">English</option><option value="pt">Português</option></select></label></div>
<details><summary>Cómo transmitirlo en TikTok o YouTube</summary><ol class="cr-steps"><li><strong>TikTok LIVE Studio (PC):</strong> agrega una fuente «Captura de ventana» y elige esta ventana del navegador. Pon el modo presentador en pantalla completa.</li><li><strong>OBS (TikTok con clave de transmisión o YouTube):</strong> agrega «Captura de ventana» o «Navegador», y en «Audio» incluye el sonido del escritorio.</li><li><strong>Desde el celular:</strong> abre el modo presentador y usa «Compartir pantalla» en el en vivo de TikTok, si tu cuenta lo permite.</li><li><strong>YouTube y Facebook en horizontal:</strong> abre la transmisión horizontal en Edge y en OBS agrégala como «Captura de ventana», con «Audio del escritorio» encendido: así salen la imagen, la voz del narrador y la música (más abajo está el paso a paso).</li><li>Cuando estés en vivo, avísame para activar el cartel «Santa está EN VIVO» en la web con tu usuario de TikTok.</li></ol><p class="fine">TikTok pide requisitos para hacer LIVE (por ejemplo, un mínimo de seguidores y ser mayor de edad).</p></details></div>
<div class="panel cr-card cr-vw"><h3>👀 Conectados ahora al en vivo</h3><p class="fine" id="cr-vw-status" role="status">Cargando…</p><ul class="cr-vw-list" id="cr-vw-list"></ul><p class="fine">Cuenta a quienes están en el en vivo de la web con su cuenta. El público solo ve el número.</p></div>
<div class="panel cr-card"><h3>🎁 Entrega de regalos · Vuelo mágico por el mundo</h3><p>Globo 3D donde Santa recorre 11 683 lugares de 195 países, cada uno a su medianoche real del 25 de diciembre. Complemento del en vivo «Vuelo mágico por el mundo».</p><p class="fine">🔒 El público lo ve desde el <strong>24 de diciembre</strong> (hora de Perú); tú, como creador, ya puedes verlo para probarlo. En la programación sale sola: del 24 a las 4:00 am (previa con paisajes de Laponia y prueba de sonido; despegue a las 4:30 am; primera entrega a las 5:00 am en Kiribati) al 25 a las 6:30 am (última entrega en Hawái a las 5:30 am y regreso al Polo Norte), programa «🎁 Entrega de regalos».</p><div class="cr-row"><a class="button" href="#entrega-regalos">Abrir la entrega de regalos</a><button type="button" class="button outline small" id="cr-regalos-copy">Copiar enlace para OBS</button></div><p class="fine">En OBS: fuente «Navegador» a 1920 × 1080. Tecla <strong>H</strong> oculta los rótulos; <strong>Espacio</strong> pausa el modo Ensayo. Para los viajes largos, copia tus MP4 en <code>entrega-de-regalos/videos/</code> y escribe sus nombres en <code>videos/lista.json</code>.</p></div>
</div></details>
<details class="cr-sec" data-sec="crear"><summary><span class="cr-sec-ico">🎬</span><span><strong>Crear contenido</strong><small>Exportar videos, grabar tu voz, promos y cuentos</small></span></summary><div class="cr-grid">
<div class="panel cr-card cr-wide"><h3>🎬 Exportar video · YouTube, Facebook y TikTok</h3><p>Convierte cualquier programa en un archivo de video para subirlo como publicación, sin OBS: <strong>música de Laponia</strong> (por ejemplo, 1 hora), <strong>partidas de quiz</strong>, <strong>un cuento</strong> o <strong>un episodio</strong> de La Biblioteca, Cuentos de terror o Relatos de misterio. Sale limpio, con el nombre del programa y tu marca, y con la voz del narrador de tu computadora.</p>
<div class="cr-row"><a class="button" href="en-vivo-youtube.html?grabar=1&amp;obs=1&amp;borde=0" target="_blank" rel="noopener">▭ Estudio horizontal (YouTube · Facebook)</a><a class="button" href="en-vivo-vertical.html?grabar=1&amp;obs=1&amp;borde=0" target="_blank" rel="noopener">▯ Estudio vertical (TikTok · Shorts · Reels)</a></div>
<details><summary>Cómo funciona</summary><ol class="cr-steps"><li>Usa <strong>Edge o Chrome en la laptop</strong> (Edge tiene las voces más naturales: «Jorge» o «Dalia»).</li><li>Elige el programa y toca <em>Preparar</em>. Sigue los 3 pasos: dónde guardar, compartir la pestaña (imagen) y compartir el <em>audio del sistema</em> (la voz del narrador).</li><li>Toca <em>Grabar</em>: la pantalla se pone completa y el programa empieza desde el inicio. Se detiene solo. No cambies de ventana mientras graba: un video de 1 hora tarda 1 hora.</li><li>Sube el archivo en YouTube Studio («Crear» → «Subir videos»), en Facebook o en TikTok.</li></ol>
<p class="fine">📱 En el celular no se puede grabar desde el navegador: el estudio te explica cómo usar el grabador de pantalla del teléfono. Pesa cerca de 2 GB por hora en horizontal.</p></details></div>
<div class="panel cr-card cr-wide"><h3>🎙 Estudio de voz · narra con tu propia voz</h3><p>Graba con tu micrófono, texto por texto, lo que dice el narrador en <strong>Cuentos del mundo</strong>, <strong>La Biblioteca</strong>, <strong>Cuentos de terror</strong> y <strong>Relatos de misterio</strong>, como un teleprónter. Cada texto que grabes suena con tu voz en el en vivo (con las palabras pintándose); lo que falte sigue con la voz de la computadora. Puedes ir de a pocos.</p>
<div class="cr-row"><a class="button" href="en-vivo-youtube.html?voz=1&amp;silencio=1&amp;obs=1" target="_blank" rel="noopener">🎙 Abrir el Estudio de voz</a></div>
<details><summary>Prepararlo la primera vez (2 minutos)</summary><ol class="cr-steps"><li>Abre <a href="https://supabase.com/dashboard/project/mjoojcyhejtuypwoyyul/sql/new" target="_blank" rel="noopener">Supabase → SQL Editor</a>, pega el archivo <code>supabase/actualizacion-voz-narrador.sql</code> y toca <strong>Run</strong>. Debe salir <code>voz_ok = true</code>.</li><li>Entra a <a href="admin.html" target="_blank" rel="noopener">/admin</a> en este navegador (así el estudio puede guardar).</li><li>Abre el estudio, permite el micrófono y graba. Espacio graba/detiene, Enter guarda y pasa al siguiente.</li></ol><p class="fine">Usa audífonos y un micrófono USB si puedes. Las grabaciones ocupan poco: unas 10 a 15 horas de voz caben en el plan gratis de Supabase.</p></details></div>
${promoCard()}
<div class="panel cr-card"><h3>🖼 Portadas de los cuentos</h3><p>Mira la lista completa de los cuentos del sistema que se narran en «🌍 Cuentos del mundo», con el nombre de archivo de cada portada. Las que agregues salen solas en su cuento.</p><a class="button" href="portadas-cuentos.html" target="_blank" rel="noopener">Ver los títulos y portadas</a></div>
<div class="panel cr-card"><h3>📜 Narración de los cuentos</h3><p>Todos los cuentos que se narran en los en vivo, con su texto completo página por página. Toca un cuento para leerlo y copia cada página (o la lista de escenas lista para pedir las imágenes).</p><a class="button" href="cuentos-narracion.html" target="_blank" rel="noopener">Ver la narración de todos los cuentos</a></div>
</div></details>
<details class="cr-sec" data-sec="clientes"><summary><span class="cr-sec-ico">🎁</span><span><strong>Clientes y pases</strong><small>Saludos, videos de Santa, pases de regalo y códigos</small></span></summary><div class="cr-grid">
<div class="panel cr-card"><h3>👧 Saludos de clientes</h3><p>Agrega los videos que preparaste para cada niño o niña. Se quedan en tu dispositivo: no se suben a la web.</p><label class="cr-file">Agregar videos de clientes<input type="file" id="cr-client-files" accept="video/*" multiple></label><ul class="cr-queue" id="cr-client-list"></ul><p class="fine">Solo se muestran en vivo los saludos con la autorización de la familia marcada. En el formulario de pedido, los padres ya pueden dar ese permiso.</p></div>
<div class="panel cr-card"><h3>🎅 Videos de Santa</h3><p>Agrega videos de Santa haciendo actividades para intercalarlos en tu transmisión. Si no agregas ninguno, se usan los del canal de la web.</p><label class="cr-file">Agregar videos de Santa<input type="file" id="cr-santa-files" accept="video/*" multiple></label><ul class="cr-queue" id="cr-santa-list"></ul><p class="fine">Para que también salgan en el canal público «Santa en vivo», guárdalos en la carpeta videos/en-vivo del proyecto y avísame para agregarlos a la lista.</p></div>
<div class="panel cr-card cr-gift" id="cr-gift"><h3>🎁 Pases Mágicos de regalo</h3><p>Regala hasta <strong>10 Pases Mágicos de por vida</strong>. Quien lo activa con su correo es además <strong>🎙 locutor</strong>: en «Mi cuenta» le aparece «Abrir la consola de locutor» para transmitir la radio (sin entrar a este panel). Si desactivas su código, deja de ser locutor. El código se crea solo; envíalo por WhatsApp. Con él se ve y se descarga todo, menos el Panel del creador. La Entrega de regalos la verá el 24 de diciembre, como todos.</p><form class="cr-gift-form" id="cr-gift-form"><input name="cliente" maxlength="60" autocomplete="off" placeholder="Nombre (opcional)" aria-label="Nombre de quien recibe el pase"><input name="correo" type="email" maxlength="120" autocomplete="off" required placeholder="Correo de quien recibe el pase (con el que entrará)" aria-label="Correo de quien recibe el pase"><input name="whatsapp" inputmode="tel" maxlength="20" autocomplete="off" placeholder="WhatsApp con código de país, ej. 51987654321 (opcional)" aria-label="WhatsApp de quien recibe el pase"><button class="button" type="submit" id="cr-gift-btn">Generar pase de regalo</button></form><p class="fine" id="cr-gift-status" role="status"></p><ul class="cr-gift-list" id="cr-gift-list"></ul><p class="fine">El pase queda unido al <strong>correo</strong> que escribes: basta con que esa persona toque «Entrar» con ese mismo correo, en cualquier dispositivo. En cada pase puedes agregar o quitar correos.</p><p class="fine">Para crear códigos, entra antes a <a href="admin.html" target="_blank" rel="noopener">/admin</a> en este navegador. Si un pase se comparte por error, desactívalo en /admin → Códigos.</p></div>
<div class="panel cr-card"><h3>🔑 Verificar un código</h3><p>Escribe un código para ver a qué paquete pertenece.</p><form class="ap-code-form" id="cr-check-form"><input id="cr-check" maxlength="20" autocomplete="off" placeholder="Ej. K7Q2M9" aria-label="Código a verificar"><button class="button" type="submit">Verificar</button></form><p class="fine" id="cr-check-status" role="status"></p><p class="fine">Tus 1 500 códigos están en tu PC: <code>C:\\LA ALDEA DE SANTA\\codigos-privados\\codigos-de-acceso.csv</code>. Marca «Entregado» cada vez que des uno.</p></div>
<div class="panel cr-card"><h3>🔗 Tu página de enlaces</h3><p>Ponla en tu bio de TikTok: desde ahí la gente entra a la aldea, al en vivo, a tus canales de WhatsApp y Telegram, a tu TikTok y a pedir un video.</p><div class="cr-row"><a class="button" href="enlaces.html" target="_blank" rel="noopener">Ver la página</a><button type="button" class="button outline small" id="cr-enlaces-copy">Copiar el enlace</button></div></div>
</div></details>
<details class="cr-sec" data-sec="admin"><summary><span class="cr-sec-ico">⚙️</span><span><strong>Administración</strong><small>Panel privado, Supabase y tu acceso</small></span></summary><div class="cr-grid">
<div class="panel cr-card"><h3>📬 Panel privado</h3><p>Lee las cartas de los niños, revisa los nombres nuevos y gestiona los códigos de acceso.</p><a class="button" href="admin.html" target="_blank" rel="noopener">Abrir el panel privado</a><p class="fine">Pide tu correo y tu contraseña de administrador de Supabase.</p></div>
<div class="panel cr-card"><h3>⚙️ Tu acceso</h3><p>Este dispositivo tiene acceso libre de creador: puedes crear, editar, descargar y compartir todo sin códigos.</p><button type="button" class="button outline small" id="cr-logout">Salir del modo creador en este dispositivo</button></div>
</div></details>
</div></div>`;
  wirePromos();
  {const KS='aldea-cr-secs';let st={};try{st=JSON.parse(localStorage.getItem(KS)||'{}')}catch{}
   panel.querySelectorAll('details.cr-sec').forEach(d=>{const k=d.dataset.sec;if(k in st)d.open=!!st[k];
     d.addEventListener('toggle',()=>{st[k]=d.open;try{localStorage.setItem(KS,JSON.stringify(st))}catch{}})});
   panel.querySelectorAll('[data-goto]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const d=panel.querySelector(`details.cr-sec[data-sec="${a.dataset.goto}"]`);if(!d)return;d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'})}));}
  $('#cr-client-files').addEventListener('change',e=>{for(const f of e.target.files)queue.push({kind:'client',file:f,url:URL.createObjectURL(f),name:baseName(f),consent:false});e.target.value='';renderQueue();});
  $('#cr-santa-files').addEventListener('change',e=>{for(const f of e.target.files)queue.push({kind:'santa',file:f,url:URL.createObjectURL(f),title:baseName(f)});e.target.value='';renderQueue();});
  $('#cr-start').addEventListener('click',openPresenter);
  wireGifts();wireViewers();
  $('#cr-consola')?.addEventListener('click',()=>window.open('consola.html','aldea-consola','popup=yes,width=1500,height=940'));
  $('#cr-dj')?.addEventListener('click',()=>window.open('dj.html','cubastv-dj','popup=yes,width=1600,height=940'));
  $('#cr-regalos-copy').addEventListener('click',async()=>{const url=new URL('entrega-de-regalos/?obs=1',location.href).href;try{await navigator.clipboard.writeText(url);pay.toast('Enlace copiado. Pégalo en OBS como fuente «Navegador» (1920 × 1080).');}catch{prompt('Copia este enlace:',url);}});
  $('#cr-enlaces-copy').addEventListener('click',async()=>{const url=new URL('enlaces',location.href).href;try{await navigator.clipboard.writeText(url);pay.toast('Enlace copiado. Pégalo en tu bio de TikTok (Editar perfil → Sitio web).');}catch{prompt('Copia este enlace:',url);}});
  const base=new URL('.',location.href).href;
  const links=[['▭ Horizontal · YouTube (1920 × 1080)','en-vivo-youtube.html?obs=1'],['▯ Vertical · TikTok (1080 × 1920)','en-vivo-vertical.html?obs=1'],['🧒 Quiz Niños · horizontal','en-vivo-youtube.html?modo=ninos&obs=1'],['🧒 Quiz Niños · vertical','en-vivo-vertical.html?modo=ninos&obs=1'],['🌍 Cuentos del mundo · horizontal','en-vivo-youtube.html?modo=mundo&obs=1'],['🌍 Cuentos del mundo · vertical','en-vivo-vertical.html?modo=mundo&obs=1'],['🎯 Quiz · horizontal','en-vivo-youtube.html?modo=quiz&obs=1'],['🎯 Quiz · vertical','en-vivo-vertical.html?modo=quiz&obs=1'],['📖 Quiz Bíblico · horizontal','en-vivo-youtube.html?modo=biblia&obs=1'],['📖 Quiz Bíblico · vertical','en-vivo-vertical.html?modo=biblia&obs=1'],['📖 Todos los cuentos · horizontal','en-vivo-youtube.html?modo=cuentos&obs=1'],['📖 Todos los cuentos · vertical','en-vivo-vertical.html?modo=cuentos&obs=1'],['🎵 Música · Laponia · horizontal','en-vivo-youtube.html?modo=musica&obs=1'],['🎵 Música · Laponia · vertical','en-vivo-vertical.html?modo=musica&obs=1'],['🖼 Música · Tarjetas · horizontal','en-vivo-youtube.html?modo=tarjetas&obs=1'],['🖼 Música · Tarjetas · vertical','en-vivo-vertical.html?modo=tarjetas&obs=1'],['🎄 Nochebuena (24 y 25) · horizontal','en-vivo-youtube.html?modo=nochebuena&obs=1'],['🎄 Nochebuena (24 y 25) · vertical','en-vivo-vertical.html?modo=nochebuena&obs=1'],['👑 Regalos de los Reyes · horizontal','en-vivo-youtube.html?modo=reyes&obs=1'],['👑 Regalos de los Reyes · vertical','en-vivo-vertical.html?modo=reyes&obs=1']];
  /* Chat de YouTube: el enlace del en vivo se guarda en este dispositivo y se agrega a las direcciones de los quizzes. */
  const ytIn=$('#cr-yt-live'),ytDl=$('#cr-yt-delay'),QUIZ_M=/[?&]modo=(quiz|biblia|ninos)\b/;
  ytIn.value=localStorage.getItem('aldea-yt-live')||'';ytDl.value=localStorage.getItem('aldea-yt-delay')||'6';
  const ytId=()=>{const r=ytIn.value.trim();return (r.match(/(?:[?&]v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/)||r.match(/^([\w-]{11})$/)||[])[1]||'';};
  const mv=$('#cr-mvol'),mvOut=$('#cr-mvol-out');
  const mvLevel=()=>{try{const s=localStorage.getItem('aldea-live-musica');if(s!=null&&!isNaN(+s))return Math.round(Math.max(0,Math.min(1,+s))*100);}catch{}return 100;};
  mv.value=mvLevel();mvOut.textContent=mv.value+' %';
  const withYt=u=>{const id=ytId();let out=id&&QUIZ_M.test(u)?`${u}&yt=${id}&ytdelay=${ytDl.value}`:u;if(+mv.value!==100)out+=`&musica=${mv.value}`;return out;};
  mv.addEventListener('input',()=>{mvOut.textContent=mv.value+' %';try{localStorage.setItem('aldea-live-musica',String(+mv.value/100));}catch{}
    for(const k of ['v','h']){const w=winRefs[k];if(w&&!w.closed)w.postMessage({cmd:'musicvol',v:+mv.value,show:true},'*');}
    vSend({cmd:'musicvol',v:+mv.value});hSend({cmd:'musicvol',v:+mv.value});renderLinks();});
  const renderLinks=()=>{$('#cr-links').innerHTML=links.map(([l,u])=>{u=withYt(u);return `<div class="cr-link"><span>${esc(l)}</span><input readonly value="${esc(base+u)}" aria-label="${esc(l)}"><button type="button" class="button small" data-copy>Copiar</button><a class="button outline small" href="${esc(u.replace(/[?&]obs=1/,''))}" target="_blank" rel="noopener">Ver</a></div>`;}).join('');};
  renderLinks();
  const ytSave=()=>{localStorage.setItem('aldea-yt-live',ytIn.value.trim());localStorage.setItem('aldea-yt-delay',ytDl.value);renderLinks();
    $('#cr-yt-status').textContent=ytIn.value.trim()&&!ytId()?'⚠️ Ese enlace no parece de un video de YouTube. Copia el enlace de tu en vivo (Compartir → Copiar).':ytId()?'✓ Listo: los quizzes que abras o copies desde aquí leerán el chat de ese en vivo.':'Con el enlace puesto, los botones «Abrir…», «Copiar enlace para OBS» y los enlaces de quiz de abajo ya llevan el chat.';};
  ytIn.addEventListener('input',ytSave);ytDl.addEventListener('change',ytSave);
  $('#cr-yt-test').addEventListener('click',async()=>{const id=ytId(),st=$('#cr-yt-status');if(!id){st.textContent='⚠️ Primero pega el enlace de tu en vivo de YouTube.';return;}
    st.textContent='Probando…';
    try{const r=await fetch(`/api/yt-chat?video=${id}`,{cache:'no-store'}),j=await r.json().catch(()=>({}));
      st.textContent=r.ok&&!j.error?`✅ ¡Conectado! Leí ${j.msgs.length} ${j.msgs.length===1?'mensaje':'mensajes'} recientes del chat. Ya puedes abrir el quiz.`:`❌ ${j.error||'No se pudo conectar (¿estás probando desde la web publicada?).'}`;}
    catch{st.textContent='❌ No se pudo conectar. Prueba desde la web publicada (no desde la copia en tu PC).';}});
  $('#cr-links').addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;const inp=b.previousElementSibling;try{await navigator.clipboard.writeText(inp.value);}catch{inp.select();document.execCommand('copy');}pay.toast('Enlace copiado. Pégalo en la fuente «Navegador» de OBS.');});
  /* Selector: qué modo transmitir (y qué cuento) y abrir la ventana exacta en ese modo. */
  const winRefs={v:null,h:null};
  const stories=window.SANTA_STORIES||[],audioStories=(cfg.cuentosAudio||[]).filter(c=>c.src);
  $('#cr-win-story').innerHTML=[...audioStories.map((a,i)=>`<option value="a${i}">🔊 ${esc(a.titulo)}</option>`),...stories.map(st=>`<option value="${st.id}">${esc(st.title)}</option>`)].join('');
  const winMode=$('#cr-win-mode');
  winMode.addEventListener('change',()=>{for(const el of $$('.cr-story'))el.hidden=winMode.value!=='cuento';});
  const winUrl=(v,mudo)=>{const m=winMode.value,q=new URLSearchParams({obs:'1',lang:pLang});if(m!=='lista')q.set('modo',m);if(mudo)q.set('silencio','1');
    if(m==='cuento'){q.set('cuento',$('#cr-win-story').value);const n=$('#cr-win-name').value.trim();if(n){q.set('nombre',n);q.set('genero',$('#cr-win-gender').value);}}
    return withYt(`${v?'en-vivo-vertical':'en-vivo-youtube'}.html?${q}`);};
  for(const b of $$('[data-win]'))b.addEventListener('click',()=>{
    const v=b.dataset.win!=='h',mudo=b.dataset.win==='vs',sh=screen.availHeight||900,sw=screen.availWidth||1600;
    let h=Math.round(sh*.9),w=Math.round(v?h*9/16:h*16/9);if(w>sw*.95){w=Math.round(sw*.95);h=Math.round(v?w*16/9:w*9/16);}
    (v?winRefs.v=null:winRefs.h=null);const ref=window.open(winUrl(v,mudo),v?'santa-vertical':'santa-horizontal',`popup=yes,width=${w},height=${h}`);winRefs[v?'v':'h']=ref;
  });
  const toWins=cmd=>{let n=0;for(const k of ['v','h']){const w=winRefs[k];if(w&&!w.closed){w.postMessage({cmd},'*');n++;}}pay.toast(n?'Listo: la ventana de transmisión cambió.':'Primero abre la ventana vertical u horizontal con los botones de abajo.');};
  $('#cr-win-elf').addEventListener('click',()=>toWins('duende'));$('#cr-win-quiz').addEventListener('click',()=>toWins('quiz'));
  $('#cr-win-copy').addEventListener('click',async()=>{const url=new URL(winUrl(false),location.href).href;try{await navigator.clipboard.writeText(url);pay.toast('Enlace horizontal copiado. Para vertical, cambia «en-vivo-youtube» por «en-vivo-vertical».');}catch{prompt('Copia este enlace:',url);}});
  $('#cr-share-live').addEventListener('click',async()=>{const url=new URL('#en-vivo',location.href).href,text=STR.es.shareText;if(navigator.share){try{await navigator.share({title:'Santa en vivo',text,url});return;}catch{}}window.open(`https://wa.me/?text=${encodeURIComponent(text+' '+url)}`,'_blank','noopener');});
  $('#cr-music').addEventListener('change',e=>{pMusic=e.target.checked;});
  $('#cr-names').addEventListener('change',e=>{pNames=e.target.checked;});
  $('#cr-lang').value=lang;pLang=lang;$('#cr-lang').addEventListener('change',e=>{pLang=e.target.value;});
  $('#cr-check-form').addEventListener('submit',async e=>{e.preventDefault();const r=await pay.lookup($('#cr-check').value,{verifyOnly:true});$('#cr-check-status').textContent=r.entry?`✓ Válido · ${r.entry.plan} · descarga: ${r.entry.features.length===4?'videos, cuentos, tarjetas y 30 libros':'videos, cuentos y tarjetas'}`:r.error;});
  $('#cr-logout').addEventListener('click',()=>{pay.clearAccess();location.hash='inicio';pay.toast('Saliste del modo creador en este dispositivo.');});
  for(const id of ['cr-client-list','cr-santa-list'])$('#'+id).addEventListener('click',e=>{
    const b=e.target.closest('[data-q]');if(!b)return;const i=Number(b.dataset.i),q=queue[i];
    if(b.dataset.q==='del'){URL.revokeObjectURL(q.url);queue.splice(i,1);}
    else{const same=queue.map((x,k)=>[x,k]).filter(([x])=>x.kind===q.kind).map(([,k])=>k),pos=same.indexOf(i),to=same[pos+(b.dataset.q==='up'?-1:1)];if(to!==undefined)[queue[i],queue[to]]=[queue[to],queue[i]];}
    renderQueue();
  });
  for(const id of ['cr-client-list','cr-santa-list'])$('#'+id).addEventListener('input',e=>{const el=e.target,i=Number(el.dataset.i);if(el.dataset.f==='name')queue[i].name=el.value;if(el.dataset.f==='title')queue[i].title=el.value;if(el.dataset.f==='consent')queue[i].consent=el.checked;});
}
function renderQueue(){
  const row=(q,i)=>`<li><div class="cr-q-main">${q.kind==='client'?`<input data-f="name" data-i="${i}" value="${esc(q.name)}" maxlength="40" aria-label="Nombre del niño o niña"><label class="vc-check"><input type="checkbox" data-f="consent" data-i="${i}" ${q.consent?'checked':''}>La familia autorizó mostrarlo en vivo</label>`:`<input data-f="title" data-i="${i}" value="${esc(q.title)}" maxlength="70" aria-label="Título del video de Santa">`}</div><div class="cr-q-actions"><button type="button" data-q="up" data-i="${i}" aria-label="Subir">↑</button><button type="button" data-q="down" data-i="${i}" aria-label="Bajar">↓</button><button type="button" data-q="del" data-i="${i}" aria-label="Quitar">✕</button></div></li>`;
  $('#cr-client-list').innerHTML=queue.map((q,i)=>q.kind==='client'?row(q,i):'').join('')||'<li class="cr-empty">Todavía no agregaste saludos.</li>';
  $('#cr-santa-list').innerHTML=queue.map((q,i)=>q.kind==='santa'?row(q,i):'').join('')||'<li class="cr-empty">Se usarán los videos del canal de la web.</li>';
}

/* Orden del presentador: saludo de cliente, video de Santa, saludo, Santa… y luego Santa en bucle. */
function buildOrder(){
  const clients=queue.filter(q=>q.kind==='client'&&q.consent);
  const santas=queue.filter(q=>q.kind==='santa').map(q=>({kind:'santa',src:q.url,title:q.title,span:null}));
  const pool=santas.length?santas:items.map(i=>({kind:'santa',src:i.src,title:i['title_'+pLang]||i.title,span:i.span}));
  const order=[];let s=0;
  for(const c of clients){order.push({kind:'client',src:c.url,name:c.name});if(pool.length)order.push(pool[s++%pool.length]);}
  if(!order.length)order.push(...pool);
  return {order,pool};
}
const P_TXT={es:{special:'Saludo especial de Santa para',now:'Ahora en la aldea',upcoming:'Próximos saludos:',chat:'¡Escribe en el chat el nombre de tu niño o niña para Santa! 🎅'},en:{special:'A special greeting from Santa for',now:'Now in the village',upcoming:'Coming up:',chat:"Write your child's name in the chat for Santa! 🎅"},pt:{special:'Saudação especial do Papai Noel para',now:'Agora na vila',upcoming:'Próximas saudações:',chat:'Escreva no chat o nome da criança para o Papai Noel! 🎅'}};
function openPresenter(){
  const skipped=queue.filter(q=>q.kind==='client'&&!q.consent).length;
  const built=buildOrder();if(!built.order.length){pay.toast('Agrega al menos un video para empezar.');return;}
  pOrder=built.order;const pool=built.pool;pIndex=-1;const PT=P_TXT[pLang];
  presenter=document.createElement('div');presenter.className='live-presenter';presenter.setAttribute('role','dialog');presenter.setAttribute('aria-label','Modo presentador');
  presenter.innerHTML=`<video id="lp-video" playsinline autoplay></video><canvas class="lp-sky" width="1080" height="1920" aria-hidden="true"></canvas><span class="live-badge"><i></i>${esc(STR[pLang].live)}</span><span class="lp-brand">La aldea mágica</span><span class="lp-clock" id="lp-clock"></span><div class="lp-lower" id="lp-lower"><small id="lp-kicker"></small><strong id="lp-title"></strong></div>
<div class="lp-controls"><button type="button" data-lp="prev">⏮ Anterior</button><button type="button" data-lp="pause">⏯ Pausa</button><button type="button" data-lp="next">Siguiente ⏭</button><button type="button" data-lp="full">⛶ Pantalla completa</button><button type="button" data-lp="exit">✕ Salir</button></div>`;
  document.body.append(presenter);document.body.classList.add('modal-open');
  const v=presenter.querySelector('video');
  const pOverlay=mountOverlay(presenter,()=>pLang);
  const clock=setInterval(()=>{$('#lp-clock').textContent=new Date().toLocaleTimeString(STR[pLang].loc,{hour:'2-digit',minute:'2-digit',second:'2-digit'});pOverlay.tick();},1000);
  /* Durante los videos de Santa, Santa lee la lista de los buenos con voz y polvo de estrellas. */
  const pNamer=pNames&&window.ALDEA_LIVE_NAMES?window.ALDEA_LIVE_NAMES.create({canvas:presenter.querySelector('.lp-sky'),onName:n=>pOverlay.addName(n),onSpeak:duckFor}):null;
  pNamer?.setLang(pLang);pNamer?.setSound(true);
  const advance=()=>{pIndex++;if(pIndex>=pOrder.length){pOrder=pool.slice();pIndex=0;}playItem();};
  function playItem(){
    clearTimeout(pTimer);const it=pOrder[pIndex];
    const silentSanta=it.kind==='santa'&&!!pNamer; // la voz de la lista no se cruza con el audio del video
    v.loop=it.kind==='santa'&&!!it.span;v.muted=silentSanta;v.src=it.src;v.play().catch(()=>{v.muted=true;v.play().catch(()=>{});});
    if(it.kind==='santa'&&it.span)pTimer=setTimeout(advance,it.span*1000);
    $('#lp-kicker').textContent=it.kind==='client'?PT.special:PT.now;
    $('#lp-title').textContent=it.kind==='client'?it.name:it.title;
    presenter.dataset.kind=it.kind;
    if(it.kind==='santa'&&pMusic&&liveMusic.length){bgBase=.5;bgPlay();v.volume=pNamer?.25:.5;}else{bgStop();v.volume=1;}
    if(it.kind==='santa')pNamer?.start();else pNamer?.stop();
    $('#lp-lower').hidden=it.kind==='santa'&&!!pNamer;
    const upcoming=pOrder.slice(pIndex+1).filter(x=>x.kind==='client').map(x=>x.name);
    pOverlay.setExtra(upcoming.length?`${PT.upcoming} ${upcoming.join(' · ')}`:PT.chat);
  }
  v.addEventListener('ended',advance);
  const close=()=>{pNamer?.stop();clearInterval(clock);pOverlay.destroy();clearTimeout(pTimer);clearTimeout(hideTimer);bgStop();v.pause();presenter.remove();presenter=null;document.body.classList.remove('modal-open');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});document.removeEventListener('keydown',keys);};
  presenter.addEventListener('click',e=>{const b=e.target.closest('[data-lp]');if(!b)return;const a=b.dataset.lp;
    if(a==='next')advance();else if(a==='prev'){pIndex=Math.max(-1,pIndex-2);advance();}else if(a==='pause'){if(v.paused)v.play();else v.pause();}else if(a==='full')(presenter.requestFullscreen||presenter.webkitRequestFullscreen)?.call(presenter);else if(a==='exit')close();});
  const showControls=()=>{presenter.classList.add('show-controls');clearTimeout(hideTimer);hideTimer=setTimeout(()=>presenter?.classList.remove('show-controls'),2500);};
  presenter.addEventListener('mousemove',showControls);presenter.addEventListener('touchstart',showControls,{passive:true});
  const keys=e=>{if(e.key==='Escape'&&!document.fullscreenElement)close();if(e.key==='ArrowRight')advance();if(e.key===' '){e.preventDefault();if(v.paused)v.play();else v.pause();}};
  document.addEventListener('keydown',keys);
  stopChannel();showControls();advance();
  if(skipped)pay.toast(`${skipped} saludo(s) sin autorización no se mostrarán.`);
}

/* ---------- 📺 Hoy en el canal: los horarios del día (hora de Perú), debajo del reproductor ----------
   Usa la misma parrilla que las pantallas de OBS (programacion.js + /admin) y marca lo que está AHORA.
   Si desde el panel se usó «Transmitir ahora», lo avisa arriba. */
const PGM=window.ALDEA_PROGRAMA;
let agRow=null,agData=null,agWatch=false;
/* ---------- 👀 Conectados al en vivo (supabase/actualizacion-conectados-en-vivo.sql) ----------
   Quien está en el en vivo con su cuenta manda un latido cada 30 s (con el modo que ve). Todos ven cuántas personas
   están viendo la Programación; el creador ve además quiénes son (tarjeta «👀 Conectados ahora» del panel). */
let vwT=0,vwOn=false;
const vwMode=()=>fmt==='h'?($('[data-hcmd][aria-selected="true"]')?.dataset.hcmd||'programa'):(vShow||'programa');
async function vwClient(){const c=window.ALDEA_CUENTA;if(!c?.configured||!c.state?.().email)return null;try{return await c.sb();}catch{return null;}}
/* 👁 Solo el creador y quien entra por /admin (locutores) ven el contador: un ojito pequeño junto a «Estudio». */
let vwStaff=false;
async function vwStaffCheck(){try{vwStaff=!!window.ALDEA_CUENTA?.isAdmin?.()||!!window.ALDEA_CUENTA?.state?.().locutor||!!(window.ALDEA_DB?.configured&&await window.ALDEA_DB.adminVerified?.());}catch{vwStaff=false;}}
function vwPaint(n){$('#live-viewers')?.remove();let el=$('#live-eye');
  if(n==null||!vwStaff){if(el)el.hidden=true;return;}
  if(!el){const st=$('#live-studio');if(!st)return;el=document.createElement('span');el.id='live-eye';el.className='live-eye';st.after(el);}
  const p=Number(n.programa)||0,t=Number(n.total)||0;el.hidden=false;
  el.title=`${p} ${p===1?'persona':'personas'} en la Programación${t>p?` · ${t} en todo el en vivo`:''} (solo lo ves tú)`;
  el.innerHTML=`👁 <b>${p}</b>`;}
async function vwBeat(){if(!vwOn)return;await vwStaffCheck();const sb=await vwClient();if(!sb){vwPaint(null);return;}
  const {data,error}=await sb.rpc('latido_en_vivo',{p_modo:vwMode()});vwPaint(error?null:data);}
function vwStart(){if(vwOn)return;vwOn=true;vwBeat();clearInterval(vwT);vwT=setInterval(vwBeat,30000);}
async function vwStop(){if(!vwOn)return;vwOn=false;clearInterval(vwT);const sb=await vwClient();if(sb)sb.rpc('salir_en_vivo').then(()=>{},()=>{});}
root?.addEventListener('click',e=>{if(vwOn&&e.target.closest('[data-hcmd],[data-show],[data-fmt]'))setTimeout(vwBeat,400);});
window.addEventListener('aldea:cuenta',()=>{if(vwOn)vwBeat();});
document.addEventListener('visibilitychange',()=>{if(!pageOn)return;if(document.hidden)vwStop();else vwStart();});
window.addEventListener('pagehide',()=>{vwStop();});
/* Panel del creador: quiénes están conectados ahora */
const MODO_TXT={programa:'📺 Programación',mundo:'🌍 Cuentos del mundo',ninos:'🧒 Quiz Niños',biblia:'📖 Quiz Bíblico'};
function wireViewers(){
  const list=$('#cr-vw-list'),stx=$('#cr-vw-status');if(!list)return;
  const load=async()=>{if(!$('#cr-vw-list'))return;const db=window.ALDEA_DB;
    try{if(!db?.configured||!(await db.adminVerified?.()))throw new Error('Entra primero a /admin en este navegador para ver quiénes están conectados.');
      const sb=await db.adminClient();const desde=new Date(Date.now()-75000).toISOString();
      const {data,error}=await sb.from('viendo_en_vivo').select('cuenta,modo,visto').gt('visto',desde).order('visto',{ascending:false}).limit(500);
      if(error)throw new Error('Ejecuta supabase/actualizacion-conectados-en-vivo.sql en Supabase para activar el contador.');
      const rows=data||[],prog=rows.filter(r=>r.modo==='programa').length;
      stx.innerHTML=`<b>${prog}</b> en la Programación · <b>${rows.length}</b> en todo el en vivo · se actualiza cada 30 s`;
      list.innerHTML=rows.map(r=>`<li><span>${esc(r.cuenta)}</span><small>${esc(MODO_TXT[r.modo]||r.modo||'En vivo')}</small></li>`).join('')||'<li><small>Nadie conectado en este momento.</small></li>';}
    catch(e){stx.textContent=e.message||'No se pudo leer quién está conectado.';}};
  load();const t=setInterval(()=>{if(!$('#cr-vw-list'))return clearInterval(t);if(location.hash==='#creador'&&!document.hidden)load();},30000);
}
/* ---------- 🎁 Pases Mágicos de regalo (Panel del creador) ----------
   Crea códigos tipo 6 (Pase Mágico: acceso total, sin vencimiento, sin Panel del creador) en Supabase, tabla codigos_acceso,
   con la sesión de /admin de este navegador. Máximo 10 en total; se reconocen por el campo «paquete». */
const GIFT_PKG='Pase Mágico de regalo · de por vida',GIFT_MAX=10,GIFT_ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function giftCode(){const b=new Uint8Array(8);for(;;){crypto.getRandomValues(b);const c=[...b].map(x=>GIFT_ABC[x%32]).join('');if(/[A-Z]/.test(c)&&/\d/.test(c))return c;}}
const giftMsg=c=>{const base=new URL('.',location.href).href;return `¡Hola! 🎅🎁 Te regalo un *Pase Mágico de por vida* de La aldea mágica.\n\n1️⃣ Entra a ${base} y toca «Entrar» con tu correo.\n2️⃣ Luego toca este enlace y se activa solo:\n${base}?pase=${c}#inicio\n\nTu código es: *${c}* (guárdalo). Al activarlo con tu correo queda en tu cuenta para siempre: en otro celular o computadora solo entra con el mismo correo.\n\n¡Feliz Navidad!\n\n🎙 Además eres *locutor de CUBAS TV*: en «Mi cuenta» (arriba en la web) toca «Abrir la consola de locutor» para transmitir la radio.`;};
async function giftLink(sb,codigo,email,quitar=false){
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))throw new Error('Ese correo no es válido.');
  const {error}=await sb.rpc('regalo_vincular',{p_codigo:codigo,p_email:email,p_quitar:quitar});
  if(error)throw new Error(/regalo_vincular|function/i.test(error.message||'')?'Falta ejecutar en Supabase el archivo supabase/actualizacion-pase-regalo.sql.':'No se pudo guardar el correo. Inténtalo otra vez.');
}
function wireGifts(){
  const form=$('#cr-gift-form'),list=$('#cr-gift-list'),stx=$('#cr-gift-status'),btn=$('#cr-gift-btn');if(!form)return;
  let rows=[];
  const sbAdmin=async()=>{const db=window.ALDEA_DB;if(!db?.configured||!db.adminClient)throw new Error('Supabase no está conectado.');if(!(await db.adminVerified?.()))throw new Error('Entra primero a /admin en este navegador con tu correo de administrador.');return db.adminClient();};
  const paint=()=>{const left=Math.max(0,GIFT_MAX-rows.length);btn.disabled=!left;btn.textContent=left?`Generar pase de regalo (quedan ${left})`:'Ya regalaste los 10 pases';
    list.innerHTML=rows.map(r=>`<li data-c="${esc(r.codigo)}"><code class="cr-gift-code">${esc(r.codigo)}</code><span>${esc(r.cliente||'Sin nombre')}${r.activo?'':' · <b>desactivado</b>'} · ${r.correos?.length?'':' · <b class="cr-gift-warn">⚠️ sin correo: no tiene el pase</b>'}</span><span class="cr-gift-mails">${(r.correos||[]).map(m=>`<span class="cr-gift-mail">✉️ ${esc(m)} <button type="button" class="cr-gift-x" data-gift="del" data-m="${esc(m)}" aria-label="Quitar ${esc(m)}">×</button></span>`).join('')}<button type="button" class="button outline small" data-gift="add">＋ Correo</button></span><span class="cr-row"><button type="button" class="button outline small" data-gift="copy">Copiar mensaje</button><a class="button small" data-gift="wa" target="_blank" rel="noopener noreferrer" href="https://wa.me/${esc(String(r.whatsapp||'').replace(/\D/g,''))}?text=${encodeURIComponent(giftMsg(r.codigo))}">WhatsApp</a></span></li>`).join('');};
  const load=async()=>{try{const sb=await sbAdmin();const {data,error}=await sb.from('codigos_acceso').select('codigo,cliente,whatsapp,activo,usos,max_usos,creado_en').eq('paquete',GIFT_PKG).order('creado_en',{ascending:true});if(error)throw error;rows=data||[];
    const {data:ks}=await sb.from('codigos_cuenta').select('codigo,email').in('codigo',rows.map(r=>r.codigo));for(const r of rows)r.correos=(ks||[]).filter(k=>k.codigo===r.codigo).map(k=>k.email);stx.textContent='';paint();}
    catch(e){btn.disabled=true;stx.textContent=e.message||'No se pudieron leer los pases de regalo.';}};
  form.addEventListener('submit',async e=>{e.preventDefault();if(rows.length>=GIFT_MAX)return;btn.disabled=true;stx.textContent='Creando el pase…';
    try{const sb=await sbAdmin();const cliente=form.cliente.value.trim().slice(0,60),whatsapp=form.whatsapp.value.replace(/\D/g,'').slice(0,20);
      const {count}=await sb.from('codigos_acceso').select('codigo',{count:'exact',head:true}).eq('paquete',GIFT_PKG);if((count||0)>=GIFT_MAX)throw new Error('Ya regalaste los 10 pases.');
      const correo=String(form.correo.value||'').trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo))throw new Error('Escribe el correo de quien recibe el pase.');
      const row={codigo:giftCode(),tipo:6,paquete:GIFT_PKG,max_usos:3,cliente,whatsapp,entregado:true,entregado_en:new Date().toISOString()};
      const {error}=await sb.from('codigos_acceso').insert(row);if(error)throw new Error('No se pudo crear el código. Inténtalo otra vez.');
      await giftLink(sb,row.codigo,correo);
      form.reset();await load();stx.innerHTML=`✓ Pase creado: <code class="cr-gift-code">${esc(row.codigo)}</code>. Toca «WhatsApp» para enviarlo.`;
      if(whatsapp)window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(giftMsg(row.codigo))}`,'_blank','noopener');}
    catch(err){stx.textContent=err.message||'No se pudo crear el pase.';paint();}});
  list.addEventListener('click',async e=>{const b=e.target.closest('[data-gift="add"],[data-gift="del"]');if(!b)return;const c=b.closest('li').dataset.c,del=b.dataset.gift==='del';
    const m=del?b.dataset.m:(prompt('Correo con el que entrará esa persona:')||'').trim().toLowerCase();if(!m)return;
    if(del&&!confirm(`¿Quitar el pase a ${m}? Ya no tendrá acceso total ni será locutor.`))return;
    try{const sb=await sbAdmin();await giftLink(sb,c,m,del);await load();stx.textContent=del?`Se quitó el pase a ${m}.`:`✓ ${m} ya tiene el pase. Que entre con ese correo.`;}catch(err){stx.textContent=err.message;}});
  list.addEventListener('click',async e=>{const b=e.target.closest('[data-gift="copy"]');if(!b)return;const c=b.closest('li').dataset.c;
    try{await navigator.clipboard.writeText(giftMsg(c));pay.toast('Mensaje copiado. Pégalo en WhatsApp.');}catch{prompt('Copia este mensaje:',giftMsg(c));}});
  load();
  window.addEventListener('aldea:navigate',e=>{if(e.detail.page==='creador'&&$('#cr-gift-list'))load();});
  window.addEventListener('aldea:access',()=>{if($('#cr-gift-list')&&!rows.length)load();});
}
function renderAgenda(){
  if(!PGM||!root)return;
  let box=$('#live-agenda');
  if(!box&&!pageOn)return;
  if(!box){const anchor=$('#live-v');if(!anchor)return;box=document.createElement('section');box.id='live-agenda';box.className='live-agenda';box.setAttribute('aria-label','Programación de hoy');anchor.after(box);}
  if(!agWatch&&window.ALDEA_DB?.configured&&window.ALDEA_DB.watchPrograma){agWatch=true;
    window.ALDEA_DB.watchPrograma(row=>{agRow=row;agData=PGM.normalize(row?.programa||null);renderAgenda();rdCheck();}).catch(()=>{agWatch=false;});}
  const now=Date.now(),p=agData||PGM.normalize(null),ov=PGM.override(agRow,now),list=PGM.dayList(p,now);
  const rows=list.map((x,i)=>{const st=PGM.limaAt(now,PGM.toMin(x.h)),en=list[i+1]?PGM.limaAt(now,PGM.toMin(list[i+1].h)):PGM.limaAt(now,0,1),M=PGM.modo?PGM.modo(x.modo,st+1000,p):PGM.MODOS[x.modo];
    return {st,en,e:M.e,t:x.titulo||M.t,d:M.d,on:!ov&&st<=now&&now<en,past:en<=now};});
  box.innerHTML=`<div class="live-ag-head"><h3>📺 Hoy en el canal</h3><span>Hora de Perú · ahora son las ${esc(PGM.ampm(now))}</span></div>`+
    (ov?`<p class="live-ag-ov">🔴 Especial en vivo: <b>${esc(ov.e)} ${esc(ov.titulo)}</b> hasta las ${esc(PGM.ampm(ov.end))}. Después vuelve la programación.</p>`:'')+
    `<ol class="live-ag-list">${rows.map(r=>`<li class="${r.on?'on':''}${r.past?' past':''}"><time>${esc(PGM.ampm(r.st))}</time><span><b>${esc(r.e)} ${esc(r.t)}</b>${r.on&&!ov?' <em>AHORA</em>':''}<small>${esc(r.d)}</small></span></li>`).join('')}</ol>`;
  box.hidden=!pageOn||!pay?.isCreator?.();   // el público ve lo que sigue solo en la cinta del en vivo
}
setInterval(()=>{if(pageOn)renderAgenda();},30000);
window.addEventListener('aldea:access',()=>{if(pageOn)renderAgenda();});

/* ---------- Arranque ---------- */
buildChannel();buildCreator();liveBanner();
if(panel)renderQueue();
window.addEventListener('aldea:navigate',e=>{const page=e.detail.page;pageOn=page==='en-vivo';if(!root)return;if(pageOn)vwStart();else vwStop();renderAgenda();if(pageOn){setFmt(fmt);if(mundoOnly()&&!goMode)goMode='programa';applyGo();}else{stopChannel();const f=$('#live-h-frame');if(f){f.removeAttribute('src');f.src='about:blank';}if(vShow)setShow(null);}mundoNote();});
})();
