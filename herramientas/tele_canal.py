import re,os,subprocess,hashlib,shutil
ES=os.environ['ESBUILD'];O='tele/canal';shutil.rmtree(O,ignore_errors=True);os.makedirs(O)
FUERA={'grabador.js','voz-estudio.js'}   # el estudio de grabación no hace falta en la tele
html=open('en-vivo-youtube.html',encoding='utf8').read()
def sale(n,datos):
    datos=datos.replace('\\p{Extended_Pictographic}','\\u{1F000}-\\u{1FAFF}\\u2600-\\u27BF')   # eso llegó en Chrome 71
    src=f'{O}/.{n}';open(src,'w',encoding='utf8').write(datos)
    r=subprocess.run([ES,src,'--target=chrome64','--minify-whitespace','--minify-syntax','--charset=utf8','--log-level=error'],capture_output=True,text=True)
    os.remove(src)
    if r.returncode:raise SystemExit(n+'\n'+r.stderr)
    open(f'{O}/{n}','w',encoding='utf8').write(r.stdout);return f"{O}/{n}?v={hashlib.sha1(r.stdout.encode()).hexdigest()[:8]}"
# Sin «gap» en flex (Chrome 84): se imita con márgenes, solo si el navegador no lo tiene (html.sg)
def sin_gap(css):
    extra=[]
    for m in re.finditer(r'([^{}]+)\{([^{}]*)\}',re.sub(r'/\*.*?\*/','',css,flags=re.S)):
        sel,c=m[1].strip(),m[2]
        g=re.search(r'(?:^|;)\s*gap:\s*([^;]+)',c)
        if not g or sel.startswith('@') or not re.search(r'display:\s*(inline-)?flex',c):continue
        col='column' in (re.search(r'flex-(?:direction|flow):([^;]+)',c) or [0,''])[1]
        v=g[1].replace('!important','').split();v=v[0] if col or len(v)==1 else v[1]
        extra.append(','.join(f'.sg {s.strip()}>*+*' for s in sel.split(','))+'{margin-'+('top' if col else 'left')+':'+v+'}')
    return css+'\n'+'\n'.join(extra)
for n in re.findall(r'<link rel="stylesheet" href="([\w-]+\.css)[^"]*">',html):
    c=sin_gap(open(n,encoding='utf8').read());c=re.sub(r"url\((['\"]?)(?!data:|https?:|#|%23)",r'url(\g<1>../../',c)
    html=re.sub(r'href="'+re.escape(n)+r'[^"]*"',lambda _:f'href="{sale(n,c)}"',html)
for n in re.findall(r'<script defer src="([\w/-]+\.js)[^"]*"></script>',html):
    t=re.escape(f'<script defer src="{n}')+r'[^"]*"></script>'
    if n in FUERA:html=re.sub(t,'',html);continue
    s=sale(n.replace('/','-'),open(n,encoding='utf8').read())
    html=re.sub(t,lambda _:f'<script defer src="{s}"></script>',html)
AYUDA=open('herramientas/tele_canal_ayuda.html',encoding='utf8').read()
html=html.replace('<head>','<head>\n<!-- ARCHIVO GENERADO por herramientas/tele_canal.sh: no lo edites -->\n'+AYUDA,1).replace('YouTube 16:9','Tele')
open('en-vivo-tele.html','w',encoding='utf8').write(html)
print(len(os.listdir(O)),'archivos')
