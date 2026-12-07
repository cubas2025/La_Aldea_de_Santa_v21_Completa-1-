#!/usr/bin/env python3
"""Genera quiz-ninos-data.js a partir de datos/quiz-ninos/*.txt.
Formato de cada línea: pregunta|correcta|incorrecta|incorrecta|explicación  (las líneas con # son comentarios).
Revisa que no haya preguntas repetidas (ignorando tildes, mayúsculas y signos) entre todas las materias.
Uso: python3 herramientas/generar-quiz-ninos.py"""
import json, pathlib, re, sys, unicodedata
RAIZ = pathlib.Path(__file__).resolve().parent.parent
MATERIAS = {'mat': 'Matemática', 'cyt': 'Ciencia y Tecnología', 'arte': 'Arte y Cultura', 'rel': 'Religión',
            'com': 'Comunicación', 'ing': 'Inglés', 'ps': 'Personal Social',
            'rm': 'Razonamiento Matemático', 'rv': 'Razonamiento Verbal'}
clave = lambda t: re.sub(r'\W+', '', unicodedata.normalize('NFD', t.lower()))
preguntas, vistas, errores = [], {}, []
for cod in MATERIAS:
    f = RAIZ / 'datos' / 'quiz-ninos' / f'{cod}.txt'
    for n, linea in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
        if not linea.strip() or linea.startswith('#'):
            continue
        p = [x.strip() for x in linea.split('|')]
        if len(p) != 5 or not all(p):
            errores.append(f'{f.name}:{n} no tiene 5 partes'); continue
        if len({p[1], p[2], p[3]}) < 3:
            errores.append(f'{f.name}:{n} opciones repetidas')
        k = clave(p[0])
        if k in vistas:
            errores.append(f'{f.name}:{n} repetida con {vistas[k]}')
        vistas[k] = f'{f.name}:{n}'
        preguntas.append({'question': p[0], 'answer': p[1], 'wrong': [p[2], p[3]], 'explanation': p[4], 'category': cod})
if errores:
    sys.exit('\n'.join(errores))
salida = RAIZ / 'quiz-ninos-data.js'
salida.write_text('/* Quiz Niños: preguntas fáciles de primaria (generado por herramientas/generar-quiz-ninos.py; '
                  'edita datos/quiz-ninos/*.txt y vuelve a generarlo). */\n'
                  f'window.ALDEA_MATERIAS_NINOS={json.dumps(MATERIAS, ensure_ascii=False)};\n'
                  'window.ALDEA_QUIZ_NINOS=' + json.dumps(preguntas, ensure_ascii=False, separators=(',', ':')).replace('},{', '},\n{') + ';\n',
                  encoding='utf-8')
print(f'{len(preguntas)} preguntas → {salida.name}')
