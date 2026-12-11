/* 🎛 Consola del presentador: habla con la ventana de transmisión (en-vivo-youtube.html / en-vivo-vertical.html abiertas
   en este mismo navegador) por BroadcastChannel «aldea-conductor». Manda un latido cada 1,5 s con el estado del control;
   si deja de llegar 12 s (cerraste la consola), la transmisión vuelve sola al sistema. */
(() => {
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(!window.BroadcastChannel){document.body.innerHTML='<p style="padding:20px">Este navegador no sirve para la consola. Usa Edge o Chrome actualizados.</p>';return;}
const ch=new BroadcastChannel('aldea-conductor');
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem('aldea-consola-'+k);localStorage.setItem('aldea-consola-'+k,v);}catch{}return null;};
const S={control:false,manual:false,autoOn:true,autoT:0,narra:false,lay:'',d1:LS('cam1')||'',d2:LS('cam2')||'',mirror:LS('mirror')!=='0',rot:LS('rot')!=='0',n1:LS('n1')??'cubas.ia',n2:LS('n2')??''};
let seen=0,paused=false,lista=[],cur=-1,pide=true;
const hablar=()=>S.manual||(S.autoOn&&performance.now()-S.autoT<900);
function hola(){ch.postMessage({t:'hola',control:S.control,hablar:hablar(),narra:S.narra,pide,
  cam:{on:!!S.lay,layout:S.lay,d1:S.d1,d2:S.d2,mirror:S.mirror},rot:{on:S.rot,n1:S.n1.trim(),n2:S.n2.trim()}});pide=false;}
setInterval(hola,1500);
let lastTalk=false;setInterval(()=>{const h=hablar();if(h!==lastTalk){lastTalk=h;$('#talk').classList.toggle('on',h&&S.control);hola();}},120);
ch.onmessage=e=>{const d=e.data;if(!d||d.t!=='estado')return;seen=Date.now();
  if(d.lista){lista=d.lista;}cur=d.i;paused=!!d.paused;
  $('#song').innerHTML=d.song?`▶ Suena: <strong>${esc(d.song)}</strong>${paused?' (en pausa)':''}`:'—';$('#pp').textContent=paused?'▶ Reproducir':'⏸ Pausa';
  $('#songs').innerHTML=lista.map((t,i)=>`<li data-i="${i}" class="${i===cur?'now':''}">${esc(t)}</li>`).join('');
  $('#camErr').textContent=d.camErr||'';if(document.activeElement!==$('#mvol'))$('#mvol').value=d.musica;
  const e2=$('#estado');e2.className='';e2.innerHTML=`Transmisión: <b>conectada</b> · ${esc(d.titulo||d.mode||'')}${d.on?' · 🎛 <b>tú tienes el control</b>':' · 🤖 sistema'}`;};
setInterval(()=>{if(Date.now()-seen>6000){const e=$('#estado');e.className='off';e.innerHTML='Transmisión: <b>no encontrada</b> · abre la ventana de transmisión en este navegador (Panel del creador → «Abrir horizontal»)';}},2000);
ch.postMessage({t:'quien'});

function paint(){$('#take').classList.toggle('on',S.control);$('#take').textContent=S.control?'↩ Devolver al sistema':'🎛 Tomar el control';
  $$('[data-lay]').forEach(b=>b.classList.toggle('on',b.dataset.lay===S.lay));document.title=(S.control?'🔴 ':'')+'🎛 Consola del presentador · La aldea mágica';}
