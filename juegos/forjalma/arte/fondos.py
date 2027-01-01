"""Pinta los fondos esculpidos con los colores de cada zona y los deja en publico/: python3 fondos.py <carpeta de fondos.cjs> [zona...]"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
D = sys.argv[1]; AQ = os.path.dirname(os.path.abspath(__file__)); CF = json.load(open(AQ + '/fondos.json')); PAL = json.load(open(D + '/colores.json')); W, H = 800, 308; OU = os.environ.get('SALE', AQ + '/../publico')
def medida(h):
    global H, X, Y, BAY
    H = h; Y, X = np.mgrid[0:H, 0:W]; BAY = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]])[Y % 4, X % 4] / 16 - .47
medida(308); V4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
mez = lambda a, b, t: a + (b - a) * t
def rampa(P, n=9):
    P = np.array(P); t = np.linspace(0, len(P) - 1, n); i = np.minimum(t.astype(int), len(P) - 2); return P[i] + (P[i + 1] - P[i]) * (t - i)[:, None]
def de5(R): R = [rgb(c) for c in R]; N = rgb('#08060e'); return rampa([mez(R[4], N, .7), mez(R[4], N, .25), R[4], R[3], mez(R[2], R[3], .2), R[1], R[0], mez(R[0], rgb('#fff8e8'), .4)])
h7 = lambda s: rampa([rgb(c) for c in s.split()])
FIJO = {5: h7('#0c0808 #1e1412 #38241c #5a3a28 #80583a #a88058 #d4b080'), 6: h7('#06060c #10121c #20242e #383e4a #586270 #8894a0 #ccd4d4'), 7: h7('#a82818 #e85820 #ff8c28 #ffc048 #ffe888 #fffce0'), 9: h7('#16101a #352c36 #625560 #958878 #c4b898 #e8dcc0 #fffbe8'), 10: h7('#160c12 #3a1e18 #6c3c1c #a46824 #d49a3c #f4cc70 #fff6cc'), 15: h7('#1c2440 #34446c #54709c #80a0c4 #b0cce0 #dcecf4 #ffffff'),
    16: h7('#a06820 #e0a038 #ffd060 #fff0b0'), 17: h7('#802c28 #c05038 #f08850 #ffd0a0'), 18: h7('#1c4070 #3878b0 #70b8e0 #d0f4ff'), 19: h7('#245038 #488c50 #90c868 #e8f8b0')}
AGUA = dict(puerto='#08101c #142838 #28485c #48748a #78a4b0 #b0d0cc #f8f4dc', anegado='#04101a #0a2430 #12404c #20646c #409890 #80d4c0 #e0fff0'); FRIA = dict(anegado='#0c3040 #147070 #30b8a0 #90f4d0 #f0fff4', raices='#183c30 #287858 #58c080 #b0f4a0 #fcfff0', bosque='#3a1c1c #803430 #c05c40 #e8a070 #fff0d0', torre='#3040a0 #6080e8 #a0c8ff #f0f8ff #ffffff', umbria='#241c48 #483c88 #8070c8 #c8b8f8 #ffffff', santuario='#0c2458 #1c58a8 #40a8e0 #a0f0ff #ffffff', glaciar='#0c1c3c #1c4478 #3c7cb4 #74b4dc #b4e0f0 #f0fcff')
TELA = h7('#12060e #300c16 #581420 #882430 #b04038 #d87850')
def mv(m, dx, dy): return np.roll(np.roll(m, dx, 1), dy, 0)
def ruido(s, ex, ey, n=3):
    o = np.zeros((H, W)); a = 1; t = 0; r = np.random.RandomState(s)
    for _ in range(n):
        g = r.rand(int(H / ey) + 3, int(W / ex) + 3); o += a * np.asarray(Image.fromarray((g * 255).astype('u1')).resize((int((g.shape[1]) * ex), int(g.shape[0] * ey)), 3).crop((0, 0, W, H)), float) / 255; t += a; a *= .5; ex = max(2, ex / 2); ey = max(2, ey / 2)
    return o / t
def cielo(z, c):
    hz = c.get('hz', 132)
    S = [rgb(q) for q in c['cielo']]; n = c['n0']; t = np.clip(Y / hz, 0, 1) ** 1.15; q = np.clip(np.floor(t * (n - 1) + BAY * .55 + .5), 0, n - 1) / (n - 1) * 3; i = np.minimum(q.astype(int), 2); S = np.array(S); C = S[i] + (S[i + 1] - S[i]) * (q - i)[..., None]; s = c['e']
    if z in ('umbria', 'glaciar', 'pradera', 'santuario', 'cumbre'):
        r = np.random.RandomState(s)
        for _ in range(90): a, b = r.randint(W), int(r.rand() ** 1.6 * 110); C[b, a] = mez(C[b, a], rgb('#fff8e8'), .25 + .6 * r.rand())
    if c.get('luna'):
        d = np.hypot(X - 330, Y - 78); C[d < 60] = mez(C[d < 60], rgb('#8878b8'), .25); C[d < 46] = mez(C[d < 46], rgb('#a898d0'), .25); k = d < 27; v = ruido(9, 14, 12); q = np.clip(np.round((.95 - (np.hypot(X - 322, Y - 70) / 42) - .35 * (v > .55)) * 5) / 5, 0, 1)[..., None]; C[k] = (rgb('#8c7cb8') * (1 - q) + rgb('#fff4e4') * q)[k]
    if c.get('aur'):
        for k, (y0, col) in enumerate(((46, '#50e8b0'), (74, '#58b0f0'))):
            y = y0 + 16 * np.sin(X / 70 + k * 2) + 8 * np.sin(X / 27 + k); d = y - Y; a = np.where(d > 0, np.exp(-d / 34.), np.exp(d / 5.)) * (.45 + .55 * ruido(5 + k, 9, 400, 2)); a = np.round(np.clip(a, 0, 1) * 7 + BAY * .6) / 7 * .6; C = mez(C, rgb(col), np.clip(a, 0, 1)[..., None])
    if c.get('nub'):
        for k, (ex, ey, u, al) in enumerate(((120, 22, .52, .55), (70, 13, .58, .7))):
            v = ruido(s * 3 + k, ex, ey, 4); u2 = u - .05 * (Y / hz); m = v > u2; lo = np.clip(Y / hz, 0, 1)[..., None]; base = mez(S[0], S[2], .35) * (1 - lo) + S[2] * .8 * lo; ca = mez(S[3], rgb('#fff4e0'), .15); up = m & ~mv(v > u2, 0, 2); q = np.round(np.clip((v - u2) * 9, 0, 1) * 3 + BAY * .5) / 3; C = np.where(m[..., None], mez(C, base, al * (.6 + .4 * np.clip(q, 0, 1))[..., None]), C); gr = np.asarray(Image.fromarray((m * 255).astype('u1')).filter(ImageFilter.GaussianBlur(5)), float) / 255; up &= gr > .46; C = np.where(up[..., None], mez(C, ca, .20 if k else .30), C)
    if c.get('ray'):
        r = np.random.RandomState(3)
        for x0 in (150, 410, 690):
            x = x0; y = 0
            while y < 120:
                x2 = x + r.randint(-15, 16); y2 = y + r.randint(7, 17)
                for t in np.linspace(0, 1, 24):
                    a, b = int(x + (x2 - x) * t), int(y + (y2 - y) * t)
                    if 1 < a < W - 2 and b < H: C[b, a - 1:a + 2] = mez(C[b, a - 1:a + 2], rgb('#a8a8ff'), .5); C[b, a] = rgb('#fffcf0')
                x, y = x2, y2
    return C
def brillo(C, M, col, rs):
    i = Image.fromarray((np.clip(M, 0, 1) * 255).astype('u1')); g = sum(np.asarray(i.filter(ImageFilter.GaussianBlur(r)), float) / 255 * k for r, k in rs); g = np.clip(np.round(g * 12 + BAY * .55) / 12, 0, .8)[..., None]; return 255 - (255 - C) * (1 - g * rgb(col) / 255)
def pinta(z):
    c = CF[z]; medida(c.get('h', 308)); a = np.fromfile(f'{D}/{z}.raw', 'u1').reshape(3, H, W, 4)[:, ::-1] / 255.; hay = a[0, ..., 3] > .5; m = np.where(hay, (a[0, ..., 0] * 32).astype(int), 0); w1, w2 = a[0, ..., 1] * 2, a[0, ..., 2] * 2; mo = a[1, ..., 0] * 2; am, ri, Z = a[1, ..., 1], a[1, ..., 2], np.where(hay, a[1, ..., 3] * 48, 60.); wr = a[2, ..., 0]
    P = PAL[c.get('pal', z)]; R = dict(FIJO); R[1] = de5(P['rock']); R[2] = de5(P['g']); R[3] = de5(P['d']); R[4] = de5(P['tree']); R[14] = de5([P['rock'][i] for i in (1, 2, 3, 3, 4)]) * .92; R[11] = R[1]; R[13] = TELA; R[8] = h7(AGUA.get(z, AGUA['puerto'])); R[12] = h7(FRIA.get(z, FRIA['santuario']))
    if z == 'cumbre': R[9] = rampa([rgb(q) for q in '#1c1a34 #302e54 #4c4878 #7470a8 #a8a4d0'.split()])
    if z == 'primera': R[19] = FIJO[6]
    em = (m == 7) | ((m >= 16) & (m <= 19) & (z == 'capilla')); cri = (m == 12) & (z not in ('glaciar',))
    lum = (am * .95 + mo * .62 + w1 * .85 + w2 * .75) * c.get('ex', 1); t = (lum / (lum + 1)) ** 1.02 * 1.56; t = t * (.90 + .20 * wr) + ri * .10; t = np.where(cri, np.maximum(t, .34 + .30 * wr + ri * .5), t)
    idx = np.clip(np.round(t * 8.2 - .2 + BAY * .30), 0, 8).astype(int); idx[em] = np.clip((3.4 if z != 'capilla' else 4.2) + (wr[em] - .46) * 15 - ri[em] * 2, 0, 8).astype(int)
    for _ in range(3):   # fuera píxeles sueltos
        nb = np.stack([mv(idx, *d) for d in V4]); eq = np.stack([mv(m, *d) for d in V4]) == m; ig = ((nb == idx) & eq).sum(0); md = np.median(nb, 0).astype(int); f = (ig == 0) & (eq.sum(0) >= 3); idx[f] = md[f]
    C = np.zeros((H, W, 3))
    for k, q in R.items(): C[m == k] = q[idx[m == k]]
    tot = am * .9 + mo * .5 + w1 + w2 + .10
    for w, col, f in ((w1 + w2, c['luz'], .46), (mo * .55, c['frio'], .30)):
        q = np.round(np.clip(w / tot, 0, 1) * 4) / 4 * f; q = np.where(em, 0, q)[..., None]; L = C.mean(-1, keepdims=True); tg = np.clip(rgb(col) * (L / 150), 0, 255); tg = np.where(L > 150, 255 - (255 - rgb(col)) * np.clip((255 - L) / 105, 0, 1), tg); C = C * (1 - q) + tg * q
    e = np.zeros_like(hay); dm = np.zeros_like(hay)
    for d in V4: z2 = mv(Z, *d); e |= (Z - z2 > .30 + Z * .012) & hay; dm |= (mv(m, *d) != m) & (mv(m, *d) < m) & hay & (abs(z2 - Z) < .4)
    C[e & ~em] *= .42; C[dm & ~em] *= .72; fi = hay & ~em & ~e & ((mv(Z, 0, 1) - Z) > .5); C[fi] = mez(C[fi], rgb(c['frio']) * .7 + 70, .30)
    nb = rgb(c['niebla']); f = np.clip((Z - c['n0']) / 16, 0, 1) ** .8 * c['nk'] + np.clip((Z - 11.5) / 9, 0, 1) * .10; q = np.round(np.clip(f, 0, 1) * 10 + BAY * .5) / 10; q = np.where(em, q * .25, q)[..., None]; C = C * (1 - np.clip(q, 0, 1)) + nb * np.clip(q, 0, 1)
    C = np.where(hay[..., None], C, cielo(z, c))
    if c.get('haz'):
        for x0 in (70, 185, 335, 480, 625): u = (X - x0 - (Y - 20) * .42); k = (abs(u) < 17 + Y * .05) & (Y > 20) & (Y < 262); al = np.round(np.clip(1 - Y / 270, 0, 1) * 5 + BAY * .6) / 5 * .10; C = np.where(k[..., None], mez(C, rgb('#ffe8a8'), np.clip(al, 0, 1)[..., None]), C)
    C = brillo(C, (m == 7).astype(float) * (.7 if z == 'ciudad' else 1), c['luz'], ((4, .22), (13, .42), (38, .5)))
    if cri.any() and z != 'bosque': C = brillo(C, cri.astype(float), '#%02x%02x%02x' % tuple(int(v) for v in R[12][6]), ((4, .25), (16, .38)))
    if z == 'capilla': C = brillo(C, (m >= 16).astype(float), '#ffd890', ((4, .2), (26, .4)))
    v = np.clip(np.hypot((X - 500) / W, (Y - H * .535) / H * .72) - .36, 0, 1) * 1.35; C *= (1 - np.clip(np.round(v * 9 + BAY * .6) / 9, 0, .6))[..., None]
    return C.clip(0, 255).astype('u1')
def reduce(C, n=80):
    """Pocos colores, y que los vivos (fuego, vidrios) no se pierdan entre los grises: pesan más al elegir la paleta"""
    F = C.reshape(-1, 3).astype(float); s = F.max(1) - F.min(1); v = np.where((s > 90) & (F.max(1) > 150))[0]; M = F if len(v) < 60 else np.vstack([F[::2], np.repeat(F[v], max(1, int(len(F) * .22 / len(v))), 0)])
    k = len(M) // 400; q = Image.fromarray(M[:k * 400].reshape(k, 400, 3).astype('u1')).quantize(n, method=0, kmeans=1); return Image.fromarray(C).quantize(palette=q, dither=0).convert('RGB')
if __name__ == '__main__':
    os.makedirs(OU, exist_ok=True); tot = 0
    for z in sys.argv[2:] or CF:
        if not os.path.exists(f'{D}/{z}.raw'): print('falta', z); continue
        i = reduce(pinta(z)); f = f'{OU}/fondo-{z}.webp'; i.save(f, lossless=True, quality=100, method=6); k = os.path.getsize(f) / 1024; tot += k; print(z, '%.0f KB' % k, end=' · ')
    print('\ntotal %.0f KB' % tot)
