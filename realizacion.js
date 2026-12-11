/* 🎬 Realización (mezclador tipo vMix) y 📋 Escaleta del día (tipo AirBox) de CUBAS TV.
   Usa la API de consola.js (window.CONSOLA). Todo lo que sale al aire lo pinta la ventana de transmisión;
   aquí se elige la entrada, la transición, las capas y los lanzamientos programados. */
(() => {
'use strict';
const C=window.CONSOLA;if(!C)return;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=C.esc,S=C.S;
const PG=()=>window.ALDEA_PROGRAMA;
const limaT=new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const limaD=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'});
const hoyF=new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',weekday:'long',day:'numeric',month:'long'});
const nowS=()=>limaT.format(new Date()),today=()=>limaD.format(new Date());
const toS=h=>{const [a,b,c]=String(h).split(':').map(Number);return (a||0)*3600+(b||0)*60+(c||0);};
const hms=x=>{x=Math.max(0,Math.round(x));return [x/3600|0,(x%3600)/60|0,x%60].map(v=>String(v).padStart(2,'0')).join(':');};
const ap12=h=>{const [H,M]=h.split(':').map(Number);return `${H%12||12}:${String(M).padStart(2,'0')} ${H<12?'am':'pm'}`;};

/* ---------- Entradas ---------- */
const MODOS=[['programa','📺','Programación','La parrilla del canal'],['colores','🎨','Taller en vivo','Libros para colorear'],['musica','🎵','Música','Laponia y villancicos'],
  ['mundo','🌍','Cuentos del mundo','Narración con imágenes'],['ninos','🧒','Quiz Niños','Preguntas fáciles'],['biblia','📖','Quiz Bíblico','Génesis a Apocalipsis'],
  ['quiz','🎯','Quiz de genios','Ranking del chat'],['biblioteca','📚','La Biblioteca','Serie literaria'],['terror','🕯️','Cuentos de terror','9 a 10 pm'],['medianoche','🌒','Relatos de misterio','Abre tu mente']];
const COLS={programa:'#1d3a66,#0b1730',colores:'#7a3d8c,#2b1236',musica:'#14607a,#0a2533',mundo:'#1f6b45,#0b2a1b',ninos:'#b5651d,#3d1f08',biblia:'#6b5a1f,#2a2208',
  quiz:'#7a1f3d,#2b0a16',biblioteca:'#3d3d7a,#15152b',terror:'#3a1010,#0a0303',medianoche:'#24245a,#08081e'};
const IN=[
  {id:'cam1',e:'📹',n:'Cámara 1',s:'Tu cara · pantalla completa',k:'CAM',lay:'full'},
  {id:'cam2',e:'📱',n:'Cámara 2',s:'Celular o mesa · pantalla completa',k:'CAM',lay:'full',sw:true},
  {id:'dos',e:'🎥',n:'Dos cámaras',s:'Manos en grande + tu cara',k:'CAM',lay:'dos'},
  {id:'pip',e:'🪟',n:'Cámara + programa',s:'Ventanita sobre el programa',k:'CAM',lay:'pip'},
  {id:'libre',e:'✋',n:'Cámara libre',s:'Donde la pusiste en Estudio',k:'CAM',lay:'libre'},
  ...MODOS.map(([m,e,n,s])=>({id:m,e,n,s,k:'PROG',m})),
  {id:'sl-inicio',e:'⏳',n:'En instantes comenzamos',s:'Placa de inicio',k:'PLACA',sl:'inicio'},
  {id:'sl-volvemos',e:'☕',n:'Ya volvemos',s:'Placa de pausa',k:'PLACA',sl:'volvemos'},
  {id:'sl-id',e:'📺',n:'ID CUBAS TV',s:'Placa con el logo',k:'PLACA',sl:'id'},
  {id:'sl-fin',e:'👋',n:'Fin de transmisión',s:'Placa de cierre',k:'PLACA',sl:'fin'}];
const byId=id=>IN.find(x=>x.id===id);
const SLT={inicio:['En instantes comenzamos','CUBAS TV · La aldea mágica'],volvemos:['Ya volvemos','La transmisión sigue en unos minutos'],id:['Estás viendo CUBAS TV','La aldea mágica · en vivo'],fin:['Gracias por acompañarnos','Nos vemos en la próxima transmisión']};

/* ---------- Cámaras para los monitores (solo con la pestaña abierta) ---------- */
const streams={};const want=new Set();
async function camStream(id){const k=id||'_';if(streams[k])return streams[k];
  streams[k]=navigator.mediaDevices.getUserMedia({video:{deviceId:id?{exact:id}:undefined,width:{ideal:640},height:{ideal:360}},audio:false}).catch(()=>null);return streams[k];}
function camStopAll(){for(const k of Object.keys(streams)){streams[k].then(s=>s?.getTracks().forEach(t=>t.stop()));delete streams[k];}}
async function attach(v,devId){const s=await camStream(devId);if(s&&v.isConnected&&v.srcObject!==s){v.srcObject=s;v.play().catch(()=>{});}}

/* Dibuja una entrada (en monitor o miniatura) */
function srcHtml(x,big){if(!x)return '<div class="src blk"><b>Sin señal</b></div>';
  if(x.k==='PLACA'){const t=SLT[x.sl];return `<div class="src sl"><img src="assets/marca/cubastv.svg" alt=""><b>${esc(t[0])}</b><small>${esc(t[1])}</small></div>`;}
  if(x.k==='PROG'){const c=COLS[x.m]||'#1d3a66,#0b1730';const L=C.last;const sub=big&&L&&(L.prog?'programa':L.mode)===x.m&&L.titulo?L.titulo:x.s;
    return `<div class="src" style="background:linear-gradient(135deg,${c})"><span class="e">${x.e}</span><b>${esc(x.n)}</b><small>${esc(sub)}</small></div>`;}
  const L=C.last,pm=L?(L.prog?'programa':L.mode):'programa',p=byId(pm)||byId('programa'),c=COLS[p.m]||'#1d3a66,#0b1730';
  const mir=S.mirror?' mir':'';
  if(x.lay==='full')return `<div class="src"><video muted playsinline data-dev="${x.sw?'2':'1'}" class="${mir}"></video><span class="lbl">${x.e} ${esc(x.n)}</span></div>`;
  if(x.lay==='dos')return `<div class="src"><video muted playsinline data-dev="2"></video><video muted playsinline data-dev="1" class="mini${mir}"></video><span class="lbl">🎥 Dos cámaras</span></div>`;
  return `<div class="src" style="background:linear-gradient(135deg,${c})"><span class="e">${p.e}</span><small>${esc(p.n)}</small><video muted playsinline data-dev="1" class="mini${mir}"></video></div>`;}
function fill(el,x,big){const k=(x?.id||'')+'|'+(big?C.last?.titulo||'':'')+'|'+(x?.k==='CAM'?(C.last?.prog?'programa':C.last?.mode)+S.mirror:'');if(el._k===k)return;el._k=k;
  el.innerHTML=srcHtml(x,big);if(!visible())return;el.querySelectorAll('video[data-dev]').forEach(v=>attach(v,v.dataset.dev==='2'?S.d2:S.d1));}
const visible=()=>!$('#p-rz').hidden;

/* ---------- Estado: vista previa y aire ---------- */
let PVW=C.LS('rz-pvw')||'cam1',TR=C.LS('rz-tr')||'fade';
function pgmId(){const L=C.last;if(L?.rz?.slate)return 'sl-'+L.rz.slate;
  if(S.control&&S.lay){if(S.lay==='full')return S.sw?'cam2':'cam1';return S.lay;}
  if(!L)return '';return L.prog||!S.control?'programa':L.mode;}
function grid(){const pg=pgmId();$('#rzGrid').innerHTML=IN.map((x,i)=>`<button type="button" class="rz-in${x.id===PVW?' pv':''}${x.id===pg?' pg':''}" data-in="${x.id}" aria-label="${esc(x.n)}">
  <div class="rz-th"></div><span class="tag">${x.k==='CAM'?'CÁMARA':x.k==='PLACA'?'PLACA':'EN VIVO'}</span><span class="go" data-go="${x.id}" role="button" title="Al aire directo">▶</span><div class="nm"><i>${i+1}</i>${esc(x.n)}</div></button>`).join('');
  $$('#rzGrid .rz-in').forEach(b=>fill(b.querySelector('.rz-th'),byId(b.dataset.in),false));}
function tally(){const pg=pgmId();$$('#rzGrid .rz-in').forEach(b=>{b.classList.toggle('pv',b.dataset.in===PVW);b.classList.toggle('pg',b.dataset.in===pg);});
  const a=byId(PVW),b=byId(pg);$('#pvwN').textContent=a?`${a.e} ${a.n}`:'—';$('#pgmN').textContent=b?`${b.e} ${b.n}`:(C.tvOk()?'Sistema':'Sin transmisión');
  fill($('#pvwScr'),a,true);fill($('#pgmScr'),b,true);}
function setPvw(id){PVW=id;C.LS('rz-pvw',id);tally();}

/* ---------- Registro ---------- */
const LOG=JSON.parse(C.LS('log')||'[]');
function log(t){LOG.unshift([nowS(),t]);LOG.length=Math.min(LOG.length,150);C.LS('log',JSON.stringify(LOG));logPaint();}
function logPaint(){$('#log').innerHTML=LOG.map(([h,t])=>`<li><b>${esc(h)}</b>${esc(t)}</li>`).join('')||'<li>Sin movimientos todavía.</li>';}

/* ---------- Poner al aire ---------- */
const TRN={cut:'Corte',fade:'Fundido',wipe:'Barrido CUBAS TV',iris:'Iris'};
function apply(x){if(!x)return;
  if(x.k==='PLACA'){C.cmdTV('slate',{k:x.sl});S.control=true;}
  else{C.cmdTV('slate',{k:''});S.control=true;
    if(x.k==='CAM'){S.lay=x.lay;S.sw=!!x.sw;C.camList();}else{S.lay='';S.sw=false;C.cmd(x.m);}}
  C.paint();C.hola();C.pvPaint?.();setTimeout(tally,120);}
function take(id,tr=TR,why=''){const x=byId(id);if(!x)return;const prev=pgmId();
  if(!C.tvOk()){C.aviso?.('⚠️ Abre la ventana de transmisión para salir al aire.',true);$('#rzOut').textContent='Salida: ⚠️ sin ventana de transmisión';return;}
  const ms=+$('#rzMs').value||900;if(tr!=='cut'){C.cmdTV('trans',{k:tr,ms});setTimeout(()=>apply(x),ms*.48);}else apply(x);
  log(`${TRN[tr]||tr} → ${x.n}${why?' · '+why:''}`);
  if(!why&&prev&&prev!==id&&byId(prev))setPvw(prev);}   // como en vMix: lo que salió del aire queda en vista previa

/* ---------- Eventos de la interfaz ---------- */
$('#rzGrid').addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.stopPropagation();take(g.dataset.go);return;}const b=e.target.closest('[data-in]');if(b)setPvw(b.dataset.in);});
$('#rzGrid').addEventListener('dblclick',e=>{const b=e.target.closest('[data-in]');if(b&&!e.target.closest('[data-go]'))take(b.dataset.in,'cut');});
$('#rzPlay').addEventListener('click',()=>take(PVW));
$$('.rz-tr').forEach(b=>{b.classList.toggle('on',b.dataset.tr===TR);b.addEventListener('click',()=>{TR=b.dataset.tr;C.LS('rz-tr',TR);$$('.rz-tr').forEach(x=>x.classList.toggle('on',x===b));});});
/* T-bar: al cruzar la mitad cambia la entrada; al llegar al final, se suelta */
let tbDone=false;$('#rzTbar').addEventListener('input',e=>{if(!C.tvOk())return;const p=+e.target.value/100;C.cmdTV('tbar',{p});
  if(p>=.5&&!tbDone){tbDone=true;const x=byId(PVW),prev=pgmId();apply(x);log(`T-bar → ${x?.n||''}`);if(prev&&prev!==PVW&&byId(prev))setTimeout(()=>setPvw(prev),200);}});
