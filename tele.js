/* 📺 CUBAS TV para TV box y televisores antiguos (tele.html). Escrito a propósito en JavaScript antiguo: sin ?. ni flechas ni async,
   para que funcione desde Chrome 51. No uses funciones modernas aquí.
   - Sigue la misma programación del canal (programacion.js + tabla transmision), la misma ruta de Santa (entrega-de-regalos/ruta.json) y la hora de Perú.
   - Durante la Entrega de regalos: previa, pista, película de salida, mapa con Santa y videos, llegada y festejo.
   - 📻 Cuando la consola está al aire (y con el destino «TV» marcado), su audio reemplaza la música; la pantalla sigue con su programa.
   - En los demás programas: el canal completo (en-vivo-tele.html: quiz, cuentos, música, radio…) dentro de un marco, con las fotos detrás.
     Si el navegador no puede (anterior a Chrome 64) o se elige «Versión ligera»: paisajes con música y el nombre del programa. */
(function(){
'use strict';
function $(i){return document.getElementById(i);}
function pon(i,t){var e=$(i);if(e.textContent!==t)e.textContent=t;}
function dos(n){return(n<10?'0':'')+n;}
function clase(c,on){if(on)document.body.classList.add(c);else document.body.classList.remove(c);}
function mil(n){return String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g,' ');}

/* ---------- Reloj (?hora=2026-12-24T04:10 para probar, en hora de Perú) ---------- */
window.CUBAS_TELE=true;
var DESF=0,horaOK=0,mh=/[?&]hora=(\d{4})-(\d\d)-(\d\d)T(\d\d)(?::|%3A)(\d\d)(?:(?::|%3A)(\d\d))?/i.exec(location.search);
if(mh)DESF=Date.UTC(+mh[1],mh[2]-1,+mh[3],+mh[4]+5,+mh[5],+(mh[6]||0))-Date.now();
function ahora(){return Date.now()+DESF;}
/* Muchos TV box tienen la hora mal puesta: se corrige con la del servidor */
setTimeout(function(){horaOK=1;},mh?0:6000);
if(!mh)try{var xh=new XMLHttpRequest(),x0=Date.now();xh.open('HEAD','tele.html?t='+x0,true);
  xh.onload=function(){var f=Date.parse(xh.getResponseHeader('Date')||'');if(f){var d=f+500-(x0+Date.now())/2;if(Math.abs(d)>5000)window.TELE_DESF=DESF=d;}horaOK=1;};xh.send();}catch(e){}

/* ---------- Programación ---------- */
var P=window.ALDEA_PROGRAMA,fila=null,SB=window.ALDEA_SUPABASE||{};
function leeFila(){if(!SB.url)return;var x=new XMLHttpRequest();
  x.open('GET',SB.url+'/rest/v1/transmision?id=eq.1&select=*',true);x.setRequestHeader('apikey',SB.anonKey);
  x.onload=function(){if(x.status===200)try{fila=JSON.parse(x.responseText)[0]||fila;}catch(e){}};x.send();}
leeFila();setInterval(leeFila,10000);   // seguido, para que la radio de la consola entre y salga a tiempo
function toca(){var t=ahora(),o=null,r;try{o=fila&&P.override(fila,t);}catch(e){}
  try{r=P.resolve(fila&&fila.programa,t);}catch(e){r=P.resolve(null,t);}
  return{modo:o?o.modo:r.now.modo,titulo:o?o.titulo:r.now.titulo,sigue:o?null:r.next,epoca:r.epoca};}

/* ---------- Un solo video a la vez (los TV box no pueden con dos) ---------- */
/* Por defecto, VIDEOS. Modo FOTOS (se elige en el menú, para equipos que dejan el video en negro o van lentos): las mismas
   escenas en imágenes (tele/fotos/, se sacan con herramientas/tele_fotos.sh). Detrás del canal completo siempre hay fotos, mientras carga su video.
   Los dos comparten la misma lista de escenas. */
var FOTOS=false,F=[$('f0'),$('f1')],fI=0,fT=0,fAct='',fGen=0;
try{if(localStorage.getItem('tele-fotos')==='1')FOTOS=true;}catch(e){}
function conFotos(){return FOTOS||enCanal;}
function foto(n){return'tele/fotos/'+n+'.jpg';}
function nombre(v){return v.split('/').pop().replace(/\.mp4$/,'').replace(/-[hv]$/,'');}
function muestra(src){if(fAct===src)return;fAct=src;fT=Date.now();var g=++fGen,e=F[1-fI];e.className='foto';
  e.onload=function(){if(g!==fGen||!vLista)return;e.className='foto si';F[fI].className='foto';fI=1-fI;clase('p',true);};
  e.onerror=function(){if(g===fGen)fT=0;};e.src=src;}
function pelicula(){return vClave==='salida'||vClave==='llegada';}
function pasaFoto(){if(!conFotos()||!vLista||pelicula()||Date.now()-fT<(vFin?14000:10000))return;
  if(vFin){sigueV();return;}vI++;muestra(foto(nombre(vLista[vI%vLista.length])));}
setInterval(pasaFoto,500);
var V=$('video'),vLista=null,vClave='',vI=0,vVisto=0,vPos=-1,vFallas=0,vFin=null;
function pide(){var p;try{p=V.play();}catch(e){}if(p&&p['catch'])p['catch'](function(){});}
function carga(){if(!vLista)return;if(conFotos()){fT=Date.now();if(!pelicula())muestra(foto(nombre(vLista[vI%vLista.length])));return;}clase('v',false);if(vLista.length>1)muestra(foto(nombre(vLista[vI%vLista.length])));V.src=vLista[vI%vLista.length];V.loop=vLista.length===1&&!vFin;V.load();pide();vVisto=Date.now();vPos=-1;}
function sigueV(){if(!vLista)return;if(vFin){var f=vFin;vFin=null;quita();f();return;}vI++;carga();}
function videos(clave,lista,alFin){if(vClave===clave)return;vClave=clave;vLista=lista;vI=lista.length>1&&!alFin?Math.floor(Math.random()*lista.length):0;vFin=alFin||null;vFallas=0;carga();}
function quita(){if(!vClave)return;vClave='';vLista=null;vFin=null;V.pause();V.removeAttribute('src');V.load();clase('v',false);clase('p',false);fAct='';fGen++;}
V.addEventListener('ended',sigueV);
V.addEventListener('playing',function(){clase('v',!!vLista);});
V.addEventListener('timeupdate',function(){if(vLista&&!V.loop&&V.duration>4&&V.duration-V.currentTime<1.3&&!pelicula())clase('v',false);   // el final se desvanece
  if(V.currentTime!==vPos){vPos=V.currentTime;vVisto=Date.now();vFallas=0;}});
/* Si un video se traba o falla, pasa al siguiente (con pausas cada vez más largas) */
setInterval(function(){if(!vLista||conFotos())return;if(V.paused&&!V.ended)pide();
  if(Date.now()-vVisto>(V.error?1500:15000)*(1+Math.min(vFallas,8))){vFallas++;sigueV();}},1000);
function sincro(seg){if(FOTOS){muestra(foto(vClave+'-'+dos(Math.max(0,Math.min(vClave==='salida'?33:7,Math.floor(seg/4))))));return;}if(V.readyState>=1&&!V.seeking&&Math.abs(V.currentTime-seg)>2&&(!sincro.t||Date.now()-sincro.t>8000)){sincro.t=Date.now();try{V.currentTime=seg+.3;}catch(e){}}}

/* ---------- Música ---------- */
/* Menú: sale al entrar y cada vez que se presiona OK. La descarga (tele.apk, android-tv/compilar.sh) no sale dentro de la app.
   No se mira si el equipo es Android: muchos TV box dicen ser una computadora. */
var APP=/CubasTVApp/.test(navigator.userAgent),menuT=0,sonando=false;
if(APP)$('baja').style.display='none';
function menu(on){$('inicio').hidden=!on;clearTimeout(menuT);
  if(on){pon('ok',sonando?'Seguir viendo':'Presiona OK para activar el sonido');$('ayudas').hidden=true;$('mas').hidden=false;consola();pon('modo',FOTOS?'Volver a los videos':'El video sale negro: usar imágenes');pon('cual',LIGERA?'Volver al canal completo':'Se traba: usar modo ligero');$('cual').style.display=puedeCanal?'':'none';$('ok').focus();if(sonando)menuT=setTimeout(function(){menu(false);},15000);}
  else if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();}
function pasaA(fotos){FOTOS=fotos;if(enCanal){canalOff();setTimeout(paso,50);}var c=vClave;quita();if(/^clip/.test(c))ultClip=-1;try{localStorage.setItem('tele-fotos',fotos?'1':'0');}catch(e){}}
$('mas').addEventListener('click',function(e){e.stopPropagation();$('ayudas').hidden=false;$('mas').hidden=true;$('modo').focus();});
$('modo').addEventListener('click',function(e){e.stopPropagation();pasaA(!FOTOS);activa();});
$('baja').addEventListener('click',function(e){e.stopPropagation();aviso('Descargando… Cuando termine, ábrela y elige «Instalar».',15000);});
$('ok').addEventListener('click',function(e){e.stopPropagation();activa();});
var A=new Audio(),mLista=null,mClave='',mI=0,vol=.7,mFallas=0;
try{var g=parseFloat(localStorage.getItem('tele-volumen'));if(g>=0&&g<=1)vol=g;}catch(e){}
function suena(){if(RD||enCanal||!mLista||!mLista.length)return;var t=mLista[mI%mLista.length];A.src=t.src;A.volume=Math.min(1,vol*(t.gain||1));pon('suena','Suena: '+t.title);tocaA();}
function yaSuena(){if(!sonando){sonando=true;if(!$('inicio').hidden)menu(true);}}
function faltaOK(){sonando=false;if($('inicio').hidden)menu(true);}
function tocaA(){if(enCanal){dile({cmd:'sound'});return;}
  if(RD){if(A.paused||!A.src&&!A.srcObject)RD.toca();return;}
  var p;try{p=A.play();}catch(e){}if(p&&p.then)p.then(yaSuena,function(e){if(e&&e.name==='NotAllowedError')faltaOK();});}
function musica(clave,lista){if(mClave===clave||!lista||!lista.length)return;mClave=clave;mLista=lista;mI=clave==='salida'&&ahora()/1000<T0+60?0:Math.floor(Math.random()*lista.length);suena();}
A.addEventListener('ended',function(){if(RD)return;mFallas=0;mI++;suena();});
A.addEventListener('error',function(){if(!RD&&++mFallas<30)setTimeout(function(){mI++;suena();},2000);});
/* ---------- Canal completo ---------- */
var CF=$('canalito'),enCanal=false,canalT=0,canalOK=false,puedeCanal=false,LIGERA=false;
try{new RegExp('(?<=a)\\p{L}','u');puedeCanal=!mh||/[?&]canal=1/.test(location.search);}catch(e){}
try{LIGERA=localStorage.getItem('tele-ligera')==='1';}catch(e){}
function dile(o){try{CF.contentWindow.postMessage(o,'*');}catch(e){}}
function canalOn(){if(enCanal)return;quita();enCanal=true;canalOK=false;canalT=Date.now();if(RD)radioFin(true);A.pause();mClave='';clase('k',true);clase('c',false);
  CF.src='en-vivo-tele.html?ver=1&obs=1&modo=programa'+(FOTOS?'&fotos=1':'');CF.hidden=false;}
function canalOff(){if(!enCanal)return;quita();enCanal=false;CF.hidden=true;CF.src='about:blank';clase('k',false);}
/* ¿Arrancó? El canal ajusta su escenario (--s) al cargar. Si en 60 s no lo hizo, se pasa a la versión ligera.
   Aquí también se mira si ya suena, para cambiar el texto del menú. */
setInterval(function(){if(!enCanal)return;var d=null,e;try{d=CF.contentDocument;}catch(x){}
  e=d&&d.getElementById('yt-stage');
  if(!canalOK){if(e&&e.style.getPropertyValue('--s')){canalOK=true;if(pulso||APP||sonando)dile({cmd:'sound'});}
    else if(Date.now()-canalT>60000){puedeCanal=false;canalOff();aviso('Versión ligera',4000);}return;}
  e=d&&d.querySelector('.yr-play');if(e&&!e.hidden&&(pulso||APP)&&Date.now()-radT>4000){radT=Date.now();e.click();}   // 📻 la radio entra sola: en la tele no hay cómo tocar su botón
  e=d&&d.getElementById('yt-tap');if(e){e.parentNode.removeChild(e);faltaOK();}
  else if(d&&d.getElementById('yt-start').hidden)yaSuena();},1000);
var pulso=false,radT=0;
$('cual').addEventListener('click',function(e){e.stopPropagation();LIGERA=!LIGERA;try{localStorage.setItem('tele-ligera',LIGERA?'1':'0');}catch(x){}if(LIGERA)canalOff();activa();paso();});

/* Pantalla completa solo con fotos: con video, algunos TV box la dejan en negro */
function activa(){pulso=true;menu(false);tocaA();var d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(!APP&&FOTOS&&f&&!document.fullscreenElement&&!document.webkitFullscreenElement)try{var p=f.call(d);if(p&&p['catch'])p['catch'](function(){});}catch(e){}}
document.addEventListener('click',function(){menu($('inicio').hidden);});
var avT=0;function aviso(t,ms){pon('aviso',t);clearTimeout(avT);avT=setTimeout(function(){pon('aviso','');},ms||2500);}
document.addEventListener('keydown',function(e){var k=e.keyCode;
  if(!$('inicio').hidden){
    if(k>=37&&k<=40){var L=['ok','baja','mas','modo','cual'].filter(function(n){return $(n).offsetWidth>0;}).map($),i=L.indexOf(document.activeElement);L[(i+(k===38||k===37?-1:1)+L.length)%L.length].focus();e.preventDefault();if(sonando){clearTimeout(menuT);menuT=setTimeout(function(){menu(false);},15000);}}
    else if((k===13||k===23)&&!$('inicio').contains(document.activeElement)){e.preventDefault();$('ok').click();}
    return;}
  if(k===38||k===40){vol=Math.max(0,Math.min(1,Math.round((vol+(k===38?.1:-.1))*10)/10));try{localStorage.setItem('tele-volumen',vol);}catch(x){}
    var t=mLista&&mLista[mI%mLista.length];if(enCanal)dile({cmd:'musicvol',v:vol*100});A.volume=RD?vol:Math.min(1,vol*(t&&t.gain||1));aviso('Volumen '+Math.round(vol*100)+' %');e.preventDefault();}
  else if(k===13||k===23||k===32){menu(true);e.preventDefault();}});

/* Renglón del menú: dice si la consola está llegando a esta tele y, si no, por qué */
var radMal=0,radLig=false;
function marco(){try{return CF.contentDocument;}catch(e){return null;}}
function consola(){var r=fila,d=radioDato(),t,m,e;
  if(!r)t='sin conexión con el canal';
  else if(d){if(enCanal){e=marco();e=e&&e.querySelector('#yt-radio .yr-msg');m=e?e.textContent:'conectando…';}else m=!RD?'conectando…':A.paused||!A.currentTime?'conectando…':'';
    t=m||'sonando · '+d.p;}
  else{e=null;try{e=JSON.parse(r.radio_titulo);}catch(x){}
    t=r.radio_sesion&&r.radio_hasta&&Date.parse(r.radio_hasta)>ahora()&&e&&e.t===false?'transmite solo a Music (falta marcar la TV en la consola)':'no está transmitiendo';}
  pon('consola','Consola: '+t+' · Versión '+VER);}
setInterval(function(){if(!$('inicio').hidden)consola();
  /* Si el canal completo no logra sonar la radio en 35 s, sigue la versión ligera hasta que la radio termine */
  var d=radioDato();if(!d){radMal=0;radLig=false;return;}
  if(!enCanal||!canalOK||d.f===2||!(pulso||APP)){radMal=0;return;}
  var e=marco();e=e&&e.querySelector('#yt-radio .yr-msg');if(e&&!e.textContent)radMal=0;else if(++radMal>=35){radMal=0;radLig=true;}},1000);

/* ---------- 📻 Radio de la consola ----------
   Usa el mismo reproductor que la música (A), que ya tiene permiso de sonar. Dos caminos, igual que el canal:
   transmisión continua (/api/radio/flujo) o, si la consola no la ofrece, conexión directa (/api/radio/escuchar). */
var RD=null,sinFlujo=0,espera2=0;
function radioDato(){var r=fila,o=null;if(mh||!r||!r.radio_sesion||!r.radio_hasta||Date.parse(r.radio_hasta)+10000<ahora())return null;
  try{o=JSON.parse(r.radio_titulo);}catch(e){}if(!o||typeof o!=='object')o={c:r.radio_titulo};
  if(o.t===false)return null;   // la consola transmite solo a CUBASTV Music
  return{s:r.radio_sesion,f:r.radio_video||Date.now()<sinFlujo?0:+o.f||0,c:String(o.c||'').slice(0,80),p:String(o.p||'').slice(0,60)||'Radio CUBAS TV',l:String(o.l||'').slice(0,40)};}
function radio(){
  var d=radioDato();if(!d){espera2=0;if(RD)radioFin();return;}
  if(d.f===2&&!RD){espera2=espera2||Date.now();if(Date.now()-espera2<28000)return;}   // la consola recién empieza: espera a que esté lista
  espera2=0;
  if(RD&&(RD.flujo?d.f!==0:RD.s===d.s&&d.f!==1)){RD.d=d;if(toca().modo==='regalos')pon('suena','En vivo: '+(d.c||d.p));return;}
  if(RD)radioFin(true);
  A.pause();A.removeAttribute('src');A.volume=vol;RD={d:d,s:d.s,flujo:d.f===1};
  var q=RD.flujo?porFlujo(RD):directa(RD);RD.toca=q.toca;RD.para=q.para;RD.toca();}
function radioFin(sigue){var q=RD;RD=null;q.para();A.pause();try{A.srcObject=null;}catch(e){}A.removeAttribute('src');A.load();if(!sigue)suena();}
function porFlujo(q){var mal=0;
  function estado(x){if(RD!==q)return;if(x==='suena'){mal=0;yaSuena();}else if(x==='toca')faltaOK();
    else if(x==='espera'&&++mal>=6){sinFlujo=Date.now()+300000;}}
  var F=window.RADIO_FLUJO?window.RADIO_FLUJO.oyente(A,{estado:estado}):sencillo(estado);
  return{toca:function(){F.tocar();},para:function(){F.parar();}};}
/* Navegadores antiguos: el reproductor recibe la transmisión como cualquier radio por internet y, si se corta, sigue donde iba */
function sencillo(estado){var k='',base=0,on=false,t1=0,ult=0,cuando=0,tr=0,cada=0;
  function ponlo(sigue){clearTimeout(t1);var t=sigue&&k?base+(A.currentTime||0):0;if(!t)k=Math.random().toString(36).slice(2,12)+'r0';base=t;ult=0;cuando=Date.now();
    A.src='/api/radio/flujo?k='+k+'&t='+t.toFixed(3);var p;try{p=A.play();}catch(e){}
    if(p&&p.then)p.then(function(){if(on)estado('suena');},function(e){if(on&&e&&e.name==='NotAllowedError')estado('toca');});}
  function otra(){if(!on)return;clearTimeout(t1);estado('espera');t1=setTimeout(function(){if(on)ponlo(true);},Math.min(10000,tr++?1200*tr:150));}
  function err(){if(on&&A.error)otra();}
  return{tocar:function(){if(!on){on=true;A.addEventListener('error',err);A.addEventListener('ended',otra);
      cada=setInterval(function(){if(A.currentTime!==ult){ult=A.currentTime;cuando=Date.now();if(ult>5)tr=0;}else if(!A.paused&&Date.now()-cuando>9000)otra();},1000);}ponlo(false);},
    parar:function(){on=false;clearTimeout(t1);clearInterval(cada);A.removeEventListener('error',err);A.removeEventListener('ended',otra);}};}
function directa(q){var pc=null,t1=0,tr=0,vivo=true;
  function api(u,b,ok){var x=new XMLHttpRequest();x.open('POST',u);x.setRequestHeader('Content-Type','application/json');x.onerror=otra;
    x.onload=function(){var v=null;try{v=JSON.parse(x.responseText);}catch(e){}if(x.status===200&&v)ok(v);else otra();};x.send(JSON.stringify(b));}
  function otra(){if(!vivo)return;clearTimeout(t1);t1=setTimeout(une,Math.min(20000,3000*(++tr)));}
  function pide2(){var p;try{p=A.play();}catch(e){}if(p&&p.then)p.then(function(){if(vivo){tr=0;yaSuena();}},function(e){if(vivo&&e&&e.name==='NotAllowedError')faltaOK();});}
  function llega(s){if(!vivo||A.srcObject===s)return;A.srcObject=s;pide2();}
  function une(){if(!vivo||!window.RTCPeerConnection)return;if(pc)try{pc.close();}catch(e){}
    var c=pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'});
    if('ontrack' in c)c.ontrack=function(e){llega(e.streams[0]||new MediaStream([e.track]));};else c.onaddstream=function(e){llega(e.stream);};
    c.oniceconnectionstatechange=function(){if(pc===c&&(c.iceConnectionState==='failed'||c.iceConnectionState==='disconnected'))otra();else if(pc===c&&c.iceConnectionState==='connected')clearTimeout(t1);};
    api('/api/radio/escuchar',{sesion:q.s},function(o){if(pc!==c||!vivo)return;
      c.setRemoteDescription(new RTCSessionDescription({type:'offer',sdp:o.sdp})).then(function(){return c.createAnswer();}).then(function(r){return c.setLocalDescription(r);})
        .then(function(){api('/api/radio/responder',{sesion:o.sesion,firma:o.firma,sdp:c.localDescription.sdp},function(){});})['catch'](otra);});}
  return{toca:function(){if(A.srcObject)pide2();else if(!pc)une();},para:function(){vivo=false;clearTimeout(t1);if(pc)try{pc.close();}catch(e){}}};}

/* ---------- Ruta de Santa ---------- */
var R=null,W=[],CUM=[],T0=1798104600,FIN=93600,TOT=0,pide1=false;
function ruta(){if(pide1)return;pide1=true;var x=new XMLHttpRequest();x.open('GET','entrega-de-regalos/ruta.json',true);
  x.onerror=function(){setTimeout(function(){pide1=false;},5000);};
  x.onload=function(){if(x.status!==200)return x.onerror();var D=JSON.parse(x.responseText),n={},i,p;T0=D.start;FIN=D.end;
    W=[{n:'Polo Norte',c:-1,la:84,lo:-157,t:T0}];
    for(i=0;i<D.places.length;i++){p=D.places[i];n[p[1]]=(n[p[1]]||0)+1;W.push({n:p[0],c:p[1],la:p[2],lo:p[3],t:T0+p[4]});}
    W.push({n:'Polo Norte',c:-1,la:84,lo:-157,t:T0+FIN});CUM=[0];
    for(i=1;i<W.length;i++)CUM[i]=CUM[i-1]+(W[i].c<0?0:D.countries[W[i].c][3]/n[W[i].c]);
    TOT=CUM[W.length-1];R=D;};
  x.send();}
function indice(t){var a=0,b=W.length-1,r=0,m;while(a<=b){m=(a+b)>>1;if(W[m].t<=t){r=m;a=m+1;}else b=m-1;}return r;}
function suave(u){u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);}
function falta(s){s=Math.max(0,Math.ceil(s));var h=Math.floor(s/3600),m=Math.floor(s%3600/60);return(h?h+' h ':'')+(h||m?m+' min ':'')+dos(s%60)+' s';}
function reloj(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+dos(s%60);}
function pais(c){return R.countries[c][0].replace(/\s*\(.*\)/,'');}

