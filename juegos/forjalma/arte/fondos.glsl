#version 300 es
precision highp float; precision highp int;
// Fondos de duelo: una escena por zona (ESC). Salen relieve, luz y material; fondos.py les pone el color de la zona.
// materiales: 1 piedra 2 suelo 3 camino 4 follaje 5 madera 6 hierro 7 brasa 8 agua 9 hueso 10 oro 11 cielo lejano 12 luz fría 13 tela 14 losa 15 nieve 16 a 19 vidrio
#if ESC==24
#define HZ 292.
#elif ESC==23
#define HZ 280.
#else
#define HZ 174.
#endif
uniform vec2 R_; uniform vec3 L1,L2,LM,K,LW;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
#define S smoothstep
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.5+ns(p*2.1)*.27+ns(p*4.3)*.15+ns(p*8.7)*.08;}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float cn(vec3 p,vec3 a,vec3 b,float r,float q){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r,q,h);}
float el(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/max(length(p/(r*r)),1e-4);}
float bx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float to(vec3 p,float a,float b){return length(vec2(length(p.xz)-a,p.y))-b;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float sM(float a,float b,float k){return -sm(-a,-b,k);}
#define U(d,m) {float d_=(d);if(d_<r.x)r=vec2(d_,m);}
#define C2(q,a,b,r1,r2,m) U(cn(q,a,b,r1,r2),m)
float h2(float a){return h1(vec3(a,3.7,a*.31+1.));}
vec3 ry(vec3 p,float a){p.xz=rt(a)*p.xz;return p;}
vec3 rz(vec3 p,float a){p.xy=rt(a)*p.xy;return p;}
float cil(vec3 p,float R,float h){return max(length(p.xz)-R,abs(p.y)-h);}
// suelo de losas rotas, tierra o pasto
float losas(vec3 p){float n=fb(p*vec3(.9,0,.9))*.14;vec2 g=p.xz*.62+ns(p*.9)*.35;vec2 c=abs(fract(g)-.5);return p.y+.10-n+.06*S(.45,.5,max(c.x,c.y));}
float tierra(vec3 p){return p.y+.06-fb(p*vec3(.7,0,.7))*.18-.05*fb(p*vec3(3.,0,3.));}
float pasto(vec3 p){float b=ns(vec3(p.x*9.,0,p.z*5.));return p.y+.03-fb(p*vec3(.6,0,.6))*.20-.13*b*b*ns(vec3(p.x*1.1,2.,p.z*1.1))-.05*ns(vec3(p.x*22.,0,p.z*9.));}
float ladr(vec3 p,float z){vec2 b=vec2(mod(p.x+step(.5,fract(p.y*.8))*.7,1.4)-.7,fract(p.y*1.6)-.5);return z-.10*fb(p*2.)+.05*S(.44,.5,abs(b.y))+.05*S(.63,.7,abs(b.x));}
// ruedo donde espera el rival
vec2 ruedo(vec3 p,vec2 r,float m,float tipo){vec3 q=p-vec3(2.9,0,0);float l=length(q.xz);float an=atan(q.x,q.z);float d=max(l-2.75-.10*fb(p*2.),abs(q.y)-.16-.03*fb(p*3.));
  if(tipo<.5){d=max(d,-max(abs(l-2.15)-.030,-(q.y-.13)));float a2=mod(an+.35,.7)-.35;d=max(d,-max(abs(a2*l)-.016,max(2.15-l,.10-q.y)));float t=mod(l,.62)-.31;d=max(d,-max(abs(t)-.014,max(l-2.1,.13-q.y)));}
  else d-=.05*fb(p*3.);
  U(d*.7,m) return r;}
float roca(vec3 p,vec3 c,vec3 s,float k){vec3 q=p-c;return (el(q,s)-.28*min(s.x,min(s.y,s.z))*(fb(q*1.7+k)*2.-1.)-.06*abs(fb(q*4.+k)-.5))*.65;}
vec2 arbol(vec3 p,vec3 b,float e,float s,vec2 r,float hoja){vec3 q=(p-b)/e;float lim=length(q-vec3(0,2.,0))-3.2;if(lim>.6){U((lim)*e,5.);return r;}
  q.x-=.12*sin(q.y*1.3+s*7.);float an=atan(q.x,q.z);float d=length(q.xz)-.20+.045*q.y-.20*S(.7,0.,q.y)*(.6+.4*sin(an*5.+s*9.));d-=.025*sin(an*9.+q.y*3.);d=max(d,q.y-3.4);
  for(int i=0;i<7;i++){float f=float(i),a=f*2.4+s*6.;vec3 o=vec3(0,1.5+f*.27,0),m=o+vec3(sin(a)*.75,.45,cos(a)*.6)*(1.25-f*.09),t=m+vec3(sin(a+.9)*.62,.50-.12*mod(f,3.),cos(a+.9)*.45);d=sm(d,cn(q,o,m,.085,.050),.08);d=sm(d,cn(q,m,t,.048,.008),.03);d=min(d,cn(q,m,m+vec3(sin(a-1.1)*.45,.42,.1),.030,.005));}
  U(d*e*.7,5.) if(hoja>0.){float c=1e3;for(int i=0;i<6;i++){float f=float(i),a=f*2.4+s*6.;c=min(c,el(q-vec3(sin(a)*1.0,2.75+.33*mod(f,3.),cos(a)*.8),vec3(.78,.52,.70)*hoja));}c-=.22*(ns(q*5.)-.4)+.10*ns(q*12.);U(c*e*.55,4.)} return r;}
vec2 columna(vec3 p,vec3 b,float R,float h,float rota,vec2 r,float m){vec3 q=p-b;float l=length(q.xz);if(l>R*3.){U(l-R*2.,m);return r;}float an=atan(q.x,q.z);float d=l-R*(1.-.06*q.y/h)+.035*R*6.*abs(sin(an*7.))*.25;float top=h-rota*(.5+.6*ns(vec3(q.x*3.,h,q.z*3.)+b));d=max(d,q.y-top);d-=.02*fb(q*5.);d=min(d,bx(q-vec3(0,.14,0),vec3(R*1.45,.16,R*1.45),.03));d=min(d,cil(q-vec3(0,.38,0),R*1.22,.08));if(rota<.01){d=min(d,bx(q-vec3(0,h,0),vec3(R*1.5,.16,R*1.5),.03));d=min(d,cil(q-vec3(0,h-.25,0),R*1.22,.07));}U(d*.8,m) return r;}
vec2 antorcha(vec3 p,vec3 b,vec2 r){vec3 q=p-b;C2(q,vec3(0),vec3(0,.34,.10),.035,.05,6.) U(to(q-vec3(0,.34,.10),.07,.02),6.) float f=el(q-vec3(.02*sin(q.y*20.),.56,.10),vec3(.09,.23,.09))-.05*fb(q*9.);U(f*.7,7.) return r;}
vec2 velas(vec3 p,vec3 b,float s,vec2 r){if(length(p-b)>1.2){U(length(p-b)-1.,9.);return r;}for(int i=0;i<4;i++){float f=float(i);vec3 q=p-b-vec3((f-1.5)*.15,0,.10*sin(f*5.+s));float h=.12+.16*h2(f+s);C2(q,vec3(0),vec3(0,h,0),.045,.038,9.) U(el(q-vec3(0,h+.10,0),vec3(.028,.075,.028)),7.)}return r;}
vec2 cadena(vec3 p,float X,float Z,float y0,vec2 r){vec3 q=p-vec3(X,0,Z);q.x+=.05*sin(p.y*.8);float y=mod(q.y,.34)-.17;vec3 k=vec3(q.x,y,q.z);if(fract(q.y/.68)<.5)k.xz=k.zx;float d=length(vec2(length(k.xy-vec2(0,clamp(k.y,-.07,.07)))-.075,k.z))-.024;U(max(d,y0-p.y)*.8,6.) return r;}
// montañas lejanas
float sierra(vec3 p,float z,float h,float s){float x=p.x*.16+s;float a=abs(fract(x)-.5)*2.,b=abs(fract(x*2.3+.3)-.5)*2.;float y=h*(.35+.45*a+.25*b)+.9*(fb(vec3(p.x*.5,p.y*.4,s))-.5);return max((p.y-y+abs(p.z+z)*1.2)*.45,-20.);}
float boveda(vec3 p,float h){float y=h+1.1*fb(vec3(p.x*.5,0,p.z*.5))-.02*p.z;vec2 g=vec2(p.x*.9,p.z*.9),i=floor(g+.5);float k=h1(vec3(i,1.));vec2 c=(g-i-.3*(k-.5))/.9;float l=length(c);float H=.5+2.0*k*k,u=(y-p.y)/H;float e=max((l-.34*(1.-clamp(u,0.,1.))*(1.-.3*clamp(u,0.,1.))-.03*ns(p*7.))*.6,(u-1.)*H);return min((y-p.y)*.7,e);}
float puntas(vec3 p,float z0){vec2 g=p.xz*.8,i=floor(g+.5);float k=h1(vec3(i,5.));if(i.y/.8>z0)return 1.;vec2 c=(g-i-.3*(k-.5))/.8;float h=.4+1.9*k*k;return max((length(c)-.34*clamp(1.-p.y/h,0.,1.)-.03*ns(p*6.))*.55,p.y-h);}
float pared(vec3 p,float z){return (p.z+z-1.5*fb(vec3(p.x*.45,p.y*.6,1.))-.5*fb(p*1.6))*.55;}
#if ESC==1
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  float h=S(-4.,-15.,p.z)*(1.1+2.0*fb(vec3(p.x*.14,0,p.z*.12)));U((pasto(p)-h)*.6,2.) U(sierra(p,28.,8.,.2),11.)
  {vec3 q=p-vec3(.2,0,2.);float c=abs(q.x+1.6+.8*sin(p.z*.5))-.8;if(c<0.&&r.y==2.)r.y=3.;}
  r=arbol(p,vec3(7.4,.1,-4.6),1.25,.3,r,0.);r=arbol(p,vec3(-5.6,.3,-6.5),1.15,.8,r,1.);r=arbol(p,vec3(-9.4,.8,-9.),1.2,.5,r,1.);
  for(int i=0;i<6;i++){float f=float(i);vec3 q=p-vec3(-3.6+f*1.15,.0,-4.2-.18*f);q=rz(q,(h2(f)-.5)*.35);U(bx(q-vec3(0,.45,0),vec3(.07,.62+.1*h2(f+3.),.06),.02),5.) if(i!=3){U(bx(rz(q,.06)-vec3(.55,.66,.07),vec3(.66,.055,.03),.01),5.) U(bx(rz(q,-.08)-vec3(.55,.34,.07),vec3(.66,.05,.03),.01),5.)}}
  for(int i=0;i<4;i++){float f=float(i);vec3 q=p-vec3(1.5+f*1.7,.0,-5.6-.5*sin(f*3.));q=rz(ry(q,f*1.1),(h2(f+8.)-.5)*.3);U((bx(q-vec3(0,.9,0),vec3(.34,1.15+.5*h2(f),.24),.12)-.10*fb(q*2.))*.8,1.)}
  U(roca(p,vec3(-2.4,.0,-2.6),vec3(.6,.4,.5),3.),1.) U(roca(p,vec3(6.6,.0,-1.6),vec3(.7,.5,.5),7.),1.) r=ruedo(p,r,1.,0.);
  return r;}
