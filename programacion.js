(() => {
'use strict';
/* «📺 Programación»: el en vivo funciona como un canal de televisión, con horarios en HORA DE PERÚ (UTC−5, sin horario de verano).
   - La parrilla se edita en /admin → «📺 Programación del canal» (se guarda en Supabase, tabla transmision, columna programa).
     Si todavía no hay una guardada, se usa PARRILLA_BASE (abajo).
   - Desde el panel también puedes «Transmitir ahora» otro programa por un rato: todas las pantallas cambian al instante
     y, al terminar el tiempo, vuelven solas a la parrilla.
   Lo usan: en-vivo-youtube.html, en-vivo-vertical.html (yt-live.js), el panel (admin.js) y la web (live.js). */
/* d: frase corta para las promos de las tandas («A las 6 pm…»). */
const MODOS={
  lista:      {e:'🔴',t:'Lista de los buenos',d:'Santa lee los nombres de los niños buenos y los escribe en el cielo con polvo de estrellas.'},
  quiz:       {e:'🎯',t:'Quiz de genios',d:'Preguntas de cultura general para toda la familia. Escribe A, B o C en el chat.'},
  ninos:      {e:'🧒',t:'Quiz Niños',d:'Preguntas fáciles de primaria y cuentos de Navidad. ¡Juega desde casa!'},
  biblia:     {e:'📖',t:'Quiz Bíblico',d:'Preguntas de la Biblia, de Génesis a Malaquías, con su cita bíblica.'},
  cuentos:    {e:'📚',t:'Cuentos con voz',d:'Cuentos de Navidad narrados, con imágenes y el texto palabra por palabra.'},
  mundo:      {e:'🌍',t:'Cuentos del mundo',d:'Cuentos clásicos y los cuentos que crean los niños en la web.'},
  musica:     {e:'🎵',t:'Música · Laponia',d:'Música navideña con paisajes de Laponia.'},
  tarjetas:   {e:'🖼',t:'Música · Tarjetas',d:'Música navideña con tarjetas de la aldea.'},
  colores:    {e:'🎨',t:'Taller en vivo',d:'Pintamos, dibujamos, probamos juguetes y jugamos en vivo. Cuando no estamos al aire: libros para colorear.'},
  fotos:      {e:'📷',t:'Fotos en vivo',d:'Las fotos y saludos que nos envían las familias, en vivo.'},
  portal:     {e:'✨',t:'Portal mágico',d:'Los nombres de los niños aparecen en el portal mágico de la aldea.'},
  duende:     {e:'📜',t:'Actualización de nombres',d:'Estelvia lee los nombres que llegan y los envía a Santa.'},
  nochebuena: {e:'🎄',t:'Nochebuena',d:'Santa recorre el mundo repartiendo regalos.'},
  regalos:    {e:'🎁',t:'Entrega de regalos',d:'Sigue a Santa en el globo: llega a cada país a su medianoche de Navidad.'},
  reyes:      {e:'👑',t:'Regalos de los Reyes',d:'Melchor, Gaspar y Baltasar traen regalos y leen los nombres de la Lista de los buenos.'},
  biblioteca: {e:'📚',t:'La Biblioteca de La Aldea Mágica',d:'Cada noche, un capítulo nuevo de una gran obra de la literatura.'},
  terror:     {e:'🕯️',t:'Cuentos de terror',d:'Suspenso para valientes: Poe, fantasmas y misterios. Para mayores de 12 años.'},
  medianoche: {e:'🌒',t:'Relatos de misterio: abre tu mente',d:'Textos antiguos, enigmas, leyendas y grandes preguntas de la historia.'}
};
const b=(h,modo,titulo)=>({h,modo,titulo});
/* Temporadas preparadas pero EN PAUSA (por ahora el canal se queda con Santa).
   Para activarlas: pásalas a «temporadas» de PARRILLA_BASE, o créalas en /admin → «📺 Programación» → Temporadas. */
const TEMPORADAS_EN_PAUSA=[
  {nombre:'Regalos de los Reyes',desde:'12-26',hasta:'01-06',tipo:'dia',bloques:[
    b('00:00','musica','Noche de Reyes'),
    b('07:00','tarjetas','Buenos días con los Reyes'),
    b('09:00','ninos','Quiz de los Reyes Magos'),
    b('11:00','reyes','👑 Los Reyes leen la lista'),
    b('13:00','colores','Taller en vivo'),
    b('14:00','quiz','Academia de genios'),
    b('16:00','reyes','👑 Regalos de los Reyes'),
    b('18:00','reyes','⭐ Horario estelar: Regalos de los Reyes'),
    b('19:30','cuentos','⭐ Cuentos de la estrella de Belén'),
    b('21:00','mundo','Cuentos del mundo'),
    b('22:00','musica','Música para dormir')
  ]},
  {nombre:'Mes del amor y la amistad',desde:'02-01',hasta:'02-14',tipo:'estelar',bloques:[
    b('18:00','musica','💕 Música romántica y dedicatorias'),
    b('20:00','cuentos','Cuentos de amistad')
  ]}
];
const PARRILLA_BASE={
  v:1,
  /* Lunes a viernes */
  semana:[
    b('00:00','musica','Noche en la aldea'),
    b('01:00','medianoche','🌒 Relatos de misterio: abre tu mente'),
    b('03:00','musica','Noche en la aldea'),
    b('06:00','tarjetas','Buenos días, aldea'),
    b('09:00','ninos','Mañana de juegos'),
    b('11:00','colores','Taller en vivo'),
    b('12:00','lista','Lista de los buenos'),
    b('14:00','fotos','Fotos y saludos de Santa'),
    b('15:00','quiz','Academia de genios'),
    b('16:00','biblioteca','📚 Repetición: La Biblioteca'),
    b('16:30','quiz','Academia de genios'),
    b('18:00','cuentos','⭐ Cuentos con voz'),
    b('19:00','mundo','📖 La hora del cuento'),
    b('20:00','tarjetas','📺 Ya viene: La Biblioteca'),
    b('20:15','biblioteca','📚 La Biblioteca: estreno'),
    b('20:45','tarjetas','📺 Ya vienen los Cuentos de terror'),
    b('21:00','terror','🕯️ Cuentos de terror'),
    b('22:00','musica','Música para dormir')
  ],
  sabado:[
    b('00:00','musica','Noche en la aldea'),
    b('01:00','medianoche','🌒 Relatos de misterio: abre tu mente'),
    b('03:00','musica','Noche en la aldea'),
    b('07:00','tarjetas','Buenos días, aldea'),
    b('09:00','ninos','Sábado de juegos'),
    b('11:00','portal','Portal mágico'),
    b('12:00','lista','Lista de los buenos'),
    b('14:00','quiz','Gran quiz del sábado'),
    b('17:00','fotos','Fotos y saludos de Santa'),
    b('18:00','cuentos','⭐ Cuentos con voz'),
    b('19:00','mundo','📖 La hora del cuento'),
    b('20:00','tarjetas','📺 Ya viene: La Biblioteca'),
    b('20:15','biblioteca','📚 La Biblioteca: estreno'),
    b('20:45','tarjetas','📺 Ya vienen los Cuentos de terror'),
    b('21:00','terror','🕯️ Cuentos de terror'),
    b('22:00','musica','Música para dormir')
  ],
  domingo:[
    b('00:00','musica','Noche en la aldea'),
    b('01:00','medianoche','🌒 Relatos de misterio: abre tu mente'),
    b('03:00','musica','Noche en la aldea'),
    b('07:00','tarjetas','Buenos días, aldea'),
    b('09:00','biblia','Domingo bíblico'),
    b('11:00','ninos','Quiz Niños'),
    b('12:00','lista','Lista de los buenos'),
    b('14:00','colores','Taller en vivo'),
    b('15:00','quiz','Academia de genios'),
    b('16:00','biblioteca','📚 Repetición: La Biblioteca'),
    b('16:30','quiz','Academia de genios'),
    b('18:00','cuentos','⭐ Cuentos con voz'),
    b('19:00','mundo','📖 La hora del cuento'),
    b('20:00','tarjetas','📺 Ya viene: La Biblioteca'),
    b('20:15','biblioteca','📚 La Biblioteca: ponte al día'),
    b('20:45','tarjetas','📺 Ya vienen los Cuentos de terror'),
    b('21:00','terror','🕯️ Maratón de terror'),
    b('22:00','musica','Música para dormir')
  ],
  /* Temporadas (rango mes-día, puede cruzar el año): tipo 'dia' reemplaza el día completo;
     tipo 'estelar' solo cambia el horario estelar (de 18:00 a 22:00) y el resto del día sigue la parrilla normal. */
  temporadas:[],   // ninguna activa: ver TEMPORADAS_EN_PAUSA arriba
  /* Fechas especiales (mes-día): reemplazan el día completo y van por encima de las temporadas */
  fechas:{
    /* 🎁 Entrega de regalos (entrega-de-regalos/ruta.json, hora de Perú): despega el 24 a las 4:30 am, primera entrega 5:00 am
       (Kiribati), última medianoche Hawái el 25 a las 5:00–5:30 am y vuelve al Polo Norte a las 6:30 am. */
    '12-24':[b('00:00','nochebuena','🎄 Nochebuena: Santa se prepara'),b('04:30','regalos','🎁 Entrega de regalos: Santa recorre el mundo')],
    '12-25':[b('00:00','regalos','🎁 ¡Feliz Navidad! Santa sigue entregando regalos'),b('06:30','nochebuena','🎁 ¡Feliz Navidad!'),b('12:00','cuentos','Cuentos de Navidad'),b('18:00','mundo','Cuentos del mundo'),b('22:00','musica','Música para dormir')]
  }
};
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const OFF=-5*3600000;   // Perú: UTC−5 todo el año
const p2=n=>String(n).padStart(2,'0');
/* Fecha y hora de Perú para un instante */
function lima(ms=Date.now()){const d=new Date(ms+OFF);return {y:d.getUTCFullYear(),mo:d.getUTCMonth()+1,d:d.getUTCDate(),dow:d.getUTCDay(),min:d.getUTCHours()*60+d.getUTCMinutes(),sec:d.getUTCSeconds()};}
/* Instante (ms) de una hora de Perú en el día de «ms» + días */
function limaAt(ms,min,addDays=0){const L=lima(ms);return Date.UTC(L.y,L.mo-1,L.d+addDays,0,min)-OFF;}
const toMin=h=>{const m=/^(\d{1,2}):(\d{2})$/.exec(String(h||'').trim());return m?Math.min(1439,(+m[1])*60+(+m[2])):-1;};
function clean(list){return (Array.isArray(list)?list:[]).map(x=>({h:String(x?.h||''),modo:String(x?.modo||''),titulo:String(x?.titulo||'').slice(0,80)}))
  .filter(x=>toMin(x.h)>=0&&MODOS[x.modo]).sort((a,c)=>toMin(a.h)-toMin(c.h));}
function normalize(p){
  const src=p&&typeof p==='object'&&Array.isArray(p.semana)&&p.semana.length?p:PARRILLA_BASE;
  const out={v:1,semana:clean(src.semana),sabado:clean(src.sabado),domingo:clean(src.domingo),temporadas:[],fechas:{}};
  if(!out.semana.length)out.semana=clean(PARRILLA_BASE.semana);
  /* Una parrilla guardada antes de que existieran las temporadas (sin la clave) recibe las sugeridas */
  const temps=Array.isArray(src.temporadas)?src.temporadas:PARRILLA_BASE.temporadas;
  for(const t of temps){const bl=clean(t?.bloques),d=String(t?.desde||''),h=String(t?.hasta||'');
    if(validMD(d)&&validMD(h)&&bl.length)out.temporadas.push({nombre:String(t.nombre||'Temporada especial').slice(0,60),desde:d,hasta:h,tipo:t.tipo==='estelar'?'estelar':'dia',bloques:bl});}
  for(const [k,v] of Object.entries(src.fechas||{}))if(validMD(k)){const c=clean(v);if(c.length)out.fechas[k]=c;}
  return out;
}
/* mes-día válido (12-26, 02-29…) */
function validMD(s){const m=/^(\d{2})-(\d{2})$/.exec(String(s||''));if(!m)return false;const mo=+m[1],d=+m[2];return mo>=1&&mo<=12&&d>=1&&d<=[31,29,31,30,31,30,31,31,30,31,30,31][mo-1];}
/* ¿El día «k» (mes-día) cae dentro de la temporada? Admite rangos que cruzan el año (12-26 → 01-06). */
const inSeason=(t,k)=>t.desde<=t.hasta?k>=t.desde&&k<=t.hasta:k>=t.desde||k<=t.hasta;
function seasonOf(p,ms){const L=lima(ms),k=`${p2(L.mo)}-${p2(L.d)}`;return p.temporadas.find(t=>inSeason(t,k))||null;}
/* Horario estelar de una temporada: reemplaza de 18:00 a 22:00 y a las 22:00 vuelve lo que tocaba en la parrilla normal */
const E0=18*60,E1=22*60;
function mergeEstelar(base,t){
  const keep=base.filter(x=>{const m=toMin(x.h);return m<E0||m>=E1;});
  const ins=t.bloques.filter(x=>{const m=toMin(x.h);return m>=E0&&m<E1;}).map(x=>({...x,temp:t.nombre}));
  let at22=null;for(const x of base)if(toMin(x.h)<=E1)at22=x;
  const out=[...keep,...ins];
  if(at22&&!keep.some(x=>toMin(x.h)===E1))out.push({...at22,h:'22:00'});
  return out.sort((a,c)=>toMin(a.h)-toMin(c.h));
}
/* Bloques del día de Perú que contiene «ms». Orden: fecha especial › temporada › día de la semana. */
function dayList(p,ms){const L=lima(ms),k=`${p2(L.mo)}-${p2(L.d)}`;
  if(p.fechas[k])return p.fechas[k];
  const base=L.dow===6&&p.sabado.length?p.sabado:L.dow===0&&p.domingo.length?p.domingo:p.semana;
  const t=seasonOf(p,ms);if(!t)return base;
  return t.tipo==='estelar'?mergeEstelar(base,t):t.bloques.map(x=>({...x,temp:t.nombre}));}
const deco=(x,startMs,endMs)=>({...x,e:MODOS[x.modo].e,nombre:MODOS[x.modo].t,d:MODOS[x.modo].d||'',titulo:x.titulo||MODOS[x.modo].t,temp:x.temp||'',start:startMs,end:endMs});
/* Qué toca ahora y qué sigue (con hora de inicio y fin en ms) */
function resolve(prog,ms=Date.now()){
  const p=prog&&prog.__ok?prog:normalize(prog);
  const today=dayList(p,ms),L=lima(ms);
  let i=-1;for(let k=0;k<today.length;k++)if(toMin(today[k].h)<=L.min)i=k;
  let cur,curStart;
  if(i>=0){cur=today[i];curStart=limaAt(ms,toMin(cur.h));}
  else{const y=dayList(p,ms-86400000);cur=y[y.length-1]||today[0];curStart=limaAt(ms,toMin(cur.h),-1);}   // antes del primer bloque: sigue el último de ayer
  /* Siguiente bloque distinto (mismo programa y título seguidos se juntan) */
  const upcoming=[];
  for(let day=0;day<3&&upcoming.length<6;day++){
    const list=day===0?today:dayList(p,limaAt(ms,0,day)+3600000);
    for(const x of list){const st=limaAt(ms,toMin(x.h),day);if(st>ms)upcoming.push({x,st});}
  }
  let nxt=upcoming.find(u=>u.x.modo!==cur.modo||u.x.titulo!==cur.titulo)||upcoming[0];
  const end=nxt?nxt.st:curStart+86400000;
  const later=[];let last=cur;
  for(const u of upcoming){if(u.x.modo===last.modo&&u.x.titulo===last.titulo)continue;later.push(u);last=u.x;if(later.length>=4)break;}
  const out=later.map((u,j)=>deco(u.x,u.st,later[j+1]?.st||u.st+3600000));
  return {now:deco(cur,curStart,end),next:out[0]||null,later:out};
}
/* «Transmitir ahora» desde el panel: activo si tiene modo y no ha vencido */
function override(row,ms=Date.now()){
  const m=String(row?.forzado_modo||''),h=row?.forzado_hasta?Date.parse(row.forzado_hasta):0;
  if(!MODOS[m]||!(h>ms))return null;
  return {modo:m,arg:String(row.forzado_arg||''),titulo:String(row.forzado_titulo||'')||MODOS[m].t,e:MODOS[m].e,nombre:MODOS[m].t,d:MODOS[m].d||'',end:h};
}
const hhmm=ms=>{const L=lima(ms);return `${p2(Math.floor(L.min/60))}:${p2(L.min%60)}`;};
/* 6:00 pm (formato que entiende todo el público) */
const ampm=ms=>{const L=lima(ms),h=Math.floor(L.min/60),m=L.min%60;return `${h%12||12}:${p2(m)} ${h<12?'am':'pm'}`;};
window.ALDEA_PROGRAMA={MODOS,PARRILLA_BASE,DIAS,lima,limaAt,toMin,validMD,inSeason,seasonOf:(p,ms=Date.now())=>seasonOf(p&&p.__ok?p:normalize(p),ms),normalize:p=>({...normalize(p),__ok:true}),resolve,override,hhmm,ampm,dayList:(p,ms)=>dayList(p&&p.__ok?p:normalize(p),ms)};
})();
