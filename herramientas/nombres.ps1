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
if ($h.t -match 'nombres-v[123456]\b') { Copy-Item (Join-Path $resp '*') (Join-Path $dir 'public') -Force; $h = Leer $f }
if ($h.t.Contains('nombres-v7')) {
  Write-Host 'El arreglo ya esta instalado.' -ForegroundColor Green
  if ((Read-Host 'Para quitarlo escribe Q y Enter. Para dejarlo, solo Enter') -eq 'Q') { Copy-Item "$resp\*" (Join-Path $dir 'public') -Force; Write-Host 'Listo: volvio a como estaba antes.' -ForegroundColor Green }
  return }
$a = 'async function regAtiende() {'; $b = 'const plano = quitarAcentos(texto.toLowerCase()), corto = '
if (-not (Una $h.t $a) -or -not (Una $h.t $b)) { Write-Host 'Tu Lector es distinto al que conozco. No se cambio nada.' -ForegroundColor Red; return }
$ins = @'
/* nombres-v7: reconoce los nombres escritos en el chat */
const REG_NOM = new Set('josua yosua josias eliseo elian eliam yair yahir yerson yeison jeyson jason jayson jared jordan jordy joshua josafat joselito joselyn jocelyn yoselin yoselyn yuliana yulisa yamila yasmin yazmin jasmin nayeli nayely naomy neymar lian lia leah lea lisandro lizandro mila mayte marjorie maryori maricielo marilyn madison mathew matheo gianluca gianfranco giancarlo giuliana geraldine gerson gilmer grace heidy hanna hannah helena iker jhordan jhair jheremy jhosep jhoselyn dariana darwin deyvis derek dominick eithan elvis emir evelin fabricio fabio flavio franchesca gaspar baltasar kendra kenneth kenny kristina lesly briza celina dalia danilo danny dayron deysi domenica sheila shirley solange stephany steve teo thais thalia xiomara yaritza yordan abdiel adan alexia amira anel anny arely benicio brittany jacobo jacob isidro eusebio teodoro rufino hermelinda zenaida rolando orlando hector fidel cirilo benito clemente cornelio demetrio eleuterio epifania eulalia faustino feliciano felicita felicitas fermin florentino fortunato genaro gregoria hilario hipolito honorio humberto ignacia irene isaura joaquina juvenal lazaro leoncio luisa macario marcelino marcelina maura mauro melchor nazario nicanor nieves odalis porfirio primitivo quintin ramona reina remigio roque rosalia rosalinda rosita ruperto sabina sabino saturnino serafin severino silvestre silvio sixto tadeo telmo teofilo timoteo tito toribio tulio valerio victorino virgilio wilma yolanda zacarias aaron abel abigail abraham adela adolfo adrian adriana agustin agustina aida aitana alan alba alberto aldair aldo alejandra alejandro alessandra alessandro alessia alex alexa alexander alexandra alexis alfonso alfredo alicia alison allison alonso alvaro amalia amanda amelia america amparo amy ana anahi analia andre andrea andres andy angel angela angeles angelica angelina angelo angie anita antonella antonia antonio araceli ariana ariadna ariel armando arturo ashley astrid augusto aurora axel azucena barbara bastian beatriz belen belinda benjamin bernardo bertha betty bianca blanca brandon brayan brenda briana brisa bruna bruno bryan camila camilo candela carina carla carlos carlota carmen carmela carolina catalina catherine cecilia celeste celia cesar cesia christian christopher cindy claudia claudio clara constanza cristian cristhian cristina cristobal cynthia dafne daisy damian dana daniel daniela danna dante dario david dayana deborah delia denis denisse diana diego dina dilan dylan domingo dora doris edgar edgardo edison edith eduardo edwin efrain elena elias elisa elizabeth elmer eloisa elsa elvira emanuel emerson emilia emiliano emilio emily emma enrique enzo erick erik erika ernesto esmeralda esperanza esteban estefania estefany estela esther ethan eugenia eugenio eva evelyn ezequiel fabian fabiana fabiola fabrizio fatima federico felipe felix fernanda fernando fiorella flavia flor florencia francesca francisca francisco franco frank freddy gabriel gabriela gael genesis george georgina gerardo german gian gianella gilberto giovanna giovanni gisela gladys gloria gonzalo graciela greta grecia gregorio guadalupe guillermo gustavo hans harold haydee hector helen henry hernan hilda hugo ian ignacio ines ingrid iris irma isaac isabel isabella isaias ismael israel ivan ivanna ivonne jacinto jackeline jacqueline jaime jair janeth javier jazmin jean jeferson jefferson jeison jenifer jennifer jenny jeremias jeremy jesica jessica jesus jhon jhonatan jhoana jimena joaquin joel johana john johnny jonathan jorge jose josefa josefina joseph josue juan juana juanita julia julian juliana julieta julio justin karen karina karla karol katherine katherin katia keila kelly kevin kiara kimberly kristel laura leandro leidy leonardo leonel leonor leslie leticia lidia liam liliana lina lionel lisbeth lizbeth liz lizeth lorena lorenzo lourdes luana luca lucas lucero lucia luciana luciano lucila lucrecia luis luisa luisito luna luz mabel magali magaly magdalena maite manuel manuela marcela marcelo marcia marco marcos margarita maria mariana mariano maribel maricarmen mariela marilu marina mario marisol maritza marlene marta martha martin martina mary mateo mathias matias matilde matthew mauricio maximiliano maximo maya mayra melany melanie melina melissa mercedes mia micaela michael michelle miguel miguelito milagros milan milena miluska miranda miriam mirtha moises monica nadia nahomi naomi natalia natalie nataly nelida nelly nelson nestor nicolas nicole nicol nilda noelia noemi noah nora norma owen cruz oliver isla logan aylin ainhoa jade zoe chloe alanis brianna dominic elian enzo evan ezra ivana izan jayden keyla kylie luka maia milo naim nicolle noe salome sebas uriel abril alessio octavio ofelia olga oliver olivia omar oriana oscar osvaldo pablo paloma pamela paola pascual patricia patricio patrick paul paula paulina paulo pedro pepe percy perla piero pierina pilar priscila rafael rafaela ramiro ramon raquel raul rebeca regina renata renato rene reynaldo ricardo richard roberta roberto rocio rodolfo rodrigo rogelio roger roman romina ronald ronny rosa rosana rosario rosaura roxana ruben ruth salvador samanta samantha sami samuel sandra santiago santino sara sarah sasha saul sebastian selena sergio sharon sheyla silvana silvia simon sofia sol sonia sophia stefany stella steven susana susan talia tamara tania tatiana teresa thiago tiago tomas ursula valentin valentina valentino valeria valery vanessa vania veronica vicente victor victoria vilma violeta virginia vivian viviana walter wendy wilber wilfredo william wilmer wilson ximena yadira yahaira yamile yanet yaneth yenny yesenia yessica yolanda yuri zoe zulema'.split(' '));
const REG_NONOM = new Set('a al algo alguien amen amigo amiga amigos amo amor animo ano anos aqui asi aunque ayer ayuda barrio bebe bello bella bendiciones bendicion besos beso bien bonito bonita bravo buen buena buenas bueno buenos cada calor casa chao chau chevere cielo como comparte con corazon ola envia envio envian enviamos enviale manda mandan mando mandame mandale saludar saludas saludes saluden saludan saludamos puedes puede podrias quisiera dile digale dice llama llaman llamo parte familia abuelo abuela abuelos nieto nieta nietos sobrino sobrina sobrinos hermano hermana hermanos esposo esposa novio novia tios primo prima primos bebe grandes chicos pequeno pequena princesa principe nombres menciona nombra ilumina favor porfa ti claus escribe escriben escribo escribimos ven vemos mirando viendo acompanan tonto tonta idiota estupido estupida gay feos culo caca puta puto mierda pendejo burro burra cosa cuando cuanto da dale dame de del desde dia dias dice dios donde dulces el ella ellos en encanta encantador era eres es esa ese eso esta estan estas este estoy excelente falso familia fea felices felicidad felicidades feliz feo fin frio fue genial gracias gratis grande gusta gustan ha hace hacia hasta hay hermosa hermoso hermosos hijo hija hijos hola hoy increible ja jaja jajaja jajajaja jeje jo jojo jojojo juguete juguetes la las le like linda? lindo lindos live lo los lunes magia magico mal mama manana mas me mensaje mentira mi mira mis mucha muchas mucho muchos mundo musica muy nada navidad navidena navideno ni nina nino ninos no noche noches noel nombre nos nosotros nuevo nunca o ok okey otra otro pais papa papi mami para paz pero pobre por porque prospero presente prueba que quien quiero regalo regalos reno renos saludame saluda saludo saludos salud santa santo se seguidores ser si siempre sigue sigueme sin soy su sus tarde te tengo ti tia tio tiene todo todos trineo tu tus un una uno va vamos vas ven ver vida video viejo viejito viene vivo voy wow y ya yo claus papa hello hi merry christmas love please the and bot fake pascuas nochebuena'.replace('linda? ', '').split(' '));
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
      if (REG_NOM.has(k) || (w.length > 1 && REG_APE.has(k))) { sabe++; continue; }
      if (k.length < 3 || k.length > 14 || REG_NONOM.has(k) || (typeof NO_NOMBRE !== 'undefined' && NO_NOMBRE.has(k)) || /(.)\1\1|^(?:ja|je|ji|ha)+j?$/.test(k) || (typeof regPaisEn === 'function' && regPaisEn(k))) return null; }
    const faltan = w.filter(p => !/^(?:de|del|la|los)$/i.test(p)).length - sabe; if (faltan > 1 || (faltan === 1 && sabe < 2)) duda = true;
    r.push(w.map(p => /^(?:de|del|la|los)$/i.test(p) ? p.toLowerCase() : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(' ')); }
  const l = [...new Set(r.flatMap(n => regParte(n, texto)))].slice(0, 6); return duda ? { duda: l, algo: ns.some(n => n.split(' ').some(p => REG_NOM.has(quitarAcentos(p.toLowerCase())))) } : { si: l };
}
const REG_NOMIA = {};
function regPonNombres(x, l, sinCuenta) { const hoy = Date.now(), lim = s => quitarAcentos(String(s).toLowerCase()).trim(); if (!sinCuenta && !(REG.visto[x.q] && hoy - REG.visto[x.q] < 90000) && !REG.cola.some(y => y.q === x.q) && !l.some(n => lim(n) === lim(x.nombre))) REG.cola.push({ ...x, quien: x.nombre, clase: 'saludo', t: hoy }); // la cuenta se saluda como siempre, junto con los nombres que escribio
  l.forEach((n, i) => { const k = 'n|' + x.q + '|' + n.toLowerCase(); if (REG.visto[k] && hoy - REG.visto[k] < 90000) return; REG.visto[k] = hoy; REG.cola.push({ ...x, q: x.q + '|n' + i + '|' + n, quien: n, clase: 'saludo', luz: false, t: hoy }); }); regRecorta(); }
