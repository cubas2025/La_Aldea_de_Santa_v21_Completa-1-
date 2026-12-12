/* 💬 Mensajes del público a la radio · bandeja del locutor (Consola del presentador)
   Llegan desde la web y CUBASTV Music mientras la radio está al aire (supabase/actualizacion-mensajes-radio.sql).
   Nada sale en pantalla sin que toques «📺 Mostrar»: entonces pasa a la cinta «📜 EN VIVO» de la transmisión. */
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const list=$('#rdMsgs'),stx=$('#rdMsgSt'),badge=$('#rdMsgN'),btn=$('#radioBtn');if(!list)return;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let rows=[],seen=new Set(),first=true,busy=false,okDb=true,ding=null;
async function sb(){const db=window.ALDEA_DB;if(!db?.configured)throw new Error('Supabase no está conectado.');
  if(!(await db.adminVerified?.()))throw new Error('Entra primero a /admin en este navegador para leer los mensajes.');return db.adminClient();}
function beep(){try{ding=ding||new AudioContext();const o=ding.createOscillator(),g=ding.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,ding.currentTime);
  g.gain.exponentialRampToValueAtTime(.15,ding.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,ding.currentTime+.35);o.connect(g).connect(ding.destination);o.start();o.stop(ding.currentTime+.4);}catch{}}
function paint(){const nuevos=rows.filter(r=>r.estado==='nuevo').length;
  badge.hidden=!nuevos;badge.textContent=nuevos;
  let b=btn?.querySelector('.rd-badge');if(btn&&!b){b=document.createElement('em');b.className='rd-badge';btn.append(b);}
  if(b){b.hidden=!nuevos;b.textContent=nuevos;}
  if(!rows.length){list.innerHTML='<li class="empty">Aún no hay mensajes. Llegan aquí mientras la radio está al aire.</li>';return;}
  list.innerHTML=rows.map(r=>{const h=new Date(r.creado).toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'});
    return `<li class="m ${r.estado}" data-id="${r.id}"><div class="mh"><b>${esc(r.nombre)}</b><small>${r.origen==='music'?'🎵 Music':'🌐 Web'} · ${h}${r.cuenta?` · ${esc(r.cuenta)}`:''}</small></div>
<p>${esc(r.texto)}</p><div class="mb">${r.estado==='pantalla'?'<span class="tag">📺 En pantalla</span>':`<button type="button" data-a="show" title="Pasar a la cinta «📜 EN VIVO» de la transmisión">📺 Mostrar</button>`}
${r.estado==='nuevo'?'<button type="button" data-a="read">✓ Leído</button>':''}<button type="button" data-a="del" title="Borrar">🗑</button><button type="button" data-a="block" title="Bloquear a esta persona">🚫</button></div></li>`;}).join('');}
async function load(){if(busy)return;busy=true;
  try{const c=await sb();const desde=new Date(Date.now()-6*3600e3).toISOString();
    const {data,error}=await c.from('radio_mensajes').select('id,creado,nombre,texto,origen,cuenta,clave,estado').neq('estado','borrado').gte('creado',desde).order('creado',{ascending:false}).limit(40);
    if(error)throw new Error(/relation|does not exist|schema cache/i.test(error.message)?'Para activar los mensajes ejecuta supabase/actualizacion-mensajes-radio.sql en Supabase (una sola vez).':error.message);
    okDb=true;const nuevos=(data||[]).filter(r=>r.estado==='nuevo'&&!seen.has(r.id));
    (data||[]).forEach(r=>seen.add(r.id));if(nuevos.length&&!first)beep();first=false;
    rows=data||[];paint();if(stx.textContent.startsWith('⚠️'))stx.textContent='';}
  catch(e){okDb=false;stx.textContent='⚠️ '+(e.message||'No se pudieron leer los mensajes.');}
  busy=false;}
async function act(id,a){const r=rows.find(x=>String(x.id)===String(id));if(!r)return;
  try{const c=await sb();
    if(a==='show'){const {error}=await c.from('franja_en_vivo').insert({tipo:'frase',texto:`💬 ${r.nombre}: ${r.texto}`.slice(0,200)});if(error)throw error;await c.from('radio_mensajes').update({estado:'pantalla'}).eq('id',r.id);stx.textContent=`📺 El mensaje de ${r.nombre} pasa por la cinta de la transmisión.`;}
    else if(a==='read')await c.from('radio_mensajes').update({estado:'leido'}).eq('id',r.id);
    else if(a==='del')await c.from('radio_mensajes').update({estado:'borrado'}).eq('id',r.id);
    else if(a==='block'){if(!confirm(`¿Bloquear a «${r.nombre}»? Ya no podrá enviar mensajes a la radio.`))return;
      await c.from('radio_bloqueados').upsert({clave:r.clave});await c.from('radio_mensajes').update({estado:'borrado'}).eq('clave',r.clave);stx.textContent=`🚫 ${r.nombre} quedó bloqueado.`;}
    load();}
  catch(e){stx.textContent='⚠️ '+(e.message||'No se pudo hacer.');}}
list.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;act(b.closest('[data-id]').dataset.id,b.dataset.a);});
$('#rdMsgRef')?.addEventListener('click',load);
setInterval(()=>{if(window.RADIO_APP?.on||!$('#radioP')?.hidden)load();},5000);
setTimeout(load,1500);
})();
