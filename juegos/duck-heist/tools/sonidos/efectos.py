"""Arma todos los efectos del juego y los deja en src/sonido/cinta/efectos.mp3 con su mapa.

  python3 baja.py carpeta          (baja las grabaciones libres; ver SONIDOS.md)
  venv/bin/python efectos.py carpeta [carpeta-de-pruebas]

Cada sonido lleva varias versiones y capas: el golpe (lo que truena), el cuerpo (lo que pesa) y la cola (de qué está hecho).
La regla de la casa es panadería, no polígono: corchos, migas, cáscaras, hule y cuacs. Lo de los guardias suena más sordo y más
grave que lo tuyo, para que se sepa quién disparó sin voltear.
"""
import sys
from hechos import *

BANCO = sys.argv[1]
PRUEBAS = sys.argv[2] if len(sys.argv) > 2 else None
guardadas, usadas = {}, set()


def r(ruta, d, tono=1.0, desde=0.0, sale=None, umbral=.07, banda=None, tipo='band'):
    """Un pedazo de grabación, desde donde pega el golpe, a pico 1. tono > 1 la hace más aguda y corta."""
    if ruta not in guardadas:
        ext = {'digital': '.mp3', 'varios': ''}.get(ruta.split('/')[0], '.ogg')
        guardadas[ruta] = lee(os.path.join(BANCO, ruta + ext)); usadas.add(ruta + ext)
    x = guardadas[ruta][n(desde):]
    i = max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * umbral)) - n(.003))
    x = x[i:i + int(d * tono * SR) + 2]
    if tono != 1:
        if tono > 1:
            x = filtra(x, 'low', SR / 2 / tono * .95, 4)
        x = np.interp(np.arange(0, len(x) - 1, tono), np.arange(len(x)), x)
    if banda:
        x = filtra(x, tipo, banda)
    return sobre(pico(x), .001, sale or d * .45)


def junto(x, t):
    """Estira o recorta para que dure t."""
    return sobre(np.pad(x, (0, max(0, n(t) - len(x))))[:n(t)], .0005, .03)


C, C2, M, K, RO, RP, B, P, BI, D = 'cien/', 'cien2/sfx100v2_', 'metal/', 'kenney/', 'rompe/bfh1_', 'rpg/', 'bang/', 'pan/', 'bicho/', 'digital/'
clips, metas = {}, {}


def pon(clave, oido, *ondas, tope=.96, largo=None):
    """Cada onda queda igual de fuerte al oído (en dB); si no cabe, se aplasta tantito en vez de tronar."""
    salida = []
    for x in ondas:
        x = filtra(x, 'high', 34, 2)
        x = sobre(x, .0006, min(.05, len(x) / SR * .3))
        for _ in range(4):
            x = x * db(oido - suena_a(x))
            if np.abs(x).max() > tope:
                x = np.tanh(x / tope * .96) * tope
        fin = len(x) - int(np.argmax(np.abs(x[::-1]) > db(-58)))
        x = sobre(x[:fin], .0004, .012)
        salida.append(x[:n(largo)] if largo else x)
    clips[clave] = salida
    metas[clave] = oido


def varias(f, *casos):
    return [f(*c) if isinstance(c, tuple) else f(c) for c in casos]


cuervo = lambda d, tono, desde=0.0: r('varios/cuervo.ogg', d, tono, desde, sale=.04)


def pato(d, base, semilla, ronco=.3, abre=1.0, real=-5):
    """El pollito: la garganta fabricada con la aspereza de un ave de verdad encima."""
    return junta((0, 0, cuac(d, base, ronco, abre, semilla)), (.012, real, cuervo(d * .92, base / 235, .32 * (semilla % 2))))


# ------------------------------------------------------------------ el pollito
pon('cuac', -15, *[cuarto(pato(d, b, s), -24, .25) for d, b, s in ((.19, 300, 1), (.165, 345, 2), (.21, 275, 3), (.15, 372, 4), (.24, 318, 5), (.18, 330, 6))])
pon('cuac_listo', -24, junta((0, -3, tintin(1318, .22, 18)), (.06, 0, tintin(1976, .3, 14)), (.05, -9, pato(.1, 430, 7))))
pon('herido', -13, *varias(lambda b, s, g: junta((0, 0, junto(voz(.26, [(0, b * 1.5), (.25, b * 1.2), (1, b * .55)], [([(0, 1100), (1, 620)], 280, 1), ([(0, 2200), (1, 1500)], 340, .8), (3400, 500, .3)], [(0, 1), (.4, .8), (1, 0)], .3, .035, .45, s), .28)),
                                                       (0, -3, golpe(95, .17)), (0, -9, r(g, .18))), (350, 11, C2 + 'hit_01'), (320, 12, RO + 'hit_06'), (370, 13, C + 'hit_03')))
pon('paso', -37, *varias(lambda q, t, f: junta((0, 0, r(q, .09, t, banda=[180, 3800])), (.004, -8, golpe(f, .05, 60, 0))),
                          (C2 + 'footstep_wet_01', 1.35, 150), (C2 + 'footstep_wet_02', 1.5, 165), (C2 + 'footstep_wet_03', 1.3, 140), (C2 + 'footstep_01', 1.5, 158), (C2 + 'footstep_02', 1.4, 146)))
pon('paso_hueco', -36, *varias(lambda q, t: r(q, .11, t), (C2 + 'footstep_wood_01', 1.5), (C2 + 'footstep_wood_02', 1.6), (C2 + 'footstep_wood_04', 1.45), (K + 'footstep02', 1.5), (K + 'footstep07', 1.35)))
pon('paso_lamina', -36, *varias(lambda q, t: junta((0, 0, r(q, .13, t)), (0, -8, golpe(170, .06, 50, 0))), (M + 'metal_sheet_02', .9), (M + 'metal_sheet_04', .85), (M + 'metal_sheet_05', .8), (C + 'metal_09', 1.4)))
pon('brinco', -21, *varias(lambda f, k, t: junta((0, 0, soplo(.2, f, f * 2.6, .5, .25, 1.4)), (.0, -7, r(k, .18, t)), (.01, -13, pato(.07, 480, 9))), (620, K + 'cloth2', 1.2), (560, K + 'cloth4', 1.35), (700, K + 'cloth1', 1.5)))
pon('brinco_listo', -29, junta((0, 0, soplo(.1, 900, 2600, .4, .5)), (.05, -2, corcho(880, .06))))