#endif
#if ESC==2
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(pasto(p)*.6,2.) {float h=abs(p.x+1.2+.9*sin(p.z*.5))-.7;if(h<0.)r.y=3.;}
  if(p.z<-2.6){vec2 g=vec2(p.x/2.1,p.z/2.3),i=floor(g+.5);float k=h1(vec3(i,2.)),k2=h1(vec3(i,8.));vec3 q=vec3((g.x-i.x-.45*(k-.5))*2.1,p.y,(g.y-i.y-.4*(k2-.5))*2.3);float an=atan(q.x,q.z);float R=.26+.26*k2;float d=length(q.xz-vec2(.06*sin(p.y*.9+k*9.),0))-R-.45*S(1.1,0.,p.y)*(.55+.45*sin(an*4.+k*20.))*R+.035*sin(an*11.+p.y*2.)-.05*fb(q*3.);U(d*.36,5.)
    for(int j=0;j<2;j++){float f=float(j);vec3 a=vec3(0,2.3+1.1*f+k,0);float s=f<.5?1.:-1.;C2(q,a,a+vec3(s*.8,.55,.2),.11,.05,5.) C2(q,a+vec3(s*.8,.55,.2),a+vec3(s*1.1,1.2,.1),.05,.01,5.)}}
  {float c=p.y-4.6-.9*fb(p*.7);c=-c-1.1*ns(p*1.2)-.35*ns(p*4.);c=max(c,p.z+3.);U((4.4-p.y+1.0*(.5-fb(p*.9))-.5*ns(p*3.5))*.5+step(-2.5,p.z)*9.,4.)}
  for(int i=0;i<7;i++){float f=float(i);vec3 b=vec3(-6.+f*2.1+h2(f),.0,-2.2-.7*h2(f+4.));U(roca(p,b,vec3(.42,.26,.34)*(1.+.6*h2(f+1.)),f),i%2==0?1.:4.)}
  {vec3 q=p-vec3(-3.4,.28,-1.9);q=ry(q,.35);float a=atan(q.y,q.z);U((max(length(q.yz)-.30-.03*sin(a*9.),abs(q.x)-1.5)-.04*fb(q*5.))*.7,5.)}
  for(int i=0;i<5;i++){float f=float(i);vec3 b=vec3(-4.6+f*.5,.0,-1.35-.2*sin(f*4.));C2(p,b,b+vec3(.02,.22+.1*h2(f),0),.03,.025,9.) vec3 q=p-b-vec3(.02,.24+.1*h2(f),0);U(max(el(q,vec3(.13,.10,.13)),-q.y-.01),12.)}
  r=ruedo(p,r,1.,0.);
  return r;}
#endif
#if ESC==3
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  {float c=fb(p*vec3(.55,0,.55)+7.);float g=abs(c-.5);float d=tierra(p)+.10*S(.035,.0,g);U(d*.7,g<.016&&p.z<1.5?7.:2.)}
  {vec3 q=p-vec3(-1.5,0,-26.);float an=atan(q.x,q.z);float l=length(q.xz);float y=10.5-l*.78-.9*abs(sin(an*6.+.6*fb(q*.4)))*S(0.,5.,l)+.8*fb(q*.8);y=min(y,8.1);float v=abs(sin(an*3.1+.5*sin(l*.9)));U((q.y-y)*.4,v<.10&&l>1.5?7.:1.) U(el(q-vec3(0,8.0,0),vec3(2.2,.5,2.2)),7.)}
  for(int i=0;i<16;i++){float f=float(i);float x=-9.5+f*1.25;if(abs(x-2.4)<1.6)continue;vec3 q=p-vec3(x,0,-5.4-1.6*h2(f));q=ry(q,f);vec2 w=abs(q.xz);float hx=max(w.x*.866+w.y*.5,w.y)-.42-.14*h2(f+5.);float h=.9+2.4*h2(f+2.)*(.4+.08*abs(f-8.));U((max(hx,q.y-h-.2*q.x)-.03*fb(q*4.))*.85,1.)}
  for(int i=0;i<6;i++){float f=float(i);U(roca(p,vec3(-5.5+f*2.4,.0,-2.9-.5*sin(f*7.)),vec3(.45,.34,.4)*(.8+.7*h2(f)),f*3.),1.)}
  {float d=max(length((p.xz-vec2(-4.2,-2.9))/vec2(1.9,.55))-1.-.25*fb(p*1.5),p.y-.10);U(d*.5,7.)} r=ruedo(p,r,1.,1.);
  return r;}
#endif
#if ESC==4
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U((p.y+.03-fb(p*vec3(.35,0,.5))*.34)*.7,15.) U(sierra(p,24.,11.,.05),p.y>4.+2.5*fb(p*.8)?15.:11.)
  r=columna(p,vec3(-5.6,0,-4.6),.42,3.6,0.,r,1.);r=columna(p,vec3(-3.3,0,-4.6),.42,3.6,0.,r,1.);U(bx(p-vec3(-4.45,3.95,-4.6),vec3(1.9,.26,.55),.04)-.05*fb(p*4.),1.) U(bx(p-vec3(-4.45,4.28,-4.6),vec3(2.05,.09,.65),.06)-.06*fb(p*3.),15.)
  r=columna(p,vec3(-.7,0,-5.2),.42,2.3,1.,r,1.);r=columna(p,vec3(5.6,0,-5.4),.45,3.4,.8,r,1.);r=columna(p,vec3(8.1,0,-5.),.45,4.6,0.,r,1.);
  {vec3 q=p-vec3(1.4,.30,-3.7);q=ry(q,.5);float a=atan(q.y,q.z);U((max(length(q.yz)-.38+.02*abs(sin(a*7.)),abs(q.x)-1.3)-.03*fb(q*5.))*.8,1.) U((max(length(q.yz-vec2(.12,0))-.34,abs(q.x)-1.25)-.05*fb(q*3.))*.8,15.)}
  {vec3 q=p-vec3(1.5,0,-8.5);float x=abs(q.x);float ar=max(x-1.5,q.y-2.6);ar=min(ar,length(vec2(x,q.y-2.6))-1.5);float d=max(bx(q-vec3(0,2.3,0),vec3(2.6,2.6,.5),.05),-ar);d=max(d,-(length(q-vec3(2.8,4.9,0))-1.5-.4*fb(q*2.)));U((d-.06*fb(q*3.))*.8,1.) }
  for(int i=0;i<5;i++){float f=float(i);vec3 b=vec3(-6.+f*3.1,.05,-2.5-.6*h2(f));U(roca(p,b,vec3(.5,.34,.4),f),1.) U(roca(p,b+vec3(0,.16,0),vec3(.46,.24,.38),f),15.)} r=ruedo(p,r,1.,0.);
  return r;}
#endif
#if ESC==5
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(losas(p)*.8,14.) {float z=p.z+7.;float w=ladr(p,z);float x=mod(p.x+.55,1.1)-.55;float al=abs(x)<.32?4.9:4.3;w=max(w,p.y-al);vec3 q=p-vec3(-1.3,0,-7.);float ar=max(abs(q.x)-1.25,q.y-2.1);ar=min(ar,length(vec2(q.x,q.y-2.1))-1.25);w=max(w,-max(ar,-(z+1.2)));U(w*.8,1.) U(max(abs(ar)-.14,abs(z)-.22)*.8,14.)
   {vec2 g=vec2(mod(q.x,.34)-.17,mod(q.y,.42)-.21);float h=min(length(vec2(g.x,z+.35)),length(vec2(g.y,z+.35)))-.045;U(max(h,ar)*.8,6.)}
   U(bx(p-vec3(0,4.0,-6.75),vec3(20.,.09,.16),.02),14.)}
  for(int i=0;i<3;i++){float X=i==0?-6.8:i==1?4.8:10.2;vec3 q=p-vec3(X,0,-6.7);float l=length(q.xz);float an=atan(q.x,q.z);vec2 b=vec2(mod(an*2.2+step(.5,fract(p.y*.8))*.5,1.)-.5,fract(p.y*1.6)-.5);float d=l-1.35-.25*S(5.1,5.4,p.y)+.05*S(.43,.5,abs(b.y))+.05*S(.44,.5,abs(b.x))-.05*fb(p*2.);d=max(d,p.y-(abs(mod(an*2.,1.)-.5)<.28?6.4:5.9));d=max(d,-max(abs(q.x)-.09,abs(p.y-3.)-.42));U(d*.8,1.)}
  for(int i=0;i<3;i++){float X=i==0?-4.3:i==1?1.6:7.5;vec3 q=p-vec3(X,2.6,-6.55);q.z-=.05*sin(q.x*7.+q.y*2.);float y=-1.25+.28*abs(fract(q.x*1.2+.5)-.5)*2.;U(max(bx(q,vec3(.48,1.25,.02),.01),y-q.y)*.7,abs(abs(q.x)-.40)<.035||length(q.xy-vec2(0,.25))<.20&&length(q.xy-vec2(0,.25))>.13?10.:13.) C2(p,vec3(X-.6,3.9,-6.45),vec3(X+.6,3.9,-6.45),.05,.05,6.)}
  r=antorcha(p,vec3(-2.95,1.9,-6.7),r);r=antorcha(p,vec3(.35,1.9,-6.7),r);r=antorcha(p,vec3(6.0,1.9,-6.7),r); r=ruedo(p,r,14.,0.);
  return r;}
