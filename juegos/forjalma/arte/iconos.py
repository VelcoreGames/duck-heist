"""Pinta los íconos esculpidos a 48 y a 32 pixeles y los junta en iconos.webp (arriba los grandes, abajo los chicos): python3 iconos.py <carpeta de iconos.cjs>
Orden: arsenal mochila codice mapa misiones portador guardar opciones salir sonido juego pantalla controles partida hazanas mercado"""
import os, sys
import numpy as np
from PIL import Image
D = sys.argv[1]; AQ = os.path.dirname(os.path.abspath(__file__)); N, n = 256, 16
BAY0 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def rampa(s, k=11):
    P = np.array([rgb(c) for c in s.split()]); t = np.linspace(0, len(P) - 1, k); i = np.minimum(t.astype(int), len(P) - 2); return P[i] + (P[i + 1] - P[i]) * (t - i)[:, None]
R = {1: '#0a0c16 #1c2434 #34405a #586a84 #8498ac #b8c8d0 #e8f0f0 #ffffff', 2: '#1c0c08 #4c2410 #86480f #b87822 #dca03a #f4cc64 #ffeca8 #fffce4', 3: '#08080e #14161f #262936 #3c4152 #5a6274 #8490a0 #b8c4cc #eef4f4', 4: '#16050c #38101a #6c1620 #a02428 #c83c34 #e46048 #f89870 #ffd4b0', 9: '#120a08 #2c1810 #4e2c1a #784426 #a0653a #c48c58 #e0b484 #f8e0bc',
     10: '#a02810 #e05410 #ff8820 #ffb838 #ffe078 #fffcd8', 11: '#040408 #0a0a12 #12121c #1c1c28', 13: '#3a2418 #6c4c30 #a07c50 #c8a874 #e4cc98 #f4e6c0 #fffae4', 14: '#140a06 #301a0e #523016 #784c24 #9c6c38 #c0925a #e0bc88', 15: '#081838 #103c78 #1c70b8 #38b0e8 #84e0fc #d8fcff #ffffff', 16: '#08281c #105c38 #24985a #5cd088 #b4f8c4 #ffffff', 17: '#180c10 #281418 #3c2020 #503030'}
R = {k: rampa(v) for k, v in R.items()}
def pinta(q, L):
    ix = (np.arange(L + 1) * N / L).astype(int); BAY = np.tile(BAY0, (L // 4, L // 4))
    a = np.fromfile(f'{D}/icono-{q}.raw', 'u1').reshape(2, N, N, 4)[:, ::-1] / 255.; O = np.zeros((L, L, 4)); M = np.zeros((L, L), int); T = np.zeros((L, L)); Z = np.ones((L, L))
    for y in range(L):
        for x in range(L):
            b = a[:, ix[y]:ix[y + 1], ix[x]:ix[x + 1]].reshape(2, -1, 4); h = b[0, :, 3] > .5
            if h.mean() < .5: continue
            m = np.round(b[0, h, 0] * 32).astype(int); k = np.bincount(m).argmax(); s = m == k; lu, g = b[0, h, 1][s].mean() * 1.6, b[0, h, 2][s].mean() * 1.3; M[y, x] = k; Z[y, x] = b[1, h, 3].mean(); v = (lu / (lu + .58)) * 1.42; v = g if k == 10 else .45 * v + .6 * g if k in (15, 16) else v; T[y, x] = v + .05 * b[1, h, 0].mean()
    if q == 2: T = np.where(M == 4, T * .66, T)
    if q == 11: T = np.where(M == 15, .46 + .22 * np.sin((np.arange(L)[None] + np.arange(L)[:, None]) / 5.) ** 9 + .10 * (np.arange(L)[::-1, None] / L), T)
    i = np.clip(np.round(T * 10 + BAY * .35), 0, 10).astype(int); ha = M > 0
    for k, r in R.items(): O[M == k, :3] = r[i[M == k]]
    w = a[1, ix[:-1] + 2][:, ix[:-1] + 2, 0] * ha; O[..., :3] += (rgb('#ff8030') - O[..., :3] * .4) * (np.round(np.clip(w, 0, .8) * 5) / 5 * .5)[..., None] * ha[..., None]   # luz de la fragua por la izquierda
    mv = lambda m, x, y: np.roll(np.roll(m, x, 1), y, 0); V = ((1, 0), (-1, 0), (0, 1), (0, -1)); bo = np.zeros_like(ha)
    for d in V: bo |= ha & mv(ha, *d) & (Z - mv(Z, *d) > .016)
    O[bo & (M != 10), :3] *= .42; ou = np.zeros_like(ha)
    for d in V: ou |= mv(ha, *d)
    ou &= ~ha; O[..., 3] = np.where(ha, 255, 0); O[ou] = (8, 5, 12, 255); return O.clip(0, 255).astype('u1')
S = np.zeros((80, 48 * n, 4), 'u1')
for q in range(n): S[:48, q * 48:q * 48 + 48] = pinta(q, 48); S[48:, q * 48:q * 48 + 32] = pinta(q, 32)
im = Image.fromarray(S); im.save(AQ + '/iconos.webp', lossless=True, quality=100, method=6); print('iconos.webp', os.path.getsize(AQ + '/iconos.webp') // 1024, 'KB')
v = Image.new('RGB', im.size, (30, 26, 34)); v.paste(im, (0, 0), im); v.resize((im.width * 2, im.height * 2), 0).save(D + '/iconos.png')