$('#rzTbar').addEventListener('change',e=>{const v=+e.target.value;if(v>=97||v<=3){C.cmdTV('tbar',{p:0});e.target.value=0;tbDone=false;}});
let ftb=false;$('#rzFtb').addEventListener('click',()=>{ftb=!ftb;C.cmdTV('ftb',{on:ftb});$('#rzFtb').classList.toggle('on',ftb);log(ftb?'FTB: fundido a negro':'FTB: vuelve la imagen');});
/* Capas */
function ov(k,on){const R=C.last?.rz||{};
  if(k==='logo'||k==='cinta'){const v=on??!(k==='logo'?R.logo:R.cinta!==false);C.cmdTV('ov',{k,on:v});log(`Capa ${k==='logo'?'logo en esquina':'cinta'}: ${v?'ON':'OFF'}`);}
  else if(k==='rot'){S.rot=on??!S.rot;C.LS('rot',S.rot?'1':'0');const r=$('#rot');if(r)r.checked=S.rot;C.hola();C.pvPaint?.();log(`Rótulo: ${S.rot?'ON':'OFF'}`);}
  else if(k==='clima'){$('#wxShow')?.click();log('Capa clima');}
  else if(k==='hora'){C.cmdTV('hora');log('Capa hora y Polo Norte');}
  else if(k==='id'){C.shoot('id');log('ID CUBAS TV');}
  setTimeout(ovPaint,300);}
