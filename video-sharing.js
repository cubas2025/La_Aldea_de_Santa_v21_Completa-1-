(() => {
  'use strict';
  const controllers=new Map();
  function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);}
  window.SANTA_VIDEO_SHARE={
    update(id,blob,name,caption=''){const c=controllers.get(id);if(c){c.blob=blob;c.name=name;c.caption=caption;for(const b of c.root.querySelectorAll('button'))b.disabled=!blob;}},
    attach(id){
      const root=document.querySelector(`[data-video-sharing="${id}"]`);if(!root)return;
      const c={root,blob:null,name:''};controllers.set(id,c);
      const note=document.createElement('p');note.className='fine share-help';note.setAttribute('role','status');note.textContent='Genera el video y elige dónde compartirlo. En el celular se abre el menú de aplicaciones; selecciona TikTok, WhatsApp u otra red disponible.';
      const buttons=document.createElement('div');buttons.className='social-buttons';
      for(const platform of ['TikTok','WhatsApp','Instagram','Facebook','Otras redes']){
        const b=document.createElement('button');b.type='button';b.className='button outline';b.textContent=platform==='Otras redes'?'Compartir en otras redes':`Compartir en ${platform}`;b.disabled=true;
        b.addEventListener('click',async()=>{
          if(!c.blob)return;const file=new File([c.blob],c.name,{type:'video/mp4'});
          if(navigator.canShare?.({files:[file]})){
            note.textContent=`Elige ${platform==='Otras redes'?'la aplicación':platform} en el menú de tu dispositivo.`;
            try{await navigator.share({files:[file],title:'La aldea mágica',...(c.caption?{text:c.caption}:{})});note.textContent='El archivo se entregó al menú para compartir. Completa el envío o la publicación en la aplicación elegida.';return;}
            catch(err){if(err.name==='AbortError'){note.textContent='Compartir cancelado. Tu video sigue listo para descargar.';return;}}
          }
          download(c.blob,c.name);note.textContent=`Tu navegador no puede enviar archivos directamente a otras apps. Video descargado: ábrelo en ${platform==='Otras redes'?'tu red social favorita':platform} para adjuntarlo o publicarlo.`;
        });buttons.append(b);
      }
      if(id!=='ed'){const edit=document.createElement('button');edit.type='button';edit.className='button outline';edit.textContent='Editar este video';edit.disabled=true;edit.addEventListener('click',()=>{if(!c.blob)return;window.SANTA_EDITOR?.load(c.blob,c.name);location.hash='editor';});buttons.prepend(edit);}root.append(buttons,note);
      /* Enlace a tu perfil de TikTok con los videos publicados (live-data.js → tiktokPerfil). */
      const addTikTok=()=>{const perfil=String(window.ALDEA_LIVE?.tiktokPerfil||'').trim();
        if(root.querySelector('.tiktok-btn')||!/^https:\/\/(www\.)?tiktok\.com\/@[\w.]+\/?$/i.test(perfil))return;
        const a=document.createElement('a');a.className='tiktok-btn small';a.href=perfil;a.target='_blank';a.rel='noopener noreferrer';a.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6z"/></svg><span>Mira más saludos como este en nuestro TikTok</span><small>${perfil.match(/@[\w.]+/)[0]}</small>`;root.append(a);
        const canales=window.ALDEA_CANALES?.botones({small:true});if(canales)root.append(canales);};   // canales de WhatsApp y Telegram
      if(window.ALDEA_LIVE)addTikTok();else document.addEventListener('DOMContentLoaded',addTikTok,{once:true});   // live-data.js carga después
    }
  };
  for(const root of document.querySelectorAll('[data-video-sharing]'))window.SANTA_VIDEO_SHARE.attach(root.dataset.videoSharing);
})();
