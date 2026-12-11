/* «🎁 Entrega de regalos»: desde cuándo lo puede ver el público. Lo usan la página #entrega-regalos
   (entrega-regalos.js) y el globo (entrega-de-regalos/index.html).
   Antes de esa fecha solo lo ve el creador (vista previa) y el en vivo cuando está programado o en «Transmitir ahora».
   Hora de Perú (UTC−5): 24 de diciembre de 2026, 00:00. Santa despega a las 4:30 am. */
(() => {
  const ABRE = Date.UTC(2026, 11, 24, 5, 0, 0);   // 24 dic 2026, 00:00 en Perú
  const DESPEGA = Date.UTC(2026, 11, 24, 9, 30, 0); // 24 dic 2026, 4:30 am en Perú
  window.ALDEA_REGALOS_FECHA = { ABRE, DESPEGA, abierto: (ms = Date.now()) => ms >= ABRE };
})();
