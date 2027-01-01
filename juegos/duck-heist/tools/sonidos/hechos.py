"""Los sonidos que se fabrican desde cero: el cuac, los corchos, los resortes, los silbatos y todo lo que no se grabó."""
from comun import *

azar = np.random.default_rng(20270101)


def tiempo(d):
    return np.arange(n(d)) / SR


def cae(d, k):
    """Se apaga: k es qué tan rápido."""
    return np.exp(-tiempo(d) * k)


def seno(f0, f1, d, k=8, curva=1.0, fase=0.0):
    """Un tono que va de f0 a f1 y se apaga."""
    u = (tiempo(d) / d) ** curva
    f = f0 * (f1 / f0) ** u
    return np.sin(2 * np.pi * np.cumsum(f) / SR + fase) * cae(d, k)


def ruido(d, banda, k=12, tipo='band', orden=2):
    return pico(filtra(azar.standard_normal(n(d) + 400), tipo, banda, orden)[400:]) * cae(d, k)


def soplo(d, f0, f1, ancho=.6, sube=.3, k=1.0):
    """Aire que pasa: una banda de ruido que se mueve de f0 a f1, entra y sale."""
    m, paso = n(d), 256
    x = azar.standard_normal(m + paso * 4)
    y, v = np.zeros(m + paso * 4), np.hanning(paso * 2)
    for i in range(0, m, paso):
        u = i / m
        f = f0 * (f1 / f0) ** u
        t = x[i:i + paso * 2]
        s = np.fft.rfft(t * v)
        q = np.fft.rfftfreq(len(t), 1 / SR) + 1
        y[i:i + len(t)] += np.fft.irfft(s * np.exp(-(np.log(q / f) / ancho) ** 2), len(t))
    u = np.linspace(0, 1, m)
    return pico(y[:m]) * np.where(u < sube, np.sin(u / sube * np.pi / 2), np.cos((u - sube) / (1 - sube) * np.pi / 2)) ** k


def voz(d, tono, boca, fuerza, aire=.12, tiembla=.012, ronca=.0, semilla=1):
    """Una garganta: armónicos del tono que pasan por la boca. tono y fuerza son curvas [(0..1, valor)]; boca es una lista de formantes
    (curva de frecuencia, ancho, ganancia). Con esto salen el cuac, el graznido del ganso y el patito de hule."""
    m, r = n(d), np.random.default_rng(semilla)
    u = np.linspace(0, 1, m)
    c = lambda p: np.interp(u, [a for a, _ in p], [b for _, b in p]) if isinstance(p, list) else np.full(m, float(p))
    lento = lambda f: pico(filtra(r.standard_normal(m + 4000), 'low', f)[4000:])
    f = c(tono) * (1 + tiembla * lento(38))
    fase = 2 * np.pi * np.cumsum(f) / SR
    y = np.zeros(m)
    for k in range(1, 60):
        fk = f * k
        if fk.min() > 11000:
            break
        a = sum(g * np.exp(-((fk - c(b)) / w) ** 2) + g * .05 / (1 + ((fk - c(b)) / w) ** 2) for b, w, g in boca)
        y += a * np.sin(k * fase + (k * k * .37 % 6.28)) * (fk < 11000)
    if ronca:
        y *= 1 - ronca * (.5 + .5 * np.sin(fase / 2))
    s = np.zeros(m)
    for b, w, g in boca:
        centro = float(np.mean(c(b)))
        s += g * pico(filtra(r.standard_normal(m), 'band', [max(60, centro - w), centro + w * 1.4]))
    pulso = .35 + .65 * np.maximum(0, np.sin(fase)) ** 2
    return pico(pico(y) + aire * s * pulso) * c(fuerza)


def cuac(d=.19, base=300, ronco=.35, abre=1.0, semilla=1, cierra=True):
    """Cuac: la boca abre de golpe («cu-a»), se aplasta en la nariz y se cierra («c»)."""
    x = voz(d, [(0, base * .86), (.14, base * 1.16), (.5, base), (1, base * .74)],
            [([(0, 480), (.2, 980 * abre), (.75, 1060 * abre), (1, 700)], 260, 1.0), ([(0, 1100), (.22, 1950 * abre), (1, 1650)], 300, .85),
             ([(0, 2500), (.3, 3150 * abre), (1, 2800)], 420, .5), (5200, 900, .12)],
            [(0, 0), (.07, .8), (.2, 1), (.62, .8), (.88, .28), (1, 0)], .2, .02, ronco, semilla)
    if cierra:
        t = ruido(.022, [900, 3200], 160)
        x[-len(t):] += .22 * t
    return sobre(x, .002, .02)