function ovPaint(){const R=C.last?.rz||{};const on={logo:!!R.logo,cinta:R.cinta!==false,rot:!!S.rot};$$('[data-ov]').forEach(b=>{if(b.dataset.ov in on)b.classList.toggle('on',on[b.dataset.ov]);});
  ftb=!!R.ftb;$('#rzFtb').classList.toggle('on',ftb);}
$$('[data-ov]').forEach(b=>b.addEventListener('click',()=>ov(b.dataset.ov)));
/* Audio */
const mv=$('#mvol');$('#rzMus').value=mv?.value||80;$('#rzMusT').textContent=$('#rzMus').value+'%';
$('#rzMus').addEventListener('input',e=>{$('#rzMusT').textContent=e.target.value+'%';if(mv){mv.value=e.target.value;mv.dispatchEvent(new Event('input'));mv.dispatchEvent(new Event('change'));}});
const talkOn=v=>{S.manual=v;$('#rzTalk').classList.toggle('on',v);C.hola();};
$('#rzTalk').addEventListener('pointerdown',()=>talkOn(true));for(const ev of ['pointerup','pointerleave','pointercancel'])$('#rzTalk').addEventListener(ev,()=>{if(S.manual)talkOn(false);});
$('#rzNarra').addEventListener('click',()=>{const n=$('#narra');if(n){n.checked=!n.checked;n.dispatchEvent(new Event('change'));}$('#rzNarra').classList.toggle('on',S.narra);});
$('#rzNarra').classList.toggle('on',S.narra);
setInterval(()=>{if(visible())$('#rzVu').style.width=Math.min(100,(window.__micp||0)*1.6)+'%';},120);
$('#rzTv').addEventListener('click',()=>$('#openTv')?.click());$('#rzDj').addEventListener('click',()=>$('#djOpen')?.click());
/* Teclado en esta pestaña: 1–9 vista previa, Enter al aire, B fundido a negro */
addEventListener('keydown',e=>{if(!visible()||e.target.closest('input,select,textarea,dialog'))return;
  if(/^[1-9]$/.test(e.key)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){const x=IN[+e.key-1];if(x){e.preventDefault();e.stopImmediatePropagation();setPvw(x.id);}}
  else if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();take(PVW);}
  else if(e.key==='b'||e.key==='B'){e.preventDefault();$('#rzFtb').click();}},true);

