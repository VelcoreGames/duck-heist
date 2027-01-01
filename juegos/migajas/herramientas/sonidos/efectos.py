"""Arma los efectos de Migajas y los deja en src/sonido/cinta/efectos.mp3 con su mapa.

  python3 -m venv venv && venv/bin/pip install numpy scipy
  venv/bin/python efectos.py

Casi todo se fabrica aquí mismo. Los golpes de madera, piedra y metal salen de la cinta de Duck Heist, que es nuestra y usa grabaciones CC0.
La regla de la casa: todo suena cerca, tibio y de cocina. Nada truena más que el trueno.
"""
import json
from hechos import *

DUCK = os.path.join(AQUI, '..', '..', '..', 'duck-heist', 'src', 'sonido', 'cinta')
vieja, mapa = lee(os.path.join(DUCK, 'efectos.mp3')), json.load(open(os.path.join(DUCK, 'efectos.json')))
corrido = np.argmax(vieja[:n(.2)]) / SR - mapa['clic'] - .00025
clips = {}


def d(clave, i=0, tono=1.0, hasta=None, banda=None):
    """Un sonido de la cinta de Duck Heist, a pico 1."""
    a, largo = mapa['clips'][clave][i % len(mapa['clips'][clave])]
    x = vieja[n(a + corrido):n(a + corrido + largo)]
    if tono != 1:
        if tono > 1:
            x = filtra(x, 'low', SR / 2 / tono * .95, 4)
        x = np.interp(np.arange(0, len(x) - 1, tono), np.arange(len(x)), x)
    if hasta:
        x = x[:n(hasta)]
    if banda:
        x = filtra(x, 'band', banda)
    return sobre(pico(x), .001, .03)


def pon(clave, nivel, *ondas):
    """Todas las versiones de un sonido quedan igual de fuertes al oído."""
    sal = []
    for x in ondas:
        x = sobre(x, .0008, .02)
        x = x * db(nivel - suena_a(x))
        sal.append(np.tanh(x * 1.02) * .97 if np.abs(x).max() > .8 else x)
    clips[clave] = sal


def granos(dura, cuantos, f0, f1, semilla, largo=.02, k=120, baja=0.0):
    """Muchos crujidos chiquitos: hojas, arena, migas, brasas."""
    r, y = np.random.default_rng(semilla), np.zeros(n(dura + largo + .02))
    for _ in range(cuantos):
        u = r.uniform(0, 1) ** 1.25
        f = np.exp(r.uniform(np.log(f0), np.log(f1))) * (1 - baja * u)
        g = ruido(largo, [f * .6, min(f * 1.7, 16000)], k) * r.uniform(.25, 1) * (1 - .7 * u)
        i = n(u * dura)
        y[i:i + len(g)] += g
    return pico(y)


