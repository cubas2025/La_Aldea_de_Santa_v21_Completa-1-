/* Efectos de sonido de las narraciones del en vivo (cuentos, Biblioteca, Terror y Medianoche).
   El en vivo lee el texto que se está narrando y pone el efecto que corresponde a la escena:
   lluvia si llueve, una puerta si alguien llama, cadenas si aparece el fantasma…
   - ambiente (amb): suena en bucle, suave, mientras dure la escena (lluvia, viento, agua, chimenea, terror).
   - golpe (shot): suena una vez (trueno, puerta, pasos, cadenas, campanas, reloj, latido, animales).
   - miedo: solo en los programas de la noche (Terror y Medianoche); nunca en los programas de niños.
   CÓMO AGREGAR LOS ARCHIVOS: se copian a assets/en-vivo/efectos/<categoría>/ y se escriben en «files».
   En «animales» y otras categorías con varios sonidos, el nombre del archivo elige cuál suena:
   si el texto dice «lobo», suena el archivo que tenga «lobo» en su nombre (lobo-aullido.mp3).
   Una obra también puede pedir efectos a mano en una página: {x:'texto…', fx:['lluvia','trueno']}. */
window.ALDEA_EFECTOS = {
  cat: {
    lluvia:    { tipo: 'amb',  vol: .55, files: [] },
    viento:    { tipo: 'amb',  vol: .5,  files: [] },
    'agua-lago': { tipo: 'amb', vol: .5, files: [] },
    chimenea:  { tipo: 'amb',  vol: .5,  files: [] },
    noche:     { tipo: 'amb',  vol: .45, files: [] },
    terror:    { tipo: 'amb',  vol: .5,  files: [], miedo: true },
    trueno:    { tipo: 'shot', vol: .8,  files: [] },
    puerta:    { tipo: 'shot', vol: .7,  files: [] },
    pasos:     { tipo: 'shot', vol: .6,  files: [] },
    cadenas:   { tipo: 'shot', vol: .7,  files: [] },
    campanas:  { tipo: 'shot', vol: .6,  files: [] },
    reloj:     { tipo: 'shot', vol: .6,  files: [] },
    latido:    { tipo: 'shot', vol: .75, files: [], miedo: true },
    animales:  { tipo: 'shot', vol: .6,  files: [] },
    grito:     { tipo: 'shot', vol: .7,  files: [], miedo: true }
  },
  /* Palabras del texto → efecto. La primera regla de ambiente que coincide pone el ambiente de la escena;
     de los golpes suenan como máximo dos por cuadro. */
  reglas: [
    { fx: 'lluvia',    re: 'lluvia|llovía|llover|llueve|aguacero|tormenta|chaparrón' },
    { fx: 'viento',    re: 'viento|ventisca|vendaval|soplaba|ráfaga|huracán' },
    { fx: 'agua-lago', re: '\\blago|laguna|\\brío\\b|arroyo|el mar\\b|las olas|oleaje|cascada|fuente de agua|estanque' },
    { fx: 'chimenea',  re: 'chimenea|hoguera|fogata|\\bel fuego\\b|las llamas|leña|brasas' },
    { fx: 'terror',    re: 'fantasma|espectro|cementerio|tumba|ataúd|cripta|sepulcro|susurr|tinieblas|muerto|cadáver|vampiro|demonio|maldición' },
    { fx: 'noche',     re: 'medianoche|la noche|nocturn|luna llena|bajo las estrellas|grillos' },
    { fx: 'trueno',    re: 'trueno|relámpago|\\brayo\\b|retumb' },
    { fx: 'puerta',    re: 'la puerta|el portón|llamaron|tocaron a la|golpes en la puerta|cerrojo|chirri' },
    { fx: 'pasos',     re: '\\bpasos\\b|caminaba por el pasillo|subía la escalera|bajaba la escalera|escaleras crujían' },
    { fx: 'cadenas',   re: 'cadena|grillete' },
    { fx: 'campanas',  re: 'campana|campanada|repique' },
    { fx: 'reloj',     re: '\\breloj\\b|tic tac|tic-tac|dieron las doce|daban las' },
    { fx: 'latido',    re: 'latido|latía|corazón golpeaba|palpitaba' },
    { fx: 'animales',  re: '\\blobos?\\b|aullido|aullaba|búho|lechuza|cuervo|\\bgato\\b|\\bperros?\\b|ladr|caballo|relinch|murciélago|cuervos' },
    { fx: 'grito',     re: '\\bgrito\\b|gritó de terror|alarido|chillido' }
  ]
};
