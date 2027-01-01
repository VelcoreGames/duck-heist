# Generador de armas kawaii para Duck Heist (vista lateral, apuntando a la derecha).
# Cada arma se arma con piezas simples (cajas redondeadas, cañones, empuñaduras
# inclinadas, círculos); el sombreado y el contorno se calculan solos para que
# las 24 armas compartan el mismo estilo que el Pollito ladrón.
# Uso: python3 tools/armas_gen.py [preview.png]  -> escribe src/game/heldWeaponData.ts
import json, sys, math
from PIL import Image

# Materiales: (brillo, base, sombra)
MAT = {
    'metal': ('#e3e4f6', '#a9acd2', '#7477a6'),
    'dark':  ('#8c86b4', '#5d5785', '#3e3962'),
    'wood':  ('#ffd59a', '#e8a463', '#b8703e'),
    'pink':  ('#ffc2d4', '#ff8fb1', '#d95b86'),
    'gold':  ('#fff0a3', '#ffd45e', '#e09a2e'),
    'mint':  ('#d4fff2', '#8ff0d6', '#4cb8a4'),
    'cream': ('#fffaf0', '#fff1d6', '#e8cfa8'),
    # Panadería: pan, miga, hule de patito, pico, lomos y horno.
    'pan':   ('#ffe2a8', '#f2b765', '#c97f3c'),
    'miga':  ('#fff6df', '#fbe3b4', '#e0b877'),
    'hule':  ('#fff3a8', '#ffd84d', '#f0a030'),
    'pico':  ('#ffc27a', '#ff9a3d', '#e0602c'),
    'rojo':  ('#ffb3bd', '#f2566d', '#b42f4d'),
    'cielo': ('#d6ecff', '#8fc3ff', '#5f93d9'),
    'noche': ('#6d5a8c', '#43325f', '#2c1f42'),
    'fuego': ('#fff0a3', '#ffab3d', '#f0602c'),
    'cafe':  ('#d9a77a', '#a87452', '#7d5238'),
}
OUTLINE = '#2b1d2e'
W, H = 26, 12