V = range
# ------------------------------------------------------------ cortar, picar, recoger
pon('talar', -17, *[junta((0, 0, d('rompe_madera', i, 1.5 + .12 * i, .16)), (0, -1, golpe(150 + 14 * i, .12, 30)), (0, -5, tintin(430 + 40 * i, .09, 40, .2)), (.01, -9, granos(.12, 14, 1500, 6000, 10 + i))) for i in V(4)])
pon('cae_arbol', -13, *[junta((0, -3, d('rompe_madera', i, .8)), (.06, -6, granos(.5, 90, 900, 6000, 20 + i, .03, 80)), (.34, 0, golpe(74, .42, 10, .4)), (.34, -4, d('rompe_madera', i + 1, .7)), (.38, -8, granos(.5, 70, 700, 5000, 30 + i, .03, 80))) for i in V(2)])
pon('picar', -17, *[junta((0, 0, d('pared', i, .8, .1)), (0, -2, tintin(1500 + 170 * i, .12, 34, .9)), (0, -2, golpe(190, .08, 44)), (.015, -7, granos(.14, 16, 1200, 5200, 40 + i))) for i in V(4)])
pon('mineral', -17, *[junta((0, 0, tintin(1760 * 2 ** (i / 9), .34, 12, 1)), (0, -3, d('pared', i, .9, .1)), (0, -3, golpe(200, .08, 44)), (.02, -9, granos(.12, 12, 2500, 8000, 50 + i))) for i in V(3)])
pon('rompe_piedra', -14, *[junta((0, 0, d('rompe_piedra', i, 1.05)), (0, -3, golpe(96, .26, 15)), (.05, -6, granos(.3, 40, 700, 4200, 60 + i, .025, 90))) for i in V(2)])
pon('recoge', -21, *[junta((0, 0, granos(.16, 46, 1600, 8500, 70 + i, .016, 150)), (.05, -9, corcho(520 + 60 * i, .06))) for i in V(4)])
pon('cosecha', -19, *[junta((0, 0, granos(.24, 70, 2200, 9000, 80 + i, .014, 170)), (0, -5, soplo(.2, 1500, 3800, .5, .3)), (.09, -7, corcho(600 + 70 * i, .06))) for i in V(3)])
pon('fruta', -20, *[junta((0, 0, corcho(430 + 50 * i, .07)), (.07, -3, corcho(560 + 60 * i, .07)), (0, -8, granos(.16, 24, 1200, 6000, 90 + i))) for i in V(3)])
# ------------------------------------------------------------ pasos
pon('paso_arena', -31, *[junta((0, 0, filtra(soplo(.1, 900 + 90 * i, 2300, .9, .25), 'low', 5200)), (0, -4, granos(.07, 22, 1400, 5200, 100 + i, .012, 200))) for i in V(5)])
pon('paso_pasto', -31, *[junta((0, 0, granos(.08, 26, 1800, 7600, 110 + i, .012, 210)), (0, -3, golpe(150 + 8 * i, .05, 70, .1))) for i in V(5)])
pon('paso_piso', -29, *[junta((0, 0, d('paso_hueco', i, 1.0 + .03 * i)), (0, -4, golpe(190 + 12 * i, .06, 60, .1))) for i in V(5)])
pon('paso_piedra', -29, *[d('paso', i, .95 + .03 * i) for i in V(5)])
pon('paso_agua', -27, *[junta((0, 0, soplo(.16, 700 + 60 * i, 2600, .7, .2)), (.03, -6, corcho(700 + 90 * i, .05))) for i in V(3)])
# ------------------------------------------------------------ construir y cocinar
pon('pone', -17, *[junta((0, 0, golpe(130 - 8 * i, .14, 26, .35)), (0, -2, d('paso_hueco', i, .7)), (.085, -4, d('paso_hueco', i + 2, .9)), (.085, -6, golpe(190, .07, 46))) for i in V(3)])
pon('pone_piedra', -17, *[junta((0, 0, golpe(96, .18, 20, .3)), (0, -3, d('rompe_piedra', i, 1.5, .16)), (.1, -7, granos(.12, 14, 900, 4200, 120 + i))) for i in V(2)])
pon('quita', -18, *[junta((0, 0, d('rompe_madera', i, 1.3, .2)), (.05, -5, soplo(.16, 500, 1500, .6, .2)), (.1, -5, corcho(400, .07))) for i in V(2)])
pon('puerta', -23, *[junta((0, 0, seno(210 + 40 * i, 330 + 50 * i, .16, 6) * .5 + .5 * seno(214 + 40 * i, 320 + 50 * i, .16, 6) * np.sign(np.sin(tiempo(.16) * 2 * np.pi * 34))), (.13, -1, d('paso_hueco', i, .8)), (.13, -4, golpe(150, .08, 40))) for i in V(2)])
pon('hornea', -14, junta((0, -4, d('puerta_cierra', 0, 1.1, .3)), (.12, -9, soplo(.5, 300, 900, .8, .3)), (.42, 0, tintin(1318.5, .9, 5, .7)), (.56, -2, tintin(1760, 1.0, 4.5, .7)), (.5, -10, granos(.5, 40, 1800, 6000, 130, .02, 120))))
pon('forja', -15, *[junta((0, 0, tintin(980 + 120 * i, .6, 8, 1)), (0, -3, golpe(150, .12, 30)), (.26, -1, tintin(980 + 120 * i, .6, 8, 1)), (.26, -4, golpe(150, .12, 30)), (.52, 0, tintin(1480 + 160 * i, .8, 6, 1)), (.52, -3, golpe(150, .12, 30))) for i in V(2)])
pon('hace_util', -16, *[junta((0, 0, d('paso_hueco', i, 1)), (.11, 0, d('paso_hueco', i + 1, 1.15)), (.22, 0, golpe(160, .1, 34)), (.24, -3, tintin(1175, .5, 8, .6)), (.33, -3, tintin(1568, .7, 7, .6))) for i in V(2)])
pon('come', -19, *[junta((0, 0, granos(.07, 26, 900, 5200, 140 + i, .018, 110)), (.15, -1, granos(.07, 24, 800, 4800, 150 + i, .018, 110)), (.3, -3, granos(.06, 20, 700, 4200, 160 + i, .018, 110)), (.44, -4, corcho(300 + 30 * i, .09, 30))) for i in V(3)])
pon('cofre', -19, *[junta((0, 0, seno(180, 290, .2, 5) * np.sign(np.sin(tiempo(.2) * 2 * np.pi * 27)) * .6), (.17, 0, d('paso_hueco', i, .7)), (.17, -4, golpe(110, .14, 26))) for i in V(2)])
pon('pasa_cosa', -23, *[junta((0, 0, corcho(430 + 50 * i, .05)), (.02, -5, granos(.06, 12, 1500, 6000, 170 + i))) for i in V(3)])
pon('trueque', -16, *[junta((0, 0, d('moneda', i, .92)), (.12, -1, d('moneda', i + 1, 1.04)), (.05, -8, corcho(420, .07)), (.26, -4, tintin(1568, .5, 7, .6))) for i in V(2)])
pon('pagina', -18, *[junta((0, 0, soplo(.26, 1600, 5200, .6, .4)), (.05, -4, granos(.2, 46, 2400, 9000, 180 + i, .01, 240)), (.3, -5, soplo(.12, 3000, 1400, .5, .2))) for i in V(2)])
# ------------------------------------------------------------ agua y barco
pon('lanza_cana', -20, *[junta((0, 0, soplo(.26, 700, 3200, .35, .6, 1.3)), (.36, -2, corcho(620, .09, 30)), (.36, -5, soplo(.2, 900, 2600, .7, .1))) for i in V(2)])
pon('pesca', -15, *[junta((0, 0, soplo(.32, 500 + 80 * i, 2600, .9, .12)), (0, -4, golpe(130, .14, 20)), (.05, -5, corcho(520, .1, 24)), (.15, -6, corcho(760, .08, 30)), (.24, -5, corcho(980, .08, 30)), (.32, -4, tintin(1318.5, .5, 7, .5))) for i in V(2)])
pon('barco', -14, junta((0, -3, soplo(1.0, 260, 1400, .9, .4)), (.1, 0, seno(120, 150, .5, 3) * np.sign(np.sin(tiempo(.5) * 2 * np.pi * 15)) * .5), (.7, -2, soplo(1.0, 1300, 320, .9, .4)), (.3, -5, tintin(659.3, 1.4, 3, .4)), (.5, -5, tintin(880, 1.4, 3, .4)), (.75, -4, tintin(1318.5, 1.4, 3, .4))))
# ------------------------------------------------------------ pelea
pon('tajo', -23, *[soplo(.15, 700 + 150 * i, 2600 + 300 * i, .5, .4, 1.3) for i in V(4)])
pon('tajo_metal', -22, *[junta((0, 0, soplo(.17, 1200 + 180 * i, 4200, .4, .35, 1.3)), (.01, -13, tintin(2637 + 200 * i, .3, 11, .9))) for i in V(3)])
pon('pega', -16, *[junta((0, 0, golpe(140 + 12 * i, .14, 26, .5)), (0, -2, d('golpe', i, .9)), (0, -6, granos(.06, 10, 900, 3600, 190 + i))) for i in V(4)])
pon('herido', -15, *[junta((0, 0, golpe(112, .18, 20, .5)), (.01, -3, voz(.19, [(0, 250 + 15 * i), (.25, 320 + 15 * i), (1, 190)], [(740, 260, 1), (1180, 300, .8), (2700, 420, .3)], [(0, 0), (.08, 1), (.5, .7), (1, 0)], .2, .02, .25, 200 + i))) for i in V(3)])
gru = lambda q, f, largo, ron: voz(largo, [(0, f * .8), (.2, f * 1.15), (.55, f), (1, f * .7)], [([(0, 360), (.3, 620), (1, 420)], 220, 1), ([(0, 950), (.3, 1250), (1, 1000)], 320, .55), (2300, 500, .2)], [(0, 0), (.1, .9), (.5, 1), (1, 0)], .5, .05, ron, q)
pon('jabali', -19, *[junta((0, 0, gru(210 + i, 86 + 7 * i, .2, .8)), (.2, -2, gru(220 + i, 94 + 7 * i, .26, .8))) for i in V(4)])
pon('jabali_carga', -14, *[junta((0, 0, gru(230 + i, 128 + 10 * i, .42, .7)), (0, -5, soplo(.3, 700, 2400, .8, .2)), (.16, -7, golpe(90, .1)), (.28, -6, golpe(92, .1)), (.4, -6, golpe(90, .1))) for i in V(3)])
pon('jabali_muere', -15, *[junta((0, 0, voz(.46, [(0, 300 + 30 * i), (.2, 420 + 30 * i), (1, 130)], [(820, 280, 1), (1700, 400, .7), (3100, 500, .3)], [(0, 0), (.06, 1), (.5, .6), (1, 0)], .35, .05, .5, 240 + i)), (.34, -4, golpe(92, .2, 18))) for i in V(2)])
pon('topa', -14, *[junta((0, 0, d('rompe_madera', i, 1.1, .2)), (0, 0, golpe(88, .26, 15, .5)), (.1, -7, resorte(210, .3, 9))) for i in V(2)])
pon('trampa', -15, *[junta((0, 0, tintin(1900, .18, 20, 1)), (0, -2, soplo(.1, 2000, 5200, .4, .2)), (.02, -2, d('metal', i, 1.1)), (.03, -3, golpe(130, .12))) for i in V(2)])
pon('charola', -15, *[junta((0, 0, tintin(620 + 70 * i, .5, 8, 1)), (0, -3, d('metal', i, .8)), (0, -5, golpe(150, .1))) for i in V(3)])
pon('pala', -15, *[junta((0, -2, soplo(.24, 260, 1500, .7, .5, 1.1)), (.12, 0, golpe(84, .2, 16, .4)), (.12, -5, d('paso_hueco', i, .6))) for i in V(2)])
pon('avienta', -17, *[junta((0, 0, soplo(.22, 500, 2400, .45, .4, 1.2)), (.02, -5, corcho(300 + 40 * i, .08))) for i in V(2)])
pon('migas', -22, *[granos(.14, 24, 1000, 5200, 250 + i, .018, 120) for i in V(3)])
pon('furia', -11, junta((0, 0, voz(1.0, [(0, 110), (.2, 168), (.6, 150), (1, 82)], [(560, 240, 1), (1050, 320, .8), (2500, 500, .35)], [(0, 0), (.12, .9), (.6, 1), (1, 0)], .35, .05, .75, 260)), (0, -6, golpe(60, .6, 7)), (.1, -12, soplo(.8, 400, 1400, 1, .4))))
pon('cae', -14, junta((0, 0, golpe(80, .4, 10, .4)), (.05, -3, d('cae', 0, .8)), (.2, -2, seno(392, 196, .7, 3.4, 1.2)), (.2, -9, seno(784, 392, .7, 4, 1.2))))
# ------------------------------------------------------------ changos y pájaros
def uh(f, q, largo=.12):
    return voz(largo, [(0, f), (.5, f * 1.35), (1, f * .95)], [([(0, 520), (.5, 900), (1, 600)], 260, 1), (1500, 400, .5), (3000, 500, .25)], [(0, 0), (.15, 1), (.7, .8), (1, 0)], .16, .03, .1, q)