$('#take').addEventListener('click',()=>{S.control=!S.control;if(!S.control)S.lay='';pide=true;paint();hola();});
$$('[data-lay]').forEach(b=>b.addEventListener('click',async()=>{S.lay=b.dataset.lay;if(S.lay&&!S.control)S.control=true;paint();hola();if(S.lay)await camList();}));
/* Hablar: botón o barra espaciadora (mantener) */
const talk=$('#talk');
talk.addEventListener('pointerdown',()=>{S.manual=true;});['pointerup','pointerleave','pointercancel'].forEach(t=>talk.addEventListener(t,()=>{S.manual=false;}));
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.target.closest('input,select,button')){e.preventDefault();S.manual=true;}});
addEventListener('keyup',e=>{if(e.code==='Space')S.manual=false;});
$('#auto').addEventListener('change',e=>{S.autoOn=e.target.checked;if(S.autoOn)micOn();});
$('#narra').addEventListener('change',e=>{S.narra=e.target.checked;hola();});
/* Detección de voz con el micrófono (no se transmite: solo mide el nivel) */
let micS=null,meterT=0;
async function micOn(){
  try{micS?.getTracks().forEach(t=>t.stop());const id=$('#mic').value;
    micS=await navigator.mediaDevices.getUserMedia({audio:{deviceId:id?{exact:id}:undefined,echoCancellation:true,noiseSuppression:true}});
    const ac=new AudioContext(),an=ac.createAnalyser();an.fftSize=1024;ac.createMediaStreamSource(micS).connect(an);const buf=new Float32Array(an.fftSize);
    clearInterval(meterT);meterT=setInterval(()=>{an.getFloatTimeDomainData(buf);let s=0;for(const v of buf)s+=v*v;const r=Math.sqrt(s/buf.length),pct=Math.min(100,r*400);
      $('#lvl').style.width=pct+'%';const thr=+$('#sens').value;if(pct>thr*2.2)S.autoT=performance.now();$('#lvlTxt').textContent=pct>thr*2.2?'hablando':'';},60);
    await devs();
  }catch(e){$('#lvlTxt').textContent='Sin micrófono: '+e.message;}
}
$('#mic').addEventListener('change',micOn);
/* Cámaras */
async function devs(){
  const ds=await navigator.mediaDevices.enumerateDevices();
  const cams=ds.filter(d=>d.kind==='videoinput'),mics=ds.filter(d=>d.kind==='audioinput');
  const fill=(sel,list,v,def)=>{sel.innerHTML=(def?`<option value="">${def}</option>`:'')+list.map((d,i)=>`<option value="${esc(d.deviceId)}">${esc(d.label||`Cámara ${i+1}`)}</option>`).join('');if([...sel.options].some(o=>o.value===v))sel.value=v;};
  fill($('#cam1'),cams,S.d1,'Predeterminada');fill($('#cam2'),cams,S.d2,'Predeterminada');
  const mv=$('#mic').value;fill($('#mic'),mics,mv,'Predeterminado');
}
let camAsked=false;
async function camList(){if(camAsked)return;camAsked=true;try{const s=await navigator.mediaDevices.getUserMedia({video:true});s.getTracks().forEach(t=>t.stop());}catch{}await devs();}
$('#cam1').addEventListener('change',e=>{S.d1=e.target.value;LS('cam1',S.d1);hola();});
$('#cam2').addEventListener('change',e=>{S.d2=e.target.value;LS('cam2',S.d2);hola();});
$('#cam1').addEventListener('focus',camList);$('#cam2').addEventListener('focus',camList);
$('#mirror').checked=S.mirror;$('#mirror').addEventListener('change',e=>{S.mirror=e.target.checked;LS('mirror',S.mirror?'1':'0');hola();});
/* Rótulo */
$('#n1').value=S.n1;$('#n2').value=S.n2;$('#rot').checked=S.rot;
$('#n1').addEventListener('input',e=>{S.n1=e.target.value;LS('n1',S.n1);hola();});
$('#n2').addEventListener('input',e=>{S.n2=e.target.value;LS('n2',S.n2);hola();});
$('#rot').addEventListener('change',e=>{S.rot=e.target.checked;LS('rot',S.rot?'1':'0');hola();});
/* Música y programa */
const cmd=(c,x={})=>ch.postMessage({t:'cmd',cmd:c,...x});
$$('[data-dj]').forEach(b=>b.addEventListener('click',()=>cmd(b.dataset.dj)));
$('#pp').addEventListener('click',()=>cmd(paused?'dj-play':'dj-pause'));
$('#songs').addEventListener('click',e=>{const li=e.target.closest('[data-i]');if(li)cmd('dj-song',{i:+li.dataset.i});});
$('#mvol').addEventListener('input',e=>cmd('musicvol',{v:+e.target.value,show:true}));
$$('[data-m]').forEach(b=>b.addEventListener('click',()=>cmd(b.dataset.m)));
addEventListener('pagehide',()=>{S.control=false;S.lay='';hola();});
/* 🌐 En la web: renueva transmision.conduce_hasta cada 45 s mientras tienes el control (vence a los 2 min si cierras). */
$('#ytl').value=LS('ytl')||'';$('#web').checked=LS('web')!=='0';
$('#ytl').addEventListener('change',e=>{LS('ytl',e.target.value.trim());webSync(true);});
$('#web').addEventListener('change',e=>{LS('web',e.target.checked?'1':'0');webSync(true);});
let webOn=false,webT=0,sbA=null;
async function adm(){if(sbA)return sbA;const db=window.ALDEA_DB;if(!db?.configured)throw new Error('Supabase no está conectado.');
  if(!(await db.adminVerified?.()))throw new Error('Entra primero a /admin en este navegador para mostrar tu en vivo en la web.');return sbA=await db.adminClient();}
async function webSync(force){
  const want=S.control&&$('#web').checked&&!!$('#ytl').value.trim(),w=$('#webSt');
  if(!want&&!webOn&&!force){w.textContent=S.control&&$('#web').checked&&!$('#ytl').value.trim()?'Pega el enlace de tu en vivo de YouTube para que salga en la web.':'';return;}
  try{const c=await adm();
    const {error}=await c.from('transmision').update(want?{conduce_hasta:new Date(Date.now()+120000).toISOString(),conduce_video:$('#ytl').value.trim()}:{conduce_hasta:null}).eq('id',1);
    if(error)throw error;webOn=want;w.style.color='';w.textContent=want?'🔴 Tu en vivo se está viendo dentro de la web.':'La web muestra la programación automática.';}
  catch(e){w.style.color='#ff9a9a';w.textContent=/conduce_|column/i.test(e.message||'')?'Falta preparar Supabase: ejecuta supabase/actualizacion-en-vivo-web.sql.':(e.message||String(e));}
}
setInterval(()=>webSync(false),45000);
const take0=$('#take');take0.addEventListener('click',()=>setTimeout(()=>webSync(true),50));
$$('[data-lay]').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>webSync(true),50)));
addEventListener('pagehide',()=>{if(webOn&&sbA)sbA.from('transmision').update({conduce_hasta:null}).eq('id',1).then(()=>{},()=>{});});
paint();devs().catch(()=>{});micOn();
})();
