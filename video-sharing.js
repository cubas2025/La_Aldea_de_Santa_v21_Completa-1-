(() => {
  'use strict';
  const controllers=new Map();
  function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);}
  /* Código QR para enviar a los contactos: el video vive solo en el celular de quien lo creó,
     así que el QR lleva a la plantilla de la aldea donde cualquiera puede crear el suyo.
     Se dibuja una tarjeta navideña (imagen PNG) lista para mandar por WhatsApp o imprimir. */
  const SITE='https://la-aldea-magica.cubas26.workers.dev/';
  const siteUrl=root=>{const own=/^https:/.test(location.origin)&&!/localhost|127\.0\.0\.1/.test(location.hostname)?location.origin+'/':SITE;
    const page=root.closest('main > section[id]')?.id;return own+(page?'#'+page:'');};
  function roundRect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
  function star(g,x,y,r){g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2?r*.25:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}g.closePath();g.fill();}
  async function qrCard(url,title){
    if(typeof window.qrcode!=='function')await window.ALDEA_LAZY?.qr();
    const code=window.qrcode(0,'M');code.addData(url);code.make();const n=code.getModuleCount();
    const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
    const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0b1d4a');bg.addColorStop(.6,'#142a66');bg.addColorStop(1,'#3a1240');g.fillStyle=bg;g.fillRect(0,0,W,H);
    for(let i=0;i<140;i++){const x=(i*397)%W,y=(i*733)%H,r=((i*37)%10)/10;g.globalAlpha=.25+r*.6;g.fillStyle=i%5?'#fff6d6':'#ffd76a';if(i%9===0)star(g,x,y,6+r*10);else{g.beginPath();g.arc(x,y,1+r*2.2,0,Math.PI*2);g.fill();}}
    g.globalAlpha=1;g.textAlign='center';g.textBaseline='alphabetic';
    const font=(w,s)=>`${w} ${s}px 'Playfair Display',Georgia,serif`;
    g.fillStyle='#ffe08a';g.shadowColor='rgba(255,200,90,.6)';g.shadowBlur=24;g.font=font(900,74);g.fillText('¡Magia de Santa!',W/2,150);g.shadowBlur=0;
    g.fillStyle='#fff';g.font=`600 40px system-ui,sans-serif`;
    const lines=String(title||'Escanea y crea tu propio video mágico con Santa').match(/.{1,38}(\s|$)/g)||[];lines.slice(0,2).forEach((l,i)=>g.fillText(l.trim(),W/2,225+i*52));
    const box=700,bx=(W-box)/2,by=340;g.fillStyle='#ffd25e';roundRect(g,bx-14,by-14,box+28,box+28,46);g.fill();g.fillStyle='#fff';roundRect(g,bx,by,box,box,36);g.fill();
    const q=box-80,cell=q/n,qx=bx+40,qy=by+40;g.fillStyle='#0b1d4a';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(code.isDark(r,c))g.fillRect(Math.floor(qx+c*cell),Math.floor(qy+r*cell),Math.ceil(cell),Math.ceil(cell));
    g.fillStyle='#fff';g.beginPath();g.arc(W/2,by+box/2,62,0,Math.PI*2);g.fill();g.font='84px serif';g.textBaseline='middle';g.fillText('🎅',W/2,by+box/2+4);g.textBaseline='alphabetic';
    g.fillStyle='#ffe08a';g.font=font(900,52);g.fillText('La aldea mágica',W/2,1160);
    g.fillStyle='rgba(255,255,255,.85)';g.font=`500 32px system-ui,sans-serif`;g.fillText('Abre la cámara del celular y apunta al código',W/2,1222);
    g.fillStyle='rgba(255,224,138,.9)';g.font=`500 28px system-ui,sans-serif`;g.fillText(url.replace(/^https:\/\//,'').replace(/\/$/,''),W/2,1280);
    return new Promise(res=>cv.toBlob(b=>res({blob:b,src:cv.toDataURL('image/png')}),'image/png'));
  }
  function qrPanel(root,c,note){
    const btn=document.createElement('button');btn.type='button';btn.className='button outline';btn.dataset.freeShare='';btn.textContent='📲 Compartir con código QR';btn.disabled=true;
    const panel=document.createElement('div');panel.className='share-qr';panel.hidden=true;
    panel.innerHTML='<img alt="Código QR para crear un video mágico en La aldea mágica" width="270" height="338"><div class="share-qr-actions"><button type="button" class="button" data-free-share data-qr-send>Enviar QR a mis contactos</button><button type="button" class="button outline" data-free-share data-qr-save>Guardar imagen del QR</button></div><p class="fine">Tus contactos escanean el código con la cámara del celular y entran directo a la plantilla para crear su propio video. Tu video sigue guardado solo en tu dispositivo: para que lo vean, envíalo con los botones de arriba.</p>';
    let card=null;const img=panel.querySelector('img');
    btn.addEventListener('click',async()=>{
      if(!panel.hidden){panel.hidden=true;return;}
      btn.disabled=true;note.textContent='Creando tu código QR…';
      try{card=await qrCard(siteUrl(root),c.caption?.split('#')[0].trim()||'');img.src=card.src;panel.hidden=false;note.textContent='Código QR listo. Envíalo a tus contactos o guárdalo.';panel.scrollIntoView({block:'nearest',behavior:'smooth'});}
      catch(err){note.textContent=err.message||'No se pudo crear el código QR. Revisa tu conexión.';}
      finally{btn.disabled=!c.blob;}
    });
    panel.querySelector('[data-qr-save]').addEventListener('click',()=>{if(card)download(card.blob,'codigo-qr-la-aldea-magica.png');});
    panel.querySelector('[data-qr-send]').addEventListener('click',async()=>{
      if(!card)return;const file=new File([card.blob],'codigo-qr-la-aldea-magica.png',{type:'image/png'}),url=siteUrl(root);
      const text=`🎅✨ Mira la magia de Santa: escanea el código o entra aquí para crear tu propio video → ${url}`;
      if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:'La aldea mágica',text});note.textContent='Código QR enviado al menú para compartir.';return;}catch(err){if(err.name==='AbortError')return;}}
      download(card.blob,file.name);try{await navigator.clipboard?.writeText(text);}catch{}
      note.textContent='Imagen del QR descargada y el mensaje con el enlace copiado: pégalo en WhatsApp junto a la imagen.';
    });
    return {btn,panel};
  }
  window.SANTA_VIDEO_SHARE={
    qrCard,download,SITE,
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
      if(id!=='ed'){const edit=document.createElement('button');edit.type='button';edit.className='button outline';edit.textContent='Editar este video';edit.disabled=true;edit.addEventListener('click',()=>{if(!c.blob)return;window.SANTA_EDITOR?.load(c.blob,c.name);location.hash='editor';});buttons.prepend(edit);}
      const qr=qrPanel(root,c,note);buttons.append(qr.btn);root.append(buttons,qr.panel,note);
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
