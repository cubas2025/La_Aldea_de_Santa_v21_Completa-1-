(() => {
'use strict';
/* Ranking del gran reto y «reto para descargar».
   - Cada partida de 10 preguntas suma sus aciertos al ranking (apodo + país con su bandera).
   - Sin pase, el video «El primer destello» se descarga ganando una partida: con 6 o más aciertos
     (3 descargas en total por cuenta; lo cuenta supabase/actualizacion-pase-destello.sql).
   Base de datos: supabase/actualizacion-ranking-quiz.sql */
const MIN_TO_UNLOCK=6, QUESTIONS=10, RETO_MAX=3;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pay=()=>window.ALDEA_PAY, db=()=>window.ALDEA_DB, PA=()=>window.ALDEA_PAISES;
const store={get(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const flagImg=(code,cls='rk-flag')=>code&&PA()?.flag(code)?`<img class="${cls}" src="${esc(PA().flag(code))}" alt="${esc(PA().name(code))}" width="28" height="21" loading="lazy">`:'';
const medal=n=>n===1?'🥇':n===2?'🥈':n===3?'🥉':`${n}.º`;

/* ---------- Perfil del jugador (en este navegador) ---------- */
function profile(){let p=store.get('aldea-jugador');if(!p||!p.id){p={id:uuid(),apodo:'',pais:''};store.set('aldea-jugador',p);}return p;}
function saveProfile(apodo,pais){const p={...profile(),apodo:String(apodo||'').trim().replace(/\s+/g,' ').slice(0,20),pais:String(pais||'').toLowerCase()};store.set('aldea-jugador',p);window.dispatchEvent(new CustomEvent('aldea:jugador',{detail:p}));return p;}
const ready=p=>p.apodo.length>=2&&/^[a-z]{2}$/.test(p.pais);
function defaultCountry(){const c=pay()?.country?.().id;return c&&PA()?.flag(c)?c:'pe';}
function profileFields(prefix,suggest=''){
  const p=profile(),pais=p.pais||defaultCountry();
  const opts=(PA()?.list()||[]).map(c=>`<option value="${c.code}"${c.code===pais?' selected':''}>${esc(c.name)}</option>`).join('');
  return `<div class="rk-profile"><label>Tu nombre o apodo para el ranking<input name="${prefix}apodo" maxlength="20" minlength="2" required autocomplete="nickname" value="${esc(p.apodo||suggest)}" placeholder="Ej. Lucía, Mateo-Crack"></label><label>Tu país<span class="rk-country">${flagImg(pais,'rk-flag rk-flag-pick')}<select name="${prefix}pais" required>${opts}</select></span></label></div>`;
}
function bindFlag(root,prefix){const sel=root.querySelector(`select[name="${prefix}pais"]`);sel?.addEventListener('change',()=>{const img=root.querySelector('.rk-flag-pick');if(img){img.src=PA().flag(sel.value);img.alt=PA().name(sel.value);}});}

/* ---------- Guardar una partida ---------- */
async function submit(aciertos,origen='quiz'){
  const p=profile();if(!ready(p))return null;
  if(!db()?.configured)return null;
  const sb=await db().client();
  const {data,error}=await sb.rpc('sumar_partida_quiz',{p_jugador:p.id,p_apodo:p.apodo,p_pais:p.pais,p_aciertos:aciertos,p_origen:origen});
  if(error)throw new Error(error.message||'No se pudo guardar tu puntaje.');
  window.dispatchEvent(new CustomEvent('aldea:ranking',{detail:data}));
  return data;
}
function resultLine(r,aciertos){
  if(!r)return '';
  if(!r.guardada)return `<p class="rk-saved">Esta partida no sumó: espera unos segundos entre partidas. Llevas <strong>${esc(r.puntos)}</strong> puntos · puesto <strong>${esc(r.puesto)}.º</strong>.</p>`;
  return `<p class="rk-saved">🏆 <strong>+${esc(aciertos)} puntos</strong> en el ranking. Llevas ${esc(r.puntos)} puntos y vas en el puesto <strong>${esc(r.puesto)}.º</strong>. <a href="#ranking">Ver ranking →</a></p>`;
}

/* ---------- Al terminar una partida del gran reto (magic.js avisa con «aldea:quiz-round») ---------- */
window.addEventListener('aldea:quiz-round',e=>{
  const {score=0,total=QUESTIONS,name=''}=e.detail||{};if(total!==QUESTIONS)return;
  const stage=$('#quiz-stage');if(!stage)return;
  const box=document.createElement('div');box.className='rk-after panel';stage.prepend(box);
  const send=async()=>{box.innerHTML='<p class="fine">Guardando tu puntaje…</p>';try{box.innerHTML=resultLine(await submit(score,'quiz'),score)||'';}catch(err){box.innerHTML=`<p class="fine">${esc(err.message)}</p>`;}};
  if(ready(profile())){send();return;}
  box.innerHTML=`<form class="rk-form"><p><strong>🏆 Guarda tus ${esc(score)} puntos en el ranking</strong></p>${profileFields('rk-',name)}<button type="submit" class="button">Guardar en el ranking</button></form>`;
  bindFlag(box,'rk-');
  box.querySelector('form').addEventListener('submit',ev=>{ev.preventDefault();const f=ev.target;saveProfile(f['rk-apodo'].value,f['rk-pais'].value);if(!ready(profile())){pay()?.toast('Escribe un apodo de al menos 2 letras.');return;}send();});
});

/* ---------- Página «Ranking» ---------- */
let period='semana';
async function loadRanking(){
  const list=$('#rk-list');if(!list)return;
  if(!db()?.configured){list.innerHTML='<p class="fine">El ranking se activará pronto.</p>';return;}
  list.innerHTML='<p class="fine">Cargando el ranking…</p>';
  try{
    const sb=await db().client();
    const {data,error}=await sb.rpc('ranking_quiz',{p_periodo:period,p_limite:50,p_jugador:profile().id});
    if(error)throw error;
    if(!data?.length){list.innerHTML=`<p class="rk-empty">Todavía no hay puntos ${period==='semana'?'esta semana':''}. ¡Juega una partida y sé el primero!</p>`;return;}
    list.innerHTML=`<ol class="rk-table">${data.map(r=>`<li class="${r.yo?'rk-me':''}${r.puesto<=3?' rk-top':''}"><span class="rk-pos">${medal(Number(r.puesto))}</span>${flagImg(r.pais)}<span class="rk-name">${esc(r.apodo)}${r.yo?' <small>(tú)</small>':''}</span><span class="rk-pts"><strong>${esc(r.puntos)}</strong> pts<small>${esc(r.partidas)} partida${Number(r.partidas)===1?'':'s'}</small></span></li>`).join('')}</ol>`;
  }catch{list.innerHTML='<p class="fine">No se pudo cargar el ranking. Revisa tu conexión.</p>';}
}
function buildRankingPage(){
  const root=$('#ranking');if(!root||root.dataset.built)return;root.dataset.built='1';
  root.innerHTML=`<div class="wrap"><div class="section-heading"><div><p class="eyebrow">EL GRAN RETO DE APRENDER</p><h2>Ranking de<br><em>los más sabios.</em></h2></div><p>Cada partida tiene 10 preguntas y cada acierto suma 1 punto a tu total. ¡Juega, acumula puntos y sube hasta el primer lugar!</p></div>
<div class="rk-layout"><div class="panel rk-board"><div class="rk-tabs" role="tablist"><button type="button" role="tab" data-period="semana" aria-selected="true">Esta semana</button><button type="button" role="tab" data-period="total" aria-selected="false">De todos los tiempos</button></div><div id="rk-list" aria-live="polite"></div><p class="fine">El ranking semanal empieza de cero cada lunes (hora de Perú).</p></div>
<aside class="panel rk-side"><h3>Tu perfil de jugador</h3><form id="rk-profile-form">${profileFields('pf-')}<button type="submit" class="button outline small">Guardar mi perfil</button><p class="fine" id="rk-profile-status" role="status"></p></form><a class="button" href="#juegos">✦ Jugar una partida</a><p class="fine">Solo mostramos tu apodo y tu bandera. Por seguridad, no uses tu nombre completo.</p></aside></div></div>`;
  bindFlag(root,'pf-');
  root.querySelector('.rk-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-period]');if(!b)return;period=b.dataset.period;for(const t of root.querySelectorAll('[data-period]'))t.setAttribute('aria-selected',String(t===b));loadRanking();});
  $('#rk-profile-form').addEventListener('submit',e=>{e.preventDefault();const f=e.target;saveProfile(f['pf-apodo'].value,f['pf-pais'].value);$('#rk-profile-status').textContent=ready(profile())?'Perfil guardado. Aparecerá en el ranking cuando juegues tu próxima partida.':'Escribe un apodo de al menos 2 letras.';});
}
window.addEventListener('aldea:navigate',e=>{if(e.detail?.page==='ranking'){buildRankingPage();loadRanking();}});
if((location.hash||'').slice(1)==='ranking'){buildRankingPage();loadRanking();}

/* ---------- Reto para descargar: 10 preguntas, con 6 aciertos se libera ---------- */
let dlg=null;
function dialog(){
  if(dlg)return dlg;
  dlg=document.createElement('dialog');dlg.className='ap-gate rk-dialog';dlg.setAttribute('aria-labelledby','rk-title');
  dlg.innerHTML='<button type="button" class="ap-gate-close" aria-label="Cerrar">×</button><div data-rk-body></div>';
  document.body.append(dlg);
  dlg.querySelector('.ap-gate-close').addEventListener('click',()=>dlg.close());
  return dlg;
}
function playForDownload(onWin){
  const d=dialog(),body=d.querySelector('[data-rk-body]');
  /* Las preguntas se descargan mientras el niño escribe su apodo: así el reto empieza al instante. */
  window.ALDEA_LAZY?.quiz?.().catch(()=>{});
  const usados=Number(window.ALDEA_CUENTA?.state?.().gratis?.reto)||0,quedan=Math.max(0,RETO_MAX-usados);
  let round=[],i=0,score=0;
  const intro=()=>{
    body.innerHTML=`<span class="paywall-lock" aria-hidden="true">🎯</span><p class="eyebrow">RETO PARA DESCARGAR</p><h2 id="rk-title">Responde 10 preguntas</h2><p>Si aciertas <strong>${MIN_TO_UNLOCK} o más</strong>, tu descarga se libera. Tus aciertos también suman en el ranking.</p><p class="fine">Descargas gratis con el reto: <strong>te quedan ${quedan} de ${RETO_MAX}</strong> (en total por cuenta).</p><form class="rk-form" data-start>${profileFields('dl-')}<label>Nivel<select name="level"><option value="1">Fácil</option><option value="2" selected>Medio</option><option value="3">Difícil</option></select></label><button type="submit" class="button">Empezar el reto</button><p class="fine" data-st role="status"></p></form>`;
    bindFlag(body,'dl-');
    body.querySelector('[data-start]').addEventListener('submit',async e=>{
      e.preventDefault();const f=e.target;saveProfile(f['dl-apodo'].value,f['dl-pais'].value);
      if(!ready(profile())){body.querySelector('[data-st]').textContent='Escribe un apodo de al menos 2 letras y elige tu país.';return;}
      body.querySelector('[data-st]').textContent='Preparando las preguntas…';
      try{await window.ALDEA_LAZY.quiz();round=window.SANTA_QUIZ_FLOW.round(Number(f.level.value),'all',false).slice(0,QUESTIONS);i=0;score=0;ask();}
      catch(err){body.querySelector('[data-st]').textContent=err.message||'No se pudieron cargar las preguntas.';}
    });
  };
  const ask=()=>{
    const q=round[i],opts=shuffle([q.answer,...(q.wrong||[])]);d.scrollTop=0;
    body.innerHTML=`<p class="eyebrow">PREGUNTA ${i+1} DE ${round.length} · ${score} acierto${score===1?'':'s'}</p><progress max="${round.length}" value="${i}" class="rk-progress"></progress><h2 id="rk-title" class="rk-q">${esc(q.question)}</h2><div class="rk-options">${opts.map(o=>`<button type="button" class="button outline" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><p class="rk-feedback" role="status"></p>`;
    body.querySelector('.rk-options').addEventListener('click',e=>{
      const b=e.target.closest('[data-o]');if(!b||body.querySelector('.rk-options').dataset.done)return;body.querySelector('.rk-options').dataset.done='1';
      const ok=b.dataset.o===String(q.answer);if(ok)score++;
      for(const x of body.querySelectorAll('[data-o]')){x.disabled=true;if(x.dataset.o===String(q.answer))x.classList.add('rk-right');else if(x===b)x.classList.add('rk-wrong');}
      body.querySelector('.rk-feedback').textContent=(ok?'¡Correcto! ':'Era: '+q.answer+'. ')+(q.explanation||'');
      const next=document.createElement('button');next.type='button';next.className='button';next.textContent=i===round.length-1?'Ver mi resultado':'Siguiente pregunta';
      next.addEventListener('click',()=>{i++;if(i<round.length)ask();else finish();});body.append(next);next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',behavior:'smooth'});
    });
  };
  const finish=async()=>{
    const won=score>=MIN_TO_UNLOCK;
    body.innerHTML=`<span class="paywall-lock" aria-hidden="true">${won?'🎉':'💪'}</span><h2 id="rk-title">¡${score} de ${round.length} aciertos!</h2><p>${won?'¡Lo lograste! Tu descarga está liberada.':`Necesitas ${MIN_TO_UNLOCK} aciertos para liberar la descarga. ¡Inténtalo otra vez, tú puedes!`}</p><div data-rank><p class="fine">Guardando tu puntaje…</p></div><div class="paywall-actions">${won?'<button type="button" class="button green" data-rk-win>⬇ Descargar ahora</button>':'<button type="button" class="button" data-again>Jugar otra vez</button>'}<a class="button gold" href="#paquetes" data-go data-pagar="destello">Descargar sin reto: Pase Destello</a></div>`;
    body.querySelector('[data-rk-win]')?.addEventListener('click',()=>{d.close();onWin();});
    body.querySelector('[data-again]')?.addEventListener('click',intro);
    body.querySelector('[data-go]').addEventListener('click',()=>d.close());
    try{body.querySelector('[data-rank]').innerHTML=resultLine(await submit(score,'descarga'),score);}catch(err){body.querySelector('[data-rank]').innerHTML=`<p class="fine">${esc(err.message)}</p>`;}
  };
  intro();if(!d.open)d.showModal();
}

window.ALDEA_RANKING={profile,saveProfile,submit,playForDownload,loadRanking,MIN_TO_UNLOCK,RETO_MAX};
})();
