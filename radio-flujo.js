/* 📻 Transmisión continua: la parte de la consola y la parte del oyente (el reparto está en worker/flujo.mjs)
   window.RADIO_FLUJO.emisor(stream, {sesion, token, estado})  → {aire(), fin(), cerrar(), ok}     (radio-consola.js)
   window.RADIO_FLUJO.oyente(audio, {estado})                  → {tocar(), parar(), activo}        (music-radio.js, yt-live.js)
   Si algo aquí no se puede usar, la radio sigue por el camino de siempre (Cloudflare Realtime). */
(()=>{
'use strict';
const SR=48000,CFG={codec:'mp4a.40.2',sampleRate:SR,numberOfChannels:2,bitrate:128000,aac:{format:'adts'}};
const puede=async()=>{try{return !!window.AudioEncoder&&!!window.AudioWorkletNode&&!!(await AudioEncoder.isConfigSupported(CFG)).supported;}catch{return false;}};

/* ---------- Consola ---------- */
const WK=`registerProcessor('tomar',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0;}
process(i){const x=i[0],l=x[0],r=x[1]||x[0];for(let k=0;k<128;k++){this.b[this.n+k]=l?l[k]:0;this.b[2048+this.n+k]=r?r[k]:0;}this.n+=128;if(this.n===2048){this.port.postMessage(this.b,[this.b.buffer]);this.b=new Float32Array(4096);this.n=0;}return true;}});`;
async function emisor(stream,o){
  if(!await puede())return null;
  const ac=new AudioContext({sampleRate:SR,latencyHint:'playback'});await ac.resume().catch(()=>{});
  const u=URL.createObjectURL(new Blob([WK],{type:'text/javascript'}));try{await ac.audioWorklet.addModule(u);}finally{URL.revokeObjectURL(u);}
  const g=ac.createGain(),w=new AudioWorkletNode(ac,'tomar',{numberOfInputs:1,numberOfOutputs:1,channelCount:2,channelCountMode:'explicit'});
  ac.createMediaStreamSource(stream).connect(g).connect(w).connect(ac.destination);   // sale en silencio: solo sirve para que el mezclador avance
  const E={ok:false,muerto:false,quiere:false,lejos:false},cola=[];let ws=null,pend=[],pn=0,t=0,tr=0,timer=0;
  /* Solo entrega unos 3 s al navegador: lo demás espera aquí, y si el WiFi se queda colgado (8 s sin avanzar) abre otra conexión sin perderlo */
  const manda=()=>{if(!E.ok)return;while(cola.length&&ws.bufferedAmount<48000)ws.send(cola.shift());if(cola.length>32)cuelga();};
  const cuelga=()=>{const s=ws;ws=null;E.ok=false;try{s.close();}catch{}o.estado?.('corte');clearTimeout(timer);timer=setTimeout(abre,300);};
  const enc=new AudioEncoder({error:()=>{o.estado?.('error');cerrar();},output:c=>{const b=new Uint8Array(c.byteLength);c.copyTo(b);pend.push(b);pn+=b.length;
    if(pend.length<12)return;const x=new Uint8Array(pn);let p=0;for(const y of pend){x.set(y,p);p+=y.length;}pend=[];pn=0;
    cola.push(x);while(cola.length>120)cola.shift();manda();}});   // sin internet guarda hasta 30 s y los envía al volver
  enc.configure(CFG);
  w.port.onmessage=e=>{if(E.muerto||enc.state!=='configured')return;const d=new AudioData({format:'f32-planar',sampleRate:SR,numberOfFrames:2048,numberOfChannels:2,timestamp:Math.round(t*1e6/SR),data:e.data});t+=2048;enc.encode(d);d.close();};
  const rampa=(a,b,s)=>{const n=ac.currentTime;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(a,n);g.gain.linearRampToValueAtTime(b,n+s);};
  async function abre(){if(E.muerto||E.lejos)return;let tok;try{tok=await o.token();}catch{}
    if(E.muerto)return;const s=ws=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/radio/subir');s.binaryType='arraybuffer';
    const lim=setTimeout(()=>{if(!E.ok&&ws===s)s.close();},12000);
    s.onopen=()=>s.send(JSON.stringify({t:'hola',token:tok,sesion:o.sesion}));
    s.onmessage=e=>{if(ws!==s)return;let m;try{m=JSON.parse(e.data);}catch{return;}
      if(m.t==='ok'){tr=0;if(E.quiere)s.send('{"t":"aire"}');}
      else if(m.t==='aire'){clearTimeout(lim);const era=E.sono;E.ok=E.sono=true;if(!era){cola.length=0;rampa(0,1,.4);}manda();o.estado?.('aire');}
      else if(m.t==='baja'){rampa(1,0,1.5);setTimeout(()=>{try{s.send('{"t":"fin"}');}catch{}},1500);}   // relevo: me apago suave y cedo
      else if(m.t==='fuera'){E.lejos=true;o.estado?.('fuera');cerrar();}
      else if(m.t==='no')o.estado?.('no');};
    s.onclose=()=>{clearTimeout(lim);if(ws!==s)return;E.ok=false;if(E.muerto||E.lejos)return;o.estado?.('corte');clearTimeout(timer);timer=setTimeout(abre,Math.min(8000,700*(++tr)));};}
  function cerrar(){if(E.muerto)return;E.muerto=true;E.ok=false;clearTimeout(timer);try{ws?.close();}catch{}try{enc.close();}catch{}w.port.onmessage=null;ac.close().catch(()=>{});}
  abre();
  return {aire(){E.quiere=true;if(ws?.readyState===1)try{ws.send('{"t":"aire"}');}catch{}},fin(){try{ws?.send('{"t":"fin"}');}catch{}setTimeout(cerrar,300);},cerrar,get ok(){return E.ok;}};
}

/* ---------- Oyente: un reproductor normal, como el de cualquier radio por internet ----------
   Si el internet se corta, suena la reserva y se reconecta justo donde iba. */
const MSE=()=>{try{return !!window.MediaSource&&MediaSource.isTypeSupported('audio/aac');}catch{return false;}};
const oyente=(au,o={})=>window.CUBAS_TELE?oyenteT(au,o):MSE()?oyenteR(au,o):oyenteS(au,o);
/* Con reserva propia (Android, PC): apenas falla el internet se reconecta, mientras sigue sonando lo guardado */
function oyenteR(au,o){
  const FPS=SR/1024;let on=false,S=null,url='';const di=x=>o.estado?.(x);
  const falta=()=>{const b=au.buffered;return b.length?b.end(b.length-1)-au.currentTime:0;};
  const ev={playing(){if(on)di('suena');},waiting(){if(on)di('carga');},error(){if(on&&au.error)setTimeout(()=>{if(on)pon();},1000);}};
  function cierra(){if(!S)return;S.fin=true;S.ab?.abort();S=null;if(url)URL.revokeObjectURL(url);url='';}
  function pon(){cierra();const s=S={fin:false,n:0,q:[],sb:null,ab:null,k:Math.random().toString(36).slice(2,12)+'r0'};
    const ms=new MediaSource();url=URL.createObjectURL(ms);au.srcObject=null;au.src=url;
    const mete=()=>{const b=s.sb;if(s.fin||!b||b.updating||ms.readyState!=='open')return;
      try{if(au.currentTime>40&&b.buffered.length&&b.buffered.start(0)<au.currentTime-30){b.remove(0,au.currentTime-15);return;}if(s.q.length){b.appendBuffer(s.q[0]);s.q.shift();}}catch{}
      if(b.buffered.length&&au.currentTime<b.buffered.start(0))au.currentTime=b.buffered.start(0);};
    ms.addEventListener('sourceopen',()=>{if(s.fin||s.sb)return;s.sb=ms.addSourceBuffer('audio/aac');s.sb.addEventListener('updateend',mete);baja(s,mete);},{once:true});
    const p=au.play();p?.catch(e=>{if(on&&S===s&&e?.name==='NotAllowedError')di('toca');});return p;}
  /* s.n = tramas recibidas: al reconectar pide justo la siguiente */
  async function baja(s,mete){let mal=0;while(!s.fin){const ab=s.ab=new AbortController();let reloj=setTimeout(()=>ab.abort(),8000),r0=new Uint8Array(0);
      try{const r=await fetch(`/api/radio/flujo?k=${s.k}&t=${(s.n/FPS).toFixed(3)}`,{signal:ab.signal,cache:'no-store'});if(!r.ok)throw 0;const rd=r.body.getReader();
        for(;;){const {value,done}=await rd.read();if(done||s.fin)break;clearTimeout(reloj);reloj=setTimeout(()=>ab.abort(),5000);mal=0;
          const x=new Uint8Array(r0.length+value.length);x.set(r0);x.set(value,r0.length);let p=0;
          while(p+7<=x.length){const l=((x[p+3]&3)<<11)|(x[p+4]<<3)|(x[p+5]>>5);if(l<7)throw 0;if(p+l>x.length)break;p+=l;s.n++;}
          if(p){s.q.push(x.slice(0,p));mete();}r0=x.slice(p);}}catch{}
      clearTimeout(reloj);ab.abort();if(s.fin)return;if(falta()<1&&!au.paused)di('espera');await new Promise(z=>setTimeout(z,Math.min(4000,300*(++mal))));}}
  return {tocar(){on=true;for(const e in ev)au.addEventListener(e,ev[e]);return pon();},
    parar(){on=false;for(const e in ev)au.removeEventListener(e,ev[e]);cierra();au.pause();au.removeAttribute('src');au.load();},get activo(){return on;}};
}
/* Sencillo (iPhone y otros): el reproductor del propio celular recibe la transmisión, como cualquier radio por internet */
function oyenteS(au,o){
  let k='',base=0,on=false,timer=0,tr=0,ultT=0,ultH=0,reloj=0;const di=(...a)=>o.estado?.(...a);
  const oido=()=>base+(au.currentTime||0);
  function pon(sigue){clearTimeout(timer);const t=sigue&&k?oido():0;if(!t)k=Math.random().toString(36).slice(2,12)+'r0';base=t;ultT=0;ultH=Date.now();
    au.srcObject=null;au.src=`/api/radio/flujo?k=${k}&t=${t.toFixed(3)}`;
    const p=au.play();p?.then(()=>di('suena'),e=>{if(on&&e?.name==='NotAllowedError')di('toca');});return p;}
  function otra(){if(!on||au.paused&&!au.ended&&!au.error)return;clearTimeout(timer);di('espera');timer=setTimeout(()=>{if(on)pon(true);},Math.min(10000,tr++?1200*tr:150));}
  const ev={error(){if(on&&au.error)otra();},ended:otra,playing(){if(on)di('suena');},timeupdate(){if(au.currentTime!==ultT){ultT=au.currentTime;ultH=Date.now();if(ultT>5)tr=0;}},waiting(){if(on)di('carga');}};
  return {tocar(){on=true;tr=0;for(const e in ev)au.addEventListener(e,ev[e]);clearInterval(reloj);reloj=setInterval(()=>{if(on&&!au.paused&&Date.now()-ultH>9000&&Date.now()-ultH<3e5){ultH=Date.now();otra();}},3000);return pon(false);},
    parar(){on=false;clearTimeout(timer);clearInterval(reloj);for(const e in ev)au.removeEventListener(e,ev[e]);au.pause();au.removeAttribute('src');au.load();k='';},get activo(){return on;}};
}
/* TV box: algunos dicen que pueden con la reserva propia y se quedan mudos. Si el sonido no avanza en 10 s, se cambia al otro reproductor. */
function oyenteT(au,o){
  let i=MSE()?0:1,F=null,ult=0,cuando=0,reloj=0,espera=false;try{if(localStorage.getItem('tele-radio')==='1')i=1;}catch{}
  const di=x=>{espera=x==='toca';o.estado?.(x);};
  const abre=()=>{cuando=Date.now();ult=au.currentTime||0;espera=false;F=(i?oyenteS:oyenteR)(au,{estado:di});return F.tocar();};
  const mira=()=>{const t=au.currentTime||0;if(t!==ult){ult=t;cuando=Date.now();if(t>8)try{localStorage.setItem('tele-radio',String(i));}catch{}return;}
    if(espera||Date.now()-cuando<10000)return;F.parar();if(MSE())i=1-i;o.estado?.('espera');if(reloj)abre();};
  return {tocar(){if(reloj&&!espera)return;F?.parar();clearInterval(reloj);reloj=setInterval(mira,1000);return abre();},parar(){clearInterval(reloj);reloj=0;F?.parar();F=null;},get activo(){return !!reloj;}};
}
window.RADIO_FLUJO={puede,emisor,oyente};
})();