# ------------------------------------------------------------------ las trece armas de siempre
A = {}
A['quack_blaster'] = (-21, varias(lambda b, s, f: junta((0, -2, pato(.1, b, s, .2, 1.1, -8)), (0, 0, corcho(f)), (0, -6, golpe(150, .07, 48)), (.006, -15, r(P + 'crunch.3', .09, 1.3))), (470, 21, 560), (500, 22, 610), (445, 23, 520), (485, 24, 585)))
A['breadcrumb_shotgun'] = (-15, varias(lambda g, c1, c2, t: cuarto(junta((0, 0, golpe(88, .24, 20, .5)), (0, -3, r(g, .2, t)), (.004, -2, r(c1, .28, 1.25)), (.05, -9, r(c2, .3, 1.5)), (0, -6, soplo(.16, 2600, 500, .8, .04))), -22, .3),
                                       (B + 'shot_03', P + 'crunch.2', P + 'crunch.6', .9), (B + 'cannon_05', P + 'crunch.5', P + 'crunch.1', 1.2), (B + 'shot_01', P + 'crunch.7', P + 'crunch.4', .85)))
A['feather_gun'] = (-27, varias(lambda f, k, t: junta((0, 0, soplo(.075, f, f * .45, .6, .1)), (0, -5, r(k, .06, t)), (0, -8, corcho(f * .32, .03, 90))), (3000, K + 'cloth2', 2.0), (3400, K + 'handleSmallLeather2', 1.7), (2700, K + 'cloth4', 2.2), (3200, K + 'bookFlip3', 1.6), (2850, K + 'handleSmallLeather', 1.9)))
A['bread_boomerang'] = (-21, varias(lambda f, s, w: junta((0, 0, soplo(.36, f, f * 1.9, .42, .3) * (.55 + .45 * np.sin(2 * np.pi * 15 * tiempo(.36) + s))), (0, -4, r(w, .12, 1.1)), (0, -12, golpe(130, .1))), (700, 0, M + 'wood_hit_07'), (780, 1, M + 'wood_hit_05'), (640, 2, C + 'wooden_02')))
A['rubber_duck_cannon'] = (-19, varias(lambda b, s, f: junta((0, 0, hule(.17, b, s)), (0, -3, corcho(f, .09, 34)), (.01, -6, resorte(f * .7, .26, 13, 21, s)), (0, -7, golpe(110, .1))), (820, 31, 330), (900, 32, 360), (760, 33, 305)))
A['baguette_launcher'] = (-15, varias(lambda f, a, c: cuarto(junta((0, 0, seno(f * 2.4, f * .62, .34, 9, .4)), (0, -4, soplo(.3, 420, 1500, .7, .08)), (0, -5, r(a, .2, .8)), (.01, -10, r(c, .25))), -21, .35), (92, B + 'bang_07', P + 'crunch.5'), (84, B + 'bang_02', P + 'crunch.7'), (99, B + 'fw_05', P + 'crunch.6')))
A['quack_laser'] = (-28, varias(lambda f, s: junta((0, 0, chispa(f, f * 1.12, .12, 1.5, 1.6, 9)), (0, -7, voz(.11, f * .5, [(1300, 300, 1), (2600, 400, .6)], [(0, 0), (.15, 1), (.6, .8), (1, 0)], .05, .03, .2, s))), (520, 41), (545, 42), (500, 43), (560, 44), (533, 45)))
A['golden_egg_revolver'] = (-17, varias(lambda f, h, s: cuarto(junta((0, 0, r(s, .12, 1.25)), (0, -3, golpe(105, .15, 24)), (.004, -5, tintin(f, .5, 9, .9)), (.008, -11, r(h, .15, 1.2))), -23, .3), (1568, RO + 'glass_hit_01', B + 'shot_02'), (1661, C + 'glass_02', B + 'shot_03'), (1480, RO + 'glass_hit_02', B + 'shot_02')))
A['tactical_toaster'] = (-22, varias(lambda q, t, f, g: junta((0, 0, r(q, .16, t)), (.012, -6, resorte(f, .16, 20, 27, 5)), (.0, -5, golpe(140, .08, 40)), (.02, -14, tintin(g, .25, 16)), (.0, -12, r(P + 'crunch.3', .1, 1.4))), (M + 'metal_spring_01', 1.1, 420, 2093), (M + 'metal_spring_02', 1.0, 450, 2217), (K + 'metalLatch', .9, 400, 1976)))
A['egg_cannon'] = (-18, varias(lambda f, h, m: junta((0, 0, corcho(f, .12, 26)), (0, -3, golpe(120, .14)), (.012, -5, r(h, .14, 1.35)), (.02, -7, r(m, .2, 1.2))), (300, RO + 'glass_hit_01', RP + 'creature_slime_03'), (330, C + 'glass_03', RP + 'creature_slime_01'), (275, C + 'glass_01', BI + 'spit_03')))
A['baguette_sniper'] = (-12, varias(lambda q, c, f: cuarto(junta((0, 0, r(q, .3, 1.1)), (0, -2, r(c, .2, .9)), (0, -2, golpe(f, .3, 13, .8)), (.02, -7, soplo(.5, 4200, 600, .7, .03, 2))), -15, .6, 3600), (B + 'cannon_03', M + 'wood_breaking_02', 70), (B + 'cannon_04', M + 'wood_hit_02', 64), (B + 'cannon_05', M + 'wood_breaking_01', 76)))
A['plasma_baker'] = (-14, varias(lambda l, f, t: cuarto(junta((0, 0, r(l, .55, t)), (0, -2, seno(f * 2, f, .5, 7, .5)), (0, -5, soplo(.45, 300, 2400, .8, .2)), (.0, -11, chispa(f * 5, f * 2.2, .35, 2.02, 2.5, 8))), -20, .4), (RP + 'spell_fire_02', 62, 1.1), (RP + 'spell_fire_06', 58, 1.0), (RP + 'spell_fire_04', 66, 1.15)))
A['homing_crumbs'] = (-28, varias(lambda f, c: junta((0, 0, seno(f, f * 1.5, .09, 30)), (0, -5, r(c, .08, 1.6)), (.03, -6, seno(f * 1.5, f * 1.9, .06, 40))), (880, P + 'crunch.3'), (988, P + 'crunch.4'), (932, P + 'crunch.6'), (1047, P + 'crunch.3')))
for k, (v, xs) in A.items():
    pon('arma_' + k, v, *xs)

