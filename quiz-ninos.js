(() => {
'use strict';
/* Quiz Niños en la web: gratis, sin pago. Partidas de 10 preguntas fáciles de primaria (9 materias, 1000 preguntas)
   y, cada 3 partidas, un cuento de Navidad con su análisis y un quiz de 10 preguntas del cuento.
   Las preguntas no se repiten en este navegador hasta haber visto las 1000.
   Cada partida suma sus aciertos al ranking del Quiz Niños (supabase/actualizacion-quiz-ninos.sql),
   el mismo que se proyecta en la cinta del en vivo. */
const PER=10,$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d;}catch{return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const RK=()=>window.ALDEA_RANKING,PA=()=>window.ALDEA_PAISES,db=()=>window.ALDEA_DB;
const flagImg=c=>c&&PA()?.flag(c)?`<img class="rk-flag" src="${esc(PA().flag(c))}" alt="${esc(PA().name(c))}" width="28" height="21" loading="lazy">`:'';
const medal=n=>n===1?'🥇':n===2?'🥈':n===3?'🥉':`${n}.º`;
const ICO={mat:'➕',cyt:'🔬',arte:'🎨',rel:'🙏',com:'📚',ing:'🔠',ps:'🌎',rm:'🧮',rv:'🔤'};

let dataP=null;
function loadData(){
  if(window.ALDEA_QUIZ_NINOS&&window.ALDEA_CUENTOS_NAVIDAD)return Promise.resolve();
  if(!dataP){const one=src=>new Promise((ok,bad)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=ok;s.onerror=()=>{dataP=null;s.remove();bad(new Error('No se pudieron cargar las preguntas. Revisa tu conexión.'));};document.head.append(s);});
    dataP=Promise.all([window.ALDEA_QUIZ_NINOS?0:one('quiz-ninos-data.js'),window.ALDEA_CUENTOS_NAVIDAD?0:one('cuentos-navidad-data.js')]);}
  return dataP;
}
/* Preguntas sin repetir: se recuerdan las ya vistas (por número) hasta completar todas las de la materia. */
function pick(mat){
  const Q=window.ALDEA_QUIZ_NINOS,seen=new Set(store.get('aldea-ninos-vistas',[]));
  let pool=Q.map((q,i)=>i).filter(i=>mat==='all'||Q[i].category===mat);
  let fresh=pool.filter(i=>!seen.has(i));
  if(fresh.length<PER){for(const i of pool)seen.delete(i);fresh=pool;}
  /* que no salgan dos seguidas de la misma materia */
  const out=[];for(const i of shuffle(fresh)){if(out.length>=PER)break;if(mat==='all'&&out.length&&Q[out.at(-1)].category===Q[i].category&&fresh.length>40)continue;out.push(i);}
  for(const i of shuffle(fresh)){if(out.length>=PER)break;if(!out.includes(i))out.push(i);}
  for(const i of out)seen.add(i);store.set('aldea-ninos-vistas',[...seen]);
  return out.map(i=>Q[i]);
}

let dlg=null;
function dialog(){
  if(dlg)return dlg;
  dlg=document.createElement('dialog');dlg.className='ap-gate rk-dialog qn-dialog';dlg.setAttribute('aria-labelledby','qn-title');
  dlg.innerHTML='<button type="button" class="ap-gate-close" aria-label="Cerrar">×</button><div data-qn-body></div>';
  document.body.append(dlg);dlg.querySelector('.ap-gate-close').addEventListener('click',()=>{try{speechSynthesis.cancel();}catch{}dlg.close();});
  dlg.addEventListener('close',()=>{try{speechSynthesis.cancel();}catch{}});
  return dlg;
}
/* La voz lee frase por frase: las voces del navegador se cortan solas en los textos largos (~15 s). */
function speak(t){try{if(!store.get('aldea-ninos-voz',true))return;const s=speechSynthesis;s.cancel();const v=s.getVoices().find(v=>/^es/i.test(v.lang));const parts=[];let cur='';for(const f of String(t).split(/(?<=[.!?…;:»])\s+/)){if(cur&&(cur+' '+f).length>170){parts.push(cur);cur=f;}else cur=cur?cur+' '+f:f;}if(cur)parts.push(cur);for(const p of parts){const u=new SpeechSynthesisUtterance(p);u.lang='es-MX';if(v)u.voice=v;s.speak(u);}}catch{}}

function play(mat='all'){
  const d=dialog(),body=d.querySelector('[data-qn-body]');if(!d.open)d.showModal();
  body.innerHTML='<p class="fine">Preparando las preguntas…</p>';
  loadData().then(()=>{
    const p=RK()?.profile()||{apodo:'',pais:''};
    const opts=(PA()?.list()||[]).map(c=>`<option value="${c.code}"${c.code===(p.pais||'pe')?' selected':''}>${esc(c.name)}</option>`).join('');
    const mats=window.ALDEA_MATERIAS_NINOS||{};
    body.innerHTML=`<span class="paywall-lock" aria-hidden="true">🧒</span><p class="eyebrow">QUIZ NIÑOS · GRATIS</p><h2 id="qn-title">¿Listo para jugar?</h2><p>10 preguntas fáciles de primaria. Cada acierto suma 1 punto en el ranking del Quiz Niños, que sale en la cinta del en vivo. Cada 3 partidas, ¡un cuento de Navidad con su quiz!</p>
<form class="rk-form" data-start><div class="rk-profile"><label>Tu nombre o apodo<input name="apodo" maxlength="20" minlength="2" required value="${esc(p.apodo)}" placeholder="Ej. Lucía, Mateo"></label><label>Tu país<select name="pais" required>${opts}</select></label></div>
<label>Materia<select name="mat"><option value="all">🎒 Todas las materias</option>${Object.entries(mats).map(([k,v])=>`<option value="${k}"${k===mat?' selected':''}>${ICO[k]||''} ${esc(v)}</option>`).join('')}</select></label>
<label class="qn-voice"><input type="checkbox" name="voz"${store.get('aldea-ninos-voz',true)?' checked':''}> 🔊 Leer las preguntas en voz alta</label>
<button type="submit" class="button">▶ Empezar</button><p class="fine" data-st role="status"></p></form><p class="fine">Por seguridad, usa solo tu apodo, no tu nombre completo.</p>`;
    body.querySelector('[data-start]').addEventListener('submit',e=>{e.preventDefault();const f=e.target;
      const pr=RK()?.saveProfile(f.apodo.value,f.pais.value);store.set('aldea-ninos-voz',f.voz.checked);
      if(!pr||pr.apodo.length<2){body.querySelector('[data-st]').textContent='Escribe un apodo de al menos 2 letras.';return;}
      const n=store.get('aldea-ninos-partidas',0);
      if(n>0&&n%3===0&&store.get('aldea-ninos-cuento-en',-1)!==n){store.set('aldea-ninos-cuento-en',n);story(f.mat.value);}
      else round(pick(f.mat.value),{mat:f.mat.value});});
  }).catch(err=>{body.innerHTML=`<p>${esc(err.message)}</p>`;});
}
/* Una partida (o el quiz de un cuento) */
function round(qs,ctx){
  const body=dialog().querySelector('[data-qn-body]'),mats=window.ALDEA_MATERIAS_NINOS||{};let i=0,score=0;
  const ask=()=>{
    const q=qs[i],opts=shuffle([q.answer,...q.wrong]);dlg.scrollTop=0;
    const tag=ctx.cuento?`📖 ${esc(ctx.cuento.titulo)}`:`${ICO[q.category]||''} ${esc(mats[q.category]||'')}`;
    body.innerHTML=`<p class="eyebrow">${tag} · PREGUNTA ${i+1} DE ${qs.length} · ⭐ ${score}</p><progress max="${qs.length}" value="${i}" class="rk-progress"></progress><h2 id="qn-title" class="rk-q">${esc(q.question)}</h2><div class="rk-options qn-options">${opts.map((o,k)=>`<button type="button" class="button outline" data-o="${esc(o)}"><b>${'ABC'[k]}</b> ${esc(o)}</button>`).join('')}</div><p class="rk-feedback" role="status"></p>`;
    speak(`${q.question} ${opts.map((o,k)=>`${'ABC'[k]}: ${o}.`).join(' ')}`);
    body.querySelector('.rk-options').addEventListener('click',e=>{
      const b=e.target.closest('[data-o]'),box=body.querySelector('.rk-options');if(!b||box.dataset.done)return;box.dataset.done='1';
      const ok=b.dataset.o===String(q.answer);if(ok)score++;
      for(const x of body.querySelectorAll('[data-o]')){x.disabled=true;if(x.dataset.o===String(q.answer))x.classList.add('rk-right');else if(x===b)x.classList.add('rk-wrong');}
      const fb=(ok?'¡Muy bien! ':'Era: '+q.answer+'. ')+(q.explanation||'');body.querySelector('.rk-feedback').textContent=(ok?'🎉 ':'💡 ')+fb;speak(fb);
      const next=document.createElement('button');next.type='button';next.className='button';next.textContent=i===qs.length-1?'Ver mi resultado':'Siguiente pregunta →';
      next.addEventListener('click',()=>{i++;if(i<qs.length)ask();else finish();});body.append(next);next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',behavior:'smooth'});
    });
  };
  const finish=async()=>{
    if(!ctx.cuento)store.set('aldea-ninos-partidas',store.get('aldea-ninos-partidas',0)+1);
    const n=store.get('aldea-ninos-partidas',0),toStory=!ctx.cuento&&n%3===0;
    const msg=score>=9?'¡Eres un genio de la aldea!':score>=7?'¡Excelente trabajo!':score>=5?'¡Muy bien, sigue así!':'¡Buen intento! Jugando se aprende.';
    body.innerHTML=`<span class="paywall-lock" aria-hidden="true">${score>=7?'🏆':score>=5?'⭐':'💪'}</span><h2 id="qn-title">¡${score} de ${qs.length} aciertos!</h2><p>${msg}</p><div data-rank><p class="fine">Guardando tus puntos…</p></div>
<div class="paywall-actions">${toStory?'<button type="button" class="button green" data-story>📖 ¡Hora del cuento de Navidad!</button>':'<button type="button" class="button" data-again>▶ Otra partida</button>'}<button type="button" class="button outline" data-rank-open>🏆 Ver ranking</button></div>`;
    speak(`${score} de ${qs.length} aciertos. ${msg}`);
    body.querySelector('[data-again]')?.addEventListener('click',()=>round(pick(ctx.mat||'all'),{mat:ctx.mat||'all'}));
    body.querySelector('[data-story]')?.addEventListener('click',()=>{store.set('aldea-ninos-cuento-en',n);story(ctx.mat||'all');});
    body.querySelector('[data-rank-open]').addEventListener('click',()=>ranking());
    const r=body.querySelector('[data-rank]');
    try{const res=await RK()?.submit(score,'ninos');
      r.innerHTML=!res?'<p class="fine">El ranking se activará pronto.</p>':res.guardada?`<p class="rk-saved">🏆 <strong>+${score} puntos</strong> en el Quiz Niños. Llevas ${esc(res.puntos)} puntos${res.puesto?` y vas en el puesto <strong>${esc(res.puesto)}.º</strong>`:''}.</p>`
        :`<p class="rk-saved">Esta partida no sumó: espera unos segundos entre partidas. Llevas <strong>${esc(res.puntos)}</strong> puntos.</p>`;
    }catch(err){r.innerHTML=`<p class="fine">${esc(err.message)}</p>`;}
    window.dispatchEvent(new CustomEvent('aldea:ninos-round',{detail:{score}}));
  };
  ask();
}
/* Cuento de Navidad: páginas, análisis y quiz de 10 preguntas */
function story(mat){
  const C=window.ALDEA_CUENTOS_NAVIDAD,k=store.get('aldea-ninos-cuento',0)%C.length,cu=C[k],body=dialog().querySelector('[data-qn-body]');
  store.set('aldea-ninos-cuento',k+1);let pg=0;
  const page=()=>{dlg.scrollTop=0;
    body.innerHTML=`<p class="eyebrow">📖 CUENTO DE NAVIDAD · PÁGINA ${pg+1} DE ${cu.paginas.length}</p><figure class="qn-story-img"><img src="${esc(cu.img)}" alt=""></figure><h2 id="qn-title">${esc(cu.titulo)}</h2><p class="fine">${esc(cu.autor)}</p><p class="qn-page">${esc(cu.paginas[pg])}</p><div class="paywall-actions"><button type="button" class="button" data-next>${pg<cu.paginas.length-1?'Siguiente página →':'🔎 Analicemos el cuento'}</button></div>`;
    speak(cu.paginas[pg]);
    body.querySelector('[data-next]').addEventListener('click',()=>{pg++;if(pg<cu.paginas.length)page();else analysis();});
  };
  const analysis=()=>{const a=cu.analisis;dlg.scrollTop=0;
    body.innerHTML=`<p class="eyebrow">🔎 ANALICEMOS EL CUENTO</p><h2 id="qn-title">${esc(cu.titulo)}</h2><dl class="qn-ana"><dt>👥 Personajes</dt><dd>${esc(a.personajes)}</dd><dt>📍 Lugar</dt><dd>${esc(a.lugar)}</dd><dt>💡 Mensaje</dt><dd>${esc(a.mensaje)}</dd><dt>💛 Valores</dt><dd>${esc(a.valores)}</dd></dl><div class="paywall-actions"><button type="button" class="button green" data-go>📝 Quiz del cuento (10 preguntas)</button></div>`;
    speak(`Personajes: ${a.personajes} Lugar: ${a.lugar} Mensaje: ${a.mensaje} Valores: ${a.valores}`);
    body.querySelector('[data-go]').addEventListener('click',()=>round(shuffle(cu.preguntas),{mat,cuento:cu}));
  };
  page();
}
/* Ranking del Quiz Niños */
async function ranking(){
  const body=dialog().querySelector('[data-qn-body]');if(!dlg.open)dlg.showModal();
  let period='semana';
  const draw=async()=>{
    body.innerHTML=`<p class="eyebrow">🏆 RANKING · QUIZ NIÑOS</p><h2 id="qn-title">Los más sabios de la aldea</h2><div class="rk-tabs" role="tablist"><button type="button" role="tab" data-p="semana" aria-selected="${period==='semana'}">Esta semana</button><button type="button" role="tab" data-p="total" aria-selected="${period==='total'}">De todos los tiempos</button></div><div data-list><p class="fine">Cargando…</p></div><div class="paywall-actions"><button type="button" class="button" data-play>▶ Jugar una partida</button></div>`;
    body.querySelector('.rk-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b){period=b.dataset.p;draw();}});
    body.querySelector('[data-play]').addEventListener('click',()=>play());
    const list=body.querySelector('[data-list]');
    if(!db()?.configured){list.innerHTML='<p class="fine">El ranking se activará pronto.</p>';return;}
    try{const sb=await db().client();const {data,error}=await sb.rpc('ranking_quiz_ninos',{p_periodo:period,p_limite:30,p_jugador:RK()?.profile().id||null});if(error)throw error;
      list.innerHTML=!data?.length?'<p class="rk-empty">Todavía no hay puntos. ¡Juega y sé el primero!</p>'
        :`<ol class="rk-table">${data.map(r=>`<li class="${r.yo?'rk-me':''}${r.puesto<=3?' rk-top':''}"><span class="rk-pos">${medal(Number(r.puesto))}</span>${flagImg(r.pais)}<span class="rk-name">${esc(r.apodo)}${r.yo?' <small>(tú)</small>':''}</span><span class="rk-pts"><strong>${esc(r.puntos)}</strong> pts<small>${esc(r.partidas)} partida${Number(r.partidas)===1?'':'s'}</small></span></li>`).join('')}</ol>`;
    }catch{list.innerHTML='<p class="fine">No se pudo cargar el ranking. Revisa tu conexión.</p>';}
  };
  draw();
}

/* Tarjeta en «Juegos» */
function mount(){
  const sec=$('#juegos');if(!sec||sec.querySelector('.qn-card'))return;
  const card=document.createElement('div');card.className='panel qn-card';
  card.innerHTML=`<div class="qn-card-text"><p class="eyebrow">NUEVO · 100 % GRATIS</p><h3>🧒 Quiz Niños</h3><p>1000 preguntas fáciles de primaria: matemática, ciencia y ambiente, arte, religión, comunicación, inglés, personal social y razonamiento. Cada 3 partidas, ¡un cuento de Navidad con su quiz! Tus puntos salen en el ranking del en vivo.</p></div><div class="qn-card-actions"><button type="button" class="button green" data-qn-play>▶ Jugar Quiz Niños</button><button type="button" class="button outline small" data-qn-rank>🏆 Ranking Quiz Niños</button></div>`;
  const head=sec.querySelector('.section-heading');(head||sec.firstChild).after(card);
  card.querySelector('[data-qn-play]').addEventListener('click',()=>play());
  card.querySelector('[data-qn-rank]').addEventListener('click',()=>ranking());
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
window.ALDEA_QUIZ_NINOS_WEB={play,ranking};
})();
