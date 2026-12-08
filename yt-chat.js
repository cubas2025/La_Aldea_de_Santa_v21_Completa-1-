/* Chat de YouTube en los quizzes en vivo (Quiz navideño, Quiz Bíblico y Quiz Niños).
   Se activa agregando a la dirección del en vivo:  &yt=<enlace o ID del en vivo de YouTube>
   Opcionales: &ytdelay=6 (segundos de retraso de la transmisión) · &ytpoll=7 (cada cuántos segundos se lee el chat)
               &ytsim=1 (simula espectadores, para probar sin transmitir).
   Lee el chat con la API oficial de YouTube a través del Worker (/api/yt-chat; la clave YT_API_KEY vive en Cloudflare).
   Cada espectador responde A, B, C (o D); cuenta su PRIMERA respuesta de cada pregunta. Al revelar la respuesta se muestran
   cuántos eligieron cada opción y quiénes acertaron, y entre partidas, los campeones del chat. */
(()=>{'use strict';
const p=new URLSearchParams(location.search),raw=(p.get('yt')||'').trim(),SIM=p.get('ytsim')==='1';
const VID=(raw.match(/(?:[?&]v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/)||raw.match(/^([\w-]{11})$/)||[])[1]||'';
if(!VID&&!SIM){window.YT_CHAT=null;return;}
const DELAY=Math.min(40,Math.max(0,+(p.get('ytdelay')??6)||0))*1000,POLL=Math.max(4,+p.get('ytpoll')||7)*1000;
const API=(p.get('ytapi')||'').replace(/\/$/,'')+'/api/yt-chat';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L='ABCD';
let chat='',page='',cur=null,lastAct=0,status='',lastErr='';
const boards=new Map();   // partida → Map(autor → {n, ok})
const total=new Map();    // todo el en vivo → Map(autor → {n, ok})
const labels=new Map();   // partida → «Partida 12» / título del cuento
let lastPart=null,saidPart=null;

const css=document.createElement('style');css.textContent=`
.ytc-live{margin:14px 0 0;font-size:27px;font-weight:700;display:flex;gap:12px;align-items:center;flex-wrap:nowrap;color:inherit}
.ytc-live b{background:#c4302b;color:#fff;border-radius:999px;padding:4px 16px;white-space:nowrap;flex:none}
.ytc-live span{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.ytc-res{margin:16px 0 0;padding:16px 20px;border-radius:20px;background:rgba(122,20,38,.07);border:2px solid rgba(201,149,43,.65);animation:ytcIn .5s ease both;color:inherit}
.ytc-bars{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:18px;margin-bottom:10px}
.ytc-bar{display:grid;grid-template-columns:auto 1fr;grid-template-areas:"l e" "i i";align-items:center;gap:4px 10px;font-weight:800;font-size:26px}
.ytc-bar b{grid-area:l}.ytc-bar em{grid-area:e}
.ytc-bar i{grid-area:i;display:block;height:16px;border-radius:999px;background:rgba(58,26,32,.12);overflow:hidden;position:relative}
.ytc-win{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ys-biblia .ys-quiz{transition:top .6s ease}
.yt-stage.vertical .ys-biblia .ys-quiz.ytc-up{top:660px}
.ytc-bar i::after{content:'';position:absolute;inset:0;width:var(--w);background:#c9952b;border-radius:999px}
.ytc-bar.ok i::after{background:linear-gradient(90deg,#1f9d4f,#5fd17f)}
.ytc-bar.ok{color:#1b7a3a}
.ytc-bar em{font-style:normal;text-align:right}
.ytc-win{font-size:27px;font-weight:600;line-height:1.3;margin:0}
.ytc-board .ytc-win{display:block}
.ytc-win strong{color:#1b7a3a;font-weight:800}
.ytc-board{margin:16px 0 8px;padding:16px 22px;border-radius:20px;background:rgba(196,48,43,.08);border:2px solid rgba(201,149,43,.7);font-size:28px;color:inherit}
.ytc-board strong{display:block;margin-bottom:8px;color:#b9142b}
.ytc-board ol{margin:0;padding:0;list-style:none;display:grid;gap:6px}
.ytc-board li{display:flex;justify-content:space-between;gap:16px;font-weight:700}
.ytc-board li em{font-style:normal}
.ytc-board .ytc-win strong{display:inline;color:#b9142b}
@keyframes ytcIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}`;
document.head.append(css);

/* «A», «b)», «la C», «opción B», «A ✅»… sí; «a mí me gusta» no. */
const parse=(x,n)=>{const m=String(x||'').normalize('NFC').match(/^[^\p{L}\p{N}]*(?:(?:la|es|opci[oó]n|respuesta|answer)\s+)?([a-d])[^\p{L}\p{N}]*$/iu);if(!m)return -1;const i=L.indexOf(m[1].toUpperCase());return i<n?i:-1;};

function handle(m){
  if(!cur||!m||!m.a)return;
  const from=cur.open+DELAY*.5,to=(cur.close??Infinity)+DELAY;
  if(m.t<from||m.t>to||cur.ans.has(m.a))return;
  const i=parse(m.x,cur.n);if(i<0)return;
  cur.ans.set(m.a,{i,n:String(m.n||'Espectador').slice(0,30),t:m.t});
}

/* ---- lectura del chat ---- */
async function poll(){
  let wait=POLL;
  const busy=cur&&Date.now()-lastAct<90000;
  if(SIM){if(busy)simulate();wait=1000;}
  else if(busy){
    try{const q=new URLSearchParams({video:VID});if(chat)q.set('chat',chat);if(page)q.set('page',page);
      const r=await fetch(API+'?'+q,{cache:'no-store'}),j=await r.json().catch(()=>({}));
      if(!r.ok||j.error){status='error';if(j.error!==lastErr){lastErr=j.error;console.warn('[chat de YouTube]',j.error||r.status);}
        wait=r.status===429?300000:r.status===503||r.status===400?120000:r.status===404?30000:20000;if(j.reason==='liveChatEnded'||r.status===404){chat='';page='';}}
      else{status='ok';lastErr='';chat=j.chat||chat;page=j.next||page;(j.msgs||[]).forEach(handle);wait=Math.max(POLL,j.wait||0);}
    }catch(e){status='error';wait=20000;}
  }else wait=5000;
  setTimeout(poll,wait);
}
const SIM_N=['Ana','Luis','Sofía','Mateo','Valentina','Diego','Camila','Gael','Isabella','Thiago','Lucía','Emma','Santiago','Mía','Joaquín','Renata','Benjamín','Zoe','Martina','Nicolás'];
function simulate(){if(!cur||cur.close&&Date.now()>cur.close+DELAY)return;
  for(let k=0;k<2;k++){if(Math.random()<.45)continue;const n=SIM_N[Math.floor(Math.random()*SIM_N.length)];
    const i=Math.random()<.65?cur.ok:Math.floor(Math.random()*cur.n);handle({a:'sim-'+n,n,x:Math.random()<.2?`la ${L[i].toLowerCase()}`:L[i],t:Date.now()});}}

/* ---- en pantalla ---- */
function liveLine(){
  if(!cur?.card||!cur.card.isConnected||cur.close)return;
  let el=cur.card.querySelector('.ytc-live');
  if(!el){el=document.createElement('p');el.className='ytc-live';(cur.card.querySelector('.ys-chat')||cur.card.lastElementChild)?.before(el);}
  const names=[...cur.ans.values()].sort((a,b)=>b.t-a.t).slice(0,4).map(a=>a.n);
  const txt=cur.ans.size?`<b>💬 ${cur.ans.size} ${cur.ans.size===1?'respuesta':'respuestas'}</b><span>${esc(names.join(' · '))}</span>`:`<b>💬 Chat en vivo</b><span>Escribe ${L.slice(0,cur.n).split('').join(', ').replace(/, (\w)$/,' o $1')} en el chat</span>`;
  if(el.dataset.t!==txt){el.dataset.t=txt;el.innerHTML=txt;}
}
setInterval(liveLine,700);

function finish(q,say){
  if(q.done)return;q.done=true;
  const b=boards.get(q.part)||new Map();boards.set(q.part,b);lastPart=q.part;
  const counts=Array(q.n).fill(0),win=[];
  for(const [a,x] of q.ans){counts[x.i]++;
    for(const M of [b,total]){const r=M.get(a)||{n:x.n,ok:0};r.n=x.n;if(x.i===q.ok)r.ok++;M.set(a,r);}
    if(x.i===q.ok)win.push(x);}
  win.sort((a,b)=>a.t-b.t);
  if(!q.card?.isConnected||!q.ans.size)return;
  const tot=q.ans.size,box=document.createElement('div');box.className='ytc-res';
  box.innerHTML=`<div class="ytc-bars">${counts.map((c,i)=>`<div class="ytc-bar${i===q.ok?' ok':''}"><b>${L[i]}</b><i style="--w:${Math.round(c/tot*100)}%"></i><em>${Math.round(c/tot*100)}%</em></div>`).join('')}</div>`+
    `<p class="ytc-win">${win.length?`✅ <strong>${win.length} de ${tot} acertaron:</strong> ${esc(win.slice(0,10).map(w=>w.n).join(', '))}${win.length>10?` y ${win.length-10} más`:''}`:`😮 Nadie acertó esta vez. ¡A la próxima!`}</p>`;
  q.card.querySelector('.ytc-live')?.remove();q.card.classList.add('ytc-up');
  (q.card.querySelector('.ys-chat')||null)?q.card.querySelector('.ys-chat').before(box):q.card.append(box);
  if(win.length&&typeof say==='function'){const f=win.slice(0,3).map(w=>w.n);say(`¡Felicidades a ${f.length>1?f.slice(0,-1).join(', ')+' y '+f.at(-1):f[0]}${win.length>3?', y a todos los que acertaron':''}!`);}
}

const rank=M=>[...M.values()].filter(r=>r.ok>0).sort((a,b)=>b.ok-a.ok).slice(0,5);
const medal=i=>['🥇','🥈','🥉','4.º','5.º'][i];
window.YT_CHAT={
  /* Pregunta nueva. key: única por pregunta; part: la partida; n: opciones; ok: índice correcto; openAt: cuándo salió en pantalla. */
  open(key,part,label,n,ok,openAt,card){
    if(cur?.key===key){if(card)cur.card=card;return;}
    if(cur&&!cur.done&&cur.close)finish(cur);
    if(label)labels.set(part,label);
    cur={key,part,label,n,ok,open:openAt||Date.now(),close:null,ans:new Map(),card,done:false};lastAct=Date.now();
  },
  /* Se reveló la respuesta: se siguen aceptando respuestas que vienen con el retraso de la transmisión y luego se muestra el resultado. */
  reveal(at,say){if(!cur||cur.close)return;cur.close=at||Date.now();lastAct=Date.now();const q=cur;
    setTimeout(()=>finish(q,say),Math.max(800,q.close+DELAY+1500-Date.now()));},
  /* Tarjeta entre partidas: campeones del chat de la partida que terminó. */
  boardHtml(){const b=lastPart&&boards.get(lastPart);if(!b)return '';const r=rank(b),t=rank(total);if(!r.length)return '';
    return `<div class="ytc-board"><strong>🏆 Campeones del chat · ${esc(labels.get(lastPart)||'Partida anterior')}</strong><ol>${r.map((x,i)=>`<li><span>${medal(i)} ${esc(x.n)}</span><em>${x.ok} ${x.ok===1?'acierto':'aciertos'}</em></li>`).join('')}</ol>${t.length&&total.size>r.length?`<p class="ytc-win" style="margin:.4em 0 0">⭐ Líder del en vivo: <strong>${esc(t[0].n)}</strong> (${t[0].ok})</p>`:''}</div>`;},
  boardSpeech(){const b=lastPart&&boards.get(lastPart);if(!b||saidPart===lastPart)return '';saidPart=lastPart;const r=rank(b).slice(0,3);if(!r.length)return '';
    return `¡Los campeones del chat de la partida anterior son: ${r.map(x=>`${x.n}, con ${x.ok} ${x.ok===1?'acierto':'aciertos'}`).join('; ')}! ¡Felicidades!`;},
  status:()=>SIM?'sim':status, video:VID
};
poll();
})();
