# La ropa de los veintidós aspectos del pollito, en pixel art. Escribe src/game/ropaData.ts.
#   python3 tools/ropa_gen.py            genera los datos
#   python3 tools/ropa_gen.py hoja.png   además pinta una hoja para verlos
# Cada prenda se dibuja por vista (de frente, de frente a la derecha, de lado, de espaldas a la derecha y de
# espaldas) y sigue el rebote del paso. Las vistas a la izquierda son el espejo de las de la derecha.
# El cuadro mide 36 × 42: la caja de 30 × 30 de siempre con 3 pixeles a cada lado y 12 arriba para los sombreros.
import json, math, os, sys
from PIL import Image
import pato_gen as pg
UP=12; OX=3; pg.H=30+UP; pg.W=30+2*OX
PAL={'Y0':'#fff3a8','Y1':'#ffd84d','Y2':'#f6a93b','Y3':'#e07a36','W0':'#ffe27a','W1':'#f9c444','W2':'#ee9a38','W3':'#d9752f','OD':'#5b2e2a','OL':'#b8622f','B0':'#ff8a3d','B1':'#ffc27a','B2':'#e0602c','F0':'#ff9a3d','F1':'#d9702f','P':'#ff9eb2'}
R=lambda *c:list(c)
ROJO=R('#ff8c97','#e8455a','#b42f4d','#8a2340'); NEGRO=R('#6c6684','#3d3752','#2b2640','#1b172b'); BLANCO=R('#ffffff','#f4eefb','#cfc6e2','#a79bc4'); GRIS=R('#c3c0dc','#8d88b3','#666089','#4a4468')
AZUL=R('#86a6f0','#4d6bc4','#36509a','#273a72'); NARANJA=R('#ffc27a','#f58a34','#c9601f','#93421a'); CAFE=R('#c9976a','#8a5a3c','#653e2a','#44291d'); ORO=R('#fff6b8','#ffd45e','#e09a2e','#a8691c'); VINO=R('#d9728c','#a02c4c','#751f3a','#4e1428'); MORADO=R('#d9b8f5','#a05fd0','#7440a3','#4d2a70'); CIAN=R('#d6fbff','#59d7dd','#2f9fae','#1f6d7a'); CREMA=R('#fffaf0','#fbefd6','#e6cfa6','#c0986c'); ROSA=R('#ffd9e6','#ff9dbd','#dd6b95','#a8466c'); PLATA=R('#ffffff','#d2d6ec','#9ba0c6','#6d719c')
class S(pg.Sprite):
    def e(s,cx,cy,rx,ry,ramp,part,clip=None,bias=0):
        cx+=OX; cy+=UP
        for y in range(pg.H):
            for x in range(pg.W):
                nx,ny=(x+.5-cx)/rx,(y+.5-cy)/ry; r=math.hypot(nx,ny)
                if r>1 or (clip and not clip(x-OX,y-UP)): continue
                d=nx*-.62+ny*-.78+bias
                s.put(x,y,ramp[0] if d>.42 and .38<r<.92 else ramp[1] if d>-.3 else ramp[3] if d<-.68 and r>.78 else ramp[2],part)
    solo=False
    def r(s,x0,y0,rows,pal,part='ropa'):
        for j,row in enumerate(rows):
            for i,ch in enumerate(row):
                if ch in pal and not (s.solo and not s.px[max(0,min(pg.H-1,y0+j+UP))][max(0,min(pg.W-1,x0+i+OX))]): s.put(x0+i+OX,y0+j+UP,pal[ch],part)
    def b(s,x0,y0,w,h,ramp,part='ropa'):
        for j in range(h):
            for i in range(w): s.put(x0+i+OX,y0+j+UP,ramp[0] if j==0 and h>1 else ramp[2] if (j==h-1 and h>1) or i==w-1 else ramp[1],part)
    def tinta(s,ramp,part,arriba,cond=None):
        # viste las partes: conserva la luz del pato y le cambia el color
        o={PAL['Y0']:0,PAL['Y1']:1,PAL['Y2']:2,PAL['Y3']:3,PAL['W0']:0,PAL['W1']:1,PAL['W2']:2,PAL['W3']:3}
        for y in range(pg.H):
            for x in range(pg.W):
                if s.part[y][x] in part and y-UP>=arriba and (not cond or cond(x-OX,y-UP)) and s.px[y][x] in o: s.px[y][x]=ramp[o[s.px[y][x]]]; s.part[y][x]='ropa'
LENTE='#eaf6ff'
MEZCLA=R('#cfe2ff','#7fa8e6','#567cc0','#3a5690'); MASA=R('#fffaf0','#f8e6c2','#dfbf8a','#b08a58'); LATON=R('#fff0a3','#f0c052','#c98a2e','#92601f')
PAN=R('#ffd58a','#e79a45','#c06f2b','#86451f'); AZUCAR=R('#fffaf0','#fbe9d2','#e6c4a0','#b98a63'); VERDE=R('#a9e08a','#5fae52','#3d7f3c','#2a5a2c')
V={'down':(15,12.3),'down-right':(16,12.4),'right':(16,12.5),'up-right':(14.6,12.4),'up':(15,12.3)}
FRENTE={'down':0,'down-right':2,'right':5,'up-right':3,'up':0}
ATRAS=('up','up-right')
def aro(s,cx,cy,rx,ry,gx,gy,frente):
    """La rosca en perspectiva: masa gordita con tiras de azúcar y de ate. Primero la mitad de atrás; la de enfrente, después de la cabeza."""
    for y in range(-UP,16):
        for x in range(-OX,33):
            nx,ny=(x+.5-cx)/rx,(y+.5-cy)/ry; d=math.hypot(nx,ny)
            if d>1 or math.hypot((x+.5-cx)/gx,(y+.5-cy+1.2)/gy)<1 or (y+.5>cy)!=frente: continue
            g=math.degrees(math.atan2(ny,nx))%360; luz=ny if frente else -.5; n=0 if luz<.38 else 1 if luz<.78 else 2
            t=PAN[n if n else (0 if d>.6 and nx<.2 else 1)]
            for c,m,w in ((90,AZUCAR,15),(48,ROJO,10),(132,VERDE,10),(14,AZUCAR,10),(166,ROJO,10),(215,VERDE,14),(270,ROJO,16),(325,AZUCAR,14)):
                if abs((g-c+180)%360-180)<w: t=m[n]
            s.put(x+OX,y+UP,t,'gorro')
