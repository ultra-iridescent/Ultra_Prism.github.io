# Analyse statique du moteur : pour chaque action, quels reglages du panneau elle lit vraiment
import re, io, json, sys

SRC = r"C:\Users\GSeveN\Desktop\Violet Cypher\1 - Plugin After Effects\VioletCypher.jsx"
s = io.open(SRC, encoding="utf-8").read()

def skip_str(s, i):
    q = s[i]; i += 1
    while i < len(s):
        if s[i] == "\\": i += 2; continue
        if s[i] == q: return i + 1
        if s[i] == "\n" and q != "`": return i + 1
        i += 1
    return i

def is_regex_start(s, i):
    j = i - 1
    while j >= 0 and s[j] in " \t": j -= 1
    if j < 0: return True
    if s[j] in "(,=:[!&|?{};+-*%<>~^\n": return True
    w = re.search(r"(return|typeof|case|in|of)\s*$", s[max(0, j - 8):j + 1])
    return bool(w)

def skip_regex(s, i):
    i += 1; cls = False
    while i < len(s):
        c = s[i]
        if c == "\\": i += 2; continue
        if c == "[": cls = True
        elif c == "]": cls = False
        elif c == "/" and not cls:
            i += 1
            while i < len(s) and s[i].isalpha(): i += 1
            return i
        elif c == "\n": return i
        i += 1
    return i

def match(s, i, o="{", c="}"):
    """i = index of opening char; returns index after the matching close."""
    d = 0
    while i < len(s):
        ch = s[i]
        if ch in "\"'": i = skip_str(s, i); continue
        if ch == "/" and s[i + 1:i + 2] == "/": i = s.find("\n", i); i = len(s) if i < 0 else i; continue
        if ch == "/" and s[i + 1:i + 2] == "*": i = s.find("*/", i) + 2; continue
        if ch == "/" and is_regex_start(s, i): i = skip_regex(s, i); continue
        if ch == o: d += 1
        elif ch == c:
            d -= 1
            if d == 0: return i + 1
        i += 1
    return i

def strip_strings(b):
    out = []; i = 0
    while i < len(b):
        ch = b[i]
        if ch in "\"'": j = skip_str(b, i); out.append('""'); i = j; continue
        if ch == "/" and b[i + 1:i + 2] == "/": j = b.find("\n", i); j = len(b) if j < 0 else j; i = j; continue
        if ch == "/" and b[i + 1:i + 2] == "*": i = b.find("*/", i) + 2; continue
        if ch == "/" and is_regex_start(b, i): i = skip_regex(b, i); out.append("/r/"); continue
        out.append(ch); i += 1
    return "".join(out)

FN = {}   # nom -> (params, body)
for m in re.finditer(r"function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*\{", s):
    st = m.end() - 1; en = match(s, st)
    FN.setdefault(m.group(1), ([x.strip() for x in m.group(2).split(",") if x.strip()], strip_strings(s[st:en])))
for m in re.finditer(r"(?:var\s+|\b)([A-Za-z_$][\w$]*)\s*=\s*function\s*\(([^)]*)\)\s*\{", s):
    st = m.end() - 1; en = match(s, st)
    FN.setdefault(m.group(1), ([x.strip() for x in m.group(2).split(",") if x.strip()], strip_strings(s[st:en])))

# actions du bloc A = { ... } et A.x = function
ACT = {}
a0 = s.index("var A = {", 7000 * 40 if len(s) > 280000 else 0) if False else s.index("        var A = {")
aend = match(s, s.index("{", a0))
blk = s[a0:aend]
for m in re.finditer(r"\n\s*([A-Za-z_$][\w$]*)\s*:\s*function\s*\(([^)]*)\)\s*\{", blk):
    st = a0 + m.end() - 1; en = match(s, st)
    ACT[m.group(1)] = ([x.strip() for x in m.group(2).split(",") if x.strip()], strip_strings(s[st:en]))