/* ---------- Escaleta ---------- */
let EV=JSON.parse(C.LS('eventos')||'[]'),SEL='';
$('#evIn').innerHTML=IN.map(x=>`<option value="${x.id}">${x.e} ${esc(x.n)}</option>`).join('');
function grilla(){const L=C.last;let h=L?.hoy?.length&&L.hoy[0].m!==undefined?L.hoy:null;
  if(!h&&PG())try{h=PG().dayList(null).map(x=>({h:x.h,t:x.titulo||PG().MODOS[x.modo]?.t||x.modo,e:PG().MODOS[x.modo]?.e||'',n:PG().MODOS[x.modo]?.t||'',m:x.modo}));}catch{h=[];}
  return h||[];}
function filas(){const d=today();const g=grilla().map((x,i)=>({key:'g'+i,h:x.h.length===5?x.h+':00':x.h,t:x.t,e:x.e,n:x.n,m:x.m,tipo:x.m==='colores'?'EN VIVO':'AUTO',nota:''}));
  const ev=EV.filter(x=>x.dia||x.date===d).map(x=>{const i=byId(x.inp);return {key:'e'+x.id,id:x.id,h:x.h+':00',t:i?i.n:x.inp,e:i?.e||'⚡',n:'Lanzamiento · '+(TRN[x.tr]||''),inp:x.inp,tipo:'EVENTO',nota:x.nota||'',done:x.dia?x.done===d:!!x.done};});
  const all=[...g,...ev].sort((a,b)=>a.h.localeCompare(b.h)||(a.tipo==='EVENTO')-(b.tipo==='EVENTO'));
  const gs=all.filter(x=>x.tipo!=='EVENTO');gs.forEach((x,i)=>{const nx=gs[i+1];x.fin=nx?toS(nx.h):86400;x.dur=x.fin-toS(x.h);});return all;}
