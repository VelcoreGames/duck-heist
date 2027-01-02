# Convierte fuente.json en ../src/fuente.woff2: un pixel de letra = 100 unidades, 1rem = 8 pixeles.
import json, os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
d = os.path.dirname(os.path.abspath(__file__)); G = json.load(open(d + '/fuente.json')); U = 100
def contornos(cols):
    celdas = {(x, 8 - y) for x, v in enumerate(cols) for y in range(12) if v >> y & 1}; A = {}
    for x, y in celdas:  # bordes en el sentido del reloj; los que comparten dos celdas no se dibujan
        for (a, b, vec) in (((x, y), (x, y + 1), (x - 1, y)), ((x, y + 1), (x + 1, y + 1), (x, y + 1)), ((x + 1, y + 1), (x + 1, y), (x + 1, y)), ((x + 1, y), (x, y), (x, y - 1))):
            if vec not in celdas: A.setdefault(a, []).append(b)
    R = []
    while A:
        ini = p = next(iter(A)); t = [p]; dr = None
        while True:
            l = A[p]
            if len(l) > 1 and dr: l.sort(key=lambda q: (q[0] - p[0]) * dr[1] - (q[1] - p[1]) * dr[0], reverse=True)  # en las esquinas que se tocan, da vuelta hacia adentro
            q = l.pop(0)
            if not l: del A[p]
            dr = (q[0] - p[0], q[1] - p[1]); p = q
            if p == ini: break
            t.append(p)
        n = len(t); R.append([t[i] for i in range(n) if (t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]) != (t[(i + 1) % n][0] - t[i][0], t[(i + 1) % n][1] - t[i][1])])
    return R
nombres = ['.notdef']; cmap = {}; gl = {}; an = {}
def pon(n, cols):
    p = TTGlyphPen(None)
    for c in contornos(cols):
        p.moveTo((c[0][0] * U, c[0][1] * U)); [p.lineTo((x * U, y * U)) for x, y in c[1:]]; p.closePath()
    gl[n] = p.glyph(); an[n] = ((len(cols) + 1) * U, 0)
pon('.notdef', G['?'])
for ch, cols in G.items():
    n = f'u{ord(ch):04X}'; nombres.append(n); cmap[ord(ch)] = n; pon(n, cols)
f = FontBuilder(8 * U, isTTF=True); f.setupGlyphOrder(nombres); f.setupCharacterMap(cmap); f.setupGlyf(gl); f.setupHorizontalMetrics(an); f.setupHorizontalHeader(ascent=10 * U, descent=-2 * U)
f.setupNameTable({'familyName': 'Forja', 'styleName': 'Regular'}); f.setupOS2(sTypoAscender=10 * U, sTypoDescender=-2 * U, sTypoLineGap=0, usWinAscent=10 * U, usWinDescent=2 * U, sCapHeight=7 * U, sxHeight=5 * U); f.setupPost(); f.font.flavor = 'woff2'; f.save(d + '/../web/fuente.woff2'); print(os.path.getsize(d + '/../web/fuente.woff2'), 'bytes')
