#version 300 es
precision highp float; precision highp int;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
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
mat3 base(vec3 y,vec3 z){y=normalize(y);vec3 x=normalize(cross(y,z));z=cross(x,y);return mat3(x,y,z);}
#define U(d,m) {float d_=(d);if(d_<r.x)r=vec2(d_,m);}
// 1 acero 2 oro 3 hierro negro 4 tela roja 9 cuero 10 brasa 11 hueco 13 pergamino 14 madera 15 gema azul 16 gema verde 17 tinta
vec3 rz(vec3 p,float a){p.xy=rt(a)*p.xy;return p;} vec3 rx(vec3 p,float a){p.yz=rt(a)*p.yz;return p;} vec3 ry(vec3 p,float a){p.xz=rt(a)*p.xz;return p;}
// Íconos de los menús. Se compilan de uno en uno: Q es el número (ver iconos.py)
float esp(vec3 p,float L,float w){float y=p.y,k=min(w,max(L-y,0.)*.8+.004);float d=(abs(p.x)*.05+abs(p.z)*k-k*.05)/length(vec2(k,.05));return max(d,max(-y,y-L))*.8;}
vec2 espada(vec3 p){vec2 r=vec2(9,0);U(esp(p-vec3(0,-.42,0),1.62,.155),1.) U(bx(p-vec3(0,-.45,0),vec3(.40,.07,.09),.03),2.) for(int i=-1;i<2;i+=2)U(length(p-vec3(.42*float(i),-.45,0))-.105,2.) U(cn(p,vec3(0,-.5,0),vec3(0,-.92,0),.07,.065),9.) U(length(p-vec3(0,-1.02,0))-.13,2.) return r;}
#define MN(e) {vec2 q_=(e);if(q_.x<r.x)r=q_;}
vec2 map(vec3 p){vec2 r=vec2(9,0);
#if Q==0
  // arsenal: dos espadas cruzadas sobre un escudo
  {vec3 a=p-vec3(0,.05,-.12);float y=a.y,w=.66*min(1.,pow(max(1.-max(-y+.1,0.)/1.02,0.),.55));float d=max(max(abs(a.x)-w,y-.66-.10*cos(a.x*4.)),abs(a.z+.35*a.x*a.x)-.09);U(d*.7,abs(a.x)-w>-.10||y>.54?2.:4.)}
  {vec3 q=rz(p-vec3(0,-.02,.13),.80);MN(espada(q-vec3(0,-.16,0)))}{vec3 q=rz(p-vec3(0,-.02,.30),-.80);MN(espada(q-vec3(0,-.16,0)))}
#elif Q==1
  // mochila
  p=ry(p,-.32);{vec3 q=p-vec3(0,-.25,0);float d=bx(q,vec3(.74+.07*q.y,.66,.36),.24);U(d,9.)}
  {vec3 q=p-vec3(0,.16,.10);float d=bx(q,vec3(.80,.34,.38),.22);d=max(d,-q.y-.22-.16*cos(q.x*2.1));U(d-.02,9.)}
  U(bx(p-vec3(-.36,-.14,.52),vec3(.085,.44,.05),.03),14.) U(bx(p-vec3(.36,-.14,.52),vec3(.085,.44,.05),.03),14.) for(int i=-1;i<2;i+=2){vec3 q=p-vec3(.36*float(i),-.24,.58);U(max(abs(max(abs(q.x),abs(q.y))-.12)-.035,abs(q.z)-.05),2.)}
  {vec3 q=p-vec3(0,.66,-.05);U(cn(q,vec3(-.78,0,0),vec3(.78,0,0),.20,.20),4.) for(int i=-1;i<2;i+=2)U(abs(q.x-.42*float(i))-.06+max(length(q.yz)-.225,0.)*1.,14.)}
  for(int i=-1;i<2;i+=2)U(el(p-vec3(.82*float(i),-.42,.04),vec3(.20,.32,.26)),9.)
#elif Q==2
  // códice: libro con herrajes y gema
  p=ry(p,.42);p=rx(p,-.16);U(bx(p-vec3(.03,0,0),vec3(.66,.88,.20),.02)+.008*sin(p.z*90.),13.) for(int i=-1;i<2;i+=2)U(bx(p-vec3(0,0,.25*float(i)),vec3(.74,.96,.055),.03),4.) U(cn(vec3(p.x,p.y,p.z*.75),vec3(-.74,-.92,0),vec3(-.74,.92,0),.20,.20)*.8,4.)
  for(int a=-1;a<2;a+=2)for(int b=-1;b<2;b+=2){vec3 q=p-vec3(.58*float(a)+.02,.80*float(b),.30);q.xy*=vec2(a,b);U(max(bx(q,vec3(.20,.20,.045),.02),-(q.x+q.y+.14)*.7),2.)}
  {vec3 q=p-vec3(.03,0,.32);U(max(abs(length(q.xy)-.34)-.06,abs(q.z)-.06),2.) U(el(q,vec3(.25,.25,.16)),15.)} for(int i=-1;i<2;i+=2)U(bx(p-vec3(-.72,.46*float(i),0),vec3(.14,.06,.33),.03),2.) U(bx(p-vec3(.74,0,0),vec3(.07,.13,.31),.03),2.)
#elif Q==3
  // mapa: brújula
  p=rx(p,-.30);{vec3 q=p.xzy;U(max(length(p.xy)-1.,abs(p.z)-.16),3.) U(length(vec2(length(p.xy)-.96,p.z-.12))-.13,2.) U(max(length(p.xy)-.84,abs(p.z-.14)-.05),13.) for(int i=0;i<4;i++){float a=float(i)*1.5708;vec2 c=vec2(sin(a),cos(a))*.70;U(length(p-vec3(c,.19))-.055,14.)}}
  {vec3 q=rz(p-vec3(0,0,.27),.62);float w=.17*(1.-abs(q.y)/.66);U(max(abs(q.x)-w,abs(q.z)+.3*abs(q.x)-.075)*.7,q.y>0.?4.:3.) U(length(q-vec3(0,0,.05))-.11,2.)} U(length(p.xy-vec2(0,1.16))-.09+max(abs(p.z)-.06,0.),2.)
#elif Q==4
  // misiones: pergamino con sello
  p=rz(p,.10);p=ry(p,-.22);{float z=.07*sin(p.y*2.6);U((bx(p-vec3(0,0,z),vec3(.60,.80,.035),.01)),13.) for(int i=-1;i<2;i+=2){vec3 q=p-vec3(0,.84*float(i),.05);U(cn(q,vec3(-.66,0,0),vec3(.66,0,0),.16,.16),13.) U(cn(q,vec3(-.86,0,0),vec3(.86,0,0),.065,.065),14.) for(int a=-1;a<2;a+=2)U(length(q-vec3(.90*float(a),0,0))-.12,2.)}
  for(int i=0;i<3;i++){float f=float(i);U(bx(p-vec3(-.04*f,.44-.22*f,z+.05),vec3(.38-.05*f,.035,.03),.01),17.)}}
  {vec3 q=p-vec3(.24,-.42,.12);float a=atan(q.x,q.y);U(max(length(q.xy)-.27-.03*sin(a*7.),abs(q.z)-.07),4.) U(max(abs(length(q.xy)-.15)-.03,abs(q.z)-.10),4.)}
#elif Q==5
  // portador: yelmo
  p*=1.13;p.y+=.12;p=ry(p,-.50);{vec3 a=vec3(abs(p.x),p.yz);float h=el(p-vec3(0,.10,-.04),vec3(.66,.80,.72));h=sm(h,cn(a,vec3(.30,-.25,.24),vec3(.06,-.84,.48),.32,.12),.18);h=max(h,-.92-p.y+.5*max(-p.z,0.));float vi=max(abs(p.x)-.035-.05*S(.1,-.7,p.y),p.y-.10);float oj=abs(p.y-(.03+.16*a.x))-(.125-.10*a.x);oj=max(oj,a.x-.52);vi=min(vi,oj);vi=max(vi,.1-p.z);bool fi=vi<.06&&vi>-.02;U(max(h,-vi)*.75,fi?2.:1.) U(h+.16,11.)
  U(cn(p,vec3(0,.90,-.30),vec3(0,.30,.66),.06,.06),2.) {vec3 q=p-vec3(0,.92,-.34);float d=max(abs(q.x)-.10-.05*fb(q*8.),max(length(q.yz-vec2(-.16,.05))-.56,-(length(q.yz-vec2(-.34,.16))-.52)));U(d*.7,4.)} for(int i=0;i<4;i++){float f=float(i);U(length(a-vec3(.40,-.20-.13*f,.38))-.035,2.)}}
#elif Q==6
  // guardar: pluma en su tintero
  {vec3 q=p-vec3(-.18,-.62,0);float l=length(q.xz);U(sm(el(q,vec3(.50,.36,.50)),max(l-.24,abs(q.y-.34)-.10),.10),3.) U(max(abs(l-.24)-.05,abs(q.y-.45)-.05),2.) U(max(l-.20,abs(q.y-.43)-.02),17.) U(max(abs(l-.49)-.035,abs(q.y+.02)-.05),2.)}
  {vec3 q=rz(p-vec3(-.10,-.20,.02),-.52);U(cn(q,vec3(0,-.1,0),vec3(0,1.42,0),.035,.015),13.) float y=q.y-.30;float w=.27*pow(max(y*1.35,0.),.5)*pow(max(1.12-y,0.),.55);float d=max(abs(q.x+.04)-w,abs(q.z+.25*q.x*q.x)-.03);d=max(d,-(abs(q.y-.72-.9*abs(q.x))-.018)*step(.02,q.x));U(d*.6,q.y>1.05?4.:13.)}
#elif Q==7
  // opciones: engrane
  p=ry(p,-.30);p=rx(p,-.18);{float l=length(p.xy),a=atan(p.x,p.y);float t=abs(fract(a*8./6.2832+.5)-.5)*2.;float R=.80+.24*S(.62,.40,t);float d=max(l-R,abs(p.z)-.19);d=max(d,.34-l);d=max(d,-max(abs(l-.57)-.10,-(p.z-.12)));U(d*.7,1.) U(max(abs(l-.36)-.06,abs(p.z)-.25),2.) for(int i=0;i<6;i++){float b=float(i)*1.0472;U(length(p-vec3(sin(b)*.57,cos(b)*.57,.13))-.055,2.)}}
#elif Q==8
  // salir: puerta entreabierta con luz
  p*=1.06;p.y-=.04;{float y=p.y-.20;float ar=max(abs(p.x)-.66,max(-p.y-1.,p.y-.20));ar=min(ar,max(length(vec2(p.x,y))-.66,-y));U(max(abs(ar)-.15,abs(p.z)-.24)*.9,3.) U(max(ar,abs(p.z+.12)-.03),10.)
  vec3 q=p-vec3(-.62,0,.10);q=ry(q,.95);q.x-=.62;float b=max(abs(q.x)-.60,max(-q.y-.98,q.y-.20));b=min(b,max(length(vec2(q.x,q.y-.20))-.60,.20-q.y));U((max(b,abs(q.z)-.055)+.02*S(.42,.5,abs(fract(q.x*3.2)-.5)))*.8,14.) for(int i=-1;i<2;i+=2)U(max(b,bx(q-vec3(0,-.20+.48*float(i)-.1,.04),vec3(.60,.06,.06),.01)),3.) U(length(q-vec3(.42,-.16,.10))-.075,2.)}
#elif Q==9
  // sonido: cuerno de guerra
  p=rz(p,-.25);p.x+=.02;{float d=9.;vec3 a=vec3(-.98,.34,0);for(int i=1;i<8;i++){float t=float(i)/7.;vec3 b=vec3(-.98+1.72*t,.34-1.15*sin(t*2.35)*.72+.72*t*t,.20*t);float r0=.065+.34*(t-.142)*t,r1=.065+.36*t*t;d=sm(d,cn(p,a,b,max(r0,.06),r1),.05);a=b;}
  vec3 c=vec3(.74,.48,.20),n=normalize(vec3(.35,.90,.30));float h=dot(p-c,n);float l=length(p-c-n*h);d=max(d,h-.02);U(d*.8,13.) U(length(vec2(l-.40,h))-.085,2.) U(max(l-.36,abs(h+.02)-.03),11.) U(length(p-vec3(-1.0,.34,0))-.10,2.) U(length(vec2(length(p.xy-vec2(-.30,-.34))-.0,p.z))-.26+9.*max(abs(dot(p-vec3(-.30,-.34,.05),normalize(vec3(.75,-.66,0))))-.07,0.),2.)}
#elif Q==10
  // juego: yunque y martillo
  p=ry(p,-.42);p.y+=.10;{vec3 a=p-vec3(0,-.10,0);float d=bx(a,vec3(.58,.17,.30),.03);d=sm(d,cn(a,vec3(-.50,.02,0),vec3(-1.10,.10,0),.17,.012),.06);d=max(d,a.y-.17);d=sm(d,bx(a-vec3(.02,-.32,0),vec3(.24,.24,.18),.04),.12);d=sm(d,bx(a-vec3(.02,-.60,0),vec3(.52,.11,.33),.03),.06);U(d*.8,3.) U(bx(a-vec3(.02,.15,0),vec3(.59,.035,.31),.01),1.)}
  {vec3 q=rz(p-vec3(.10,.44,.06),.62);U(cn(q,vec3(.0,0,0),vec3(1.12,0,0),.065,.075),14.) U(bx(q,vec3(.19,.36,.19),.04),1.) for(int i=-1;i<2;i+=2)U(bx(q-vec3(0,.27*float(i),0),vec3(.215,.05,.215),.02),2.)}
  U(el(p-vec3(-.12,.15,.1),vec3(.20,.10,.18)),10.)
#elif Q==11
  // pantalla: espejo de mano con marco
  p=rz(p,-.42);p=ry(p,-.25);p*=1.06;{vec3 q=p-vec3(0,.28,0);float l=length(q.xy/vec2(.92,1.));U(max(l-.66,abs(q.z)-.07)*.9,3.) U(length(vec2(l-.66,q.z))-.12+.02*sin(atan(q.x,q.y)*16.),2.) U(max(l-.58,abs(q.z-.07)-.03),15.) U(cn(p,vec3(0,-.42,0),vec3(0,-1.14,0),.10,.085),2.) U(length(p-vec3(0,-1.20,0))-.14,2.) U(el(p-vec3(0,-.42,.08),vec3(.17,.12,.10)),16.)}
#elif Q==12
  // controles: cruceta tallada
  p=rx(p,-.34);p=ry(p,-.22);{float d=min(bx(p,vec3(.92,.33,.20),.07),bx(p,vec3(.33,.92,.20),.07));float e=max(abs(d+.09)-.03,-(p.z-.16));U(max(d,-e)*.8,3.) U(d+.075+max(.0,.18-p.z)*.0+max(-(p.z-.02),0.),1.) for(int i=0;i<4;i++){float a=float(i)*1.5708;vec3 q=rz(p,a)-vec3(0,.62,.20);U(max(abs(q.z)-.04,max(abs(q.x)*.8+q.y-.14,-q.y-.10)),2.)} U(el(p-vec3(0,0,.20),vec3(.19,.19,.11)),15.)}
#elif Q==13
  // partida: cofre
  p=ry(p,-.44);p=rx(p,.10);p.y+=.08;{vec3 q=p-vec3(0,-.30,0);U(bx(q,vec3(.86,.38,.50),.04)+.015*S(.42,.5,abs(fract(q.y*3.6)-.5)),14.) vec3 k=p-vec3(0,.10,0);U(max(max(length(k.yz/vec2(.9,1.))-.52,abs(k.x)-.86),-k.y)+.015*S(.42,.5,abs(fract(atan(k.y,k.z)*2.2)-.5)),14.)
  for(int i=0;i<3;i++){float x=(float(i)-1.)*.72;U(bx(q-vec3(x,0,0),vec3(.09,.41,.535),.03),2.) U(max(max(length(k.yz/vec2(.9,1.))-.555,abs(k.x-x)-.09),-k.y),2.)} U(bx(p-vec3(0,.08,.0),vec3(.90,.055,.545),.02),2.) U(bx(p-vec3(0,.02,.55),vec3(.17,.20,.08),.03),2.) U(length(p-vec3(0,.02,.64))-.07,11.)}
#elif Q==14
  // hazañas: corona
  p=rx(p,-.30);p.y+=.28;{float l=length(p.xz),a=atan(p.x,p.z);float t=abs(fract(a*7./6.2832+.5)-.5)*2.;float h=.30+.72*pow(1.-t,1.5);float rr=.74+.14*p.y;U(max(max(abs(l-rr)-.06,p.y-h),-p.y-.24)*.55,2.) U(length(vec2(l-.75,p.y+.16))-.105,2.) U(max(max(l-.68,p.y-.26),-p.y-.1),4.) for(int i=0;i<7;i++){float b=float(i)*6.2832/7.;vec3 c=vec3(sin(b)*.90,1.04,cos(b)*.90);U(length(p-c)-.10,2.) c=vec3(sin(b)*.80,.10,cos(b)*.80);U(el(p-c,vec3(.10,.13,.10)),i%2==0?15.:10.)}}
#elif Q==15
  // mercado: bolsa de monedas
  p=rz(p,.10);{vec3 q=p-vec3(0,-.30,0);float a=atan(p.x,p.z);float d=el(q,vec3(.74,.62,.62));d=sm(d,cn(p,vec3(0,.25,0),vec3(0,.62,0),.22,.34),.22);d=max(d,p.y-.70+.06*sin(a*6.))+.022*sin(a*9.)*S(-.3,.5,p.y);U(d*.8,9.) U(length(vec2(length(p.xz)-.27,p.y-.30))-.07,4.)}
  for(int i=0;i<4;i++){float f=float(i);vec3 q=p-vec3(-.62+.44*f,-.80+.04*sin(f*3.),.56+.10*cos(f*2.));q=rx(q,.5+.5*sin(f*2.));q=rz(q,.5*sin(f*5.));U(max(length(q.xz)-.25,abs(q.y)-.055),2.) U(max(abs(length(q.xz)-.17)-.02,abs(q.y)-.075),14.)} U(length(vec2(p.x-.0,p.y+.22))-.20+4.*max(abs(p.z-.60)-.06,0.),2.)
#endif
  return r;}
