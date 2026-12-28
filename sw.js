/* CUBAS TV · La aldea mágica instalada como app.
   Siempre pide la versión nueva a internet (así llegan solas las mejoras). Sin conexión muestra la última portada guardada. */
const C='cubastv-app-v4';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','tv','assets/marca/app-192.png','assets/marca/cubastv.svg']).catch(()=>{})).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('cubastv-app-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||r.mode!=='navigate')return;   // solo las páginas; lo demás va directo a la red
  const u=new URL(r.url);if(u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/music'))return;
  const key=/^\/tv(\.html)?$/.test(u.pathname)?'tv':(u.pathname==='/'||u.pathname==='/index.html')?'index.html':'';
  const pide=()=>fetch(r).then(res=>{if(res.ok&&key){const cp=res.clone();caches.open(C).then(c=>c.put(key,cp));}return res;});
  const otra=()=>new Promise(ok=>setTimeout(ok,1500)).then(pide);   // un corte corto de internet: se intenta otra vez
  e.respondWith(pide().catch(otra).catch(otra).catch(()=>(key?caches.match(key):Promise.resolve()).then(m=>m||espera())));
});
// Sin internet en las demás páginas: aviso bonito que vuelve a intentar solo (la portada guardada ahí saldría sin diseño)
function espera(){return new Response(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Conectando… · CUBAS TV</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#15120f;color:#fff;font:18px/1.5 Arial,sans-serif;text-align:center}main{padding:24px;max-width:420px}i{display:block;width:46px;height:46px;margin:0 auto 22px;border:5px solid #4a3a30;border-top-color:#ff7a3d;border-radius:50%;animation:g 1s linear infinite}@keyframes g{to{transform:rotate(1turn)}}h1{font-size:26px;margin:0 0 8px}p{margin:0 0 22px;color:#e6dcd4}button{font:700 17px Arial;border:0;border-radius:12px;padding:14px 26px;background:#ff7a3d;color:#15120f;cursor:pointer}</style></head><body><main><i></i><h1>Se cortó el internet</h1><p>Vuelvo a intentarlo en unos segundos. No cierres esta página.</p><button onclick="location.reload()">Intentar ahora</button></main><script>addEventListener('online',()=>location.reload());setTimeout(()=>location.reload(),6000)</script></body></html>`,{status:503,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}});}