let plKey='',plScrolled=false;
function plPaint(force){const now=nowS(),ns=toS(now),F=filas();let cur=null;F.forEach(x=>{if(x.tipo!=='EVENTO'&&toS(x.h)<=ns)cur=x;});
  const k=JSON.stringify(F.map(x=>[x.key,x.h,x.t,x.done]))+(cur?.key||'')+SEL;if(force||k!==plKey){plKey=k;
  $('#plRows').innerHTML=F.map((x,i)=>{const past=x.tipo==='EVENTO'?x.done:(x!==cur&&toS(x.h)<ns),st=x===cur?'AL AIRE':x.tipo==='EVENTO'?(x.done?'Lanzado':'Programado'):past?'Emitido':'Próximo';
    return `<tr class="${x===cur?'now':past?'past':''}${x.key===SEL?' sel':''}${x.tipo==='EVENTO'?' ev':''}" data-k="${x.key}"><td>${i+1}</td><td class="mono">${esc(x.h)}</td><td class="mono">${x.dur?hms(x.dur):'—'}</td>
    <td><span class="bdg${x.tipo==='EN VIVO'?' live':x.tipo==='EVENTO'?' ev':''}">${x.tipo}</span></td><td class="ty">${esc(x.n||'')}</td><td class="ti">${x.e&&!String(x.t).startsWith(x.e)?x.e+' ':''}${esc(x.t)}</td><td>${esc(x.nota)}</td>
    <td>${st}${x.tipo==='EVENTO'?` <button type="button" class="del" data-del="${x.id}" title="Quitar de la escaleta">✕</button>`:''}</td></tr>`;}).join('')||'<tr><td colspan="8">Abre la ventana de transmisión para cargar la parrilla de hoy.</td></tr>';if(!plScrolled&&cur){const r=$('#plRows tr.now');if(r&&!$('#p-prog').hidden){r.scrollIntoView({block:'center'});plScrolled=true;}}}
  /* contadores */
  const live=S.control,pg=byId(pgmId());$('#plTipo').textContent=live?'EN VIVO · TÚ':'SISTEMA';$('#plTipo').classList.toggle('live',live);
  $('#plTi').textContent=live&&pg?`${pg.e} ${pg.n}`:cur?`${cur.e||''} ${cur.t}`:'—';
  $('#plEl').textContent=live?hms((Date.now()-liveT)/1000):cur?hms(ns-toS(cur.h)):'00:00:00';
  const nx=F.find(x=>toS(x.h)>ns&&!(x.tipo==='EVENTO'&&x.done));$('#plCd').textContent=nx?hms(toS(nx.h)-ns):'--:--:--';$('#plNx').textContent=nx?`${ap12(nx.h.slice(0,5))} · ${nx.e||''} ${nx.t}`:'Fin del día';
  const ok=C.tvOk(),R=C.last?.rz||{};
  st('#o1',ok?'Conectada':'No abierta',ok?'ok':'bad');st('#o2',live?'Tú conduces':'Sistema',live?'warn':'ok');st('#o3',$('#plAuto').checked?'Activa':'Apagada',$('#plAuto').checked?'ok':'warn');
  st('#o4',R.ftb?'Negro':R.slate?'Placa: '+(SLT[R.slate]?.[0]||R.slate):'Imagen normal',R.ftb||R.slate?'warn':'ok');
  $('#plFecha').textContent='· '+hoyF.format(new Date());
  $('#rzClk').textContent=now;const oa=$('#rzOnair');oa.textContent=live?'🔴 AL AIRE · TÚ':ok?'SISTEMA AL AIRE':'FUERA DEL AIRE';oa.classList.toggle('on',live);
  $('#rzOut').textContent=ok?'Salida: ✅ ventana de transmisión conectada':'Salida: ⚠️ abre la ventana de transmisión';}