def graznido(d=.34, base=185, semilla=2, quiebra=1.5):
    """El ganso y los guardias: más grueso, y la voz se les quiebra a la mitad."""
    return sobre(voz(d, [(0, base), (.3, base * 1.08), (.36, base * quiebra), (.6, base * quiebra * 1.02), (1, base * .8)],
                     [([(0, 420), (.25, 760), (1, 600)], 220, 1.0), ([(0, 1000), (.25, 1420), (1, 1250)], 280, .9), (2500, 420, .42)],
                     [(0, 0), (.05, .9), (.5, 1), (.8, .55), (1, 0)], .25, .025, .5, semilla), .003, .03)


def hule(d=.16, base=900, semilla=3):
    """El patito de hule: el aire que chilla al apretarlo y al soltarlo."""
    a = voz(d, [(0, base * .7), (.35, base * 1.35), (.7, base * 1.15), (1, base * .8)], [(2300, 900, 1.0), (4300, 900, .55), (1100, 400, .5)],
            [(0, 0), (.1, 1), (.6, .8), (1, 0)], .4, .03, 0, semilla)
    return sobre(a, .002, .02)


def corcho(f=520, d=.075, k=46):
    """Un tapón que sale: el hueco se abre y el tono brinca hacia arriba."""
    x = seno(f * .55, f * 1.7, d, k, .5)
    return sobre(x + .5 * ruido(d, [900, 5200], k * 2.4), .0005, .02)


def golpe(f=120, d=.16, k=26, click=.25):
    """Peso: un tambor grave que se hunde."""
    return sobre(seno(f * 2.2, f * .6, d, k, .35) + click * ruido(d, [700, 4200], 150), .0005, .03)


def resorte(f=190, d=.34, k=9, vueltas=17, semilla=4):
    """Boing."""
    t = tiempo(d)
    f_ = f * (1 + .55 * np.exp(-t * 7) * np.sin(2 * np.pi * vueltas * t)) * (1 + .5 * t / d)
    fase = 2 * np.pi * np.cumsum(f_) / SR
    return sobre((np.sin(fase) + .45 * np.sin(2 * fase) + .3 * np.sin(3.02 * fase) + .16 * np.sin(5.1 * fase)) * np.exp(-t * k) / 1.6, .002, .05)


def tintin(f, d=.5, k=9, brillo=.5):
    """Una campanita limpia: el tono y sus parciales de metal."""
    x = sum(a * seno(f * r, f * r, d, k * q) for r, a, q in ((1, 1, 1), (2.01, .5 * brillo, 1.5), (2.76, .55 * brillo, 1.9), (5.4, .3 * brillo, 3), (8.9, .14 * brillo, 5)))
    return sobre(x / 1.6, .0005, .05)


def chispa(f0, f1, d=.12, mod=3.1, indice=3.0, k=14):
    """Electricidad de juguete: un tono que se dobla con otro."""
    t = tiempo(d)
    f = f0 * (f1 / f0) ** (t / d)
    fase = 2 * np.pi * np.cumsum(f) / SR
    return sobre(np.sin(fase + indice * np.exp(-t * 9) * np.sin(mod * fase)) * np.exp(-t * k), .002, .02)


def junta(*capas):
    """Cada capa es (segundo, dB, sonido)."""
    m = max(n(t) + len(x) for t, _, x in capas)
    y = np.zeros(m)
    for t, g, x in capas:
        y[n(t):n(t) + len(x)] += x * db(g)
    return y


def cuarto(x, cuanto=-20, d=.4, brillo=4200, semilla=7):
    """El aire de una sala: rebotes cortos que se apagan."""
    r = np.random.default_rng(semilla)
    m = n(d)
    h = filtra(r.standard_normal(m) * np.exp(-np.arange(m) / m * 6.9), 'band', [260, brillo])
    h[:n(.006)] = 0
    for t, g in ((.007, .5), (.0113, .42), (.0171, .33), (.0239, .25)):
        h[n(t)] += g * np.abs(h).max() * 3
    largo = len(x) + m
    y = np.fft.irfft(np.fft.rfft(x, 2 ** 18) * np.fft.rfft(h, 2 ** 18))[:largo] if largo < 2 ** 18 else np.convolve(x, h)
    return np.pad(x, (0, m)) + pico(y, np.abs(x).max()) * db(cuanto)


def lazo(x, cruce=.5):
    """Deja un ruido largo listo para repetirse sin que se note la costura."""
    c = n(cruce)
    y = x[:-c].copy()
    u = np.linspace(0, np.pi / 2, c)
    y[:c] = x[:c] * np.sin(u) + x[-c:] * np.cos(u)
    return y
