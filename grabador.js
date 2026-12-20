/* 🎬 Estudio de grabación: convierte un programa del en vivo en un archivo de video listo para subir a YouTube,
   Facebook o TikTok, sin OBS. Se abre desde el Panel del creador: en-vivo-youtube.html?grabar=1 (horizontal) o
   en-vivo-vertical.html?grabar=1 (vertical).
   Cómo graba (Chrome o Edge en computadora):
   - La imagen: la propia pestaña, recortada al escenario (sin botones ni barras) con «Region Capture».
   - El sonido: el audio del sistema (Windows), porque la voz del narrador la produce la computadora y no la pestaña.
     Incluye también la música y los efectos.
   - El archivo se va escribiendo en el disco mientras graba (sirve para 1 hora o más sin llenar la memoria).
   En el celular no se puede grabar desde el navegador: se explica cómo hacerlo con el grabador de pantalla del teléfono.
   yt-live.js usa window.ALDEA_GRABAR: REC.restart() empieza el programa desde el inicio y REC.durMs() da su duración. */
(() => {
'use strict';
const params=new URLSearchParams(location.search);
if(params.get('grabar')!=='1')return;
const V=document.body.dataset.formato==='vertical';
const REC=window.ALDEA_GRABAR={
  modo:params.get('modo')||'musica',cuento:params.get('cuento')||'',ep:+params.get('ep')||0,partida:+params.get('partida')||0,preg:+params.get('preg')||0,nq:Math.max(1,Math.min(2,+params.get('nq')||1)),nc:Math.max(1,Math.min(8,+params.get('nc')||1)),np:Math.max(1,Math.min(3,+params.get('np')||2)),min:params.get('min')?Math.max(1,Math.min(240,+params.get('min')||1)):0,
  t0:0,info:null,restart:null,durMs:null,init(info){this.info=info;render();}
};
document.body.classList.add('rec-studio');
const PROGS=[
  ['musica','🎵 Música de Laponia','min',30],['programa','📺 Programación del canal (lo que sale en vivo)','min',60],
  ['mundo','🌍 Un cuento (Cuentos del mundo)','cuento'],['ninos','🧒 Quiz Niños · por partidas','partida'],['biblia','📖 Quiz Bíblico · por partidas','partida'],['quiz','🎯 Quiz de genios · por partidas','partida'],
  ['biblioteca','📚 La Biblioteca · un episodio','ep'],['terror','🕯️ Cuentos de terror · un episodio','ep'],['medianoche','🌒 Relatos de misterio · un episodio','ep']];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mmss=ms=>{const s=Math.max(0,Math.round(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0');};
const canRec=!!(navigator.mediaDevices?.getDisplayMedia&&window.MediaRecorder);
const canCrop=!!(window.CropTarget&&window.MediaStreamTrack&&'cropTo' in MediaStreamTrack.prototype);
const canSave=!!window.showSaveFilePicker;
const MIMES=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
const mime=canRec?MIMES.find(m=>MediaRecorder.isTypeSupported(m))||'':'';
const ext=/mp4/.test(mime)?'mp4':'webm';
let st={file:null,writer:null,tab:null,sys:null,rec:null,chunks:[],q:Promise.resolve(),bytes:0,t0:0,timer:0,end:0,done:false};

const box=document.createElement('aside');box.className='rec-panel';box.setAttribute('aria-label','Estudio de grabación');document.body.append(box);
const css=document.createElement('style');css.textContent=`
.rec-panel{position:fixed;z-index:2147483000;top:12px;left:12px;width:min(440px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:#0d1324f2;color:#f4f1ea;border:1px solid #ffd76a66;border-radius:16px;padding:16px 18px;font:15px/1.45 system-ui,'DM Sans',sans-serif;box-shadow:0 18px 50px #000c}
.rec-panel h2{margin:0 0 6px;font-size:19px;color:#ffd76a}.rec-panel h3{margin:14px 0 6px;font-size:15px;color:#ffd76a}
.rec-panel label{display:block;margin:8px 0 4px;font-weight:600}.rec-panel select,.rec-panel input{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:9px;border:1px solid #ffffff40;background:#1a2238;color:#fff;font:inherit}
.rec-panel button{display:block;width:100%;margin:7px 0;padding:10px 12px;border-radius:10px;border:0;background:#2a3554;color:#fff;font:inherit;font-weight:700;cursor:pointer;text-align:left}
.rec-panel button.go{background:#d3233a;text-align:center;font-size:17px}.rec-panel button.ok{background:#1f6f43}.rec-panel button:disabled{opacity:.45;cursor:not-allowed}
.rec-panel button.ok::after{content:'  ✓'}.rec-panel .fine{font-size:13px;opacity:.82;margin:6px 0}.rec-panel .err{color:#ff9a9a;font-weight:700}
.rec-panel .row{display:flex;gap:8px}.rec-panel .row>*{flex:1}.rec-panel ol{margin:6px 0;padding-left:20px}.rec-panel li{margin:3px 0}
.rec-panel .x{position:absolute;top:8px;right:10px;width:auto;margin:0;padding:2px 8px;background:none;font-size:18px}
body.rec-on .rec-panel{display:none}body.rec-on{cursor:none}body.rec-studio #yt-tap{display:none}`;
document.head.append(css);

const volRow=()=>{const p=Math.round((window.ALDEA_MUSICVOL?.get?.()??.5)*100);
  return `<label for="rec-mvol">🎵 Volumen de la música: <output id="rec-mvol-out">${p} %</output></label><input id="rec-mvol" type="range" min="0" max="100" step="5" value="${p}" style="padding:0;accent-color:#ff7a3d">
<p class="fine">La voz del narrador siempre va por encima. Si la música tapa la voz, bájala; si casi no se oye, súbela. También con las teclas ↑ y ↓. No silencies la laptop mientras grabas.</p>`;};
function render(){
  const P=PROGS.find(p=>p[0]===REC.modo)||PROGS[0],I=REC.info||{},dur=REC.durMs?.()||0;
  const sel=(id,opts,cur)=>`<select id="${id}">${opts.map(([v,t])=>`<option value="${esc(v)}"${String(v)===String(cur)?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
  let pick='';
  if(P[2]==='min')pick=`<label for="rec-min">Duración ${P[0]==='musica'?'aproximada ':''}(minutos)</label><input id="rec-min" type="number" min="1" max="240" value="${REC.min||P[3]}">${P[0]==='musica'?'<p class="fine">La música termina al final de una canción, cerca de ese tiempo (por ejemplo 27:40 o 31:15): nunca corta una canción a la mitad.</p>':''}`;
  if(P[2]==='partida'){const L=(I.partidas?.[P[0]]||[]),short=!!REC.preg,nQ=I.preguntas?.[P[0]]||0;
    pick=`<label for="rec-fq">Formato</label>${sel('rec-fq',[['largo','🎬 Video largo · partidas completas'],['short','📱 Short · 1 o 2 preguntas']],short?'short':'largo')}`+(short?`<label for="rec-nq">Preguntas por Short</label>${sel('rec-nq',[[1,'1 pregunta (unos 30 s)'],[2,'2 preguntas (unos 60 s)']],REC.nq)}
<label for="rec-preg">Short número (1 a ${Math.floor(nQ/REC.nq)})</label><input id="rec-preg" type="number" min="1" max="${Math.floor(nQ/REC.nq)}" value="${REC.preg}">
<p class="fine">Cada número trae preguntas distintas. Graba en vertical para TikTok, Shorts y Reels.</p>`:`<label for="rec-np">Partidas por video</label>${sel('rec-np',[[1,'1 partida (unos 5 min · ideal para Shorts largos)'],[2,'2 partidas (unos 10 min · recomendado)'],[3,'3 partidas (unos 15 min)']],REC.np)}
<label for="rec-partida">Video de la serie</label>${sel('rec-partida',L.map(b=>[b.n,`Video #${b.n} · ${mmss(b.d)}`]),REC.partida||1)}
<p class="fine">Cada video trae preguntas distintas: graba el #1, luego el #2, el #3… y súbelos como serie («Quiz #1», «Quiz #2»…).</p>`);}
  if(P[2]==='cuento')pick=`<label for="rec-nc">Cuentos en el video</label>${sel('rec-nc',[[1,'1 cuento'],[2,'Colección de 2'],[3,'Colección de 3'],[4,'Colección de 4'],[5,'Colección de 5']],REC.nc)}<label for="rec-cuento">${REC.nc>1?'Empieza con el cuento':'Cuento'}</label>${sel('rec-cuento',(I.cuentos||[]).map(c=>[c.t,`${c.t} · ${mmss(c.d)}`]),REC.cuento||(I.cuentos?.[0]?.t??''))}`;
  if(P[2]==='ep')pick=`<label for="rec-nc">Episodios en el video</label>${sel('rec-nc',[[1,'1 episodio'],[2,'Colección de 2'],[3,'Colección de 3'],[4,'Colección de 4'],[5,'Colección de 5']],REC.nc)}<label for="rec-ep">${REC.nc>1?'Empieza con el episodio':'Episodio'}</label>${sel('rec-ep',(I.eps?.[P[0]]||[]).map(e=>[e.n,`${e.t} · ${mmss(e.d)}`]),REC.ep||1)}`;
  const ready=P[2]==='partida'?!!(REC.partida||REC.preg):P[2]==='min'?!!REC.min:P[2]==='cuento'?!!REC.cuento:!!REC.ep;
  box.innerHTML=`<h2>🎬 Estudio de grabación</h2><p class="fine">${V?'▯ Vertical 9:16 · TikTok, Shorts y Reels':'▭ Horizontal 16:9 · YouTube y Facebook'} · sale limpio, con el nombre del programa y tu marca.</p>
<h3>1 · ¿Qué vas a grabar?</h3>
<label for="rec-prog">Programa</label>${sel('rec-prog',PROGS.map(p=>[p[0],p[1]]),P[0])}${pick}
${volRow()}<div class="row"><button type="button" id="rec-prep">✔ Preparar</button><button type="button" id="rec-fmt">${V?'▭ Cambiar a horizontal':'▯ Cambiar a vertical'}</button></div>
${ready&&dur?`<p class="fine">Duración del video: <strong>${REC.modo==='musica'?'cerca de '+mmss(dur)+' (termina al final de una canción)':mmss(dur)}</strong>. Ahora mismo ves una vista previa; al grabar empieza desde el inicio.</p>`:''}
${!ready?'<p class="fine">Elige y toca «Preparar».</p>':canRec?`
<h3>2 · Pasos para grabar (Chrome o Edge en computadora)</h3>
<button type="button" id="rec-save" ${canSave?'':'hidden'}>① Elegir dónde guardar el video</button>
<button type="button" id="rec-tab">② Compartir esta pestaña (la imagen)</button>
<p class="fine">En la ventana que se abre elige <strong>esta pestaña</strong> y toca «Compartir».</p>
<button type="button" id="rec-sys">③ Compartir el sonido de la computadora (voz del narrador)</button>
<p class="fine">Elige <strong>«Toda la pantalla»</strong>, activa <strong>«Compartir también el audio del sistema»</strong> y toca «Compartir». Solo se usa el sonido, no la imagen de tu pantalla. Silencia otras apps (WhatsApp, notificaciones): todo lo que suene en la computadora se graba.</p>
<button type="button" class="go" id="rec-go" disabled>🔴 Grabar</button>
<p class="fine">Al tocar «Grabar», la pantalla se pone completa y el programa empieza desde el inicio. <strong>No cambies de ventana ni minimices.</strong> Se detiene solo al terminar. Para detener antes: toca <strong>«Dejar de compartir»</strong> en la barra de Chrome o pulsa la tecla <strong>F9</strong>.</p>
<p class="fine" id="rec-msg" role="status"></p>`:`
<h3>2 · En el celular: con el grabador de pantalla del teléfono</h3>
<ol><li>Gira el teléfono ${V?'en vertical':'en horizontal'} y sube el volumen.</li><li>Abre el grabador de pantalla del teléfono (en Android: desliza desde arriba → «Grabar pantalla») y elige <strong>«Sonido multimedia»</strong> o <strong>«Sonido del dispositivo»</strong> (no el micrófono).</li><li>Vuelve aquí y toca el botón: la pantalla se pone completa y el programa empieza desde el inicio.</li><li>Al terminar, detén el grabador y recorta el principio y el final en la galería.</li></ol>
<button type="button" class="go" id="rec-mobile">▶ Pantalla completa y empezar</button>
<p class="fine">Haz primero una prueba de 1 minuto: en algunos teléfonos el grabador no capta la voz del narrador. Para videos largos, mejor usa la computadora.</p>`}
<p class="fine">Al terminar, súbelo en YouTube Studio («Crear» → «Subir videos»), en Facebook o en TikTok. Revisa que la música sea tuya o con licencia.</p>`;
  const $=s=>box.querySelector(s);
  $('#rec-mvol')?.addEventListener('input',e=>{const v=+e.target.value;window.ALDEA_MUSICVOL?.set(v/100);const o=$('#rec-mvol-out');if(o)o.textContent=v+' %';});
  $('#rec-prog').addEventListener('change',e=>{REC.modo=e.target.value;REC.cuento='';REC.ep=0;REC.min=0;REC.partida=0;render();});
  $('#rec-fq')?.addEventListener('change',e=>{const q=new URLSearchParams(location.search);q.set('modo',REC.modo);q.delete('partida');q.delete('preg');if(e.target.value==='short'){q.set('preg','1');q.set('nq','1');}location.search='?'+q;});
  $('#rec-np')?.addEventListener('change',e=>{const q=new URLSearchParams(location.search);q.set('np',e.target.value);q.delete('partida');q.set('modo',REC.modo);location.search='?'+q;});
  $('#rec-prep').addEventListener('click',()=>{
    const q=new URLSearchParams({grabar:'1',obs:'1',borde:'0',modo:REC.modo});
    const Pn=PROGS.find(p=>p[0]===REC.modo);
    if(Pn[2]==='min')q.set('min',String(Math.max(1,Math.min(240,+$('#rec-min').value||Pn[3]))));
    if(Pn[2]==='cuento')q.set('cuento',$('#rec-cuento').value);
    if(Pn[2]==='partida'){if($('#rec-preg')){q.set('nq',$('#rec-nq').value);q.set('preg',String(Math.max(1,+$('#rec-preg').value||1)));}else{q.set('np',$('#rec-np').value);q.set('partida',$('#rec-partida').value);}}
    if(Pn[2]==='cuento'||Pn[2]==='ep')q.set('nc',$('#rec-nc').value);
    if(Pn[2]==='ep')q.set('ep',$('#rec-ep').value);
    location.search='?'+q;
  });
  $('#rec-fmt').addEventListener('click',()=>{location.href=(V?'en-vivo-youtube.html':'en-vivo-vertical.html')+location.search;});
  if(!ready)return;
  if(!canRec){$('#rec-mobile')?.addEventListener('click',mobileGo);return;}
  wire();
}
const msg=(t,err)=>{const m=box.querySelector('#rec-msg');if(m){m.textContent=t;m.classList.toggle('err',!!err);}};
const fileName=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0'),P=PROGS.find(x=>x[0]===REC.modo);
  const what=(REC.cuento||(REC.ep?`${REC.modo}-episodio-${REC.ep}`:REC.partida?`quiz-${REC.modo}-video-${REC.partida}`:REC.preg?`short-${REC.modo}-${REC.preg}`:REC.modo)).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50);
  return `la-aldea-${what||P?.[0]||'video'}-${V?'vertical':'horizontal'}-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.${ext}`;};
function paint(){const $=s=>box.querySelector(s);
  $('#rec-save')?.classList.toggle('ok',!!st.writer);$('#rec-tab')?.classList.toggle('ok',!!st.tab);$('#rec-sys')?.classList.toggle('ok',!!st.sys);
  const go=$('#rec-go');if(go)go.disabled=!(st.tab&&(st.sys||st.tabAudio));}
function wire(){const $=s=>box.querySelector(s);
  $('#rec-save')?.addEventListener('click',async()=>{try{
      const h=await showSaveFilePicker({suggestedName:fileName(),types:[{description:'Video',accept:{[ext==='mp4'?'video/mp4':'video/webm']:['.'+ext]}}]});
      st.file=h;st.writer=await h.createWritable();msg(`Se guardará como «${h.name}».`);}catch(e){if(e?.name!=='AbortError')msg('No se pudo elegir la carpeta: '+e.message,true);}paint();});
  $('#rec-tab').addEventListener('click',async()=>{try{
      const s=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:30,max:30},width:{ideal:V?2160:3840},height:{ideal:V?3840:2160},cursor:'never'},audio:true,preferCurrentTab:true,selfBrowserSurface:'include',surfaceSwitching:'exclude',systemAudio:'exclude'});
      const vt=s.getVideoTracks()[0];
      if(vt.getSettings?.().displaySurface&&vt.getSettings().displaySurface!=='browser'){s.getTracks().forEach(t=>t.stop());msg('Elige «Esta pestaña», no una ventana ni la pantalla.',true);return;}
      if(canCrop){try{await vt.cropTo(await CropTarget.fromElement(document.getElementById('yt-stage')));}catch(e){msg('No se pudo recortar al escenario: se grabará la pestaña completa.',true);}}
      else msg('Tu navegador no recorta: actualiza Chrome o Edge para que salga solo el escenario.',true);
      st.tab=s;st.tabAudio=s.getAudioTracks()[0]||null;vt.addEventListener('ended',()=>{if(st.rec)stop();else{st.tab=null;paint();}});
      if(!st.sys&&!st.tabAudio)msg('Listo. Ahora el paso ③ para el sonido.');}catch(e){if(e?.name!=='NotAllowedError')msg('No se pudo compartir la pestaña: '+e.message,true);}paint();});
  $('#rec-sys').addEventListener('click',async()=>{try{
      const s=await navigator.mediaDevices.getDisplayMedia({video:true,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,suppressLocalAudioPlayback:false},systemAudio:'include',monitorTypeSurfaces:'include',selfBrowserSurface:'exclude',preferCurrentTab:false});
      const at=s.getAudioTracks()[0];s.getVideoTracks().forEach(t=>t.stop());
      if(!at){msg('No llegó el sonido: vuelve a tocar ③, elige «Toda la pantalla» y activa «Compartir también el audio del sistema». (En Mac no existe esa opción.)',true);return;}
      st.sys=at;at.addEventListener('ended',()=>{if(st.rec)stop();});msg('¡Todo listo! Toca «Grabar».');}catch(e){if(e?.name!=='NotAllowedError')msg('No se pudo compartir el sonido: '+e.message,true);}paint();});
  $('#rec-go').addEventListener('click',go);
  paint();
}
async function go(){
  if(st.rec)return;
  const vt=st.tab.getVideoTracks()[0],at=st.sys||st.tabAudio;   // el audio del sistema ya incluye el de la pestaña: se usa uno solo
  const stream=new MediaStream([vt,...(at?[at]:[])]);
  try{await document.documentElement.requestFullscreen?.({navigationUI:'hide'});}catch{}
  document.body.classList.add('rec-on');
  await new Promise(r=>setTimeout(r,700));   // que el escenario se acomode a la pantalla completa
  const rec=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:5_000_000,audioBitsPerSecond:160_000});
  st.rec=rec;st.chunks=[];st.bytes=0;
  rec.ondataavailable=e=>{if(!e.data?.size)return;st.bytes+=e.data.size;
    if(st.writer){const w=st.writer,d=e.data;st.q=st.q.then(()=>w.write(d)).catch(err=>{st.err=err;});}else st.chunks.push(e.data);};
  rec.onstop=finish;
  REC.restart?.();
  const dur=REC.durMs?.()||REC.min*60000||3600000;
  st.t0=performance.now();st.end=st.t0+dur+2000;
  rec.start(2000);
  st.timer=setInterval(()=>{const t=performance.now()-st.t0;document.title=`● Grabando ${mmss(t)} / ${mmss(dur)}`;if(REC.endWhen?REC.endWhen(t):performance.now()>=st.end)stop();},500);
}
function stop(){if(!st.rec||st.rec.state==='inactive')return;clearInterval(st.timer);try{st.rec.stop();}catch{}}
async function finish(){
  document.body.classList.remove('rec-on');document.title='Estudio de grabación · La aldea mágica';
  try{if(document.fullscreenElement)await document.exitFullscreen();}catch{}
  for(const s of [st.tab])s?.getTracks().forEach(t=>t.stop());st.sys?.stop();
  const mb=(st.bytes/1048576).toFixed(st.bytes>1e9?0:1);
  try{
    if(st.writer){await st.q;await st.writer.close();msg(st.err?`⚠️ El video se guardó con un error: ${st.err.message}`:`✅ Listo: «${st.file.name}» (${mb} MB). Súbelo en YouTube Studio, Facebook o TikTok.`,!!st.err);}
    else{const blob=new Blob(st.chunks,{type:mime||'video/webm'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fileName();document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),120000);msg(`✅ Listo: se descargó el video (${mb} MB). Revisa tu carpeta de Descargas.`);}
  }catch(e){msg('No se pudo guardar el video: '+e.message,true);}
  st={...st,rec:null,writer:null,file:null,tab:null,sys:null,tabAudio:null,chunks:[],q:Promise.resolve(),err:null};
  const keep=box.querySelector('#rec-msg')?.textContent||'';render();msg(keep,/⚠️|No se pudo/.test(keep));
}
async function mobileGo(){
  try{await document.documentElement.requestFullscreen?.({navigationUI:'hide'});}catch{}
  document.body.classList.add('rec-on');REC.restart?.();
  const off=()=>{if(!document.fullscreenElement){document.body.classList.remove('rec-on');document.removeEventListener('fullscreenchange',off);}};
  setTimeout(()=>document.addEventListener('fullscreenchange',off),500);
}
addEventListener('keydown',e=>{if(e.key==='F9'&&st.rec){e.preventDefault();stop();}});
addEventListener('beforeunload',e=>{if(st.rec){e.preventDefault();e.returnValue='';}});
render();
})();