# ---- los que se ganan con un logro
CAQUI=R('#f3e2b4','#d8bd82','#b0925a','#7d6239'); HUESO=R('#ffffff','#f6f1e6','#d6cdbd','#a39a8c'); LILA=R('#d9c2ff','#a884e0','#7a57b5','#523a80')
LOGROS=('mariachi','luchador','samurai','cientifico','catrin','fantasma','aviador','explorador')
def viste_logro(id,s,v,b,fase):
    hx,hy=V[v]; hy+=b; f=FRENTE[v]; atras=v in ATRAS; lado=v=='right'; cx=round(hx+f*.55); top=round(hy-8.6); y=19+b; x=round(hx-6+f*.3); ey=13+b
    ropa=lambda xx,yy:0<=yy+b+UP<pg.H and s.part[yy+b+UP][xx+OX]=='ropa'
    pinta=lambda xx,yy,c: ropa(xx,yy) and s.put(xx+OX,yy+b+UP,c,'ropa')
    if fase=='cuerpo':
        t=lambda ramp,partes=('body','wing','tail'): s.tinta(ramp,partes,0)
        if id=='mariachi':
            t(NEGRO)
            # Botonadura de plata por los costados, como en el traje de charro.
            for yy in range(18,27,2):
                for xx in ((8,21) if v in('down','up') else (9,20) if v!='right' else (12,)): pinta(xx,yy,PLATA[0])
        if id=='luchador':
            t(LILA,('wing',))
            for xx in range(4,27):
                for yy in range(23,28):
                    if 0<=yy+b+UP<pg.H and s.part[yy+b+UP][xx+OX] in('body','tail'): s.put(xx+OX,yy+b+UP,LILA[1] if yy<26 else LILA[2],'ropa')
        if id=='samurai':
            t(VINO)
            for yy in (20,23,26):
                for xx in range(4,27): pinta(xx,yy,ORO[1] if (xx+yy)%3 else NEGRO[2])
        if id=='cientifico': t(HUESO)
        if id=='catrin':
            t(NEGRO)
            if not atras:
                for yy in (21,23,25):
                    for xx in range(cx-3,cx+4):
                        if xx!=cx: pinta(xx,yy,HUESO[1])
        if id=='fantasma':
            t(HUESO)
            for xx,y0 in ((8,20),(12,22),(18,21),(22,20)):
                for yy in range(y0,27): pinta(xx,yy,HUESO[2])
        if id=='aviador': t(CAFE)
        if id=='explorador':
            t(CAQUI)
            if not atras:
                for xx in (cx-5,cx+3): s.r(xx,23+b,['kkk','k.k'],{'k':CAQUI[3]})
    if fase=='cuello':
        if id=='mariachi':
            if atras: s.r(9,y,['.wwwwwwwwwww.'],{'w':BLANCO[2]}); return
            s.r(cx-4,y,['wwwwwwwww','.wwwwwww.','..wwwww..'],{'w':BLANCO[1]}); s.r(cx-4,y,['RR.....RR','RRRrRrRRR','RRRRrRRRR','RR.....RR'],{'R':ROJO[1],'r':ROJO[3]})
        if id=='luchador':
            s.r(x-1 if not atras else 7,y+4,['g'*14,'G'*14],{'g':ORO[1],'G':ORO[2]})
            if not atras: s.r(cx-3,y+3,['.GGGGG.','GgrrrgG','GgrrrgG','.GGGGG.'],{'G':ORO[1],'g':ORO[0],'r':ROJO[1]})
        if id=='samurai':
            s.r(x-1,y,['.nnnnnnnnnnnnn.','ggggggggggggggg'] if not atras else ['.nnnnnnnnnnnnn.'],{'n':NEGRO[2],'g':ORO[1]})
            if not atras: s.r(cx-1,y+2,['OoO','oOo'],{'O':ORO[0],'o':ORO[2]})
        if id=='cientifico':
            if atras: s.r(9,y,['.wwwwwwwwwww.'],{'w':HUESO[2]}); return
            s.r(cx-4,y,['ww.vvv.ww','.wwvVvww.','..wwVww..','...wVw...','....V....'],{'w':HUESO[0],'v':VERDE[1],'V':VERDE[2]}); s.r(cx+3,y+4,['rk.','HHH','HHH'],{'r':ROJO[1],'k':AZUL[1],'H':HUESO[2]})
        if id=='catrin':
            if atras: return
            s.r(cx-4,y,['wwwwwwwww','MMMmwmMMM','.MMMmMMM.','MMM...MMM'],{'w':BLANCO[1],'M':LILA[1],'m':LILA[2]})
        if id=='aviador':
            s.r(x-1,y,['.wwWwwWwwWwww.','wwwwwwwwwwwwww'],{'w':CREMA[0],'W':CREMA[2]})
            if atras: s.r(17,y+1,['RRRR....','.RRRRRR.','..rRRRRR','....rrRR'],{'R':ROJO[1],'r':ROJO[2]})
            else: s.r(cx-5,y+1,['RRRRRRRRRRR','.rrrrrrrrr.'],{'R':ROJO[1],'r':ROJO[2]}); s.r(cx+2,y+3,['RRr','RRr','.Rr'],{'R':ROJO[1],'r':ROJO[2]})
        if id=='explorador':
            s.r(x,y,['.hVVVVVVVVv.','.vvvvvvvvvv.'],{'h':VERDE[0],'V':VERDE[1],'v':VERDE[2]})
            if not atras: s.r(cx-4,y+2,['k.......k','.kkk.kkk.','.kKkkkKk.','.kkk.kkk.'],{'k':NEGRO[2],'K':CIAN[0]})
    if fase=='gorro':
        if id=='mariachi':
            s.e(hx,top+2.6,14.2,3.6,NEGRO,'gorro'); s.e(hx,top-3.2,5.6,6.2,NEGRO,'gorro',clip=lambda xx,yy:yy<=top+2)
            for i in range(-13,14):
                if i%2==0: s.put(round(hx+i)+OX,round(top+2.6+(1-(i/14.2)**2)**.5*2.6)+UP,ORO[1],'gorro')
            s.b(round(hx-5),top+1,11,1,ORO,'gorro'); s.r(round(hx)-2,top-5,['.g.g.','g.G.g','.g.g.'],{'g':ORO[1],'G':ORO[0]})
        if id=='luchador':
            s.e(hx,hy,10,9,LILA,'gorro',clip=(None if atras else lambda xx,yy: not (hy+(.4 if lado else 1.6)<=yy<=hy+5.4 and hx-3.4+f*.9<=xx<=(99 if lado else hx+3.4+f*.9))))
            s.r(round(hx)-1,top,['gg','GG','gg','GG'],{'g':ORO[1],'G':ORO[0]})
            if atras:
                for j in range(5): s.r(round(hx)-3+(-2 if v=='up-right' else 0),top+5+j*2,['w...w' if j%2 else '.w.w.'],{'w':BLANCO[1]})
        if id=='samurai':
            s.e(hx,top+5.4,11.6,4.4,NEGRO,'gorro',clip=lambda xx,yy: yy>=top+3 and (atras or abs(xx+.5-hx-f*.7)>7.2)); s.e(hx,top+1.2,10.2,6,VINO,'gorro',clip=lambda xx,yy:yy<=top+4); s.b(round(hx-10),top+4,20,1,ORO,'gorro')
            if not atras:
                s.r(cx-7,top-7,['g............g','gg..........gg','.gg........gg.','.GgG......GgG.','..GggG..GggG..','....GggggG....','.....GrrG.....'],{'g':ORO[0],'G':ORO[1],'r':ROJO[1]})
            else: s.r(round(hx)-1,top-6,['rr','RR','rr'],{'r':ROJO[1],'R':ROJO[2]})
        if id=='cientifico':
            for dx,dy,r in ((-8.6,4.4,3.4),(-9.4,1,3),(8.6,4.4,3.4),(9.4,1,3),(-5.6,-1,3),(5.6,-1,3),(0,-1.6,3.2)) if not atras else ((-8,4,4),(8,4,4),(0,5,6.4),(-5,-.6,3.6),(5,-.6,3.6),(0,-1,3.6)):
                if not(lado and dx>6): s.e(hx+dx,top+dy,r,r*.92,HUESO,'gorro')
            if not atras: s.r(round(hx-7+f*.9) if not lado else 11,top+3,(['kkkkkk.kkkkkk','kcCCckkkcCCck','kcCcckkkcCcck','.kkkk...kkkk.'] if not lado else ['...kkkkkk','kkkkcCCck','...kcCcck','....kkkk.']),{'k':NEGRO[1],'c':VERDE[1],'C':VERDE[0]},'gorro')
            else: s.r(round(hx-8),top+4,['k'*17],{'k':NEGRO[1]},'gorro')
        if id=='catrin':
            s.e(hx,top+2.4,11.4,2.3,NEGRO,'gorro'); s.b(round(hx-6),top-9,12,11,NEGRO,'gorro'); s.r(round(hx-6),top-1,['m'*12,'M'*12],{'m':LILA[1],'M':LILA[2]},'gorro'); s.r(round(hx-5),top-8,['h','h','h','h','h'],{'h':GRIS[1]},'gorro')
            s.r(round(hx+(2 if not atras else -6)),top-3,['.n.n.','nNnNn','.nyn.','nNnNn','.n.n.'],{'n':NARANJA[1],'N':NARANJA[0],'y':ROJO[1]},'gorro')
        if id=='fantasma':
            s.e(hx,hy-.4,10.3,9.5,HUESO,'gorro',clip=(None if atras else lambda xx,yy: not (hy+(.4 if lado else 2.2)<=yy<=hy+5 and hx-3+f*.9<=xx<=(99 if lado else hx+3.2+f*.9))))
            for xx,a,z in ((-7,2,9),(6,1,8)): 
                for yy in range(top+a,top+z): s.put(round(hx+xx)+OX,yy+UP,HUESO[2],'gorro')
            s.r(round(hx-4),top+1,['rwr','wrw','rwr'],{'r':ROJO[1],'w':ROJO[0]},'gorro'); s.r(round(hx-5),top,['k','.','.','.','k'],{'k':NEGRO[1]},'gorro')
        if id=='aviador':
            s.e(hx,hy-.2,10.1,9.2,CAFE,'gorro',clip=(None if atras else lambda xx,yy: not (hy-1.8<=yy<=hy+6 and hx-6.4+f*.9<=xx<=hx+6.4+f*.9)))
            for yy in range(top,top+5): s.put(round(hx)+OX,yy+UP,CAFE[2],'gorro')
            s.b(round(hx-10),top+4,20,1,NEGRO,'gorro')
            if not atras: s.r(round(hx-7+f*.9) if not lado else 11,top+2,(['.llll...llll.','lcCCl.lllcCCcl'[:13],'lcCcllllcCccl','lccclll.lcccl','.llll...llll.'] if not lado else ['....llll.','llllcCCcl','....cCccl','lllllcccl','....llll.']),{'l':LATON[1],'c':CIAN[1],'C':CIAN[0]},'gorro')
        if id=='explorador':
            s.e(hx,top+3,13,2.7,CAQUI,'gorro'); s.e(hx,top-.6,8.2,5.6,CAQUI,'gorro',clip=lambda xx,yy:yy<=top+2); s.b(round(hx-8),top+1,16,2,CAFE,'gorro'); s.b(round(hx)-1,top-7,2,1,CAQUI[1:]+CAQUI[3:],'gorro')
            for dx in (-4,4): s.r(round(hx+dx),top-4,['d','d','d','d'],{'d':CAQUI[2]},'gorro')
    if fase=='cara' and not atras:
        if id=='mariachi':
            if lado: s.r(20,ey+4,['bbb.','.bbb'],{'b':NEGRO[2]})
            else: s.r(cx-5,ey+4,['.bbb...bbb.','bbbbb.bbbbb','bb.......bb'] if v=='down' else ['.bbb..bbb.','bbbb..bbbb','b........b'],{'b':NEGRO[2]})
        if id=='luchador':
            K={'g':BLANCO[1],'k':PAL['Y1']}
            if lado: s.r(15,ey-2,['.ggggg..','ggkkkkgg','gkkkkkkg','gkkkkkkg','.ggkkgg.'],K); s.r(5,ey-2,['g...','.gg.','..gg','.gg.','g...'],K)
            else: s.r(7 if v=='down' else 9,ey-2,['gg....g..g....gg','.gkkkkgggggkkkkg'[:16],'gkkkkkkg.gkkkkkk'[:16],'gkkkkkkg.gkkkkkg'[:16],'.ggkkgg...ggkkg.'],K)
        if id=='catrin':
            K={'w':HUESO[0],'d':HUESO[2],'k':NEGRO[3],'r':ROJO[1],'n':NARANJA[1]}
            if lado: s.r(13,ey-3,['..wwwwwwww.','.wwwkkkkwww','wwwkkkkkkww','wwwkkkkkkww','wwwwkkkkwww','.wwwwwwwww.','..kwkwkw...'],K)
            else: s.r(6 if v=='down' else 8,ey-3,['..wwwwwwwwwwwwww..','.wwkkkkwwwwkkkkww.','wwkkkkkkwwkkkkkkww','wwkkkkkkwwkkkkkkww','wwwkkkkwwwwkkkkwww','.www..........www.','..wkwk......kwkw..'],K)
        if id=='fantasma':
            K={'o':HUESO[3],'k':PAL['Y1']}
            if lado: s.r(16,ey-3,['..ooo..','.okkko.','okkkkko','okkkkko','okkkkko','.okkko.','..ooo..'],K)
            else: s.r(7 if v=='down' else 9,ey-3,['..ooo...ooo..','.okkko.okkko.','okkkkkokkkkko','okkkkkokkkkko','okkkkkokkkkko','.okkko.okkko.','..ooo...ooo..'],K)