function st(id,t,c){const e=$(id);e.textContent=t;e.className='st-'+c;}
let liveT=Date.now(),wasLive=false;
$('#plRows').addEventListener('click',e=>{const d=e.target.closest('[data-del]');if(d){EV=EV.filter(x=>String(x.id)!==d.dataset.del);evSave();log('Evento quitado de la escaleta');plPaint(true);return;}
  const r=e.target.closest('tr[data-k]');if(r){SEL=r.dataset.k;plPaint(true);}});
function lanzar(x){if(!x)return;const id=x.inp||x.m;take(id==='colores'&&x.tipo!=='EVENTO'?'colores':id,TR,'escaleta');}
$('#plRows').addEventListener('dblclick',e=>{const r=e.target.closest('tr[data-k]');if(r)lanzar(filas().find(x=>x.key===r.dataset.k));});
$('#plGo').addEventListener('click',()=>{const x=filas().find(f=>f.key===SEL);if(x)lanzar(x);else C.aviso?.('Selecciona una fila de la escaleta.',true);});
$('#plNext').addEventListener('click',()=>{const ns=toS(nowS()),x=filas().find(f=>f.tipo!=='EVENTO'&&toS(f.h)>ns);if(x)lanzar(x);});
$('#plSys').addEventListener('click',()=>{C.cmdTV('slate',{k:''});if(ftb){ftb=false;C.cmdTV('ftb',{on:false});}S.control=false;S.lay='';S.sw=false;C.paint();C.hola();log('Volver a la parrilla: el sistema sigue solo');setTimeout(tally,200);});
function evSave(){C.LS('eventos',JSON.stringify(EV));}
$('#evH').value=nowS().slice(0,5);
$('#evAdd').addEventListener('click',()=>{const h=$('#evH').value;if(!/^\d\d:\d\d$/.test(h)){$('#evMsg').textContent='⚠️ Escribe la hora.';return;}
  const x={id:Date.now(),h,inp:$('#evIn').value,tr:$('#evTr').value,nota:$('#evNota').value.trim(),dia:$('#evDia').checked,date:today(),done:false};
  if(x.h<=nowS().slice(0,5)&&!x.dia){$('#evMsg').textContent='⚠️ Esa hora ya pasó hoy. Elige una hora futura o marca «Todos los días».';return;}
  EV.push(x);evSave();$('#evNota').value='';$('#evMsg').textContent=`✅ Programado a las ${ap12(h)}: ${byId(x.inp)?.n}.`;log(`Programado ${h} → ${byId(x.inp)?.n}${x.dia?' (diario)':''}`);plPaint(true);});
