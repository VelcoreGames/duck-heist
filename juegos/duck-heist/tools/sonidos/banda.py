"""Arma la banda del juego: muestra cada instrumento de FluidR3 (Frank Wen, licencia MIT) y los deja en src/sonido/cinta/banda.mp3.

  apt-get install fluidsynth fluid-soundfont-gm
  python3 -m venv venv && venv/bin/pip install numpy scipy
  venv/bin/python banda.py

La música no va grabada: src/sonido/musica.ts toca las partituras de src/sonido/canciones.ts con estas notas.
Así cabe en poco, nunca se repite igual y sube o baja según lo que pasa en la sala.
"""
import os, struct, subprocess, tempfile
import numpy as np
from comun import *

SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
# nombre: (programa, notas que se muestrean, cuánto dura cada una, fuerza, lazo). Con lazo, la nota se puede sostener lo que haga falta.
TONOS = {
    'contrabajo': (32, [28, 34, 40, 46], 1.0, 112, None),
    'bajo': (33, [28, 34, 40, 46], .8, 112, None),
    'vibra': (11, [55, 64, 73, 82], 1.25, 96, None),
    'rhodes': (4, [48, 57, 66, 75], 1.4, 92, None),
    'piano': (0, [36, 47, 58, 69, 80], 1.15, 104, None),
    'sordina': (59, [59, 66, 73, 80], .95, 108, None),
    'metales': (61, [50, 58, 66, 74], .85, 118, None),
    'sax': (66, [50, 58, 66, 74], .95, 108, None),
    'clarinete': (71, [55, 64, 73, 82], .9, 104, None),
    'tuba': (58, [29, 36, 43], .55, 116, None),
    'trombon': (57, [41, 50, 59], .8, 112, None),
    'flauta': (73, [67, 76, 85], .9, 100, None),
    'acordeon': (21, [55, 65, 75], 1.0, 100, (.35, .95)),
    'organo': (16, [48, 60, 72], .9, 100, (.3, .85)),
    'cuerdas': (48, [45, 55, 65, 76], 1.7, 104, (.6, 1.6)),
    'coro': (52, [50, 62, 74], 1.5, 104, (.55, 1.4)),
    'guitarra': (26, [45, 54, 63, 72], .95, 108, None),
    'apagada': (28, [40, 50, 60], .26, 110, None),
    'electrica': (29, [40, 50, 60, 70], .95, 110, None),
    'pizz': (45, [45, 55, 65, 76], .38, 112, None),
    'marimba': (12, [50, 62, 74], .5, 108, None),
    'celesta': (8, [68, 78, 88], .95, 104, None),
    'timbal': (47, [38, 45], .95, 116, None),
}
# A quién hay que sacarle la cuerda, y cuánto.
DEDO = {'contrabajo': .42, 'bajo': .3, 'tuba': .16, 'organo': .12}
# Centésimas de tono que le faltan a la grabación: quien la toca se las suma.
AFINA = {'coro': [27, 27, 27], 'cuerdas': [0, 20, 0, 0]}
# nombre: (equipo, tecla, dura, fuerza)
GOLPES = {
    'bombo': (0, 36, .28, 118), 'bombojazz': (32, 36, .26, 104), 'tarola': (0, 38, .24, 112), 'tarola2': (16, 40, .26, 112), 'aro': (0, 37, .12, 112),
    'escobilla': (40, 38, .2, 104), 'escobazo': (40, 39, .22, 112), 'barrido': (40, 40, .42, 100),
    'hh': (0, 42, .09, 104), 'hhpie': (0, 44, .1, 104), 'hhabierto': (0, 46, .34, 100), 'ride': (32, 51, .75, 100), 'campanita': (0, 53, .6, 100), 'platillo': (0, 49, 1.3, 112),
    'tom1': (0, 48, .3, 112), 'tom2': (0, 45, .34, 112), 'tom3': (0, 41, .4, 116),
    'palmas': (0, 39, .18, 112), 'pandero': (0, 54, .16, 104), 'cencerro': (0, 56, .16, 104), 'maraca': (0, 70, .07, 110), 'bongo1': (0, 60, .16, 110), 'bongo2': (0, 61, .2, 110),
    'conga1': (0, 62, .12, 110), 'conga2': (0, 63, .28, 110), 'conga3': (0, 64, .3, 110), 'timbalito': (0, 65, .24, 110), 'claves': (0, 75, .1, 110), 'caja1': (0, 76, .1, 110), 'caja2': (0, 77, .12, 110),
    'triangulo': (0, 81, .6, 96), 'guiro': (0, 73, .1, 110), 'castanuela': (0, 85, .1, 110),
}


def midi(eventos, ruta):
    """eventos: [(segundo, bytes)] a 1000 pasos por segundo."""
    eventos = sorted(eventos, key=lambda e: e[0])
    d, antes = b'\x00\xff\x51\x03\x0f\x42\x40', 0
    for t, e in eventos:
        v, paso = int(t * 1000) - antes, b''
        antes = int(t * 1000)
        paso = bytes([v & 127]); v >>= 7
        while v:
            paso = bytes([v & 127 | 128]) + paso; v >>= 7
        d += paso + e
    d += b'\x00\xff\x2f\x00'
    with open(ruta, 'wb') as f:
        f.write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 1000) + b'MTrk' + struct.pack('>I', len(d)) + d)


