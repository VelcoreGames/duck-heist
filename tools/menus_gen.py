"""Dibuja las escenas de los menús (la guarida) y las guarda en src/menus/arte/.

Uso:  python3 tools/menus_gen.py

Las escenas se dibujan en su tamaño real (cada píxel del archivo es un píxel del dibujo) y
el navegador las agranda sin suavizar. Miden más que lo que se ve en una pantalla 16:9: lo
que sobra por los lados, arriba y abajo es más pared, piso o ladrillo, para que una ventana
más ancha o más alta nunca muestre un hueco.

tools/menus_fuente/ trae las hojas de dibujos del propio juego que se usan aquí (objetos,
guardias y adornos), sacadas del juego en marcha, y el letrero.
"""
import json,math,os,random
from PIL import Image,ImageDraw
AQUI=os.path.dirname(os.path.abspath(__file__));FUENTE=os.path.join(AQUI,'menus_fuente');SALE=os.path.join(AQUI,'..','src','menus','arte')
OX,OY=107,40          # margen extra alrededor de la escena de 427x240
R=random.Random(7);TINTA='#3a1d1a'
HOJAS=json.load(open(os.path.join(FUENTE,'hojas.json')))
IMG={n:Image.open(os.path.join(FUENTE,n+'.png')).convert('RGBA') for n in HOJAS}
def celda(hoja,n):
    h=HOJAS[hoja];c=h['celda'];i=h['orden'].index(n);x,y=i%h['columnas']*c,i//h['columnas']*c
    return IMG[hoja].crop((x,y,x+c,y+c))
obj=lambda n:celda('objetos',n)
ene=lambda n:celda('enemigos',n)
ext=lambda n:celda('extras',n)
def px(c): return tuple(int(c[i:i+2],16) for i in(1,3,5))
BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]
class Lienzo:
    """Un dibujo de 640x320 en el que (0,0) es la esquina de la escena de 427x240."""
    def __init__(s,color): s.im=Image.new('RGB',(427+OX*2-1,240+OY*2),color);s.d=ImageDraw.Draw(s.im)
    def _m(s,c):
        if isinstance(c[0],(tuple,list)): return [(x+OX,y+OY) for x,y in c]
        return [v+(OY if i%2 else OX) for i,v in enumerate(c)]
    def pega(s,i,p,m=None): s.im.paste(i,(int(p[0])+OX,int(p[1])+OY),i)
    def rounded_rectangle(s,c,r,**k): s.d.rounded_rectangle(s._m(c),r,**k)
    def __getattr__(s,n):
        f=getattr(s.d,n);return lambda c,*a,**k:f(s._m(c),*a,**k)
def luz(l,noche,focos,pasos=6):
    """Oscurece todo menos los focos, con tramado de píxel en la orilla de la luz."""
    img=l.im;w,h=img.size;p=img.load();n=px(noche)
    for y in range(h):
        for x in range(w):
            m=[n[0]/255,n[1]/255,n[2]/255]
            for (cx,cy,rx,ry,col,f) in focos:
                d=math.hypot((x-OX-cx)/rx,(y-OY-cy)/ry); a=max(0,1-d)*f*1.5
                a=math.floor(min(1,a)*pasos+BAYER[y%4][x%4]/16)/pasos
                for k in range(3): m[k]+=a*col[k]
            r=p[x,y]; p[x,y]=tuple(min(255,int(r[k]*min(1.18,m[k]))) for k in range(3))
def caja(d,x,y,w,h,base,luzc,som,ink='#3a1d1a'):
    d.rectangle((x,y,x+w-1,y+h-1),fill=ink);d.rectangle((x+1,y+1,x+w-2,y+h-2),fill=base)
    d.line((x+1,y+1,x+w-2,y+1),fill=luzc);d.line((x+1,y+h-2,x+w-2,y+h-2),fill=som)
