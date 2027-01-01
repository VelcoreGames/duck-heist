# Gente del tren de Duck Heist, con los mismos pinceles que los guardias del banco (tools/enemigos_gen.py).
# El lienzo es más ancho: el diablito, el sartén y el farol salen por la derecha. Pies y centro caen en el mismo lugar.
# Uso: python3 tools/tren_gen.py [muestra.png] -> src/tren/pinta/genteDatos.ts y masaDatos.ts
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import enemigos_gen as g
W = 46; g.N = W
R = g.R
WHITE,PIGEON,CREAM,NAVY,GOLD,BEAK,RED,STEEL,DARK,GLASS,BROWN,BREAD,PINK,MINT,BLACK=g.WHITE,g.PIGEON,g.CREAM,g.NAVY,g.GOLD,g.BEAK,g.RED,g.STEEL,g.DARK,g.GLASS,g.BROWN,g.BREAD,g.PINK,g.MINT,g.BLACK
VERDE=R('#8fd0a0','#4f9a6c','#33704f','#235239'); VINO=R('#d98aa0','#a8405e','#7c2c49','#561d35'); LATON=R('#fff0a3','#f0c052','#c98a2e','#92601f')
BUHO=R('#e8c79c','#b98a5c','#8c6240','#64432d'); GARZA=R('#e6eef8','#b3c4dc','#8296b8','#5d6f93'); PAJ=R('#fff3a8','#ffd95c','#e0a534','#ad7a24'); CARBON=R('#7c7798','#45405f','#2b2742','#1c1930'); CIELO=R('#dff0ff','#9cc4f0','#6b97d2','#486ea6')
BRASA=R('#ffe08a','#ff9a3d','#e0502c','#96301f'); PLATA=R('#ffffff','#dfe4f2','#a9b0cc','#767d9e')
def maletas(s,x,y,cols):
    yy=y
    for w,h,c in cols:
        yy-=h; s.box(x-w//2,yy,w,h,c,'mal',1); s.box(x-w//2+2,yy,1,h,[c[2]]*4,'mal',0); s.box(x+w//2-3,yy,1,h,[c[2]]*4,'mal',0); s.put(x,yy+h//2,LATON[1]); s.put(x-1,yy+h//2,LATON[0])
def p_diablito(s,bx,by,k,st):
    b=st%2; maletas(s,35,g.GROUND-1-b,[(14,8,BROWN),(12,7,VINO),(10,6,VERDE)])
    s.box(26,g.GROUND-20-b,1,20,STEEL,'dia',0); s.box(25,g.GROUND-21-b,3,1,STEEL,'dia',0); s.box(26,g.GROUND-2-b,15,1,STEEL,'dia',0); s.ell(28,g.GROUND-.6,1.9,1.9,DARK,'rueda')
    s.ell(25.5,by-1,1.7,1.6,WHITE,'hand')
def p_carta(s,bx,by,k,st):
    x=round(bx+4.5); y=round(by-3); s.box(x,y,9,6,CREAM,'carta',0); 
    for i in range(4): s.put(x+1+i,y+1+min(i,3),'#c8a06a'); s.put(x+7-i,y+1+min(i,3),'#c8a06a')
    s.put(x+4,y+3,RED[1]); s.ell(x-.4,y+4,1.6,1.5,PIGEON,'hand')
def e_bolsa(s,hx,hy,bx,by,k,st):
    for i in range(8): s.put(round(bx-4+i),round(by-3.2+i*.6),BROWN[2])
    s.box(round(bx-7),round(by-1),7,6,BROWN,'bolsa',1); s.put(round(bx-4),round(by+1),GOLD[1])
def p_perfora(s,bx,by,k,st):
    x=round(bx+4.5); y=round(by-2)-(st%2); s.rows(x,y,['......hmmm','hmmmmmmddm','.m.....hmm','hmmmmmmm..'],{'h':STEEL[0],'m':STEEL[1],'d':DARK[2]}); s.ell(x+.5,y+2,1.7,1.7,WHITE,'hand')
def e_chaleco(s,hx,hy,bx,by,k,st):
    s.rows(round(bx-2),round(by-1.5),['w.w','ww.','gw.','gw.'],{'w':WHITE[0],'g':GOLD[1]})
def gorro_dormir(s,hx,hy,k):
    t=round(hy-6.2*k); s.ell(hx-.5,t+2.4,6.4*k,3.6,CIELO,'hat',clip=lambda x,y:y<=t+3)
    s.box(round(hx-6*k),t+3,round(11.6*k),2,WHITE,'hat',0)
    for i in range(6): s.ell(hx-5-i*.9,t+.5+i*.9,2.3-i*.15,2,CIELO,'hat')
    s.ell(hx-10.6,t+6.6,2.1,2.1,WHITE,'pompon')
def cara_buho(s,hx,hy,bx,by,k,st):
    for dx in(-3.1,3.1): s.ell(hx+dx*k,hy+.6,3.2*k,3.3*k,CREAM,'cara')
    for x,y in((-3,1),(0,2),(3,1),(-1,3),(2,3)): s.put(round(bx+x),round(by+y),BUHO[2])
def e_pingu(s,hx,hy,bx,by,k,st):
    s.ell(bx+.8,by+.6,3.7*k,3.6*k,WHITE,'panza'); s.ell(hx+.8,hy+1.6*k,5*k,3.9*k,WHITE,'cara')
    s.rows(round(bx-1),round(by-4*k+1),['r.r','.r.','r.r'],{'r':RED[1]})
def p_charola(s,bx,by,k,st):
    x=round(bx+4); y=round(by-6)-(st%2); s.box(x,y,13,1,PLATA,'ch',0); s.box(x+1,y+1,11,1,[PLATA[2]]*4,'ch',0); s.ell(x+6.5,y-.4,4.4,4.2,PLATA,'camp',clip=lambda a,b:b<y); s.box(x+6,y-6,1,2,LATON,'camp',0); s.box(x+4,y+2,1,4,[BLACK[1]]*4,'brazo',0); s.ell(x+4.5,y+2.4,1.5,1.4,BLACK,'hand')
def e_mandil(s,hx,hy,bx,by,k,st):
    s.ell(bx+.6,by+1.2,4.2*k,3.4*k,CIELO,'mandil',clip=lambda x,y:y>=by-1); 
def p_sarten(s,bx,by,k,st):
    x=round(bx+4); y=round(by-3)-(st%2); s.box(x,y+1,5,2,BROWN,'mango',0); s.ell(x+9.5,y+1.6,5.4,5,CARBON,'sarten'); s.ell(x+9.5,y+1.6,4.3,3.9,[CARBON[0]]*4,'sarten'); s.ell(x+9.7,y+1.8,3.3,2.9,[BREAD[0],BREAD[0],BREAD[1],BREAD[1]],'crepe'); s.put(x+8,y+1,BREAD[2]); s.put(x+11,y+3,BREAD[2]); s.ell(x+.3,y+2,1.7,1.6,WHITE,'hand')
def cresta(s,hx,hy,k):
    s.rows(round(hx-4),round(hy-8.6*k),['.r..r..r','rrr.rrrr','rrrrrrrr','rrrrrrrr'],{'r':RED[1]}); 
def e_carbonero(s,hx,hy,bx,by,k,st):
    s.ell(hx,hy-1.6*k,6.9*k,4.6*k,CARBON,'gorra',clip=lambda x,y:y<=hy-.6*k)
    s.ell(hx-3.4*k,hy+2.2*k,2.7*k,2*k,WHITE,'cachete'); s.ell(hx+3.2*k,hy+2.2*k,2.7*k,2*k,WHITE,'cachete')
    s.box(round(bx),round(by-3),1,7,[CARBON[1]]*4,'raya',0)
    s.put(round(hx-5),round(hy+4),CARBON[1])
def p_pala(s,bx,by,k,st):
    x=round(bx+3.6); y=round(by-8)-(st%2)
    for i in range(9): s.put(x+i,y+11-i,BROWN[1]); s.put(x+i,y+12-i,BROWN[2])
    s.ell(x+10.5,y+1.4,3.7,3.4,STEEL,'pala'); s.ell(x+10.5,y+.6,2.4,1.9,BRASA,'brasa'); s.ell(x+1.5,y+10,1.6,1.5,CARBON,'hand')
def p_farol(s,bx,by,k,st):
    x=round(bx+5); y=round(by-7)-(st%2); s.box(x+3,y-3,1,3,DARK,'far',0); s.box(x,y,7,2,DARK,'far',1); s.box(x+1,y+2,5,6,['#d6ffd8','#7ef0a0','#43c677','#2f9a5a'],'luz',0); s.box(x,y+8,7,2,DARK,'far',1); s.box(x-3,y-2,6,2,GARZA,'brazo',0); s.ell(x+3,y-2,1.8,1.6,GARZA,'hand')

def p_sarten_alto(s,bx,by,k,st):
    x=round(bx+5); y=round(by-11)-(st%2); s.box(x+3,y+10,2,5,BROWN,'mango',0); s.ell(x+4.5,y+4,6.4,6.4,CARBON,'sarten'); s.ell(x+4.5,y+4,5,5,[CARBON[1],CARBON[1],CARBON[2],CARBON[2]],'sarten')
    for i in range(3): s.put(x+1+i,y+1,CARBON[0]); s.put(x+1,y+1+i,CARBON[0])
    s.ell(x+4,y+15,1.8,1.7,WHITE,'hand')
def farol(luz):
    def f(s,bx,by,k,st):
        p_farol(s,bx,by,k,st)
        x=round(bx+5); y=round(by-7)-(st%2); s.box(x+1,y+2,5,6,luz,'luz',0)
    return f
def panza(st):
    """Mesero deslizándose: acostado, con la cabeza al frente y las patas atrás."""
    s=g.Spr(); y=g.GROUND-4.6; b=st%2
    for d in(-2.4,1.8): s.ell(4.6,y+d*.6-b*.4,2.4,1.3,[g.BEAK[1],g.BEAK[1],g.BEAK[2],g.BEAK[2]],'feet')
    s.ell(14,y,9.2,4.6,BLACK,'body'); s.ell(14.6,y+1.6,8,3,WHITE,'panza')
    s.ell(12.6,y-2.6-b*.6,4.6,1.5,[BLACK[0],BLACK[1],BLACK[2],BLACK[3]],'ala')
    s.ell(23.5,y-2.6,7.2,6.4,BLACK,'head'); s.ell(24.6,y-1.4,5.4,4.4,WHITE,'cara')
    s.outline(); hx,hy=23.5,y-2.8
    s.rows(round(hx+3),round(hy+2),['.bb.','bhbbb','.BBB.'],{'b':g.BEAK[1],'h':g.BEAK[0],'B':g.BEAK[2]})
    return s,[(round(hx-2),round(hy)),(round(hx+3.4),round(hy))]
GENTE={
 'cargador':lambda s: g.bird(s,.98,WHITE,VERDE,hat=g.cap(VERDE),beak='goose',prop=p_diablito),
 'cartera':lambda s: g.bird(s,.9,PIGEON,CIELO,hat=g.cap(CIELO),beak='pigeon',extra=e_bolsa,prop=p_carta),
 'revisor':lambda s: g.bird(s,.95,WHITE,VINO,hat=g.peaked(VINO),extra=e_chaleco,prop=p_perfora),
 'dormilon':lambda s: g.bird(s,1.0,BUHO,None,hat=gorro_dormir,beak='small',extra=cara_buho),
 'mesero':lambda s: g.bird(s,.98,BLACK,None,beak='duck',extra=e_pingu,prop=p_charola),
 'gallo_sarten':lambda s: g.bird(s,.96,WHITE,None,hat=cresta,beak='small',extra=e_mandil,prop=p_sarten),
 'carbonero':lambda s: g.bird(s,.84,PAJ,None,beak='small',extra=e_carbonero,prop=p_pala),
 'guardagujas':lambda s: g.bird(s,.8,GARZA,VERDE,head=WHITE,hat=g.cap(VERDE),beak='goose',neck=6,prop=p_farol),
 # Los mismos, en otro momento.
 'cargador_solo':lambda s: g.bird(s,.98,WHITE,VERDE,hat=g.cap(VERDE),beak='goose'),
 'dormilon_dormido':lambda s: g.bird(s//2*2,1.0,BUHO,None,hat=gorro_dormir,beak='small',extra=cara_buho),
 'mesero_panza':panza,
 'gallo_alto':lambda s: g.bird(s,.96,WHITE,None,hat=cresta,beak='small',extra=e_mandil,prop=p_sarten_alto),
 'guardagujas_rojo':lambda s: g.bird(s,.8,GARZA,VERDE,head=WHITE,hat=g.cap(VERDE),beak='goose',neck=6,prop=farol(['#ffd0c8','#ff6b6b','#d93a4c','#9c2338'])),
}
OJOS={'guardagujas':'friendly','guardagujas_rojo':'friendly','dormilon_dormido':'dormido'}

def main():
    datos,paleta={},[]
    muestra=Image.new('RGBA',(W*4*4,W*3*len(GENTE)),(120,104,96,255))
    for n,(quien,hace) in enumerate(GENTE.items()):
        cuadros,ojos=[],[]
        for paso in range(4):
            s,e=hace(paso); filas=[]
            for y in range(W):
                fila=''
                for x in range(W):
                    c=s.px[y][x]
                    if c is None: fila+='.'; continue
                    if c not in paleta: paleta.append(c)
                    fila+=g.CHARS[paleta.index(c)]
                filas.append(fila)
            while filas[-1]=='.'*W: filas.pop()
            cuadros.append([f.rstrip('.') for f in filas]); ojos.append(e)
            im=Image.new('RGBA',(W,W),(0,0,0,0))
            for y in range(W):
                for x in range(W):
                    if s.px[y][x]: im.putpixel((x,y),tuple(int(s.px[y][x][i:i+2],16) for i in(1,3,5))+(255,))
            for ex,ey in e:
                for a in(0,1): im.putpixel((ex+a,ey),(32,23,43,255)); im.putpixel((ex+a,ey+1),(32,23,43,255))
            im=im.crop((0,0,W,36)).resize((W*3,108),Image.NEAREST); muestra.paste(im,(paso*W*3,n*112),im)
        datos[quien]={'frames':cuadros,'eyes':ojos,'style':OJOS.get(quien,'angry')}
    ts=['// Generado por tools/tren_gen.py. No editar a mano.',
        '// Igual que src/game/kawaiiEnemyData.ts: cada letra es un color de la paleta y el punto es transparente. Pies en y=31, centro en x=16.',
        "import type { KawaiiEnemyEyes } from '../../game/kawaiiEnemyData';",
        'export const GENTE_ANCHO = %d;'%W,
        'export const GENTE_COLORES = '+json.dumps(paleta)+';',
        'export const GENTE: Record<string, { frames: string[][]; eyes: [number, number][][]; style: KawaiiEnemyEyes }> = '+json.dumps(datos,separators=(',',':'))+';','']
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','tren','pinta','genteDatos.ts'),'w').write('\n'.join(ts))
    if len(sys.argv)>1: muestra.crop((0,0,W*12,112*len(GENTE))).save(sys.argv[1])
    print(len(datos),'dibujos; paleta',len(paleta))

def filas(px,n,paleta):
    out=[]
    for y in range(n):
        fila=''
        for x in range(n):
            c=px[y][x]
            if c is None: fila+='.'; continue
            if c not in paleta: paleta.append(c)
            fila+=g.CHARS[paleta.index(c)]
        out.append(fila.rstrip('.'))
    while out and not out[-1]: out.pop()
    return out

def masa(k):
    # La Masa Madre: 0 dormida, 1 despierta, 2 inflada. Pies en y=29, centro en x=17.
    F=34; ancho,g.N=g.N,F; s=g.Spr(F); g.N=ancho; ink='#25203a'; inf=3 if k==2 else 0
    s.ell(17,20,10,10,GLASS,'vidrio',clip=lambda x,y:y>=11); s.box(8,12,18,16,GLASS,'vidrio',1)
    s.ell(17,20.5-inf*.6,8.2,8+inf*.7,CREAM,'masa'); s.box(9,20,16,8,CREAM,'masa',1)
    if inf: s.ell(17,8,8.6,4.6,CREAM,'masa'); s.ell(10,9,2.4,2.2,CREAM,'masa'); s.ell(25,10,2.6,2.4,CREAM,'masa')
    else:
        s.box(10,5,14,5,R('#ffd6d6','#e8707a','#b84a5c','#8a3350'),'tela',1); s.box(8,9,18,2,LATON,'aro',1)
        for x in range(10,24):
            for y in range(5,9):
                if (x//2+y//2)%2==0: s.put(x,y,'#fff7ea')
    s.box(9,25,16,4,BROWN,'cinta',0); s.put(17,26,GOLD[0]); s.put(16,26,GOLD[1]); s.put(17,27,GOLD[1])
    s.outline(); p=s.put
    for x in(12,20):
        if k==0: p(x-1,18,ink);p(x,19,ink);p(x+1,19,ink);p(x+2,18,ink)
        else: p(x,17,'#ffffff');p(x+1,17,ink);p(x,18,ink);p(x+1,18,ink)
    p(16,20,ink);p(17,20,ink)
    if k: p(16,21,'#a8405e');p(17,21,'#a8405e')
    for x in(10,23): p(x,20,'#ff9eb2');p(x+1,20,'#ff9eb2')
    for x,y in((13,23),(21,22),(18,16 if k<2 else 14)): p(x,y,CREAM[2])
    return s
def main_masa():
    paleta=[]; cuadros=[filas(masa(k).px,34,paleta) for k in range(3)]; print('masa',len(paleta),'colores')
    ts=['// Generado por tools/tren_gen.py. No editar a mano.','// La Masa Madre en su frasco: dormida, despierta e inflada. Pies en y=29, centro en x=17.',
        'export const MASA_ANCHO = 34, MASA_COLORES = %s;'%json.dumps(paleta),'export const MASA: string[][] = '+json.dumps(cuadros,separators=(',',':'))+';','']
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','tren','pinta','masaDatos.ts'),'w').write('\n'.join(ts))

if __name__=='__main__': main(); main_masa()

