import sys
from PIL import Image, ImageDraw
out,alto=sys.argv[1],int(sys.argv[2]); fs=sys.argv[3:]
S=__import__('os').environ.get('S','.')+'/cap/'
ims=[]
for f in fs:
    im=Image.open(S+f+'.png').convert('RGB'); w=int(im.width*alto/im.height); ims.append((f,im.resize((w,alto),Image.LANCZOS)))
W=sum(i.width+8 for _,i in ims); H=alto+18
o=Image.new('RGB',(W,H),'white'); d=ImageDraw.Draw(o); x=0
for f,i in ims: d.text((x+2,3),f,fill='black'); o.paste(i,(x,18)); x+=i.width+8
o.save(out); print(o.size)
