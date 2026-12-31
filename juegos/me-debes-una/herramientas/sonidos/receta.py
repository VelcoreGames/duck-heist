"""Arma los sonidos del juego con grabaciones libres (CC0) y los deja en src/sonidos/.

  python3 -m venv venv && venv/bin/pip install numpy scipy
  git clone --filter=blob:none https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds lav && git -C lav checkout f2b6264
  git clone --filter=blob:none https://github.com/sgossner/VCSL vcsl && git -C vcsl checkout 7f9e4b5
  venv/bin/python receta.py carpeta-con-lav-y-vcsl [carpeta-de-pruebas]

Todo sale en un solo MP3 con un chasquido al principio: cada teléfono le suma un silencio distinto al abrir un MP3 y
el juego se ubica con ese chasquido. `mapa.json` dice dónde empieza cada sonido y cuánto dura. Cada uno queda al volumen
que le toca, medido como se oye en la bocina de un celular (sin los graves, que ahí no suenan).
De dónde salió cada grabación: SONIDOS.md.
"""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, lfilter, sosfilt

SR = 44100
BANCO = sys.argv[1]
PRUEBAS = sys.argv[2] if len(sys.argv) > 2 else None
AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, '..', '..', 'src', 'sonidos')

CARTAS = 'lav/kenney_casinoaudio/'
LIBROS = 'lav/bb - Books, Paper, Writing (Jan 2021)/'
AIRE = 'lav/Micro Pack - Organic Wooshes/'
SILBATO = 'lav/bb - Slide Whistle (Aug 2021)/'
RPG = 'lav/80-CC0-RPG-SFX/'
TRUENOS = 'lav/25-CC0-bang-sfx/'
PERC = 'vcsl/Idiophones/Struck Idiophones/'

usados, guardados = {}, {}


def busca(ruta):
    """Kenney mete sus archivos en una carpeta Audio; las demás van directo."""
    for r in (ruta, os.path.join(os.path.dirname(ruta), 'Audio', os.path.basename(ruta))):
        if os.path.exists(os.path.join(BANCO, r)):
            return r
    raise SystemExit('Falta ' + ruta)


def lee(ruta):
    if ruta not in guardados:
        r = busca(ruta)
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(BANCO, r), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        guardados[ruta] = np.frombuffer(b, np.float32).astype(float)
        usados[r] = usados.get(r, set())
    usados[busca(ruta)].add(ahora[0])
    return guardados[ruta]


ahora = ['']


def sobre(x, entra=.002, sale=.03):
    """Entrada y salida suaves, para que no truene."""
    x = x.copy()
    a, b = max(1, int(entra * SR)), max(1, int(sale * SR))
    a, b = min(a, len(x)), min(b, len(x))
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x


def pega(ruta, dura, sale=None, antes=.004, umbral=.08, desde=0.0, tono=1.0):
    """Recorta desde el golpe (no desde el silencio de la grabación) y lo deja a pico 1."""
    x = lee(ruta)[int(desde * SR):]
    p = np.abs(x).max()
    i = max(0, int(np.argmax(np.abs(x) > p * umbral)) - int(antes * SR))
    x = x[i:i + int(dura * tono * SR)]
    if tono != 1:
        x = np.interp(np.arange(0, len(x) - 1, tono), np.arange(len(x)), x)
    return sobre(x / np.abs(x).max(), min(antes, .003), sale or dura * .5)


# ---- la marimba: notas de verdad, movidas a lo mucho tres semitonos
MARIMBA = {'C3': 'C2', 'G3': 'G2', 'B3': 'B2', 'F4': 'F3', 'C5': 'C4', 'G5': 'G4', 'B5': 'B4', 'F6': 'F5', 'C7': 'C6'}
CAMPANA = {'G5': 'G4', 'C6': 'C5', 'G6': 'G5', 'C7': 'C6'}
ESCALA = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(n):
    return ESCALA[n[0]] + ('#' in n) - ('b' in n) + 12 * (int(n[-1]) + 1)


def afinada(nota, banco, ruta, dura, corr=0.0):
    cerca = min(banco, key=lambda k: abs(midi(k) - midi(nota)))
    return pega(ruta(banco[cerca]), dura, sale=dura * .75, antes=.003, tono=2 ** ((midi(nota) - midi(cerca) + corr) / 12))


def marimba(nota, dura=.7):
    return afinada(nota, MARIMBA, lambda n: f'{PERC}Marimba/Marimba_hit_Outrigger_{n}_loud_01.wav', dura)


