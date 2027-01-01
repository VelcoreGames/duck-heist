"""Lo que comparten la cinta de efectos y la de instrumentos: leer, recortar, filtrar, medir y guardar en un solo MP3 con su mapa."""
import json, os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly

SR = 44100
AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, '..', '..', 'src', 'sonido', 'cinta')
CLIC = .05          # segundo del chasquido con que arranca cada cinta
HUECO = .035        # silencio entre un sonido y el siguiente


def lee(ruta):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', ruta, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).astype(float)


def n(seg):
    return int(round(seg * SR))


def sobre(x, entra=.001, sale=.02):
    """Entrada y salida suaves, para que no truene."""
    x = np.array(x, float)
    a, b = min(max(1, n(entra)), len(x)), min(max(1, n(sale)), len(x))
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x


def filtra(x, tipo, f, orden=2):
    lim = SR / 2 * .98
    f = [min(q, lim) for q in f] if isinstance(f, (list, tuple)) else min(f, lim)
    return sosfilt(butter(orden, f, tipo, fs=SR, output='sos'), x)


def pico(x, a=1.0):
    return x / (np.abs(x).max() + 1e-12) * a


def db(v):
    return 10 ** (v / 20)


def suena_a(x):
    """Qué tan fuerte se oye, en dB: la parte más fuerte de 60 ms, sin los graves que una bocina de celular no da."""
    y = filtra(filtra(x, 'high', 180, 2), 'low', 9000, 1) * 1.0
    y = y + .5 * filtra(y, 'high', 1800, 1)
    w = n(.06)
    if len(y) < w:
        y = np.pad(y, (0, w - len(y)))
    c = np.cumsum(np.concatenate([[0], y ** 2]))
    return 10 * np.log10(((c[w:] - c[:-w]) / w).max() + 1e-12)


def guarda(nombre, clips, extra, kbps):
    """clips: {clave: [onda, onda…]}. Escribe nombre.mp3 y nombre.json con [segundo, dura] de cada uno."""
    os.makedirs(SALIDA, exist_ok=True)
    cinta = [np.zeros(n(CLIC))]
    clic = np.zeros(n(.2)); clic[:n(.001)] = .95 * np.sin(np.linspace(0, 2 * np.pi, n(.001)))
    cinta.append(clic)
    t = CLIC + .2
    mapa = {}
    for clave, ondas in clips.items():
        mapa[clave] = []
        for x in ondas:
            mapa[clave].append([round(t, 4), round(len(x) / SR, 4)])
            cinta += [x, np.zeros(n(HUECO))]
            t += (len(x) + n(HUECO)) / SR
    y = np.concatenate(cinta + [np.zeros(n(.1))])
    assert np.abs(y).max() <= 1, f'satura: {np.abs(y).max():.2f}'
    ruta = os.path.join(SALIDA, nombre + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k',
                    '-compression_level', '0', '-map_metadata', '-1', '-fflags', '+bitexact', ruta], input=y.astype(np.float32).tobytes(), check=True)
    with open(os.path.join(SALIDA, nombre + '.json'), 'w') as f:
        json.dump({'clic': CLIC, **extra, 'clips': mapa}, f, separators=(',', ':'), ensure_ascii=False)
        f.write('\n')
    print(f'{nombre}: {sum(map(len, clips.values()))} sonidos, {t:.1f} s, {os.path.getsize(ruta) // 1024} KB')
