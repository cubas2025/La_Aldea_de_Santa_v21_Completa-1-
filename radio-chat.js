/* 💬 Mensajes a la radio · formulario para el público (web y CUBASTV Music).
   window.RadioChat.open({origen:'web'|'music'}) abre una ventanita: nombre o apodo + mensaje (150 letras).
   El mensaje llega a la consola del locutor; nada sale en pantalla sin su aprobación. */
(()=>{
if(window.RadioChat)return;
const NK='cubastv-radio-nombre';
const css=`.rc-back{position:fixed;inset:0;z-index:2147483000;background:#000a;display:flex;align-items:flex-end;justify-content:center;padding:12px}
@media(min-width:640px){.rc-back{align-items:center}}
.rc{width:min(440px,100%);background:#1c1c22;color:#fff;border:1px solid #ff7a3d66;border-radius:18px;padding:16px;font:15px/1.4 system-ui,'DM Sans',sans-serif;box-shadow:0 20px 60px #000c}
.rc h2{margin:0 0 4px;font-size:18px}.rc p.rc-sub{margin:0 0 12px;font-size:13px;opacity:.8}
.rc label{display:block;font-size:13px;font-weight:700;margin:8px 0 4px}
.rc input,.rc textarea{width:100%;box-sizing:border-box;border-radius:12px;border:1px solid #ffffff33;background:#0e0e12;color:#fff;padding:10px 12px;font:inherit}
.rc textarea{min-height:84px;resize:vertical}
.rc .rc-cnt{text-align:right;font-size:12px;opacity:.7}
.rc .rc-msg{min-height:20px;margin:8px 0 0;font-size:13px}.rc .rc-msg.err{color:#ff8a8a}.rc .rc-msg.ok{color:#7dffb0}
.rc .rc-b{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}
.rc button{border:0;border-radius:999px;padding:10px 16px;font:700 15px system-ui,sans-serif;cursor:pointer}
.rc .rc-send{background:#ff7a3d;color:#1a0d06}.rc .rc-send:disabled{opacity:.5}.rc .rc-x{background:#ffffff1a;color:#fff}`;
let st=null;
function open(o={}){
  if(!st){st=document.createElement('style');st.textContent=css;document.head.append(st);}
  document.querySelector('.rc-back')?.remove();
  const back=document.createElement('div');back.className='rc-back';
  back.innerHTML=`<form class="rc" role="dialog" aria-modal="true" aria-labelledby="rc-t"><h2 id="rc-t">💬 Mensaje a la radio</h2>
<p class="rc-sub">Saludos, dedicatorias o pide una canción. El locutor lo lee y puede mostrarlo en pantalla.</p>
<label for="rc-n">Tu nombre o apodo</label><input id="rc-n" maxlength="30" autocomplete="nickname" required>
<label for="rc-t2">Tu mensaje</label><textarea id="rc-t2" maxlength="150" required placeholder="Ej.: Saludos a mi familia en Cusco 💛"></textarea><div class="rc-cnt"><span id="rc-c">0</span>/150</div>
<p class="rc-msg" id="rc-m" role="status" aria-live="polite"></p>
<div class="rc-b"><button type="button" class="rc-x">Cerrar</button><button type="submit" class="rc-send">Enviar 💬</button></div></form>`;
  document.body.append(back);
  const f=back.querySelector('form'),n=f.querySelector('#rc-n'),t=f.querySelector('#rc-t2'),m=f.querySelector('#rc-m'),b=f.querySelector('.rc-send');
  try{n.value=localStorage.getItem(NK)||'';}catch{}
  const close=()=>{back.remove();document.removeEventListener('keydown',esc);};
  const esc=e=>{if(e.key==='Escape')close();};document.addEventListener('keydown',esc);
  back.addEventListener('click',e=>{if(e.target===back)close();});f.querySelector('.rc-x').addEventListener('click',close);
  t.addEventListener('input',()=>{f.querySelector('#rc-c').textContent=t.value.length;});
  f.addEventListener('submit',async e=>{e.preventDefault();const nombre=n.value.trim(),texto=t.value.trim();
    if(!nombre||!texto){m.className='rc-msg err';m.textContent='Escribe tu nombre y tu mensaje.';(nombre?t:n).focus();return;}
    b.disabled=true;m.className='rc-msg';m.textContent='Enviando…';
    try{localStorage.setItem(NK,nombre);}catch{}
    let tok='';try{tok=(await window.ALDEA_DB?.userToken?.())||'';}catch{}
    try{const r=await fetch(new URL('api/radio/mensaje',location.origin+'/'),{method:'POST',headers:{'Content-Type':'application/json',...(tok?{Authorization:'Bearer '+tok}:{})},body:JSON.stringify({nombre,texto,origen:o.origen==='music'?'music':'web'})});
      const v=await r.json().catch(()=>({}));
      if(r.ok){m.className='rc-msg ok';m.textContent='✅ ¡Enviado! El locutor lo verá en su consola.';t.value='';f.querySelector('#rc-c').textContent='0';setTimeout(close,1800);}
      else{m.className='rc-msg err';m.textContent=v.error||'No se pudo enviar. Inténtalo otra vez.';}}
    catch{m.className='rc-msg err';m.textContent='Sin conexión. Inténtalo otra vez.';}
    b.disabled=false;});
  setTimeout(()=>(n.value?t:n).focus(),50);
}
window.RadioChat={open};
})();