def toca(carpeta, canal, programa, notas, dura, fuerza):
    """Toca las notas una por una, con dos segundos de sobra entre ellas, y regresa cada pedazo."""
    paso = dura + 2.2
    ev = [(0, bytes([0xC0 | canal, programa])), (0, bytes([0xB0 | canal, 91, 0])), (0, bytes([0xB0 | canal, 93, 0]))]
    for i, q in enumerate(notas):
        ev += [(.1 + i * paso, bytes([0x90 | canal, q, fuerza])), (.1 + i * paso + dura + .25, bytes([0x80 | canal, q, 0]))]
    m, w = os.path.join(carpeta, 'a.mid'), os.path.join(carpeta, 'a.wav')
    midi(ev, m)
    subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '.7', '-r', str(SR), '-F', w, SF2, m], check=True, capture_output=True)
    x = lee(w)
    return [x[n(.1 + i * paso):n(.1 + (i + 1) * paso)] for i in range(len(notas))]


def recorta(x, dura, sale):
    i = max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * .04)) - n(.002))
    return sobre(x[i:i + n(dura)], .001, sale)


def enlaza(x, a, b):
    """Deja el tramo de a hasta b listo para repetirse: su final se funde con lo que había antes de a."""
    c = min(n(.16), n(a) - 1)
    ia, ib = n(a), n(b)
    y = x[:ib + n(.01)].copy()
    sube = np.sin(np.linspace(0, np.pi / 2, c))
    y[ib - c:ib] = x[ib - c:ib] * sube[::-1] + x[ia - c:ia] * sube
    y[ib:] = x[ia:ia + len(y) - ib]
    return y


def dedo(x, mezcla):
    """El bajo de la grabación es puro retumbo: en una bocina de celular no se oye y en unas buenas tapa todo.
    Aquí se le quita panza y se le sacan los armónicos de la cuerda, que es por donde el oído sigue la línea."""
    x = x / (np.abs(x).max() + 1e-9)
    cuerda = filtra(np.tanh(3.2 * filtra(x, 'high', 55, 2)) + .35 * np.abs(x) * x, 'band', [190, 1700])
    return filtra(filtra(x, 'high', 48, 2), 'low', 900, 1) * .5 + cuerda * mezcla


def chasquido(semilla):
    """El chasquido de dedos: un tronido seco con su huequito antes."""
    r = np.random.default_rng(semilla)
    t = np.arange(n(.09)) / SR
    x = filtra(r.standard_normal(len(t)), 'band', [1300, 3600]) * np.exp(-t * 95)
    x += .5 * filtra(r.standard_normal(len(t)), 'band', [2400, 5200]) * np.exp(-t * 210)
    y = np.zeros(n(.11)); y[:n(.012)] = .12 * filtra(r.standard_normal(n(.012)), 'high', 3000) * np.linspace(0, 1, n(.012))
    y[n(.012):n(.012) + len(x)] += x
    return sobre(pico(y), .001, .03)


if __name__ == '__main__':
    clips, tonos = {}, {}
    with tempfile.TemporaryDirectory() as c:
        for nombre, (prog, notas, dura, fuerza, lazo) in TONOS.items():
            ondas = [recorta(x, dura + .2, .02) for x in toca(c, 0, prog, notas, dura, fuerza)]
            ondas = [enlaza(x, *lazo) for x in ondas] if lazo else [sobre(x[:n(dura)], .0005, dura * .4) for x in ondas]
            # Cada nota queda a la misma fuerza de oído: el bajo no se pierde y la flauta no grita.
            if nombre in DEDO: ondas = [dedo(x, DEDO[nombre]) for x in ondas]
            clips[nombre] = [x * min(.9 / np.abs(x).max(), db(-19 - suena_a(x))) for x in ondas]
            tonos[nombre] = {'n': notas, **({'lazo': lazo} if lazo else {}), **({'afina': AFINA[nombre]} if nombre in AFINA else {})}
        for nombre, (equipo, tecla, dura, fuerza) in GOLPES.items():
            x = recorta(toca(c, 9, equipo, [tecla], dura, fuerza)[0], dura, dura * .5)
            # El bombo lleva el golpe del mazo encima, para que también se oiga en una bocina chica.
            if nombre.startswith('bombo'): x = filtra(x, 'high', 42, 2) + .22 * filtra(np.tanh(6 * x / np.abs(x).max()), 'band', [300, 2600]) * np.exp(-np.arange(len(x)) / SR * 38)
            clips[nombre] = [pico(x, .85)]
    clips['dedos'] = [pico(chasquido(3), .7), pico(chasquido(8), .7)]
    guarda('banda', clips, {'tonos': tonos}, 64)
