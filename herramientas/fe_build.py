#!/usr/bin/env python3
"""El Poder de la Fe · convierte fe/guiones/<id>.txt en:
   fe/<id>.json (en vivo), fe/descargas/<id>-guion.docx, -narracion.docx y -narracion.txt
   Uso: python3 herramientas/fe_build.py t1c01"""
import json, re, sys, os
from docx import Document
from docx.shared import Pt, RGBColor
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cid = sys.argv[1] if len(sys.argv) > 1 else 't1c01'
src = open(f'{R}/fe/guiones/{cid}.txt', encoding='utf-8').read()

meta, secs, cur, blk = {}, [], None, None
for line in src.split('\n'):
    line = line.rstrip()
    if line.startswith('## '):
        ts, tit = [x.strip() for x in line[3:].split('|', 1)]
        cur = {'ts': ts, 'titulo': tit, 'bloques': []}; secs.append(cur); blk = None
    elif line.startswith('@img:'):
        blk = {'img': line[5:].strip(), 'tono': 'oscuro', 'p': []}; cur['bloques'].append(blk)
    elif line.startswith('@tono:'):
        blk['tono'] = line[6:].strip()
    elif line.startswith('@'):
        k, v = line[1:].split(':', 1); meta[k.strip()] = v.strip()
    elif line.strip():
        if cur is None: continue
        if blk is None:
            blk = {'img': '', 'tono': 'oscuro', 'p': []}; cur['bloques'].append(blk)
        blk['p'].append(line.strip())

def words(t): return len(t.split())
WPM = 145  # ritmo pausado de narración: los tiempos de cada parte se calculan solos
acc = 0
for sec in secs:
    t = int(acc / WPM * 60) // 10 * 10; sec['ts'] = f"{t//60}:{t%60:02d}"
    acc += sum(words(p) for b in sec['bloques'] for p in b['p'])
nar = [p for s in secs for b in s['bloques'] for p in b['p']]
total_w = sum(words(p) for p in nar)
data = {'id': cid, **{k: meta[k] for k in ('serie','temporada','temporada_titulo','capitulo','titulo','pasaje','siguiente') if k in meta},
        'palabras': total_w, 'secciones': secs,
        'descargas': {'guion': f'fe/descargas/{cid}-guion.docx', 'narracion': f'fe/descargas/{cid}-narracion.docx', 'texto': f'fe/descargas/{cid}-narracion.txt'}}
os.makedirs(f'{R}/fe/descargas', exist_ok=True)
json.dump(data, open(f'{R}/fe/{cid}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

cap = f"{meta['serie']} · Temporada {meta['temporada']}: {meta['temporada_titulo']} · Capítulo {meta['capitulo']}: {meta['titulo']}"
def doc():
    d = Document(); st = d.styles['Normal']; st.font.name = 'Calibri'; st.font.size = Pt(12); return d
def gray(par, txt, it=True):
    r = par.add_run(txt); r.italic = it; r.font.color.rgb = RGBColor(0x80, 0x5a, 0x2e); return r

# Guion final
d = doc()
d.add_heading(f"Guion final: {meta['titulo']} · {meta['serie']}", 1)
d.add_paragraph(f"{cap} · {meta['pasaje']} · El Poder de la Fe · CUBAS TV")
d.add_heading('Antes de grabar', 2)
for x in meta['antes'].split('|'): d.add_paragraph(x.strip(), style='List Bullet')
d.add_heading('Títulos posibles', 2)
for x in meta['titulos_posibles'].split('|'): d.add_paragraph(x.strip(), style='List Number')
d.add_heading('Miniatura', 2); d.add_paragraph(meta['miniatura'])
d.add_heading('Descripción para YouTube', 2)
d.add_paragraph(f"{meta['titulo']} · {meta['serie']}, capítulo {meta['capitulo']}. ¿De dónde salió la luz del primer día, si el sol aparece en el cuarto? Recorremos {meta['pasaje']} palabra por palabra, lo comparamos con el relato babilónico de la creación y descubrimos un secreto que une la primera página de la Biblia con la última.")
for s in secs: d.add_paragraph(f"{s['ts']} {s['titulo']}")
d.add_paragraph('Suscríbete a El Poder de la Fe para seguir La Gran Historia, de Génesis a Apocalipsis.')
d.add_heading('Guion', 2)
for s in secs:
    d.add_heading(f"{s['ts']} {s['titulo']}", 3)
    for b in s['bloques']:
        if b['img']:
            p = d.add_paragraph(); r = p.add_run('Imagen: '); r.bold = True; gray(p, b['img'])
        for x in b['p']: d.add_paragraph(x)
d.add_heading('Fuentes', 2)
for k, t in (('fuentes_biblia','Biblia'),('fuentes_antiguas','Fuentes antiguas'),('fuentes_modernas','Estudios modernos')):
    d.add_heading(t, 3)
    for x in meta[k].split(' · '): d.add_paragraph(x.strip(), style='List Bullet')
d.save(f'{R}/fe/descargas/{cid}-guion.docx')

# Narración para voz (solo lo que se dice)
how = ['Este texto contiene solo lo que se dice en voz alta: puedes pegarlo tal cual en un programa de texto a voz o leerlo frente al micrófono.',
       'Los puntos suspensivos (…) son una pausa corta. Cada párrafo nuevo, una pausa más larga.',
       'Los números y las citas ya están escritos como se leen.',
       f'Duración estimada: unos {round(total_w/WPM)} minutos a ritmo pausado.']
d = doc(); d.add_heading(f"Narración para voz: {meta['titulo']}", 1); d.add_paragraph(cap)
d.add_heading('Cómo usar este texto', 2)
for x in how: d.add_paragraph(x, style='List Bullet')
txt = [f"NARRACIÓN PARA VOZ · {cap}", '']
for i, s in enumerate(secs):
    h = f"Parte {i} · {s['titulo']} ({s['ts']})"; d.add_heading(h, 2); txt += [h, '']
    for b in s['bloques']:
        for x in b['p']: d.add_paragraph(x); txt += [x, '']
d.save(f'{R}/fe/descargas/{cid}-narracion.docx')
open(f'{R}/fe/descargas/{cid}-narracion.txt', 'w', encoding='utf-8').write('\n'.join(txt))
print(cid, 'secciones', len(secs), 'bloques', sum(len(s['bloques']) for s in secs), 'párrafos', len(nar), 'palabras narradas', total_w, '≈', round(total_w/WPM,1), 'min', [x['ts'] for x in secs])