# ------------------------------------------------------------------ lo que disparan los guardias
pon('malo_bala', -25, *varias(lambda q, t, f: junta((0, 0, golpe(f, .1, 34, .2)), (0, -2, r(q, .12, t, banda=[160, 2600]))), (B + 'shot_01', .8, 135), (B + 'bang_08', 1.1, 120), (B + 'bang_10', 1.2, 145), (C + 'hit_04', 1.0, 128)))
pon('malo_escopeta', -19, *varias(lambda q, t, f: cuarto(junta((0, 0, golpe(f, .2, 20, .4)), (0, -1, r(q, .25, t, banda=3200, tipo='low'))), -22, .25), (B + 'cannon_01', .9, 82), (B + 'bang_01', .95, 76), (B + 'bang_09', 1.0, 88)))
pon('malo_masa', -24, *varias(lambda q, t: junta((0, 0, r(q, .2, t)), (0, -3, golpe(120, .1, 30, 0))), (RP + 'creature_slime_02', 1.0), (BI + 'spit_01', .9), (RP + 'creature_slime_01', .85)))
pon('malo_moneda', -25, *varias(lambda f, k: junta((0, 0, tintin(f, .16, 24, 1)), (0, -4, r(k, .1, 1.1)), (0, -6, golpe(160, .06, 50))), (1245, M + 'keys_03'), (1109, M + 'keys_02'), (1319, RP + 'item_misc_01')))
pon('malo_rayo', -25, *varias(lambda a, b, m: junta((0, 0, chispa(a, b, .14, m, 3.5, 15)), (0, -6, golpe(150, .06, 50))), (1300, 420, 1.41), (1180, 380, 1.33), (1420, 460, 1.5)))
pon('malo_lejos', -16, *varias(lambda q, f: cuarto(junta((0, 0, r(q, .3, .9)), (0, -2, golpe(f, .22, 16, .7)), (.0, -6, soplo(.3, 3600, 700, .6, .03, 2))), -17, .45, 3000), (B + 'shot_02', 78), (B + 'cannon_02', 70), (B + 'cannon_04', 74)))
pon('malo_pluma', -26, *varias(lambda f, k: junta((0, 0, soplo(.14, f, f * .5, .5, .15)), (0, -6, r(k, .1, 1.3)), (0, -8, golpe(170, .05, 60))), (2200, K + 'cloth2'), (1900, K + 'cloth4'), (2500, K + 'bookFlip3')))
pon('malo_plato', -25, *varias(lambda q, t: junta((0, 0, r(q, .2, t)), (0, -5, soplo(.18, 900, 1600, .4, .3))), (C + 'dishes_02', 1.1), (C + 'dishes_04', 1.0), (C2 + 'glass_02', 1.1)))

# ------------------------------------------------------------------ golpes
pon('golpe', -25, *varias(lambda q, t, f: junta((0, 0, r(q, .11, t, banda=[120, 5200])), (0, -2, golpe(f, .08, 42, .1)), (.006, -13, r(K + 'cloth2', .1, 1.5))), (C2 + 'hit_02', 1.2, 150), (RO + 'hit_08', 1.0, 165), (C + 'hit_03', 1.1, 140), (RO + 'wood_hit_03', 1.2, 158), (RO + 'hit_06', 1.15, 147), (K + 'bookClose', .9, 153)))
pon('golpe_jefe', -23, *varias(lambda q, t, f, g: junta((0, 0, r(q, .16, t)), (0, -1, golpe(f, .14, 24, .3)), (.0, -9, r(g, .12, 1.2))), (RO + 'metal_hit_04', 1.0, 95, C + 'hit_02'), (C + 'metal_03', 1.1, 88, C + 'hit_01'), (RO + 'hit_06', .8, 102, RO + 'hit_04'), (C + 'metal_06', 1.2, 92, RO + 'hit_01')))
pon('metal', -21, *varias(lambda q, t, f: junta((0, 0, r(q, .2, t)), (.006, -6, seno(f * 1.5, f, .22, 13, .7)), (0, -8, golpe(190, .05, 60))), (RO + 'metal_hit_02', 1.2, 2100), (M + 'metal_hit_04', 1.0, 2500), (M + 'hammer_04', 1.0, 1850), (C + 'metal_02', .8, 2300), (RO + 'metal_hit_06', 1.1, 2000)))
pon('escudo', -20, *varias(lambda q, t, f: cuarto(junta((0, 0, r(q, .3, t)), (0, -3, golpe(f, .14, 22)), (.0, -10, tintin(f * 7.1, .35, 11, .8))), -24, .25), (M + 'metal_sheet_03', .9, 120), (M + 'metal_sheet_01', .8, 112), (M + 'metal_sheet_06', .95, 128)))
pon('critico', -17, *varias(lambda c, q, f: junta((0, 0, r(c, .2, 1.3)), (0, -3, r(q, .1)), (0, -3, golpe(125, .12, 26)), (.012, -7, tintin(f, .3, 15, .7))), (P + 'crunch.2', RO + 'hit_10', 1760), (P + 'crunch.4', RO + 'hit_03', 1865), (P + 'crunch.1', C + 'shot_02', 1661)))
pon('pared', -33, *varias(lambda q, t: r(q, .08, t), (RO + 'rock_falling_06', 1.0), (RO + 'hit_05', .8), (RP + 'item_stone_02', .7), (RO + 'rock_hit_01', .8), (P + 'crunch.3', 1.6)))
pon('rebote', -23, *varias(lambda f, s: junta((0, 0, resorte(f, .2, 16, 23, s)), (0, -3, corcho(f * 1.6, .06, 50)), (0, -8, hule(.07, f * 3.2, s))), (270, 51), (300, 52), (245, 53), (330, 54)))
pon('regresa', -25, *varias(lambda f: junta((0, 0, soplo(.2, f, f * 2.2, .4, .75)), (.15, -3, r(M + 'wood_hit_07', .07, 1.3))), (800,), (900,)))
pon('cae', -20, *varias(lambda b, s, k, g: junta((0, -1, junto(voz(.3, [(0, b * 1.35), (.2, b * 1.2), (1, b * .48)], [([(0, 900), (1, 480)], 260, 1), ([(0, 1700), (1, 1050)], 320, .8), (2700, 420, .25)], [(0, .4), (.06, 1), (.5, .6), (1, 0)], .35, .03, .6, s), .3)),
                                                     (0, -2, r(g, .14)), (.02, -5, soplo(.22, 1500, 420, .7, .06)), (.13, -6, r(k, .2, 1.1)), (.14, -6, golpe(90, .12))),
                          (235, 61, K + 'dropLeather', C2 + 'hit_01'), (205, 62, K + 'cloth3', RO + 'hit_06'), (260, 63, K + 'cloth1', C + 'hit_03'), (220, 64, K + 'dropLeather', RO + 'hit_08'), (190, 65, K + 'cloth3', C + 'hit_04')))
pon('cae_maquina', -20, *varias(lambda q, c, f: junta((0, 0, r(q, .4)), (0, -3, chispa(f, f * .2, .36, 1.5, 5, 7)), (.04, -5, r(c, .35)), (0, -3, golpe(100, .14))), (RO + 'metal_falling_02', C + 'metal_02', 900), (RO + 'metal_falling_01', M + 'tools_08', 760)))

