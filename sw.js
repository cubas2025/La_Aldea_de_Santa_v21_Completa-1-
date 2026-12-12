/* CUBAS TV · La aldea mágica instalada como app.
   Siempre pide la versión nueva a internet (así llegan solas las mejoras). Sin conexión muestra la última portada guardada. */
const C='cubastv-app-v2';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','tv','assets/marca/app-192.png','assets/marca/cubastv.svg']).catch(()=>{})).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('cubastv-app-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||r.mode!=='navigate')return;   // solo las páginas; lo demás va directo a la red
  const u=new URL(r.url);if(u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/music'))return;
  const key=/^\/tv(\.html)?$/.test(u.pathname)?'tv':(u.pathname==='/'||u.pathname.endsWith('/index.html'))?'index.html':'';
  e.respondWith(fetch(r).then(res=>{if(res.ok&&key){const cp=res.clone();caches.open(C).then(c=>c.put(key,cp));}return res;})
    .catch(()=>caches.match(key||'index.html').then(m=>m||caches.match('tv')).then(m=>m||Response.error())));
});
