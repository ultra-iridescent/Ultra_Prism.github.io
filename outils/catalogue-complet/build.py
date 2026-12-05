# Construit les donnees du catalogue complet (tous les effets de tous les plugins) + copie des apercus.
import os, re, json, shutil, html
H = os.path.dirname(os.path.abspath(__file__))
A = os.environ['APPDATA']
X = os.path.join(A, r'Adobe\CEP\extensions\VioletCypher')
P = r'C:\Users\GSeveN\Desktop\Violet Cypher\6 - Depot GitHub\outils\panneaux'
out = os.path.join(H, 'page'); os.makedirs(os.path.join(out, 'img'), exist_ok=True)
main = open(os.path.join(X, 'main.js'), encoding='utf-8').read()
idx = open(os.path.join(X, 'index.html'), encoding='utf-8').read()
cats = [(k, html.unescape(re.sub(r'<.*', '', v)).strip()) for k, v in re.findall(r'data-cat="([a-z0-9]+)"><summary>([^<]*)', idx)]
catname = dict(cats)
i0 = main.index('  var FX = ['); i1 = main.index('\n  ];', i0)
items, imgs = [], set()
for m in re.finditer(r'\{ a: "([^"]+)", n: ("(?:[^"\\]|\\.)*"), c: "([a-z0-9]+)"([^}]*)\}', main[i0:i1]):
    a, n, c, rest = m.group(1), json.loads(m.group(2)), m.group(3), m.group(4)
    im = re.search(r'img: "([^"]+)"', rest); arg = re.search(r'arg: \{ type: "([^"]+)"', rest)
    key = 'vc:' + a + ((':' + arg.group(1)) if arg else '')
    it = {'k': key, 'n': n, 'p': 'Violet Cypher', 'g': catname.get(c, c)}
    if im:
        it['i'] = im.group(1); imgs.add(im.group(1))
    if c == 'briques':
        t = re.search(r'k: "brique [^"]*"', rest)
    items.append(it)
# origine des briques (aide du moteur)
eng = open(r'C:\Users\GSeveN\Desktop\Violet Cypher\1 - Plugin After Effects\VioletCypher.jsx', encoding='utf-8').read()
for k, orig in re.findall(r'\["(b_[a-z0-9]+)", ".*?", 14, \w+, ".*?\(morceau de : (.*?)\)"\]', eng):
    for it in items:
        if it['k'] == 'vc:v2_' + k: it['o'] = orig
seen = set(); uniq = []
for it in items:
    if it['k'] in seen: continue
    seen.add(it['k']); uniq.append(it)
items = uniq
# plugins Premiere / AE (data-*.js)
for f, nom in [('data-ultrajaune.js', 'UltraJaune'), ('data-infrarouge.js', 'Infra-Rouge'), ('data-ultrableu.js', 'Ultra Bleu'), ('data-infraorange.js', 'Infra-Orange')]:
    t = open(os.path.join(P, f), encoding='utf-8').read()
    pid = re.search(r'id: "([^"]+)"', t).group(1)
    for g in re.finditer(r'\{ t: "([^"]+)", fx: \[(.*?)\n    \]', t, re.S):
        for m in re.finditer(r'\{ id: "([^"]+)", n: "([^"]+)"[^\n]*?(?:info: "([^"]*)")?', g.group(2)):
            items.append({'k': pid + ':' + m.group(1), 'n': m.group(2), 'p': nom, 'g': g.group(1), 'd': m.group(3) or ''})
# Infra-Vert : looks + palette
lk = open(os.path.join(A, r'Adobe\CEP\extensions\InfraVert\looks.js'), encoding='utf-8').read()
looks = json.loads(lk[lk.index('['):lk.rindex(']') + 1])
for l in looks:
    items.append({'k': 'iv:' + l['id'], 'n': l['n'], 'p': 'Infra-Vert', 'g': 'Looks ' + l['src'], 'li': l['id']})
items.append({'k': 'iv:palette', 'n': 'Palette de couleurs (10 recettes, 60-30-10, ombres / lumières, test N&B)', 'p': 'Infra-Vert', 'g': 'Outils'})
# apercus
files = []
for im in sorted(imgs):
    for ext in ('jpg', 'webm'):
        s = os.path.join(X, 'img', 'fx', im + '.' + ext)
        if os.path.exists(s):
            shutil.copyfile(s, os.path.join(out, 'img', im + '.' + ext)); files.append('img/' + im + '.' + ext)
os.makedirs(os.path.join(out, 'lk'), exist_ok=True)
for l in looks:
    s = os.path.join(A, r'Adobe\CEP\extensions\InfraVert\img\looks', l['id'] + '.jpg')
    if os.path.exists(s): shutil.copyfile(s, os.path.join(out, 'lk', l['id'] + '.jpg')); files.append('lk/' + l['id'] + '.jpg')
json.dump(files, open(os.path.join(H, 'files.json'), 'w'))
data = json.dumps(items, ensure_ascii=False).replace('<', '\\u003c')
tpl = open(os.path.join(H, 'template.html'), encoding='utf-8').read()
open(os.path.join(out, 'catalogue-complet.html'), 'w', encoding='utf-8', newline='\n').write(tpl.replace('/*DATA*/[]', data))
from collections import Counter
print(len(items), 'effets', Counter(i['p'] for i in items), len(files), 'fichiers')
