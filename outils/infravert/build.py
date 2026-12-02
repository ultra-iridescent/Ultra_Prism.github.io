# Infra-Vert : genere pour chaque look un LUT .cube (Premiere / After Effects / Photoshop), un preset .xmp (Lightroom / Camera Raw),
# un apercu PNG et les donnees du panneau. Le LUT reproduit la couleur (balance, tons, courbe, TSL, etalonnage, dehaze) ;
# texture, clarte, grain et vignette sont des effets d'image : ils sont dans le .xmp et appliques a part par le panneau.
import os, sys, json, uuid, base64, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from looks import L

OUT = os.path.join(os.path.dirname(__file__), 'out')
for d in ['cube', 'xmp', 'previews']: os.makedirs(os.path.join(OUT, d), exist_ok=True)
BANDS = [('red', 0), ('orange', 30), ('yellow', 60), ('green', 120), ('aqua', 180), ('blue', 225), ('purple', 270), ('magenta', 315)]

def s2l(x): return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
def l2s(x): x = np.clip(x, 0, None); return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
def rgb2hsv(c):
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    mx = c.max(-1); mn = c.min(-1); d = mx - mn
    h = np.zeros_like(mx)
    m = d > 1e-6
    rr = m & (mx == r); gg = m & (mx == g) & ~rr; bb = m & ~rr & ~gg
    h[rr] = ((g - b)[rr] / d[rr]) % 6; h[gg] = (b - r)[gg] / d[gg] + 2; h[bb] = (r - g)[bb] / d[bb] + 4
    h = h * 60.0
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    return h, s, mx
def hsv2rgb(h, s, v):
    h = (h % 360) / 60.0; i = np.floor(h).astype(int) % 6; f = h - np.floor(h)
    p = v * (1 - s); q = v * (1 - s * f); t = v * (1 - s * (1 - f))
    out = np.stack([np.choose(i, [v, q, p, p, t, v]), np.choose(i, [t, v, v, q, p, p]), np.choose(i, [p, p, t, v, v, q])], -1)
    return out
def hue_rgb(hdeg):   # couleur pure (pour l'etalonnage), normalisee luminance 0
    c = hsv2rgb(np.array(hdeg, float), np.array(1.0), np.array(1.0))
    return c - c.mean()
def bell(x, c, w): return np.exp(-((x - c) / w) ** 2)
def pchip(xs, ys, x):
    xs = np.array(xs, float); ys = np.array(ys, float)
    h = np.diff(xs); dl = np.diff(ys) / h
    m = np.zeros_like(ys)
    for k in range(1, len(xs) - 1):
        if dl[k - 1] * dl[k] > 0:
            w1 = 2 * h[k] + h[k - 1]; w2 = h[k] + 2 * h[k - 1]
            m[k] = (w1 + w2) / (w1 / dl[k - 1] + w2 / dl[k])
    m[0] = dl[0]; m[-1] = dl[-1]
    idx = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
    x0 = xs[idx]; hh = h[idx]; t = (x - x0) / hh
    y0 = ys[idx]; y1 = ys[idx + 1]; m0 = m[idx]; m1 = m[idx + 1]
    t2 = t * t; t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * hh * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * hh * m1