/* ---------- Mapa ---------- */
var M=$('mapa'),X=M.getContext('2d'),MI=new Image(),TI=new Image(),cam=null,dir=1,mapaOn=false;
MI.src='tele/mapa.jpg';TI.src='tele/trineo.png';
function vuelta(d){return((d+540)%360+360)%360-180;}
function lienzo(){var v=vert();M.width=v?720:1280;M.height=v?1280:720;}
lienzo();window.addEventListener('resize',lienzo);
function dibuja(){
  if(!mapaOn||!R)return;
  var t=ahora()/1000,k=indice(t),a=W[k],b=W[Math.min(k+1,W.length-1)],lejos=a.c!==b.c,g=b.t-a.t,u=g>0?suave((t-a.t)/g):1,dl=vuelta(b.lo-a.lo);
  var la=a.la+(b.la-a.la)*u,lo=a.lo+dl*u,w=M.width,h=M.height,i;
  if(Math.abs(dl)>.05)dir=dl>0?1:-1;
  var Z=lejos&&g>25?2.6:5;   // ancho del mundo, en pantallas
  if(!cam)cam={la:la,lo:lo,z:Z};
  cam.z+=(Z-cam.z)*.02;cam.la+=(la-cam.la)*.08;cam.lo+=vuelta(lo-cam.lo)*.08;
  var pw=Math.max(w,h*.9)*cam.z,ph=pw/2,x0=(cam.lo+180)/360*pw-w/2,y0=Math.max(0,Math.min(ph-h,(90-cam.la)/180*ph-h*.44));
  X.fillStyle='#050b1e';X.fillRect(0,0,w,h);
  if(MI.width){var e=MI.width/pw,ox=((x0%pw)+pw)%pw,an=Math.min(w,pw-ox);
    X.drawImage(MI,ox*e,y0*e,an*e,h*e,0,0,an,h);if(an<w)X.drawImage(MI,0,y0*e,(w-an)*e,h*e,an,0,w-an,h);}
  function xy(p,q){return[w/2+vuelta(q-cam.lo)/360*pw,(90-p)/180*ph-y0];}
  /* luces de las últimas entregas */
  X.fillStyle='rgba(255,215,110,.9)';
  for(i=Math.max(1,k-250);i<=k;i++)if(W[i].c>=0){var q=xy(W[i].la,W[i].lo);if(q[0]>0&&q[0]<w&&q[1]>0&&q[1]<h)X.fillRect(q[0]-2,q[1]-2,4,4);}
  var s=xy(la,lo),o=xy(b.la,b.lo);
  if(b.c>=0){X.strokeStyle='#ffcf6b';X.lineWidth=3;X.beginPath();X.arc(o[0],o[1],10+6*Math.sin(t*4),0,7);X.stroke();}
  if(TI.width){var an2=260,al=an2*TI.height/TI.width;X.save();X.translate(s[0],s[1]-al*.45+5*Math.sin(t*1.7));if(dir>0)X.scale(-1,1);X.drawImage(TI,-an2/2,-al/2,an2,al);X.restore();}
}
setInterval(dibuja,50);

