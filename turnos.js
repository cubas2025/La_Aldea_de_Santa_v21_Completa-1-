/* 📅 Turnos de los locutores (Consola del presentador)
   El horario se guarda en hora de Perú (supabase/actualizacion-turnos.sql) y aquí se ve en la hora del país de cada locutor.
   Solo el creador agrega o quita turnos. El mando (quién transmite) lo maneja radio-consola.js. */
(()=>{
'use strict';
const $=s=>document.querySelector(s),box=$('#rdTurnos');if(!box)return;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DIAS=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'],ORD=[1,2,3,4,5,6,0];
const limaYmd=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'});
const hLocal=new Intl.DateTimeFormat('es-PE',{hour:'numeric',minute:'2-digit',hour12:true}),dLocal=new Intl.DateTimeFormat('es-PE',{weekday:'short'});
const lugar=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replace(/_/g,' ');}catch{return 'tu ciudad';}})();
/* La próxima fecha (en Perú) que cae en ese día de la semana, a esa hora */
function fecha(dia,h){const b=new Date(limaYmd.format(new Date())+'T12:00:00Z');b.setUTCDate(b.getUTCDate()+((dia-b.getUTCDay()+7)%7));return new Date(b.toISOString().slice(0,10)+'T'+h+':00-05:00');}
const igualPeru=()=>hLocal.format(fecha(1,'12:00'))===new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',hour:'numeric',minute:'2-digit',hour12:true}).format(fecha(1,'12:00'));
const peru=h=>{const [H,M]=h.split(':').map(Number);return `${H%12||12}:${String(M).padStart(2,'0')} ${H<12?'am':'pm'}`;};
let admin=false,filas=[],cargado=0;
const msg=(t,mal)=>{const e=$('#tuMsg');e.textContent=t;e.classList.toggle('bad',!!mal);};
async function cli(){const db=window.ALDEA_DB;if(!db?.configured)throw new Error('Supabase no está conectado.');return db.locutorClient();}
const falta=e=>/PGRST202|42883|42P01|PGRST205/.test(e?.code||'')?new Error('Falta activar los turnos: ejecuta supabase/actualizacion-turnos.sql en Supabase.'):e;
function pinta(){const P=igualPeru();$('#tuZona').textContent=P?'Horas de Perú.':`Horas de ${lugar} (entre paréntesis, la de Perú).`;
  $('#tuLista').innerHTML=filas.map(t=>{const ds=ORD.filter(d=>t.dias.includes(d)),i0=fecha(ds[0]??1,t.inicio),f0=fecha(ds[0]??1,t.fin);
    const dias=ds.length===7?'Todos los días':ds.map(d=>{const x=dLocal.format(fecha(d,t.inicio)).replace('.','');return x[0].toUpperCase()+x.slice(1);}).join(', ');
    return `<li class="${t.mio?'mio':''}"><div><b>${esc(t.nombre)}${t.mio?' · tú':''}</b>${t.programa?` · ${esc(t.programa)}`:''}<small>${esc(dias)} · ${hLocal.format(i0)} a ${hLocal.format(f0)}${P?'':` (${peru(t.inicio)} a ${peru(t.fin)})`}</small>${t.correo?`<small>${esc(t.correo)}</small>`:''}</div>${admin?`<button type="button" data-quita="${t.id}" aria-label="Quitar el turno de ${esc(t.nombre)}">✕</button>`:''}</li>`;}).join('')||'<li class="nada">Todavía no hay turnos. Sin turnos, la radio se toma cuando está libre o cuando te ceden el mando.</li>';}
async function carga(){try{const c=await cli();const {data,error}=await c.rpc('radio_horario');if(error)throw falta(error);filas=data||[];cargado=Date.now();
    {const a=await c.rpc('radio_locutores');admin=!a.error;$('#tuForm').hidden=!admin;
      if(admin){const s=$('#tuCorreo'),v=s.value;s.innerHTML='<option value="">Elige el correo del locutor…</option>'+(a.data||[]).map(x=>`<option>${esc(x.correo)}</option>`).join('');s.value=v;}}
    pinta();msg('');}
  catch(e){msg(e.message||String(e),true);}}
$('#tuDias').innerHTML=ORD.map(d=>`<label><input type="checkbox" value="${d}"><span>${DIAS[d]}</span></label>`).join('');
$('#tuForm').addEventListener('submit',async e=>{e.preventDefault();
  const t={correo:$('#tuCorreo').value.trim().toLowerCase(),nombre:$('#tuNombre').value.trim().slice(0,40),programa:$('#tuProg').value.trim().slice(0,60),dias:[...document.querySelectorAll('#tuDias input:checked')].map(x=>+x.value),inicio:$('#tuIni').value,fin:$('#tuFin').value};
  if(!t.correo||!t.nombre||!t.dias.length||!t.inicio||!t.fin)return msg('✍️ Elige el correo, escribe el nombre y marca los días y las horas.',true);
  if(t.inicio===t.fin)return msg('La hora de inicio y la de fin no pueden ser iguales.',true);
  const b=$('#tuForm button[type=submit]');b.disabled=true;
  try{const c=await cli();const {error}=await c.from('radio_turnos').insert(t);if(error)throw falta(error);$('#tuNombre').value=$('#tuProg').value='';document.querySelectorAll('#tuDias input').forEach(x=>x.checked=false);await carga();msg('✅ Turno guardado.');}
  catch(x){msg('No se pudo guardar: '+(x.message||x),true);}finally{b.disabled=false;}});
$('#tuLista').addEventListener('click',async e=>{const b=e.target.closest('[data-quita]');if(!b)return;
  if(!b.dataset.ok){b.dataset.ok='1';b.textContent='¿Quitar?';setTimeout(()=>{if(b.isConnected){b.textContent='✕';delete b.dataset.ok;}},4000);return;}
  try{const c=await cli();const {error}=await c.from('radio_turnos').delete().eq('id',+b.dataset.quita);if(error)throw falta(error);await carga();msg('Turno quitado.');}catch(x){msg('No se pudo quitar: '+(x.message||x),true);}});
box.addEventListener('toggle',()=>{if(box.open)carga();});
setInterval(()=>{if(box.open&&!$('#radioP').hidden&&Date.now()-cargado>60000)carga();},15000);
})();
