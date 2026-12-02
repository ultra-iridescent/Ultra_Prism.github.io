# Retire des effets du registre (moteur AE + panneau ScriptUI) et des cartes de l'extension. Les fonctions restent (anciens projets).
import os, re, json, sys
KEYS = ["ecrantitre", "emote_choc", "bulle_ronde", "bulle_cri", "bulle_pensee", "sequence", "alerte", "generique", "reaction", "lunettes", "publication", "stats", "trainee"]
F = r'C:\Users\GSeveN\Desktop\Violet Cypher\1 - Plugin After Effects\VioletCypher.jsx'
X = os.path.join(os.environ['APPDATA'], r'Adobe\CEP\extensions\VioletCypher\main.js')
s = open(F, encoding='utf-8').read().split('\n')
out = [l for l in s if not any(l.startswith('        ["%s", ' % k) for k in KEYS)]
print('moteur :', len(s) - len(out), 'lignes retirees')
open(F, 'w', encoding='utf-8', newline='\n').write('\n'.join(out))
m = open(X, encoding='utf-8').read()
lines = m.split('\n')
keep = [l for l in lines if not any(re.match(r'\s*\{ a: "v2_%s"' % k, l) for k in KEYS)]
print('extension :', len(lines) - len(keep), 'cartes retirees')
m = '\n'.join(keep)
i = m.index('  var GROUPS = ') + len('  var GROUPS = '); j = m.index(';\n', i)
G = json.loads(m[i:j])
G = [g for g in G if g['n'] != 'Bulle BD']
for g in G: g['items'] = [it for it in g['items'] if it[0].replace('v2_', '', 1) not in KEYS]
m = m[:i] + json.dumps(G, ensure_ascii=False) + m[j:]
open(X, 'w', encoding='utf-8', newline='\n').write(m)
print('groupes :', len(G))