def margenes(d):
    """Lo que solo se ve en ventanas más anchas: una alacena a la izquierda y la puerta trasera a la derecha."""
    I=TINTA;x,y=-98,40
    d.rectangle((x,y,x+74,y+122),fill=I);d.rectangle((x+1,y+1,x+73,y+121),fill='#8a4a34');d.rectangle((x+5,y+5,x+69,y+116),fill='#5a2c22')
    for r,fila in enumerate((('crumb_bag','reinforced_loaf','honey_bread'),('croissant','torta','hp'),('hard_egg','butter','hard_bolillo'))):
        yy=y+34+r*37;d.rectangle((x+3,yy,x+71,yy+4),fill='#e0a05c',outline=I)
        for k,n in enumerate(fila): o=obj(n).resize((22,22),0);d.pega(o,(x+4+k*22,yy-20))
    x,y=444,48
    d.rectangle((x-5,y-5,x+61,y+114),fill=I);d.rectangle((x-4,y-4,x+60,y+114),fill='#8a4a34');d.rectangle((x,y,x+56,y+114),fill='#17707a',outline=I)
    for q in (14,28,42): d.line((x+q,y+1,x+q,y+113),fill='#125a63')
    d.rectangle((x+10,y+12,x+46,y+46),fill=I);d.rectangle((x+12,y+14,x+44,y+44),fill='#2b3580');d.line((x+28,y+14,x+28,y+44),fill='#8a4a34');d.line((x+12,y+29,x+44,y+29),fill='#8a4a34')
    d.point((x+18,y+20),fill='#cfe0ff');d.point((x+37,y+24),fill='#cfe0ff');d.point((x+22,y+36),fill='#cfe0ff')
    d.rectangle((x+45,y+64,x+50,y+69),fill='#ffcf56',outline=I);d.rectangle((x+8,y+84,x+48,y+100),fill='#fff3d8',outline=I)
    for q in range(4): d.rectangle((x+13+q*8,y+90,x+17+q*8,y+93),fill='#d1475a')