def campana(nota, dura=.9):
    return afinada(nota, CAMPANA, lambda n: f'{PERC}Glockenspiel/glock_medium_{n}_01.wav', dura, -.12)


def junta(*partes):
    """Cada parte es (segundo, dB, sonido)."""
    n = max(int(t * SR) + len(x) for t, _, x in partes)
    y = np.zeros(n)
    for t, db, x in partes:
        i = int(t * SR)
        y[i:i + len(x)] += x * 10 ** (db / 20)
    return y


def frase(notas, toca=marimba, db=0, dura=.7):
    """'C5@0 E5@.09' → esas notas en esos segundos."""
    return junta(*[(float(n.split('@')[1]), db, toca(n.split('@')[0], dura)) for n in notas.split()])


def cuarto(x, cuanto=.12, dura=.35):
    """Un poco de aire de cuarto, para que las piezas suenen en el mismo lugar."""
    azar = np.random.default_rng(7)
    n = int(dura * SR)
    r = azar.standard_normal(n) * np.exp(-np.arange(n) / (dura * SR / 5))
    r = sosfilt(butter(2, [500, 6000], 'band', fs=SR, output='sos'), r)
    r[:int(.008 * SR)] = 0
    r /= np.sqrt((r ** 2).sum())
    largo = len(x) + n - 1
    m = 1 << int(np.ceil(np.log2(largo)))
    y = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(r, m), m)[:largo]
    y[:len(x)] += x / cuanto
    return y * cuanto


def hp(x, f):
    return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)


def lp(x, f):
    return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)


# ---- volumen
def filtro_k(x):
    """Peso K de la norma ITU-R BS.1770, para 44.1 kHz."""
    x = lfilter([1.5308412300503478, -2.6509799951547297, 1.1690790799215869], [1.0, -1.6636551132560204, .7125954280732254], x)
    return lfilter([1.0, -2.0, 1.0], [1.0, -1.9891696736297957, .9891990357870394], x)


def volumen(x):
    """El momento más fuerte (ventana de 400 ms), oído por una bocina de celular: sin nada abajo de 350 Hz."""
    y = filtro_k(sosfilt(butter(4, 350, 'high', fs=SR, output='sos'), np.concatenate([np.zeros(200), x, np.zeros(int(.4 * SR))])))
    v = int(.4 * SR)
    s = np.concatenate([[0], np.cumsum(y ** 2)])
    return -.691 + 10 * np.log10(((s[v:] - s[:-v]) / v).max() + 1e-12)


