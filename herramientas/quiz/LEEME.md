# Banco de preguntas del quiz

`quiz-data.js` (en la carpeta de la página) se **arma** con este script. No lo edites a mano.

- `base-original.js`: copia del banco original de 10 000 preguntas (27/11/2026). No se publica.
- `nuevas/*.json`: preguntas escritas a mano, por temas. Cada fila:
  `["categoria","pregunta","respuesta correcta","incorrecta 1","incorrecta 2","explicación corta"]`
- `armar_quiz.ps1`: quita las plantillas repetitivas del banco original (comparaciones de animales, frutas,
  instrumentos, «qué animal pesa más», cuentas repetidas…), agrega las nuevas y descarta las de texto repetido.

## Agregar más preguntas
1. Crea un archivo nuevo en `nuevas/` (por ejemplo `20-peliculas-3.json`) con el formato de arriba.
   Cada pregunta debe tener un texto distinto y tres opciones distintas.
2. Desde la carpeta de la página, ejecuta:
   `powershell -ExecutionPolicy Bypass -File herramientas\quiz\armar_quiz.ps1`
3. Revisa el resumen (total y cantidad por tema) y sube los cambios con GitHub Desktop.

Categorías con nombre en pantalla (`CAT` en `yt-live.js`): peliculas, entretenimiento, literatura, mundo,
curiosidades, efemerides, extintas, razonamiento, biblia, historia, cultura, verbal, ciencias, geografia, etc.
Si usas una categoría nueva, agrégale su nombre en `CAT`.

En el en vivo, cada partida de 10 mezcla temas (normalmente 2 como máximo del mismo tema) y no se repite
ninguna pregunta hasta pasar por todas.