for m in re.finditer(r"\bA\.([A-Za-z_$][\w$]*)\s*=\s*function\s*\(([^)]*)\)\s*\{", s):
    st = m.end() - 1; en = match(s, st)
    ACT[m.group(1)] = ([x.strip() for x in m.group(2).split(",") if x.strip()], strip_strings(s[st:en]))
for m in re.finditer(r"\bA\.([A-Za-z_$][\w$]*)\s*=\s*A\.([A-Za-z_$][\w$]*)\s*;", s):
    ACT[m.group(1)] = ACT.get(m.group(2))

# registre V2
v0 = s.index("    var V2 = [")
vend = match(s, s.index("[", v0), "[", "]")
V2 = {}; TIP = {}
i = s.index("[", v0) + 1
while i < vend:
    j = s.find("[", i)
    if j < 0 or j >= vend: break
    k = match(s, j, "[", "]")
    e = s[j:k]
    mk = re.match(r'\[\s*"([^"]+)"\s*,\s*"((?:[^"\\]|\\.)*)"\s*,\s*(\d+)\s*,\s*', e)
    if mk:
        rest = e[mk.end():]
        if rest.startswith("function"):
            b = rest.index("{"); be = match(rest, b)
            pm = re.match(r"function\s*\(([^)]*)\)", rest)
            V2[mk.group(1)] = ([x.strip() for x in pm.group(1).split(",") if x.strip()], strip_strings(rest[b:be]))
            rest2 = rest[be:]
        else:
            nm = re.match(r"([A-Za-z_$][\w$]*)", rest).group(1)
            V2[mk.group(1)] = ("@" + nm, None)
            rest2 = rest[len(nm):]
        mt = re.match(r'\s*,\s*"((?:[^"\\]|\\.)*)"', rest2)
        if mt: TIP[mk.group(1)] = mt.group(1).encode().decode("unicode_escape") if "\\u" in mt.group(1) else mt.group(1)
    i = k

def split_args(t):
    out, d, cur = [], 0, ""
    for ch in t:
        if ch in "([{": d += 1
        elif ch in ")]}": d -= 1
        if ch == "," and d == 0: out.append(cur.strip()); cur = ""
        else: cur += ch
    if cur.strip(): out.append(cur.strip())
    return out

CALL = re.compile(r"(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(")
ACALL = re.compile(r"\bA\.([A-Za-z_$][\w$]*)\s*\(")

def feats(params, body, roles, seen, depth=0):
    """roles : {nom_param: 'p'|'o'|'P'} ; renvoie set de reglages lus"""
    out = set()
    key = (id(body), tuple(sorted(roles.items())))
    if key in seen or depth > 12: return out
    seen.add(key)
    for nm, r in roles.items():
        for m in re.finditer(r"\b" + re.escape(nm) + r"\.([A-Za-z_$][\w$]*)", body):
            out.add(r + "." + m.group(1))
        if r == "p" and re.search(r"\b(L1|lines)\(\s*" + re.escape(nm) + r"\b", body): out.add("p.text")
        if r == "p" and re.search(r"\bPALp\(\s*" + re.escape(nm) + r"\s*\)", body): pass
    def follow(name, argstr, isA=False):
        tgt = ACT.get(name) if isA else FN.get(name)
        if not tgt or not tgt[1]: return
        ps, b = tgt
        args = split_args(argstr); nr = {}
        for ai, a in enumerate(args):
            if ai >= len(ps): break
            if a in roles: nr[ps[ai]] = roles[a]
            elif re.match(r"PALp\(\s*(\w+)\s*\)$", a) and roles.get(re.match(r"PALp\(\s*(\w+)", a).group(1)) == "p": nr[ps[ai]] = "P"
            elif re.match(r"\{\s*L\s*:\s*L1\(\s*(\w+)\s*\)", a):
                pn = re.match(r"\{\s*L\s*:\s*L1\(\s*(\w+)", a).group(1)
                if roles.get(pn) == "p":
                    nr[ps[ai]] = "o"
                    for fld in re.findall(r"(\w+)\s*:\s*" + pn + r"\.(\w+)", a): out.add("p." + fld[1])
        if nr: out.update(feats(ps, b, nr, seen, depth + 1))
    for m in CALL.finditer(body):
        st = m.end() - 1; en = match(body, st, "(", ")")
        follow(m.group(1), body[st + 1:en - 1])
    for m in ACALL.finditer(body):
        st = m.end() - 1; en = match(body, st, "(", ")")
        follow(m.group(1), body[st + 1:en - 1], True)
    return out