def guarida():
    im=Lienzo('#d9778c');d=im;I=TINTA;W,H=427+OX,240+OY
    # pared de yeso rosa con manchas
    for _ in range(190):
        x,y=R.randrange(-OX,W),R.randrange(-OY,120);d.rectangle((x,y,x+R.randrange(3,12),y+1),fill=R.choice(['#e28a9c','#cf6b82']))
    # azulejo talavera
    d.rectangle((-OX,116,W,120),fill='#fbe6bf');d.line((-OX,116,W,116),fill=I);d.line((-OX,121,W,121),fill=I)
    for ty in range(122,158,12):
        for tx in range(-2-12*9,W,12):
            d.rectangle((tx,ty,tx+10,ty+10),fill='#fff3d8');k=((tx//12)+(ty//12))%2
            c='#1f8f98' if k else '#2f62b8'
            d.polygon([(tx+5,ty+1),(tx+9,ty+5),(tx+5,ty+9),(tx+1,ty+5)],fill=c);d.rectangle((tx+4,ty+4,tx+6,ty+6),fill='#ffcf56' if k else '#fff3d8')
            for q in((tx,ty),(tx+10,ty),(tx,ty+10),(tx+10,ty+10)): d.point(q,fill=c)
    d.rectangle((-OX,158,W,161),fill='#8a4a34');d.line((-OX,158,W,158),fill=I);d.line((-OX,162,W,162),fill=I)
    # piso
    for r,y in enumerate(range(163,H,13)):
        for c,x in enumerate(range(-120,W,20)):
            d.rectangle((x,y,x+18,y+11),fill='#c9643f' if (r+c)%2 else '#e3a166');d.line((x,y,x+18,y),fill='#dd8058' if (r+c)%2 else '#f0bb83')
        d.line((-OX,y+12,W,y+12),fill='#8f4530')
    # ventana con el banco
    x,y=12,54;d.rectangle((x-3,y-3,x+59,y+55),fill=I);d.rectangle((x-2,y-2,x+58,y+54),fill='#8a4a34');d.rectangle((x,y,x+56,y+52),fill='#1c2461')
    d.rectangle((x,y+22,x+56,y+52),fill='#2b3580');
    for _ in range(14): d.point((x+R.randrange(56),y+R.randrange(24)),fill='#cfe0ff')
    d.ellipse((x+40,y+4,x+50,y+14),fill='#ffeec2')
    d.polygon([(x+8,y+28),(x+28,y+16),(x+48,y+28)],fill='#8e97d6');d.rectangle((x+8,y+28,x+48,y+31),fill='#aab2ea')
    for k in range(5): d.rectangle((x+11+k*8,y+32,x+13+k*8,y+47),fill='#aab2ea')
    d.rectangle((x+14,y+34,x+42,y+47),outline=None);
    for k in range(4): d.rectangle((x+15+k*8,y+35,x+17+k*8,y+40),fill='#ffd25e')
    d.rectangle((x+6,y+48,x+50,y+52),fill='#6a74bd');d.rectangle((x+26,y+20,x+30,y+25),fill='#ffd25e')
    d.rectangle((x+27,y,x+28,y+52),fill='#8a4a34');d.rectangle((x-5,y+55,x+61,y+59),fill='#a65d3e',outline=I)
    # costales
    for (sx,sy,sw) in((8,136,34),(38,142,32),(22,120,30)):
        d.rounded_rectangle((sx,sy,sx+sw,sy+34),6,fill='#e9c892',outline=I);d.rectangle((sx+5,sy+3,sx+sw-6,sy+4),fill='#fbe6bf');d.rectangle((sx+sw//2-6,sy+14,sx+sw//2+6,sy+22),fill='#d1475a')
        d.rectangle((sx+sw//2-4,sy+17,sx+sw//2+4,sy+18),fill='#fff3d8')
    # horno de ladrillo
    ox,oy=80,64
    d.rectangle((ox+24,-OY,ox+52,oy+8),fill='#a34a35',outline=I)
    for by in range(-OY,oy+6,6):
        d.line((ox+25,by,ox+51,by),fill='#7c3226')
        for bx in range(ox+25+(by//6%2)*5,ox+51,10): d.line((bx,by,bx,by+5),fill='#7c3226')
    d.rounded_rectangle((ox,oy,ox+78,oy+104),22,fill='#c25a3f',outline=I);d.rectangle((ox,oy+60,ox+78,oy+106),fill='#c25a3f',outline=I);d.line((ox+1,oy+60,ox+77,oy+60),fill='#c25a3f')
    for r,by in enumerate(range(oy+6,oy+104,7)):
        a=ox+2 if by>oy+20 else ox+10;b=ox+76 if by>oy+20 else ox+68
        d.line((a,by,b,by),fill='#8f3a29')
        for bx in range(a+(r%2)*6,b,12): d.line((bx,by,bx,by+6),fill='#8f3a29');d.line((bx+2,by+1,bx+7,by+1),fill='#dd7a58')
    d.ellipse((ox+12,oy+26,ox+66,oy+80),fill='#fbe6bf',outline=I);d.rectangle((ox+12,oy+54,ox+66,oy+78),fill='#fbe6bf');d.line((ox+12,oy+54,ox+12,oy+78),fill=I);d.line((ox+66,oy+54,ox+66,oy+78),fill=I)
    d.ellipse((ox+17,oy+31,ox+61,oy+77),fill='#4a1512',outline=I);d.rectangle((ox+17,oy+54,ox+61,oy+77),fill='#4a1512')
    d.ellipse((ox+20,oy+42,ox+58,oy+84),fill='#d9361f');d.ellipse((ox+24,oy+50,ox+54,oy+86),fill='#ff7a1f');d.ellipse((ox+30,oy+58,ox+48,oy+86),fill='#ffd04a')
    d.rectangle((ox+17,oy+77,ox+61,oy+86),fill='#4a1512')
    for k,n in enumerate(('hp','toasted_bread')): im.pega(obj(n),(ox+14+k*22,oy+52))
    d.rectangle((ox+8,oy+79,ox+70,oy+84),fill='#fbe6bf',outline=I);d.rectangle((ox+20,oy+90,ox+58,oy+102),fill='#4a1512',outline=I)
    for k in range(5): d.rectangle((ox+23+k*7,oy+93+(k%2)*3,ox+28+k*7,oy+101),fill='#9c5a35')
    # calendario
    x,y=168,74;caja(d,x,y,22,28,'#fff3d8','#ffffff','#e3c795');d.rectangle((x+1,y+1,x+20,y+7),fill='#d1475a')
    for r in range(4):
        for c in range(5): d.rectangle((x+3+c*3+c//3,y+11+r*4,x+4+c*3+c//3,y+12+r*4),fill='#b08a6a')
    d.rectangle((x+9,y+18,x+13,y+22),outline='#d1475a')
    # corcho del plan
    x,y=198,46;d.rectangle((x-2,y-2,x+82,y+56),fill=I);d.rectangle((x-1,y-1,x+81,y+55),fill='#8a4a34');d.rectangle((x+2,y+2,x+78,y+52),fill='#d99c5c')
    for _ in range(90): d.point((x+3+R.randrange(75),y+3+R.randrange(49)),fill='#b87a42')
    d.rectangle((x+24,y+8,x+56,y+36),fill='#2f62b8',outline=I)
    d.polygon([(x+27,y+18),(x+40,y+10),(x+53,y+18)],outline='#cfe6ff');d.rectangle((x+28,y+31,x+52,y+33),outline='#cfe6ff')
    for k in range(4): d.line((x+31+k*6,y+20,x+31+k*6,y+30),fill='#cfe6ff')
    fotos=[(6,6,'policia_capitan'),(60,5,'banker_chicken'),(6,30,'policia_antidisturbios'),(60,29,'dron_policial')]
    for fx,fy,n in fotos:
        d.rectangle((x+fx,y+fy,x+fx+15,y+fy+19),fill='#fff3d8',outline=I);e=ene(n).crop((8,2,30,20)).resize((13,11),0);im.pega(e,(x+fx+1,y+fy+3),e)
    for a,b in(((x+14,y+7),(x+30,y+12)),((x+67,y+6),(x+50,y+16)),((x+14,y+31),(x+30,y+28)),((x+67,y+30),(x+50,y+32))): d.line((*a,*b),fill='#d1475a');d.rectangle((a[0]-1,a[1]-1,a[0],a[1]),fill='#ff5a6e')
    # vitrina
    x,y=298,78;d.rectangle((x,y,x+56,y+84),fill=I);d.rectangle((x+1,y+1,x+55,y+83),fill='#1f8f98');d.line((x+1,y+1,x+55,y+1),fill='#63c9c4')
    for r in range(3):
        yy=y+5+r*24;d.rectangle((x+4,yy,x+52,yy+21),fill='#ffe2a0',outline=I);d.rectangle((x+5,yy+18,x+51,yy+20),fill='#c98a4a')
    for k,(n,cx,r) in enumerate((('torta',3,0),('croissant',26,0),('donut_bribe',3,1),('pan_dorado',26,1),('baguette',3,2),('hard_bolillo',26,2))):
        o=obj(n).resize((22,22),0);im.pega(o,(x+4+cx-1,y+4+r*24),o)
    for r in range(3): d.line((x+44,y+7+r*24,x+38,y+13+r*24),fill='#ffffff')
    d.rectangle((x+4,y+77,x+52,y+81),fill='#17707a')
    # radio
    x,y=308,60;caja(d,x,y,34,18,'#d1475a','#ff7d8c','#9c2c40');d.ellipse((x+3,y+4,x+13,y+14),fill='#3a1d1a');d.ellipse((x+5,y+6,x+11,y+12),fill='#fbe6bf');d.rectangle((x+17,y+4,x+30,y+8),fill='#ffe2a0');d.rectangle((x+24,y+4,x+24,y+8),fill='#d1475a')
    d.rectangle((x+18,y+11,x+20,y+13),fill='#fbe6bf');d.rectangle((x+26,y+11,x+28,y+13),fill='#fbe6bf');d.line((x+28,y,x+36,y-11),fill=I)
    # perchero
    x,y=364,80;d.rectangle((x,y,x+56,y+2),fill='#ffcf56',outline=I);d.rectangle((x+1,y,x+3,y+84),fill='#c98a2e',outline=I);d.rectangle((x+53,y,x+55,y+84),fill='#c98a2e',outline=I)
    for k,(c,c2,t) in enumerate((('#2b2f3f','#1c1f2c','traje'),('#ef872a','#c9661a','preso'),('#f58daf','#d96d92','rosa'),('#7a2f8f','#5a1f6c','rey'))):
        cx=x+6+k*12;d.line((cx+5,y+3,cx+5,y+7),fill=I);d.polygon([(cx+5,y+6),(cx+11,y+13),(cx+11,y+46),(cx-1,y+46),(cx-1,y+13)],fill=c,outline=I)
        d.rectangle((cx+7,y+14,cx+10,y+44),fill=c2)
        if t=='preso':
            for q in range(17,44,6): d.rectangle((cx,y+q,cx+10,y+q+1),fill='#fff3d8')
        if t=='traje': d.polygon([(cx+3,y+10),(cx+7,y+10),(cx+5,y+22)],fill='#fff3d8');d.line((cx+5,y+12,cx+5,y+20),fill='#d1475a')
        if t=='rey': d.rectangle((cx-1,y+40,cx+11,y+45),fill='#fff3d8')
        if t=='rosa': d.rectangle((cx+4,y+18,cx+5,y+40),fill='#59d7dd')
    c=obj('crumb_crown');im.pega(c,(x+30,y-22),c)
    d.rectangle((x+10,y-10,x+24,y-2),fill='#2b2f3f',outline=I);d.rectangle((x+6,y-3,x+28,y),fill='#2b2f3f',outline=I);d.rectangle((x+11,y-5,x+23,y-4),fill='#d1475a')
    d.rectangle((x+8,y+72,x+24,y+82),fill='#8a4a34',outline=I);d.rectangle((x+30,y+74,x+48,y+82),fill='#1f8f98',outline=I)
    # túnel
    x,y=322,186;d.polygon([(x,y),(x+58,y),(x+66,y+28),(x-8,y+28)],fill=I);d.polygon([(x+3,y+3),(x+55,y+3),(x+61,y+25),(x-3,y+25)],fill='#180b16')
    d.rectangle((x+18,y+4,x+20,y+25),fill='#c98a2e');d.rectangle((x+36,y+4,x+38,y+25),fill='#c98a2e')
    for q in(8,14,20): d.rectangle((x+18,y+q,x+38,y+q+1),fill='#ffcf56')
    for k in range(3): d.polygon([(x+58+k*2,y-2+k*2),(x+74+k*2,y+6+k*2),(x+74+k*2,y+9+k*2),(x+58+k*2,y+1+k*2)],fill='#8a4a34',outline=I)
    # bolsas de dinero
    m=ext('money_pile');im.pega(m,(120,186),m);m=ext('gold_bars');im.pega(m,(148,196),m);m=ext('chest_open');im.pega(m,(92,192),m)
    # pollito y mesa
    x,y=178,138;d.polygon([(x+6,y),(x+110,y),(x+118,y+26),(x-2,y+26)],fill='#e0a05c',outline=I)
    for q in range(4,26,6): d.line((x+4-q//5,y+q,x+112+q//4,y+q),fill='#c98a4a')
    d.rectangle((x-2,y+26,x+118,y+34),fill='#a65d3e',outline=I);d.rectangle((x+4,y+35,x+11,y+58),fill='#8a4a34',outline=I);d.rectangle((x+105,y+35,x+112,y+58),fill='#8a4a34',outline=I)
    d.polygon([(x+28,y+3),(x+92,y+3),(x+97,y+23),(x+22,y+23)],fill='#2f62b8',outline=I)
    for k in range(4): d.rectangle((x+34+k*14,y+7,x+44+k*14,y+13),outline='#cfe6ff')
    for k in range(3): d.rectangle((x+36+k*18,y+16,x+48+k*18,y+20),outline='#cfe6ff')
    d.line((x+39,y+13,x+42,y+16),fill='#ffcf56');d.line((x+60,y+16,x+68,y+13),fill='#ffcf56');d.line((x+84,y+17,x+88,y+17),fill='#ff5a6e')
    t=obj('oxxo_coffee').resize((20,20),0);im.pega(t,(x+2,y-3),t);t=obj('croissant').resize((22,22),0);im.pega(t,(x+95,y-2),t)
    for k,n in enumerate(('policia_pato','guard_goose')): e=ene(n).resize((18,18),0);im.pega(e,(x+50+k*22,y+4),e)
    # viga del techo y banderines de papel picado; al centro cuelga el letrero, que es otra imagen
    d.rectangle((-OX,-OY,W,-OY+13),fill='#6b3527');d.line((-OX,-OY+13,W,-OY+13),fill=I);d.line((-OX,-OY+12,W,-OY+12),fill='#552820')
    for x in range(-OX,W,64): d.rectangle((x,-OY,x+9,-OY+17),fill='#8a4a34',outline=I)
    cols=['#ffcf56','#f59bb4','#1fa39a','#fff3d8','#ff7a4a']
    ola=lambda k:int(6+10*math.sin((k%7)/6*math.pi))
    for k in range(-7,35):
        if 6<=k<=19: continue
        bx=k*16;by=ola(k);d.line((bx,by,bx+16,ola(k+1)),fill=I)
        d.polygon([(bx+3,by+1),(bx+13,by+1),(bx+13,by+10),(bx+11,by+8),(bx+8,by+11),(bx+5,by+8),(bx+3,by+10)],fill=cols[k%5]);d.point((bx+6,by+4),fill=I);d.point((bx+10,by+4),fill=I);d.point((bx+8,by+6),fill=I)
    margenes(im)
    luz(im,'#6d4a86',[(238,96,150,118,(.62,.60,.36),1),(119,132,86,80,(.85,.42,.12),1),(-62,96,60,80,(.30,.24,.18),.8),(478,110,56,80,(.16,.2,.3),.8),(40,80,46,40,(.10,.16,.34),1),(326,120,52,60,(.36,.34,.16),.8),(392,120,52,64,(.30,.26,.2),.7)])
    return im.im
def ladrillo(d,x0,y0,x1,y1,b='#c25a3f',j='#8f3a29',l='#dd7a58',h=9,w=22):
    d.rectangle((x0,y0,x1,y1),fill=b)
    for r,y in enumerate(range(y0,y1,h)):
        d.line((x0,y,x1,y),fill=j)
        for x in range(x0-(r%2)*w//2,x1,w):
            if x>=x0: d.line((x,y,x,min(y1,y+h-1)),fill=j)
            if x+3>=x0: d.line((x+3,y+1,min(x1,x+w-8),y+1),fill=l)
            if R.random()<.12: d.rectangle((max(x0,x+1),y+1,min(x1,x+w-1),y+h-2),fill=R.choice(['#b04f37','#cf6a4a']))
def horno():
    I=TINTA;im=Lienzo('#c25a3f');d=im;W,H=427+OX,240+OY;ladrillo(d,-OX,-OY,W,H)
    # arco de cantera
    d.rounded_rectangle((26,34,400,190),74,fill='#fbe6bf',outline=I);d.rectangle((26,120,400,166),fill='#fbe6bf');d.line((26,120,26,166),fill=I);d.line((400,120,400,166),fill=I)
    for k in range(13):
        a=math.pi+k*math.pi/12;cx=213+187*math.cos(a)*.97;cy=112+78*math.sin(a);d.line((cx,cy,213+168*math.cos(a),112+62*math.sin(a)),fill='#d9b27c')
    d.rounded_rectangle((42,50,384,190),62,fill='#4a1512',outline=I);d.rectangle((42,120,384,166),fill='#4a1512')
    # fuego al fondo con tramado
    p=im.im.load()
    pal=['#4a1512','#7c1f17','#b32d1a','#d9361f','#ff7a1f','#ffb03a','#ffd968']
    for y in range(52,166):
        for x in range(44,383):
            if p[x+OX,y+OY]!=px('#4a1512'): continue
            u=(x-213)/170;ond=6*math.sin(x*.11)+4*math.sin(x*.23+1)
            v=(y+ond-62)/104*(1-.62*u*u)*7.4;v=v+BAYER[y%4][x%4]/16-.5
            p[x+OX,y+OY]=px(pal[max(0,min(6,int(v)))])
    # charolas
    for k in range(4):
        x=62+k*78;d.polygon([(x+4,150),(x+64,150),(x+70,162),(x-2,162)],fill='#4f3f52',outline=I);d.line((x+4,151,x+64,151),fill='#b9a9c4')
    ladrillo(d,-OX,179,W,H)
    # repisa
    d.rectangle((-OX-2,166,W+2,178),fill='#fbe6bf',outline=I);d.line((-OX,167,W,167),fill='#fffaf0');d.rectangle((-OX,174,W,177),fill='#d9b27c')
    luz(im,'#7a4a72',[(213,130,250,120,(.75,.42,.16),1)])
    return im.im
def pared(d,W,H,az,zoc):
    I=TINTA
    for _ in range(190):
        x,y=R.randrange(-OX,W),R.randrange(-OY,az-8);d.rectangle((x,y,x+R.randrange(3,12),y+1),fill=R.choice(['#e28a9c','#cf6b82']))
    d.rectangle((-OX,az-5,W,az-1),fill='#fbe6bf');d.line((-OX,az-6,W,az-6),fill=I);d.line((-OX,az,W,az),fill=I)
    for ty in range(az+1,zoc,12):
        for tx in range(-2-12*9,W,12):
            d.rectangle((tx,ty,tx+10,ty+10),fill='#fff3d8');k=((tx//12)+(ty//12))%2;c='#1f8f98' if k else '#2f62b8'
            d.polygon([(tx+5,ty+1),(tx+9,ty+5),(tx+5,ty+9),(tx+1,ty+5)],fill=c);d.rectangle((tx+4,ty+4,tx+6,ty+6),fill='#ffcf56' if k else '#fff3d8')
    d.rectangle((-OX,zoc,W,zoc+3),fill='#8a4a34');d.line((-OX,zoc,W,zoc),fill=I)
    for r,y in enumerate(range(zoc+4,H,13)):
        for c,x in enumerate(range(-120,W,20)): d.rectangle((x,y,x+18,y+11),fill='#c9643f' if (r+c)%2 else '#e3a166')
def armario():
    """Solo el cuarto; el espejo y las repisas son piezas aparte para que se acomoden a la ventana."""
    im=Lienzo('#d9778c');W,H=427+OX,240+OY;pared(im,W,H,150,198)
    luz(im,'#7a5590',[(82,110,110,120,(.6,.55,.4),1),(290,110,190,130,(.55,.45,.25),1)]);return im.im
def espejo():
    W,H=117,188;im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);I=TINTA
    d.rounded_rectangle((0,0,116,187),30,fill='#c98a2e',outline=I);d.rounded_rectangle((4,4,112,183),27,fill='#ffcf56',outline=I);d.rounded_rectangle((9,9,107,178),23,fill='#a9cfdf',outline=I)
    for y in range(10,178):
        for x in range(10,107):
            if im.getpixel((x,y))[:3]==px('#a9cfdf') and y*.9+x*.2-60>BAYER[y%4][x%4]*7: im.putpixel((x,y),px('#8fb4cf')+(255,))
    for k in range(4): d.line((20+k*3,46+k*10,50+k*3,16+k*10),fill='#dff4f8')
    d.ellipse((28,148,88,163),fill='#7596b4');return im
def corcho():
    im=Image.new('RGB',(128,128),'#d99c5c');d=ImageDraw.Draw(im)
    for _ in range(300): d.point((R.randrange(128),R.randrange(128)),fill=R.choice(['#c98a4a','#c98a4a','#e8b377']))
    return im
def bocina():
    im=Image.new('RGBA',(82,82),(0,0,0,0));d=ImageDraw.Draw(im);I=TINTA;c=41
    for q,k in((40,I),(38,'#fbe6bf'),(33,I),(31,'#5a2b2b')): d.ellipse((c-q,c-q,c+q,c+q),fill=k)
    for a in range(-27,28,6):
        for b in range(-27,28,6):
            if a*a+b*b<760: d.rectangle((c+a,c+b,c+a+2,c+b+2),fill='#2a1212')
    d.ellipse((c-8,c-8,c+8,c+8),fill='#8a4a34',outline=I);return im
def tabla():
    """Tabla de madera de la que cuelga el letrero de la guarida."""
    im=Image.new('RGBA',(208,41),(0,0,0,0));d=ImageDraw.Draw(im);I=TINTA
    for q in(18,190): d.line((q,0,q,8),fill=I);d.line((q+1,0,q+1,8),fill='#c98a2e')
    d.rectangle((0,8,207,40),fill=I);d.rectangle((1,9,206,39),fill='#6b3527');d.line((1,9,206,9),fill='#a65d3e');d.line((1,24,206,24),fill='#552820')
    for q in(4,202): d.rectangle((q,12,q+1,13),fill='#ffcf56');d.rectangle((q,35,q+1,36),fill='#ffcf56')
    return im
def dibujito(filas,pal):
    im=Image.new('RGBA',(len(filas[0]),len(filas)),(0,0,0,0))
    for y,f in enumerate(filas):
        for x,c in enumerate(f):
            if c in pal: im.putpixel((x,y),px(pal[c])+(255,))
    return im
SIRENA=['...kkkk...','..krrrrk..','.krwrrrrk.','.krwrrrdk.','.krrrrrdk.','kkkkkkkkkk','kggggggggk','kkkkkkkkkk']
CANDADO=['...kkkk...','..kggggk..','..kgkkgk..','..kgkkgk..','kkkkkkkkkk','kooooooook','koookkoook','koookkoook','kooooooook','kkkkkkkkkk']
CHINCHE=['.kkkk.','krwrrk','krrrrk','krrddk','.kddk.','..kk..']
def guarda(im,n,colores=192):
    if im.mode=='RGB': im=im.quantize(colores,dither=0)
    r=os.path.join(SALE,n+'.png');im.save(r,optimize=True);print(f'{n:14s} {im.size[0]}x{im.size[1]}  {os.path.getsize(r)/1024:.1f} KB');return os.path.getsize(r)
if __name__=='__main__':
    os.makedirs(SALE,exist_ok=True)
    total=sum([guarda(guarida(),'guarida'),guarda(horno(),'horno'),guarda(armario(),'armario'),guarda(espejo(),'espejo'),guarda(corcho(),'corcho',8),guarda(bocina(),'bocina'),guarda(tabla(),'tabla'),
      guarda(Image.open(os.path.join(FUENTE,'logo.png')).convert('RGBA'),'logo'),
      guarda(dibujito(SIRENA,{'k':'#1c1230','r':'#ff3b48','w':'#ffe3e3','d':'#c01f35','g':'#ffcf56'}),'sirena'),
      guarda(dibujito(SIRENA,{'k':'#1c1230','r':'#4a4f80','w':'#6d74ad','d':'#3a3f6c','g':'#6d74ad'}),'sirena-apagada'),
      guarda(dibujito(CANDADO,{'k':'#3a1d1a','g':'#8d7f95','o':'#d98a1e'}),'candado'),
      guarda(dibujito(CHINCHE,{'k':'#3a1d1a','r':'#e0384f','w':'#ffd0d0','d':'#a3203a'}),'chinche')])
    print(f'total {total/1024:.1f} KB');assert total<300*1024
