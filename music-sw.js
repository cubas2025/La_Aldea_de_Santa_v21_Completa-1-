/* CUBAS TV · Music: guarda la página en el celular para que abra y suene sin internet.
   Tus canciones y tu fondo viven en el dispositivo (IndexedDB); aquí solo se guarda la página. */
const C='cubastv-music-v12';
const SHELL=['music','music.html','music.css?v=m11','music-data.js?v=m7','music.js?v=m8','music-rec.js?v=m8','radio-flujo.js?v=1','music-radio.js?v=6','instalar.js?v=3','radio-chat.js?v=1','music.webmanifest',
  'assets/marca/cubastv.svg','assets/marca/cubastv-icono.svg','assets/marca/music-192.png','assets/marca/music-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('cubastv-music-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;   // audio y video del canal: directo de la red
  if(u.pathname.startsWith('/api/'))return;   // la radio en vivo: siempre de la red
  if(/\.(mp3|m4a|ogg|wav|mp4|webm)$/i.test(u.pathname))return;
  /* primero la red (para recibir mejoras) y, sin internet, la copia guardada */
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));}return res;})
    .catch(()=>caches.match(r,{ignoreSearch:u.pathname.endsWith('.html')}).then(m=>m||caches.match(u.pathname.slice(1)).then(m2=>m2||(r.mode==='navigate'?caches.match('music.html'):Response.error())))));
});
