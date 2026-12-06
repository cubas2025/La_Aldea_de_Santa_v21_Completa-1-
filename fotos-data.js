/* En vivo «📷 Fotos» (independiente de la Lista de los buenos y de «Nombres»).
   Cada foto que envías desde /admin entra con una plantilla de pantalla verde:
   Santa dice «Quién acaba de ingresar es…» + el nombre con su voz grabada + «¡Felicidades! …», y la foto aparece en el verde
   justo cuando Santa dice el nombre. Entre foto y foto se ven los vuelos en trineo. */
window.ALDEA_FOTOS = {
  // Frase de Santa partida en dos: antes y después del nombre (videos/santa felicita a los niños de la lista de los buenos.mp3).
  frase1: 'assets/fotos-vivo/frase-1.mp3',          // niño: «¿Quién acaba de ingresar es…?»
  frase2: 'assets/fotos-vivo/frase-2.mp3',          // niño: «¡Felicidades! Ya eres un niño de nuestra lista de los buenos.»
  frase1Nina: 'assets/fotos-vivo/frase-1-nina.mp3', // niña: «¿Quién acaba de ingresar es…?»
  frase2Nina: 'assets/fotos-vivo/frase-2-nina.mp3', // niña: «¡Felicidades! Ya eres una niña de nuestra lista de los buenos.»
  // Antes de cada foto, Estelvia (la guardiana que narra) anuncia y da pase a Santa. Si grabas este aviso, pon su archivo en avisoAudio.
  avisoTexto: '¡Hemos recibido un nuevo nombre! Le doy pase a Santa Claus para la bienvenida.',
  avisoAudio: '',
  // Invitación de Santa («¿Quieres saber si tu nombre ya está en mi lista…? Este domingo 29 a las 6 de la tarde, hora de Perú…»):
  // suena cada 6 minutos entre frase y frase, solo hasta la hora del evento (invitaHasta). Para otro evento, cambia el audio y la fecha.
  invita: 'assets/fotos-vivo/santa-invita.mp3',
  invitaCada: 360000,
  invitaHasta: '2026-11-29T18:00:00-05:00',
  // Meta del día: barra «⭐ 12 de 100 niños hoy». Al llegar, Estelvia lo celebra y la meta sube otros 100.
  metaDia: 100,
  // Muro de los niños buenos de hoy: cada 10 minutos (si hay al menos 4 fotos), un mosaico con las fotos del día.
  muroCada: 600000,
  // Racha de bienvenidas: si llegan 3 fotos en menos de 6 minutos, Estelvia lo celebra con lluvia dorada.
  rachaFotos: 3, rachaMinutos: 6,
  // Plantillas de pantalla verde. Vertical: solo las verticales. Horizontal: las horizontales a pantalla completa
  // y las verticales al centro con los paneles de la aldea a los lados.
  vertical: ['portal-vertical', 'portal2-vertical', 'navidad-vertical', 'navidad-santa-vertical', 'holograma-vertical'],
  horizontal: ['puerta-horizontal', 'cuadro-horizontal', 'portal-vertical', 'portal2-vertical', 'navidad-vertical', 'navidad-santa-vertical', 'holograma-vertical'],
  // Entre foto y foto (sin pantalla verde): vuelos en trineo y Santa con los renos.
  // (son los mismos archivos que usa el en vivo de Nochebuena, para no duplicarlos)
  vuelos: ['assets/en-vivo/nochebuena/vuelo-26-v.mp4', 'assets/en-vivo/nochebuena/vuelo-27-v.mp4', 'assets/en-vivo/nochebuena/vuelo-28-v.mp4', 'assets/en-vivo/nochebuena/vuelo-29-v.mp4', 'assets/en-vivo/nochebuena/vuelo-30-v.mp4'],
  // Letreros que pasan mientras vuela el trineo (sin voz, para no tapar la música).
  letreros: [
    '📷 Envía tu foto y Santa te recibirá en la Lista de los buenos',
    '🛷 El trineo de Santa está recogiendo las fotos de los niños buenos',
    '⭐ Cada foto que llega abre la pantalla mágica de Santa',
    '💛 Comparte La aldea de Santa con tus amigos y familiares y juntos seamos más.',
    '🦌 Los renos vuelan sobre ríos, desiertos y cañones para llegar a tu casa',
    '💌 Pide a mamá o papá que envíe tu foto con tu nombre',
    '🎄 ¡Bienvenidos a las Fotos en vivo de La aldea de Santa!',
    '✨ Santa dice tu nombre con su propia voz cuando aparece tu foto',
    '🌎 Saludos a todas las familias que nos acompañan desde cualquier país',
    '🤝 ¡Comparte La aldea de Santa con tus amigos y familiares y juntos seamos más!',
    '🎄 Genios de la Aldea: comparte La aldea de Santa con tus amigos y familiares y juntos seamos más.',
    '🔔 ¿Quién será el próximo en ingresar a la Lista de los buenos?'
  ]
};