def grade(c, P):
    """c : tableau (...,3) sRGB 0-1 -> sRGB 0-1"""
    c = np.clip(c.astype(float), 0, 1)
    ev, con, hil, sha, whi, bla = P['b']
    temp, tint, vib, sat = P['wb']
    tex, cla, deh, vig, grain = P['fx']
    # balance des blancs relative (en lineaire)
    lin = s2l(c)
    lin = lin * np.array([1 + 0.0030 * temp, 1 - 0.0022 * tint, 1 - 0.0030 * temp])
    lin = lin * (2.0 ** ev)
    c = l2s(lin)
    # dehaze / clarte approximes en global (contraste + saturation)
    con2 = con + 0.45 * deh + 0.12 * cla
    sat2 = sat + 0.20 * deh
    # tons : contraste en S autour de 0.5, puis zones (ombres, hautes lumieres, blancs, noirs)
    x = c
    k = con2 / 100.0
    s_curve = x + k * 0.9 * (x - 0.5) * (1 - np.abs(2 * x - 1)) * 1.0 + k * 0.12 * (x - 0.5)
    x = s_curve
    x = x + (sha / 100.0) * 0.22 * bell(x, 0.25, 0.20) + (hil / 100.0) * 0.22 * bell(x, 0.75, 0.20)
    x = x + (whi / 100.0) * 0.10 * bell(x, 0.95, 0.12) + (bla / 100.0) * 0.08 * bell(x, 0.05, 0.10)
    x = x - 0.04 * (deh / 100.0) * (1 - x)
    c = np.clip(x, 0, 1)
    # courbe de points (RVB)
    if P['curve']:
        pts = sorted(P['curve'])
        c = np.clip(pchip([p[0] / 255 for p in pts], [p[1] / 255 for p in pts], c), 0, 1)
    for ci, ch in enumerate('rgb'):   # courbes par canal (looks extremes)
        pts = P.get('rgb', {}).get(ch)
        if pts:
            pts = sorted(pts); c[..., ci] = np.clip(pchip([p[0] / 255 for p in pts], [p[1] / 255 for p in pts], c[..., ci]), 0, 1)
    # TSL par bande
    h, s, v = rgb2hsv(c)
    dh = np.zeros_like(h); fs = np.ones_like(h); dl = np.zeros_like(h)
    for name, center in BANDS:
        if name not in P['hsl']: continue
        H, Sx, Lx = P['hsl'][name]
        d = np.abs(((h - center + 180) % 360) - 180)
        w = np.clip(1 - d / 38.0, 0, 1) ** 1.2
        dh += w * H * 0.30
        fs *= 1 + w * Sx / 100.0
        dl += w * Lx / 100.0
    h = h + dh
    s = np.clip(s * fs, 0, 1)
    v = np.clip(v * (1 + 0.35 * dl * np.clip(s * 1.6, 0, 1)), 0, 1)
    # vibrance + saturation
    s = np.clip(s + (vib / 100.0) * 0.6 * s * (1 - s) * 1.6, 0, 1)
    s = np.clip(s * (1 + sat2 / 100.0), 0, 1)
    c = hsv2rgb(h, s, v)
    # etalonnage (ombres / tons moyens / hautes lumieres / global)
    cg = P['cg']
    Y = (0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2])[..., None]
    bal = cg.get('ba', 0) / 100.0; blend = cg.get('bl', 50) / 100.0
    pw = 0.9 + 1.2 * (1 - blend)
    ws = np.clip(1 - Y - 0.25 * bal, 0, 1) ** pw
    wh = np.clip(Y - 0.25 * bal, 0, 1) ** pw
    wm = np.clip(1 - ws - wh, 0, 1) * 0.9
    for key, wgt in [('sh', ws), ('mi', wm), ('hi', wh), ('gl', np.ones_like(Y))]:
        if key not in cg: continue
        hh, ss, ll = cg[key]
        tintv = hue_rgb(hh) * (ss / 100.0) * 1.05
        c = c + wgt * tintv[None] * (1 if c.ndim == 2 else 1) + wgt * (ll / 100.0) * 0.18
    return np.clip(c, 0, 1)

def write_cube(path, P, title, n=33):
    g = np.linspace(0, 1, n)
    b, gg, r = np.meshgrid(g, g, g, indexing='ij')   # R varie le plus vite
    rgb = np.stack([r, gg, b], -1).reshape(-1, 3)
    out = grade(rgb, P)
    with open(path, 'w', newline='\n') as f:
        f.write('TITLE "%s"\n# Infra-Vert (GSeveN) - d\'apres %s\nLUT_3D_SIZE %d\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 1 1 1\n' % (title, P['src'], n))
        for p in out: f.write('%.6f %.6f %.6f\n' % tuple(p))
    return out

