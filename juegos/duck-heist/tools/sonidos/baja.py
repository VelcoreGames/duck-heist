"""Baja los paquetes de sonidos libres (CC0) de OpenGameArt que usa efectos.py.
Uso: python3 baja.py <carpeta>   y luego   python efectos.py <carpeta>
De cada paquete solo se sacan los archivos que vienen en usadas.txt."""
import io, os, sys, urllib.request, zipfile

B = 'https://opengameart.org/sites/default/files/'
PAQUETES = {
    'metal': ['100-CC0-wood-metal-SFX.zip'], 'rpg': ['80-CC0-RPG-SFX_0.zip'], 'cien': ['100-CC0-SFX_0.zip'], 'cien2': ['sfx_100_v2.zip'],
    'bang': ['25-CC0-bang-sfx.zip'], 'kenney': ['RPGsounds_Kenney.zip'], 'rompe': ['sfx_breaking_and_falling.zip'], 'bicho': ['80-CC0-creature-SFX_0.zip'],
    'pan': ['crunch_-_tito.zip', 'crunch_7.ogg', 'crunch_8.ogg'],
}
SUELTOS = {'varios/cuervo.ogg': 'crow_0.ogg'}


def baja(nombre):
    with urllib.request.urlopen(B + nombre, timeout=120) as r:
        return r.read()


def main(a):
    faltan = set(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'usadas.txt')).read().split())

    def deja(ruta, datos):
        if ruta in faltan:
            os.makedirs(os.path.join(a, os.path.dirname(ruta)), exist_ok=True)
            with open(os.path.join(a, ruta), 'wb') as f:
                f.write(datos)
            faltan.discard(ruta)
    for carpeta, archivos in PAQUETES.items():
        for x in archivos:
            d = baja(x)
            if not x.endswith('.zip'):
                deja(f'{carpeta}/{x}', d); continue
            with zipfile.ZipFile(io.BytesIO(d)) as z:
                for q in z.namelist():
                    if not q.endswith('/'):
                        deja(f'{carpeta}/{os.path.basename(q)}', z.read(q))
    for ruta, x in SUELTOS.items():
        deja(ruta, baja(x))
    print('listo' if not faltan else f'faltan {len(faltan)}: {sorted(faltan)}')


if __name__ == '__main__':
    main(sys.argv[1])