#endif
#if ESC==6
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(losas(p)*.8,14.) {float w=ladr(p,p.z+9.5);U(w*.8,1.)} for(int i=0;i<7;i++){float f=float(i);if(i!=3||true)r=columna(p,vec3(-9.+f*3.1,0,-5.6),.48,5.6,0.,r,1.);}
  {float z=p.z+7.5;float x=mod(p.x-.6+1.55,3.1)-1.55;float ar=max(abs(x)-1.05,p.y-3.);ar=min(ar,length(vec2(x,p.y-3.))-1.05);U(max(max(-ar,abs(z)-.4),p.y-9.)*.8,1.) U(max(abs(ar)-.07,abs(z)-.46)*.8,10.)}
  for(int i=0;i<5;i++){float f=float(i);vec3 b=vec3(-7.2+f*3.1,2.0+.35*sin(f*2.),-4.4);vec3 q=ry(p-b,f);float s=.8+.5*h2(f+2.);q/=s;float d=max(dot(abs(q),normalize(vec3(1.,.42,1.)))-.27,abs(q.x)*.7+abs(q.z)*.7-.24);U(d*s,12.) U(to(rz(p-b,.3)-vec3(0,0,0),.62*s,.022),10.)}
  for(int i=0;i<6;i++){float f=float(i);float X=-6.9+f*2.5;if(i==4)continue;for(int j=0;j<3;j++){float g=float(j);vec3 q=rz(p-vec3(X+g*.22-.2,0,-3.2-.2*g),(g-1.)*.35+.1*sin(f));U((max(max(abs(q.x)*.866+abs(q.z)*.5,abs(q.z))-.12+.10*S(.35,.9,q.y/(.5+.4*h2(f+g))),-q.y))*.7+step(1.1,q.y),12.)}} r=ruedo(p,r,14.,0.);
  return r;}
#endif
#if ESC==7
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  {float o=.05*sin(p.x*1.1+p.z*2.2)+.06*fb(p*vec3(.8,0,2.6));U((p.y+.30-o)*.6,8.)} U(max((tierra(p)+.5*S(-3.2,-4.4,p.z+.5*sin(p.x*.7)))*.7,-p.z-5.5),3.)
  {vec3 q=p-vec3(-3.6,.0,-8.2);q=rz(ry(q,.45),-.16);float x=q.x/3.6;float w=1.25*sqrt(max(0.,1.-x*x*.85));float y=q.y-.2;float hull=length(vec2(q.z/max(w,.1),(y-1.4)/1.75))-1.;hull=max(hull*.8,max(y-1.35-.5*x*x,abs(q.x)-3.5));float in_=length(vec2(q.z/max(w-.14,.1),(y-1.5)/1.66))-1.;hull=max(hull,-in_*.8);hull+=.03*S(.42,.5,abs(fract(y*3.2)-.5));hull=max(hull,-(length(q-vec3(1.1,.9,1.2))-.55-.2*fb(q*4.)));U(hull*.6,5.)
   C2(q,vec3(.3,.8,0),vec3(.7,6.8,0),.14,.08,5.) C2(q,vec3(-.9,4.6,0),vec3(2.1,4.9,0),.07,.06,5.) C2(q,vec3(-2.2,1.,0),vec3(-2.0,4.9,0),.11,.07,5.) C2(q,vec3(-3.3,1.9,0),vec3(-5.2,3.0,0),.11,.05,5.)
   {vec3 s=q-vec3(.65,3.6,.10);s.z-=.25*cos(s.x*1.1)*.6;float y0=-1.1+.5*fb(vec3(s.x*3.,1.,2.));U(max(bx(s,vec3(1.3,1.15,.02),.01),max(y0-s.y,-(length(s.xy-vec2(.5,-.2))-.34-.2*fb(s*5.))))*.6,13.)} C2(q,vec3(.7,6.7,0),vec3(-5.2,3.,0),.016,.016,6.) C2(q,vec3(.7,6.7,0),vec3(3.3,1.9,0),.016,.016,6.)}
  for(int i=0;i<8;i++){float f=float(i);vec3 b=vec3(3.6+mod(f,4.)*1.25,0,-4.6-1.5*floor(f/4.));C2(p,b+vec3(0,-1.,0),b+vec3(.05*sin(f*3.),.55+.35*h2(f),0),.13,.12,5.)} U(bx(p-vec3(6.1,.45,-5.3),vec3(3.,.06,1.0),.01)+.03*S(.42,.5,abs(fract(p.x*3.)-.5)),5.)
  {vec3 q=p-vec3(4.2,.55,-4.5);U(max(abs(length(q.xz)-.28-.05*cos(q.y*3.))-.03,abs(q.y-.35)-.38)-.0,5.) U(max(abs(length(q.xz)-.33)-.02,abs(abs(q.y-.35)-.2)-.03),6.)} U(bx(ry(p-vec3(5.1,.85,-4.7),.3),vec3(.33,.33,.30),.02)+.02*S(.4,.5,abs(fract(p.y*5.)-.5)),5.)
  U(roca(p,vec3(8.6,.2,-9.),vec3(1.5,1.9,1.2),2.),1.) U(roca(p,vec3(2.4,-.1,-11.),vec3(1.5,1.1,1.),9.),1.) {vec3 q=rz(p-vec3(-4.9,.1,-2.3),.4);C2(q,vec3(0,0,0),vec3(0,1.1,0),.07,.06,6.) U(max(abs(length(q.xy-vec2(0,.35))-.42)-.07,max(abs(q.z)-.06,q.y-.25)),6.) U(to((q-vec3(0,1.22,0)).xzy,.12,.03),6.) C2(q,vec3(-.3,.9,0),vec3(.3,.9,0),.05,.05,6.)} r=ruedo(p,r,1.,1.);
  return r;}
#endif
#if ESC==8
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(tierra(p)*.7,2.) U(boveda(p,3.7),1.) U(pared(p,10.),1.) U(puntas(p,-3.),1.)
  for(int i=0;i<5;i++){float f=float(i);U(roca(p,vec3(-6.5+f*3.3,.0,-3.4-h2(f)),vec3(.7,.5,.6)*(.7+.7*h2(f+2.)),f*2.),1.)} {float X=mod(p.x+2.3,7.2)-3.6;vec2 c=vec2(X,p.z+6.8);float d=length(c)-.55-.55*pow(abs(p.y-2.)/2.2,2.)-.25*fb(p*1.8);U(d*.5,1.)}
  for(int i=0;i<4;i++){float f=float(i);vec3 b=vec3(-5.2+f*.33,0,-2.5+.1*sin(f*5.));vec3 q=rz(p-b,(f-1.5)*.28);U(max(max(abs(q.x)*.866+abs(q.z)*.5,abs(q.z))-.10+.1*S(.3,.8,q.y),-q.y)*.7+step(.9,q.y),12.)} r=ruedo(p,r,1.,1.);
  return r;}
#endif
#if ESC==9
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(tierra(p)*.7,2.) U(boveda(p,4.2),1.) U(pared(p,10.),1.) for(int i=0;i<11;i++){float f=float(i);float x0=-9.+f*1.9,z=-4.4-2.6*h2(f);if(abs(x0-2.9)<1.4)z=-6.8;float y=p.y;float x=x0+.55*sin(y*.9+f*2.)+.9*(h2(f+3.)-.5)*(y-2.);float R=.16+.24*h2(f+6.)+.30*S(.9,0.,y)+.12*S(2.5,4.5,y);vec2 c=vec2(p.x-x,p.z-z-.3*sin(y*1.3+f));float an=atan(c.x,c.y);U((length(c)-R-.05*sin(an*4.+y*2.5)-.05*fb(p*4.))*.55,5.)
    vec3 b=vec3(x0+.55*sin(f*2.),.05,z);C2(p,b,b+vec3(1.2*sin(f*4.),-.05,1.3),.20,.05,5.)}
  for(int i=0;i<12;i++){float f=float(i);vec3 b=vec3(-7.+f*1.15,.0,-2.7-.9*h2(f));if(abs(b.x-2.9)<2.6)b.z-=1.6;float h=.16+.45*h2(f+1.);C2(p,b,b+vec3(.03,h,0),.045,.035,9.) vec3 q=p-b-vec3(.03,h,0);U(max(el(q,vec3(.22,.17,.22)*(.6+h)),-q.y-.02),12.)} r=ruedo(p,r,1.,1.);
  return r;}
#endif
#if ESC==10
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  {float o=.03*sin(p.x*1.7+p.z*3.)+.05*fb(p*vec3(1.2,0,3.));U((p.y+.02-o)*.6,8.)} U(boveda(p,4.6),1.) U(pared(p,11.),1.) U((losas(p)+.35-.5*fb(p*.5+3.))*.7,14.)
  for(int i=0;i<4;i++){float X=i==0?-6.4:i==1?-2.6:i==2?1.6:6.2;vec3 q=p-vec3(X,0,-6.);float x=abs(q.x);float ar=max(x-1.05,q.y-1.9);ar=min(ar,length(vec2(x,q.y-1.9))-1.05);float d=max(bx(q-vec3(0,1.6,0),vec3(1.6,1.95,.42),.05),-ar);if(i==1||i==3)d=max(d,-(length(q-vec3(1.3,3.4,0))-1.1-.4*fb(q*2.)));U((d-.05*fb(q*3.))*.8,1.) U(max(abs(ar)-.08,abs(q.z)-.48)*.8+step(3.4,q.y),14.)}
  {vec3 q=rz(p-vec3(-4.6,-.1,-3.0),.35);U(bx(q-vec3(0,.7,0),vec3(.30,1.,.24),.05)-.04*fb(q*4.),1.) U(el(q-vec3(0,1.95,.05),vec3(.30,.36,.30))-.04*fb(q*5.),1.)} for(int i=0;i<7;i++){float f=float(i);vec3 b=vec3(-7.4+f*2.2,.02,-3.9-.8*h2(f));for(int j=0;j<3;j++){float g=float(j);C2(p,b+vec3(g*.14,0,0),b+vec3(g*.14+.1*sin(p.y*5.+f+g),.5+.5*h2(f+g),0),.035,.012,12.)}} r=ruedo(p,r,14.,0.);
  return r;}
