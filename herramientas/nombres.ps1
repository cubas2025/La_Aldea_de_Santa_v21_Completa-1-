# Arreglo del Lector: reconoce los nombres escritos en el chat (se ejecuta en la PC del creador)

$ErrorActionPreference = 'Stop'
$rel = 'Mis-Herramientas\Lector-Voz-TikTok-YouTube'
$dir = $env:LECTOR_DIR
if (-not $dir) { foreach ($d in 'G','C','D','E','F','H') { if (Test-Path "${d}:\$rel\public\index.html") { $dir = "${d}:\$rel"; break } } }
if (-not $dir) { Write-Host 'No encontre el Lector. No se cambio nada.' -ForegroundColor Red; return }
$utf = New-Object Text.UTF8Encoding($false)
$f = Join-Path (Join-Path $dir 'public') 'index.html'; $c = Join-Path (Join-Path $dir 'public') 'regalos-capa.js'
$resp = Join-Path (Join-Path $dir '_respaldos') '_respaldo-nombres'
function Leer($p) { $b = [IO.File]::ReadAllBytes($p); $bom = $b.Length -gt 2 -and $b[0] -eq 239 -and $b[1] -eq 187; $o = 0; if ($bom) { $o = 3 }; @{ t = $utf.GetString($b, $o, $b.Length - $o); bom = $bom } }
function Guardar($p, $t, $bom) { [IO.File]::WriteAllText($p, $t, (New-Object Text.UTF8Encoding($bom))) }
function Una($t, $x) { $i = $t.IndexOf($x, [StringComparison]::Ordinal); $i -ge 0 -and $i -eq $t.LastIndexOf($x, [StringComparison]::Ordinal) }
$h = Leer $f
if ($h.t.Contains('nombres-v1')) { Copy-Item (Join-Path $resp '*') (Join-Path $dir 'public') -Force; $h = Leer $f }
if ($h.t.Contains('nombres-v2')) {
  Write-Host 'El arreglo ya esta instalado.' -ForegroundColor Green
  if ((Read-Host 'Para quitarlo escribe Q y Enter. Para dejarlo, solo Enter') -eq 'Q') { Copy-Item "$resp\*" (Join-Path $dir 'public') -Force; Write-Host 'Listo: volvio a como estaba antes.' -ForegroundColor Green }
  return }
