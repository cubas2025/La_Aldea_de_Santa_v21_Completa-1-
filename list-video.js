(() => {
  'use strict';
  const $=s=>document.querySelector(s), form=$('#lv-form'), name=$('#lv-name'), source=$('#lv-source');
  const canvas=$('#lv-canvas'),ctx=canvas.getContext('2d'),status=$('#lv-status'),progress=$('#lv-progress');
  const voice=$('#lv-voice'),voicePlayer=$('#lv-voice-preview'),music=$('#lv-music'),musicPlayer=$('#lv-music-preview');
  const speechTools=window.SANTA_LIST_SPEECH,voices=speechTools.voices;
  const tracks=window.SANTA_MUSIC,scene=$('#lv-scene');
  /* Los videos de Santa duran 13 s: la escena original (7,9 s) y, con un fundido, Santa saludando con su bolsita
     (videos/para recorte de escenas..mp4), donde dice «¡Feliz Navidad!». CUT = cuando termina el fundido; FELIZ_AT = cuándo empieza esa frase. */
  const DURATION=13,FPS=24,FRAMES=DURATION*FPS,CUT=7.93,FELIZ_AT=8.2,FELIZ='assets/lista-video/feliz-navidad.wav';
  const nameCatalog=window.SANTA_NAME_AUDIO, nameStatus=$('#lv-name-status'), namePlayer=$('#lv-name-preview');
  const nameRecording=()=>speechTools.find(nameCatalog,text());
  const revealAt=()=>speech?.revealAt??0;
  const writeSeconds=()=>speech?Math.min(2.2,Math.max(1.4,speech.nameEnd-speech.nameAt+.45)):1.4;   // letra por letra, al ritmo del nombre
  let speech=null,speechPromise=null,speechKey='',speechJob=0,playJob=0;
  const scenes={
    original:{src:'assets/lista-video/santa-polvo.mp4?v=3',poster:'assets/lista-video/poster.jpg',cover:'assets/lista-video/santa-polvo-cover.jpg'},
    bolsita:{src:'assets/lista-video/santa-bolsita.mp4?v=3',poster:'assets/lista-video/santa-bolsita.jpg',cover:'assets/lista-video/santa-bolsita-cover.jpg'},
    destellos:{src:'assets/lista-video/santa-destellos.mp4?v=3',poster:'assets/lista-video/santa-destellos.jpg',cover:'assets/lista-video/santa-destellos-cover.jpg'},
    luna:{src:'assets/lista-video/santa-luna.mp4?v=3',poster:'assets/lista-video/santa-luna.jpg',cover:'assets/lista-video/santa-luna-cover.jpg'},
    guirnaldas:{src:'assets/lista-video/santa-guirnaldas.mp4?v=3',poster:'assets/lista-video/santa-guirnaldas.jpg',cover:'assets/lista-video/santa-guirnaldas-cover.jpg'}
  };
  let sceneJob=0;
  const selectedScene=()=>scenes[scene.value];
  const frameCanvas=document.createElement('canvas');frameCanvas.width=720;frameCanvas.height=1280;const frameContext=frameCanvas.getContext('2d');let frameTime=-1;
  let busy=false,playing=false,raf=0,job=0,worker=null,promise=null,blob=null,url='',filename='';
  let poster=null,cover=null,previewVoice=null,previewMusic=null;
  const text=()=>name.value.trim().normalize('NFC');
  const selectedMusic=()=>tracks.find(t=>t.id===music.value);
  const portrait=window.SANTA_PORTRAIT.attach('lv',()=>{invalidate();});
  /* Nombre escrito letra por letra con polvo de estrellas (en coordenadas 1080 × 1920).
     Una estrella fugaz escribe cada letra; el polvo que suelta vuela a su lugar dentro de la letra y titila.
     Letras gruesas (Playfair Display Black) doradas con borde ámbar y brillo, para que se lean sobre el cielo.
     Al final, cuando aparece Santa saludando, el nombre sube un poco para no taparle el gorro. */
  const NAME_FONT=`'Playfair Display',Georgia,serif`,nameCache=new Map(),cl=n=>Math.max(0,Math.min(1,n)),ez=n=>{n=cl(n);return n*n*(3-2*n);};
  let nameLayer=null;
  function sparkle(c,x,y,r,rot=0){c.save();c.translate(x,y);c.rotate(rot);c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2?r*.22:r;c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}c.closePath();c.fill();c.restore();}
  function nameLayout(text){
    const ready=document.fonts?.check(`900 40px 'Playfair Display'`)?1:0,key=text+'|'+ready;if(nameCache.has(key))return nameCache.get(key);
    const W=1080,H=700,y=450,mask=document.createElement('canvas');mask.width=W;mask.height=H;const m=mask.getContext('2d',{willReadFrequently:true});
    let size=290;const font=s=>`900 ${s}px ${NAME_FONT}`;m.font=font(size);while(m.measureText(text).width>940&&size>40)m.font=font(--size);
    const width=m.measureText(text).width,x0=540-width/2,chars=[];let acc='';
    for(const ch of Array.from(text)){const a=x0+m.measureText(acc).width;acc+=ch;chars.push({a,b:x0+m.measureText(acc).width,space:/\s/.test(ch)});}
    const N=chars.length,timeAtX=x=>{let k=chars.findIndex(c=>x<c.b);if(k<0)k=N-1;const c=chars[k],e=cl((x-c.a)/Math.max(1,c.b-c.a));return (k+Math.acos(1-2*e)/Math.PI)/N;};
    m.textAlign='left';m.textBaseline='alphabetic';m.fillStyle='#fff';m.fillText(text,x0,y);
    const px=m.getImageData(0,0,W,H).data,dots=[],step=Math.max(3,Math.round(size/60));let n=0;
    for(let py=Math.max(0,Math.floor(y-size));py<Math.min(H,y+size*.35);py+=step)for(let qx=Math.floor(x0);qx<Math.min(W,x0+width+2);qx+=step){if(px[(py*W+qx)*4+3]<150)continue;const s=((qx*73+py*131+n++*17)%997)/997;dots.push({x:qx,y:py,s,bt:timeAtX(qx)});}
    const r={size,width,x0,y,chars,N,dots,font:m.font};if(nameCache.size>8)nameCache.clear();nameCache.set(key,r);return r;
  }
  function penAt(L,p){const u=cl(p)*L.N;let k=Math.min(L.N-1,Math.floor(u));const c=L.chars[k],f=u-k,e=.5-.5*Math.cos(Math.PI*f);
    return {x:c.a+(c.b-c.a)*e,y:L.y-L.size*(.34+.2*Math.sin(f*Math.PI*2.3+k*1.9)),done:p>=1};}
  function drawName(c,text,t,start,dur){
    if(!text||t<=start)return;const L=nameLayout(text),p=cl((t-start)/dur),P=penAt(L,p);
    const k=ez((t-(CUT-.45))/.7),sc=1-.15*k,dy=-90*k;   // al final sube un poco para no tapar el gorro de Santa
    c.save();c.translate(540,L.y+dy);c.scale(sc,sc);c.translate(-540,-L.y);
    // letras: capa propia (borde, relleno dorado, brillo) y se borra lo que la estrella aún no escribió
    if(!nameLayer){nameLayer=document.createElement('canvas');nameLayer.width=1080;nameLayer.height=700;}
    const g=nameLayer.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,1080,700);
    g.font=L.font;g.textAlign='left';g.textBaseline='alphabetic';g.lineJoin='round';
    g.strokeStyle='#8a3d06';g.lineWidth=L.size*.075;g.strokeText(text,L.x0,L.y);          // borde ámbar oscuro: letras gruesas y legibles
    g.strokeStyle='#f2a93b';g.lineWidth=L.size*.035;g.strokeText(text,L.x0,L.y);
    const gr=g.createLinearGradient(0,L.y-L.size*.78,0,L.y+L.size*.1);gr.addColorStop(0,'#fffbe8');gr.addColorStop(.35,'#ffe58a');gr.addColorStop(.7,'#ffbf3d');gr.addColorStop(1,'#ffe9a6');
    g.fillStyle=gr;g.fillText(text,L.x0,L.y);
    g.globalCompositeOperation='source-atop';   // reflejo de luz arriba de cada letra
    const hl=g.createLinearGradient(0,L.y-L.size*.8,0,L.y-L.size*.35);hl.addColorStop(0,'rgba(255,255,255,.75)');hl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=hl;g.fillRect(0,0,1080,L.y-L.size*.35);
    if(P.done){const sw=((t-start-dur)*.6)%1.8;if(sw<1){const x=L.x0-L.size+sw*(L.width+L.size*2),lg=g.createLinearGradient(x-L.size*.6,0,x+L.size*.6,0);
      lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,'rgba(255,255,255,.85)');lg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=lg;g.fillRect(0,0,1080,700);}}
    else{g.globalCompositeOperation='destination-out';const soft=L.size*.18,eg=g.createLinearGradient(P.x-soft*.15,0,P.x+soft,0);
      eg.addColorStop(0,'rgba(0,0,0,0)');eg.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=eg;g.fillRect(P.x-soft*.15,0,1200,700);}
    // halo cálido detrás: el nombre parece hecho de la misma luz del cielo
    const hz=ez((t-start)/.5);c.globalAlpha=.55*hz;c.shadowColor='#ffcf66';c.shadowBlur=46;c.drawImage(nameLayer,0,0);
    c.globalAlpha=1;c.shadowColor='#5a2a00';c.shadowBlur=10;c.shadowOffsetY=4;c.drawImage(nameLayer,0,0);c.shadowOffsetY=0;
    // polvo: cada grano sale de la estrella cuando pasa por su lugar y vuela a la letra; luego titila
    c.shadowColor='transparent';c.shadowBlur=0;   // sin sombra en cada grano: así se dibuja rápido
    for(const d of L.dots){const age=(p-d.bt)*dur;if(age<=0)continue;const f=ez(age/.38);
      if(f<1){const q=penAt(L,d.bt),x=q.x+(d.x-q.x)*f+Math.sin(d.s*40)*(1-f)*L.size*.25,y=q.y+(d.y-q.y)*f-Math.sin(f*Math.PI)*L.size*.18;
        c.globalAlpha=.95;c.fillStyle=d.s>.6?'#fffbe0':'#ffd96b';c.beginPath();c.arc(x,y,1.4+d.s*2.2,0,Math.PI*2);c.fill();}
      else{const tw=Math.pow(Math.abs(Math.sin(t*3+d.s*50)),6),a=Math.max(.12,1-(age-.38)*1.6)*.7+tw*.5;if(a<.15||(d.s<.55&&age>.9))continue;
        c.globalAlpha=Math.min(1,a);c.fillStyle='#fff6cc';c.beginPath();c.arc(d.x,d.y,1+d.s*1.6,0,Math.PI*2);c.fill();}}
    // estrellitas que titilan sobre el nombre ya escrito
    for(let i=0;i<22;i++){const d=L.dots[(i*997)%Math.max(1,L.dots.length)];if(!d||d.bt>p)continue;const a=Math.pow(Math.abs(Math.sin(t*2.2+i*1.7)),10);if(a<.05)continue;
      c.globalAlpha=a;c.fillStyle='#fffbe6';sparkle(c,d.x,d.y,i%4?10:18,t*.5+i);}
    // la estrella que escribe y las chispas que va soltando
    if(t<start+dur+.35){const fa=P.done?1-cl((t-start-dur)/.35):1,r=L.size*.16*(1+.15*Math.sin(t*25));
      for(let i=0;i<26;i++){const bt=p-i*.012;if(bt<0)break;const q=penAt(L,bt),age=i*.012*dur;c.globalAlpha=fa*(1-i/26)*.85;c.fillStyle=i%3?'#ffe08a':'#fffaf0';
        c.beginPath();c.arc(q.x+Math.sin(i*2.7+t*9)*6*i/8,q.y+age*age*260+i*1.5,2.6*(1-i/30),0,Math.PI*2);c.fill();}
      c.shadowColor='#fff1b0';c.shadowBlur=30;c.globalAlpha=fa;c.fillStyle='#fffdf2';sparkle(c,P.x,P.y,r,t*3);c.globalAlpha=fa*.9;c.fillStyle='#ffe28a';sparkle(c,P.x,P.y,r*.55,-t*4+.4);}
    c.restore();
  }
  function overlay(c,t,mediaFrame){
    c.save();const g=c.createLinearGradient(0,0,0,680);g.addColorStop(0,'#101c492b');g.addColorStop(1,'#101c4900');c.fillStyle=g;c.fillRect(0,0,1080,680);
    c.textAlign='center';c.font='700 55px Georgia,serif';c.shadowColor='#1c103a';c.shadowBlur=12;c.fillStyle='#fff1b9';c.fillText('Lista de los buenos',540,125);c.restore();
    drawName(c,text(),t,revealAt(),writeSeconds());if(t<CUT-.3)portrait.draw(c,t,revealAt(),mediaFrame);   // la foto se va cuando vuelve Santa
    window.ALDEA_MARCA?.draw(c,1080,1920);
  }
  function draw(t=0){ctx.clearRect(0,0,1080,1920);if(source.readyState>=2&&!source.ended&&!source.seeking&&source.currentTime!==frameTime){frameContext.drawImage(source,0,0,720,1280);frameTime=source.currentTime;}if(frameTime>=0)ctx.drawImage(frameCanvas,0,0,1080,1920);else if(poster)ctx.drawImage(poster,0,0,1080,1920);overlay(ctx,t);}
  function stop(){++playJob;voicePlayer.pause();namePlayer.pause();musicPlayer.pause();cancelAnimationFrame(raf);playing=false;source.pause();portrait.pause();for(const a of [previewVoice,previewMusic])if(a)a.pause();previewVoice=null;previewMusic=null;$('#lv-play').textContent='Ver mi animación';}
  function invalidate(){stop();blob=null;filename='';window.SANTA_VIDEO_SHARE.update('lv',null,'');$('#lv-download').disabled=true;$('#lv-export').textContent='✨ Crear mi video';if(url)URL.revokeObjectURL(url);url='';$('#lv-result').pause();$('#lv-result').removeAttribute('src');$('#lv-result').hidden=true;status.textContent='Prepara tu nuevo video con el nombre elegido.';draw();}
  function changeScene(){
    invalidate();const id=++sceneJob,clip=selectedScene();poster=null;cover=null;frameTime=-1;
    $('#lv-loading').textContent='Preparando el video de Santa…';$('#lv-loading').hidden=false;
    source.src=clip.src;source.poster=clip.poster;source.load();draw();
    for(const button of form.querySelectorAll('[data-lv-scene]'))button.setAttribute('aria-pressed',String(button.dataset.lvScene===scene.value));
    const im=new Image();im.onload=()=>{if(id!==sceneJob)return;poster=im;draw();$('#lv-loading').hidden=true;};im.src=clip.poster;
    const coverImage=new Image();coverImage.onload=()=>{if(id===sceneJob)cover=coverImage;};coverImage.src=clip.cover;
    status.textContent='Escena seleccionada. Escribe el nombre y mira tu animación.';
  }
  function syncLabel(){if(speech)$('#lv-sync').textContent=`Santa termina «es» en ${speech.revealAt.toLocaleString('es-PE',{maximumFractionDigits:2})} s: aparece «${text()}» y su voz empieza justo después, en ${speech.nameAt.toLocaleString('es-PE',{maximumFractionDigits:2})} s.`;}
  function prepareSpeech(){
    const recording=nameRecording();if(!recording)return Promise.reject(new Error('Elige un nombre que tenga una grabación disponible.'));
    const key=voice.value+'|'+recording.src;if(key===speechKey&&speechPromise){syncLabel();return speechPromise;}
    speechKey=key;const id=++speechJob;if(speech?.url)URL.revokeObjectURL(speech.url);speech=null;voicePlayer.pause();voicePlayer.removeAttribute('src');voicePlayer.load();
    speechPromise=Promise.all([speechTools.prepare(voice.value,recording,bytes),bytes(FELIZ)]).then(([joined,feliz])=>{const result=withFeliz(joined,feliz);
      if(id!==speechJob)return null;
      speech={...result,key,url:URL.createObjectURL(new Blob([result.data],{type:'audio/wav'}))};voicePlayer.src=speech.url;syncLabel();return speech;
    }).catch(e=>{if(id===speechJob){speechPromise=null;speechKey='';nameStatus.dataset.state='missing';nameStatus.textContent='No se pudo cargar la grabación. Revisa tu conexión y vuelve a intentarlo.';}throw e;});return speechPromise;
  }
  /* Agrega «¡Feliz Navidad!» a la voz (anuncio + nombre), en FELIZ_AT: un solo WAV para la vista previa y para el MP4. */
  function withFeliz(joined,feliz){
    const R=44100,a=speechTools.pcm(joined.data),b=speechTools.pcm(feliz),at=Math.max(Math.round(FELIZ_AT*R),a.length/2+Math.round(.3*R))*2;
    const data=new Uint8Array(44+at+b.length),v=new DataView(data.buffer),tag=(i,x)=>{for(let j=0;j<4;j++)data[i+j]=x.charCodeAt(j);};
    tag(0,'RIFF');v.setUint32(4,data.length-8,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,R,true);v.setUint32(28,R*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,data.length-44,true);
    data.set(a,44);data.set(b,44+at);return {...joined,data,felizAt:at/2/R,duration:(data.length-44)/(R*2)};
  }
  function audioState(autoGender=false){
    const recording=nameRecording();if(autoGender&&recording)voice.value=recording.gender;
    voicePlayer.pause();namePlayer.pause();musicPlayer.pause();
    const track=selectedMusic();musicPlayer.hidden=!track;if(track)musicPlayer.src=track.src;else musicPlayer.removeAttribute('src');
    if(recording){
      namePlayer.src=recording.src;namePlayer.hidden=false;nameStatus.dataset.state='found';nameStatus.textContent=`Grabación encontrada: ${recording.name}. Santa dirá únicamente este nombre después de «es».`;
      $('#lv-sync').textContent='Preparando la voz del nombre justo después de «es»…';
      prepareSpeech().catch(()=>{});
    }else{
      ++speechJob;speechKey='';speechPromise=null;if(speech?.url)URL.revokeObjectURL(speech.url);speech=null;
      voicePlayer.src=voices[voice.value];namePlayer.removeAttribute('src');namePlayer.hidden=true;
      nameStatus.dataset.state=text()?'missing':'';nameStatus.textContent=text()?`No hay una grabación exacta de «${text()}». Elige un nombre de las sugerencias. Su portada sí está disponible.`:`Escribe un nombre para buscarlo entre las ${nameCatalog.length} grabaciones disponibles.`;
      $('#lv-sync').textContent='La animación del nombre y su voz comenzarán juntas después del anuncio de Santa.';
    }
  }
  function valid(requireRecording=false){if(!portrait.ready()){status.textContent="Espera a que termine de cargar la foto.";return false;}if(!text()){name.value='';name.reportValidity();return false;}if(!form.reportValidity())return false;if(requireRecording&&!nameRecording()){nameStatus.textContent=`No hay una grabación exacta de «${text()}». Elige un nombre de las sugerencias para generar el video con voz.`;name.focus();return false;}return true;}
  async function play(){
    if(playing){stop();draw();return;}if(busy||!valid(true))return;
    stop();const playIntent=playJob;voicePlayer.pause();namePlayer.pause();musicPlayer.pause();
    let announcement;
    try{announcement=await prepareSpeech();}catch(e){status.textContent=e.message;return;}
    if(!announcement||announcement.key!==speechKey||playIntent!==playJob)return;
    source.currentTime=0;source.muted=true;
    previewVoice=new Audio(announcement.url);const track=selectedMusic();if(track){previewMusic=new Audio(track.src);previewMusic.volume=.20;}
    playing=true;$('#lv-play').textContent='Detener animación';
    const audioClock=speechTools.clock(previewVoice);
    portrait.reset();const calls=[source.play(),previewVoice.play()];if(previewMusic)calls.push(previewMusic.play());
    Promise.all(calls).catch(()=>{stop();status.textContent='No se pudo iniciar la vista previa. Toca de nuevo o genera el MP4 descargable.';});
    function frame(now){if(!playing||playIntent!==playJob)return;const t=audioClock.time(now);portrait.syncPreview(t,revealAt());draw(t);if(t<DURATION)raf=requestAnimationFrame(frame);else{stop();draw(DURATION);status.textContent='Santa termina «es», revela el nombre y lo pronuncia justo después. Puedes descargar y compartir el video.';}}raf=requestAnimationFrame(frame);
  }
  function lock(v){busy=v;for(const el of form.querySelectorAll('input,select,button'))el.disabled=v;for(const id of ['lv-play','lv-export','lv-image'])$('#'+id).disabled=v;$('#lv-download').disabled=v||!blob;$('#lv-cancel').hidden=!v;progress.hidden=!v;}
  function save(b,file){const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);}
  const canvasBlob=(c,type='image/png')=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('No se pudo crear la imagen.')),type,.94));
  async function bytes(path){const r=await fetch(path);if(!r.ok)throw new Error('No se pudo cargar el video o el audio. Revisa tu conexión.');return new Uint8Array(await r.arrayBuffer());}
  async function engine(id){
    if(!promise)promise=(async()=>{const {FFmpeg}=await import('./vendor/ffmpeg/index.js');if(id!==job)throw new Error('Cancelado');worker=new FFmpeg();const ff=worker;const parts=await Promise.all([1,2].map(i=>bytes(`vendor/ffmpeg/core-${i}.bin`)));if(id!==job)throw new Error('Cancelado');const wasm=URL.createObjectURL(new Blob(parts,{type:'application/wasm'}));try{await ff.load({coreURL:new URL('vendor/ffmpeg/ffmpeg-core.js',document.baseURI).href,wasmURL:wasm});}finally{URL.revokeObjectURL(wasm);}return ff;})();return promise;
  }
  async function exportVideo(){
    if(busy||!valid(true))return;if(blob){$('#lv-result').hidden=false;$('#lv-result').scrollIntoView({block:'center',behavior:'smooth'});status.textContent='✓ Tu video ya está creado. Descárgalo o compártelo con los botones de abajo.';return;}stop();voicePlayer.pause();namePlayer.pause();musicPlayer.pause();const id=++job;lock(true);progress.value=0;status.textContent='Preparando el video de Santa…';
    try{
      const [ff,clip,announcement]=await Promise.all([engine(id),bytes(selectedScene().src),prepareSpeech()]);if(id!==job)return;
      const track=selectedMusic();await ff.writeFile('santa-original.mp4',clip);if(!announcement)throw new Error('La grabación cambió. Vuelve a intentarlo.');await ff.writeFile('voz.wav',announcement.data);if(track)await ff.writeFile('musica.mp3',await bytes(track.src));
      try{await document.fonts?.load("900 80px 'Playfair Display'");}catch{}
      const layer=document.createElement('canvas');layer.width=720;layer.height=810;const c=layer.getContext('2d');
      for(let i=0;i<FRAMES;i++){if(id!==job)return;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,720,810);c.setTransform(2/3,0,0,2/3,0,0);await portrait.seekAt(i/FPS,revealAt());overlay(c,i/FPS);await ff.writeFile(`letra-${String(i).padStart(3,'0')}.png`,new Uint8Array(await (await canvasBlob(layer)).arrayBuffer()));if(i%FPS===0){progress.value=i/FRAMES*30;status.textContent='Preparando el nombre como polvo de estrellas…';}}
      if(id!==job)return;ff.on('progress',d=>{if(id===job){progress.value=Math.min(99,30+d.time/(DURATION*1000000)*70);status.textContent=`Creando tu video… ${Math.floor(progress.value)} %`;}});
      const args=['-i','santa-original.mp4','-framerate',String(FPS),'-i','letra-%03d.png','-i','voz.wav'];if(track)args.push('-i','musica.mp3');
      let filter='[0:v]tpad=stop_mode=clone:stop_duration=1,fps=24,setsar=1[bg];[bg][1:v]overlay=0:0:shortest=1:format=auto,format=yuv420p[v];[2:a]apad,atrim=duration=13[voice]';
      filter+=track?';[3:a]volume=0.20,atrim=duration=13,afade=t=out:st=12:d=1[music];[voice][music]amix=inputs=2:duration=longest:normalize=0[a]':';[voice]anull[a]';
      args.push('-filter_complex',filter,'-map','[v]','-map','[a]','-t',String(DURATION),'-c:v','libx264','-preset','ultrafast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart','lista-buenos.mp4');
      const result=await ff.exec(args,240000);if(id!==job)return;if(result!==0)throw new Error('No se pudo terminar el video. Inténtalo de nuevo.');
      blob=new Blob([await ff.readFile('lista-buenos.mp4')],{type:'video/mp4'});filename='Lista-de-los-buenos-'+text().replace(/[^\p{L}\p{N}-]/gu,'-')+'-'+scene.value+'.mp4';url=URL.createObjectURL(blob);$('#lv-result').src=url;$('#lv-result').hidden=false;window.SANTA_VIDEO_SHARE.update('lv',blob,filename);progress.value=100;$('#lv-export').textContent='✓ Video creado';status.textContent='✓ ¡Tu video está listo! Míralo aquí abajo y luego descárgalo o compártelo (también con código QR).';setTimeout(()=>$('#lv-result').scrollIntoView({block:'center',behavior:'smooth'}),100);
    }catch(e){if(id===job)status.textContent=e.message||'No se pudo crear el video.';}
    finally{if(id===job){worker?.terminate();worker=null;promise=null;lock(false);}}
  }
  for(const track of tracks)music.append(new Option(track.title,track.id));music.append(new Option('Sin música','none'));
  scene.addEventListener('change',changeScene);
  for(const button of form.querySelectorAll('[data-lv-scene]'))button.addEventListener('click',()=>{if(busy||scene.value===button.dataset.lvScene)return;scene.value=button.dataset.lvScene;changeScene();});
  for(const label of [...new Set(nameCatalog.flatMap(r=>[r.name,...(r.aliases||[])]))].sort((a,b)=>a.localeCompare(b,'es'))) $('#lv-name-options').append(new Option(label,label));
  for(const el of [voice,music])el.addEventListener('change',()=>{audioState();invalidate();});
  name.addEventListener('input',()=>{audioState(true);invalidate();canvas.setAttribute('aria-label',`Santa en movimiento. Nombre que se revelará: ${text()||'por completar'}.`);});
  form.addEventListener('submit',e=>{e.preventDefault();if(valid(true)){invalidate();status.textContent='Tu nombre grabado está preparado. Toca Ver mi animación para escuchar el anuncio y únicamente ese nombre.';}});
  $('#lv-play').addEventListener('click',play);$('#lv-export').addEventListener('click',exportVideo);$('#lv-download').addEventListener('click',()=>{if(blob)save(blob,filename);});
  $('#lv-cancel').addEventListener('click',()=>{++job;worker?.terminate();worker=null;promise=null;lock(false);status.textContent='Video cancelado. Puedes volver a intentarlo.';});
  $('#lv-image').addEventListener('click',async()=>{if(!valid())return;if(!cover){status.textContent='Espera a que cargue la escena.';return;}stop();const c=document.createElement('canvas');c.width=1080;c.height=1920;const cc=c.getContext('2d');cc.drawImage(cover,0,0,1080,1920);overlay(cc,CUT-.6);save(await canvasBlob(c),'Portada-'+text()+'-'+scene.value+'.png');});
  source.addEventListener('loadeddata',()=>{$('#lv-loading').hidden=true;draw();});source.addEventListener('error',()=>{$('#lv-loading').textContent='No se pudo cargar el video. Revisa tu conexión y recarga la página.';});
  window.addEventListener('aldea:navigate',()=>{stop();draw();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();draw();}});
  document.fonts?.load("900 80px 'Playfair Display'").then(()=>{nameCache.clear();if(!playing)draw();}).catch(()=>{});
  changeScene();
  audioState();
})();