#endif
#if ESC==11
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(tierra(p)*.7,2.) for(int i=0;i<7;i++){float f=float(i);vec3 b=vec3(-15.+f*5.2+2.*h2(f),0,-12.-9.*h2(f+2.));vec3 q=p-b;float h=4.2+5.*h2(f+5.);float l=length(q.xz*vec2(1.,1.3));float cap=.35*sin(q.y*3.)+.2*sin(q.y*7.+1.);float R=2.0+1.3*h2(f+1.)+1.9*S(h*.45,0.,q.y)-.10*cap;float an=atan(q.x,q.z);U((max(l-R-.35*abs(sin(an*5.+f))-.5*fb(q*vec3(.9,.2,.9)),q.y-h-.3*fb(q)))*.5,1.)}
  {vec3 q=p-vec3(-4.6,0,-7.2);float d=length(vec2(length((q.xy-vec2(0,.4))/vec2(1.,1.15))-2.5,q.z))-.55-.4*fb(q*1.2)-.08*sin(p.y*7.);U(d*.5,1.)} for(int i=0;i<7;i++){float f=float(i);U(roca(p,vec3(-7.+f*2.5,.0,-3.1-h2(f)),vec3(.55,.42,.5)*(.6+.8*h2(f+3.)),f),1.)}
  r=arbol(p,vec3(7.3,0,-3.7),.8,.1,r,0.); {vec3 q=p-vec3(-2.6,.12,-2.3);q=ry(q,.5);U(el(q-vec3(0,.10,0),vec3(.30,.20,.20)),9.) for(int i=0;i<2;i++){float s=i==0?1.:-1.;C2(q,vec3(.1,.2,s*.12),vec3(.1,.42,s*.45),.05,.03,9.) C2(q,vec3(.1,.42,s*.45),vec3(.3,.66,s*.5),.03,.004,9.)} C2(q,vec3(.2,.08,0),vec3(.5,.0,0),.12,.08,9.)} r=ruedo(p,r,1.,1.);
  return r;}
#endif
#if ESC==12
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(tierra(p)*.7,2.) U(boveda(p,4.3),1.) U(pared(p,10.5),1.) for(int i=0;i<4;i++){float f=float(i);float X=-7.6+f*5.0,Z=-5.2;U(bx(p-vec3(X-1.7,1.7,Z),vec3(.17,1.8,.17),.03)-.03*fb(p*vec3(9.,1.,9.)),5.) U(bx(p-vec3(X+1.7,1.7,Z),vec3(.17,1.8,.17),.03)-.03*fb(p*vec3(9.,1.,9.)),5.) U(bx(p-vec3(X,3.5,Z),vec3(2.1,.19,.20),.03)-.03*fb(p*vec3(1.,9.,9.)),5.) C2(p,vec3(X-1.7,2.5,Z),vec3(X-.9,3.4,Z),.10,.10,5.) C2(p,vec3(X+1.7,2.5,Z),vec3(X+.9,3.4,Z),.10,.10,5.)
    vec3 q=p-vec3(X,2.75,Z+.1);C2(q,vec3(0,.6,0),vec3(0,.2,0),.015,.015,6.) U(bx(q,vec3(.10,.15,.10),.02),7.) U(bx(q-vec3(0,.19,0),vec3(.15,.04,.15),.01),6.) U(bx(q+vec3(0,.19,0),vec3(.14,.03,.14),.01),6.)}
  for(int i=0;i<2;i++){float z=-3.3+.55*float(i);U(bx(p-vec3(0,.10,z),vec3(30.,.05,.035),.01),6.)} {float x=mod(p.x,.7)-.35;U(bx(vec3(x,p.y-.02,p.z+3.0),vec3(.12,.05,.55),.02),5.)}
  {vec3 q=p-vec3(-3.6,.0,-3.03);vec3 k=q-vec3(0,.72,0);k.x/=1.+.18*k.y;float d=bx(k,vec3(.72,.36,.42),.04);d=max(d,-bx(k-vec3(0,.2,0),vec3(.62,.36,.33),.03));U(d*.8,6.) U(roca(q,vec3(0,.98,0),vec3(.58,.22,.32),2.),1.) for(int i=0;i<4;i++){float f=float(i);vec3 g=(q-vec3((f-1.5)*.34,1.10+.08*sin(f*3.),.1));U(max(dot(abs(g),vec3(.577))-.10,-1.),12.)} for(int i=0;i<2;i++){vec3 w=q-vec3(i==0?-.42:.42,.26,.34);U(max(length(w.xy)-.17,abs(w.z)-.05),6.)}}
  for(int i=0;i<5;i++){float f=float(i);vec3 b=vec3(-7.+f*3.4,.0,-4.4);for(int j=0;j<3;j++){float g=float(j);vec3 q=rz(p-b-vec3(g*.18,0,0),(g-1.)*.4);U((max(max(abs(q.x)*.866+abs(q.z)*.5,abs(q.z))-.09+.09*S(.25,.7,q.y),-q.y))*.7+step(.8,q.y),12.)}} {vec3 q=rz(p-vec3(6.4,0,-2.9),-.5);C2(q,vec3(0),vec3(0,1.2,0),.045,.04,5.) C2(q,vec3(-.42,1.05,0),vec3(0,1.2,0),.01,.05,6.) C2(q,vec3(.42,1.05,0),vec3(0,1.2,0),.01,.05,6.)} r=ruedo(p,r,1.,1.);
  return r;}
#endif
#if ESC==13
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(losas(p)*.8,14.) {float w=ladr(p,p.z+8.);U(w*.8,1.)} for(int i=0;i<4;i++){float f=float(i);float X=-7.9+f*4.7;vec3 q=p-vec3(X,0,-6.6);float R=1.55-.14*q.y;float an=atan(q.x,q.z);float d=length(q.xz)-R+.05*S(.43,.5,abs(fract(q.y*1.7)-.5))+.03*S(.46,.5,abs(fract(an*2.5+step(.5,fract(q.y*.85))*.5)-.5));d=max(d,q.y-4.4);float ar=max(abs(q.x)-.62,q.y-.95);ar=min(ar,length(vec2(q.x,q.y-.95))-.62);d=max(d,-max(ar,-q.z));U(d*.8,1.) U(max(max(abs(ar)-.09,abs(q.z-1.45)-.16),-q.y)*.8,6.) U(el(q-vec3(0,.42,.9),vec3(.62,.62,.5))-.14*fb(q*5.),7.)
     {vec2 g=vec2(mod(q.x,.3)-.15,q.z-1.5);U(max(length(g)-.03,ar)*.9,6.)} U(abs(q.y-2.6)-.10+max(length(q.xz)-R-.07,0.)*1.4,6.) C2(q,vec3(0,4.2,0),vec3(0,7.,0),.5,.42,6.) U(to(q-vec3(0,5.,0),.5,.07),6.)}
  for(int i=0;i<3;i++){float X=-5.55+4.7*float(i);U(length(vec2(length((p-vec3(X,2.9,-6.5)).xy)-1.0,p.z+6.5))-.17+step(p.y,2.85)*.0,6.) C2(p,vec3(X-2.35,3.9,-6.),vec3(X+2.35,3.9,-6.),.14,.14,6.)}
  {float c=abs(p.z+3.9)-.30-.04*fb(p*3.);float d=max(c,abs(p.y)-.14);U(d*.7,7.) U(max(abs(abs(p.z+3.9)-.40)-.10,abs(p.y)-.19),6.)} r=cadena(p,-3.2,-4.7,1.2,r);r=cadena(p,5.,-4.9,1.9,r);r=cadena(p,.9,-5.,2.6,r);{vec3 q=p-vec3(-3.2,.95,-4.7);U(max(abs(length(q.xz)-.30-.10*q.y)-.05,abs(q.y)-.33),6.) U(cil(q-vec3(0,.18,0),.3,.04),7.)}
  {vec3 q=ry(p-vec3(-5.4,0,-2.4),.4);float d=bx(q-vec3(0,.22,0),vec3(.34,.22,.24),.03);d=sm(d,bx(q-vec3(0,.52,0),vec3(.20,.16,.15),.03),.08);d=sm(d,bx(q-vec3(0,.78,0),vec3(.50,.14,.20),.02),.07);d=sm(d,cn(q,vec3(-.45,.80,0),vec3(-.95,.86,0),.11,.02),.05);U(d,6.)} r=ruedo(p,r,14.,0.);
  return r;}