pon('chango', -21, *[junta(*[(k * .135, -2 * (k % 2), uh(430 + 45 * i + 70 * (k % 2), 270 + i * 5 + k)) for k in V(3 + i % 2)]) for i in V(4)])
pon('chango_pega', -24, *[junta((0, 0, uh(640 + 50 * i, 290 + i, .08)), (.03, -3, golpe(190, .07, 44)), (.03, -5, d('golpe', i, 1.3))) for i in V(3)])
pon('chango_amigo', -15, junta(*[(k * .12, -1.5 * (k % 2), uh(470 + 60 * k, 300 + k, .13)) for k in V(5)], (.66, -3, tintin(1318.5, .6, 6, .6)), (.76, -3, tintin(1760, .8, 5, .6))))
def pio(f, notas, paso_, q):
    return junta(*[(k * paso_, -abs(g) * .6, seno(f * 2 ** (g / 12), f * 2 ** ((g + s) / 12), .075, 16)) for k, (g, s) in enumerate(notas)])


pon('pajaro', -33, pio(2900, [(0, 5), (4, -3), (0, 5), (7, -5)], .12, 1), pio(3600, [(0, -4), (0, -4), (0, -4)], .1, 2), pio(2500, [(0, 7), (7, 2), (3, -6)], .15, 3), pio(3200, [(0, 9), (9, -9)], .17, 4))
pon('gaviota', -32, *[junta(*[(k * .3, -3 * k, voz(.27, [(0, 1050 + 60 * i), (.25, 1420 + 60 * i), (1, 880)], [(1500, 500, 1), (2900, 600, .8), (4400, 700, .3)], [(0, 0), (.15, 1), (.6, .7), (1, 0)], .25, .03, .15, 310 + i + k)) for k in V(2 + i)]) for i in V(2)])
pon('buho', -30, *[junta((0, 0, seno(390 - 20 * i, 360 - 20 * i, .22, 4) * np.hanning(n(.22)) * 2), (.34, 0, seno(380 - 20 * i, 340 - 20 * i, .42, 3) * np.hanning(n(.42)) * 2)) for i in V(2)])
# ------------------------------------------------------------ cielo
def trueno(q, d_=2.6):
    r = np.random.default_rng(q)
    y = pico(filtra(r.standard_normal(n(d_)), 'low', 210, 2)) * np.exp(-tiempo(d_) * 1.5)
    e = np.ones(n(d_))
    for _ in range(7):
        a = r.uniform(0, d_ * .7); e += r.uniform(.4, 1.6) * np.exp(-((tiempo(d_) - a) / .12) ** 2)
    return sobre(pico(y * e) + .35 * np.pad(ruido(.5, [300, 3400], 7), (0, n(d_) - n(.5))), .004, .5)


