import re, io, json
from analyze import FN, ACT, V2, v2fn, strip_strings, closure, s as SRC
# c7Keys(c, PROP, t0, [[f, v], ...], "ease") dans le code source brut (avec chaines)
def keylists(body):
    out = []
    for m in re.finditer(r'c7Keys\(c,\s*([^,]+(?:\([^)]*\))*[^,]*),\s*[^,]+,\s*\[(\[.*?\])\]\s*,\s*"(\w+)"\)', body):
        prop, lst, ease = m.group(1), m.group(2), m.group(3)
        fr = [int(x) for x in re.findall(r'\[\s*(\d+)\s*,', lst)]
        out.append((prop.strip()[:40], fr, ease, lst[:80]))
    return out
raw = {}
for name, (ps, b) in list(FN.items()):
    pass
# corps brut des fonctions
def rawbody(fname):
    m = re.search(r"function\s+" + re.escape(fname) + r"\s*\([^)]*\)\s*\{", SRC)
    if not m: return ""
    from analyze import match
    return SRC[m.start():match(SRC, m.end() - 1)]
rep = []
for key, t in V2.items():
    fn = t[0][1:] if isinstance(t[0], str) and t[0].startswith("@") else None
    body = rawbody(fn) if fn else ""
    kl = keylists(body)
    pop = body.count("POP(")
    spans = [max(f) - min(f) for _, f, _, _ in kl if len(f) > 1]
    rep.append((key, fn, len(kl), max(spans) if spans else 0, min(spans) if spans else 0, sorted(set(e for _, _, e, _ in kl)), pop))
json.dump(rep, open("audit.json", "w"))
import collections
print(len(rep))
long_ = [r for r in rep if r[3] > 45]
print("spans>45f:", len(long_)); print([(r[0], r[3]) for r in long_][:60])
lin = [r for r in rep if "lin" in r[5]]
print("lin:", [r[0] for r in lin][:60])
none = [r[0] for r in rep if r[2] == 0 and r[6] == 0]
print("sans cle c7Keys ni POP:", len(none))