def write_xmp(path, P, title):
    ev, con, hil, sha, whi, bla = P['b']; temp, tint, vib, sat = P['wb']; tex, cla, deh, vig, grain = P['fx']
    sg = lambda v: ('+%s' % v) if v > 0 else str(v)
    a = {'crs:PresetType': 'Normal', 'crs:UUID': uuid.uuid5(uuid.NAMESPACE_DNS, 'infravert.' + title).hex.upper(), 'crs:SupportsAmount2': 'True', 'crs:SupportsAmount': 'True',
         'crs:SupportsColor': 'True', 'crs:SupportsMonochrome': 'True', 'crs:SupportsHighDynamicRange': 'True', 'crs:SupportsNormalDynamicRange': 'True',
         'crs:SupportsSceneReferred': 'True', 'crs:SupportsOutputReferred': 'True', 'crs:Version': '15.0', 'crs:ProcessVersion': '11.0',
         'crs:Exposure2012': ('%+.2f' % ev), 'crs:Contrast2012': sg(con), 'crs:Highlights2012': sg(hil), 'crs:Shadows2012': sg(sha), 'crs:Whites2012': sg(whi), 'crs:Blacks2012': sg(bla),
         'crs:IncrementalTemperature': sg(temp), 'crs:IncrementalTint': sg(tint), 'crs:Vibrance': sg(vib), 'crs:Saturation': sg(sat),
         'crs:Texture': sg(tex), 'crs:Clarity2012': sg(cla), 'crs:Dehaze': sg(deh), 'crs:PostCropVignetteAmount': sg(vig), 'crs:PostCropVignetteMidpoint': '50', 'crs:PostCropVignetteFeather': '50', 'crs:PostCropVignetteStyle': '1',
         'crs:GrainAmount': str(grain), 'crs:GrainSize': '25', 'crs:GrainFrequency': '50', 'crs:HasSettings': 'True'}
    for name, _ in BANDS:
        H, S_, Lm = P['hsl'].get(name, [0, 0, 0]); N = name.capitalize()
        a['crs:HueAdjustment' + N] = sg(H); a['crs:SaturationAdjustment' + N] = sg(S_); a['crs:LuminanceAdjustment' + N] = sg(Lm)
    cg = P['cg']
    for k, N in [('sh', 'Shadow'), ('mi', 'Midtone'), ('hi', 'Highlight'), ('gl', 'Global')]:
        hh, ss, ll = cg.get(k, [0, 0, 0])
        a['crs:ColorGrade%sHue' % N] = str(hh); a['crs:ColorGrade%sSat' % N] = str(ss); a['crs:ColorGrade%sLum' % N] = sg(ll)
    a['crs:ColorGradeBlending'] = str(cg.get('bl', 50)); a['crs:ColorGradeBalance'] = sg(cg.get('ba', 0))
    if P['curve'] or P.get('rgb'): a['crs:ToneCurveName2012'] = 'Custom'
    attrs = '\n    '.join('%s="%s"' % kv for kv in a.items())
    curve = ''
    if P['curve']:
        curve = '\n   <crs:ToneCurvePV2012>\n    <rdf:Seq>\n' + ''.join('     <rdf:li>%d, %d</rdf:li>\n' % p for p in sorted(P['curve'])) + '    </rdf:Seq>\n   </crs:ToneCurvePV2012>'
    for ch, N in [('r', 'Red'), ('g', 'Green'), ('b', 'Blue')]:
        pts = P.get('rgb', {}).get(ch)
        if pts: curve += '\n   <crs:ToneCurvePV2012%s>\n    <rdf:Seq>\n' % N + ''.join('     <rdf:li>%d, %d</rdf:li>\n' % p for p in sorted(pts)) + '    </rdf:Seq>\n   </crs:ToneCurvePV2012%s>' % N
    xml = '''<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Adobe XMP Core 7.0">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/"
    %s>
   <crs:Name>
    <rdf:Alt>
     <rdf:li xml:lang="x-default">IV - %s</rdf:li>
    </rdf:Alt>
   </crs:Name>
   <crs:Group>
    <rdf:Alt>
     <rdf:li xml:lang="x-default">Infra-Vert</rdf:li>
    </rdf:Alt>
   </crs:Group>%s
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
''' % (attrs, title.replace('&', '&amp;').replace('"', '&quot;'), curve)
    open(path, 'w', encoding='utf-8', newline='\n').write(xml)

