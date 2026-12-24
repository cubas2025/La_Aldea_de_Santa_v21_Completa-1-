/* 📺 CUBAS TV para TV box y televisores antiguos (tele.html). Escrito a propósito en JavaScript antiguo: sin ?. ni flechas ni async,
   para que funcione desde Chrome 51. No uses funciones modernas aquí.
   - Sigue la misma programación del canal (programacion.js + tabla transmision), la misma ruta de Santa (entrega-de-regalos/ruta.json) y la hora de Perú.
   - Durante la Entrega de regalos: previa, pista, película de salida, mapa con Santa y videos, llegada y festejo.
   - En los demás programas: paisajes con música y el nombre del programa (los cuentos y quiz con voz necesitan la versión completa). */
(function(){
'use strict';
function $(i){return document.getElementById(i);}
function pon(i,t){var e=$(i);if(e.textContent!==t)e.textContent=t;}
function dos(n){return(n<10?'0':'')+n;}
function clase(c,on){if(on)document.body.classList.add(c);else document.body.classList.remove(c);}
function mil(n){return String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g,' ');}

/* ---------- Reloj (?hora=2026-12-24T04:10 para probar, en hora de Perú) ---------- */
var DESF=0,mh=/[?&]hora=(\d{4})-(\d\d)-(\d\d)T(\d\d)(?::|%3A)(\d\d)(?:(?::|%3A)(\d\d))?/i.exec(location.search);
if(mh)DESF=Date.UTC(+mh[1],mh[2]-1,+mh[3],+mh[4]+5,+mh[5],+(mh[6]||0))-Date.now();
function ahora(){return Date.now()+DESF;}
/* Muchos TV box tienen la hora mal puesta: se corrige con la del servidor */
if(!mh)try{var xh=new XMLHttpRequest(),x0=Date.now();xh.open('HEAD','tele.html?t='+x0,true);
  xh.onload=function(){var f=Date.parse(xh.getResponseHeader('Date')||'');if(f){var d=f+500-(x0+Date.now())/2;if(Math.abs(d)>5000)DESF=d;}};xh.send();}catch(e){}

/* ---------- Programación ---------- */
var P=window.ALDEA_PROGRAMA,fila=null,SB=window.ALDEA_SUPABASE||{};
function leeFila(){if(!SB.url)return;var x=new XMLHttpRequest();
  x.open('GET',SB.url+'/rest/v1/transmision?id=eq.1&select=*',true);x.setRequestHeader('apikey',SB.anonKey);
  x.onload=function(){if(x.status===200)try{fila=JSON.parse(x.responseText)[0]||fila;}catch(e){}};x.send();}
leeFila();setInterval(leeFila,60000);
function toca(){var t=ahora(),o=null,r;try{o=fila&&P.override(fila,t);}catch(e){}
  try{r=P.resolve(fila&&fila.programa,t);}catch(e){r=P.resolve(null,t);}
  return{modo:o?o.modo:r.now.modo,titulo:o?o.titulo:r.now.titulo,sigue:o?null:r.next,epoca:r.epoca};}

/* ---------- Un solo video a la vez (los TV box no pueden con dos) ---------- */
/* Modo FOTOS (por defecto): las mismas escenas en imágenes (tele/fotos/, se sacan con herramientas/tele_fotos.sh).
   Modo VIDEOS: se elige en el menú; si en 20 s nadie confirma que se ve bien, vuelve solo a las fotos. */
var FOTOS=true,F=[$('f0'),$('f1')],fI=0,fT=0,fAct='',fGen=0;
try{if(localStorage.getItem('tele-videos')==='1')FOTOS=false;}catch(e){}
function foto(n){return'tele/fotos/'+n+'.jpg';}
function nombre(v){return v.split('/').pop().replace(/\.mp4$/,'').replace(/-[hv]$/,'');}
function muestra(src){if(fAct===src)return;fAct=src;fT=Date.now();var g=++fGen,e=F[1-fI];e.className='foto';
  e.onload=function(){if(g!==fGen||!vLista)return;e.className='foto si';F[fI].className='foto';fI=1-fI;clase('p',true);};
  e.onerror=function(){if(g===fGen)fT=0;};e.src=src;}
function pelicula(){return vClave==='salida'||vClave==='llegada';}
function pasaFoto(){if(!FOTOS||!vLista||pelicula()||Date.now()-fT<(vFin?14000:10000))return;
  if(vFin){sigueV();return;}vI++;muestra(foto(nombre(vLista[vI%vLista.length])));}
setInterval(pasaFoto,500);
var V=$('video'),vLista=null,vClave='',vI=0,vVisto=0,vPos=-1,vFallas=0,vFin=null;
function pide(){var p;try{p=V.play();}catch(e){}if(p&&p['catch'])p['catch'](function(){});}
function carga(){if(!vLista)return;if(FOTOS){fT=Date.now();if(!pelicula())muestra(foto(nombre(vLista[vI%vLista.length])));return;}V.src=vLista[vI%vLista.length];V.loop=vLista.length===1&&!vFin;V.load();pide();vVisto=Date.now();vPos=-1;}
function sigueV(){if(!vLista)return;if(vFin){var f=vFin;vFin=null;quita();f();return;}vI++;carga();}
function videos(clave,lista,alFin){if(vClave===clave)return;vClave=clave;vLista=lista;vI=lista.length>1&&!alFin?Math.floor(Math.random()*lista.length):0;vFin=alFin||null;vFallas=0;carga();}
function quita(){if(!vClave)return;vClave='';vLista=null;vFin=null;V.pause();V.removeAttribute('src');V.load();clase('v',false);clase('p',false);fAct='';fGen++;}
V.addEventListener('ended',sigueV);
V.addEventListener('playing',function(){clase('v',!!vLista);});
V.addEventListener('timeupdate',function(){if(V.currentTime!==vPos){vPos=V.currentTime;vVisto=Date.now();vFallas=0;}});
/* Si un video se traba o falla, pasa al siguiente (con pausas cada vez más largas) */
setInterval(function(){if(!vLista||FOTOS)return;if(V.paused&&!V.ended)pide();
  if(Date.now()-vVisto>(V.error?1500:15000)*(1+Math.min(vFallas,8))){vFallas++;sigueV();}},1000);
function sincro(seg){if(FOTOS){muestra(foto(vClave+'-'+dos(Math.max(0,Math.min(vClave==='salida'?33:7,Math.floor(seg/4))))));return;}if(V.readyState>=1&&!V.seeking&&Math.abs(V.currentTime-seg)>2&&(!sincro.t||Date.now()-sincro.t>8000)){sincro.t=Date.now();try{V.currentTime=seg+.3;}catch(e){}}}

/* ---------- Música ---------- */
/* Menú: sale al entrar y cada vez que se presiona OK. La descarga (tele.apk, android-tv/compilar.sh) no sale dentro de la app.
   No se mira si el equipo es Android: muchos TV box dicen ser una computadora. */
var APP=/CubasTVApp/.test(navigator.userAgent),menuT=0,sonando=false,duda=0;
if(APP)$('baja').style.display='none';
function menu(on){$('inicio').hidden=!on;clearTimeout(menuT);
  if(on){pon('ok',duda?'Sí, el video se ve bien':sonando?'Seguir viendo':'Presiona OK para activar el sonido');pon('modo',FOTOS?'Ver con videos':'Ver con fotos');$('ok').focus();if(sonando&&!duda)menuT=setTimeout(function(){menu(false);},15000);}
  else if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();}
function pasaA(fotos){FOTOS=fotos;var c=vClave;quita();if(/^clip/.test(c))ultClip=-1;try{if(fotos)localStorage.removeItem('tele-videos');}catch(e){}}
function dudaFin(bien){clearTimeout(duda);duda=0;if(bien){try{localStorage.setItem('tele-videos','1');}catch(e){}}else{pasaA(true);aviso('Seguimos con fotos',4000);}menu(false);}
$('modo').addEventListener('click',function(e){e.stopPropagation();activa();
  if(FOTOS){pasaA(false);duda=setTimeout(function(){dudaFin(false);},20000);menu(true);}
  else{clearTimeout(duda);duda=0;pasaA(true);menu(false);}});
$('baja').addEventListener('click',function(e){e.stopPropagation();aviso('Descargando… Cuando termine, ábrela y elige «Instalar».',15000);});
$('ok').addEventListener('click',function(e){e.stopPropagation();if(duda)dudaFin(true);else activa();});
var A=new Audio(),mLista=null,mClave='',mI=0,vol=.7,mFallas=0;
try{var g=parseFloat(localStorage.getItem('tele-volumen'));if(g>=0&&g<=1)vol=g;}catch(e){}
function suena(){if(!mLista||!mLista.length)return;var t=mLista[mI%mLista.length];A.src=t.src;A.volume=Math.min(1,vol*(t.gain||1));pon('suena','Suena: '+t.title);tocaA();}
function tocaA(){var p;try{p=A.play();}catch(e){}if(p&&p.then)p.then(function(){if(!sonando){sonando=true;if(!$('inicio').hidden)menu(true);}},function(e){if(e&&e.name==='NotAllowedError'){sonando=false;if($('inicio').hidden)menu(true);}});}
function musica(clave,lista){if(mClave===clave||!lista||!lista.length)return;mClave=clave;mLista=lista;mI=clave==='salida'&&ahora()/1000<T0+60?0:Math.floor(Math.random()*lista.length);suena();}
A.addEventListener('ended',function(){mFallas=0;mI++;suena();});
A.addEventListener('error',function(){if(++mFallas<30)setTimeout(function(){mI++;suena();},2000);});
/* Pantalla completa solo con fotos: con video, algunos TV box la dejan en negro */
function activa(){menu(false);tocaA();var d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(!APP&&FOTOS&&f&&!document.fullscreenElement&&!document.webkitFullscreenElement)try{var p=f.call(d);if(p&&p['catch'])p['catch'](function(){});}catch(e){}}
document.addEventListener('click',function(){menu($('inicio').hidden);});
var avT=0;function aviso(t,ms){pon('aviso',t);clearTimeout(avT);avT=setTimeout(function(){pon('aviso','');},ms||2500);}
document.addEventListener('keydown',function(e){var k=e.keyCode;
  if(!$('inicio').hidden){
    if(k>=37&&k<=40){var L=(APP?['ok','modo']:['ok','baja','modo']).map($),i=L.indexOf(document.activeElement);L[(i+(k===38||k===37?-1:1)+L.length)%L.length].focus();e.preventDefault();if(sonando&&!duda){clearTimeout(menuT);menuT=setTimeout(function(){menu(false);},15000);}}
    else if((k===13||k===23)&&!$('inicio').contains(document.activeElement)){e.preventDefault();$('ok').click();}
    return;}
  if(k===38||k===40){vol=Math.max(0,Math.min(1,Math.round((vol+(k===38?.1:-.1))*10)/10));try{localStorage.setItem('tele-volumen',vol);}catch(x){}
    var t=mLista&&mLista[mI%mLista.length];A.volume=Math.min(1,vol*(t&&t.gain||1));aviso('Volumen '+Math.round(vol*100)+' %');e.preventDefault();}
  else if(k===13||k===23||k===32){menu(true);e.preventDefault();}});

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
function canal(x){
  mapaOn=false;bandera(-1);clase('c',false);pon('regalos','');
  var nav=x.epoca!=='anual',N=window.CUBASTV_ANUAL||{};
  if(nav){if(x.modo==='nochebuena')videos('noche',rutas((LD.nochebuena||{}).videos));else videos('lap',LAP);musica('laponia',LD.laponiaMusica);}
  else{videos('anual',rutas(N.videos));musica('anual',N.musica);}
  pon('canal',nav?'La aldea mágica':'CUBAS TV');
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
    if(youtube()){mapaOn=false;return;}
    var x=toca();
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