# ------------------------------------------------------------------ explosiones
def truena(q, q2, c, f, d, sala, t=1.0):
    return cuarto(junta((0, 0, r(q, d, t)), (.006, -3, r(q2, d, t * .8)), (0, 1, golpe(f, d * .7, 8 / d * .5, .5)), (.03, -6, r(c, .6, 1.1)), (.0, -5, soplo(d, 1800, 180, .9, .02, 1.6))), -17, sala, 2600)


pon('truena', -11, truena(B + 'bang_02', B + 'bang_04', P + 'crunch.7', 62, .6, .5), truena(B + 'bang_06', B + 'fw_05', P + 'crunch.2', 58, .6, .5), truena(B + 'bang_07', B + 'fw_06', P + 'crunch.6', 66, .6, .5))
pon('truena_chica', -16, *varias(lambda q, c, f: cuarto(junta((0, 0, r(q, .3, 1.25)), (0, -1, golpe(f, .2, 16, .5)), (.01, -4, r(c, .3, 1.2))), -21, .3), (B + 'bang_05', P + 'crunch.5', 92), (B + 'cannon_02', P + 'crunch.1', 84), (B + 'bang_09', P + 'crunch.4', 98)))
pon('truena_grande', -8, truena(B + 'bang_01', B + 'cannon_01', RO + 'rock_falling_01', 46, .9, .9, .8), truena(B + 'bang_06', B + 'bang_03', RO + 'falling_05', 42, .95, .9, .75))

# ------------------------------------------------------------------ muebles que se rompen
pon('rompe_ligero', -18, *varias(lambda a, b, t: junta((0, 0, r(a, .3, t)), (.05, -3, r(b, .35)), (0, -3, golpe(120, .12))), (M + 'wood_breaking_01', RO + 'wood_falling_02', 1.0), (RO + 'wood_breaking_03', M + 'wood_falling_02', .9), (RO + 'breaking_02', M + 'wood_falling_04', .9)))
pon('rompe_madera', -17, *varias(lambda a, b, t: junta((0, 0, r(a, .35, t)), (.06, -3, r(b, .45)), (0, -2, golpe(95, .16))), (M + 'wood_breaking_02', M + 'wood_falling_05', .85), (RO + 'wood_breaking_04', M + 'wood_falling_01', .8), (RO + 'breaking_03', RO + 'wood_falling_01', .9)))
pon('rompe_metal', -17, *varias(lambda a, b, t: junta((0, 0, r(a, .35, t)), (.05, -4, r(b, .5)), (0, -2, golpe(90, .16))), (RO + 'metal_hit_03', RO + 'metal_falling_02', .9), (M + 'metal_sheet_03', M + 'metal_falling_02', .9), (M + 'metal_slam_01', RO + 'metal_falling_01', 1.0)))
pon('rompe_piedra', -15, *varias(lambda a, b: junta((0, 0, r(a, .4, .85)), (.06, -2, r(b, .6, .9)), (0, 0, golpe(70, .22))), (RO + 'rock_breaking_01', RO + 'rock_falling_03'), (RO + 'rock_breaking_03', RO + 'rock_falling_01')))
pon('rompe_vidrio', -19, *varias(lambda a, b: junta((0, 0, r(a, .35)), (.08, -5, r(b, .5))), (RO + 'glass_breaking_01', RO + 'glass_falling_04'), (RO + 'glass_breaking_02', RO + 'glass_falling_02')))

# ------------------------------------------------------------------ puertas y pisos
pon('puerta_cierra', -14, *varias(lambda a, b: cuarto(junta((0, -8, r(C2 + 'metal_01', .2, .8)), (.07, 0, r(a, .35, .8)), (.07, -1, golpe(66, .26, 14)), (.16, -4, r(b, .2, .85)), (.17, -8, golpe(110, .1))), -17, .5, 3000), (C + 'metal_08', M + 'metal_close_01'), (M + 'metal_slam_01', K + 'metalLatch')))
pon('puerta_abre', -18, *varias(lambda a, b: cuarto(junta((0, -3, r(a, .25)), (.1, 0, r(b, .22, .9)), (.1, -4, golpe(110, .12)), (.14, -7, soplo(.3, 400, 1300, .6, .4))), -19, .4), (M + 'lock_open_01', M + 'metal_open_01'), (C + 'key_open_01', C + 'door_open')))
pon('puerta_pasa', -25, *varias(lambda a, t: junta((0, 0, r(a, .3, t)), (0, -6, soplo(.25, 500, 900, .5, .4))), (K + 'doorOpen_1', 1.5), (C2 + 'door_05', 1.0), (K + 'doorClose_1', 1.2)))
pon('puerta_dorada', -23, junta((0, -3, r(K + 'doorOpen_1', .3, 1.4)), (.02, 0, tintin(880, .7, 7, .7)), (.09, -2, tintin(1318.5, .8, 6, .7)), (.16, -4, tintin(1760, .8, 6, .6))))
pon('puerta_verde', -24, junta((0, -3, r(K + 'doorOpen_1', .25, 1.6)), (.03, 0, tintin(1046.5, .6, 8, .9)), (.15, -1, tintin(1318.5, .7, 7, .9))))
pon('escalera', -20, cuarto(junta(*[(i * .13, -i * 1.2, r(q, .14, 1.05 - i * .06)) for i, q in enumerate((K + 'footstep04', K + 'footstep05', K + 'footstep06', K + 'footstep09', K + 'footstep01'))], (.1, -11, soplo(.8, 900, 260, .6, .2))), -14, .6))
pon('camioneta', -20, junta((0, 0, r(M + 'metal_sheet_06', .5, .7)), (.1, -3, golpe(80, .2)), (.25, -5, r(C2 + 'metal_01', .4))))

