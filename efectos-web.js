/* Efectos de radionovela en los cuentos de la web: mientras la voz narra una página, suena el ambiente
   de la escena (lluvia, mar, bosque…) bajito y hasta dos golpes (perro, puerta, campanas…).
   Usa la lista de efectos.js. Nunca los de miedo: los cuentos de la web son para niños. */
(function(){
  let amb=null,timers=[],gen=0;
  const E=()=>window.ALDEA_EFECTOS;
  const ok=t=>{const c=E()?.cat?.[t];return c&&c.files.length&&!c.miedo;};
  const pick=(t,w)=>{const f=E().cat[t].files,k=String(w||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').slice(0,4),
    hit=k?f.filter(x=>x.includes(k)):[],l=hit.length?hit:f;return l[Math.floor(Math.random()*l.length)];};
  function fade(a,to,ms,done){const from=a.volume,t0=performance.now();(function st(){const p=Math.min(1,(performance.now()-t0)/ms);
    a.volume=Math.max(0,Math.min(1,from+(to-from)*p));if(p<1)requestAnimationFrame(st);else done&&done();})();}
  function stop(){gen++;timers.forEach(clearTimeout);timers=[];if(amb){const a=amb;amb=null;fade(a,0,700,()=>a.pause());}}
  function play(text){
    stop();if(!E())return;const my=gen,ambs=[],shots=[];
    for(const r of E().reglas){if(!ok(r.fx))continue;const m=new RegExp(r.re,'i').exec(String(text||''));if(!m)continue;
      (E().cat[r.fx].tipo==='amb'?ambs:shots).push([r.fx,m[0]]);}
    if(ambs[0]){const [t,w]=ambs[0],a=new Audio(pick(t,w));a.loop=true;a.volume=0;amb=a;
      a.play().then(()=>{if(my===gen)fade(a,E().cat[t].vol*0.28,1500);}).catch(()=>{});}
    shots.slice(0,2).forEach(([t,w],i)=>timers.push(setTimeout(()=>{if(my!==gen)return;const a=new Audio(pick(t,w));
      a.volume=Math.min(1,E().cat[t].vol*0.45);a.play().catch(()=>{});},1500+i*4000)));
  }
  window.ALDEA_FX_WEB={play,stop};
  window.addEventListener('pagehide',stop);
})();