pon('trueno', -10, *[trueno(330 + i) for i in V(3)])
# ------------------------------------------------------------ avisos y botones
pon('abre', -24, *[junta((0, 0, soplo(.12, 700, 2200, .5, .4)), (.03, -2, corcho(440 + 30 * i, .06))) for i in V(2)])
pon('cierra', -25, *[junta((0, 0, soplo(.11, 2000, 700, .5, .3)), (.02, -3, corcho(330 + 20 * i, .05))) for i in V(2)])
pon('toca', -25, *[junta((0, 0, corcho(600 + 40 * i, .04)), (0, -7, granos(.03, 6, 2500, 7000, 340 + i, .01, 200))) for i in V(3)])
pon('no', -20, *[junta((0, 0, seno(233 - 8 * i, 220 - 8 * i, .09, 14)), (.1, 0, seno(185 - 6 * i, 174 - 6 * i, .15, 10)), (0, -12, golpe(150, .06))) for i in V(2)])
pon('bien', -18, junta((0, 0, tintin(1046.5, .5, 7, .5)), (.08, 0, tintin(1318.5, .5, 7, .5)), (.16, 0, tintin(1568, .7, 6, .5))))
pon('amanece', -18, junta(*[(k * .13, -abs(k - 3) * .8, tintin(f, 1.0, 4, .4)) for k, f in enumerate((523.3, 659.3, 784, 1046.5, 1318.5))]))
pon('anochece', -18, junta(*[(k * .17, -k * .6, tintin(f, 1.1, 4, .3)) for k, f in enumerate((987.8, 784, 659.3, 493.9))]))
pon('plano', -15, junta((0, 0, soplo(.25, 1600, 5200, .6, .4)), *[(.2 + k * .09, -2, tintin(f, .8, 5, .6)) for k, f in enumerate((784, 987.8, 1174.7, 1568))]))
pon('se_pasa', -23, junta((0, 0, seno(660, 440, .22, 8)), (.1, -4, seno(440, 330, .22, 8))))
pon('despierta', -18, junta(*[(k * .15, -2, tintin(f, .9, 4, .4)) for k, f in enumerate((392, 523.3, 659.3))]))
# ------------------------------------------------------------ el aire de la isla: lazos que no se acaban
L = 6.0
parejo = lambda x, a: x * db(a) / np.sqrt(np.mean(filtra(x, 'high', 150) ** 2))
base = lambda b, o=1: pico(filtra(azar.standard_normal(n(L + .5)), 'band', b, o))
t = tiempo(L)
ola = lambda f, k: np.sin(2 * np.pi * np.round(f * L) / L * t + k)
mar = lazo(base([160, 900])) * (.5 + .5 * np.maximum(0, ola(.167, 0)) ** 1.5) + .6 * lazo(base([900, 4600])) * np.maximum(0, ola(.167, -.7)) ** 3 + .3 * lazo(base([300, 1500])) * (.5 + .5 * ola(.334, 2))
viento = lazo(base([180, 620])) * (1 + .5 * ola(.167, 0)) + .5 * lazo(base([700, 1700])) * (1 + .7 * ola(.334, 1))
hojas = .5 * viento + .35 * lazo(base([2200, 7000])) * (.5 + .5 * ola(.167, 1)) ** 2
grillos = np.zeros(n(L))
for f, ritmo, fase, g in ((4300, 3, 0, 1), (4750, 2.5, .2, .7), (3900, 2, .37, .5)):
    pulso = np.maximum(0, np.sin(2 * np.pi * np.round(ritmo * L) / L * t / 1 + fase * 6.28)) ** 4
    grillos += g * np.sin(2 * np.pi * np.round(f * L) / L * t) * pulso * (.5 + .5 * np.sin(2 * np.pi * np.round(31 * L) / L * t))