def viste(id,s,v,b,fase,zurdo=False):
    if id in LOGROS: return viste_logro(id,s,v,b,fase)
    hx,hy=V[v]; hy+=b; f=FRENTE[v]; atras=v in ATRAS; lado=v=='right'; cx=round(hx+f*.55)
    top=round(hy-8.6)
    if fase=='cuerpo':
        t=lambda ramp,arriba=0,partes=('body','wing','tail'): s.tinta(ramp,partes,arriba)
        if id=='gangster':
            t(NEGRO); 
            for x in range(8,23,3):
                for y in range(18,27):
                    if s.part[y+b+UP][x+OX]=='ropa': s.put(x+OX,y+b+UP,GRIS[2],'ropa')
        if id=='prisoner': 
            t(NARANJA)
            for y in (21,24):
                for x in range(4,27):
                    if s.part[y+b+UP][x+OX]=='ropa': s.put(x+OX,y+b+UP,CREMA[1],'ropa')
        if id=='baker': t(BLANCO)
        if id=='executive': t(AZUL)
        if id=='pink': t(VINO,0,('body',)); t(MORADO,0,('wing',)); t(ROSA,0,('tail',))
        if id=='ninja': t(NEGRO)
        if id=='undercover': t(AZUL)
        if id=='pirate': t(ROJO,0,('body',)); t(CAFE,0,('wing',))
        if id=='golden': t(ORO,0,('body','wing','tail'))
        if id=='king':
            t(MORADO,0,('body','wing','tail'))
        if id=='maquinista':
            t(BLANCO,0,('wing',)); t(MEZCLA,0,('body','tail'))
            for x in range(6,25,3):
                for y in range(16,27):
                    if s.part[y+b+UP][x+OX]=='ropa' and s.px[y+b+UP][x+OX] in MEZCLA: s.put(x+OX,y+b+UP,BLANCO[1],'ropa')
        if id=='masa_madre':
            t(MASA)
            for x,y in ((10,23),(13,25),(18,24),(20,22),(8,20),(16,22)):
                if s.part[y+b+UP][x+OX]=='ropa': s.put(x+OX,y+b+UP,MASA[2],'ropa'); s.put(x+OX,y-1+b+UP,MASA[0],'ropa')
        if id=='rosca':
            t(PAN)
            for i,x0 in enumerate((8,13,18,23)):
                for y in range(17,27):
                    for q in (x0+(y-17)//3-1,x0+(y-17)//3):
                        if y+b+UP<pg.H and s.part[y+b+UP][q+OX]=='ropa': s.put(q+OX,y+b+UP,AZUCAR[1] if i%2 else ROJO[1] if i else VERDE[1],'ropa')
    if fase=='cuello' and id=='rosca': s.r(round(hx-6+f*.3),19+b,['.wwwwwwwwwww.','w.ww.www.ww.w'],{'w':AZUCAR[0]}); return
    if fase=='cuello':
        y=19+b
        if atras:
            if id in('gangster','executive'): s.r(9,y,['.wwwwwwwwwww.'],{'w':BLANCO[2]})
            if id=='king': s.r(7,y,['.wwkwwwkwwwkww.','wwwwwkwwwkwwwww'],{'w':BLANCO[1],'k':NEGRO[1]})
            if id in('robber','baker'): s.r(9,y,['.rrrrrrrrrrr.'],{'r':ROJO[2]}); s.r(10,y+1,['RRRRRRRRRR'],{'R':ROJO[1]}); s.r(13 if v=='up' else 10,y,['.RRR.','RRrRR','.R.r.','R...r'],{'R':ROJO[1],'r':ROJO[2]})
            if id=='pirate': s.r(10,y+4,['kkkkkkkkkk'],{'k':NEGRO[2]})
            if id=='ninja': s.r(9,y,['.rrrrrrrrrrr.'],{'r':NEGRO[3]})
            if id=='maquinista': s.r(9,y,['.yyyyyyyyyyy.'],{'y':ROJO[2]}); s.r(11 if v=='up' else 9,y+1,['a.....a','.a...a.','..aaa..','..aga..'],{'a':MEZCLA[3],'g':LATON[1]})
            if id=='masa_madre': s.r(8,y,['.mmmmmmmmmmmmm.','mm.mm.mmm.mm.mm'],{'m':MASA[1]}); s.r(9,y+1,['cccccccccccc'],{'c':CAFE[2]})
            return
        x=round(hx-6+f*.3)
        if id in('robber','baker'):
            s.r(x,y,['.hRRRRRRRRRr.','rRRRRRRRRRRRr'],{'h':ROJO[0],'R':ROJO[1],'r':ROJO[2]}); s.r(x+2,y+2,['RRRRRRRrr','.RRRRRrr.','..RRRrr..','...Rr....'],{'R':ROJO[1],'r':ROJO[2]})
        if id in('gangster','executive'):
            c=VINO if id=='gangster' else ROJO
            s.r(cx-4,y,['wwwwwwwww','.wwwcwww.','..wwcww..','...wcw...','....c....'],{'w':BLANCO[1],'c':c[1]}); s.put(cx+OX,y+1+UP,c[0],'ropa')
            if id=='gangster': s.r(cx-5,y+3,['g','.g'],{'g':ORO[1]}); s.r(cx+4,y+3,['r','.'],{'r':ROJO[1]})
        if id=='prisoner': s.r(cx-3,y+2,['wwwwwww','wkwkkww'],{'w':CREMA[0],'k':NEGRO[1]}); s.r(cx-4,y,['oooooooo'],{'o':NARANJA[3]})
        if id=='pink': s.r(cx-4,y,['c.......c','cc.....cc','.cc...cc.','..cc.cc..'],{'c':CIAN[1]}); s.r(cx,y+3,['m','m'],{'m':CIAN[0]})
        if id=='ninja': s.r(x,y,['.rrrrrrrrrrr.'],{'r':NEGRO[3]}); s.r(x+1,y+4,['RRRRRRRRRRR','...rr......'],{'R':ROJO[1],'r':ROJO[2]})
        if id=='undercover': s.r(cx-4,y,['nnnnknnnn','...nkn...','....k....'],{'n':AZUL[3],'k':NEGRO[2]}); s.r(cx+3,y+2,['.g.','gGg','.g.'],{'g':ORO[1],'G':ORO[0]}); s.r(cx-6,y+2,['k.','kk','kk'],{'k':NEGRO[1]})
        if id=='pirate': s.r(x,y,['.hRRRRRRRRRr.','.rrrrrrrrrr.'],{'h':CREMA[0],'R':CREMA[1],'r':CREMA[2]}); s.r(cx-5,y+4,['kkkkGGkkkk','kkkkGGkkkk'],{'k':NEGRO[2],'G':ORO[1]})
        if id=='golden': s.r(x,y,['.gggggggggggg.','gGGGGGGGGGGGGg'],{'g':ORO[3],'G':ORO[0]}); s.r(cx-2,y+2,['.rr.','rRRr','.rr.'],{'r':ROJO[2],'R':ROJO[0]}); 
        if id=='king': s.r(x-1,y,['.wwkwwwkwwwkww.','wwwwwkwwwkwwwww','.www.......www.'],{'w':BLANCO[1],'k':NEGRO[1]}); s.r(cx-1,y+2,['GrG','.G.'],{'G':ORO[1],'r':ROJO[1]})
        if id=='maquinista':
            s.r(x,y,['.hYYYYYYYYYy.','yYwYYYwYYYwYy'],{'h':ROJO[0],'Y':ROJO[1],'y':ROJO[2],'w':BLANCO[0]}); s.r(cx-1,y+2,['YYY','.y.'],{'Y':ROJO[1],'y':ROJO[2]})
            s.r(cx-5,y+2,['a........a','aa......aa','.g......g.'],{'a':MEZCLA[3],'g':LATON[1]})
        if id=='masa_madre':
            s.r(x-1,y,['.mmmmmmmmmmmmm.','mmmMmmmMmmmMmmm','.m..mm..mm..mm.'],{'m':MASA[1],'M':MASA[0]}); s.r(cx-6,y+3,['ccccccccccccc'],{'c':CAFE[2]}); s.r(cx-3,y+2,['cc.c.cc','.ccccc.','cc.c.cc'],{'c':CAFE[1]}); s.r(cx-1,y+3,['rrr','.r.'],{'r':ROJO[1]})
    if fase=='gorro':
        if id=='rosca':
            donde=(hx+f*.12,top+1.9,11.4,5.6,4.6,1.7); aro(s,*donde,False)
            s.r(round(hx+f*.12)-4,top-7,['..pppp...','.ppppppq.']+(['.ppppppq.']*2 if atras else ['.pkppkpq.','.ppPPppq.'])+['p.pppq.p.','pppppqpq.','..pppq...'],{'p':'#ffe9e2','P':'#ff9fa0','q':'#e3a79f','k':'#3a2030'},'gorro'); aro(s,*donde,True)
        if id=='maquinista':
            s.e(hx-.6,top-1.4,9.8,4.8,MEZCLA,'gorro',clip=lambda x,y:y<=top+1)
            for xx in range(round(hx-9),round(hx+10)):
                for yy in range(top-9,top+2):
                    if s.part[yy+UP][xx+OX]=='gorro' and xx%3==0: s.put(xx+OX,yy+UP,BLANCO[1],'gorro')
            s.b(round(hx-7),top+1,14,2,MEZCLA[1:]+[MEZCLA[3]],'gorro')
            if not atras: s.b(round(hx-6+f*1.1),top+3,12,2,NEGRO,'gorro'); s.r(cx-1,top-2,['gGg','GgG','.g.'],{'g':LATON[1],'G':LATON[0]})
            else: s.r(round(hx)-2,top+1,['LLLL'],{'L':LATON[1]})
        if id=='masa_madre':
            s.e(hx,top-1,8.6,4.8,ROJO,'gorro',clip=lambda x,y:y<=top); s.e(hx-1,top-4.4,4.4,2.6,ROJO,'gorro')
            for xx in range(round(hx-10),round(hx+11)):
                for yy in range(top-9,top+1):
                    if s.part[yy+UP][xx+OX]=='gorro' and (xx//2+yy//2)%2==0: s.put(xx+OX,yy+UP,BLANCO[1],'gorro')
            s.b(round(hx-8),top,16,2,LATON,'gorro'); s.r(round(hx-9),top+2,['rwrrwwrrwwrrwwrrwr','r.r.w.r.w.r.w.r.w.'],{'r':ROJO[1],'w':BLANCO[1]})
        if id=='gangster':
            s.e(hx,top+3,12.6,2.5,GRIS,'gorro'); s.e(hx-.2,top-1,7.4,5.6,GRIS,'gorro',clip=lambda x,y:y<=top+2); s.b(round(hx-7),top+1,14,2,VINO,'gorro'); s.r(round(hx-2),top-6,['dddd'],{'d':GRIS[2]})
        if id=='prisoner':
            s.e(hx,top+1.6,8.6,4.2,CREMA,'gorro',clip=lambda x,y:y<=top+3)
            for x in range(round(hx-8),round(hx+9)):
                for y in range(top-3,top+4):
                    if s.part[y+UP][x+OX]=='gorro' and (x//2)%2==0: s.put(x+OX,y+UP,NEGRO[1],'gorro')
        if id=='baker':
            for dx,r in ((-5,3.6),(5,3.6),(0,4.6)): s.e(hx+dx,top-4.4-(1 if dx==0 else 0),r,r*.95,BLANCO,'gorro')
            s.b(round(hx-6),top-2,12,5,BLANCO,'gorro'); s.r(round(hx-6),top+2,['dddddddddddd'],{'d':BLANCO[2]})
            for x in (-3,0,3): s.r(round(hx+x),top-2,['d','d','d'],{'d':BLANCO[2]})
        if id=='executive':
            s.e(hx-.4,top+(4.4 if atras else 1.8),8.6 if atras else 8,6 if atras else 3.4,NEGRO,'gorro',clip=lambda x,y:y<=top+(7 if atras else 5 if lado and x<hx-3 else 3 if x<hx-4 else 2)); s.r(round(hx-4),top,['.hhhh','h'],{'h':GRIS[1]})
        if id=='pink':
            for i,(dx,h) in enumerate(((-4,3),(-2,5),(0,6),(2,5),(4,3))): s.b(round(hx+dx),top+2-h,2,h,CIAN,'gorro')
        if id=='ninja':
            s.e(hx,hy,10.1,9.1,NEGRO,'gorro',clip=(None if atras else lambda x,y: not (hy-1.4<=y<=hy+5 and hx-6.5+f*.9<=x<=hx+6.5+f*.8)))
            s.b(round(hx-9),round(hy-4),19,2,ROJO,'gorro')
            if not atras and not lado: s.r(cx-2,round(hy-4),['mmmmm','mMMMm'],{'m':PLATA[1],'M':PLATA[0]})
            if v in('up','up-right'): s.r(round(hx-1),round(hy-4),['RRR','rRr','R.R','r.R','..r'],{'R':ROJO[1],'r':ROJO[2]})
            if lado: s.r(4,round(hy-4),['.RR','RRr','rR.','R..'],{'R':ROJO[1],'r':ROJO[2]})
        if id=='undercover':
            s.e(hx-.2,top-.4,9.4,4,AZUL,'gorro',clip=lambda x,y:y<=top+1); s.b(round(hx-7),top+1,14,2,NEGRO,'gorro')
            if not atras: s.b(round(hx-5+f*1.1),top+3,10,1,NEGRO,'gorro'); s.r(cx-1,top-2,['gGg','.g.'],{'g':ORO[1],'G':ORO[0]})
        if id=='pirate':
            s.e(hx,top+.6,10.6,3.6,CAFE,'gorro'); s.e(hx,top-3,6.4,4.4,CAFE,'gorro'); s.r(round(hx-10),top+1,['c'*20],{'c':CREMA[2]})
            if not atras: s.r(cx-2,top-2,['.www.','wkwkw','.www.','.w.w.'],{'w':BLANCO[1],'k':NEGRO[3]})
        if id=='golden':
            s.e(hx,hy-.6,9.9,8.9,ORO,'gorro',clip=lambda x,y:y<=hy-3.2); s.r(round(hx-9),round(hy-4),['g'*18],{'g':ORO[3]}); s.r(round(hx-9),round(hy-3),['G'*18],{'G':ORO[0]}); s.e(hx-1,top-3,2.6,4.6,ROJO,'gorro'); s.e(hx-3.4,top-1.6,2.6,3,ROJO,'gorro')
        if id=='king':
            s.b(round(hx-6),top-1,12,4,ORO,'gorro'); s.r(round(hx-6),top-5,['g....gg....g','gg..gggg..gg','ggggggggggGG','gGGggGGggGGg'],{'g':ORO[1],'G':ORO[0]}); s.r(round(hx-4),top,['r..cc..r'],{'r':ROJO[1],'c':CIAN[1]})
    if fase=='cara' and not atras:
        ey=13+b
        if id=='robber':
            K={'k':NEGRO[3],'w':CREMA[0],'n':NEGRO[1]}
            if lado: s.r(7,ey-2,['.........kkkkkkkk.','nkkkkkkkkkkkkkkkkk','kkkkkkkkkkkw..wkkk','kkkkkkkkkkkw..wkk.','..........kw..wk..'],K); s.r(4,ey-1,['.nk','nkk','nk.','.nk','.k.'],K)
            else: s.r(5 if v=='down' else 7,ey-2,['..kkkkkkkkkkkkkkkk..','.kkkkkkkkkkkkkkkkkk.','kkkkw..wkkkkw..wkkkk','kkkkw..wkkkkw..wkkkk','.kkkw..w....w..wkkk.'] if v=='down' else ['..kkkkkkkkkkkkkkk.','kkkkkkkkkkkkkkkkkk','kkkkw..wkkkkw..wkk','kkkkw..wkkkkw..wkk','.kkkw..w.....' + '..wkk'],K)
        if id=='pink':
            if lado: s.r(17,ey,['cccccc','CCCCCC','.CCCC.'],{'c':CIAN[0],'C':CIAN[2]})
            else: s.r(8 if v=='down' else 10,ey,['cccccccccccccc','CCCCCCCCCCCCCC','.CCCCC..CCCCC.'],{'c':CIAN[0],'C':CIAN[2]})
        if id=='undercover':
            if lado: s.r(21,ey+4,['bbb','.bb'],{'b':CAFE[3]})
            else: s.r(cx-4,ey+5,['.bbb.bbb.','bbbbbbbbb','b.......b'],{'b':CAFE[3]})
        if id=='pirate':
            # El parche va en el ojo izquierdo del pato: de frente queda a la derecha y de su lado bueno no se ve.
            K={'k':NEGRO[3]}
            if lado:
                if zurdo: s.r(9,ey-3,['kk........','..kkkk....','......kkkk'],K); s.r(17,ey-1,['kkkkk','kkkkk','kkkkk','.kkk.'],K)
            elif zurdo: s.r(11,ey-1,['kkkkk','kkkkk','kkkkk','.kkk.'],K); s.r(15,ey-3,['.......kkk','....kkkk..','.kkkk.....'],K)
            else: s.r(cx-8,ey-3,['k...............','.kkk............','....kkkkkkkkkkkk'],K); s.r(cx+2,ey-1,['kkkkk','kkkkk','kkkkk','.kkk.'],K)
        if id=='executive':
            K={'k':NEGRO[3],'w':LENTE}
            if lado: s.r(12,ey-1,['.....kkkkkk','kkkkkkwwwwk','.....kwwwwk','.....kwwwwk','......kkkk.'],K)
            else: s.r(8 if v=='down' else 10,ey-1,['kkkkkk..kkkkkk','kwwwwkkkkwwwwk','kwwwwk..kwwwwk','kwwwwk..kwwwwk','.kkkk....kkkk.'],K)
        if id=='golden':
            if lado: s.r(16,ey,['wwwwwwww','WWWWWWWW','.wwwwww.'],{'w':BLANCO[1],'W':CIAN[0]})
            else: s.r(7 if v=='down' else 9,ey,['wwwwwwwwwwwwwwww','WWWWWWWWWWWWWWWW','.wwwwwwwwwwwwww.'],{'w':BLANCO[1],'W':CIAN[0]})
        if id=='king' and not lado: s.r(cx-4,ey+5,['w.......w','ww.....ww','.wwwwwww.'],{'w':BLANCO[1]})
    if fase=='cara' and atras and id=='robber':
        # El antifaz se amarra atrás.
        x=round(hx)-3 if v=='up' else round(hx)-6
        for j in range(3): s.r(5+(j!=1),12+j+b,['k'*((20 if v=='up' else 19)-2*(j!=1))],{'k':NEGRO[3]})
        s.r(x,12+b,['.nn.nn.','nkknkkn','.nnknn.','..nkn..','.nk.kn.','.k...k.'],{'n':NEGRO[1],'k':NEGRO[3]})
    if fase=='capa' and id=='king':
        s.e(hx-(5.4 if lado else f*1.1),21.9+b,6.4 if lado else 9.4,5.1-b*.0,VINO,'capa',clip=lambda x,y:y<=26)
def gait(st): return (0,0,0,0,0) if st is None else [(-1,0,0,-1,0),(0,0,-1,0,0),(0,-1,0,0,-1),(0,0,-1,0,0)][st]
PLUMA={'gangster':None,'pink':ROSA,'golden':ORO,'king':CREMA}
def hace(id,v,st,zurdo=False):
    s=S(); lL,lR,b,wl,wr=gait(st); Y=[PAL[k] for k in('Y0','Y1','Y2','Y3')]; W=[PAL[k] for k in('W0','W1','W2','W3')]; F=[PAL['F0'],PAL['F0'],PAL['F1'],PAL['F1']]
    sh=lambda cx,cy,rx,ry,ramp,part,bias=0:s.shape(cx+OX,cy+UP,rx,ry,ramp,part,bias)
    viste(id,s,v,b,'capa')
    pies={'down':((11.6,26.4),(18.4,26.4)),'down-right':((12.6,26.4),(19.2,26.4)),'right':((13.2,26.4),(17.2,26.6)),'up-right':((12.4,26.4),(18.6,26.4)),'up':((11.6,26.4),(18.4,26.4))}[v]
    for (x,y),l in zip(pies,(lL,lR)): sh(x,y+l,2.3,1.3,F,'feet')
    if v=='down': sh(15,21+b,6.7,5.4,Y,'body'); sh(8.7,21.2+b+wl,1.9,2.8,W,'wing',-.2); sh(21.3,21.2+b+wr,1.9,2.8,W,'wing',-.2)
    if v=='down-right': sh(21.6,21.4+b+wr,1.8,2.6,W,'wing',-.45); sh(15.6,21+b,6.6,5.4,Y,'body'); sh(9.2,21.3+b+wl,1.9,2.8,W,'wing',-.15)
    if v=='right': sh(8.4,20.2+b,2.4,1.9,W,'tail',-.1); sh(14,21+b,6.4,5.4,Y,'body'); sh(12.4,21.4+b+wl,3.2,2.5,W,'wing',-.35)
    if v=='up-right': sh(14.6,21+b,6.6,5.4,Y,'body'); sh(8.6,21.3+b+wl,1.9,2.8,W,'wing',-.3); sh(20.8,21.2+b+wr,1.9,2.8,W,'wing',-.1); sh(13.6,24.2+b,2.2,1.6,W,'tail',-.2)
    if v=='up': sh(15,21+b,6.7,5.4,Y,'body'); sh(8.7,21.2+b+wl,1.9,2.8,W,'wing',-.2); sh(21.3,21.2+b+wr,1.9,2.8,W,'wing',-.2); sh(15,24.2+b,2.2,1.6,W,'tail',-.2)
    viste(id,s,v,b,'cuerpo')
    if id=='king' and v in ATRAS: s.e(V[v][0],21.9+b,8.8,5.3,VINO,'ropa',clip=lambda x,y:y<=26)
    hx,hy=V[v]; rx=8.9 if v=='right' else 9.6; pl=PLUMA.get(id) or Y
    sh(hx,hy+b,rx,8.6,pl,'head')
    if id in('robber','cria'): s.r({'down':13,'down-right':14,'right':14,'up-right':13,'up':13}[v],1+b,['.oo','oyo','.oy'],{'o':PAL['OL'],'y':pl[0]})
    s.contact('head','body',pl[2]); s.contact('head','ropa',NEGRO[2])
    if v in('right','up-right'): s.r(24,14+b,['bbh','BB.'] if v=='right' else ['bh','B.'],{'b':PAL['B0'],'h':PAL['B1'],'B':PAL['B2']})
    s.solo=id!='king'; viste(id,s,v,b,'cuello'); s.solo=False; viste(id,s,v,b,'gorro')
    s.outline(PAL['OD'],'#8a4a5a' if id=='pink' else PAL['OL'])
    for y in range(pg.H):
        for x in range(pg.W):
            if s.part[y][x]=='outline':
                nb=[s.part[y+dy][x+dx] for dx,dy in((1,0),(-1,0),(0,1),(0,-1)) if 0<=x+dx<pg.W and 0<=y+dy<pg.H]
                if any(n in('gorro','ropa','capa') for n in nb): s.px[y][x]='#2b1d2e'
    if v=='down': s.r(13,15+b,['.bb.','bhbb','.BB.'],{'b':PAL['B0'],'h':PAL['B1'],'B':PAL['B2']}); s.r(7,16+b,['pp'],{'p':PAL['P']}); s.r(21,16+b,['pp'],{'p':PAL['P']})
    if v=='down-right': s.r(16,15+b,['.bb.','bhbbb','.BBB.'],{'b':PAL['B0'],'h':PAL['B1'],'B':PAL['B2']}); s.r(9,16+b,['p'],{'p':PAL['P']}); s.r(22,16+b,['pp'],{'p':PAL['P']})
    if v=='right': s.r(17,16+b,['pp'],{'p':PAL['P']})
    viste(id,s,v,b,'cara',zurdo)
    ojos={'down':[(10,13,'L'),(18,13,'R')],'down-right':[(12,13,'L'),(20,13,'R')],'right':[(19,13,'R')]}.get(v,[])
    if id=='pirate':
        if v in('down','down-right'): ojos=[ojos[1]] if zurdo else [ojos[0]]
        elif zurdo: ojos=[]
    return s,[(x,y+b,l) for x,y,l in ojos]

IDS=['robber','gangster','prisoner','baker','executive','pink','ninja','undercover','pirate','golden','king','maquinista','masa_madre','rosca',*LOGROS,'cria']
VISTAS=['down','down-right','right','up-right','up']
VISOR=('pink','golden')
LETRAS='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+*!$%&()=?@#~^<>;:,-_'

def datos(id,pinta=None):
    pal,filas,poses=[],[],{}
    def cuadro(v,st,zurdo=False):
        s,ojos=pinta(id,v,st) if pinta else hace(id,v,st,zurdo); idx=[]
        for y in range(pg.H):
            f=''
            for x in range(pg.W):
                c=s.px[y][x]
                if c is None: f+='.'; continue
                if c not in pal: pal.append(c)
                f+=LETRAS[pal.index(c)]
            f=f.rstrip('.')
            if f not in filas: filas.append(f)
            idx.append(filas.index(f))
        return idx,ojos
    # El tercer paso es igual al primero que rebota, así que se guardan cuatro cuadros por vista.
    vistas=[(v,v,False) for v in VISTAS]+([('left','right',True),('down-left','down-right',True)] if id=='pirate' else [])
    for nombre,v,z in vistas:
        q=[cuadro(v,st,z) for st in (None,0,1,2)]
        poses[nombre]={'f':[i for i,_ in q],'o':[o for _,o in q]}
    return pal,filas,poses

def renglon(id,pluma,pinta=None):
    """La línea de un personaje en el archivo del juego, y cuántos colores usa. `pinta`: quién lo dibuja, si no es la ropa del pollito."""
    pal,filas,poses=datos(id,pinta); assert len(pal)<=len(LETRAS),(id,len(pal))
    p=','.join(json.dumps(n)+':'+json.dumps(q,separators=(',',':')).replace('"f"','f').replace('"o"','o') for n,q in poses.items())
    return f"  {id}:{{colores:{json.dumps(' '.join(c[1:] for c in pal))},filas:{json.dumps('|'.join(filas))},pluma:{json.dumps(pluma,separators=(',',':'))},{'visor:true,' if id in VISOR else ''}poses:{{{p}}}}},",len(pal)

def escribe(donde):
    t=['// Ropa de los aspectos del pollito. Generado con tools/ropa_gen.py: no se edita a mano.',
       '// Cada cuadro mide 36 × 42 y es una lista de renglones; cada letra es un color de la paleta del aspecto.',
       '// `f`: reposo y tres pasos (el cuarto repite el segundo). `o`: dónde van los ojos en la caja de 30 × 30.',
       "export type Vista='down'|'down-right'|'right'|'up-right'|'up'|'left'|'down-left';",
       "export type Ojo=readonly [number,number,'L'|'R'];",
       'export interface Ropa { colores:string; filas:string; pluma:readonly string[]; visor?:boolean; poses:Partial<Record<Vista,{ f:readonly (readonly number[])[]; o:readonly (readonly Ojo[])[] }>> }',
       f"export const LETRAS={json.dumps(LETRAS)};",
       'export const ROPA:Record<string,Ropa>={']
    r=[renglon(id,PLUMA.get(id) or [PAL[k] for k in('Y0','Y1','Y2','Y3')]) for id in IDS]; mayor=max(n for _,n in r)
    t+=[x for x,_ in r]+['};']
    open(donde,'w').write('\n'.join(t)+'\n'); print(donde,os.path.getsize(donde),'bytes, hasta',mayor,'colores')

def hoja(donde):
    K=5; W,H=pg.W,pg.H; o=Image.new('RGBA',(W*K*10+20,H*K*((len(IDS)+1)//2)),(196,120,96,255))
    for j,id in enumerate(IDS):
        for i,v in enumerate(VISTAS):
            s,ojos=hace(id,v,None)
            if id not in VISOR:
                for x,y,_ in ojos:
                    for dx in(0,1):
                        for dy in(0,1,2): s.put(x+dx+OX,y+dy+UP,'#ffffff' if dx==dy==0 else '#20172b')
            c=s.img().resize((W*K,H*K),0); o.paste(c,(j%2*(W*K*5+20)+i*W*K,j//2*H*K),c)
    o.save(donde)

if __name__=='__main__':
    raiz=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); escribe(raiz+'/src/game/ropaData.ts')
    if len(sys.argv)>1: hoja(sys.argv[1])