#endif
#if ESC==14
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  {float c=abs(ns(vec3(p.x*.8,0,p.z*.8)+4.)-.5);U((p.y+.05-.10*fb(p*vec3(.5,0,.5))+.05*S(.02,0.,c))*.7,c>.10&&fb(p*.7)>.52?15.:12.)} U(sierra(p,20.,9.,.4),15.)
  for(int i=0;i<20;i++){float f=float(i);float X=-10.+f*1.1+.5*h2(f);float Z=-4.-3.5*h2(f+2.);if(abs(X-2.9)<2.4)Z-=2.2;vec3 q=rz(ry(p-vec3(X,0,Z),f*1.7),(h2(f+4.)-.5)*.9);float h=1.+3.6*h2(f+7.);vec2 w=abs(q.xz);float hx=max(w.x*.866+w.y*.5,w.y);U((max(hx-(.18+.13*h)*clamp(1.-pow(max(q.y,0.)/h,2.2),0.,1.),max(-q.y-.3,q.y-h))-.02*fb(q*5.))*.6,mod(f,4.)<1.?15.:12.)}
  {vec3 q=p-vec3(-4.4,0,-3.);U(bx(ry(q,.4)-vec3(0,.85,0),vec3(.60,.95,.42),.22)-.05*fb(q*3.),12.) C2(ry(q,.4),vec3(0,.2,.1),vec3(0,1.1,.1),.20,.16,6.)} for(int i=0;i<5;i++){float f=float(i);U(roca(p,vec3(-6.+f*3.,.0,-2.4-.5*h2(f)),vec3(.6,.25,.4),f),15.)} r=ruedo(p,r,1.,1.);
  return r;}
#endif
#if ESC==15
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(max(losas(p)*.8,-p.z-6.-.8*fb(p*vec3(1.,0,0))),14.) for(int i=0;i<5;i++){float f=float(i);float z=13.+f*3.;U(sierra(p+vec3(0,3.4,0),z,9.+f*1.3,f*.37),11.)} {float y=-1.6-.02*p.z+1.3*fb(vec3(p.x*.35,0,p.z*.35));U(max((p.y-y)*.5,p.z+7.5),9.)}
  r=columna(p,vec3(-6.7,0,-4.4),.5,4.6,0.,r,1.);r=columna(p,vec3(-3.9,0,-4.8),.5,3.0,1.,r,1.);r=columna(p,vec3(-.6,0,-5.1),.5,1.5,.8,r,1.);r=columna(p,vec3(6.3,0,-4.8),.5,4.8,0.,r,1.);r=columna(p,vec3(8.9,0,-4.5),.5,3.4,.9,r,1.);
  {vec3 q=rz(p-vec3(-5.2,4.75,-4.6),-.06);U(max(bx(q,vec3(2.0,.20,.5),.03)-.05*fb(q*3.),q.x-1.4-.5*fb(q*3.)),1.)} {vec3 q=p-vec3(1.1,0,-4.9);float d=bx(q-vec3(0,.35,0),vec3(.62,.42,.5),.04);U(d-.03*fb(q*4.),1.) q.y-=.75;C2(q,vec3(-.18,0,0),vec3(-.12,.75,0),.14,.13,1.) C2(q,vec3(.18,0,0),vec3(.12,.75,0),.14,.13,1.) U(sm(el(q-vec3(0,1.15,0),vec3(.34,.50,.24)),el(q-vec3(-.1,1.5,0),vec3(.4,.16,.2)),.1)-.03*fb(q*5.),1.) C2(q,vec3(.38,1.45,0),vec3(.6,.9,.2),.11,.09,1.) C2(q,vec3(.62,-.5,.2),vec3(.62,2.4,.2),.045,.03,6.)}
  for(int i=0;i<4;i++){float f=float(i);U(roca(p,vec3(-5.+f*3.3,.0,-2.8),vec3(.55,.35,.4),f),1.)} r=ruedo(p,r,14.,0.);
  return r;}
#endif
#if ESC==16
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(losas(p)*.8,14.) {float w=ladr(p,p.z+8.5);U(w*.8,1.)}
  for(int i=0;i<6;i++){float f=float(i);vec3 c=i==0?vec3(-5.6,2.3,-7.2):i==1?vec3(-2.5,3.7,-7.):i==2?vec3(.3,2.1,-7.2):i==3?vec3(5.9,3.,-7.1):i==4?vec3(8.9,1.7,-6.9):vec3(-8.6,3.6,-7.);float R=i==0?1.75:i==1?1.25:i==2?1.45:i==3?1.95:i==4?1.2:1.3;vec3 q=p-c;float an=atan(q.x,q.y)+f*.3,l=length(q.xy);float n=floor(R*9.);float d=l-R+.10*S(-.35,.35,sin(an*n));d=max(d,-(l-R*.68));d=max(d,abs(q.z)-.16);float s=abs(mod(an,1.2566)-.6283)*l;U(d*.7,10.) U(max(max(min(.35*l,abs(s-.6283*l)*1.)-.10,l-R*.72),abs(q.z)-.11)*.7,10.) U(max(l-R*.20,abs(q.z)-.26),6.) U(length(q-vec3(0,0,.26))-R*.10,12.)}
  for(int i=0;i<4;i++){float X=i==0?-7.1:i==1?-1.1:i==2?3.4:7.4;vec3 q=p-vec3(X,0,i==2?-6.9:-5.5);float y=clamp(q.y,0.,3.);U(cil(q-vec3(0,1.6,0),.30,1.6),6.) U(max(length(vec2(length(q.xz)-.40,mod(q.y,.24)-.12))-.085,abs(q.y-1.7)-1.1),10.) U(length(q-vec3(0,3.6,0))-.48,6.) U(to(q-vec3(0,3.2,0),.34,.10),10.) U(bx(q-vec3(0,.2,0),vec3(.62,.24,.62),.05),6.)}
  {float y=3.75+.35*sin(p.x*3.1)+.25*sin(p.x*7.3+1.);float X=p.x;U(max(length(vec2(p.y-y,p.z+5.5))-.035,abs(X+4.1)-2.7)*.5,12.)} C2(p,vec3(-20.,4.7,-7.5),vec3(20.,4.7,-7.5),.20,.20,6.) C2(p,vec3(-20.,.9,-7.9),vec3(20.,.9,-7.9),.15,.15,10.) r=ruedo(p,r,6.,0.);
  return r;}
#endif
#if ESC==17
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(losas(p)*.8,14.) {float z=p.z+8.;float x=mod(p.x-2.9+2.1,4.2)-2.1;float id=floor((p.x-2.9+2.1)/4.2);float w=ladr(p,z);float y=p.y-1.;vec2 k=vec2(abs(x)+.75,y-2.1);float og=y>2.1?length(k)-1.95:abs(x)-1.2;float ar=max(og,-y);w=max(w,-max(ar,-(z+.8)));U(w*.8,1.) U(max(abs(ar)-.11,abs(z)-.24)*.8,14.)
   float pl=min(abs(mod(x+.4,.8)-.4),1.);float ro=abs(length(vec2(x,y-2.55))-.48)-.035;float tr=min(min(abs(abs(x)-.42)-.035,ro),abs(mod(y,.85)-.42)-.025);U(max(max(ar,abs(z+.10)-.07),tr)*.8,6.) float g=h1(vec3(floor((x+1.26)/.42),floor(y/.425),id+3.));U(max(ar,abs(z+.25)-.02)*.8,length(vec2(x,y-2.55))<.48?16.:16.+floor(g*3.99))}
  for(int i=0;i<6;i++){float X=2.9+2.1+4.2*(float(i)-3.);r=columna(p,vec3(X,0,-7.0),.34,5.4,0.,r,1.);r=velas(p,vec3(X,.45,-6.3),float(i),r);U(bx(p-vec3(X,.2,-6.3),vec3(.42,.24,.22),.03),14.)}
  for(int i=0;i<4;i++){float X=i<2?-6.6+2.6*float(i):i==2?-1.4:7.2;vec3 q=p-vec3(X,0,-4.4);if(i==2)q=rz(q,-.2);U(bx(q-vec3(0,.46,.2),vec3(1.05,.05,.26),.02),5.) U(bx(q-vec3(0,.80,-.10),vec3(1.05,.40,.05),.02)+.02*S(.4,.5,abs(fract(q.x*2.)-.5)),5.) U(bx(vec3(abs(q.x)-1.05,q.y-.55,q.z),vec3(.06,.66,.36),.03),5.)} r=ruedo(p,r,14.,0.);
  return r;}
#endif
#if ESC==18
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  float h=S(-5.,-13.,p.z)*(.6+1.3*fb(vec3(p.x*.2,0,p.z*.16)));U((pasto(p)-h)*.6,2.) U(sierra(p,26.,6.,.7),11.) r=arbol(p,vec3(-5.4,.1,-4.7),1.25,.9,r,0.);r=arbol(p,vec3(8.0,.1,-5.2),1.15,.25,r,0.);r=arbol(p,vec3(-10.2,.6,-8.5),1.2,.6,r,0.);
  for(int i=0;i<13;i++){float f=float(i);float X=-7.6+f*1.25+.4*h2(f),Z=-3.-3.2*h2(f+3.);if(abs(X-2.9)<2.7)Z=-4.4-1.8*h2(f);vec3 q=rz(ry(p-vec3(X,S(-5.,-13.,Z)*.8,Z),(h2(f+1.)-.5)*.8),(h2(f+5.)-.5)*.4);float d;float t=mod(f,3.);if(t<1.){d=min(bx(q-vec3(0,.6,0),vec3(.09,.72,.07),.02),bx(q-vec3(0,.90,0),vec3(.36,.09,.07),.02));d=min(d,to((q-vec3(0,.90,0)).xzy,.22,.035));}else if(t<2.){d=max(bx(q-vec3(0,.4,0),vec3(.34,.55,.09),.02),length(vec2(q.x,max(q.y-.55,0.)))-.34);d=min(d,bx(q-vec3(0,.05,0),vec3(.44,.10,.18),.02));}else d=bx(q-vec3(0,.38,0),vec3(.28,.52,.10),.03)+.2*max(q.y+q.x*.9-.85,0.);U((d-.03*fb(q*6.))*.8,1.)}
  {float x=mod(p.x,.42)-.21;float z=p.z+7.2+.2*sin(p.x*.5);float y=p.y-S(-5.,-13.,-7.2)*.9;U(max(length(vec2(x,z))-.035,y-1.35-.1*sin(p.x*5.)),6.) U(max(length(vec2(y-1.05,z)),0.)-.035,6.) U(max(length(vec2(y-.3,z)),0.)-.035,6.) U(max((abs(x)+abs(z))*.7-.06+.0,abs(y-1.42)-.12),6.)}
  {vec3 q=p-vec3(-1.8,.3,-7.9);float d=bx(q-vec3(0,1.1,0),vec3(1.2,1.3,1.),.04);d=max(d,-bx(q-vec3(0,.8,1.),vec3(.42,1.05,.5),.02));d=min(d,max(bx(q-vec3(0,2.5,0),vec3(1.45,1.0,1.15),.02),(abs(q.x)*.55+q.y-3.1)*.87));U((d-.04*fb(q*3.))*.8,1.) U(min(bx(q-vec3(0,3.55,.9),vec3(.05,.45,.05),.01),bx(q-vec3(0,3.65,.9),vec3(.24,.05,.05),.01)),6.) U(bx(q-vec3(0,.7,.75),vec3(.40,1.0,.04),.01),12.)}
  r=velas(p,vec3(-3.1,.0,-2.6),2.,r);r=velas(p,vec3(5.9,.0,-2.9),5.,r);r=ruedo(p,r,1.,0.);
  return r;}