# ------------------------------------------------------------------ lo que recoges
pon('moneda', -26, *varias(lambda f, k: junta((0, 0, tintin(f, .22, 17, 1)), (.045, -1, tintin(f * 1.335, .28, 14, 1)), (0, -8, r(k, .12, 1.1))), (1397, RP + 'item_coins_01'), (1480, RP + 'item_coins_02'), (1319, RP + 'item_coins_03'), (1568, K + 'handleCoins2'), (1430, RP + 'item_coins_01')))
pon('monedas', -20, *varias(lambda q, d: junta((0, 0, r(q, d)), (.02, -9, tintin(1568, .3, 12)), (.1, -9, tintin(2093, .35, 11))), (RP + 'item_coins_04', .7), (K + 'handleCoins', .6)))
pon('recoge', -23, *varias(lambda f, q: junta((0, -2, r(q, .14, 1.2)), (.01, 0, corcho(f, .07, 40)), (.05, -4, tintin(f * 2, .3, 15, .6)), (.11, -5, tintin(f * 3, .35, 13, .6))), (523, RP + 'item_wood_02'), (587, RP + 'item_misc_03')))
pon('llave', -20, junta((0, 0, r(M + 'keys_03', .35)), (.06, -6, tintin(1318.5, .5, 9)), (.15, -6, tintin(1975.5, .6, 8))))
pon('equipa', -21, *varias(lambda a, b: junta((0, 0, r(a, .25)), (.07, -2, r(b, .2)), (.07, -6, golpe(120, .09)), (.1, -12, tintin(1568, .3, 14))), (K + 'beltHandle2', K + 'metalLatch'), (K + 'clothBelt2', M + 'metal_open_01')))
pon('cambia_arma', -24, *varias(lambda a, b: junta((0, 0, r(a, .16, 1.15)), (.07, -1, r(b, .12)), (.07, -7, golpe(140, .07))), (K + 'drawKnife3', K + 'metalClick'), (K + 'handleSmallLeather2', C + 'switch_01')))
pon('cura', -21, junta((0, -3, r(P + 'crunch_8', .2, 1.2)), (.14, -5, r(P + 'crunch_7', .2, 1.2)), (.2, 0, tintin(784, .6, 7, .4)), (.3, -1, tintin(987.8, .6, 7, .4)), (.4, -2, tintin(1174.7, .8, 6, .4))))
pon('niega', -22, junta((0, 0, voz(.12, 165, [(520, 200, 1), (1100, 240, .5)], [(0, 0), (.1, 1), (.7, .8), (1, 0)], .1, .01, .3, 71)), (.14, 0, voz(.18, 138, [(480, 200, 1), (1000, 240, .5)], [(0, 0), (.08, 1), (.6, .7), (1, 0)], .1, .01, .3, 72)), (0, -6, golpe(110, .08))))
pon('tira', -24, *varias(lambda f: junta((0, 0, soplo(.22, f, f * 2, .5, .35)), (0, -5, r(K + 'cloth4', .2, 1.3))), (600,), (700,)))

# ------------------------------------------------------------------ menús
pon('ui_mueve', -33, *varias(lambda q, t, f: junta((0, 0, r(q, .05, t)), (0, -6, corcho(f, .035, 90))), (M + 'wood_hit_05', 1.5, 640), (M + 'wood_hit_07', 1.6, 680), (C2 + 'wood_04', 1.4, 610), (C + 'switch_01', 1.1, 655)))
pon('ui_elige', -27, *varias(lambda f, q: junta((0, 0, corcho(f, .07, 42)), (0, -3, r(q, .09, 1.1)), (.035, -5, tintin(f * 2.5, .22, 20, .5))), (523, M + 'wood_hit_07'), (554, M + 'wood_hit_05')))
pon('ui_regresa', -28, *varias(lambda f, q: junta((0, 0, seno(f * 1.5, f * .8, .09, 26)), (0, -3, r(q, .09, .95))), (440, M + 'wood_hit_09'), (415, K + 'bookPlace1')))
pon('ui_abre', -28, *varias(lambda q, t: junta((0, 0, r(q, .25, t)), (.03, -8, corcho(500, .05))), (K + 'bookFlip2', 1.1), (C + 'paper_04', 1.2)))
pon('sello', -17, cuarto(junta((0, 0, r(M + 'wood_slam_01', .2)), (0, -2, golpe(85, .18)), (.02, -8, r(C + 'paper_03', .3))), -20, .3))

# ------------------------------------------------------------------ avisos
pon('aviso_mira', -22, junta((0, 0, tintin(1865, .16, 26, .3)), (.1, 1, tintin(2489, .22, 20, .3)), (0, -9, r(C + 'switch_02', .06))))
pon('aviso_carga', -18, *varias(lambda b, s: junta((0, 0, voz(.3, [(0, b), (1, b * 1.9)], [([(0, 420), (1, 900)], 240, 1), ([(0, 1100), (1, 1900)], 320, .7)], [(0, 0), (.15, .6), (.85, 1), (1, 0)], .45, .04, .7, s)), (0, -4, soplo(.3, 260, 1100, .6, .85))), (82, 81), (92, 82)))
pon('aviso_camara', -21, junta(*[(i * .15, 0, sobre(np.sign(seno(f, f, .11, 1)) * .3 + seno(f, f, .11, 1) * .6, .004, .02)) for i, f in enumerate((988, 1319))], (.3, -3, sobre(seno(988, 988, .14, 4), .004, .05))))
def alarma(vueltas, f0=560, f1=920, d=.5):
    f = np.concatenate([np.concatenate([f0 * (f1 / f0) ** (np.linspace(0, 1, n(d * .62)) ** .7), f1 * (f0 / f1) ** np.linspace(0, 1, n(d * .38))]) for _ in range(vueltas)])
    fase = 2 * np.pi * np.cumsum(f) / SR
    return sobre(filtra(np.tanh(2.2 * np.sin(fase) + .8 * np.sin(2 * fase)), 'band', [480, 3400]), .02, .15)
pon('sirena', -16, cuarto(alarma(3, 560, 920, .56), -14, .7, 3600))
pon('patrullas', -20, cuarto(alarma(4, 640, 1180, .72) * np.interp(np.linspace(0, 1, n(.72 * .62) * 4 + n(.72 * .38) * 4), [0, .5, 1], [.35, 1, .7]), -10, .9, 2600))
pon('tic', -23, junta((0, 0, r(C + 'switch_01', .06, 1.2)), (0, -3, tintin(1480, .1, 40, .3))), junta((0, 0, r(C + 'switch_01', .06, 1.0)), (0, -3, tintin(1175, .1, 40, .3))))
pon('corazon', -27, junta((0, 0, golpe(64, .16, 22, 0)), (.19, -3, golpe(54, .2, 18, 0)), (0, -18, r(K + 'bookPlace3', .1, .8))))
pon('apagon', -15, junta((0, 0, filtra(np.tanh(3 * seno(620, 48, .5, 3, .6)), 'low', 2400)), (0, -3, r(C + 'switch_02', .07)), (0, -4, chispa(2400, 300, .2, 1.7, 6, 10)), (.1, -5, golpe(60, .3))))
pon('guardias_llegan', -19, junta((0, 0, alarma(1, 700, 1050, .4)), (.05, -5, graznido(.3, 170, 84)), (.3, -7, graznido(.26, 196, 85))))

