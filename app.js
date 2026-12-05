(() => {
'use strict';
/* Videos personalizados: enlace a los videos de ejemplo y formulario de pedido por WhatsApp.
   Los precios de cada video están en la página de ejemplos (ALDEA_PAY.EJEMPLOS_URL). */
const $=s=>document.querySelector(s);
const pay=window.ALDEA_PAY;
const LENGTHS={corto:'Video corto (menos de 1 minuto)',3:'Video de 3 minutos',5:'Video de 5 minutos'};

function fillCountries(){const sel=$('#market');sel.replaceChildren(...pay.COUNTRIES.map(c=>new Option(`${c.flag} ${c.name}`,c.id)));sel.value=pay.country().id;}
function examplesLink(){
  const a=$('#ex-link');if(!a)return;
  if(pay.EJEMPLOS_URL){a.href=pay.EJEMPLOS_URL;a.removeAttribute('data-wa');}
  else{a.dataset.wa='ejemplos';a.href=pay.whatsappUrl(pay.waMessage('ejemplos'));}
}
function clearOrder(){$('#form-status').hidden=true;$('#order-ready').hidden=true;$('#order-message').value='';$('#order-copy-status').textContent='';}
function updateForm(){const five=$('#plan').value==='5';$('#advanced-fields').hidden=!five;$('#advanced-fields').disabled=!five;clearOrder();}

fillCountries();examplesLink();updateForm();
$('#market').addEventListener('change',()=>pay.setCountry($('#market').value));
window.addEventListener('aldea:country',()=>{$('#market').value=pay.country().id;clearOrder();});
$('#plan').addEventListener('change',updateForm);
$('#greeting-form').addEventListener('input',clearOrder);
for(const [inputId,previewId] of [['child-photo','order-photos'],['family-photos','family-previews']]){let urls=[];$('#'+inputId).addEventListener('change',()=>{urls.forEach(URL.revokeObjectURL);urls=[];const p=$('#'+previewId);p.replaceChildren();for(const file of [...$('#'+inputId).files].slice(0,12)){if(!file.type.startsWith('image/'))continue;const im=document.createElement('img');im.src=URL.createObjectURL(file);urls.push(im.src);im.alt='Foto seleccionada: '+file.name;p.append(im);}});}

$('#greeting-form').addEventListener('submit',e=>{
  e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;
  const d=new FormData(form),country=pay.country(),plan=$('#plan').value;
  const lines=['¡Hola, La aldea de Santa! Quiero pedir un video personalizado.','',
    `Video de ejemplo que me gustó: ${String(d.get('theme')).trim()}`,
    `Duración: ${LENGTHS[plan]}`,
    `País: ${country.flag} ${country.name} · pago con ${pay.payName(country)}`,'',
    `Nombre: ${String(d.get('childName')).trim()}`,`Edad: ${d.get('age')} años`,`Ciudad y país: ${String(d.get('location')).trim()}`];
  if(plan==='5'){for(const [key,label] of [['birthdate','Nacimiento'],['relation','Relación'],['favorite','Tema favorito'],['family','Familiares y amigos'],['achievement','Logro o momento especial'],['gift','Regalo deseado'],['effort','Esfuerzo que reconocer'],['message','Comentario de Santa'],['verdict','Mensaje de la lista']]){if(d.get(key))lines.push(`${label}: ${String(d.get(key)).trim()}`);}}
  lines.push(`Mostrar el saludo en el en vivo de Santa: ${$('#live-consent').checked?'Sí, lo autorizo':'No'}`);
  lines.push('','¿Me confirman el precio? Enviaré por este chat las fotos y el comprobante de pago.');
  const text=lines.join('\n');
  $('#order-message').value=text;$('#fallback-link').href=pay.whatsappUrl(text);pay.renderMethods($('#order-methods'));
  $('#order-ready').hidden=false;$('#form-status').textContent='Tu pedido está listo. Envíalo por WhatsApp con el botón verde y te confirmamos el precio.';$('#form-status').hidden=false;$('#copy-order').focus();
});
$('#copy-order').addEventListener('click',async()=>{const message=$('#order-message').value;if(!message)return;try{if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');await navigator.clipboard.writeText(message);$('#order-copy-status').textContent='Pedido copiado. Toca «Enviar pedido por WhatsApp» y pégalo en el chat.';}catch{const area=$('#order-message');area.focus();area.select();$('#order-copy-status').textContent='El pedido está seleccionado. Mantén pulsado y elige Copiar, o usa Ctrl+C en PC; después abre WhatsApp.';}});
})();