def sample_image(W=480, H=270):
    """image d'essai sans droits : ciel, soleil, montagnes, herbe, peau, neon, gris"""
    y, x = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]
    img = np.zeros((H, W, 3))
    sky = np.stack([0.35 + 0.4 * y, 0.55 + 0.3 * y, 0.95 - 0.25 * y], -1)
    img[:] = sky
    sun = np.exp(-(((x - 0.78) * 1.8) ** 2 + ((y - 0.25) * 3.2) ** 2) * 18)[..., None]
    img = img * (1 - sun) + sun * np.array([1, 0.92, 0.7])
    mtn = y > 0.48 - 0.12 * np.abs(np.sin(x * 7.3)) - 0.05 * np.sin(x * 23)
    img[mtn] = (np.array([0.32, 0.36, 0.45]) * (0.8 + 0.3 * y[..., None]))[mtn]
    grass = y > 0.68 + 0.03 * np.sin(x * 11)
    img[grass] = np.stack([0.25 + 0.15 * x, 0.55 - 0.2 * y, 0.18 + 0 * x], -1)[grass]
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    d.ellipse([int(W * 0.08), int(H * 0.38), int(W * 0.28), int(H * 0.98)], fill=(214, 160, 128))      # peau
    d.ellipse([int(W * 0.11), int(H * 0.30), int(W * 0.25), int(H * 0.55)], fill=(232, 182, 150))
    d.rectangle([int(W * 0.36), int(H * 0.56), int(W * 0.44), int(H * 0.98)], fill=(200, 40, 50))       # rouge
    d.rectangle([int(W * 0.45), int(H * 0.62), int(W * 0.53), int(H * 0.98)], fill=(240, 190, 40))      # jaune
    d.rectangle([int(W * 0.54), int(H * 0.66), int(W * 0.62), int(H * 0.98)], fill=(40, 90, 200))       # bleu
    d.rectangle([int(W * 0.63), int(H * 0.70), int(W * 0.71), int(H * 0.98)], fill=(230, 60, 200))      # magenta neon
    for i in range(8): d.rectangle([int(W * (0.74 + i * 0.032)), int(H * 0.86), int(W * (0.77 + i * 0.032)), int(H * 0.98)], fill=(i * 36,) * 3)
    return im.filter(ImageFilter.GaussianBlur(0.6))

def preview(im, P):
    a = np.asarray(im).astype(float) / 255.0
    o = grade(a, P)
    H, W = o.shape[:2]
    vig = P['fx'][3]
    if vig:
        yy, xx = np.mgrid[0:H, 0:W]; r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2) / 1.414
        o = o * (1 + (vig / 100.0) * 0.8 * np.clip((r - 0.35) / 0.65, 0, 1) ** 2)[..., None]
    if P['fx'][4]:
        rng = np.random.default_rng(7); o = o + (rng.standard_normal(o.shape[:2]) * P['fx'][4] / 100.0 * 0.06)[..., None]
    return Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8))

def lut17_b64(P):
    g = np.linspace(0, 1, 17); b, gg, r = np.meshgrid(g, g, g, indexing='ij')
    out = grade(np.stack([r, gg, b], -1).reshape(-1, 3), P)
    return base64.b64encode((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()).decode()

if __name__ == '__main__':
    smp = sample_image(); smp.save(os.path.join(OUT, 'previews', '_original.png'))
    panel = []
    for key, P in L.items():
        safe = 'IV ' + P['name'].replace(':', '').replace('/', '-').replace("'", '')
        write_cube(os.path.join(OUT, 'cube', safe + '.cube'), P, 'IV ' + P['name'])
        write_xmp(os.path.join(OUT, 'xmp', safe + '.xmp'), P, P['name'])
        preview(smp, P).save(os.path.join(OUT, 'previews', key + '.png'))
        panel.append({'id': key, 'n': P['name'], 'src': P['src'], 'file': safe, 'b': P['b'], 'wb': P['wb'], 'fx': P['fx'], 'note': P['note'], 'lut': lut17_b64(P)})
    json.dump(panel, open(os.path.join(OUT, 'looks.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print(len(panel), 'looks generes')