#endif
#if ESC==19
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(losas(p)*.8,14.) {float z=p.z+6.8;float w=ladr(p,z);float x=mod(p.x-2.9+1.3,2.6)-1.3;float id=floor((p.x-2.9+1.3)/2.6);for(int j=0;j<2;j++){float y=p.y-.5-2.2*float(j);float ar=max(abs(x)-.78,max(-y,y-.72));ar=min(ar,max(length(vec2(x,y-.72))-.78,.72-y));w=max(w,-max(ar,-(z+1.)));U(max(abs(ar)-.07,abs(z)-.16)*.8,14.)}U(w*.8,1.)
   for(int j=0;j<2;j++)for(int i=0;i<3;i++){float s=(float(i)-1.)*.44;float g=h1(vec3(id,float(j),float(i)));if(g<.25)continue;vec3 q=p-vec3((id*2.6+2.9)+s,.72+2.2*float(j)+.0,-6.95-.1*g);q=ry(q,(g-.5)*.9);float d=el(q,vec3(.19,.21,.22));d=sm(d,bx(q-vec3(0,-.16,.08),vec3(.11,.09,.10),.04),.06);d=sM(d,-(length(vec3(abs(q.x)-.075,q.y+.01,q.z-.20))-.055),.02);d=max(d,-(length(q-vec3(0,-.09,.22))-.03));U(d,9.)}}
  for(int i=0;i<3;i++){float X=i==0?-5.6:i==1?-1.7:7.6;vec3 q=ry(p-vec3(X,0,-3.9),i==1?.35:-.2);float d=bx(q-vec3(0,.42,0),vec3(1.15,.44,.46),.03);U(d+.03*S(.44,.5,abs(fract(q.x*1.3)-.5)),1.) vec3 t=i==1?ry(q-vec3(.25,0,.2),.25):q;U(bx(t-vec3(0,.93,0),vec3(1.25,.09,.54),.03),14.) U(min(bx(t-vec3(.1,1.03,0),vec3(.7,.03,.05),.01),bx(t-vec3(.45,1.03,0),vec3(.05,.03,.26),.01)),10.) }
  for(int i=0;i<8;i++){float f=float(i);r=velas(p,vec3(-7.3+f*2.05,i%2==0?.0:.0,-5.7+.5*mod(f,2.)),f,r);} r=cadena(p,-3.7,-4.6,2.4,r);r=cadena(p,5.2,-4.6,2.1,r);{vec3 q=p-vec3(5.2,2.0,-4.6);U(to(q,.45,.035),6.) for(int i=0;i<5;i++){float a=float(i)*1.2566;vec3 k=q-vec3(.45*cos(a),.0,.45*sin(a));C2(k,vec3(0),vec3(0,.16,0),.04,.035,9.) U(el(k-vec3(0,.27,0),vec3(.035,.09,.035)),7.)}} r=ruedo(p,r,14.,0.);
  return r;}
#endif
#if ESC==20
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(losas(p)*.8,14.) for(int l=0;l<2;l++)for(int i=0;i<8;i++){float f=float(i)+float(l)*11.;float X=-12.+float(i)*3.1+(l==0?0.:1.4),Z=l==0?-7.6:-12.5;float w=1.25+.35*h2(f),H=(l==0?2.5:4.4)+1.9*h2(f+2.);vec3 q=p-vec3(X,0,Z);float lim=bx(q-vec3(0,H*.5+1.5,0),vec3(w+.4,H*.5+2.2,1.8),0.);if(lim>1.){U(lim-.5,1.);continue;}
     float d=bx(q-vec3(0,H*.5,0),vec3(w,H*.5,1.2),.03);vec2 g=vec2(mod(q.x+.45,.9)-.45,mod(q.y-.2,1.25)-.62);vec2 gi=vec2(floor((q.x+.45)/.9),floor((q.y-.2)/1.25));float v=max(abs(g.x)-.20,abs(g.y)-.30);bool hay=abs(gi.x*.9)<w-.3&&q.y>.9&&q.y<H-.3&&q.z>0.;if(hay){d=max(d,-max(v,1.05-q.z));float luz=h1(vec3(gi,f));U(max(v,abs(q.z-1.0)-.03),luz>.42?7.:6.) U(max(min(abs(g.x),abs(g.y))-.02,max(v,abs(q.z-1.08)-.03)),5.) U(max(abs(v)-.05,abs(q.z-1.2)-.06),5.)}
     d+=.03*S(.42,.5,abs(fract(q.y*2.2)-.5));U((d-.03*fb(q*3.))*.8,1.) float te=max((abs(q.x)*.75+(q.y-H)-w*.82)*.8,max(H-.05-q.y,abs(q.z)-1.4));te=max(te,-(abs(q.x)*.75+(q.y-H)-w*.82+.16)*.8+0.);U(te+.03*sin(q.x*14.)*.5,6.) U(max(max((abs(q.x)*.75+(q.y-H)-w*.75)*.8,H-.1-q.y),abs(q.z)-1.15),5.)
     if(h2(f+6.)>.3){vec3 c=q-vec3(w*.45,H,-.2);U(bx(c-vec3(0,1.0,0),vec3(.24,1.3,.24),.02)+.02*S(.4,.5,abs(fract(c.y*4.)-.5)),1.) U(bx(c-vec3(0,2.2,0),vec3(.31,.12,.31),.02),14.) U(cil(c-vec3(0,2.3,0),.16,.05),7.)}}
  for(int i=0;i<3;i++){float X=i==0?-5.3:i==1?-1.0:6.9;vec3 q=p-vec3(X,0,-4.4);C2(q,vec3(0),vec3(0,2.6,0),.07,.05,6.) U(cil(q-vec3(0,.15,0),.17,.18),6.) C2(q,vec3(0,2.5,0),vec3(.45,2.75,0),.04,.03,6.) U(bx(q-vec3(.45,2.38,0),vec3(.12,.17,.12),.02),7.) U(bx(q-vec3(.45,2.60,0),vec3(.18,.05,.18),.02),6.) U(bx(q-vec3(.45,2.18,0),vec3(.14,.03,.14),.01),6.)} {vec3 q=p-vec3(-3.3,.0,-3.6);U(max(abs(length(q.xz)-.34-.06*cos((q.y-.45)*3.))-.03,abs(q.y-.45)-.45),5.) U(max(abs(length(q.xz)-.40)-.02,abs(abs(q.y-.45)-.25)-.04),6.)} U(bx(ry(p-vec3(-2.45,.34,-3.9),.3),vec3(.36,.34,.34),.02)+.02*S(.4,.5,abs(fract(p.y*4.)-.5)),5.) r=ruedo(p,r,14.,0.);
  return r;}
#endif
#if ESC==21
#undef U
float mf(float m){return m==16.?6.:m==10.?7.:m==11.?19.:m==2.?10.:m==4.?5.:m;}
#define U(d,m) {float d_=(d);if(d_<r.x)r=vec2(d_,mf(m));}
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  U(losas(p)*.8,14.)
  {vec3 q=p-vec3(2.9,0,0);float l=length(q.xz);float an=atan(q.x,q.z);float d=max(l-2.75,abs(q.y)-.16-.02*fb(p*3.));d=max(d,-max(abs(l-2.15)-.030,-(q.y-.13)));d=max(d,-(abs(sin(an*9.))*l*.11-.012+step(l,2.18)));U(d*.7,abs(l-2.45)<.13&&q.y>.1?16.:14.) U(max(abs(l-2.75)-.05,abs(q.y)-.13),14.)}
  {float z=p.z+6.6;float x=mod(p.x+1.6,3.2)-1.6;float id=floor((p.x+1.6)/3.2);float w=z-.10*fb(p*2.);vec2 b=vec2(mod(p.x+step(.5,fract(p.y*.8))*.7,1.4)-.7,fract(p.y*1.6)-.5);w+=.05*S(.44,.5,abs(b.y))+.05*S(.63,.7,abs(b.x));
    float ar=max(abs(x)-.95,max(-p.y,p.y-2.3));ar=min(ar,max(length(vec2(x,p.y-2.3))-.95,2.3-p.y));w=max(w,-max(ar,-(z+.9)));U(w*.8,14.) U(max(abs(ar)-.11,abs(z)-.16)*.8,16.)
    U(max(abs(abs(x)-1.6)-.24,z-.34),14.) U(max(abs(abs(x)-1.6)-.34,max(z-.46,abs(p.y-.2)-.24)),14.) U(max(abs(abs(x)-1.6)-.34,max(z-.46,abs(p.y-4.)-.2)),16.)
    if(id==-1.||id==1.)U(length(vec3(x,(p.y-.55)*1.1,z+.75))-.72-.16*fb(p*4.),10.)
    vec3 q=vec3(mod(p.x,.8)-.4,p.y,p.z+5.25);float k=floor(p.x/.8);float in_=(h1(vec3(k,2.,5.))-.5)*.28;q.xy=rt(in_)*q.xy;q.x-=.1*sin(k*5.);float h=1.25+.5*h1(vec3(k,7.,1.));if(abs(p.x-2.9)<9.){U(max((abs(q.x)-.060)*.7,max(abs(q.z)-.018,abs(q.y-h*.5)-h*.5)),11.) U(bx(q-vec3(0,h,0),vec3(.19,.03,.035),.01),2.) U(cn(q,vec3(0,h,0),vec3(0,h+.30,0),.024,.022),4.) U(length(q-vec3(0,h+.33,0))-.045,2.)}}
  {vec3 q=p-vec3(-2.7,0,-3.6);q.xz=rt(.5)*q.xz;float d=bx(q-vec3(0,.22,0),vec3(.34,.22,.24),.03);d=sm(d,bx(q-vec3(0,.52,0),vec3(.20,.16,.15),.03),.08);d=sm(d,bx(q-vec3(0,.78,0),vec3(.50,.14,.20),.02),.07);d=sm(d,cn(q,vec3(-.45,.80,0),vec3(-.95,.86,0),.11,.02),.05);U(d,16.)}
  for(int i=0;i<2;i++){float X=i==0?-4.3:5.9;vec3 q=p-vec3(X,0,-3.3);q.x+=.05*sin(p.y*.8);float y=mod(q.y,.34)-.17;vec3 k=vec3(q.x,y,q.z);if(fract(q.y/.68)<.5)k.xz=k.zx;float d=length(vec2(length(k.xy-vec2(0,clamp(k.y,-.07,.07)))-.075,k.z))-.024;U(max(d,1.9-q.y)*.8,16.)}
  
  return r;}