/* ---------- Videos ---------- */
var LD=window.ALDEA_LIVE||window.ALDEA_EN_VIVO||{};
function vert(){return innerHeight>innerWidth;}
function rutas(l){return(l||[]).map(function(v){return vert()&&v.srcV||v.src;}).filter(Boolean);}
var LAP=[4,9,3,12,15,10,2,29,5,8,11,7,13,6].map(function(n){return'assets/en-vivo/laponia/laponia-'+dos(n)+(vert()?'-v':'-h')+'.mp4';});
var PAIS={pe:['pe-1','pe-2'],ec:['ec-1'],pa:['pa-1','pa-2'],co:['co-1','co-2'],ve:['ve-2','ve-1'],ar:['iguazu','ar-2'],br:['br-3','iguazu','br-4','br-2'],bo:['bo-1'],mx:['mx-1','mx-2','mx-3','mx-5','mx-4'],es:['es-1']};
function tri(n){return['entrega-de-regalos/trineo/'+n+(vert()?'-v':'-h')+'.mp4'];}
var ultClip=-1,festK=-1;

function regalos(t){
  ruta();
  var r=T0-t,k,a,b,c;
  musica(r>300?'previa':'salida',window.ALDEA_REGALOS_MUSICA);
  clase('c',r>-16&&r<=1800);
  if(r>1800){mapaOn=false;videos('lap',LAP);pon('ceja','24 de diciembre');pon('titulo','Entrega de regalos');pon('detalle','Santa despega a las 4:30 am, hora de Perú');bandera(-1);return;}
  if(r>-16){mapaOn=false;bandera(-1);pon('cuB',r>0?reloj(r):'¡Santa despega!');
    if(r>300){videos('lap',LAP);pon('cuA','Paisajes de Laponia · Prueba de sonido');pon('cuC','Santa despega a las 4:30 am, hora de Perú');}
    else if(r>120){videos('pista',vert()?['entrega-de-regalos/trineo/pista.mp4']:tri('pista'));pon('cuA','La pista está lista');pon('cuC','Santa despega a las 4:30 am, hora de Perú');}
    else{videos('salida',tri('salida'),function(){});sincro(120-r);pon('cuA',r>0?'Santa se prepara para despegar':'Comienza el gran viaje');pon('cuC','Primera parada: Kiribati');}
    return;}
  if(!R)return;
  var q=t-T0-FIN;
  if(q>=0){mapaOn=false;bandera(-1);videos('lap',LAP);pon('regalos',mil(TOT)+' regalos');
    pon('ceja',q<24?'¡Misión cumplida!':q<54?'¡Feliz Navidad para todos!':'¡Hasta la próxima Navidad!');pon('titulo','¡Feliz Navidad!');pon('detalle',q<24?mil(TOT)+' regalos en 195 países':'Con cariño, Santa y toda la Aldea');return;}
  mapaOn=true;k=indice(t);a=W[k];b=W[k+1];
  c=a.c===b.c?a:b;
  pon('regalos',mil(k?CUM[k-1]+(CUM[k]-CUM[k-1])*Math.min(1,(t-a.t)/Math.max(1,Math.min(b.t-a.t,20))):0)+' regalos entregados');
  if(c.c<0){bandera(-1);pon('ceja','Santa vuelve a casa');pon('titulo','Polo Norte');pon('detalle','Llega en '+falta(b.t-t));
    if(q>-30.5){videos('llegada',tri('llegada'),function(){});sincro(30.5+q);}else if(vClave==='llegada')quita();return;}
  bandera(c.c);
  if(a.c===b.c){
    var i=k;while(i>1&&W[i-1].c===a.c)i--;
    var fiesta=t-W[i].t<15;
    pon('ceja',fiesta?'¡Feliz Navidad!':'Santa está en');pon('titulo',pais(a.c));pon('detalle',fiesta?a.n:'Ahora: '+a.n+' · Sigue: '+b.n);
    clip(R.countries[a.c][1],t-W[i].t,finPais(k)-t,true);
  }else{pon('ceja',k?'Santa vuela hacia':'Santa despegó y vuela hacia');pon('titulo',pais(b.c));pon('detalle','Llega a '+b.n+' en '+falta(b.t-t));
    clip('',t-a.t,b.t-t,false);}
}
function finPais(k){var c=W[k].c;while(W[k].c===c)k++;return W[k].t;}
/* Cada 80 s, un video: el paisaje del país o Santa en pleno vuelo. Siempre vuelve al mapa antes de llegar. */
function clip(iso,pasa,queda,dentro){
  if(vClave==='lap'||vClave==='salida'||vClave==='pista')quita();
  if(vClave){if(queda<6)quita();return;}
  var n=Math.floor((pasa-20)/80),u=pasa-20-n*80,L=dentro?PAIS[iso]:rutas((LD.nochebuena||{}).videos),id;
  if(pasa<20||u>3||queda<28||!L||!L.length)return;
  id=iso+n+'|'+Math.floor(ahora()/60000);if(ultClip===id)return;ultClip=id;
  var f=L[(n+Math.floor(ahora()/8e4))%L.length];if(dentro)f='entrega-de-regalos/paisajes/'+f+'.mp4';
  videos('clip'+id,[f],function(){});
}
var bn=-2;function bandera(c){if(bn===c)return;bn=c;var e=$('bandera');clase('f',c>=0);if(c>=0){e.src='entrega-de-regalos/banderas/'+R.countries[c][1]+'.svg';e.style.display='block';}else e.style.display='none';}

