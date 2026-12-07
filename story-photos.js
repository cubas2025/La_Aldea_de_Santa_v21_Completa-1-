(() => {
'use strict';
/* Cuentos con su nombre + hasta 3 fotos del niño o niña.
   Cada foto se recorta en el propio dispositivo (MediaPipe Selfie Segmenter, vendor/mediapipe: las fotos nunca se suben)
   y el niño o niña entra en cada escena del cuento como un personaje más: con la luz y el color de la escena,
   un aura dorada, sombra y nieve por delante. Si el recorte no encuentra a la persona, la foto aparece como un
   «espejo mágico» ovalado dentro de la escena. Se usa en la pantalla del cuento y en el PDF de 6 páginas.
   magic.js llama a ALDEA_STORY_PHOTOS.has() y .compose(escena, página, ancho, alto). */
const MAX=3,form=document.getElementById('story-form');if(!form)return;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let photos=[],version=0;   // [{cut: canvas con transparencia, oval: bool, thumb}]
const cache=new Map();

/* ---------- Interfaz en el formulario ---------- */
const box=document.createElement('div');box.className='portrait-controls sp-box';
box.innerHTML=`<label>Fotos del niño o niña · hasta ${MAX} · opcional<input type="file" accept="image/jpeg,image/png,image/webp" multiple data-sp-input></label>
<div class="sp-thumbs" data-sp-thumbs></div><p class="fine" data-sp-status role="status">Sube hasta ${MAX} fotos y aparecerá dentro de las escenas del cuento como un personaje. Mejor si se ve de cuerpo entero o de medio cuerpo, con buena luz. Se procesan solo en este dispositivo.</p>`;
form.querySelector('button[type="submit"]').before(box);
const input=box.querySelector('[data-sp-input]'),thumbs=box.querySelector('[data-sp-thumbs]'),status=box.querySelector('[data-sp-status]');
function paint(){
  thumbs.innerHTML=photos.map((p,i)=>`<figure><img src="${p.thumb}" alt="Foto ${i+1} recortada"><button type="button" data-sp-del="${i}" aria-label="Quitar foto ${i+1}">×</button>${p.oval?'<figcaption>espejo</figcaption>':''}</figure>`).join('');
  input.disabled=photos.length>=MAX;
}
thumbs.addEventListener('click',e=>{const b=e.target.closest('[data-sp-del]');if(!b)return;photos.splice(Number(b.dataset.spDel),1);changed();});
input.addEventListener('change',async()=>{
  const files=[...input.files].filter(f=>/^image\//.test(f.type)).slice(0,MAX-photos.length);input.value='';if(!files.length)return;
  status.textContent='✨ Preparando la magia: recortando las fotos en tu dispositivo…';
  for(const f of files){try{photos.push(await prepare(f));paint();}catch(err){console.error(err);status.textContent='No se pudo leer una de las fotos. Prueba con otra (JPG o PNG).';}}
  changed(true);
});
function changed(added){
  version++;cache.clear();paint();
  const n=photos.length,ovals=photos.filter(p=>p.oval).length;
  status.textContent=!n?`Sube hasta ${MAX} fotos y aparecerá dentro de las escenas del cuento como un personaje.`
    :`✅ ${n} foto${n>1?'s':''} lista${n>1?'s':''}.${ovals?' En '+ovals+' no se encontró bien a la persona: saldrá en un espejo mágico.':''} ${added?'Abre (o vuelve a abrir) el cuento para verla dentro de las escenas.':''}`;
  window.dispatchEvent(new CustomEvent('aldea:story-photos',{detail:{count:n}}));
}

/* ---------- Recorte con MediaPipe ---------- */
let segP=null;
function segmenter(){
  if(!segP)segP=import(new URL('vendor/mediapipe/vision_bundle.mjs',location.href).href).then(async({ImageSegmenter})=>{
    const fileset={wasmLoaderPath:new URL('vendor/mediapipe/wasm/vision_wasm_internal.js',location.href).href,wasmBinaryPath:new URL('vendor/mediapipe/wasm/vision_wasm_internal.wasm',location.href).href};
    return ImageSegmenter.createFromOptions(fileset,{baseOptions:{modelAssetPath:new URL('vendor/mediapipe/selfie_segmenter.tflite',location.href).href},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});
  }).catch(err=>{segP=null;throw err;});
  return segP;
}
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
async function bitmap(file){
  try{return await createImageBitmap(file,{imageOrientation:'from-image'});}
  catch{const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();return im;}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}}
}
async function prepare(file){
  const bm=await bitmap(file),s=Math.min(1,900/Math.max(bm.width,bm.height)),w=Math.round(bm.width*s),h=Math.round(bm.height*s);
  const src=mk(w,h);src.getContext('2d').drawImage(bm,0,0,w,h);
  let cut=null;
  try{
    const seg=await segmenter(),res=seg.segment(src),mask=res.confidenceMasks?.[0];
    if(mask){const conf=mask.getAsFloat32Array(),mw=mask.width,mh=mask.height;
      const m=mk(mw,mh),mc=m.getContext('2d'),id=mc.createImageData(mw,mh);let area=0;
      for(let i=0;i<conf.length;i++){const v=conf[i],a=v<=.3?0:v>=.7?255:Math.round((v-.3)/.4*255);id.data[i*4+3]=a;if(a>128)area++;}
      mc.putImageData(id,0,0);res.close?.();
      if(area/conf.length>.03){
        const out=mk(w,h),oc=out.getContext('2d');oc.drawImage(src,0,0);oc.globalCompositeOperation='destination-in';
        try{oc.filter='blur(1.5px)';}catch{}oc.drawImage(m,0,0,w,h);oc.filter='none';
        cut=trim(out);
      }
    }
  }catch(err){console.warn('Recorte no disponible, se usa el espejo mágico.',err);}
  const oval=!cut;if(oval)cut=ovalCut(src);
  const th=mk(160,160),tc=th.getContext('2d');tc.fillStyle=oval?'#fff':'#e9f0ff';tc.fillRect(0,0,160,160);const k=Math.min(150/cut.width,150/cut.height);tc.drawImage(cut,(160-cut.width*k)/2,(160-cut.height*k)/2,cut.width*k,cut.height*k);
  return {cut,oval,thumb:th.toDataURL('image/png')};
}
function trim(c){   // recorta al rectángulo donde está la persona
  const g=c.getContext('2d'),{width:w,height:h}=c,d=g.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=0,y1=0;
  for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)if(d[(y*w+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(x1<=x0||y1<=y0)return null;x0=Math.max(0,x0-4);y0=Math.max(0,y0-4);x1=Math.min(w,x1+4);y1=Math.min(h,y1+4);
  const o=mk(x1-x0,y1-y0);o.getContext('2d').drawImage(c,x0,y0,x1-x0,y1-y0,0,0,x1-x0,y1-y0);o.touchesBottom=y1>=h-6;return o;
}
function ovalCut(src){   // sin recorte: óvalo suave centrado arriba (donde suele estar la cara)
  const s=Math.min(src.width,src.height*.8),w=s*.8,h=s,o=mk(w,h),g=o.getContext('2d');
  g.drawImage(src,(src.width-w)/2,Math.max(0,(src.height-h)*.3),w,h,0,0,w,h);
  g.globalCompositeOperation='destination-in';g.save();g.translate(w/2,h/2);g.scale(1,h/w);
  const r=g.createRadialGradient(0,0,w*.36,0,0,w/2);r.addColorStop(0,'#000');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(-w/2,-w/2,w,w);g.restore();return o;
}

/* ---------- Fusión con la escena ---------- */
const imgCache=new Map();
const loadImg=src=>{if(!imgCache.has(src))imgCache.set(src,new Promise((ok,bad)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=bad;im.src=src;}));return imgCache.get(src);};
function avg(g,x,y,w,h){const d=g.getImageData(Math.max(0,x|0),Math.max(0,y|0),Math.max(1,w|0),Math.max(1,h|0)).data;let r=0,gg=0,b=0,n=0;for(let i=0;i<d.length;i+=16){r+=d[i];gg+=d[i+1];b+=d[i+2];n++;}return [r/n,gg/n,b/n];}
const lum=([r,g,b])=>.2126*r+.7152*g+.0722*b;
async function compose(sceneSrc,page,W=1200,H=900){
  if(!photos.length)return null;
  const key=`${version}|${sceneSrc}|${page}|${W}x${H}`;if(cache.has(key))return cache.get(key);
  const pr=(async()=>{
    const scene=await loadImg(sceneSrc),c=mk(W,H),g=c.getContext('2d',{willReadFrequently:true});
    const s=Math.max(W/scene.width,H/scene.height),sw=W/s,sh=H/s;g.drawImage(scene,(scene.width-sw)/2,(scene.height-sh)/2,sw,sh,0,0,W,H);
    const p=photos[page%photos.length],cut=p.cut,left=page%2===0;
    if(p.oval){mirror(g,cut,W,H,left);}
    else{
      const full=!cut.touchesBottom,ratio=cut.height/cut.width;
      let ch=H*(full?.66:.6),cw=ch/ratio;if(cw>W*.42){cw=W*.42;ch=cw*ratio;}
      const cx=left?W*.2:W*.8,x=cx-cw/2,y=H-ch-(full?H*.035:0);
      const sceneC=avg(g,x,y,cw,ch),tinted=mk(cw,ch),tg=tinted.getContext('2d');
      const kid=avg(cut.getContext('2d'),0,0,cut.width,cut.height),br=Math.max(.72,Math.min(1.12,(lum(sceneC)+40)/(lum(kid)+1)));
      try{tg.filter=`brightness(${br.toFixed(2)}) saturate(1.05)`;}catch{}tg.drawImage(cut,0,0,cw,ch);tg.filter='none';
      tg.globalCompositeOperation='source-atop';tg.fillStyle=`rgba(${sceneC.map(v=>v|0).join(',')},.24)`;tg.fillRect(0,0,cw,ch);   // toma el color de la escena
      const light=tg.createLinearGradient(left?cw:0,0,left?0:cw,ch);light.addColorStop(0,'rgba(255,214,150,.28)');light.addColorStop(.55,'rgba(255,214,150,0)');light.addColorStop(1,'rgba(10,20,50,.22)');tg.fillStyle=light;tg.fillRect(0,0,cw,ch);
      if(full){const sh2=g.createRadialGradient(cx,y+ch,4,cx,y+ch,cw*.6);sh2.addColorStop(0,'rgba(0,0,0,.45)');sh2.addColorStop(1,'rgba(0,0,0,0)');g.save();g.translate(0,y+ch);g.scale(1,.18);g.fillStyle=sh2;g.fillRect(cx-cw,-cw,cw*2,cw*2);g.restore();}
      g.save();g.shadowColor='rgba(255,226,150,.85)';g.shadowBlur=W*.03;g.drawImage(tinted,x,y);g.restore();   // aura dorada
      g.drawImage(tinted,x,y);
      sparkle(g,cx,y,cw,ch,page);
    }
    snow(g,W,H,page);
    const v=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.45,W/2,H/2,Math.max(W,H)*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=v;g.fillRect(0,0,W,H);
    return c;
  })();
  cache.set(key,pr);pr.catch(()=>cache.delete(key));return pr;
}
function rnd(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function sparkle(g,cx,y,cw,ch,page){const r=rnd(page*97+7);g.save();g.globalCompositeOperation='lighter';
  for(let i=0;i<26;i++){const a=r()*Math.PI*2,d=.45+r()*.35,x=cx+Math.cos(a)*cw*d,yy=y+ch*.45+Math.sin(a)*ch*.5*d,s=1.5+r()*4;
    const gr=g.createRadialGradient(x,yy,0,x,yy,s*4);gr.addColorStop(0,'rgba(255,240,190,.95)');gr.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=gr;g.fillRect(x-s*4,yy-s*4,s*8,s*8);}
  g.restore();}
function snow(g,W,H,page){const r=rnd(page*31+3);g.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<70;i++){const s=r()*2.6+.6;g.globalAlpha=.4+r()*.5;g.beginPath();g.arc(r()*W,r()*H,s*W/1200,0,7);g.fill();}g.globalAlpha=1;}
function mirror(g,cut,W,H,left){   // espejo mágico con marco dorado
  const h=H*.5,w=h*cut.width/cut.height,cx=left?W*.2:W*.8,cy=H*.6;
  g.save();g.shadowColor='rgba(255,220,130,.9)';g.shadowBlur=W*.04;g.fillStyle='#e7c06a';g.beginPath();g.ellipse(cx,cy,w/2+14,h/2+14,0,0,7);g.fill();g.restore();
  const fr=g.createLinearGradient(cx-w/2,cy-h/2,cx+w/2,cy+h/2);fr.addColorStop(0,'#fff3c0');fr.addColorStop(.5,'#b98a2a');fr.addColorStop(1,'#ffe08a');g.fillStyle=fr;g.beginPath();g.ellipse(cx,cy,w/2+14,h/2+14,0,0,7);g.fill();
  g.fillStyle='#fffaf0';g.beginPath();g.ellipse(cx,cy,w/2+2,h/2+2,0,0,7);g.fill();g.drawImage(cut,cx-w/2,cy-h/2,w,h);
  const gl=g.createLinearGradient(cx-w/2,cy-h/2,cx+w/2,cy+h/2);gl.addColorStop(0,'rgba(255,255,255,.28)');gl.addColorStop(.4,'rgba(255,255,255,0)');g.fillStyle=gl;g.beginPath();g.ellipse(cx,cy,w/2,h/2,0,0,7);g.fill();
  sparkle(g,cx,cy-h/2,w*1.2,h,3);
}
async function composeUrl(sceneSrc,page,W,H){const c=await compose(sceneSrc,page,W,H);if(!c)return null;if(!c._url)c._url=await new Promise(ok=>c.toBlob(b=>ok(URL.createObjectURL(b)),'image/jpeg',.9));return c._url;}

window.ALDEA_STORY_PHOTOS={has:()=>photos.length>0,count:()=>photos.length,compose,composeUrl,preload:()=>segmenter().catch(()=>{})};
/* Precarga el recortador cuando abren la sección de cuentos (≈10 MB, solo una vez y solo si van a subir fotos). */
input.addEventListener('click',()=>segmenter().catch(()=>{}),{once:true});
})();