#endif
#if ESC==22
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  {float x=p.x+3.*step(.5,fract(p.z*.55)),b=abs(fract(p.z*1.1)-.5);float d=p.y+.05-.03*fb(p*vec3(.8,0,4.))+.035*S(.44,.5,b)+.03*S(.97,1.,abs(fract(x*.16)-.5)*2.);U(d*.8,5.)}
  {float z=p.z+6.8;float w=ladr(p,z);vec3 q=p-vec3(-1.7,0,-6.8);U(w*.8,p.y<5.?1.:5.) float d=bx(q-vec3(0,1.5,.5),vec3(1.9,1.6,.75),.05);d=min(d,bx(q-vec3(0,4.6,.35),vec3(1.15,2.,.55),.05));float ar=max(abs(q.x)-1.05,q.y-1.15);ar=min(ar,length(vec2(q.x,(q.y-1.15)*1.3))-1.05);d=max(d,-max(ar,-(q.z-.1)));d+=.03*S(.42,.5,abs(fract(q.y*1.8)-.5));U((d-.05*fb(q*3.))*.8,14.) U(bx(q-vec3(0,3.05,.7),vec3(2.1,.13,1.),.03),5.) U(el(q-vec3(.1*sin(q.y*9.),.55,.75),vec3(.62,.75,.28))-.16*fb(q*4.),7.) for(int i=0;i<3;i++){float f=float(i)-1.;C2(q,vec3(-.6,.15+.12*abs(f),.9+.15*f),vec3(.6,.15+.12*abs(f),.9-.15*f),.13,.12,5.)}}
  {float x=mod(p.x+.4,4.6)-2.3;U(bx(vec3(x,p.y-3.,p.z+6.45),vec3(.22,3.2,.3),.03)-.02*fb(p*vec3(9.,1.,9.)),5.) U(bx(vec3(p.x,p.y-4.5,p.z+6.4),vec3(40.,.2,.32),.03)-.02*fb(p*vec3(1.,9.,9.)),5.) C2(vec3(abs(x),p.yz),vec3(.1,3.4,-6.3),vec3(1.1,4.4,-6.3),.11,.11,5.)}
  for(int i=0;i<3;i++){float X=i==0?-6.6:i==1?3.0:7.3;vec3 q=p-vec3(X,2.6,-6.55);float y=-1.1+.25*abs(fract(q.x*1.2+.5)-.5)*2.;U(max(bx(q-vec3(0,.05*sin(q.y*3.),.05*sin(q.x*7.)),vec3(.5,1.15,.02),.01),y-q.y)*.7,abs(abs(q.x)-.41)<.035||abs(length(q.xy-vec2(0,.15))-.18)<.035?10.:13.) C2(q,vec3(-.62,1.18,0),vec3(.62,1.18,0),.045,.045,6.)}
  {vec3 q=p-vec3(5.2,2.3,-6.5);for(int i=0;i<2;i++){vec3 k=rz(q,i==0?.8:-.8);U(max(bx(k-vec3(0,.35,0),vec3(.07,.85,.02),.01),(abs(k.x)+k.y-1.15)*.7),6.) U(bx(k-vec3(0,-.5,0),vec3(.24,.04,.04),.01),10.) C2(k,vec3(0,-.5,0),vec3(0,-.85,0),.035,.04,5.)} U(el(q,vec3(.36,.42,.10)),6.) U(abs(length(q.xy/vec2(.36,.42))-1.)*.35-.035+abs(q.z)*.3,10.) U(length(q-vec3(0,0,.1))-.09,10.)}
  {vec3 q=p-vec3(-5.0,0,-4.3);U(bx(q-vec3(0,.86,0),vec3(1.25,.06,.5),.02),5.) U(bx(vec3(abs(q.x)-1.,q.y-.4,abs(q.z)-.35),vec3(.08,.44,.08),.02),5.) U(bx(q-vec3(0,.42,.95),vec3(1.1,.05,.17),.02),5.) U(bx(vec3(abs(q.x)-.85,q.y-.2,q.z-.95),vec3(.06,.2,.12),.01),5.) C2(q,vec3(.5,.9,.1),vec3(.5,1.14,.1),.09,.10,6.) C2(q,vec3(-.1,.9,.2),vec3(-.1,1.08,.2),.08,.09,5.) r=velas(p,vec3(-5.6,.92,-4.3),2.,r);}
  {vec3 q=p-vec3(6.9,0,-4.9);for(int i=0;i<3;i++){float f=float(i);vec3 k=q-vec3(f<2.?f*.95:.47,f<2.?.42:1.2,0);k=k.yxz;U(max(abs(length(f<2.?k.xz:k.xz)-.37-.05*cos(k.y*3.5))-.03,abs(k.y)-.42),5.) U(max(length(k.xz)-.34,abs(k.y)-.37),5.) U(max(abs(length(k.xz)-.42)-.02,abs(abs(k.y)-.24)-.04),6.)}}
  r=ruedo(p,r,14.,0.);
  return r;}
#endif
#if ESC==23
float espada(vec3 q,float h){float d=max((abs(q.x)-.095+.02*q.y/h)*.7,max(abs(q.z)-.028+.10*abs(q.x),abs(q.y-h*.5)-h*.5));d=min(d,bx(q-vec3(0,h,0),vec3(.30-.05*abs(q.x),.045,.05),.02));d=min(d,cn(q,vec3(0,h,0),vec3(0,h+.42,0),.036,.032));return min(d,length(q-vec3(0,h+.47,0))-.065);}
vec2 esc(vec3 p){vec2 r=vec2(99,1);
  // el risco, el valle con su río de lava y el volcán
  {float bo=.35+1.1*(ns(vec3(p.x*.55,1.,3.))-.5)+.5*(ns(vec3(p.x*1.9,4.,3.))-.5)-.9*S(-2.2,-4.6,p.x)*S(-8.,-5.,p.x);float d=p.y+.03-.16*fb(p*vec3(.7,0,.7))-.07*abs(fb(p*vec3(1.9,0,1.9))-.5);vec3 g=p*vec3(1.1,.35,1.1);float pa=bo-p.z-.45*fb(g*1.7)-.12*max(-p.y,0.);U(max(d,pa)*.6,1.)}
  {float y=-5.2+1.3*fb(p*vec3(.22,0,.22))+.06*max(-p.z-16.,0.);float c=p.x-1.6-2.6*sin(p.z*.21+.6)-.5*sin(p.z*.7);float w=.55+.05*max(-p.z,0.);float u=S(w+.9,w*.8,abs(c));U((p.y-y+1.0*u)*.6,u>.93?7.:2.)}
  {vec3 q=(p-vec3(3.4,-4.,-31.))/1.18;float an=atan(q.x,q.z);float l=length(q.xz);float y=14.2-l*.86-1.1*abs(sin(an*6.+.6*fb(q*.4)))*S(0.,6.,l)+1.1*fb(q*.7);y=min(y,11.4-1.5*S(1.7,.6,abs(q.x+.2)));float v=abs(sin(an*2.5+.45*sin(l*.8)+.3*sin(l*2.1)));U((q.y-y)*.45,v<.085&&l>1.4?7.:1.) U(el(q-vec3(-.2,9.9,0),vec3(2.3,.9,2.3)),7.)}
  U(sierra(p+vec3(0,4.,0),38.,10.,.35),11.)
  for(int i=0;i<13;i++){float f=float(i);float x=-19.+f*3.1+1.4*h2(f);if(abs(x-3.)<4.)continue;vec3 q=p-vec3(x,-5.,-12.-6.*h2(f+2.));q.x+=.18*q.y*sin(f*3.);float an=atan(q.x,q.z);float al=4.6+2.6*h2(f+5.);U(max(length(q.xz)-1.6*(1.-q.y/al)-.22*sin(an*5.+f)*S(al,0.,q.y)-.35*(fb(q*1.3)-.5),q.y-al*.96)*.5,1.)}
  // campo de espadas clavadas
  for(int i=0;i<11;i++){float f=float(i);float x=i<3?-7.6+f*.62:-2.4+(f-3.)*.98;vec3 q=p-vec3(x+.3*h2(f+1.),-.18,2.2+1.5*sin(f*4.3)*.7);if(length(q.xy-vec2(0,.9))>1.7)continue;q=rz(q,(h2(f+7.)-.5)*.62);q=ry(q,(h2(f+3.)-.5)*1.3);U(espada(q,.78+.55*h2(f+9.))*.8,mod(f,4.)==2.?10.:6.)}
  for(int i=0;i<10;i++){float f=float(i);U(roca(p,vec3(-8.+f*1.62,.0,2.5+1.3*h2(f+4.)),vec3(.38,.24,.32)*(.6+.9*h2(f)),f*3.),1.)}
  return r;}