class Gun:
    def __init__(s):
        s.px = [[None] * W for _ in range(H)]
    def set(s, x, y, c):
        if 0 <= x < W and 0 <= y < H: s.px[y][x] = c
    def box(s, x, y, w, h, mat, round_=True, shade=True):
        hi, base, sh = MAT[mat]
        for j in range(h):
            for i in range(w):
                if round_ and w > 2 and h > 2 and (i in (0, w - 1)) and (j in (0, h - 1)):
                    continue
                c = base
                if shade:
                    if j == 0 and h > 1: c = hi
                    elif j == h - 1 and h > 1: c = sh
                s.set(x + i, y + j, c)
    def grip(s, x, y, w, h, slant, mat):
        hi, base, sh = MAT[mat]
        for j in range(h):
            off = int(round(j * slant))
            for i in range(w):
                c = base
                if i == 0: c = hi
                elif i == w - 1: c = sh
                if j == h - 1: c = sh
                s.set(x - off + i, y + j, c)
    def circle(s, cx, cy, r, mat):
        hi, base, sh = MAT[mat]
        for y in range(H):
            for x in range(W):
                dx, dy = x + .5 - cx, y + .5 - cy
                if dx * dx + dy * dy <= r * r:
                    d = (-dx - dy) / max(r, .01)
                    s.set(x, y, hi if d > .6 else sh if d < -.5 else base)
    def dot(s, x, y, color):
        s.set(x, y, MAT[color][1] if color in MAT else color)
    def outline(s):
        out = []
        for y in range(H):
            for x in range(W):
                if s.px[y][x] is None and any(
                        0 <= x + dx < W and 0 <= y + dy < H and s.px[y + dy][x + dx] not in (None, OUTLINE)
                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    out.append((x, y))
        for x, y in out: s.px[y][x] = OUTLINE

def build():
    G={}
    # Pistola Cuac: una cabeza de pato de juguete en la punta
    g=Gun(); g.box(1,2,10,3,'mint'); g.box(3,5,6,1,'dark',False); g.grip(2,5,3,5,.34,'wood')
    g.circle(12,3.6,3.1,'hule'); g.box(14,3,4,1,'pico',False); g.box(14,4,3,1,'pico',False); g.dot(12,2,'#20172b'); g.dot(12,3,'#20172b'); g.dot(3,3,'hule'); g.dot(5,3,'hule')
    G['quack_blaster']=(g,(3,7),None,(18,3))
    # Escopeta de migajas: culata de bolillo y dos bocas
    g=Gun(); g.circle(3,5,2.9,'pan'); g.box(3,3,7,4,'pan'); g.dot(5,4,'miga'); g.dot(7,4,'miga'); g.dot(3,3,'miga')
    g.box(10,2,11,2,'metal',False); g.box(10,4,11,2,'metal',False); g.box(12,5,6,2,'pan'); g.grip(7,6,2,3,.3,'cafe'); g.box(20,1,1,5,'dark',False)
    G['breadcrumb_shotgun']=(g,(7,7),(14,6),(21,3))
    # Metralleta de plumas: tambor azul y penacho en la boca
    g=Gun(); g.box(0,3,3,2,'cielo'); g.box(2,2,11,3,'cielo'); g.circle(8.5,6.6,2.9,'cream'); g.dot(8,6,'cielo'); g.dot(9,7,'cielo')
    g.box(13,3,4,1,'dark',False); g.grip(3,5,2,4,.25,'dark')
    for x,y in ((15,1),(16,1),(16,2),(17,2),(17,0),(18,1),(15,5),(16,5),(16,4),(17,4),(18,5),(17,6)): g.dot(x,y,'cream')
    G['feather_gun']=(g,(4,6),None,(18,3))
    # Bumeran de pan: dos brazos tostados
    g=Gun()
    for i in range(9): g.circle(4+i*1.15,9-i*.62,2.0,'pan')
    for i in range(8): g.circle(13.2+i*.25,3.6+i*.85,2.0,'pan')
    for x,y in ((6,7),(8,6),(10,5),(12,3),(14,5),(14,8)): g.dot(x,y,'miga'); g.dot(x+1,y,'miga')
    G['bread_boomerang']=(g,(5,9),None,(16,5))
    # Canon de patitos de hule: tubo naranja con un patito asomado
    g=Gun(); g.box(0,4,5,3,'dark'); g.box(4,2,11,6,'pico'); g.box(7,2,2,6,'cream',False); g.box(14,1,2,8,'dark',False)
    g.circle(18.4,4.6,3.2,'hule'); g.box(21,4,2,2,'pico',False); g.dot(19,3,'#20172b'); g.dot(19,4,'#20172b'); g.grip(5,7,2,3,.3,'dark')
    G['rubber_duck_cannon']=(g,(5,8),(12,8),(22,4))
    # Lanzabaguettes: bazuca con la baguette puesta
    g=Gun(); g.box(0,2,3,7,'rojo'); g.box(2,3,12,5,'metal'); g.box(5,3,2,5,'rojo',False); g.box(12,2,2,7,'dark',False)
    g.box(14,3,9,5,'pan'); 
    for x in (15,18,21): g.dot(x,4,'miga'); g.dot(x+1,5,'miga')
    g.grip(6,8,2,3,.3,'wood'); g.box(7,1,3,2,'dark',False)
    G['baguette_launcher']=(g,(6,9),(11,8),(23,5))
    # Laser Cuac: pila de menta y pico que alumbra
    g=Gun(); g.box(0,3,4,4,'noche'); g.box(3,2,10,5,'cream'); g.box(5,3,5,3,'mint'); g.dot(6,4,'cream'); g.dot(8,4,'cream')
    g.box(13,3,3,3,'noche'); g.box(16,2,4,2,'pico',False); g.box(16,5,4,2,'pico',False); g.box(16,4,3,1,'rojo',False); g.dot(9,1,'rojo'); g.dot(9,0,'rojo'); g.grip(4,7,2,3,.3,'noche')
    G['quack_laser']=(g,(4,8),(12,6),(20,4))
    # Revolver de huevos de oro
    g=Gun(); g.box(8,2,9,2,'metal',False); g.box(9,4,5,1,'dark',False); g.box(3,2,5,3,'metal'); g.circle(7.6,4.6,3.2,'gold'); g.dot(6,3,'cream'); g.dot(7,3,'cream')
    g.grip(2,5,3,5,.35,'wood'); g.dot(16,1,'gold'); g.dot(2,1,'metal')
    G['golden_egg_revolver']=(g,(3,7),None,(17,2.5))
    # Tostadora tactica: dos rebanadas listas para salir
    g=Gun(); g.box(1,1,12,7,'pink'); g.box(12,1,2,7,'dark',False); g.box(14,1,4,3,'pan'); g.box(14,5,4,3,'pan'); g.dot(15,2,'miga'); g.dot(16,2,'miga'); g.dot(15,6,'miga'); g.dot(16,6,'miga')
    g.box(3,0,4,1,'dark',False); g.dot(4,4,'dark'); g.dot(5,4,'dark'); g.dot(8,4,'dark'); g.grip(4,8,3,3,.3,'dark')
    G['tactical_toaster']=(g,(4,9),None,(18,4))
    # Canon de huevos: carton y boca ancha
    g=Gun(); g.box(0,4,4,4,'cafe'); g.box(3,3,11,5,'cafe'); g.circle(6,3,2,'cream'); g.circle(10,3,2,'cream'); g.box(13,2,3,7,'dark',False); g.circle(17.6,5.4,3,'cream'); g.dot(17,4,'#ffffff'); g.grip(5,8,2,3,.3,'dark')
    G['egg_cannon']=(g,(5,9),(11,8),(20,5))
    # Baguette de precision: larga, con mira
    g=Gun(); g.box(0,4,23,4,'pan'); 
    for x in (3,7,11,15,19): g.dot(x,5,'miga'); g.dot(x+1,5,'miga'); g.dot(x+1,6,'miga')
    g.box(6,1,8,2,'dark'); g.dot(8,3,'dark'); g.dot(12,3,'dark'); g.dot(13,1,'mint'); g.dot(13,2,'mint'); g.box(22,5,3,2,'metal',False); g.grip(5,8,2,3,.35,'wood')
    G['baguette_sniper']=(g,(5,9),(14,8),(25,5.5))
    # Horno de plasma: ventanita encendida y chimenea
    g=Gun(); g.box(0,2,4,6,'noche'); g.box(3,1,12,8,'dark'); g.box(5,3,7,4,'fuego'); g.dot(7,4,'cream'); g.dot(8,5,'cream'); g.dot(9,4,'cream'); g.box(15,3,4,4,'metal'); g.box(19,2,3,6,'fuego'); g.dot(5,0,'metal'); g.dot(6,0,'metal'); g.grip(5,9,2,2,.3,'noche')
    G['plasma_baker']=(g,(5,9.5),(13,8),(22,5))
    # Migas mensajeras: bolsa de pan con antena
    g=Gun(); g.box(2,2,9,7,'cafe'); g.box(4,4,4,3,'cream'); g.dot(5,5,'rojo'); g.dot(6,5,'rojo'); g.box(11,3,4,4,'metal'); g.box(15,3,2,4,'dark',False)
    for x in (2,4,6,8,10): g.dot(x,1,'cafe')
    g.dot(9,0,'metal'); g.dot(9,1,'metal'); g.dot(10,0,'rojo'); g.circle(17.6,2,1.2,'miga'); g.dot(18,6,'miga'); g.grip(4,9,2,2,.3,'dark')
    G['homing_crumbs']=(g,(4,9.5),None,(17,5))
    # ---- De cerca: el filo apunta a la derecha y el pollito la mueve (src/atraco/pintaCerca.ts)
    # Espada de pan duro: una baguette con guarda de galleta
    g=Gun(); g.box(6,3,18,5,'pan'); g.box(23,4,2,3,'pan',False); g.box(0,5,6,2,'cafe',False); g.dot(0,5,'gold'); g.dot(0,6,'gold'); g.box(5,1,3,9,'wood'); g.dot(6,3,'cafe'); g.dot(6,6,'cafe'); g.dot(6,8,'cafe')
    for x in (10,14,18,22): g.dot(x,4,'miga'); g.dot(x+1,5,'miga'); g.dot(x+1,6,'miga')
    G['bread_sword']=(g,(2.5,6),None,(25,5.5))
    # Katana cuac: hoja de acero apenas curva y mango de pico de pato
    g=Gun()
    for i in range(18):
        y=5-(1 if i>5 else 0)-(1 if i>11 else 0)-(1 if i>15 else 0); g.set(8+i,y,'#ffffff'); g.set(8+i,y+1,'#e3e4f6'); (i<17) and g.set(8+i,y+2,'#8fa8d8')
    g.box(0,5,7,3,'noche',False); g.dot(1,6,'pink'); g.dot(3,6,'pink'); g.dot(5,6,'pink'); g.box(6,3,2,7,'gold'); g.box(0,5,1,3,'pico',False)
    G['quack_katana']=(g,(3,6.5),None,(25,3))
    # Martillo amasador: cabeza de acero con cintas de oro
    g=Gun(); g.box(0,5,17,2,'wood',False); g.box(0,5,2,2,'dark',False); g.box(5,5,3,2,'rojo',False); g.box(14,0,10,11,'metal'); g.box(14,0,2,11,'gold'); g.box(22,0,2,11,'gold'); g.box(17,4,4,3,'dark',False); g.dot(18,5,'pan'); g.dot(19,5,'pan')
    G['dough_hammer']=(g,(4,6),(11,6),(24,5.5))
    # Bate rodillo: de amasar, con sus dos puños
    g=Gun(); g.box(0,4,6,3,'rojo'); g.box(5,2,17,7,'wood'); g.box(21,4,4,3,'rojo'); g.box(8,2,1,7,'pan',False); g.box(18,2,1,7,'pan',False); g.dot(11,4,'pan'); g.dot(12,4,'pan'); g.dot(14,6,'pan'); g.dot(15,6,'pan')
    G['rolling_bat']=(g,(2.5,5.5),None,(25,5.5))
    # Cuchillo de mantequilla (el otro se dibuja igual en la otra mano)
    g=Gun(); g.box(0,4,7,3,'cream'); g.dot(2,5,'rojo'); g.dot(4,5,'rojo'); g.box(7,4,1,3,'gold',False); g.box(8,3,9,4,'metal'); g.box(16,4,1,2,'metal',False); g.circle(15,3.4,1.9,'hule')
    G['butter_knives']=(g,(3,5.5),None,(17,5))
    # Tenedor gigante
    g=Gun(); g.box(0,5,16,2,'metal',False); g.box(0,4,2,4,'gold'); g.box(5,5,4,2,'rojo',False); g.box(15,2,4,8,'metal')
    for y in (2,4,6,8): g.box(18,y,7,1,'metal',False); g.dot(24,y,'#ffffff')
    G['giant_fork']=(g,(4,6),(11,6),(25,5.5))
    # Batidora motosierra: motor rojo y dos globos de alambre
    g=Gun(); g.box(0,2,10,6,'rojo'); g.box(2,0,6,2,'dark'); g.box(1,4,3,2,'cream',False); g.dot(6,4,'gold'); g.dot(8,4,'gold'); g.box(10,3,3,1,'metal',False); g.box(10,7,3,1,'metal',False); g.grip(3,8,3,3,.3,'dark')
    for y0 in (1,5):
        for i in range(10):
            h=(1,2,2,2,2,2,2,2,1,0)[i]; g.set(13+i,y0+2-h,'#e3e4f6'); g.set(13+i,y0+2+h,'#7477a6'); i%3==1 and [g.set(13+i,y,'#a9acd2') for y in range(y0+2-h,y0+2+h)]
    G['mixer_saw']=(g,(4,9),(8,8),(23,5))
    # ---- De lejos
    # Ballesta de palillos
    g=Gun(); g.box(0,4,15,3,'wood'); g.box(0,4,3,5,'wood'); g.box(13,1,2,10,'cafe'); g.dot(12,1,'cafe'); g.dot(12,10,'cafe'); g.dot(12,0,'cafe'); g.dot(12,11,'cafe')
    for k in range(4): g.dot(11-k,1+k,'cream'); g.dot(11-k,10-k,'cream')
    g.box(8,3,16,1,'miga',False); g.dot(24,3,'rojo'); g.dot(8,2,'rojo'); g.dot(9,2,'rojo'); g.grip(5,7,2,3,.3,'dark')
    G['toothpick_crossbow']=(g,(5,8),(11,7),(25,3.5))
    # Soplete pastelero
    g=Gun(); g.box(0,2,9,7,'cielo'); g.box(0,4,9,2,'cream',False); g.dot(3,4,'rojo'); g.dot(4,4,'rojo'); g.dot(5,5,'rojo'); g.box(9,4,3,3,'dark',False); g.box(12,4,6,2,'gold',False); g.box(17,3,2,4,'metal',False); g.circle(20.6,5,1.9,'fuego'); g.dot(22,5,'fuego'); g.dot(20,5,'cream'); g.grip(5,9,3,3,.3,'dark')
    G['brulee_torch']=(g,(6,10),None,(20,5))
    # Lanzapalomitas: bote a rayas, lleno hasta el tope
    g=Gun(); g.box(0,4,7,3,'dark'); g.box(6,1,12,9,'rojo')
    for x in (8,11,14): g.box(x,1,2,9,'cream',False)
    for x,y,r in ((18.5,3,2.1),(19.6,6,2.3),(18.6,8.6,1.9)): g.circle(x,y,r,'miga')
    g.dot(19,3,'#ffffff'); g.dot(20,6,'hule'); g.dot(18,8,'#ffffff'); g.grip(3,7,2,4,.3,'wood')
    G['popcorn_pot']=(g,(3,8),(11,9),(22,5.5))
    # Microondas portatil: sin puerta y con el plato prendido
    g=Gun(); g.box(2,0,17,10,'metal'); g.box(4,2,10,6,'noche'); g.box(5,5,8,2,'mint',False); g.dot(8,3,'cream'); g.dot(9,4,'cream'); g.dot(7,4,'mint'); g.dot(11,3,'mint'); g.box(15,2,3,1,'mint',False); g.dot(15,4,'rojo'); g.dot(17,4,'gold'); g.dot(15,6,'gold'); g.dot(17,6,'cielo'); g.box(19,2,2,6,'dark',False); g.box(21,1,1,8,'mint',False); g.grip(6,10,3,2,.3,'dark')
    G['zap_microwave']=(g,(7,10.5),(13,9.5),(22,5))
    return G

def trim(g):
    xs = [x for y in range(H) for x in range(W) if g.px[y][x]]
    ys = [y for y in range(H) for x in range(W) if g.px[y][x]]
    return min(xs), min(ys), max(xs) + 1, max(ys) + 1

def main():
    G = build(); out = {}; palette = []
    def idx(c):
        if c not in palette: palette.append(c)
        return palette.index(c)
    prev = Image.new('RGBA', (W * 7 * 4 + 40, (H * 7 + 30) * 6), (43, 58, 63, 255))
    for n, (id_, (g, grip, front, muzzle)) in enumerate(G.items()):
        g.outline(); x0, y0, x1, y1 = trim(g)
        rows = [''.join(chr(48 + idx(g.px[y][x])) if g.px[y][x] else '.' for x in range(x0, x1)) for y in range(y0, y1)]
        sh = lambda p: None if p is None else [round(p[0] - x0, 2), round(p[1] - y0, 2)]
        out[id_] = {'rows': rows, 'grip': sh(grip), 'front': sh(front), 'muzzle': sh(muzzle)}
        im = Image.new('RGBA', (x1 - x0, y1 - y0), (0, 0, 0, 0))
        for y in range(y0, y1):
            for x in range(x0, x1):
                c = g.px[y][x]
                if c: im.putpixel((x - x0, y - y0), tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
        big = im.resize((im.width * 7, im.height * 7), Image.NEAREST)
        cx, cy = 20 + (n % 4) * (W * 7 + 10), 20 + (n // 4) * (H * 7 + 30)
        prev.paste(big, (cx, cy), big)
        for p, col in ((grip, (255, 80, 80)), (front, (80, 255, 120)), (muzzle, (255, 255, 0))):
            if p:
                px_, py_ = cx + int((p[0] - x0) * 7), cy + int((p[1] - y0) * 7)
                for d in range(-3, 4):
                    prev.putpixel((px_ + d, py_), col + (255,)); prev.putpixel((px_, py_ + d), col + (255,))
    ts = ['// Generado por tools/armas_gen.py. No editar a mano.',
          '// Armas en vista lateral apuntando a la derecha; cada carácter es un índice de HELD_WEAPON_PALETTE.',
          'export const HELD_WEAPON_PALETTE=' + json.dumps(palette) + ';',
          'export type HeldWeaponSprite={rows:string[];grip:[number,number];front:[number,number]|null;muzzle:[number,number]};',
          'export const HELD_WEAPONS:Record<string,HeldWeaponSprite>=' + json.dumps(out, separators=(',', ':')) + ';', '']
    open('src/game/heldWeaponData.ts', 'w').write('\n'.join(ts))
    if len(sys.argv) > 1: prev.save(sys.argv[1])
    print(len(out), 'armas; paleta', len(palette))

main()
