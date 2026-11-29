(() => {
'use strict';
/* Países y banderas para «Nombres en vivo»: a partir del lugar que se escribe en /admin
   («Lima, Perú», «Guadalajara», «desde Chile»…) adivina el país y da su bandera (assets/banderas/xx.svg,
   de flag-icons, licencia MIT). Se usa en /admin (para mostrar la bandera antes de enviar) y en la transmisión. */
const P={
  pe:['Perú',['peru','lima','arequipa','cusco','cuzco','trujillo','chiclayo','piura','iquitos','huancayo','tacna','puno','ica','chimbote','cajamarca','ayacucho','huanuco','pucallpa','tarapoto','callao','juliaca','chincha','huaraz','tumbes','moquegua','abancay','jaen','sullana','huacho']],
  mx:['México',['mexico','cdmx','ciudad de mexico','guadalajara','monterrey','puebla','tijuana','leon','cancun','merida','queretaro','toluca','oaxaca','chihuahua','veracruz','acapulco','hermosillo','culiacan','morelia','aguascalientes','saltillo','torreon','juarez','chiapas','tabasco','sinaloa','sonora','jalisco','yucatan','durango','zacatecas','mazatlan']],
  co:['Colombia',['colombia','bogota','medellin','cali','barranquilla','cartagena','bucaramanga','cucuta','pereira','manizales','santa marta','ibague','villavicencio','pasto','armenia','neiva','monteria','popayan','valledupar','tunja']],
  ar:['Argentina',['argentina','buenos aires','cordoba','rosario','mendoza','la plata','tucuman','mar del plata','salta','santa fe','san juan','neuquen','bariloche','corrientes','posadas','jujuy']],
  cl:['Chile',['chile','santiago de chile','valparaiso','vina del mar','concepcion','antofagasta','temuco','la serena','iquique','arica','rancagua','talca','puerto montt','punta arenas','osorno','calama']],
  ec:['Ecuador',['ecuador','quito','guayaquil','cuenca','ambato','manta','loja','machala','portoviejo','esmeraldas','riobamba','ibarra','santo domingo de los tsachilas']],
  ve:['Venezuela',['venezuela','caracas','maracaibo','valencia venezuela','barquisimeto','maracay','merida venezuela','puerto la cruz','ciudad guayana','san cristobal','barcelona venezuela','maturin','cumana']],
  bo:['Bolivia',['bolivia','la paz','santa cruz de la sierra','cochabamba','sucre','oruro','potosi','tarija','el alto','trinidad','cobija']],
  py:['Paraguay',['paraguay','asuncion','ciudad del este','encarnacion','san lorenzo','luque','capiata','lambare']],
  uy:['Uruguay',['uruguay','montevideo','punta del este','salto','paysandu','maldonado','rivera','colonia del sacramento']],
  br:['Brasil',['brasil','brazil','sao paulo','rio de janeiro','brasilia','salvador de bahia','fortaleza','belo horizonte','manaus','curitiba','recife','porto alegre']],
  gt:['Guatemala',['guatemala','quetzaltenango','antigua guatemala','escuintla','coban','huehuetenango']],
  hn:['Honduras',['honduras','tegucigalpa','san pedro sula','la ceiba','choluteca','comayagua']],
  sv:['El Salvador',['el salvador','salvador centroamerica','san salvador','santa ana el salvador','san miguel el salvador','soyapango']],
  ni:['Nicaragua',['nicaragua','managua','leon nicaragua','masaya','granada nicaragua','matagalpa','esteli','chinandega']],
  cr:['Costa Rica',['costa rica','san jose costa rica','alajuela','cartago','heredia','limon','puntarenas','liberia']],
  pa:['Panamá',['panama','colon panama','david panama','chitre','santiago de veraguas','la chorrera']],
  cu:['Cuba',['cuba','la habana','habana','santiago de cuba','camaguey','holguin','santa clara','matanzas','cienfuegos']],
  do:['República Dominicana',['republica dominicana','dominicana','rep dominicana','rd','santo domingo','santiago de los caballeros','punta cana','la romana','san pedro de macoris','puerto plata']],
  pr:['Puerto Rico',['puerto rico','san juan puerto rico','bayamon','ponce','carolina','caguas','mayaguez']],
  es:['España',['espana','spain','madrid','barcelona','valencia','sevilla','zaragoza','malaga','murcia','palma','bilbao','alicante','cordoba espana','valladolid','vigo','gijon','granada','tenerife','canarias','las palmas','toledo','salamanca','pamplona','cadiz']],
  us:['Estados Unidos',['estados unidos','eeuu','ee uu','usa','united states','new york','nueva york','los angeles','miami','chicago','houston','dallas','san antonio','phoenix','san diego','las vegas','orlando','atlanta','new jersey','nueva jersey','texas','california','florida','arizona','colorado','denver','seattle','boston','washington','san francisco','austin','charlotte','nevada','utah','georgia usa','carolina del norte','virginia','maryland','illinois','oregon','tennessee','nashville','filadelfia','philadelphia']],
  ca:['Canadá',['canada','toronto','montreal','vancouver','calgary','ottawa','edmonton','quebec','winnipeg']],
  gb:['Reino Unido',['reino unido','inglaterra','uk','londres','london','escocia','gales','manchester','liverpool','birmingham','edimburgo']],
  fr:['Francia',['francia','france','paris','marsella','lyon','toulouse','niza','burdeos']],
  it:['Italia',['italia','italy','roma','milan','napoles','turin','florencia','venecia','genova','bolonia']],
  de:['Alemania',['alemania','germany','berlin','munich','hamburgo','frankfurt','colonia alemania','stuttgart','dusseldorf']],
  pt:['Portugal',['portugal','lisboa','oporto','porto','braga','coimbra','faro']],
  ch:['Suiza',['suiza','switzerland','zurich','ginebra','berna','basilea','lausana']],
  nl:['Países Bajos',['paises bajos','holanda','amsterdam','rotterdam','la haya','utrecht']],
  be:['Bélgica',['belgica','bruselas','amberes','gante','brujas']],
  at:['Austria',['austria','viena','salzburgo','innsbruck']],
  ie:['Irlanda',['irlanda','dublin']],
  se:['Suecia',['suecia','estocolmo','gotemburgo']],
  no:['Noruega',['noruega','oslo']],
  il:['Israel',['israel','jerusalen','tel aviv']],
  au:['Australia',['australia','sidney','sydney','melbourne','brisbane','perth']],
  nz:['Nueva Zelanda',['nueva zelanda','auckland','wellington']],
  jp:['Japón',['japon','japan','tokio','tokyo','osaka','kioto']],
  cn:['China',['china','pekin','beijing','shanghai']],
  kr:['Corea del Sur',['corea','corea del sur','seul']],
  ph:['Filipinas',['filipinas','manila']],
  in:['India',['india','nueva delhi','bombay','mumbai']],
  ma:['Marruecos',['marruecos','rabat','casablanca','tanger']],
  gq:['Guinea Ecuatorial',['guinea ecuatorial','malabo','bata']],
  ad:['Andorra',['andorra']],
  za:['Sudáfrica',['sudafrica','johannesburgo','ciudad del cabo','pretoria']]
};
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ ]+/g,' ').replace(/\s+/g,' ').trim();
// Índice: alias → código (los alias largos primero, para que «santa cruz de la sierra» gane a «santa cruz»).
const IDX=[];for(const [c,[name,al]] of Object.entries(P)){IDX.push([norm(name),c]);for(const a of al)IDX.push([norm(a),c]);}
IDX.sort((a,b)=>b[0].length-a[0].length);
function detect(lugar){
  const t=' '+norm(lugar)+' ';if(t.trim()==='')return '';
  // 1) el último trozo después de la coma suele ser el país
  const parts=String(lugar).split(/[,\-—–/|]+/).map(norm).filter(Boolean);
  for(let i=parts.length-1;i>=0;i--){const hit=IDX.find(([a])=>a===parts[i]);if(hit)return hit[1];}
  // 2) cualquier alias como palabra completa dentro del texto
  for(const [a,c] of IDX)if(t.includes(' '+a+' '))return c;
  return '';
}
const flag=c=>c&&P[c]?`assets/banderas/${c}.svg`:'';
const name=c=>P[c]?.[0]||'';
const emoji=c=>c&&c.length===2?String.fromCodePoint(...[...c.toUpperCase()].map(x=>0x1F1E6+x.charCodeAt(0)-65)):'';
const list=()=>Object.entries(P).map(([c,[n]])=>({code:c,name:n})).sort((a,b)=>a.name.localeCompare(b.name,'es'));
/* Separa «Nombre — Lugar», «Nombre, Ciudad, País», «Nombre de Lima, Perú» o «Nombre (Lima)» en {nombre, lugar}. */
function split(line,def=''){
  let t=String(line||'').trim().replace(/\s+/g,' ');if(!t)return {nombre:'',lugar:def};
  let m=t.split(/\s+[—–-]\s+|\s*[|]\s*/);if(m.length>1)return {nombre:m.slice(0,-1).join(' ').trim(),lugar:m.at(-1).trim()};
  m=/^(.*?)\s*\(([^)]+)\)\s*$/.exec(t);if(m&&detect(m[2]))return {nombre:m[1].trim(),lugar:m[2].trim()};
  const parts=t.split(/\s*,\s*/);
  for(let k=1;k<parts.length;k++){const cand=parts.slice(k).join(', ');if(detect(cand))return {nombre:parts.slice(0,k).join(', '),lugar:cand};}
  m=/^(.*?)\s+(?:de|desde)\s+(.+)$/i.exec(t);if(m&&detect(m[2]))return {nombre:m[1].trim(),lugar:m[2].trim()};
  return {nombre:t,lugar:def};
}
window.ALDEA_PAISES={detect,flag,name,emoji,list,split};
})();