# ------------------------------------------------------------------ jefes
def ruge(b, s, g):
    return cuarto(junta((0, 0, junto(voz(1.0, [(0, b * .8), (.18, b * 1.25), (.45, b * 1.1), (1, b * .55)], [([(0, 380), (.2, 820), (1, 430)], 260, 1), ([(0, 900), (.2, 1500), (1, 950)], 340, .9), (2600, 500, .4)], [(0, 0), (.08, 1), (.5, .85), (1, 0)], .5, .045, .75, s), 1.0)),
                        (.02, -4, r(g, .7, .8)), (0, -1, golpe(44, .6, 6, .2)), (.04, -7, r('varios/cuervo.ogg', .5, .55))), -12, .9, 2600)
pon('ruge', -9, ruge(112, 91, RP + 'creature_roar_02'), ruge(98, 92, RP + 'creature_roar_03'))
def fase(b, s, d):
    return cuarto(junta((0, 0, junto(voz(d, [(0, b), (.3, b * 1.5), (1, b * .8)], [([(0, 500), (.3, 900), (1, 500)], 260, 1), ([(0, 1100), (.3, 1700), (1, 1100)], 340, .8)], [(0, 0), (.1, 1), (.6, .7), (1, 0)], .45, .04, .7, s), d)), (0, 0, golpe(55, .35, 9, .5)), (0, -5, r(C + 'metal_08', .5, .7))), -14, .7, 2800)
pon('fase_mini', -16, fase(190, 93, .4)); pon('fase_sub', -14, fase(160, 94, .5)); pon('fase_jefe', -11, fase(128, 95, .7))
pon('cae_jefe', -8, cuarto(junta((0, 0, r(B + 'bang_06', .6, .8)), (0, 0, golpe(44, .8, 5, .4)), (.05, -3, junto(voz(1.1, [(0, 190), (.1, 240), (1, 62)], [([(0, 900), (1, 380)], 260, 1), ([(0, 1700), (1, 850)], 320, .8)], [(0, 0), (.06, 1), (.7, .6), (1, 0)], .4, .04, .7, 96), 1.1)), (.35, -4, r(RO + 'metal_falling_01', .7, .8)), (.7, -3, r(B + 'bang_03', .5, .7)), (.72, -2, golpe(50, .4, 9)), (.85, -8, r(M + 'metal_falling_01', 1.1, .9))), -13, 1.0, 2800))
pon('modulo', -12, truena(B + 'bang_05', M + 'metal_slam_01', RO + 'metal_falling_02', 74, .5, .4))
pon('j_maletas', -19, junta(*[(t, g, r(q, .2, s)) for t, g, q, s in ((0, 0, K + 'dropLeather', .9), (.09, -1, M + 'wood_hit_08', .8), (.17, -2, K + 'dropLeather', .75), (.24, -3, C + 'wooded_box_open', .9))], (.02, -3, golpe(90, .15))))
pon('j_tope', -19, junta((0, 0, r(RO + 'metal_hit_05', .2)), (0, -2, golpe(105, .15))))
def silba(f, d, perla=27, fuerza=.3, semilla=1):
    t = tiempo(d)
    x = sum(g * np.sin(2 * np.pi * np.cumsum(f * q * (1 + .012 * np.sin(2 * np.pi * perla * t))) / SR) for q, g in ((1, 1), (1.043, .7), (2.02, .2)))
    return sobre(x * (1 - fuerza + fuerza * np.sin(2 * np.pi * perla * t)) + .5 * ruido(d, [f * .8, f * 1.5], .5), .008, .03)
pon('j_silbatazo', -17, junta((0, 0, silba(2250, .12)), (.16, 1, silba(2250, .34))))
pon('j_perfora', -16, junta((0, 0, r(C + 'switch_02', .07, .7)), (.0, 0, golpe(84, .2)), (.07, -2, r(RO + 'metal_hit_04', .15)), (.09, -7, r(C + 'paper_03', .2, 1.3))))
pon('j_campana', -21, *varias(lambda f: tintin(f, .7, 6, 1), (1568,), (1760,), (1397,)))
pon('j_destapa', -20, junta(*[(t, g, tintin(f, .5, 8, 1)) for t, g, f in ((0, 0, 1318.5), (.08, 0, 1760), (.16, 0, 2637))], (0, -4, r(C + 'pot_02', .3, 1.1))))
pon('j_truena', -12, truena(B + 'cannon_02', B + 'bang_04', C + 'dishes_01', 70, .5, .4))
vapor = lambda d, a=.06: sobre(ruido(d, [1800, 9000], .1) * np.interp(np.linspace(0, 1, n(d)), [0, a, .6, 1], [0, 1, .6, 0]) + .3 * ruido(d, [500, 1600], .1) * np.linspace(1, 0, n(d)), .01, .1)
pon('j_vapor', -18, vapor(.9), vapor(1.0, .12))
def locomotora(d, fs=(311, 370, 466, 554)):
    t = tiempo(d)
    f = np.interp(t, [0, .12, d * .8, d], [.94, 1, 1, .955])
    x = sum(np.sin(q * 2 * np.pi * np.cumsum(f) / SR + i) + .35 * np.sin(2 * q * 2 * np.pi * np.cumsum(f) / SR) + .15 * np.sin(3 * q * 2 * np.pi * np.cumsum(f) / SR) for i, q in enumerate(fs))
    return sobre(pico(x) + .25 * ruido(d, [900, 5000], .1), .06, .18)
pon('silbato', -15, cuarto(locomotora(.75), -12, .8, 3200)); pon('silbato_doble', -15, cuarto(junta((0, 0, locomotora(.24)), (.32, 0, locomotora(.7))), -12, .8, 3200))
def chilla(d, f0, f1, semilla=1, grava=-8):
    s = np.random.default_rng(semilla); t = tiempo(d)
    w = pico(filtra(s.standard_normal(len(t) + 4000), 'low', 22)[4000:])
    x = sum(g * np.sin(2 * np.pi * np.cumsum(f0 * q * (f1 / f0) ** (t / d) * (1 + .012 * w)) / SR) for q, g in ((1, 1), (1.19, .6), (2.03, .4), (2.9, .25)))
    return sobre(pico(x * (.7 + .3 * w)) + db(grava) * ruido(d, [500, 4200], .2), .04, .2)
pon('j_freno', -14, junta((0, 0, chilla(.8, 2100, 1450, 3)), (.0, -3, golpe(70, .3, 9)), (.6, -2, golpe(80, .2, 14, .8)), (.6, -4, r(C + 'metal_08', .4, .8))))
pon('j_caldera', -12, cuarto(junta((0, 0, golpe(50, .7, 6, .3)), (0, -2, r(C + 'gong_02', .6, .7)), (.05, -4, vapor(.7))), -15, .6))
pon('j_palanca', -19, junta((0, 0, r(K + 'metalLatch', .1, .8)), (.05, -2, r(C + 'metal_07', .2, 1.1)), (.05, -4, golpe(100, .1))))