float dt(vec3 p,float m){return m==5.?0.:m==3.?.006*fb(p*9.)+.0022*ns(p*60.):.0035*fb(p*14.)+.0015*ns(p*vec3(70,20,70));}
vec3 nr(vec3 p,float m){vec2 k=vec2(1,-1)*.0028;vec3 n=vec3(0);
#define G(v) n+=v*(map(p+v).x+dt(p+v,m));
G(k.xyy)G(k.yyx)G(k.yxy)G(k.xxx) return normalize(n);}
float som(vec3 p,vec3 l){float s=1.,t=.03;for(int i=0;i<26;i++){float d=map(p+l*t).x;s=min(s,9.*d/t);t+=clamp(d,.02,.12);if(s<.01||t>2.)break;}return S(0.,1.,s);}
void main(){vec2 w=(gl_FragCoord.xy/LADO-.5)*2.62;
vec3 ro=vec3(w*.86,4.),d=normalize(vec3(w*1.06,0.)-ro);d=normalize(vec3(w,0)-vec3(w*.80,5.));ro=vec3(w*.80,5.);float t=3.,m=0.;
  for(int i=0;i<170;i++){vec2 h=map(ro+d*t);if(h.x<.0012){m=h.y;break;}t+=h.x*.85;if(t>8.)break;}
  if(m<.5){o0=vec4(0);o1=vec4(0);return;}
  vec3 p=ro+d*t,n=nr(p,m);vec3 L=normalize(vec3(-.45,.85,.62)),F=normalize(vec3(-.95,-.05,.12)),A=normalize(vec3(.95,.05,.05));
  float ao=0.,k=1.;for(int i=1;i<6;i++){float e=.035*float(i);ao+=(e-map(p+n*e).x)*k;k*=.75;}ao=clamp(1.-2.6*ao,0.,1.);
  float di=max(dot(n,L),0.)*som(p+n*.01,L),sp=pow(max(dot(reflect(d,n),L),0.),m==4.||m==9.||m==13.||m==14.?8.:26.)*di;float env=.5+.5*reflect(d,n).y;
  float lu=(m==4.||m==9.||m==13.||m==14.)?.16+.72*di+.1*sp:.07+.50*di+.85*sp+.26*pow(env,2.)+.07*S(.45,.55,env);lu*=.35+.65*ao;
  float rf=pow(max(dot(n,F),0.),1.5)*(.4+.6*ao),ra=pow(max(dot(n,A),0.),1.5)*(.4+.6*ao);float g=0.;
  if(m==15.||m==16.)g=.5+.5*reflect(d,n).y+.8*sp;if(m==10.||m==12.)g=.60+.40*ns(p*9.);
  o0=vec4(m/32.,clamp(lu/1.6,0.,1.),clamp(g/1.3,0.,1.),1.);o1=vec4(rf,ra,ao,clamp((t-3.)/4.,0.,1.));}