$a = 'async function regAtiende() {'; $b = 'const plano = quitarAcentos(texto.toLowerCase()), corto = '
if (-not (Una $h.t $a) -or -not (Una $h.t $b)) { Write-Host 'Tu Lector es distinto al que conozco. No se cambio nada.' -ForegroundColor Red; return }
$ins = @'
/* nombres-v2: reconoce los nombres escritos en el chat */
const REG_NOM = new Set('aaron abel abigail abraham adela adolfo adrian adriana agustin agustina aida aitana alan alba alberto aldair aldo alejandra alejandro alessandra alessandro alessia alex alexa alexander alexandra alexis alfonso alfredo alicia alison allison alonso alvaro amalia amanda amelia america amparo amy ana anahi analia andre andrea andres andy angel angela angeles angelica angelina angelo angie anita antonella antonia antonio araceli ariana ariadna ariel armando arturo ashley astrid augusto aurora axel azucena barbara bastian beatriz belen belinda benjamin bernardo bertha betty bianca blanca brandon brayan brenda briana brisa bruna bruno bryan camila camilo candela carina carla carlos carlota carmen carmela carolina catalina catherine cecilia celeste celia cesar cesia christian christopher cindy claudia claudio clara constanza cristian cristhian cristina cristobal cynthia dafne daisy damian dana daniel daniela danna dante dario david dayana deborah delia denis denisse diana diego dina dilan dylan domingo dora doris edgar edgardo edison edith eduardo edwin efrain elena elias elisa elizabeth elmer eloisa elsa elvira emanuel emerson emilia emiliano emilio emily emma enrique enzo erick erik erika ernesto esmeralda esperanza esteban estefania estefany estela esther ethan eugenia eugenio eva evelyn ezequiel fabian fabiana fabiola fabrizio fatima federico felipe felix fernanda fernando fiorella flavia flor florencia francesca francisca francisco franco frank freddy gabriel gabriela gael genesis george georgina gerardo german gian gianella gilberto giovanna giovanni gisela gladys gloria gonzalo graciela greta grecia gregorio guadalupe guillermo gustavo hans harold haydee hector helen henry hernan hilda hugo ian ignacio ines ingrid iris irma isaac isabel isabella isaias ismael israel ivan ivanna ivonne jacinto jackeline jacqueline jaime jair janeth javier jazmin jean jeferson jefferson jeison jenifer jennifer jenny jeremias jeremy jesica jessica jesus jhon jhonatan jhoana jimena joaquin joel johana john johnny jonathan jorge jose josefa josefina joseph josue juan juana juanita julia julian juliana julieta julio justin karen karina karla karol katherine katherin katia keila kelly kevin kiara kimberly kristel laura leandro leidy leonardo leonel leonor leslie leticia lidia liam liliana lina linda lionel lisbeth lizbeth liz lizeth lorena lorenzo lourdes luana luca lucas lucero lucia luciana luciano lucila lucrecia luis luisa luisito luna luz mabel magali magaly magdalena maite manuel manuela marcela marcelo marcia marco marcos margarita maria mariana mariano maribel maricarmen mariela marilu marina mario marisol maritza marlene marta martha martin martina mary mateo mathias matias matilde matthew mauricio maximiliano maximo maya mayra melany melanie melina melissa mercedes mia micaela michael michelle miguel miguelito milagros milan milena miluska miranda miriam mirtha moises monica nadia nahomi naomi natalia natalie nataly nelida nelly nelson nestor nicolas nicole nicol nilda noelia noemi noah nora norma owen cruz oliver isla logan aylin ainhoa jade zoe chloe alanis brianna dominic elian enzo evan ezra ivana izan jayden keyla kylie luka maia milo naim nicolle noe salome sebas uriel abril alessio octavio ofelia olga oliver olivia omar oriana oscar osvaldo pablo paloma pamela paola pascual patricia patricio patrick paul paula paulina paulo pedro pepe percy perla piero pierina pilar priscila rafael rafaela ramiro ramon raquel raul rebeca regina renata renato rene reynaldo ricardo richard roberta roberto rocio rodolfo rodrigo rogelio roger roman romina ronald ronny rosa rosana rosario rosaura roxana ruben ruth salvador samanta samantha sami samuel sandra santiago santino sara sarah sasha saul sebastian selena sergio sharon sheyla silvana silvia simon sofia sol sonia sophia stefany stella steven susana susan talia tamara tania tatiana teresa thiago tiago tomas ursula valentin valentina valentino valeria valery vanessa vania veronica vicente victor victoria vilma violeta virginia vivian viviana walter wendy wilber wilfredo william wilmer wilson ximena yadira yahaira yamile yanet yaneth yenny yesenia yessica yolanda yuri zoe zulema'.split(' '));
const REG_NONOM = new Set('a al algo alguien amen amigo amiga amigos amo amor animo ano anos aqui asi aunque ayer ayuda barrio bebe bello bella bendiciones bendicion besos beso bien bonito bonita bravo buen buena buenas bueno buenos cada calor casa chao chau chevere cielo como comparte con corazon cosa cuando cuanto da dale dame de del desde dia dias dice dios donde dulces el ella ellos en encanta encantador era eres es esa ese eso esta estan estas este estoy excelente falso familia fea felices felicidad felicidades feliz feo fin frio fue genial gracias gratis grande gusta gustan ha hace hacia hasta hay hermosa hermoso hermosos hijo hija hijos hola hoy increible ja jaja jajaja jajajaja jeje jo jojo jojojo juguete juguetes la las le like linda? lindo lindos live lo los lunes magia magico mal mama manana mas me mensaje mentira mi mira mis mucha muchas mucho muchos mundo musica muy nada navidad navidena navideno ni nina nino ninos no noche noches noel nombre nos nosotros nuevo nunca o ok okey otra otro pais papa papi mami para paz pero pobre por porque prospero presente prueba que quien quiero regalo regalos reno renos saludame saluda saludo saludos salud santa santo se seguidores ser si siempre sigue sigueme sin soy su sus tarde te tengo ti tia tio tiene todo todos trineo tu tus un una uno va vamos vas ven ver vida video viejo viejito viene vivo voy wow y ya yo claus papa hello hi merry christmas love please the and bot fake pascuas nochebuena'.replace('linda? ', '').split(' '));
function regSoloNombres(texto) { // { si: [...] } son nombres; { duda: [...] } lo decide la IA; null: no son nombres
  if (/[?\u00bf@#]|https?:/.test(texto)) return null;
  let t = String(texto).replace(/\d+\s*a[n\u00f1]os?/gi, ' ').replace(/[^\p{L}\p{M},;&\/+\n' -]/gu, ' ').replace(/\s+/g, ' ').trim(), a;
  const pre = /^(?:hola|buen[oa]s?(?: d[i\u00ed]as| tardes| noches)?|feliz navidad|papa noel|pap\u00e1 noel|santa(?: claus)?|un saludo|saludos?|sal[u\u00fa]da(?:me|nos)?|por favor|porfa|a|para|de parte de|un regalos?|regalos?|nombra|menciona|ilumina|pon|los nombres(?: de)?|el nombre(?: de)?|estos son|ellos son|son|de|nuestr[oa]s?|peque[n\u00f1][oa]s?|ni[n\u00f1][oa]s?|princesas?|nenes?|nenas?|yo|soy|somos|me llamo|mi nombre es|se llaman?|nosotros|mis?|el|la|los|las|hij[oa]s?|hij[oa]s? se llaman?|niet[oa]s?|sobrin[oa]s?|esposo|esposa|herman[oa]s?|beb[e\u00e9]|mam[a\u00e1]|pap[a\u00e1]|familia|y)(?=[\s,]|$)[\s,]*/iu;
  do { a = t; t = t.replace(pre, ''); } while (t !== a);
  t = t.replace(/[\s,]+(?:feliz navidad|gracias|por favor|porfa|santa(?: claus)?|pap[a\u00e1] noel|te (?:quiero|quieren|queremos|amo|aman|amamos)|bendiciones)(?:[\s,]+(?:santa(?: claus)?|pap[a\u00e1] noel|gracias))?$/iu, '');
  t = t.replace(/\s+(?:de|desde)\s+\p{L}[\p{L}\p{M} ]*$/iu, m => { const p = quitarAcentos(m.trim().split(' ').slice(1).join(' ').toLowerCase()); return typeof regPaisEn === 'function' && regPaisEn(p) ? '' : m; });
  const ns = t.split(/\s*[,;&\/+\n]\s*|\s+(?:y|e)\s+/iu).map(s => s.trim()).filter(Boolean);
  if (!ns.length || ns.length > 6) return null;
  let duda = false; const r = [];
  for (const n of ns) { const w = n.split(' '); if (w.length > 6) return null; let sabe = 0;
    for (const p of w) { const k = quitarAcentos(p.toLowerCase()); if (/^(?:de|del|la|los)$/.test(k) && w.length > 1 && p !== w[0]) continue;
      if (REG_NOM.has(k)) { sabe++; continue; }
      if (k.length < 3 || k.length > 14 || REG_NONOM.has(k) || (typeof NO_NOMBRE !== 'undefined' && NO_NOMBRE.has(k)) || /(.)\1\1|^(?:ja|je|ji|ha)+j?$/.test(k) || (typeof regPaisEn === 'function' && regPaisEn(k))) return null; }
    if (sabe < w.filter(p => !/^(?:de|del|la|los)$/i.test(p)).length) duda = true;
    r.push(w.map(p => /^(?:de|del|la|los)$/i.test(p) ? p.toLowerCase() : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(' ')); }
  const l = [...new Set(r)].slice(0, 6); return duda ? { duda: l, algo: ns.some(n => n.split(' ').some(p => REG_NOM.has(quitarAcentos(p.toLowerCase())))) } : { si: l };
}
const REG_NOMIA = {};
function regPonNombres(x, l) { const hoy = Date.now(), lim = s => quitarAcentos(String(s).toLowerCase()).trim(); if (!(REG.visto[x.q] && hoy - REG.visto[x.q] < 90000) && !REG.cola.some(y => y.q === x.q) && !l.some(n => lim(n) === lim(x.nombre))) REG.cola.push({ ...x, quien: x.nombre, clase: 'saludo', t: hoy }); // la cuenta se saluda como siempre, junto con los nombres que escribio
  l.forEach((n, i) => { const k = 'n|' + x.q + '|' + n.toLowerCase(); if (REG.visto[k] && hoy - REG.visto[k] < 90000) return; REG.visto[k] = hoy; REG.cola.push({ ...x, q: x.q + '|n' + i + '|' + n, quien: n, clase: 'saludo', luz: false, t: hoy }); }); regRecorta(); }
async function regDudaNombres(x, s) { const k = s.duda.join('|').toLowerCase(); let v = REG_NOMIA[k];
  if (v === undefined) { const r = await regIA(`Alguien escribi\u00f3 esto en el chat de un LIVE familiar: "${s.duda.join(', ')}". \u00bfSon \u00fanicamente nombres o apellidos reales de personas? Si es un saludo, una opini\u00f3n, un lugar, una broma de doble sentido o un insulto, no lo son. Responde solo una palabra: SI o NO.`, 3, 6); v = r ? /^\W*s[i\u00ed]/i.test(r) : null; if (v !== null) REG_NOMIA[k] = v; }
  if (v === true) return regPonNombres(x, s.duda);
  if (!(REG.visto[x.q] && Date.now() - REG.visto[x.q] < 90000)) { REG.cola.push(x); regRecorta(); } }
'@
$pl = @'
const soloN = regSoloNombres(texto); if (soloN) { if (soloN.si) regPonNombres(x, soloN.si); else regDudaNombres(x, soloN); return true; } // nombres-v2
'@
$nl = "`n"; if ($h.t.Contains("`r`n")) { $nl = "`r`n" }
$ins = $ins.Replace("`r`n", "`n").Replace("`n", $nl); $pl = $pl.Trim()
New-Item -ItemType Directory -Force $resp | Out-Null
Copy-Item $f $resp -Force; if (Test-Path $c) { Copy-Item $c $resp -Force }
$t = $h.t.Replace($a, $ins + $nl + $a).Replace($b, $pl + $nl + '  ' + $b)
Guardar $f $t $h.bom
Write-Host 'Listo: el Lector ya reconoce los nombres escritos en el chat.' -ForegroundColor Green
if (Test-Path $c) { $k = Leer $c; $z = '#mg{position:fixed;left:50%;top:0;z-index:10;'
  if (Una $k.t $z) { Guardar $c ($k.t.Replace($z, '#mg{position:fixed;left:50%;top:0;z-index:11;')) $k.bom; Write-Host 'Listo: los nombres dorados salen por delante de la camara de Santa.' -ForegroundColor Green }
  else { Write-Host 'Los nombres dorados quedaron en el mismo lugar que antes.' -ForegroundColor Yellow } }
Write-Host ''; Write-Host 'Ahora presiona F5 en la pagina del Lector y en la ventana de Santa.' -ForegroundColor Yellow