# ------------------------------------------------------------------ el tren y su techo
pon('tunel', -12, cuarto(junta((0, 0, golpe(48, .7, 5, .1)), (0, -2, soplo(1.1, 1400, 160, .9, .12))), -9, .9, 1400))
pon('curva_aviso', -21, junta((0, 0, tintin(1480, .25, 16, .9)), (.2, 0, tintin(1480, .35, 12, .9)), (.05, -12, chilla(.4, 1900, 1950, 5))))
pon('curva', -20, chilla(1.1, 1750, 1500, 6, -5))
pon('frenon_aviso', -20, junta(*[(i * .14, 0, r(q, .12, .9 - .04 * i)) for i, q in enumerate((M + 'wood_hit_08', M + 'wood_hit_09', M + 'wood_hit_08', M + 'wood_hit_09'))], (.0, -11, chilla(.5, 1500, 1700, 7))))
pon('frenon', -9, cuarto(junta((0, 0, chilla(.85, 2200, 1250, 8)), (.3, 0, golpe(52, .6, 7, .6)), (.3, -3, r(M + 'metal_slam_01', .3, .7)), (.36, -6, r(RO + 'falling_05', .6))), -15, .6))
pon('campana', -19, *[junta(*[(i * .34, -i, tintin(1174.7, .8, 5, 1)) for i in range(3)])])
pon('viga', -12, junta((0, 0, soplo(.6, 260, 620, .7, .45)), (.18, -1, seno(230, 82, .4, 5)), (.27, -4, golpe(70, .25, 12, 0))))
pon('viento', -27, soplo(1.5, 380, 620, .5, .45), soplo(1.7, 520, 340, .5, .5))
pon('jala', -19, *varias(lambda a, s: junta((0, 0, chilla(.22, 620, 780, s, -3)), (0, -2, r(a, .2, .8)), (.13, -2, golpe(105, .1))), (C + 'metal_03', 9), (C + 'metal_07', 10)))
pon('suelta', -10, cuarto(junta((0, 0, r(M + 'metal_slam_01', .3, .75)), (0, 0, golpe(50, .5, 8, .8)), (.02, -4, r(C + 'metal_08', .6, .8)), (.15, -6, vapor(1.0))), -15, .6))

# ------------------------------------------------------------------ bóveda del principio y Rosca
pon('motor', -16, junta((0, 0, filtra(np.tanh(2 * (seno(54, 62, .75, .6) + .5 * seno(108, 124, .75, .6))), 'low', 900) * (.75 + .25 * np.sin(2 * np.pi * 19 * tiempo(.75)))), (0, -4, r(C + 'machine_01', .5, .7)), (0, -8, ruido(.75, [300, 1800], .6))))
pon('cerrojos', -12, cuarto(junta(*[(i * .085, -i * .8, r(q, .2, .85)) for i, q in enumerate((M + 'metal_close_01', C + 'metal_07', C + 'metal_03', C + 'metal_08'))], (.25, 0, golpe(62, .3))), -15, .6, 3000))
pon('revela', -17, cuarto(junta((0, 0, soplo(.7, 300, 2600, .7, .7)), *[(.2 + i * .07, -3, tintin(f, .7, 6, .7)) for i, f in enumerate((587.3, 740, 880, 1174.7))]), -13, .7))
pon('autoriza', -20, junta(*[(i * .07, 0, tintin(f, .4, 9, .6)) for i, f in enumerate((784, 987.8, 1174.7, 1568))]))
pon('r_muneco', -17, junta(*[(i * .09, 0, tintin(f, .6, 7, .8)) for i, f in enumerate((523.3, 659.3, 784, 1046.5, 1318.5, 1568))], (.55, -6, pato(.14, 430, 97)), (.5, -8, tintin(2093, .9, 4, .8))))
pon('r_lista', -21, junta(*[(i * .085, 0, r(C + 'pot_01', .12, 1.1 + .1 * (i % 2))) for i in range(5)], (.1, -4, vapor(.6))))
pon('r_abre', -18, junta((0, 0, r(C + 'pot_02', .35)), (.03, -2, vapor(.8)), *[(.12 + i * .08, -5, tintin(f, .4, 9)) for i, f in enumerate((659.3, 784, 987.8))]))

# ------------------------------------------------------------------ el aire de cada lugar: lazos que no se acaban
def parejo(x, a):
    """Un lazo no lleva golpe: se mide por su volumen parejo."""
    return x * db(a) / np.sqrt(np.mean(filtra(x, 'high', 150) ** 2))


def zumbido(d, fs, tiembla=.3):
    t = tiempo(d)
    return sum(g * np.sin(2 * np.pi * np.round(f * d) / d * t) for f, g in fs) * (1 + tiembla * np.sin(2 * np.pi * t / d))


L = 4.0
base = lambda banda: filtra(azar.standard_normal(n(L + .5)), 'band', banda, 1)
aires = {
    'aire_banco': lazo(pico(base([120, 700])) + .25 * pico(r(C2 + 'loop_highway', L + .5, 1, 3)[:n(L + .5)] if len(r(C2 + 'loop_highway', L + .5, 1, 3)) >= n(L + .5) else base([300, 900]))) + .14 * zumbido(L, ((120, 1), (240, .5), (360, .2))),
    'aire_horno': lazo(pico(base([70, 420]))) + .3 * zumbido(L, ((98, 1), (147, .5)), .5) + .5 * pico(junto(junta(*[(azar.uniform(.1, L - .3), -azar.uniform(0, 14), r(P + 'crunch.3', .05, 1.8, banda=[1500, 7000])) for _ in range(16)]), L)),
    'aire_boveda': .9 * zumbido(L, ((55, 1), (82.5, .7), (110.25, .5), (220.5, .16), (331, .08)), .35) + .35 * lazo(pico(base([200, 900]))),
}
# El tren: dos ruedas, hueco, dos ruedas, sobre el rumor de la vía.
rueda = lambda g: junta((0, 0, r(C + 'metal_06', .14, .9)), (0, 1, golpe(74, .14, 22)), (0, g, r(M + 'wood_hit_09', .12, .8)))
via = np.zeros(n(L))
for k in range(4):
    for t, g in ((.0, -2), (.13, -4), (.5, -7), (.63, -9)):
        x = rueda(-6) * db(g); i = n(k * 1.0 + t); via[i:i + len(x)] += x[:len(via) - i]