async function regDudaNombres(x, s) { const k = s.duda.join('|').toLowerCase(); let v = REG_NOMIA[k];
  if (v === undefined) { const r = await regIA(`Alguien escribi\u00f3 esto en el chat de un LIVE familiar: "${s.duda.join(', ')}". \u00bfSon \u00fanicamente nombres o apellidos reales de personas? Si es un saludo, una opini\u00f3n, un lugar, una broma de doble sentido o un insulto, no lo son. Responde solo una palabra: SI o NO.`, 3, 6); v = r ? /^\W*s[i\u00ed]/i.test(r) : null; if (v !== null) REG_NOMIA[k] = v; }
  if (v === true || (v === null && (s.algo || regTras(x.texto).length))) return regPonNombres(x, s.duda);
  if (!regSimple(x.texto)) x.clase = 'comentario';
  if (x.clase === 'comentario' || !(REG.visto[x.q] && Date.now() - REG.visto[x.q] < 90000)) { REG.cola.push(x); regRecorta(); } }

const REG_APE = new Set('acosta aguilar aguirre alarcon alvarado alvarez aquino arce arias bautista benavides benitez bravo caballero cabrera caceres calderon camacho campos cardenas cardozo carrasco carrillo castaneda castillo castro cervantes chavez choque condori contreras cordova correa cortes cortez cruz cubas delgado diaz dominguez duarte escobar espinoza espinosa estrada farfan fernandez figueroa flores fuentes galvez garcia gomez gonzales gonzalez guerra guerrero gutierrez guzman hernandez herrera huaman ibarra jimenez juarez lara leon llanos lopez lozano mamani marin marquez martinez mejia mendez mendoza meza molina montero montes montoya mora morales moreno munoz navarro nunez ochoa ojeda olivares ortega ortiz pacheco padilla palacios palomino paredes parra pena peralta perez pinto ponce quispe ramirez ramos rangel reyes rios rivas rivera robles rodriguez rojas romero rosales rosas rubio ruiz saavedra salas salazar salinas sanchez sandoval santana santos silva solis soto suarez tapia tello toledo torres trujillo valdez valencia valverde vargas vasquez vazquez vega velasco velasquez vera vidal villanueva yupanqui zambrano zamora zapata zarate zavala zuniga'.split(' '));
const REG_DOBLE = new Set('sol luz rosa luna gloria america angel angela angeles abril aurora blanca celeste clara cruz elian esperanza estela flor franco german guadalupe jade jesus maria maya mercedes milagros mia nieves paloma pilar reina rosario stella victoria violeta clemente dora salvador benito luca modesto noe'.split(' '));
const REG_PIDE = /salud|envi|mand|nombr|llam|menciona|ilumina|\bsoy\b|\bsomos\b|\bhij[oa]s?\b|\bniet|\bsobrin|\bparte de\b|\bfamilia\b/;
function regDentro(texto) { // nombres dentro de una frase: ola feliz navidad te envia un saludo jacobo aguirre
  const w = String(texto).replace(/[.,;:!\u00a1?\u00bf&+()"\n]/g, ' , ').replace(/[^\p{L}\p{M}\d, ]/gu, ' ').split(/\s+/).filter(Boolean), k = w.map(p => quitarAcentos(p.toLowerCase()));
  const may = p => /^\p{Lu}\p{Ll}/u.test(p), r = [], usa = new Set(), antes = /^(?:a|para|soy|somos|llam\w+|saludos?|salud\w+|hij[oa]s?|niet[oa]s?|sobrin[oa]s?|herman[oa]s?|esposo|esposa|mama|papa|nombres?|de|y|e|,|abuel[oa]|ti[oa]|bebe|nin[oa]s?|princesa)$/;
  for (let i = 0; i < w.length; i++) { if (!REG_NOM.has(k[i])) continue;
    if (REG_DOBLE.has(k[i]) && !(may(w[i]) && i) && !(i && antes.test(k[i - 1]) && k[i - 1] !== 'de' && k[i - 1] !== ',') && !REG_NOM.has(k[i + 1]) && !REG_APE.has(k[i + 1])) continue;
    let j = i + 1; while (j < w.length && j - i < 5) { if (REG_NOM.has(k[j]) || REG_APE.has(k[j]) || (may(w[j]) && !REG_NONOM.has(k[j]) && !(typeof regPaisEn === 'function' && regPaisEn(k[j])))) j++; else if (/^(?:de|del)$/.test(k[j]) && /^(?:la|los)$/.test(k[j + 1] || '') && REG_APE.has(k[j + 2])) j += 3; else break; }
    for (let z = i; z < j; z++) usa.add(z);
    r.push(w.slice(i, j).map(p => /^(?:de|del|la|los)$/i.test(p) ? p.toLowerCase() : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(' ')); i = j - 1; }
  const resto = k.filter((p, i) => !usa.has(i) && p !== ',' && !REG_NONOM.has(p)).length;
  return { l: [...new Set(r.flatMap(n => regParte(n, texto)))].slice(0, 6), resto, pide: REG_PIDE.test(k.join(' ')) };
}
const REG_TRISTE = /muri|muert|fallec|falta de|enferm|hospital|cancer|extran|perdi|operad|cielo|partio|suicid|matar|golpe|separa/;
function regFrase2(texto, x, pregunta) { // true: ya quedo atendido
  const p = quitarAcentos(texto.toLowerCase()); if (REG_TRISTE.test(p) || texto.length > 220) return false;
  const d = regDentro(texto), pideSaludo = /salud|mencion|nombr|ilumin|manda/.test(p);
  if (pregunta && !pideSaludo) return false;
  if (d.l.length) { if (d.resto <= 1 || pregunta) { regPonNombres(x, d.l); return true; } if (d.pide) regPonNombres(x, d.l, true); return false; }
  if (!d.pide) return false;
  const c = regTras(texto), pide = pideSaludo || /\benvi/.test(p);
  if (!c.length && !(pide && /\b(?:a|para|de)\s+\S/.test(p))) return false;
  if (!c.length && !usaIA()) return false;
  const listo = l => { if (l.length) return regPonNombres(x, l); if (texto.split(/\s+/).length > 3) x.clase = pregunta ? 'pregunta' : 'comentario'; REG.cola.push(x); regRecorta(); };
  (usaIA() ? regIA(`Comentario de un LIVE familiar, puede tener faltas de ortograf\u00eda: "${texto}". Escribe solo los nombres propios de personas que aparecen, separados por comas y sin nada m\u00e1s. Si no hay ninguno, o es una broma de doble sentido o un insulto, escribe NO.`, 24, 6) : Promise.resolve('')).then(a => { if (!a) return listo(c);
    listo(/^\W*no\b/i.test(a) ? [] : a.split(/[,\n]|\s+y\s+/).map(n => n.replace(/[^\p{L}\p{M} ]/gu, '').trim()).filter(n => n && n.split(' ').length < 6 && n.split(' ').every(z => p.includes(quitarAcentos(z.toLowerCase()))) && !/^(?:santa|papa noel|noel|santa claus)$/i.test(quitarAcentos(n))).map(n => n.split(' ').map(z => z.charAt(0).toUpperCase() + z.slice(1).toLowerCase()).join(' ')).slice(0, 6)); }).catch(() => listo(c));
  return true;
}
function regTras(texto) { // nombre poco comun justo despues de "saludo a", "mi hijo", "se llama"
  const m = String(texto).replace(/[^\p{L}\p{M} ,]/gu, ' ').replace(/\s+/g, ' ').match(/(?:salud\p{L}*(?: por favor)? (?:a|para|de)|llaman?|hij[oa]|niet[oa]|sobrin[oa]|parte de)(?: mi| mis| la| el| se| llama| hij[oa]s?| niet[oa]s?| sobrin[oa]s?| herman[oa]s?| amig[oa]s?| espos[oa]| prim[oa]s?| ti[oa]s?| beb\p{L})* (\p{L}{3,14})(?=$|[ ,])/iu), w = m && m[1], k = w && quitarAcentos(w.toLowerCase());
  return w && !REG_NONOM.has(k) && !(typeof NO_NOMBRE !== 'undefined' && NO_NOMBRE.has(k)) && !(typeof regPaisEn === 'function' && regPaisEn(k)) && !REG_NOLUG.has(k) ? [w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()] : [];
}
const REG_NOLUG = new Set('lima cusco cuzco arequipa trujillo chiclayo piura iquitos huancayo tacna puno ica callao bogota medellin cali quito guayaquil caracas santiago buenos aires madrid barcelona monterrey guadalajara gente publico equipo colegio escuela clase vecinos profesores maestros trabajadores seguidores compadre comadre pueblo ciudad iglesia perro gato perrito gatito mascota jefe jefa novios padres padre madre madrina padrino suegra suegro cunada cunado toda todas esta estan tiene quiere dice porto porta espera cree sigue llego recuperacion parte'.split(' '));

const REG_ENTIENDE = 'El texto puede tener faltas de ortograf\u00eda, abreviaturas o palabras pegadas: interpreta lo que la persona quiso decir y contesta a eso. Si pide un saludo para alguien, sal\u00fadalo por su nombre. Si en el mensaje dice c\u00f3mo se llama, usa ese nombre. Si extra\u00f1a a alguien que muri\u00f3 o est\u00e1 en el cielo, consu\u00e9lalo con mucha ternura y no le digas que est\u00e9 feliz. Eres Santa y vives en el Polo Norte con la se\u00f1ora Claus y los duendes. Tus renos son Rodolfo, Trueno, Rel\u00e1mpago, Cometa, Cupido, Bailar\u00edn, Saltar\u00edn, Zorro y Juguet\u00f3n. Si te piden un regalo, di que lo tendr\u00e1s presente, sin prometerlo. Si te dicen que te quieren, agradece y responde con cari\u00f1o. Si alguien est\u00e1 solo o preocupado, acomp\u00e1\u00f1alo. Si preguntan por su pa\u00eds, inv\u00edtalos a escribir: cu\u00e1ndo llegas a mi pa\u00eds. Si es una broma, r\u00edete con amabilidad; si es un insulto, contesta con calma y buenos deseos. Si el mensaje no est\u00e1 claro, responde a lo m\u00e1s probable. Nunca digas que no entiendes ni que no sabes qu\u00e9 responder.';
const REG_SIMPLE = new Set('hola ola holi holis holaa holaaa hello hi buenas buenos buen buena dias dia tardes noches feliz felices navidad fiestas santa claus papa noel santita saludo saludos amen ok si no wow a la los el todos para merry christmas jojojo desde mi casa'.split(' '));
const regSimple = t => quitarAcentos(String(t).toLowerCase()).replace(/[^a-z\u00f1 ]/g, ' ').split(/\s+/).filter(Boolean).every(p => REG_SIMPLE.has(p) || /^(?:h?ol+a+|(?:ja|je|ji|ha|jo)+j?)$/.test(p)); // solo un saludo, risas o emojis: no gasta IA
function regConsuelo(x) { // si la IA no contesta, algo triste nunca recibe un saludo general
  const p = quitarAcentos(x.texto.toLowerCase()); if (!REG_TRISTE.test(p)) return '';
  const m = x.texto.match(/\bmis?\s+(\p{L}{3,14})/iu), s = m && /^(?:abuel|bisabuel|mam|pap|madre|padre|herman|hij|ti[oa]|espos|prim|amig|niet|bebe|perr|gat)/.test(quitarAcentos(m[1].toLowerCase())) && !/s$/i.test(m[1]) ? m[1].toLowerCase() : '', n = x.quien || x.nombre;
  if (/muri|muert|fallec|falta de|extran|perdi|cielo|partio/.test(p)) return s ? `${n}, el amor de tu ${s} sigue contigo esta noche. Te mando un abrazo muy fuerte desde mi trineo.` : `${n}, te abrazo muy fuerte desde mi trineo. El amor de quienes extra\u00f1as sigue contigo esta noche.`;
  return `${n}, te mando mucha fuerza y un abrazo enorme desde mi trineo. Esta noche no est\u00e1s solo en mi coraz\u00f3n.`.replace(' Esta noche no est\u00e1s solo en mi coraz\u00f3n.', ' Hoy pienso mucho en ti.');
}
const REG_SABE = [
  [/(nombre|llam).*renos?|renos?.*(llam|nombre)/, 'Mis renos son Rodolfo, Trueno, Rel\u00e1mpago, Cometa, Cupido, Bailar\u00edn, Saltar\u00edn, Zorro y Juguet\u00f3n, {n}.'],
  [/cuantos renos/, '{n}, son nueve, con Rodolfo y su nariz roja adelante.'],
  [/rodolfo/, '{n}, Rodolfo va adelante, iluminando el camino con su nariz roja.'],
  [/\brenos?\b/, '{n}, mis renos est\u00e1n felices de volar esta noche. \u00a1Te mandan saludos!'],
  [/senora claus|esposa|mama noel|estas casado/, '{n}, la se\u00f1ora Claus me espera en el Polo Norte con chocolate caliente.'],
  [/duende|elfo/, '{n}, mis duendes trabajaron todo el a\u00f1o. \u00a1Esta noche celebran en la Aldea!'],
  [/cuantos anos|que edad|cuando naciste/, '{n}, tengo tantos a\u00f1os que ya perd\u00ed la cuenta entre tantas navidades.'],
  [/donde vives|polo norte|donde es tu casa/, '{n}, vivo en el Polo Norte, donde siempre hay nieve y chocolate caliente.'],
  [/chimenea|como entras|puerta/, '{n}, si no hay chimenea, la magia de la Navidad me abre el camino.'],
  [/galleta|leche|que comes|hambre|chocolate/, '{n}, \u00a1qu\u00e9 rico! Un chocolate caliente siempre me da fuerzas para seguir.'],
  [/cansad[oa]|sueno|dormir|duermes/, '{n}, esta noche el cari\u00f1o de todos ustedes me mantiene despierto.'],
  [/frio|nieve/, '{n}, abr\u00edgate bien. Aqu\u00ed arriba hace fr\u00edo, pero su cari\u00f1o me calienta el coraz\u00f3n.'],
  [/existes|eres (real|verdad)|de verdad|eres falso|mentira|robot|\bia\b/, '{n}, soy el Santa de La aldea m\u00e1gica, y este viaje lo hacemos con mucho cari\u00f1o para ti.'],
  [/me porte|portad[oa]|portarme|porto (muy )?bien|buen[oa] (nin|chic)/, '{n}, qu\u00e9 bueno saberlo. Un coraz\u00f3n bueno es el mejor regalo.'],
  [/porte mal|porto mal|travies/, '{n}, siempre se puede empezar de nuevo. Creo en ti.'],
  [/\b(te (amo|quiero|kiero|adoro)|tkm|tqm|t amo|t quiero|te queremos|te amamos)\b/, '{n}, yo tambi\u00e9n te quiero mucho. \u00a1Gracias por acompa\u00f1arme!'],
  [/\b(quiero|kiero|quisiera|deseo|pido|traeme|traigas|regalame|dame|me gustaria|trae|mi regalo|un regalo|juguete|muneca|carrito|bicicleta|celular|play)\b/, '{n}, ya escuch\u00e9 tu pedido y lo llevo conmigo en el trineo. \u00a1Que tengas una noche m\u00e1gica!'],
  [/(estoy|toy|estoi|stoy|stoi|me siento) (muy )?(sol[oa]|triste|mal)|\bsolit[oa]/, '{n}, no est\u00e1s solo esta noche. Qu\u00e9date conmigo y viajemos juntos.'],
  [/trabajo|dinero|plata|deuda|pobre/, '{n}, te deseo fuerza y buenas oportunidades. Que el nuevo a\u00f1o te traiga alegr\u00edas.'],
  [/\bpaz\b|\bsalud\b|\bamor\b|prosper/, '{n}, qu\u00e9 deseo tan bonito. Que haya paz, salud y amor en tu casa.'],
  [/dios|bendi|jesus|virgen/, 'Gracias, {n}. Que Dios los bendiga a ti y a toda tu familia.'],
  [/gracias|agradec/, 'Gracias a ti, {n}, por estar aqu\u00ed conmigo esta noche.'],
  [/familia|hij[oa]s?|niet[oa]s?|mama|papa|abuel/, '{n}, un abrazo muy grande para ti y para toda tu familia.'],
  [/lind[oa]|hermos[oa]|bonit[oa]|bell[oa]|genial|increible|chever|bacan|me gusta|me encanta|felicit|excelente|wow/, '\u00a1Gracias, {n}! Me alegra mucho que te guste este viaje.'],
  [/musica|cancion|villancico|canta/, '{n}, \u00a1qu\u00e9 alegre es la m\u00fasica de Navidad! C\u00e1ntala conmigo.'],
  [/saludos? (a|para|desde|de)|desde |soy de |aqui en /, '{n}, \u00a1un abrazo enorme para ti y para todos por all\u00e1!'],
  [/salud(a|o)|mandame|enviame/, '{n}, aqu\u00ed va tu saludo desde el trineo. \u00a1Feliz Navidad!'],
  [/siguiendo|seguid|sigo|fan|comparti|like/, '{n}, gracias por apoyar este viaje. \u00a1Eres parte de la Aldea!'],
  [/ano nuevo/, '{n}, que el a\u00f1o nuevo te traiga mucha salud y alegr\u00eda.'],
  [/foto|video|camara/, '{n}, \u00a1sonr\u00ede! Este recuerdo de Navidad es para ti.'],
  [/\b(feo|fea|tonto|tonta|gordo|viejo|aburrid[oa]|callate|estafa)\b/, '{n}, te mando un abrazo y mis mejores deseos esta noche.'],
  [/adios|chau|chao|me voy|hasta manana|buenas noches/, '\u00a1Hasta pronto, {n}! Que descanses y tengas dulces sue\u00f1os.']
];
const REG_OTRAS = ['{n}, gracias por escribirme. Tu mensaje viaja conmigo en el trineo.', '{n}, \u00a1qu\u00e9 alegr\u00eda leerte! Qu\u00e9date conmigo en este viaje.', '{n}, te leo y te mando un abrazo desde el cielo.', '\u00a1{n}, qu\u00e9 bueno tenerte aqu\u00ed esta Nochebuena!'];
function regSabe(x) { // respuestas propias por tema, por si la IA no contesta
  const p = quitarAcentos(x.texto.toLowerCase()), v = REG_SABE.find(k => k[0].test(p)); REG_SABE.n = (REG_SABE.n || 0) + 1;
  return (v ? v[1] : REG_OTRAS[REG_SABE.n % REG_OTRAS.length]).replace('{n}', x.quien || x.nombre);
}
const REG_COMP = [/^maria (?:jose|fernanda|elena|isabel|luisa|del|alejandra|paula|victoria|angelica|teresa|eugenia|cristina|gracia|julia|laura|belen|pia|camila|ines|celeste|guadalupe|antonia)$/, /^(?:jose|juan|luis|carlos|miguel|angel|marco|victor|jorge|pedro|cesar|julio|francisco|manuel|jesus) (?:luis|carlos|antonio|alberto|manuel|miguel|angel|enrique|eduardo|david|jose|pablo|maria|fernando|andres|gabriel|diego|alejandro|francisco|jesus|augusto|cesar|ignacio)$/, /^(?:ana|rosa|luz|carmen|flor|blanca|gloria) (?:maria|rosa|elena|isabel|paula|lucia|luisa|belen|sofia|cristina|mercedes|marina|luz|victoria|angelica)$/];
function regParte(n, texto) { // varios nombres seguidos sin comas ("josua picado liam"): una persona cada uno; respeta nombres compuestos y apellidos
  const w = n.split(' '), k = w.map(p => quitarAcentos(p.toLowerCase())), varios = /\b(?:hij[oa]s|niet[oa]s|sobrin[oa]s|herman[oa]s|ninos|ninas|prim[oa]s|amig[oa]s|nombres)\b/.test(quitarAcentos(String(texto).toLowerCase()));
  const nom = k.filter(p => REG_NOM.has(p)).length; if (nom < 2 || w.length < (varios ? 2 : 3)) return [n];
  const r = []; for (let i = 0; i < w.length; i++) { const u = r[r.length - 1];
    if (u && (/^(?:de|del|la|los)$/.test(k[i]) || /^(?:de|del|la|los)$/.test(k[i - 1]) || (REG_APE.has(k[i]) && !REG_NOM.has(k[i])) || (!u.c && u.n === 1 && REG_COMP.some(c => c.test(k[i - 1] + ' ' + k[i]))))) { if (!REG_APE.has(k[i])) u.c = 1; u.t += ' ' + w[i]; u.n++; }
    else r.push({ t: w[i], n: 1 }); }
  return r.map(u => u.t);
}
'@
$pl = @'
const soloN = REG_TRISTE.test(quitarAcentos(texto.toLowerCase())) ? null : regSoloNombres(texto); if (soloN) { if (soloN.si) regPonNombres(x, soloN.si); else regDudaNombres(x, soloN); return true; } if (regFrase2(texto, x, esPregunta(texto))) return true; // nombres-v7
'@
$nl = "`n"; if ($h.t.Contains("`r`n")) { $nl = "`r`n" }
$ins = $ins.Replace("`r`n", "`n").Replace("`n", $nl); $pl = $pl.Trim()
New-Item -ItemType Directory -Force $resp | Out-Null
Copy-Item $f $resp -Force; if (Test-Path $c) { Copy-Item $c $resp -Force }
$t = $h.t.Replace($a, $ins + $nl + $a).Replace($b, $pl + $nl + '  ' + $b)
$q = ' a lo que dijo, en m'; $w = 'te pregunta: "${x.texto}".'; $y = 'corto = texto.split(/\s+/).length < 4;'
if ((Una $t $q) -and (Una $t $w) -and (Una $t $y)) { $t = $t.Replace($q, ' a lo que dijo (${REG_ENTIENDE}), en m').Replace($w, $w + ' ${REG_ENTIENDE}').Replace($y, 'corto = regSimple(texto);'); Write-Host 'Listo: Santa interpreta todos los comentarios, tambien los cortos.' -ForegroundColor Green }
else { Write-Host 'Aviso: solo se instalo la parte de los nombres. Mandame una captura.' -ForegroundColor Yellow }
$v = 'if (!t) t = x.clase === '; if (Una $t $v) { $t = $t.Replace($v, 'if (!t) t = regConsuelo(x) || regSabe(x); ' + $v) }
$v = '{ alEmpezar: () => regMagia(x.quien, x.cc) }); return true;'; if (Una $t $v) { $t = $t.Replace($v, '{ alEmpezar: () => { regMagia(x.quien, x.cc); if (x.quien !== x.nombre) regMagia(x.nombre, x.cc); } }); return true;') }
Guardar $f $t $h.bom
Write-Host 'Listo: el Lector ya reconoce los nombres escritos en el chat.' -ForegroundColor Green
if (Test-Path $c) { $k = Leer $c; $z = '#mg{position:fixed;left:50%;top:0;z-index:10;'
  if (Una $k.t $z) { Guardar $c ($k.t.Replace($z, '#mg{position:fixed;left:50%;top:0;z-index:11;')) $k.bom; Write-Host 'Listo: los nombres dorados salen por delante de la camara de Santa.' -ForegroundColor Green }
  else { Write-Host 'Los nombres dorados quedaron en el mismo lugar que antes.' -ForegroundColor Yellow } }
Write-Host ''; Write-Host 'Ahora presiona F5 en la pagina del Lector y en la ventana de Santa.' -ForegroundColor Yellow