$('#plAuto').checked=C.LS('auto')!=='0';$('#plAuto').addEventListener('change',e=>{C.LS('auto',e.target.checked?'1':'0');log(`Automatización ${e.target.checked?'activada':'apagada'}`);});
/* Disparo de eventos a su hora (también si la hora pasó hace menos de 2 minutos) */
setInterval(()=>{const d=today(),ns=toS(nowS());
  if(S.control&&!wasLive)liveT=Date.now();wasLive=S.control;
  if($('#plAuto').checked)for(const x of EV){const done=x.dia?x.done===d:x.done;if(done||(!x.dia&&x.date!==d))continue;const t=toS(x.h+':00');
    if(ns>=t&&ns-t<120){x.done=x.dia?d:true;evSave();take(x.inp,x.tr,'evento programado'+(x.nota?': '+x.nota:''));}}
  plPaint();},1000);
/* limpieza de eventos de días pasados */
EV=EV.filter(x=>x.dia||x.date>=today());evSave();

/* ---------- Comandos rápidos (16) ---------- */
const MAC=[['🟠','Logo','ON',()=>ov('logo',true)],['⚪','Logo','OFF',()=>ov('logo',false)],['🏷','Rótulo','ON',()=>ov('rot',true)],['🏷','Rótulo','OFF',()=>ov('rot',false)],
  ['📜','Cinta','ON',()=>ov('cinta',true)],['📜','Cinta','OFF',()=>ov('cinta',false)],['🌦','Clima','al aire',()=>ov('clima')],['🕒','Hora','al aire',()=>ov('hora')],
  ['📺','ID CUBAS TV','cuña',()=>ov('id')],['☕','Ya volvemos','placa',()=>take('sl-volvemos')],['✖','Quitar placa','',()=>{C.cmdTV('slate',{k:''});log('Placa quitada');}],['⬛','Negro','FTB',()=>$('#rzFtb').click()],
  ['📹','Cámara 1','al aire',()=>take('cam1')],['🪟','Cámara + programa','al aire',()=>take('pip')],['🎵','Cortina','cuña',()=>{C.shoot('cortina');log('Cuña: cortina');}],['↩','Devolver','al sistema',()=>$('#plSys').click()]];
$('#mac').innerHTML=MAC.map((m,i)=>`<button type="button" data-mac="${i}">${i+1} · ${m[0]} ${esc(m[1])}<small>${esc(m[2])}</small></button>`).join('');
$('#mac').addEventListener('click',e=>{const b=e.target.closest('[data-mac]');if(b)MAC[+b.dataset.mac][3]();});

/* ---------- Ciclo ---------- */
document.addEventListener('consola-estado',()=>{if(visible()){tally();ovPaint();}});
new MutationObserver(()=>{if(!$('#p-prog').hidden){plScrolled=false;plPaint(true);}}).observe($('#p-prog'),{attributes:true,attributeFilter:['hidden']});
const obs=new MutationObserver(()=>{if(visible()){$('#pvwScr')._k=$('#pgmScr')._k='';grid();tally();ovPaint();}else camStopAll();});obs.observe($('#p-rz'),{attributes:true,attributeFilter:['hidden']});
grid();tally();logPaint();plPaint(true);ovPaint();
})();