aires['aire_tren'] = .8 * pico(via) + .5 * lazo(pico(base([60, 420]))) + .1 * lazo(pico(base([900, 3000])))
v = azar.standard_normal(n(L + .5)); t = tiempo(L)
aires['aire_techo'] = lazo(pico(filtra(v, 'band', [180, 620], 1))) * (1 + .5 * np.sin(2 * np.pi * t / L)) + .6 * lazo(pico(filtra(v[::-1], 'band', [700, 1700], 1))) * (1 + .7 * np.sin(4 * np.pi * t / L + 1)) + .35 * pico(via)
for k, x in aires.items():
    clips[k] = [np.clip(parejo(x, -27), -.97, .97)]
    # Un pedacito del principio pegado al final: el MP3 no deja brincos en la costura.
    clips[k] = [np.concatenate([clips[k][0][-n(.03):], clips[k][0], clips[k][0][:n(.06)]])]

# ------------------------------------------------------------------ las once armas de la 1.7: al final, para que las de antes no cambien
N = {}
# De cerca: primero el aire que corta; el golpe contra el guardia lo ponen los impactos de siempre.
N['bread_sword'] = (-21, varias(lambda f, c, t: junta((0, 0, soplo(.17, f, f * 2.4, .55, .45, 1.2)), (.01, -9, r(c, .1, t)), (0, -10, golpe(140, .08))), (620, P + 'crunch.3', 1.3), (700, P + 'crunch.4', 1.5), (560, P + 'crunch.6', 1.4), (660, P + 'crunch.3', 1.6)))
N['quack_katana'] = (-22, varias(lambda f, t, g: junta((0, 0, soplo(.15, f, f * 2.2, .35, .35, 1.4)), (.0, -7, r(K + 'drawKnife3', .2, t)), (.02, -13, tintin(g, .35, 11, .9))), (1500, 1.25, 2637), (1750, 1.4, 2960), (1350, 1.15, 2489), (1620, 1.5, 2794)))
N['dough_hammer'] = (-13, varias(lambda f, m, q: cuarto(junta((0, -6, soplo(.24, 240, 900, .6, .8)), (.2, 0, golpe(f, .4, 11, .7)), (.2, -2, r(m, .3, .7)), (.21, -6, r(q, .4, .9))), -17, .5, 2600), (58, M + 'metal_slam_01', RO + 'rock_falling_01'), (64, C + 'metal_08', RO + 'rock_falling_03'), (54, M + 'metal_slam_01', RO + 'rock_falling_06')))
N['rolling_bat'] = (-18, varias(lambda f, w, t: junta((0, -1, soplo(.19, f, f * 2.2, .5, .6)), (.07, 0, r(w, .16, t)), (.07, -3, golpe(130, .14, 26))), (420, M + 'wood_hit_07', .9), (480, M + 'wood_hit_02', 1.0), (380, M + 'wood_hit_05', .85)))
N['butter_knives'] = (-27, varias(lambda f, t, q: junta((0, 0, soplo(.07, f, f * 1.8, .4, .3)), (0, -5, r(q, .07, t))), (2400, 1.9, K + 'drawKnife3'), (2800, 2.2, K + 'drawKnife3'), (2100, 1.6, K + 'metalClick'), (2600, 2.0, K + 'metalLatch')))
N['giant_fork'] = (-21, varias(lambda f, g, k: junta((0, 0, soplo(.15, f, f * 2.6, .4, .3, 1.3)), (.03, -5, tintin(g, .3, 12, 1)), (.03, -8, tintin(g * 1.19, .26, 13, 1)), (.02, -8, r(k, .12, 1.2))), (900, 1318.5, C + 'dishes_01'), (1020, 1480, C + 'dishes_02'), (820, 1244.5, C + 'dishes_04')))
N['mixer_saw'] = (-27, varias(lambda f, s: junta((0, 0, filtra(np.tanh(3 * (seno(f, f * 1.04, .1, 2) + .6 * seno(f * 2.02, f * 2.1, .1, 2))), 'low', 2600)), (0, -7, r(M + 'metal_sheet_02', .09, 1.6 + s * .1)), (0, -9, soplo(.09, 1800, 2400, .6, .3))), (176, 0), (182, 1), (170, 2), (188, 3)))
# De lejos
N['toothpick_crossbow'] = (-22, varias(lambda f, w, t: junta((0, 0, resorte(f, .14, 26, 24, 8)), (0, -2, r(w, .1, t)), (.01, -6, soplo(.14, 2600, 900, .35, .05)), (0, -9, golpe(170, .06, 50))), (300, M + 'wood_hit_08', 1.4), (335, M + 'wood_hit_09', 1.5), (280, K + 'beltHandle2', 1.3)))
N['brulee_torch'] = (-27, varias(lambda f, q, d: junta((0, 0, soplo(.15, f, f * 1.3, 1.0, .35)), (0, -4, r(q, .15, 1.3, d)), (0, -12, golpe(90, .08))), (520, RP + 'spell_fire_02', .1), (600, RP + 'spell_fire_04', .15), (460, RP + 'spell_fire_06', .1), (560, RP + 'spell_fire_02', .25)))
N['popcorn_pot'] = (-17, varias(lambda f, c, m: cuarto(junta((0, 0, corcho(f, .13, 24)), (0, -2, golpe(104, .18, 20)), (.01, -7, r(m, .2, 1.1)), (.05, -11, r(c, .16, 1.5))), -22, .3), (250, P + 'crunch.3', C + 'pot_01'), (280, P + 'crunch.5', C + 'pot_02'), (230, P + 'crunch.6', C + 'pot_01')))
N['zap_microwave'] = (-20, varias(lambda a, m, g: junta((0, 0, chispa(a, a * .4, .16, m, 4.2, 12)), (0, -5, soplo(.12, 5200, 1400, .5, .05)), (0, -6, golpe(120, .09, 34)), (.05, -11, tintin(g, .35, 8, .3))), (1900, 1.41, 1976), (2150, 1.37, 2093), (1700, 1.47, 1865)))
for k, (v, xs) in N.items():
    pon('arma_' + k, v, *xs)
pon('palomitas', -17, *varias(lambda s: junta(*[(float(np.random.default_rng(s + i).uniform(0, .16)), -float(np.random.default_rng(s + 50 + i).uniform(0, 7)), corcho(float(np.random.default_rng(s + 90 + i).uniform(480, 1150)), .05, 60)) for i in range(9)], (0, -3, golpe(125, .12, 30)), (0, -8, r(P + 'crunch.4', .12, 1.5))), 310, 420, 530))

guarda('efectos', clips, {'orilla': .03, 'oido': metas}, 72)
print(len(usadas), 'grabaciones')
with open(os.path.join(AQUI, 'usadas.txt'), 'w') as f:
    f.write('\n'.join(sorted(usadas)) + '\n')
if PRUEBAS:
    os.makedirs(PRUEBAS, exist_ok=True)
    for k, xs in clips.items():
        np.save(os.path.join(PRUEBAS, k + '.npy'), np.concatenate([np.pad(x, (0, n(.15))) for x in xs]))