gotas = np.zeros(n(L + .5)); r_ = np.random.default_rng(350)
for _ in range(420):
    g = ruido(.012, [1400, 8000], 260) * r_.uniform(.1, .9); i = int(r_.integers(0, len(gotas) - len(g))); gotas[i:i + len(g)] += g
lluvia = lazo(base([900, 7500])) + .5 * lazo(base([250, 900])) + .5 * lazo(pico(gotas))
brasa = np.zeros(n(L + .5))
for _ in range(95):
    g = ruido(.016, [900, 6500], 200) * r_.uniform(.1, 1) ** 2; i = int(r_.integers(0, len(brasa) - len(g))); brasa[i:i + len(g)] += g
fuego = .35 * lazo(base([90, 480])) + 1.1 * lazo(pico(brasa))
for k, x, a in (('aire_mar', mar, -27), ('aire_hojas', hojas, -29), ('aire_noche', pico(grillos) + .1 * viento, -33), ('aire_lluvia', lluvia, -25), ('aire_viento', viento, -25), ('aire_fuego', fuego, -28)):
    y = np.clip(parejo(x, a), -.97, .97)
    clips[k] = [np.concatenate([y[-n(.03):], y, y[:n(.06)]])]

guarda('efectos', clips, {'orilla': .03}, 72)