def limita(x, techo):
    """Baja solo los picos que se pasan, con 2 ms de aviso y 60 ms de regreso."""
    a = np.abs(x)
    v = int(.002 * SR)
    pico = np.array([a[max(0, i - v):i + v + 1].max() for i in range(len(a))]) if len(a) < 1 else np.max(np.lib.stride_tricks.sliding_window_view(np.pad(a, (v, v)), 2 * v + 1), 1)
    pide = np.minimum(1, techo / np.maximum(pico, 1e-9))
    g, c, r = np.empty_like(pide), 1.0, np.exp(-1 / (.06 * SR))
    for i, p in enumerate(pide):
        c = p if p < c else 1 - (1 - c) * r if 1 - (1 - c) * r < p else p
        g[i] = c
    g = np.convolve(np.pad(g, (v // 2, v // 2), 'edge'), np.ones(v + 1 - v % 2) / (v + 1 - v % 2), 'same')[v // 2:v // 2 + len(x)]
    return np.clip(x * g, -techo, techo)


TECHO = 10 ** (-3 / 20)
# Cuánto se oye cada clase de sonido (LUFS del momento más fuerte).
NIVEL = {'dedo': -27, 'carta': -24, 'aviso': -19, 'fiesta': -16}

SONIDOS = {}


def sonido(nombre, clase, *hacen):
    """`hacen`: una o varias versiones, para que no suene siempre idéntico."""
    ahora[0] = nombre
    versiones = []
    for h in hacen:
        x = h()
        x = hp(x, 90)
        for _ in range(3):
            x = limita(x * 10 ** ((NIVEL[clase] - volumen(x)) / 20), TECHO)
        # Se quita la cola que ya no se oye.
        e = np.sqrt(np.convolve(x ** 2, np.ones(441) / 441, 'same'))
        fin = np.where(e > 10 ** (-62 / 20))[0][-1] + 441
        versiones.append(sobre(x[:fin], .001, .02))
    SONIDOS[nombre] = (clase, versiones)


c = lambda n: f'{CARTAS}{n}.ogg'
tapa = lambda n, d=.09: pega(LIBROS + n, d)
palma = lambda n, d=.16: pega(f'{PERC}Claps/Clap_rr{n}.wav', d)
pandero = lambda d=.3: pega(f'{PERC}Tambourine 1/Tamb1_Hit_v2_rr1_Mid.wav', d)
clave = lambda n=1, d=.14: pega(f'{PERC}Claves/Claves{n}_Hit_v3_rr1_Mid.wav', d)
madera = lambda d=.14, tono=1.0: pega(f'{PERC}Woodblock/wood_click_ff.wav', d, tono=tono)
cajon = lambda n=1, d=.22: pega(f'{PERC}Cajon/Cajon_hit{n}_f_rr1.wav', d)
guiro = lambda n='Med', d=.5: pega(f'{PERC}Guiro/Guiro_{n}_rr1_Mid.wav', d, sale=.08)

# ---- lo que se toca: un golpecito en la tapa de un libro y un toque de madera suave
gota = lambda tono=1.0: pega(f'{PERC}Woodblock/wood_click_mp.wav', .16, tono=tono)
sonido('toque', 'dedo',
       lambda: junta((0, -3, lp(tapa('Hardcover Tap 2.wav'), 4000)), (0, 0, gota())),
       lambda: junta((0, -3, lp(tapa('Hardcover Tap 1.wav'), 4000)), (0, 0, gota(1.12))),
       lambda: junta((0, -3, lp(tapa('Softcover Tap 2.wav'), 4000)), (0, 0, gota(.9))))
sonido('boton', 'dedo', lambda: junta((0, 0, tapa('Hardcover Tap 2.wav')), (0, -3, marimba('C5', .3)), (.05, -3, marimba('G5', .35))))
sonido('atras', 'dedo', lambda: junta((0, 0, tapa('Softcover Tap 2.wav')), (0, -4, marimba('G5', .2)), (.05, -4, marimba('C5', .3))))
sonido('abre', 'dedo', lambda: junta((0, -2, lp(pega(c('cardSlide7'), .24), 7000)), (.03, -5, marimba('E5', .25)), (.09, -5, marimba('A5', .35))))
sonido('cierra', 'dedo', lambda: junta((0, -2, lp(pega(c('cardSlide8'), .18), 5000)), (.02, -6, marimba('A5', .2)), (.08, -6, marimba('E5', .3))))
sonido('pestana', 'dedo', lambda: junta((0, 0, lp(pega(c('cardSlide5'), .12), 7000)), (.02, -6, marimba('C6', .22))))
sonido('prende', 'dedo', lambda: junta((0, 0, tapa('Mech Pencil Click 1.wav', .08)), (.02, -2, marimba('G5', .25)), (.09, -2, marimba('C6', .4))))
sonido('apaga', 'dedo', lambda: junta((0, 0, tapa('Mech Pencil Click 2.wav', .08)), (.02, -2, marimba('C6', .2)), (.09, -2, marimba('G5', .35))))
sonido('error', 'aviso', lambda: junta((0, -4, cajon(1)), (0, 0, marimba('Eb5', .22)), (.13, -4, cajon(1)), (.13, 0, marimba('C5', .4)), (.13, -4, marimba('F#4', .4))))
sonido('copiado', 'carta', lambda: junta((0, -4, pega(c('cardSlide5'), .12)), (.04, 0, marimba('C6', .3)), (.12, -2, campana('G6', .7))))

# ---- la sala
sonido('entra', 'aviso', lambda: cuarto(junta((0, -6, madera()), (.13, -6, madera(tono=1.12)), (.27, 0, frase('C5@0 E5@.08 G5@.16 C6@.24')))))
sonido('sale', 'carta', lambda: junta((0, -2, gota()), (.13, -1, gota(.75)), (.13, -5, marimba('F4', .5))))
sonido('empieza', 'aviso', lambda: cuarto(junta((0, 2, pega(c('cardFan1'), .5, sale=.15)), (.36, 0, frase('G4@0 C5@.09 E5@.18 G5@.27 C6@.38')), (.74, -5, palma(1)), (.74, -10, pandero()))))
sonido('teToca', 'aviso', lambda: cuarto(junta((0, 0, frase('G5@0 G5@.12 C6@.24', dura=.8)), (.24, -8, campana('G6', 1.0)), (0, -10, clave()), (.12, -10, clave()))))
sonido('leToca', 'dedo', lambda: junta((0, 0, marimba('E5', .3)), (.1, 0, marimba('G5', .4))))

# ---- las cartas
sonido('carta', 'carta', *[(lambda n: lambda: pega(c(n), .2))(n) for n in ('cardPlace1', 'cardPlace2', 'cardSlide1', 'cardSlide4')])
sonido('escoge', 'dedo', *[(lambda n: lambda: pega(c(n), .16))(n) for n in ('cardSlide2', 'cardSlide6', 'cardSlide3')])
# La carta secreta: gira en medio segundo.
sonido('voltea', 'carta',
       lambda: junta((0, -5, pega(AIRE + 'Classic Swish 1.wav', .22)), (.1, 0, pega(c('cardPlace4'), .22))),
       lambda: junta((0, -5, pega(AIRE + 'Classic Swish 3.wav', .22)), (.1, 0, pega(c('cardPlace2'), .22))))
# Una carta que cae boca abajo y luego se voltea, al paso de la animación `voltea nueva` (cae a los 0.4 s, se voltea a los 0.7).
sonido('saca', 'carta', lambda: junta((0, -4, pega(AIRE + 'Classic Swish 1.wav', .3, tono=.8)), (.4, 0, pega(c('cardPlace2'), .2)), (.7, -3, pega(AIRE + 'Classic Swish 3.wav', .2)), (.8, -2, pega(c('cardPlace4'), .22))))
sonido('lanza', 'aviso', lambda: cuarto(junta((0, 0, pega(AIRE + 'Swish 2.wav', .3, tono=.8)), (.02, -4, pega(c('cardSlide1'), .2)), (.3, 2, pega(c('cardPlace1'), .22)), (.3, -4, cajon(1)), (.32, -2, frase('C5@0 G5@.08', dura=.6)))))
sonido('llega', 'aviso', lambda: cuarto(junta((0, -2, pega(AIRE + 'Swish 4.wav', .2, tono=.85)), (.45, 2, pega(c('cardPlace1'), .22)), (.45, -3, cajon(1)), (.62, 0, frase('E5@0 E5@.11 A5@.22 E5@.38', dura=.7)))))
sonido('va', 'aviso', lambda: cuarto(junta((0, 3, pega(LIBROS + 'Hardcover Tap 1.wav', .12)), (0, 0, cajon(1)), (.03, 0, frase('C5@0 E5@0 G5@0', dura=.8)), (.16, 0, frase('C6@0', dura=.7)))))
sonido('verde', 'aviso', lambda: cuarto(junta((0, 2, pega(c('cardPlace3'), .25)), (0, 0, palma(4)), (.1, -6, guiro('Fast', .3)), (.12, 0, frase('G5@0 A5@.07 C6@.14 E6@.21', dura=.6)))))
sonido('paso', 'carta', lambda: cuarto(junta((0, -2, pega(c('cardShove3'), .25)), (.1, -5, lp(pega(SILBATO + 'Fast Drop.wav', .6, sale=.2), 5000)))))
sonido('cumplida', 'aviso', lambda: cuarto(junta((0, -4, clave()), (.0, 0, frase('C5@0 G5@.1 E6@.2', dura=.7)), (.2, -7, campana('E6', 1.0)), (.2, -8, pandero()))))
sonido('puntos', 'carta', lambda: cuarto(junta((0, 0, pega(RPG + 'item_coins_02.ogg', .45)), (.03, -4, campana('C6', .5)), (.12, -4, campana('E6', .5)), (.21, -4, campana('G6', .8)))))
sonido('vencida', 'aviso', lambda: cuarto(junta((0, -4, clave(2)), (.18, -4, clave(2)), (.36, 0, frase('A4@0 F4@.16', dura=.8)))))

# ---- el volado: 1.4 s en el aire, igual que la moneda en la pantalla
def moneda_al_aire():
    tin = pega(RPG + 'item_coins_03.ogg', .4)
    giros = [(.05 + .062 * i, -15 + 5 * np.sin(np.pi * min(1, i / 20)), hp(pega(AIRE + 'Classic Swish 2.wav', .05, tono=1 + .3 * np.sin(np.pi * i / 20)), 700)) for i in range(20)]
    return junta((0, 0, tin), *giros, (1.36, -1, pega(RPG + 'item_coins_01.ogg', .3)), (1.36, -5, tapa('Softcover Tap 2.wav')))


sonido('moneda', 'carta', lambda: cuarto(moneda_al_aire()))

# ---- los juegos por rondas
sonido('voto', 'carta', lambda: junta((0, 0, pega(LIBROS + 'Softcover Tap 2.wav', .1)), (0, -4, madera(.12)), (.02, -4, marimba('C5', .35))))
sonido('revela', 'aviso', lambda: cuarto(junta(*[(.05 * i, -9 + 1.4 * i, cajon(2 + i % 2, .12)) for i in range(5)], (.26, 0, cajon(1)), (.26, -5, pandero()), (.26, 0, frase('G4@0 C5@0 E5@0 G5@0', dura=.8)))))
sonido('bien', 'aviso', lambda: cuarto(junta((0, 0, frase('E5@0 G5@.09 C6@.18 E6@.27', dura=.6)), (.27, -8, campana('C7', .7)), (.27, -4, palma(2)))))
sonido('mal', 'aviso', lambda: cuarto(junta((0, 0, frase('E5@0 Eb5@.16 D5@.32', dura=.5)), (.5, 0, frase('G4@0 B4@0', dura=.8)), (.5, -6, cajon(1)))))
sonido('escapa', 'aviso', lambda: cuarto(junta((0, 0, frase('A4@0 C5@.1 Eb5@.2 A5@.34 Ab5@.46', dura=.6)), (.34, -7, guiro('Fast', .3)), (0, -8, clave(2)), (.2, -8, clave(2)))))

# ---- la bomba: un reloj de madera (tic y tac, que se turnan) y un trueno con golpe de cajón
sonido('tic', 'carta', lambda: junta((0, 0, madera(.09, 1.35)), (0, -8, clave(1, .07))), lambda: junta((0, 0, madera(.09, 1.08)), (0, -8, clave(2, .07))))
sonido('bum', 'fiesta', lambda: cuarto(junta((0, 0, pega(TRUENOS + 'cannon_02.ogg', 1.5, sale=1.0)), (0, -4, cajon(1)), (.02, -14, pandero(.4))), .18, .6))

# ---- la mesa de casino, la baraja y los caballos
sonido('ficha', 'carta', *[(lambda a, b: lambda: junta((0, 0, pega(c(a), .2)), (.06, -2, pega(c(b), .2)), (0, -6, gota(1.3))))(a, b) for a, b in (('chipLay1', 'chipLay3'), ('chipLay2', 'chipLay1'), ('chipLay3', 'chipLay2'))])
sonido('fichas', 'aviso', lambda: cuarto(junta((0, 0, pega(c('chipsHandle6'), .5)), (.22, 0, pega(c('chipsCollide1'), .4)), (.3, -5, frase('G5@0 C6@.09 E6@.18', dura=.6)))))
sonido('baraja', 'aviso', lambda: cuarto(junta((0, 0, pega(c('cardShuffle'), .7, sale=.12)), (.66, 0, pega(c('cardFan2'), .3, sale=.1)), (.8, -3, frase('G4@0 C5@.09 E5@.18 G5@.27', dura=.5)))))
# Un galope de coco: tres golpes de madera y el último cae más fuerte.
sonido('galope', 'carta', *[(lambda k: lambda: junta((0, -5, madera(.1, .72 * k)), (.13, -3, madera(.1, .8 * k)), (.27, 0, madera(.12, .62 * k)), (.27, -8, cajon(1, .1))))(k) for k in (1, 1.08)])

# ---- el final: marimba, palmas y pandero, a 140 por minuto
def fanfarria():
    t = 60 / 140
    melodia = [('G5', 0), ('C6', .5), ('E6', 1), ('G6', 1.5), ('E6', 2.25), ('G6', 3), ('C6', 4), ('E6', 4), ('G6', 4), ('C7', 4)]
    bajo = [('C4', 0), ('G4', 1), ('C4', 2), ('G4', 3), ('C4', 4), ('G4', 4)]
    acordes = [('E5', .5), ('G5', .5), ('E5', 1.5), ('G5', 1.5), ('F5', 2.5), ('B5', 2.5), ('F5', 3.5), ('B5', 3.5)]
    return junta(*[(b * t, 0, marimba(n, .9 if b >= 4 else .45)) for n, b in melodia], *[(b * t, -5, marimba(n, .6)) for n, b in bajo], *[(b * t, -9, marimba(n, .3)) for n, b in acordes],
                 *[(b * t, -5, palma(1 + k % 6)) for k, b in enumerate((1, 2, 3, 3.5, 4))], *[(b * t, -13, pandero(.2)) for b in (0, .5, 1, 1.5, 2, 2.5, 3, 3.5)], (4 * t, -6, pandero()),
                 *[(b * t, -4, cajon(1)) for b in (0, 1.5, 2, 4)], (4 * t, -8, campana('C7', 1.2)), (4 * t + .1, -10, campana('G6', 1.2)))


sonido('gana', 'fiesta', lambda: cuarto(fanfarria()))
sonido('termina', 'aviso', lambda: cuarto(junta((0, 0, frase('G5@0 E5@.21 F5@.43 D5@.64 C5@.86 E5@.86 G5@.86', dura=.8)), (0, -5, frase('C4@0 G4@.43 C4@.86', dura=.7)), (.43, -8, palma(3)), (.86, -5, palma(5)), (.86, -9, pandero()))))

# ---- un solo archivo
os.makedirs(SALIDA, exist_ok=True)
CLIC, HUECO = .05, .06
chasquido = np.zeros(int(.2 * SR))
chasquido[int(CLIC * SR):int(CLIC * SR) + 40] = .7 * np.hanning(40) * np.cos(np.arange(40) * .9)
tira, mapa, t = [chasquido], {}, .2
informe = []
for nombre, (clase, versiones) in SONIDOS.items():
    mapa[nombre] = []
    for k, x in enumerate(versiones):
        mapa[nombre].append([round(t, 4), round(len(x) / SR, 4)])
        informe.append(f'{nombre:9s}{k + 1 if len(versiones) > 1 else " "} {clase:7s} {len(x) / SR:5.2f} s  volumen {volumen(x):6.1f}  pico {20 * np.log10(np.abs(x).max()):6.1f} dB')
        pieza = np.concatenate([x, np.zeros(int(HUECO * SR) + (-(len(x) + int(HUECO * SR))) % 441)])
        tira.append(pieza)
        t += len(pieza) / SR
        if PRUEBAS:
            os.makedirs(PRUEBAS, exist_ok=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', os.path.join(PRUEBAS, f'{nombre}{k + 1 if len(versiones) > 1 else ""}.wav')], input=x.astype(np.float32).tobytes(), check=True)
todo = np.concatenate(tira)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '96k', os.path.join(SALIDA, 'sonidos.mp3')], input=todo.astype(np.float32).tobytes(), check=True)
with open(os.path.join(SALIDA, 'mapa.json'), 'w') as f:
    f.write(json.dumps({'clic': round(CLIC + 20 / SR, 5), 'sonidos': mapa}, separators=(',', ':')).replace('],"', '],\n"') + '\n')
print('\n'.join(informe))
print(f'{len(SONIDOS)} sonidos, {len(informe)} clips, {len(todo) / SR:.1f} s, {os.path.getsize(os.path.join(SALIDA, "sonidos.mp3")) / 1024:.0f} KB')

# ---- la lista de grabaciones
AUTOR = {'lav/kenney_casinoaudio': 'Kenney, Casino Audio', 'lav/bb - Books': 'Ben Burnes, Books, Paper, Writing', 'lav/Micro Pack - Organic': 'Ben Burnes, Organic Wooshes', 'lav/bb - Slide': 'Ben Burnes, Slide Whistle', 'lav/25-CC0-bang': 'rubberduck, 25 CC0 bang SFX', 'lav/80-CC0-RPG': 'rubberduck, 80 CC0 RPG SFX', 'vcsl/': 'Versilian Community Sample Library'}
filas = [f'| {next(a for k, a in AUTOR.items() if r.startswith(k))} | {os.path.basename(r)} | {", ".join(sorted(q))} |' for r, q in sorted(usados.items())]
with open(os.path.join(AQUI, 'SONIDOS.md'), 'w') as f:
    f.write('# De dónde salieron los sonidos\n\nTodas las grabaciones son CC0 (dominio público): se pueden usar, cambiar y vender sin permiso ni crédito. Aquí van los créditos de todos modos.\n'
            'Este archivo lo escribe `receta.py`, que también dice de qué repositorio y de qué versión se bajó cada una.\n\n'
            '- `lav`: https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds (f2b6264)\n- `vcsl`: https://github.com/sgossner/VCSL (7f9e4b5)\n\n'
            '| Colección | Grabación | Se usa en |\n|---|---|---|\n' + '\n'.join(filas) + '\n')
