"""Los cuatro compañeros de la banda. Usa el cuerpo y las piezas de pato_gen.py y ropa_gen.py, y escribe src/game/bandaData.ts
con el mismo formato que la ropa del pollito.

    python3 tools/banda_gen.py              escribe src/game/bandaData.ts
    python3 tools/banda_gen.py hoja.png     además pinta una hoja para verlos
"""
import json,os,sys
import pato_gen as pg, ropa_gen as rg
from ropa_gen import S,OX,UP,V,FRENTE,ATRAS,gait,R,PAL,ROJO,NEGRO,BLANCO,GRIS,AZUL,NARANJA,CAFE,ORO,CREMA,ROSA,VINO,MORADO
from PIL import Image
VERDE=R('#c9f59a','#7ccf5a','#3f9a5b','#25664f'); VERDEH=R('#a5e07a','#5db653','#2f8453','#1f5747'); TURQ=R('#b6f2ee','#5fc9cf','#3193a8','#1f6381')
PERLA=R('#ffffff','#f1ecf6','#cbbfe0','#9a8abb'); PERLAO=R('#f6f0fb','#dcd2ea','#b1a2cd','#8272a6'); CANA=R('#cfc9e6','#9d95c0','#756c9c','#544b7c')
PAN=R('#f3cf95','#c98a4e','#9b5c36','#6d3b29'); PANO=R('#e0ac6c','#ab6c3c','#7d472c','#542e22'); CARA=R('#d8ecf5','#9cc3dc','#6d95bd','#4b6a97')
DURAZNO=R('#fff1e3','#ffd3b0','#eda489','#bd6f70'); DURAZNOO=R('#ffe3cb','#f8bc98','#d98a78','#a55b65')
TINTA=R('#7a76a0','#403b5c','#2a2542','#191530'); INDIGO=R('#8fb0ff','#4a6ee0','#3049ab','#232f73'); LILA=R('#ead6ff','#b48ae6','#8058b8','#573a86')
def hace(id,v,st):
    s=S(); lL,lR,b,wl,wr=gait(st); f=FRENTE[v]; atras=v in ATRAS; lado=v=='right'
    sh=lambda cx,cy,rx,ry,ramp,part,bias=0:s.shape(cx+OX,cy+UP,rx,ry,ramp,part,bias)
    e=lambda *a,**k:s.e(*a,**k)
    C={'tupper':(DURAZNO,DURAZNO,DURAZNOO),'ganzua':(TINTA,BLANCO,TINTA),'radio':(VERDE,VERDE,VERDEH),'bolillo':(CARA,PAN,PANO)}[id]
    CAB,CUE,ALA=C
    gordo=id=='bolillo'; F=[PAL['F0'],PAL['F0'],PAL['F1'],PAL['F1']] if id!='ganzua' else [GRIS[1],GRIS[1],GRIS[2],GRIS[2]]
    bx,by=(8.6,6.5) if gordo else (6.7,5.4) if id!='ganzua' else (6.1,5.2)
    cy=20.4+b if gordo else 21+b
    # --- Lo que va detrás del cuerpo
    if gordo:   # abanico de plumas
        cx0={'down':15,'down-right':13.6,'right':6.6,'up-right':13.6,'up':15}[v]
        if not atras:
            n=[(-12,-1),(-12.4,-5.4),(-11,-9.6),(-8,-12.8),(8,-12.8),(11,-9.6),(12.4,-5.4),(12,-1)] if not lado else [(-1,-12),(-4,-10),(-6,-6.6),(-6.8,-2.8),(-6,1)]
            for dx,dy in n: e(cx0+dx,cy+dy,2.7,2.7,CREMA,'cola'); 
            for dx,dy in n: e(cx0+dx*.88,cy+dy*.88,2.6,2.6,VINO,'cola')
            for dx,dy in n: e(cx0+dx*.74,cy+dy*.74,2.9,2.9,PANO,'cola')
    if id=='ganzua' and not atras:  # cola larga y levantada
        if lado:
            for i in range(9): e(8-i*.75,20-i*1.35+b,1.7,1.7,INDIGO if i>3 else TINTA,'cola')
        elif v=='down-right':
            for i in range(7): e(8.4-i*.7,21-i*1.3+b,1.6,1.6,INDIGO if i>3 else TINTA,'cola')
    if id=='radio' and lado:
        for i in range(6): e(7.6-i*.9,21.6+i*.7+b,1.6,1.4,[VERDEH,VERDEH,TURQ,TURQ,AZUL,AZUL][i],'cola')
    # --- Pies
    ab=1.6 if gordo else 0
    pies={'down':((11.6-ab,26.4),(18.4+ab,26.4)),'down-right':((12.6-ab,26.4),(19.2+ab*.6,26.4)),'right':((13.2-ab*.6,26.4),(17.2,26.6)),'up-right':((12.4-ab,26.4),(18.6+ab*.6,26.4)),'up':((11.6-ab,26.4),(18.4+ab,26.4))}[v]
    for (x,y),l in zip(pies,(lL,lR)): sh(x,y+l,2.6 if gordo else 2.3,1.4 if gordo else 1.3,F,'feet')
    # --- Cuerpo y alas
    k=1.9 if gordo else -.5 if id=='ganzua' else 0; wy=21.2 if not gordo else 20.8; wx,wh=(2.4,3.6) if gordo else (1.9,2.8)
    if v=='down': sh(15,cy,bx,by,CUE,'body'); sh(8.7-k,wy+b+wl,wx,wh,ALA,'wing',-.2); sh(21.3+k,wy+b+wr,wx,wh,ALA,'wing',-.2)
    if v=='down-right': sh(21.6+k*.7,wy+b+wr,wx,wh-.2,ALA,'wing',-.45); sh(15.6,cy,bx,by,CUE,'body'); sh(9.2-k,wy+b+wl,wx,wh,ALA,'wing',-.15)
    if v=='right': sh(14,cy,bx-.3,by,CUE,'body'); sh(12.2-k*.3,wy+.2+b+wl,3.4+k*.4,2.6+k*.4,ALA,'wing',-.35)
    if v=='up-right': sh(14.6,cy,bx,by,ALA if id=='ganzua' else CUE,'body'); sh(8.6-k,wy+b+wl,wx,wh,ALA,'wing',-.3); sh(20.8+k,wy+b+wr,wx,wh,ALA,'wing',-.1)
    if v=='up': sh(15,cy,bx,by,ALA if id=='ganzua' else CUE,'body'); sh(8.7-k,wy+b+wl,wx,wh,ALA,'wing',-.2); sh(21.3+k,wy+b+wr,wx,wh,ALA,'wing',-.2)
    hx,hy=V[v]; hy+=b; top=round(hy-8.6); cx=round(hx+f*.55)
    if id=='radio':   # puntas azules en las alas
        for y in range(pg.H):
            for x in range(pg.W):
                if s.part[y][x]=='wing' and y-UP>=22+b: s.px[y][x]=AZUL[1] if s.px[y][x] in VERDEH[:2] else AZUL[2]
    if id=='ganzua':  # franja blanca del ala
        for y in range(pg.H):
            for x in range(pg.W):
                if s.part[y][x]=='wing' and y-UP>=23+b: s.px[y][x]=INDIGO[1] if s.px[y][x] in TINTA[:2] else INDIGO[2]
    if id=='tupper' and not atras: # mandil con olanes
        a={'down':15,'down-right':17,'right':18.6}[v]; w=5.2 if not lado else 2.6
        e(a,22.4+b,w,4.6,TURQ,'ropa',clip=lambda x,y:y<=26 and s.part[int(y)+UP][int(x)+OX] in('body','ropa'))
        for x in range(int(a-w),int(a+w)+1,2):
            if s.part[25+b+UP][x+OX]=='ropa': s.put(x+OX,25+b+UP,BLANCO[1],'ropa')
        if not lado: s.r(round(a)-2,22+b,['mm.mm','m...m','mmmmm'],{'m':TURQ[2]})
    if id=='bolillo' and not atras: # panza clara con los cortes del bolillo
        a={'down':15,'down-right':16.6,'right':17.4}[v]; w=5.4 if not lado else 3.6
        e(a,22+b,w,4.2,R('#fff0cf','#f3d3a0','#dba870','#b97f4d'),'panza',clip=lambda x,y:y<=26)
    if id=='radio' and not atras:
        a={'down':15,'down-right':16.8,'right':18}[v]; w=4.4 if not lado else 2.6
        e(a,22.4+b,w,3.9,ORO,'panza',clip=lambda x,y:y<=26 and s.part[int(y)+UP][int(x)+OX]=='body')
    if atras:
        if gordo:
            cx0=15 if v=='up' else 14
            n=[(-11.6,2.4),(-11.4,-2),(-9.4,-5.8),(-6,-8.4),(-2,-9.4),(2,-9.4),(6,-8.4),(9.4,-5.8),(11.4,-2),(11.6,2.4)]
            for dx,dy in n: e(cx0+dx,20.6+b+dy,2.5,2.5,CREMA,'cola')
            for dx,dy in n: e(cx0+dx*.86,20.8+b+dy*.86,2.5,2.5,VINO,'cola')
            for dx,dy in n: e(cx0+dx*.7,21+b+dy*.7,3,3,PANO,'cola')
            e(cx0,22+b,6.4,4.8,PAN,'cola')
        if id=='radio': sh(15 if v=='up' else 13.8,24.4+b,2,2.2,AZUL,'tail',-.1)
        if id=='tupper':
            sh(15 if v=='up' else 13.6,25+b,2.2,1.4,DURAZNOO,'tail',-.2)
    # --- Cabeza
    rx=8.9 if lado else 9.6; ry=8.6
    if gordo: rx,ry=(7.4 if lado else 7.9),7.1; hy-=.2
    if atras and gordo: # la cabeza asoma por encima del abanico
        hy-=2.4
    sh(hx,hy,rx,ry,CAB,'head')
    s.contact('head','body',CUE[2]); s.contact('head','ropa',TURQ[3]); s.contact('head','cola',PANO[3]); s.contact('head','panza','#b97f4d' if gordo else ORO[3])
    if id=='ganzua' and atras:
        x0=15 if v=='up' else 13
        for i in range(8): e(x0-(0 if v=='up' else i*.35),19.6+i*.95+b,1.9-.04*i,1.4,INDIGO if i>3 else TINTA,'cola')
    # --- Picos de perfil (los que salen de la cabeza)
    if v in('right','up-right'):
        if id=='radio':
            if lado: s.r(23,12+b,['bbb.','bhbb','BBbb','.BBb','...b'],{'b':'#f7e3b5','h':'#fffaf0','B':'#d9b77c'})
            else: s.r(23,13+b,['bb','.b'],{'b':'#f7e3b5'})
        elif id=='ganzua':
            if lado: s.r(24,13+b,['bbh..','BBbbb','.BB..'],{'b':GRIS[2],'h':GRIS[0],'B':GRIS[3]})
            else: s.r(24,13+b,['bb','B.'],{'b':GRIS[2],'B':GRIS[3]})
        elif id=='bolillo':
            if lado: s.r(22,12+b,['bbbh','BBB.'],{'b':ORO[1],'h':ORO[0],'B':ORO[2]})
            else: s.r(21,12+b,['bb'],{'b':ORO[1]})
        else: s.r(24,14+b,['bbh','BB.'] if lado else ['bh','B.'],{'b':PAL['B0'],'h':PAL['B1'],'B':PAL['B2']})
    # --- Cabeza: chongo, copete, audífonos
    if id=='tupper':
        # chongo y pelo recogido
        dx=0 if v in('down','up') else -1.5 if not lado else -4
        e(hx+dx,top-2.4,4.2,3.6,CANA,'gorro')
        if atras: e(hx,hy-1.4,9.3,7.6,CANA,'gorro',clip=lambda x,y:y<=hy+3.4)
        else: e(hx-(1.2 if v!='down' else 0),hy-.6,rx+.1,8.2,CANA,'gorro',clip=lambda x,y:(y<=hy-4.4) or (x<hx-(7.4 if not lado else 4.2)+max(0,(hy-1-y))*.5 and y<=hy+3) or (v=='down' and x>hx+7.2-max(0,(hy-1-y))*.5 and y<=hy+3))
        s.r(round(hx+dx)-3,top,['kkkkkkk'],{'k':VINO[1]}); s.r(round(hx+dx)-4,top-4,['.....gg','....g..'],{'g':CANA[0]})
        s.r(round(hx+dx)+2,top-7,['..o','.o.','o..'],{'o':ORO[1]})  # aguja de tejer
    if id=='ganzua':
        # boina con ganzúa atorada
        o={'down':1.2,'down-right':0,'right':-1.4,'up-right':0,'up':-1.2}[v]
        e(hx+o,top+1.2,8.8,3.6,VINO,'gorro',clip=lambda x,y:y<=top+3); e(hx+o-1.6,top-.4,6.6,3,VINO,'gorro'); s.r(round(hx+o)-1,top-4,['v','v'],{'v':VINO[2]})
        gx=round(hx)+(4 if not lado else -7) if not atras else round(hx)-7
        s.r(gx,top-6,['gg..','.g..','.gg.','.g..','.gg.','.g..'],{'g':ORO[1]},'gorro')
        if not atras: s.r(round(hx)-8,top+3,['w'*(16 if not lado else 15)],{'w':VINO[3]})
    if id=='radio':
        # copete rojo y amarillo
        if not atras: e(hx+f*.9,top+2.2,4.8,2.9,ROJO,'gorro',clip=lambda x,y:y<=top+4); s.r(round(hx+f*.9)-3,top+4,['yyyyyyy'],{'y':ORO[1]})
        for dx,h in((-2,2),(0,3),(2,2)): s.b(round(hx+dx),top-h+1,2,h,ROJO if not atras else VERDE,'gorro')
        # audífonos y antena
        arco=[(-8,3),(-7,1),(-6,0),(-4,-1),(-2,-2),(0,-2),(2,-2),(4,-1),(6,0),(7,1),(8,3)] if not lado else [(-2,-1),(-2,0),(-2,1),(-2,2),(-2,3),(-2,4)]
        for dx,dy in arco: s.b(round(hx+dx)-1,top+dy,2 if not lado else 3,2 if not lado else 1,NEGRO,'gorro')
        if lado: e(hx-1.2,hy+.6,3.5,3.9,NEGRO,'gorro'); e(hx-1.2,hy+.6,2,2.3,ORO,'gorro'); ax=round(hx)-3
        else:
            for sx in(-1,1):
                if v=='down-right' and sx==1: continue
                if v=='up-right' and sx==1: continue
                e(hx+sx*9.2,hy+.6,2.4,3.6,NEGRO,'gorro'); e(hx+sx*10,hy+.6,1.4,2.2,ORO,'gorro')
            ax=round(hx)-9
        for i in range(9): s.put(ax-(1 if i>4 else 0)+OX,round(hy)-5-i+UP,GRIS[0] if i%2 else GRIS[1],'gorro')
        s.r(ax-2,round(hy)-15,['rR','RR'],{'r':ROJO[0],'R':ROJO[1]},'gorro')
    if id=='bolillo':
        # barba roja, moco y gorro de panadero chiquito
        if not atras:
            e(hx+f*1.2+(0 if v=='down' else 1),hy+7.4,2.2 if not lado else 2,2.9,ROJO,'ropa')
        for dx,r in((-3.4,2.6),(3.4,2.6),(0,3.3)): e(hx+dx,top-1.6-(1 if dx==0 else 0),r,r*.95,BLANCO,'gorro')
        s.b(round(hx-4),top,8,3,BLANCO,'gorro'); s.r(round(hx-4),top+2,['dddddddd'],{'d':ROJO[1]})
    if id=='tupper' and atras:
        tx=10 if v=='up' else 8
        s.r(tx,18+b,['.LLLLLLLL.','LlllllllLL','tTTTTTTTTt','tTbbTbbTTt','tTbbTbbTTt','.tttttttt.'],{'L':ROJO[1],'l':ROJO[0],'t':TURQ[2],'T':TURQ[0],'b':NARANJA[1]},'ropa')
        s.r(tx-1,20+b,['m','m'],{'m':MORADO[1]}); s.r(tx+10,20+b,['m','m'],{'m':MORADO[1]})
    s.outline('#2b1d2e','#4a3442')
    # --- Cara
    if v=='down':
        if id=='tupper': s.r(13,15+b,['.bb.','bhbb','.BB.'],{'b':PAL['B0'],'h':PAL['B1'],'B':PAL['B2']}); s.r(7,16+b,['pp'],{'p':PAL['P']}); s.r(21,16+b,['pp'],{'p':PAL['P']})
        if id=='ganzua': s.r(13,15+b,['bbbb','.Bb.','.BB.'],{'b':GRIS[1],'B':GRIS[2]})
        if id=='radio': s.r(13,14+b,['.hb.','hbbb','bbbB','.bB.','.B..'],{'b':'#f7e3b5','h':'#fffaf0','B':'#d9b77c'}); s.r(8,16+b,['pp'],{'p':'#ffb0a0'}); s.r(20,16+b,['pp'],{'p':'#ffb0a0'})
        if id=='bolillo': s.r(13,14+b,['.bb.','bhbb','.BB.'],{'b':ORO[1],'h':ORO[0],'B':ORO[2]}); s.r(15,13+b,['rr','rR','rR','.R','.R'],{'r':ROJO[1],'R':ROJO[2]})
    if v=='down-right':
        if id=='tupper': s.r(16,15+b,['.bb.','bhbbb','.BBB.'],{'b':PAL['B0'],'h':PAL['B1'],'B':PAL['B2']}); s.r(9,16+b,['p'],{'p':PAL['P']}); s.r(22,16+b,['pp'],{'p':PAL['P']})
        if id=='ganzua': s.r(16,15+b,['bbbbb','.BBb.','..B..'],{'b':GRIS[1],'B':GRIS[2]})
        if id=='radio': s.r(16,14+b,['.hbb.','hbbbb','bbbbB','..bB.','..B..'],{'b':'#f7e3b5','h':'#fffaf0','B':'#d9b77c'}); s.r(10,16+b,['p'],{'p':'#ffb0a0'})
        if id=='bolillo': s.r(16,14+b,['.bb.','bhbbb','.BBB.'],{'b':ORO[1],'h':ORO[0],'B':ORO[2]}); s.r(18,13+b,['rr','rR','rR','.R','.R'],{'r':ROJO[1],'R':ROJO[2]})
    if v=='right':
        if id=='tupper': s.r(17,16+b,['pp'],{'p':PAL['P']})
        if id=='bolillo': s.r(21,11+b,['rr.','.rr','..R','..R','..R'],{'r':ROJO[1],'R':ROJO[2]})
    ojos={'down':[(10,13),(18,13)],'down-right':[(12,13),(20,13)],'right':[(19,13)]}.get(v,[])
    if gordo: ojos={'down':[(10,12),(18,12)],'down-right':[(12,12),(20,12)],'right':[(18,11)]}.get(v,[])
    if id=='ganzua': # ojos claros sobre la cara negra
        for x,y in ojos: s.r(x-1,y-1+b,['.ww.','wwww','wwww','wwww','.ww.'],{'w':BLANCO[1]})
    if id=='tupper': # lentes redondos
        for x,y in ojos: s.r(x-2,y-2+b,['.gggg.','g....g','g....g','g....g','g....g','.gggg.'],{'g':ORO[3]})
        if v=='down': s.r(13,13+b,['gggg'],{'g':ORO[3]})
        if v=='down-right': s.r(15,13+b,['gggg'],{'g':ORO[3]})
    if id=='ganzua' and not atras: # mascada
        s.r(round(hx)-5+(f//2),20+b,['.vVVVVVVv.','..vvvvvv..'],{'V':ORO[1],'v':ORO[2]})
    # Los ojos no se pintan: el juego los pone para que parpadeen o se mareen.
    lados='LR' if len(ojos)==2 else 'L'
    return s,[(x,y+b,l) for (x,y),l in zip(ojos,lados)]
IDS=['radio','bolillo','tupper','ganzua']; VISTAS=['down','down-right','right','up-right','up']
# Las plumas de la alita que sostiene el arma.
PLUMA={'radio':VERDE,'bolillo':PAN,'tupper':DURAZNO,'ganzua':TINTA}
if __name__=='__main__':
    raiz=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); donde=raiz+'/src/game/bandaData.ts'
    t=['// Los compañeros de la banda. Generado con tools/banda_gen.py: no se edita a mano. El formato es el de ropaData.ts.',
       "import type { Ropa } from './ropaData';",'export const BANDA_ROPA:Record<string,Ropa>={']
    t+=[rg.renglon(id,PLUMA[id],hace)[0] for id in IDS]+['};']
    open(donde,'w').write('\n'.join(t)+'\n'); print(donde,os.path.getsize(donde),'bytes')
    if len(sys.argv)>1:
        K=6; W,H=pg.W,pg.H; o=Image.new('RGBA',(W*K*8,H*K*5),(202,150,110,255))
        for j,id in enumerate(['robber']+IDS):
            for i,(v,st) in enumerate([(v,None) for v in VISTAS]+[('right',0),('right',2),('down',0)]):
                s,oj=(rg if id=='robber' else sys.modules['__main__']).hace(id,v,st)
                for x,y,_ in oj:
                    for dx in(0,1):
                        for dy in(0,1,2): s.put(x+dx+OX,y+dy+UP,'#ffffff' if dx==dy==0 else '#20172b')
                c=s.img().resize((W*K,H*K),0); o.paste(c,(i*W*K,j*H*K),c)
        o.save(sys.argv[1])
