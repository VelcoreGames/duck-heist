"""Junta las piezas esculpidas en una sola imagen sin pérdida: python3 empaca.py <carpeta de pinta.cjs> [suma]
Con "suma" conserva las que ya están en piezas.webp y solo agrega o cambia las de la carpeta.
Arriba va el relieve (rojo y verde = hacia dónde mira la superficie, azul = huecos y cortes) y abajo el material."""
import json, os, sys
import numpy as np
from PIL import Image
D = sys.argv[1]; AQUI = os.path.dirname(os.path.abspath(__file__)); L = [q for q in json.load(open(D + '/lista.json')) if os.path.exists(f'{D}/{q[0]}.raw')]; P = []
def mueve(a, dx, dy, v):
    o = np.full_like(a, v); H, W = a.shape; o[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = a[max(0, -dy):H + min(0, -dy), max(0, -dx):W + min(0, -dx)]; return o
for n, W, H, ox, oy in L:
    a = np.fromfile(f'{D}/{n}.raw', 'u1').reshape(2, H, W, 4)[:, ::-1].astype(float) / 255; hay = a[0, ..., 3] > .5
    if not hay.any(): print('vacía', n); continue
    m = np.where(hay, a[0, ..., 0] * 32, 0).astype('u1'); z = np.where(hay, a[1, ..., 2] * 12, 99.); esc = 1.95 if n[0] == 's' else 1; corte = np.zeros_like(hay)
    for d in ((1, 0), (-1, 0), (0, 1), (0, -1)): corte |= (z - mueve(z, *d, 99.) > .085 * esc) & hay
    q = a[1, ..., 0] * (.86 + .28 * a[1, ..., 1]); q = np.where(corte, q * .22, q); Y, X = np.where(hay); x0, x1, y0, y1 = X.min(), X.max() + 1, Y.min(), Y.max() + 1
    c = lambda v, b: (np.clip(np.round(v * (2 ** b - 1)), 0, 2 ** b - 1) * (255 / (2 ** b - 1))).round().astype('u1') * hay
    P.append((n, ox - int(x0), oy - int(y0), np.dstack([c(a[0, ..., 1], 5), c(a[0, ..., 2], 5), c(q / 1.14, 4)])[y0:y1, x0:x1], m[y0:y1, x0:x1]))
if sys.argv[2:] == ['suma']:
    J = json.load(open(AQUI + '/piezas.json')); V = np.asarray(Image.open(AQUI + '/piezas.webp').convert('RGB')); nuevas = {p[0] for p in P}; usa = {n.strip() for n in os.environ.get('QUITA', '').split(',')}
    for n, (x, y, w, h, ax, ay) in J['p'].items():
        if n not in nuevas and n not in usa: P.append((n, ax, ay, V[y:y + h, x:x + w], V[J['alto'] + y:J['alto'] + y + h, x:x + w, 0] // 8))
AN = 1024; P.sort(key=lambda p: -p[3].shape[0]); x = y = f = 0; I = {}
for p in P:
    h, w = p[4].shape
    if x + w > AN: x = 0; y += f; f = 0
    I[p[0]] = [x, y, w, h, p[1], p[2]]; x += w; f = max(f, h)
T = y + f; A = np.zeros((T * 2, AN, 3), 'u1')
for n, _, _, r, m in P: x, y, w, h = I[n][:4]; A[y:y + h, x:x + w] = r; A[T + y:T + y + h, x:x + w] = m[..., None] * 8
Image.fromarray(A).save(AQUI + '/piezas.webp', lossless=True, quality=100, method=6); json.dump(dict(alto=T, p=I), open(AQUI + '/piezas.json', 'w'), separators=(',', ':')); print(len(I), 'piezas', A.shape, os.path.getsize(AQUI + '/piezas.webp') // 1024, 'KB')
