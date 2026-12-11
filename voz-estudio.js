/* 🎙 Estudio de voz: grabas con tu micrófono, texto por texto, todo lo que dice el narrador (cuentos y series), como un
   teleprónter. Cada grabación se guarda en Supabase (carpeta «voz-narrador» + tabla voz_narrador) y desde ese momento
   el en vivo usa tu voz en ese texto en lugar de la voz de la computadora. Lo que no grabes sigue con la voz de siempre.
   Se abre desde el Panel del creador: en-vivo-youtube.html?voz=1&silencio=1&obs=1 (requiere entrar antes a /admin).
   Teclas: Espacio = grabar / detener · Enter = guardar y seguir · P = escuchar · ← → = texto anterior / siguiente. */
(() => {
'use strict';
const params=new URLSearchParams(location.search);
if(params.get('voz')!=='1')return;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mmss=ms=>{const s=Math.max(0,Math.round(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const MIME=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4','audio/webm'].find(m=>window.MediaRecorder?.isTypeSupported?.(m))||'';
const EXT=/mp4/.test(MIME)?'m4a':/ogg/.test(MIME)?'ogg':'webm';
let G=[],gi=0,ii=0,pi=0,sb=null,stream=null,rec=null,chunks=[],t0=0,take=null,meterT=0,actx=null,busy=false;

const css=document.createElement('style');css.textContent=`
.vz{position:fixed;inset:0;z-index:2147483000;display:grid;grid-template-columns:minmax(250px,330px) 1fr;background:#0b1020;color:#f4f1ea;font:16px/1.5 system-ui,'DM Sans',sans-serif}
.vz aside{overflow:auto;border-right:1px solid #ffffff1f;padding:14px}.vz main{overflow:auto;padding:22px 28px;display:flex;flex-direction:column;gap:14px}
.vz h1{margin:0;font-size:22px;color:#ffd76a}.vz h2{margin:0;font-size:18px}.vz small,.vz .fine{opacity:.78;font-size:13px}
.vz input,.vz select{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:9px;border:1px solid #ffffff40;background:#1a2238;color:#fff;font:inherit}
.vz details{margin:6px 0}.vz summary{cursor:pointer;font-weight:700;padding:4px 0}
.vz .it{display:block;width:100%;text-align:left;padding:6px 8px;margin:2px 0;border:0;border-radius:8px;background:none;color:inherit;font:inherit;font-size:14px;cursor:pointer}
.vz .it:hover{background:#ffffff14}.vz .it.on{background:#2a3554}.vz .it b{float:right;font-weight:600;opacity:.8}.vz .it.full b{color:#7ee2a0}
.vz .parts{display:flex;flex-wrap:wrap;gap:6px}.vz .parts button{padding:5px 10px;border-radius:20px;border:1px solid #ffffff33;background:#151c31;color:#fff;font:inherit;font-size:13px;cursor:pointer}
.vz .parts button.ok{border-color:#3fbf73;background:#16392a}.vz .parts button.on{outline:2px solid #ffd76a}
.vz .prompt{font-size:clamp(24px,2.6vw,38px);line-height:1.55;background:#fffaf0;color:#2a1418;border-radius:18px;padding:26px 30px;max-height:52vh;overflow:auto;font-family:Georgia,'Cormorant Garamond',serif}
.vz .ctl{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.vz .ctl button{padding:11px 16px;border-radius:11px;border:0;background:#2a3554;color:#fff;font:inherit;font-weight:700;cursor:pointer}
.vz .ctl button.rec{background:#d3233a}.vz .ctl button.rec.live{animation:vzp 1s infinite}.vz .ctl button.save{background:#1f6f43}.vz .ctl button:disabled{opacity:.4;cursor:not-allowed}
@keyframes vzp{50%{box-shadow:0 0 0 8px #d3233a55}}
.vz .meter{width:180px;height:12px;border-radius:6px;background:#ffffff1f;overflow:hidden}.vz .meter i{display:block;height:100%;width:0;background:linear-gradient(90deg,#3fbf73,#ffd76a,#d3233a)}
.vz .st{min-height:1.5em;font-weight:600}.vz .st.err{color:#ff9a9a}.vz .bar{height:8px;border-radius:4px;background:#ffffff1f;overflow:hidden}.vz .bar i{display:block;height:100%;background:#3fbf73}
@media (max-width:800px){.vz{grid-template-columns:1fr}.vz aside{max-height:34vh;border-right:0;border-bottom:1px solid #ffffff1f}}`;
document.head.append(css);
const root=document.createElement('div');root.className='vz';root.setAttribute('role','application');root.setAttribute('aria-label','Estudio de voz');
root.innerHTML=`<aside><h1>🎙 Estudio de voz</h1><p class="fine" id="vz-tot">Cargando los textos…</p><input id="vz-q" placeholder="Buscar cuento o episodio" aria-label="Buscar"><div id="vz-list"></div></aside>
<main><div><small id="vz-where"></small><h2 id="vz-title">Cargando…</h2></div><div class="parts" id="vz-parts"></div>
<div class="prompt" id="vz-text" aria-live="polite"></div>
<div class="ctl"><button type="button" class="rec" id="vz-rec">⏺ Grabar</button><button type="button" id="vz-play" disabled>▶ Escuchar</button><button type="button" class="save" id="vz-save" disabled>💾 Guardar y seguir</button><button type="button" id="vz-prev">◀</button><button type="button" id="vz-next">▶</button><button type="button" id="vz-del" hidden>🗑 Borrar mi grabación</button><span class="meter" aria-hidden="true"><i id="vz-lvl"></i></span><span id="vz-time"></span></div>
<p class="st" id="vz-st" role="status"></p>
<label class="fine">Micrófono <select id="vz-mic"><option value="">Predeterminado</option></select></label>
<p class="fine">Consejos: habla a un palmo del micrófono, en un cuarto sin eco (con cortinas o ropa cerca suena mejor) y deja un segundo de silencio al empezar y al terminar. Lee con la emoción del cuento, como si se lo contaras a un niño. <b>Teclas:</b> Espacio graba/detiene · Enter guarda y sigue · P escucha · ← → cambian de texto. Lo que no grabes sigue con la voz de la computadora.</p></main>`;
document.body.append(root);
const $=s=>root.querySelector(s);
const st=(t,err)=>{const e=$('#vz-st');e.textContent=t;e.classList.toggle('err',!!err);};
const VZ=()=>window.ALDEA_VOZ;
const has=x=>VZ()?.map.has(VZ().key(x));
const cur=()=>G[gi]?.items[ii];

function list(){
  const q=$('#vz-q').value.trim().toLowerCase();let tot=0,done=0;
  $('#vz-list').innerHTML=G.map((g,a)=>{const its=g.items.map((it,b)=>{const n=it.parts.length,k=it.parts.filter(p=>has(p.x)).length;tot+=n;done+=k;
      if(q&&!it.t.toLowerCase().includes(q))return '';return `<button type="button" class="it${a===gi&&b===ii?' on':''}${k===n?' full':''}" data-g="${a}" data-i="${b}">${esc(it.t)}<b>${k}/${n}</b></button>`;}).join('');
    return `<details${a===gi||q?' open':''}><summary>${esc(g.g)}</summary>${its}</details>`;}).join('');
  $('#vz-tot').textContent=`${done} de ${tot} textos con tu voz (${tot?Math.round(done/tot*100):0} %).`;
}
function show(){
  const it=cur();if(!it)return;const p=it.parts[pi];
  $('#vz-where').textContent=G[gi].g;$('#vz-title').textContent=it.t;
  $('#vz-parts').innerHTML=it.parts.map((x,k)=>`<button type="button" data-p="${k}" class="${has(x.x)?'ok':''}${k===pi?' on':''}">${esc(x.n)}</button>`).join('');
  $('#vz-text').textContent=p.x;$('#vz-text').scrollTop=0;
  take=null;$('#vz-save').disabled=true;$('#vz-play').disabled=!has(p.x);$('#vz-del').hidden=!has(p.x);
  $('#vz-time').textContent=has(p.x)?`✔ Ya tiene tu voz (${mmss(VZ().map.get(VZ().key(p.x)).dur)})`:`≈ ${mmss(String(p.x).split(/\s+/).length*430)} de lectura`;
  list();
}
function move(d){const it=cur();if(!it)return;pi+=d;
  if(pi>=it.parts.length){pi=0;ii++;if(ii>=G[gi].items.length){ii=0;gi=(gi+1)%G.length;}}
  if(pi<0){ii--;if(ii<0){gi=(gi-1+G.length)%G.length;ii=G[gi].items.length-1;}pi=G[gi].items[ii].parts.length-1;}
  show();}
async function mic(){
  if(stream)return stream;
  const id=$('#vz-mic').value;
  stream=await navigator.mediaDevices.getUserMedia({audio:{deviceId:id?{exact:id}:undefined,channelCount:1,echoCancellation:false,noiseSuppression:true,autoGainControl:true}});
  try{const ds=await navigator.mediaDevices.enumerateDevices(),sel=$('#vz-mic'),v=sel.value;
    sel.innerHTML='<option value="">Predeterminado</option>'+ds.filter(d=>d.kind==='audioinput').map(d=>`<option value="${esc(d.deviceId)}">${esc(d.label||'Micrófono')}</option>`).join('');sel.value=v;}catch{}
  actx=actx||new AudioContext();const an=actx.createAnalyser();an.fftSize=512;actx.createMediaStreamSource(stream).connect(an);const buf=new Float32Array(an.fftSize);
  clearInterval(meterT);meterT=setInterval(()=>{an.getFloatTimeDomainData(buf);let s=0;for(const v of buf)s+=v*v;$('#vz-lvl').style.width=Math.min(100,Math.sqrt(s/buf.length)*400)+'%';
    if(rec)$('#vz-time').textContent='⏺ '+mmss(performance.now()-t0);},100);
  return stream;
}
async function toggle(){
  if(busy)return;
  if(rec){rec.stop();return;}
  try{await mic();}catch(e){st('No se pudo usar el micrófono: '+e.message+'. Dale permiso en el candado de la barra de direcciones.',true);return;}
  chunks=[];rec=new MediaRecorder(stream,{...(MIME?{mimeType:MIME}:{}),audioBitsPerSecond:96000});
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  rec.onstop=()=>{const dur=performance.now()-t0;take={blob:new Blob(chunks,{type:MIME||'audio/webm'}),dur};rec=null;
    $('#vz-rec').classList.remove('live');$('#vz-rec').textContent='⏺ Grabar de nuevo';$('#vz-save').disabled=false;$('#vz-play').disabled=false;
    $('#vz-time').textContent=`Toma de ${mmss(dur)}`;st('Escúchala con «▶ Escuchar». Si te gusta, «💾 Guardar y seguir» (Enter).');};
  t0=performance.now();rec.start();$('#vz-rec').classList.add('live');$('#vz-rec').textContent='⏹ Detener';st('Grabando… lee el texto con calma.');
}
let player=null;
function play(){player?.pause();const p=cur().parts[pi];
  const src=take?URL.createObjectURL(take.blob):VZ().map.get(VZ().key(p.x))?.url;if(!src)return;player=new Audio(src);player.play().catch(()=>{});}
async function admin(){
  if(sb)return sb;const db=window.ALDEA_DB;
  if(!db?.configured||!db.adminClient)throw new Error('Supabase no está conectado.');
  if(!(await db.adminVerified?.()))throw new Error('Entra primero a /admin en este navegador con tu correo de administrador.');
  return sb=await db.adminClient();
}
async function save(){
  if(!take||busy)return;busy=true;$('#vz-save').disabled=true;st('Guardando tu voz…');
  const p=cur().parts[pi],key=VZ().key(p.x);
  try{const c=await admin();
    const {data:old}=await c.from('voz_narrador').select('ruta').eq('clave',key).maybeSingle();
    const ruta=`${key}-${Date.now()}.${EXT}`;
    const up=await c.storage.from('voz-narrador').upload(ruta,take.blob,{contentType:(MIME||'audio/webm').split(';')[0],upsert:false});if(up.error)throw up.error;
    const {error}=await c.from('voz_narrador').upsert({clave:key,ruta,dur_ms:Math.round(take.dur),titulo:`${cur().t} · ${p.n}`.slice(0,200),texto:String(p.x).slice(0,400),actualizado:new Date().toISOString()});
    if(error){await c.storage.from('voz-narrador').remove([ruta]);throw error;}
    if(old?.ruta&&old.ruta!==ruta)c.storage.from('voz-narrador').remove([old.ruta]).then(()=>{},()=>{});
    VZ().map.set(key,{url:c.storage.from('voz-narrador').getPublicUrl(ruta).data.publicUrl,dur:Math.round(take.dur)});
    st('✅ Guardado. Desde ahora el en vivo usa tu voz en este texto.');busy=false;take=null;$('#vz-rec').textContent='⏺ Grabar';move(1);
  }catch(e){busy=false;$('#vz-save').disabled=false;
    st(/relation|does not exist|schema cache|bucket/i.test(e.message||'')?'Falta preparar Supabase: ejecuta supabase/actualizacion-voz-narrador.sql (te lo explico en el Panel del creador).':'No se pudo guardar: '+(e.message||e),true);}
}
async function del(){
  const p=cur().parts[pi],key=VZ().key(p.x);if(!confirm('¿Borrar tu grabación de este texto? Volverá la voz de la computadora.'))return;
  try{const c=await admin();const {data:old}=await c.from('voz_narrador').select('ruta').eq('clave',key).maybeSingle();
    const {error}=await c.from('voz_narrador').delete().eq('clave',key);if(error)throw error;
    if(old?.ruta)await c.storage.from('voz-narrador').remove([old.ruta]);VZ().map.delete(key);st('Grabación borrada.');show();}catch(e){st('No se pudo borrar: '+(e.message||e),true);}
}
$('#vz-rec').addEventListener('click',toggle);$('#vz-play').addEventListener('click',play);$('#vz-save').addEventListener('click',save);$('#vz-del').addEventListener('click',del);
$('#vz-prev').addEventListener('click',()=>move(-1));$('#vz-next').addEventListener('click',()=>move(1));
$('#vz-q').addEventListener('input',list);
$('#vz-mic').addEventListener('change',()=>{stream?.getTracks().forEach(t=>t.stop());stream=null;mic().catch(()=>{});});
$('#vz-list').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b||rec)return;gi=+b.dataset.g;ii=+b.dataset.i;pi=0;show();});
$('#vz-parts').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b||rec)return;pi=+b.dataset.p;show();});
addEventListener('keydown',e=>{if(e.target.closest?.('input,select'))return;
  if(e.code==='Space'){e.preventDefault();toggle();}else if(e.key==='Enter'){e.preventDefault();save();}
  else if(e.key==='p'||e.key==='P')play();else if(e.key==='ArrowRight'&&!rec)move(1);else if(e.key==='ArrowLeft'&&!rec)move(-1);});
(async()=>{
  for(let k=0;k<200&&!(window.ALDEA_GUIONES&&window.ALDEA_VOZ);k++)await new Promise(r=>setTimeout(r,100));
  if(!window.ALDEA_GUIONES){st('No se pudieron cargar los textos. Recarga la página.',true);return;}
  G=window.ALDEA_GUIONES();await window.ALDEA_VOZ.reload();show();
  admin().then(()=>st('Listo. Toca «⏺ Grabar» (o Espacio) y lee el texto.')).catch(e=>st(e.message,true));
})();
})();