/* ---------- El resto de la programación ---------- */
function fondo(x){var N=window.CUBASTV_ANUAL||{};
  if(x.epoca==='anual')videos('anual',rutas(N.videos));else if(x.modo==='nochebuena')videos('noche',rutas((LD.nochebuena||{}).videos));else videos('lap',LAP);}
function canal(x){
  mapaOn=false;bandera(-1);clase('c',false);pon('regalos','');
  var nav=x.epoca!=='anual',N=window.CUBASTV_ANUAL||{};
  fondo(x);
  if(nav)musica('laponia',LD.laponiaMusica);
  else musica('anual',N.musica);
  pon('canal',nav?'La aldea mágica':'CUBAS TV');
  if(RD){pon('ceja','📻 En vivo');pon('titulo',RD.d.p);pon('detalle',(RD.d.l?'Con '+RD.d.l:'')+(RD.d.c?(RD.d.l?' · ':'')+RD.d.c:''));pon('suena','');return;}
  pon('ceja','Ahora en el canal');pon('titulo',x.titulo);pon('detalle',x.sigue?'A las '+P.ampm(x.sigue.start)+': '+x.sigue.titulo:'');
}
/* Si el creador conduce en vivo desde YouTube, se ve su video */
var ytId='';
function youtube(){
  var id='';if(fila&&fila.conduce_hasta&&Date.parse(fila.conduce_hasta)>ahora()){var m=/(?:[?&]v=|youtu\.be\/|\/live\/|\/embed\/|^)([\w-]{11})(?:$|[?&#\/])/.exec(String(fila.conduce_video||'').trim());if(m)id=m[1];}
  if(id!==ytId){ytId=id;var f=$('yt');if(f)f.parentNode.removeChild(f);
    if(id){f=document.createElement('iframe');f.id='yt';f.setAttribute('allow','autoplay; encrypted-media');f.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1&rel=0';document.body.appendChild(f);A.pause();quita();}
    else tocaA();}
  return!!id;
}
function paso(){
  try{
    var t=ahora(),L=P.lima(t),h=Math.floor(L.min/60);pon('hora',(h%12||12)+':'+dos(L.min%60)+(h<12?' am':' pm')+' · Perú');
    var x=toca(),C=puedeCanal&&!LIGERA&&!radLig&&x.modo!=='regalos';if(C&&!horaOK)return;   // primero la hora correcta
    if(C)canalOn();else canalOff();
    if(C){mapaOn=false;bandera(-1);fondo(x);return;}
    if(youtube()){mapaOn=false;if(RD)radioFin(true);return;}
    radio();
    if(x.modo==='regalos'){pon('canal','La aldea mágica');regalos(t/1000);}else canal(x);
  }catch(e){if(window.console)console.error('tele',e&&e.stack||e);}
}
menu(true);paso();setInterval(paso,250);

/* Se actualiza sola: cada 3 minutos mira si tele.html ya carga otra versión de tele.js y, si es así, se recarga con una
   dirección nueva (?act=N), para que la tele no use la copia guardada. */
var VER=0;(function(){var l=document.getElementsByTagName('script'),i,m;for(i=0;i<l.length;i++){m=/tele\.js\?v=(\d+)/.exec(l[i].src);if(m)VER=+m[1];}pon('version','Versión '+VER);})();
function nueva(){var x=new XMLHttpRequest();x.open('GET',location.pathname+'?t='+Date.now());
  x.onload=function(){var m=x.status===200&&/tele\.js\?v=(\d+)/.exec(x.responseText);
    if(m&&+m[1]>VER&&location.search.indexOf('act='+m[1])<0)location.replace(location.pathname+'?act='+m[1]+(APP?'&app=1':''));};
  x.send();}
setInterval(nueva,180000);nueva();
/* Para no quedarse con una versión vieja ni llenar la memoria del aparato: se recarga sola una vez al día, a las 6:45 am */
setInterval(function(){var L=P.lima(ahora());if(L.min===405&&performance.now()>36e5)location.reload();},30000);
})();
