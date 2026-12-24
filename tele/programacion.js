var __defProp = Object.defineProperty;
var __defProps = Object.defineProperties;
var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __spreadValues = (a, b) => {
  for (var prop in b || (b = {}))
    if (__hasOwnProp.call(b, prop))
      __defNormalProp(a, prop, b[prop]);
  if (__getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    }
  return a;
};
var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
(() => {
  "use strict";
  const MODOS = {
    lista: { e: "🔴", t: "Lista de los buenos", d: "Santa lee los nombres de los niños buenos y los escribe en el cielo con polvo de estrellas." },
    quiz: { e: "🎯", t: "Quiz de genios", d: "Preguntas de cultura general para toda la familia. Escribe A, B o C en el chat." },
    ninos: { e: "🧒", t: "Quiz Niños", d: "Preguntas fáciles de primaria y cuentos de Navidad. ¡Juega desde casa!" },
    biblia: { e: "📖", t: "Quiz Bíblico", d: "Preguntas de la Biblia, de Génesis a Malaquías, con su cita bíblica." },
    cuentos: { e: "📚", t: "Cuentos con voz", d: "Cuentos de Navidad narrados, con imágenes y el texto palabra por palabra." },
    mundo: { e: "🌍", t: "Cuentos del mundo", d: "Cuentos clásicos y los cuentos que crean los niños en la web." },
    musica: { e: "🎵", t: "Música · Laponia", d: "Música navideña con paisajes de Laponia." },
    tarjetas: { e: "🖼", t: "Música · Tarjetas", d: "Música navideña con tarjetas de la aldea." },
    colores: { e: "🎨", t: "Taller en vivo", d: "Pintamos, dibujamos, probamos juguetes y jugamos en vivo. Cuando no estamos al aire: libros para colorear." },
    fotos: { e: "📷", t: "Fotos en vivo", d: "Las fotos y saludos que nos envían las familias, en vivo." },
    portal: { e: "✨", t: "Portal mágico", d: "Los nombres de los niños aparecen en el portal mágico de la aldea." },
    duende: { e: "📜", t: "Actualización de nombres", d: "Estelvia lee los nombres que llegan y los envía a Santa." },
    nochebuena: { e: "🎄", t: "Nochebuena", d: "Santa recorre el mundo repartiendo regalos." },
    regalos: { e: "🎁", t: "Entrega de regalos", d: "Sigue a Santa en el globo: llega a cada país a su medianoche de Navidad." },
    reyes: { e: "👑", t: "Regalos de los Reyes", d: "Melchor, Gaspar y Baltasar traen regalos y leen los nombres de la Lista de los buenos." },
    biblioteca: { e: "📚", t: "La Biblioteca de La Aldea Mágica", d: "Cada noche, un capítulo nuevo de una gran obra de la literatura." },
    terror: { e: "🕯️", t: "Cuentos de terror", d: "Suspenso para valientes: Poe, fantasmas y misterios. Para mayores de 12 años." },
    medianoche: { e: "🌒", t: "Relatos de misterio: abre tu mente", d: "Textos antiguos, enigmas, leyendas y grandes preguntas de la historia." }
  };
  const b = (h, modo, titulo) => ({ h, modo, titulo });
  const TEMPORADAS_EN_PAUSA = [
    { nombre: "Regalos de los Reyes", desde: "12-26", hasta: "01-06", tipo: "dia", bloques: [
      b("00:00", "musica", "Noche de Reyes"),
      b("07:00", "tarjetas", "Buenos días con los Reyes"),
      b("09:00", "ninos", "Quiz de los Reyes Magos"),
      b("11:00", "reyes", "👑 Los Reyes leen la lista"),
      b("13:00", "colores", "Taller en vivo"),
      b("14:00", "quiz", "Academia de genios"),
      b("16:00", "reyes", "👑 Regalos de los Reyes"),
      b("18:00", "reyes", "⭐ Horario estelar: Regalos de los Reyes"),
      b("19:30", "cuentos", "⭐ Cuentos de la estrella de Belén"),
      b("21:00", "mundo", "Cuentos del mundo"),
      b("22:00", "musica", "Música para dormir")
    ] },
    { nombre: "Mes del amor y la amistad", desde: "02-01", hasta: "02-14", tipo: "estelar", bloques: [
      b("18:00", "musica", "💕 Música romántica y dedicatorias"),
      b("20:00", "cuentos", "Cuentos de amistad")
    ] }
  ];
  const PARRILLA_BASE = {
    v: 1,
    /* Lunes a viernes */
    semana: [
      b("00:00", "musica", "Noche en la aldea"),
      b("01:00", "medianoche", "🌒 Relatos de misterio: abre tu mente"),
      b("03:00", "musica", "Noche en la aldea"),
      b("06:00", "tarjetas", "Buenos días, aldea"),
      b("09:00", "ninos", "Mañana de juegos"),
      b("11:00", "colores", "Taller en vivo"),
      b("12:00", "lista", "Lista de los buenos"),
      b("14:00", "fotos", "Fotos y saludos de Santa"),
      b("15:00", "quiz", "Academia de genios"),
      b("16:00", "biblioteca", "📚 Repetición: La Biblioteca"),
      b("16:30", "quiz", "Academia de genios"),
      b("18:00", "cuentos", "⭐ Cuentos con voz"),
      b("19:00", "mundo", "📖 La hora del cuento"),
      b("20:00", "tarjetas", "📺 Ya viene: La Biblioteca"),
      b("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
      b("20:45", "tarjetas", "📺 Ya vienen los Cuentos de terror"),
      b("21:00", "terror", "🕯️ Cuentos de terror"),
      b("22:00", "musica", "Música para dormir")
    ],
    sabado: [
      b("00:00", "musica", "Noche en la aldea"),
      b("01:00", "medianoche", "🌒 Relatos de misterio: abre tu mente"),
      b("03:00", "musica", "Noche en la aldea"),
      b("07:00", "tarjetas", "Buenos días, aldea"),
      b("09:00", "ninos", "Sábado de juegos"),
      b("11:00", "portal", "Portal mágico"),
      b("12:00", "lista", "Lista de los buenos"),
      b("14:00", "quiz", "Gran quiz del sábado"),
      b("17:00", "fotos", "Fotos y saludos de Santa"),
      b("18:00", "cuentos", "⭐ Cuentos con voz"),
      b("19:00", "mundo", "📖 La hora del cuento"),
      b("20:00", "tarjetas", "📺 Ya viene: La Biblioteca"),
      b("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
      b("20:45", "tarjetas", "📺 Ya vienen los Cuentos de terror"),
      b("21:00", "terror", "🕯️ Cuentos de terror"),
      b("22:00", "musica", "Música para dormir")
    ],
    domingo: [
      b("00:00", "musica", "Noche en la aldea"),
      b("01:00", "medianoche", "🌒 Relatos de misterio: abre tu mente"),
      b("03:00", "musica", "Noche en la aldea"),
      b("07:00", "tarjetas", "Buenos días, aldea"),
      b("09:00", "biblia", "Domingo bíblico"),
      b("11:00", "ninos", "Quiz Niños"),
      b("12:00", "lista", "Lista de los buenos"),
      b("14:00", "colores", "Taller en vivo"),
      b("15:00", "quiz", "Academia de genios"),
      b("16:00", "biblioteca", "📚 Repetición: La Biblioteca"),
      b("16:30", "quiz", "Academia de genios"),
      b("18:00", "cuentos", "⭐ Cuentos con voz"),
      b("19:00", "mundo", "📖 La hora del cuento"),
      b("20:00", "tarjetas", "📺 Ya viene: La Biblioteca"),
      b("20:15", "biblioteca", "📚 La Biblioteca: ponte al día"),
      b("20:45", "tarjetas", "📺 Ya vienen los Cuentos de terror"),
      b("21:00", "terror", "🕯️ Maratón de terror"),
      b("22:00", "musica", "Música para dormir")
    ],
    /* Temporadas (rango mes-día, puede cruzar el año): tipo 'dia' reemplaza el día completo;
       tipo 'estelar' solo cambia el horario estelar (de 18:00 a 22:00) y el resto del día sigue la parrilla normal. */
    temporadas: [],
    // ninguna activa: ver TEMPORADAS_EN_PAUSA arriba
    /* Fechas especiales (mes-día): reemplazan el día completo y van por encima de las temporadas */
    fechas: {
      /* 🎁 Entrega de regalos (entrega-de-regalos/ruta.json, hora de Perú): a las 4:00 am empieza la previa (paisajes de Laponia y prueba de sonido),
         a las 4:25 am sale por la nieve con cuenta regresiva y despega el 24 a las 4:30 am, primera entrega 5:00 am
         (Kiribati), última medianoche Hawái el 25 a las 5:00–5:30 am y vuelve al Polo Norte a las 6:30 am, con 90 s de festejo (por eso el canal cambia a las 6:32). */
      "12-24": [b("00:00", "nochebuena", "🎄 Nochebuena: Santa se prepara"), b("04:00", "regalos", "🎁 Entrega de regalos: Santa recorre el mundo")],
      "12-25": [b("00:00", "regalos", "🎁 ¡Feliz Navidad! Santa sigue entregando regalos"), b("06:32", "nochebuena", "🎁 ¡Feliz Navidad!"), b("12:00", "cuentos", "Cuentos de Navidad"), b("18:00", "mundo", "Cuentos del mundo"), b("22:00", "musica", "Música para dormir")]
    }
  };
  const NAVIDAD = { desde: "11-15", hasta: "12-25" };
  const SOLO_NAVIDAD = { lista: "mundo", portal: "mundo", duende: "musica", nochebuena: "musica", regalos: "musica", tarjetas: "musica", fotos: "musica", cuentos: "mundo" };
  const ANUAL_TXT = {
    musica: { e: "🎵", t: "Música · Paisajes", d: "Música instrumental con paisajes de todo el mundo." },
    ninos: { d: "Preguntas fáciles de primaria para jugar en familia." },
    mundo: { t: "Cuentos del mundo", d: "Cuentos clásicos, fábulas y leyendas narrados con voz e imágenes." },
    colores: { d: "Pintamos, dibujamos y jugamos en vivo. Cuando no estamos al aire: libros para colorear." },
    biblioteca: { t: "La Biblioteca de CUBAS TV" }
  };
  const fe = (h, modo, titulo) => ({ h, modo, titulo });
  const PARRILLA_ANUAL = {
    semana: [
      fe("00:00", "musica", "Música · Paisajes"),
      fe("01:00", "medianoche", "🌒 Relatos de misterio: abre tu mente"),
      fe("03:00", "musica", "Música · Paisajes"),
      fe("06:00", "musica", "☀️ Buenos días, CUBAS TV"),
      fe("09:00", "ninos", "🧒 Quiz Niños"),
      fe("11:00", "colores", "🎨 Taller en vivo"),
      fe("13:00", "biblia", "📖 Quiz Bíblico"),
      fe("14:00", "quiz", "🎯 Academia de genios"),
      fe("16:00", "mundo", "🌍 Cuentos del mundo"),
      fe("17:30", "biblioteca", "📚 Repetición: La Biblioteca"),
      fe("18:00", "musica", "🎵 Música en vivo"),
      fe("19:00", "mundo", "📖 La hora del cuento"),
      fe("20:00", "musica", "📺 Ya viene: La Biblioteca"),
      fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
      fe("20:45", "musica", "📺 Ya vienen los Cuentos de terror"),
      fe("21:00", "terror", "🕯️ Cuentos de terror"),
      fe("22:00", "musica", "Música para dormir")
    ],
    sabado: [
      fe("00:00", "musica", "Música · Paisajes"),
      fe("01:00", "medianoche", "🌒 Relatos de misterio: abre tu mente"),
      fe("03:00", "musica", "Música · Paisajes"),
      fe("07:00", "musica", "☀️ Buenos días, CUBAS TV"),
      fe("09:00", "ninos", "🧒 Sábado de juegos"),
      fe("11:00", "colores", "🎨 Taller en vivo"),
      fe("12:00", "mundo", "🌍 Cuentos del mundo"),
      fe("14:00", "quiz", "🎯 Gran quiz del sábado"),
      fe("17:00", "biblia", "📖 Quiz Bíblico"),
      fe("18:00", "musica", "🎵 Música en vivo"),
      fe("19:00", "mundo", "📖 La hora del cuento"),
      fe("20:00", "musica", "📺 Ya viene: La Biblioteca"),
      fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
      fe("20:45", "musica", "📺 Ya vienen los Cuentos de terror"),
      fe("21:00", "terror", "🕯️ Cuentos de terror"),
      fe("22:00", "musica", "Música para dormir")
    ],
    domingo: [
      fe("00:00", "musica", "Música · Paisajes"),
      fe("01:00", "medianoche", "🌒 Relatos de misterio: abre tu mente"),
      fe("03:00", "musica", "Música · Paisajes"),
      fe("07:00", "musica", "☀️ Buenos días, CUBAS TV"),
      fe("09:00", "biblia", "📖 Domingo bíblico"),
      fe("11:00", "ninos", "🧒 Quiz Niños"),
      fe("12:00", "mundo", "🌍 Cuentos del mundo"),
      fe("14:00", "colores", "🎨 Taller en vivo"),
      fe("15:00", "quiz", "🎯 Academia de genios"),
      fe("17:30", "biblioteca", "📚 Repetición: La Biblioteca"),
      fe("18:00", "musica", "🎵 Música en familia"),
      fe("19:00", "mundo", "📖 La hora del cuento"),
      fe("20:00", "musica", "📺 Ya viene: La Biblioteca"),
      fe("20:15", "biblioteca", "📚 La Biblioteca: ponte al día"),
      fe("20:45", "musica", "📺 Ya vienen los Cuentos de terror"),
      fe("21:00", "terror", "🕯️ Maratón de terror"),
      fe("22:00", "musica", "Música para dormir")
    ],
    /* Temporadas del año (hora de Perú). 'estelar' cambia solo de 18:00 a 22:00; el resto del día sigue igual.
       Las fechas que cambian cada año (Semana Santa, Día de la Madre, Día del Padre, Día del Niño) están puestas para 2027.
       El contenido de cada una va en assets/temporadas/<id>/ (ver TEMPORADAS.md). */
    temporadas: [
      /* 👑 Reyes Magos: del 26 de diciembre al 6 de enero (sin Santa). El 31 y el 1 mandan las fechas de Año Nuevo. */
      { id: "reyes", nombre: "Los Reyes Magos de Oriente", desde: "12-26", hasta: "01-06", tipo: "dia", bloques: [
        fe("00:00", "musica", "🌟 Noche de Reyes"),
        fe("01:00", "medianoche", "🌒 Relatos de misterio: abre tu mente"),
        fe("03:00", "musica", "🌟 Noche de Reyes"),
        fe("07:00", "musica", "☀️ Buenos días con los Reyes"),
        fe("09:00", "ninos", "🧒 Quiz Niños"),
        fe("11:00", "reyes", "👑 Los Reyes leen la lista"),
        fe("13:00", "biblia", "📖 Quiz Bíblico"),
        fe("14:00", "quiz", "🎯 Academia de genios"),
        fe("16:00", "reyes", "👑 Regalos de los Reyes"),
        fe("18:00", "reyes", "⭐ Horario estelar: Regalos de los Reyes"),
        fe("19:00", "mundo", "📖 La hora del cuento"),
        fe("20:00", "musica", "📺 Ya viene: La Biblioteca"),
        fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
        fe("21:00", "terror", "🕯️ Cuentos de terror"),
        fe("22:00", "musica", "🌟 Música para dormir")
      ] },
      { id: "amor-amistad", nombre: "Mes del amor y la amistad", desde: "02-01", hasta: "02-14", tipo: "estelar", bloques: [
        fe("18:00", "musica", "💕 Música y dedicatorias"),
        fe("19:00", "mundo", "🤝 Cuentos de amistad"),
        fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
        fe("21:00", "terror", "🕯️ Cuentos de terror")
      ] },
      { id: "verano", nombre: "Verano en CUBAS TV", desde: "01-07", hasta: "02-28", tipo: "estelar", bloques: [
        fe("18:00", "musica", "☀️ Música de verano"),
        fe("19:00", "mundo", "🏝️ Cuentos de aventuras"),
        fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
        fe("21:00", "terror", "🕯️ Cuentos de terror")
      ] },
      { id: "clases", nombre: "Regreso a clases", desde: "03-01", hasta: "03-20", tipo: "estelar", bloques: [
        fe("18:00", "ninos", "🎒 Repaso en familia"),
        fe("19:00", "mundo", "📖 Cuentos para aprender"),
        fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
        fe("21:00", "terror", "🕯️ Cuentos de terror")
      ] },
      { id: "semana-santa", nombre: "Semana Santa", desde: "03-21", hasta: "03-28", tipo: "estelar", bloques: [
        fe("18:00", "biblia", "✝️ Quiz de Semana Santa"),
        fe("19:00", "musica", "🙏 Música de reflexión"),
        fe("20:15", "biblioteca", "📚 La Biblioteca"),
        fe("21:00", "musica", "✝️ Noche de reflexión")
      ] },
      { id: "dia-del-nino", nombre: "Día del Niño", desde: "04-04", hasta: "04-11", tipo: "estelar", bloques: [
        fe("18:00", "ninos", "🎈 Gran quiz del Día del Niño"),
        fe("19:00", "mundo", "🧸 Cuentos favoritos de los niños"),
        fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
        fe("21:00", "musica", "🌙 Música para dormir")
      ] },
      { id: "dia-de-la-madre", nombre: "Día de la Madre", desde: "05-01", hasta: "05-09", tipo: "estelar", bloques: [
        fe("18:00", "musica", "💐 Canciones y dedicatorias para mamá"),
        fe("19:00", "mundo", "💖 Cuentos de mamá"),
        fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
        fe("21:00", "terror", "🕯️ Cuentos de terror")
      ] },
      { id: "dia-del-padre", nombre: "Día del Padre", desde: "06-14", hasta: "06-20", tipo: "estelar", bloques: [
        fe("18:00", "musica", "👔 Música y dedicatorias para papá"),
        fe("19:00", "mundo", "🦸 Cuentos de papá"),
        fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
        fe("21:00", "terror", "🕯️ Cuentos de terror")
      ] },
      { id: "fiestas-patrias", nombre: "Fiestas Patrias", desde: "07-20", hasta: "07-29", tipo: "estelar", bloques: [
        fe("18:00", "musica", "🇵🇪 Música del Perú"),
        fe("19:00", "mundo", "🏔️ Leyendas del Perú"),
        fe("20:00", "quiz", "🇵🇪 Quiz del Perú"),
        fe("21:00", "terror", "🕯️ Leyendas de miedo del Perú")
      ] },
      { id: "vacaciones", nombre: "Vacaciones de medio año", desde: "07-30", hasta: "08-15", tipo: "estelar", bloques: [
        fe("18:00", "ninos", "🎮 Quiz de vacaciones"),
        fe("19:00", "mundo", "🗺️ Cuentos de aventuras"),
        fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
        fe("21:00", "terror", "🕯️ Cuentos de terror")
      ] },
      { id: "primavera", nombre: "Primavera y juventud", desde: "09-16", hasta: "09-30", tipo: "estelar", bloques: [
        fe("18:00", "musica", "🌸 Música de primavera"),
        fe("19:00", "mundo", "🌼 Cuentos de primavera"),
        fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
        fe("21:00", "terror", "🕯️ Cuentos de terror")
      ] },
      { id: "mes-morado", nombre: "Mes morado", desde: "10-01", hasta: "10-27", tipo: "estelar", bloques: [
        fe("18:00", "biblia", "💜 Quiz Bíblico del mes morado"),
        fe("19:00", "musica", "🙏 Música de fe"),
        fe("20:15", "biblioteca", "📚 La Biblioteca: estreno"),
        fe("21:00", "terror", "🕯️ Cuentos de terror")
      ] },
      { id: "misterio", nombre: "Noches de misterio", desde: "10-28", hasta: "10-31", tipo: "estelar", bloques: [
        fe("18:00", "musica", "🎻 Música criolla y de misterio"),
        fe("19:00", "mundo", "🕯️ Leyendas de la tradición peruana"),
        fe("20:00", "terror", "🕯️ Maratón de terror"),
        fe("22:00", "medianoche", "🌒 Relatos de misterio")
      ] }
    ],
    fechas: {
      "12-31": [fe("00:00", "musica", "Música · Paisajes"), fe("09:00", "ninos", "🧒 Quiz Niños"), fe("14:00", "quiz", "🎯 Quiz del año"), fe("18:00", "musica", "🎆 Despedimos el año"), fe("23:00", "musica", "🎆 ¡Cuenta regresiva a Año Nuevo!")],
      "01-01": [fe("00:00", "musica", "🎆 ¡Feliz Año Nuevo!"), fe("10:00", "mundo", "🌅 Cuentos de nuevos comienzos"), fe("14:00", "quiz", "🎯 Primer quiz del año"), fe("18:00", "musica", "🎵 Música en familia"), fe("20:15", "biblioteca", "📚 La Biblioteca"), fe("21:00", "terror", "🕯️ Cuentos de terror")]
    }
  };
  let forcedEpoca = "";
  try {
    const q = new URLSearchParams(location.search).get("epoca");
    if (q === "anual" || q === "navidad") forcedEpoca = q;
  } catch (e) {
  }
  function epoca(p, ms = Date.now()) {
    if (forcedEpoca) return forcedEpoca;
    const f = p && (p.epoca === "navidad" || p.epoca === "anual") ? p.epoca : "";
    if (f) return f;
    const L = lima(ms), k = `${p2(L.mo)}-${p2(L.d)}`;
    return inSeason(NAVIDAD, k) ? "navidad" : "anual";
  }
  const modoInfo = (m, ep) => ep === "anual" ? __spreadValues(__spreadValues({}, MODOS[m]), ANUAL_TXT[m] || {}) : MODOS[m];
  const remap = (x, ep) => ep === "anual" && SOLO_NAVIDAD[x.modo] ? __spreadProps(__spreadValues({}, x), { modo: SOLO_NAVIDAD[x.modo] }) : x;
  let ANUAL_N = null;
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const OFF = -5 * 36e5;
  const p2 = (n) => String(n).padStart(2, "0");
  function lima(ms = Date.now()) {
    const d = new Date(ms + OFF);
    return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes(), sec: d.getUTCSeconds() };
  }
  function limaAt(ms, min, addDays = 0) {
    const L = lima(ms);
    return Date.UTC(L.y, L.mo - 1, L.d + addDays, 0, min) - OFF;
  }
  const toMin = (h) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(h || "").trim());
    return m ? Math.min(1439, +m[1] * 60 + +m[2]) : -1;
  };
  function clean(list) {
    return (Array.isArray(list) ? list : []).map((x) => ({ h: String((x == null ? void 0 : x.h) || ""), modo: String((x == null ? void 0 : x.modo) || ""), titulo: String((x == null ? void 0 : x.titulo) || "").slice(0, 80) })).filter((x) => toMin(x.h) >= 0 && MODOS[x.modo]).sort((a, c) => toMin(a.h) - toMin(c.h));
  }
  function normalize(p) {
    const src = p && typeof p === "object" && Array.isArray(p.semana) && p.semana.length ? p : PARRILLA_BASE;
    const out = { v: 1, epoca: src.epoca === "navidad" || src.epoca === "anual" ? src.epoca : "", semana: clean(src.semana), sabado: clean(src.sabado), domingo: clean(src.domingo), temporadas: [], fechas: {} };
    if (!out.semana.length) out.semana = clean(PARRILLA_BASE.semana);
    const temps = Array.isArray(src.temporadas) ? src.temporadas : PARRILLA_BASE.temporadas;
    for (const t of temps) {
      const bl = clean(t == null ? void 0 : t.bloques), d = String((t == null ? void 0 : t.desde) || ""), h = String((t == null ? void 0 : t.hasta) || "");
      if (validMD(d) && validMD(h) && bl.length) out.temporadas.push({ id: String(t.id || "").slice(0, 40), nombre: String(t.nombre || "Temporada especial").slice(0, 60), desde: d, hasta: h, tipo: t.tipo === "estelar" ? "estelar" : "dia", bloques: bl });
    }
    for (const [k, v] of Object.entries(src.fechas || {})) if (validMD(k)) {
      const c = clean(v);
      if (k === "12-24") {
        for (const x of c) if (x.modo === "regalos" && (toMin(x.h) === 265 || toMin(x.h) === 270)) x.h = "04:00";
      }
      if (c.length) out.fechas[k] = c;
    }
    return out;
  }
  function validMD(s) {
    const m = /^(\d{2})-(\d{2})$/.exec(String(s || ""));
    if (!m) return false;
    const mo = +m[1], d = +m[2];
    return mo >= 1 && mo <= 12 && d >= 1 && d <= [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
  }
  const inSeason = (t, k) => t.desde <= t.hasta ? k >= t.desde && k <= t.hasta : k >= t.desde || k <= t.hasta;
  function seasonOf(p, ms) {
    const L = lima(ms), k = `${p2(L.mo)}-${p2(L.d)}`;
    return p.temporadas.find((t) => inSeason(t, k)) || null;
  }
  const E0 = 18 * 60, E1 = 22 * 60;
  function mergeEstelar(base, t) {
    const keep = base.filter((x) => {
      const m = toMin(x.h);
      return m < E0 || m >= E1;
    });
    const ins = t.bloques.filter((x) => {
      const m = toMin(x.h);
      return m >= E0 && m < E1;
    }).map((x) => __spreadProps(__spreadValues({}, x), { temp: t.nombre }));
    let at22 = null;
    for (const x of base) if (toMin(x.h) <= E1) at22 = x;
    const out = [...keep, ...ins];
    if (at22 && !keep.some((x) => toMin(x.h) === E1)) out.push(__spreadProps(__spreadValues({}, at22), { h: "22:00" }));
    return out.sort((a, c) => toMin(a.h) - toMin(c.h));
  }
  function dayList(p, ms) {
    const ep = epoca(p, ms);
    if (ep === "anual") {
      if (!ANUAL_N) ANUAL_N = normalize(__spreadProps(__spreadValues({}, PARRILLA_ANUAL), { semana: PARRILLA_ANUAL.semana }));
      return dayList0(ANUAL_N, ms).map((x) => remap(x, ep));
    }
    return dayList0(p, ms);
  }
  function dayList0(p, ms) {
    const L = lima(ms), k = `${p2(L.mo)}-${p2(L.d)}`;
    if (p.fechas[k]) return p.fechas[k];
    const base = L.dow === 6 && p.sabado.length ? p.sabado : L.dow === 0 && p.domingo.length ? p.domingo : p.semana;
    const t = seasonOf(p, ms);
    if (!t) return base;
    return t.tipo === "estelar" ? mergeEstelar(base, t) : t.bloques.map((x) => __spreadProps(__spreadValues({}, x), { temp: t.nombre }));
  }
  const deco = (x, startMs, endMs, p) => {
    const M = modoInfo(x.modo, epoca(p, startMs + 1e3));
    return __spreadProps(__spreadValues({}, x), { e: M.e, nombre: M.t, d: M.d || "", titulo: x.titulo || M.t, temp: x.temp || "", start: startMs, end: endMs });
  };
  function resolve(prog, ms = Date.now()) {
    const p = prog && prog.__ok ? prog : normalize(prog);
    const today = dayList(p, ms), L = lima(ms);
    let i = -1;
    for (let k = 0; k < today.length; k++) if (toMin(today[k].h) <= L.min) i = k;
    let cur, curStart;
    if (i >= 0) {
      cur = today[i];
      curStart = limaAt(ms, toMin(cur.h));
    } else {
      const y = dayList(p, ms - 864e5);
      cur = y[y.length - 1] || today[0];
      curStart = limaAt(ms, toMin(cur.h), -1);
    }
    const upcoming = [];
    for (let day = 0; day < 3 && upcoming.length < 6; day++) {
      const list = day === 0 ? today : dayList(p, limaAt(ms, 0, day) + 36e5);
      for (const x of list) {
        const st = limaAt(ms, toMin(x.h), day);
        if (st > ms) upcoming.push({ x, st });
      }
    }
    let nxt = upcoming.find((u) => u.x.modo !== cur.modo || u.x.titulo !== cur.titulo) || upcoming[0];
    const end = nxt ? nxt.st : curStart + 864e5;
    const later = [];
    let last = cur;
    for (const u of upcoming) {
      if (u.x.modo === last.modo && u.x.titulo === last.titulo) continue;
      later.push(u);
      last = u.x;
      if (later.length >= 4) break;
    }
    const out = later.map((u, j) => {
      var _a;
      return deco(u.x, u.st, ((_a = later[j + 1]) == null ? void 0 : _a.st) || u.st + 36e5, p);
    });
    return { now: deco(cur, curStart, end, p), next: out[0] || null, later: out, epoca: epoca(p, ms) };
  }
  function override(row, ms = Date.now()) {
    let m = String((row == null ? void 0 : row.forzado_modo) || "");
    const h = (row == null ? void 0 : row.forzado_hasta) ? Date.parse(row.forzado_hasta) : 0;
    if (!MODOS[m] || !(h > ms)) return null;
    const ep = epoca(row == null ? void 0 : row.programa, ms);
    if (ep === "anual" && SOLO_NAVIDAD[m]) m = SOLO_NAVIDAD[m];
    const M = modoInfo(m, ep);
    return { modo: m, arg: String(row.forzado_arg || ""), titulo: String(row.forzado_titulo || "") || M.t, e: M.e, nombre: M.t, d: M.d || "", end: h };
  }
  const hhmm = (ms) => {
    const L = lima(ms);
    return `${p2(Math.floor(L.min / 60))}:${p2(L.min % 60)}`;
  };
  const ampm = (ms) => {
    const L = lima(ms), h = Math.floor(L.min / 60), m = L.min % 60;
    return `${h % 12 || 12}:${p2(m)} ${h < 12 ? "am" : "pm"}`;
  };
  window.ALDEA_PROGRAMA = { epoca: (p, ms = Date.now()) => epoca(p, ms), esNavidad: (p, ms = Date.now()) => epoca(p, ms) === "navidad", modo: (m, ms = Date.now(), p) => modoInfo(m, epoca(p, ms)), NAVIDAD, SOLO_NAVIDAD, PARRILLA_ANUAL, MODOS, PARRILLA_BASE, DIAS, lima, limaAt, toMin, validMD, inSeason, seasonOf: (p, ms = Date.now()) => seasonOf(p && p.__ok ? p : normalize(p), ms), normalize: (p) => __spreadProps(__spreadValues({}, normalize(p)), { __ok: true }), resolve, override, hhmm, ampm, dayList: (p, ms) => dayList(p && p.__ok ? p : normalize(p), ms) };
})();