#endif
#if ESC==24
// La gran fragua: fondo de los menús. Lo vivo va a los lados, porque el centro lo tapan las ventanas
vec2 esc(vec3 p){vec2 r=vec2(99,1);float X=p.x-.2;vec3 a=vec3(abs(X),p.yz);
  U(losas(p)*.8,14.)
  {float w=ladr(p,p.z+7.2);U(w*.8,1.)}
  // horno mayor al fondo, con su campana
  {vec3 q=p-vec3(.2,0,-7.0);float d=bx(q-vec3(0,2.,.5),vec3(3.1,2.2,.9),.06);d=min(d,bx(q-vec3(0,6.,.3),vec3(2.1-.16*(q.y-4.),2.4,.8),.06));float ar=max(abs(q.x)-1.75,q.y-1.5);ar=min(ar,length(vec2(q.x,(q.y-1.5)*1.1))-1.75);d=max(d,-max(ar,-(q.z-.1)));d+=.03*S(.42,.5,abs(fract(q.y*1.7)-.5));U((d-.05*fb(q*3.))*.8,14.) U(max(abs(ar-.10)-.13,abs(q.z-1.42)-.10)*.8,10.) U(bx(q-vec3(0,4.15,.7),vec3(3.35,.15,1.15),.03),14.) float fl=9.;for(int i=0;i<7;i++){float f=float(i)-3.;vec3 k=q-vec3(f*.44+.12*sin(q.y*5.+f*2.),.2,.55+.12*sin(f*5.));fl=sm(fl,cn(k,vec3(0,0,0),vec3(.05*f,1.15+.75*h2(f+9.)-.14*abs(f),0),.34,.015),.16);}U((fl-.05*fb(q*6.))*.7,7.)for(int i=0;i<5;i++){float f=float(i)-2.;C2(q,vec3(f*.6-.35,.12,.95),vec3(f*.6+.35,.16+.1*sin(f*4.),.8),.14,.13,5.)}}
  // columnas con vigas
  for(int i=0;i<2;i++){float x=i==0?4.35:8.3;vec3 q=a-vec3(x,0,-5.6+.7*float(i));r=columna(q,vec3(0),.42,6.5,0.,r,14.);}
  // cadenas con armas colgadas
  for(int i=0;i<4;i++){float f=float(i);float x=i<2?-3.3-2.4*f:3.5+2.5*(f-2.);r=cadena(p,x,-3.8+.5*f*.4,2.9+.5*sin(f*3.),r);vec3 q=p-vec3(x,2.75+.5*sin(f*3.),-3.8+.2*f);q=ry(q,.4*sin(f*2.));float h=1.35;float d=max((abs(q.x)-.10)*.7,max(abs(q.z)-.03+.08*abs(q.x),abs(q.y+h*.5+.25)-h*.5+abs(q.x)*.6));d=min(d,bx(q-vec3(0,-.22,0),vec3(.32,.05,.06),.02));U(d*.8,6.) U(cn(q,vec3(0,-.2,0),vec3(0,.16,0),.04,.04),10.)}
  // yunque a la izquierda y barril de temple con espadas a la derecha
  {vec3 q=(p-vec3(-4.9,.0,.6))/1.25;q=ry(q,.35);U((cil(q-vec3(0,.34,0),.52,.36)-.02*sin(atan(q.x,q.z)*16.))*1.,5.) vec3 k=q-vec3(0,1.08,0);float d=bx(k,vec3(.60,.17,.27),.03);d=sm(d,cn(k,vec3(-.5,.02,0),vec3(-1.15,.10,0),.16,.012),.06);d=max(d,k.y-.16);d=sm(d,bx(k-vec3(0,-.28,0),vec3(.26,.20,.18),.04),.1);U(d*.8,6.) C2(q,vec3(.15,1.30,.05),vec3(.9,1.72,.1),.05,.05,5.) U(bx(rz(q-vec3(.12,1.36,.05),.5),vec3(.13,.24,.13),.03),6.) U(el(q-vec3(-.25,1.22,0),vec3(.26,.06,.12)),7.)}
  {vec3 q=p-vec3(5.2,0,.4);float l=length(q.xz);U(max(abs(l-.66-.10*cos((q.y-.6)*2.2))-.05,abs(q.y-.6)-.62)*.9,5.) U(max(l-.60,abs(q.y-.98)-.02),11.) for(int i=0;i<2;i++)U(length(vec2(l-.76,q.y-.3-.62*float(i)))-.045,6.) for(int i=0;i<4;i++){float f=float(i);vec3 k=q-vec3(.34*sin(f*2.1),.5,.30*cos(f*2.1));k=rz(k,.26*sin(f*2.1+.4));float d=max((abs(k.x)-.075)*.7,max(abs(k.z)-.025,abs(k.y-.8)-.8));d=min(d,bx(k-vec3(0,1.6,0),vec3(.25,.04,.05),.02));d=min(d,cn(k,vec3(0,1.6,0),vec3(0,1.98,0),.035,.035));U(d*.8,i==1?10.:6.) U(length(k-vec3(0,2.02,0))-.065,10.)}}
  r=antorcha(p,vec3(-4.1,2.5,-4.9),r);r=antorcha(p,vec3(4.5,2.5,-4.9),r);
  r=velas(p,vec3(-6.9,.05,.5),3.,r);r=velas(p,vec3(7.3,.05,.2),5.,r);
  return r;}
#endif
// lo de atrás se repite en espejo hacia la orilla izquierda, para que no quede vacía
#if ESC==3||ESC==7||ESC==11||ESC==18
#define MZ -6.
#elif ESC==24||ESC==21||ESC==17||ESC==2||ESC==1
#define MZ 99.
#else
#define MZ -99.
#endif
bool esp(vec3 p){return ESC!=23&&p.z>MZ&&p.x<-9.6;}
vec3 dob(vec3 p){if(esp(p))p.x=-19.2-p.x;return p;}
vec2 map(vec3 p){return esc(dob(p));}
float dt(vec3 p,float m){if(m==1.||m==14.||m==11.)return .03*fb(p*7.);if(m==5.)return .012*fb(p*vec3(14,3,14));if(m==2.||m==3.)return .02*fb(p*9.);if(m==4.)return .05*ns(p*9.);if(m==15.||m==12.)return .01*fb(p*6.);if(m==6.||m==10.)return .004*fb(p*16.);if(m==8.)return .02*ns(p*vec3(2.,1.,7.));return 0.;}
vec3 nr(vec3 p,float m,float e){vec2 k=vec2(1,-1)*e;vec3 n=vec3(0);
#define G(v) n+=v*(map(p+v).x+dt(p+v,m));
  G(k.xyy) G(k.yyx) G(k.yxy) G(k.xxx) return normalize(n);}
float som(vec3 o,vec3 d,float mx){float t=.05,s=1.;for(int i=0;i<26;i++){float h=map(o+d*t).x;s=min(s,9.*h/t);t+=clamp(h,.04,.45);if(s<.02||t>mx)break;}return clamp(s,0.,1.);}
// La cámara es la misma para todas: el ruedo cae en el punto donde pisa el rival
void main(){vec3 CP=vec3(0,2,10),f=normalize(vec3(0,.45,.3)-CP),s=normalize(cross(f,vec3(0,1,0))),q=cross(s,f);vec2 u=vec2(gl_FragCoord.x-484.,gl_FragCoord.y-(R_.y-HZ))/349.3;vec3 d=normalize(f+u.x*s+u.y*q),ro=CP;
  float t=3.;vec2 h;bool ok=false;for(int i=0;i<150;i++){h=map(ro+d*t);if(h.x<.0009*t){ok=true;break;}t+=h.x*.9;if(t>46.)break;}
  o0=vec4(0);o1=vec4(0);o2=vec4(0,0,0,1);if(!ok)return;
  vec3 p=ro+d*t;float m=h.y;vec3 n=nr(p,m,.0012*t);float ao=0.,w=1.;for(int i=1;i<6;i++){float z=.05*float(i*i)*.5+.01;ao+=w*(z-map(p+n*z).x);w*=.62;}ao=clamp(1.-2.2*ao,0.,1.);
  vec3 v=-d;bool me=m==6.||m==10.||m==8.||m==12.||m==19.;float sp=me?1.:.10,ex=me?26.:12.;
  bool mi=esp(p);vec3 pr=p;if(mi)pr=dob(p);vec3 l1=L1,l2=L2;if(mi){l1.x=-19.2-l1.x;l2.x=-19.2-l2.x;}vec3 a=l1-p;float da=length(a);a/=da;vec3 b=l2-p;float db=length(b);b/=db;vec3 o=p+n*.02;float s1=som(o,a,da-.35),s2=som(o,b,db-.5),sL=som(o,LM,9.);
  float w1=K.x/(1.+da*da*LW.x)*s1*(max(dot(n,a),0.)+sp*1.6*pow(max(dot(n,normalize(a+v)),0.),ex)),w2=K.y/(1.+db*db*LW.y)*s2*(max(dot(n,b),0.)+sp*1.6*pow(max(dot(n,normalize(b+v)),0.),ex)),mo=K.z*sL*(max(dot(n,LM),0.)+sp*1.8*pow(max(dot(n,normalize(LM+v)),0.),ex));
  float am=(.13+.11*n.y+.05*dot(n,-s))*ao*.8*LW.z+(me?.11*S(-.1,.9,reflect(d,n).y)*ao:0.);float ri=pow(1.-max(dot(n,v),0.),3.)*S(-.2,.6,n.y+.3)*ao;
  o0=vec4((m+.5)/32.,clamp(w1*.5,0.,1.),clamp(w2*.5,0.,1.),1.);o1=vec4(clamp(mo*.5,0.,1.),clamp(am,0.,1.),ri,clamp(t/48.,0.,1.));o2=vec4(fb(p*9.),0.,0.,1.);}