def closure(body, seen):
    if body in seen: return seen
    seen.add(body)
    for m in CALL.finditer(body):
        t = FN.get(m.group(1))
        if t and t[1]: closure(t[1], seen)
    for m in ACALL.finditer(body):
        t = ACT.get(m.group(1))
        if t and t[1]: closure(t[1], seen)
    return seen

def v2fn(key):
    t = V2[key]
    if isinstance(t[0], str) and t[0].startswith("@"):
        return FN.get(t[0][1:])
    return t

MAP = {"o.L": "text", "o.dur": "dur", "o.tdur": "tdur", "p.text": "text", "p.lines": "text", "p.dur": "dur", "p.tdur": "tdur",
       "P.c1": "c1", "P.c2": "c2", "P.acc": "acc", "p.c1": "c1", "p.c2": "c2", "p.acc": "acc", "p.speakers": "speakers"}
UI = set("style anim ypct wps keys dir tdir flashkind kind wtitle gridstyle corner arrowstyle shift chatgap chatwrap bubble badge type".split())

def meta_for(action):
    if action.startswith("v2_") and action[3:] in V2:
        t = v2fn(action[3:])
        if not t: return None
        ps, b = t
        roles = {}
        if len(ps) > 1: roles[ps[1]] = "P"
        if len(ps) > 2: roles[ps[2]] = "o"
        raw = feats(ps, b, roles, set())
    elif action in ACT and ACT[action]:
        ps, b = ACT[action]
        raw = feats(ps, b, {ps[0]: "p"} if ps else {}, set())
    else:
        return None
    f = set()
    for r in raw:
        if r in MAP: f.add(MAP[r])
        elif r.startswith("p.") and r[2:] in UI: f.add(r[2:])
        elif r.startswith("p.") and r[2:].startswith("sp"): f.add("speakers")
    cl = closure(b, set())
    big = "\n".join(cl)
    if re.search(r"\b(pickFont|mkText|vcFonts)\(", big) or "addText" in big: f.add("font")
    ask = bool(re.search(r"\b(vcAsk|vcItemsDialog)\(", big))
    sel = "o.sel" in raw or bool(re.search(r"\b(eachH|selH)\(", b))
    return {"f": sorted(f), "ask": ask, "sel": sel}

# sfxKey
kinds = set(re.findall(r'(\w+)\s*:\s*"(?:pop|titre|whoosh|glitch|bip)"', s[s.index("var SFX_KIND = {"):s.index("};", s.index("var SFX_KIND = {"))]))
def sfx(name):
    if re.match(r"^v2_tx_(glitchvideo|encre)", name): return False
    if re.match(r"^v2_tx_", name) or re.match(r"^censure", name): return True
    k = re.sub(r"^v2_(sk|tr|doc|ap|se|te|tf|vi)_", "", name)
    return k in kinds

if __name__ == "__main__":
    acts = json.load(io.open(sys.argv[1], encoding="utf-8"))
    out = {}; miss = []
    for a in acts:
        m = meta_for(a)
        if m is None: miss.append(a); continue
        tip = TIP.get(a[3:], "") if a.startswith("v2_") else ""
        out[a] = [" ".join(m["f"]), (1 if m["ask"] else 0) + (2 if sfx(a) else 0), tip]
    io.open(sys.argv[2], "w", encoding="utf-8").write(json.dumps(out, ensure_ascii=False))
    print(len(out), "analyses ;", len(miss), "manquants :", miss[:40])
