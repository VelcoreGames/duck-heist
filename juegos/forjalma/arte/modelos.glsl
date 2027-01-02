#version 300 es
precision highp float; precision highp int;
uniform vec2 R_; uniform int PZ,TR,ES; uniform vec3 A0,A1,K0,K1,F0,F1,VI,E0,E1,P0,P1; uniform float YAW,ORT,PIT,OX,OY,OX2;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
// Trajes de los rivales: 4 coloso 5 armadura rota 6 brujo. Cabezas: 7 cráneo con astas 8 yelmo de cuernos 9 máscara con halo 10 verdugo 11 vendas 12 sombrero ancho. Espectros: 2 bestia de cuernos 3 sin rostro, con espadas
// PZ pieza: 1 torso 2 capa 3 cuello de piel 4 cabeza 5 piernas 6 hombrera 7 brazo 8 antebrazo 9 puño 10 espectro. TR traje: 0 ligero 1 pesado 2 túnica. ES peinado o corona
// materiales: 1 acero 2 oro 3 capa 4 cuero 5 piel 6 pelo 7 pelaje 8 manto del espectro 9 hueso 10 brasa 12 ropa 15 ojo 16 acero negro 18 gema 19 esmalte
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
// 1 acero 2 oro 3 tela roja 4 cuero 5 piel 6 pelo 7 pelaje 8 manto negro 9 hueso 10 brasa 11 hoja 12 tela azul 13 rayo 14 piedra 15 ojo 16 acero negro 17 hielo 18 gema
float fist(vec3 p){return sm(bx(p,vec3(.046,.052,.040),.022),cn(p,vec3(-.03,.0,.03),vec3(.02,.045,.045),.016,.014),.02)-.004*sin(p.y*120.);}
vec2 pierna(vec3 p,vec3 h,vec3 k,vec3 a,float fx){vec2 r=vec2(9,0);
  U(cn(p,h,k,.086,.058),12.) vec3 f=normalize(vec3(fx,0,1));
  float cu=max(cn(p,mix(h,k,.28)+f*.018,k,.086,.062),-dot(p-mix(h,k,.28),normalize(k-h)));U(cu,abs(dot(p-mix(h,k,.28),normalize(k-h)))<.014?2.:1.)
  vec3 q=p-k-f*.045;U(el(q,vec3(.058,.074,.056)),1.) U(cn(p,k+f*.085+vec3(0,-.035,0),k+f*.10+vec3(0,.085,0),.022,.003),2.) U(cn(p,k+vec3(-.060,0,0),k+vec3(.060,0,0),.030,.030),1.)
  float gr=cn(p,k+vec3(0,-.06,0)+f*.012,a+vec3(0,.06,0)+f*.01,.066,.044);gr=sm(gr,cn(p,k+vec3(0,-.1,0)+f*.05,a+vec3(0,.07,0)+f*.035,.030,.018),.03);U(gr,1.)
  float ty=abs(p.y-(a.y+.12));if(gr<.02&&(ty<.011||abs(p.y-(k.y-.10))<.010))r.y=2.;
  vec3 b=p-a;b.xz=rt(-atan(fx,1.))*b.xz;float bo=sm(el(b-vec3(0,-.005,.07),vec3(.056,.055,.155)),el(b-vec3(0,.02,0),vec3(.058,.07,.065)),.04);bo=max(bo,-(p.y-.0));U(bo-.003*sin(b.z*85.),1.) return r;}
vec2 hombrera(vec3 p,float s){vec2 r=vec2(9,0);p.x*=s;p-=vec3(.235,1.475,0);p.xy=rt(-.42)*p.xy;
  for(int i=3;i>=0;i--){float f=float(i);vec3 q=p-vec3(.018+f*.040,-.012-f*.047,0);float d=el(q,vec3(.128-f*.013,.088-f*.005,.128-f*.011)+.0*q);float c=-.018-q.y-.22*max(q.x,0.)+.10*abs(q.z);d=max(abs(d)-.007,c);U(d,abs(c+.010)<.012?2.:19.)}
  vec3 c=p-vec3(-.03,.085,0);U(max(el(p-vec3(-.07,.10,0),vec3(.020,.085,.115)),-(p.y-.06)),19.) if(abs(el(p-vec3(-.07,.10,0),vec3(.020,.085,.115)))<.012&&length((p-vec3(-.07,.10,0)).yz/vec2(.085,.115))>.86)r.y=2.; return r;}
vec2 cabeza(vec3 p){vec2 r=vec2(9,0);p-=vec3(0,1.665,.02);p.yz=rt(.06)*p.yz;vec3 a=vec3(abs(p.x),p.yz);
  float d=el(p-vec3(0,.032,-.012),vec3(.078,.098,.097));d=sm(d,el(p-vec3(0,-.045,.022),vec3(.058,.066,.066)),.05);d=sm(d,cn(a,vec3(.0,-.096,.066),vec3(.050,-.052,.0),.019,.019),.035);
  d=sm(d,el(a-vec3(.044,-.020,.052),vec3(.022,.017,.024)),.03);d=sm(d,cn(a,vec3(.010,.026,.082),vec3(.052,.030,.062),.012,.011),.018);
  d=sm(d,cn(p,vec3(0,.018,.086),vec3(0,-.024,.108),.009,.0125),.014);d=sm(d,el(a-vec3(.011,-.027,.092),vec3(.009,.007,.011)),.008);
  d=sM(d,-el(a-vec3(.030,.006,.088),vec3(.017,.010,.016)),.012);d=sm(d,el(p-vec3(0,-.058,.084),vec3(.021,.0065,.010)),.006);d=sM(d,-el(p-vec3(0,-.0535,.096),vec3(.022,.0022,.014)),.003);d=sm(d,el(p-vec3(0,-.070,.082),vec3(.017,.0065,.010)),.006);
  U(d,5.) U(cn(p,vec3(0,-.06,-.02),vec3(0,-.17,-.03),.052,.060),5.) U(el(a-vec3(.080,.0,-.005),vec3(.012,.026,.017)),5.)
  U(length(a-vec3(.029,.007,.070))-.0155,15.) U(cn(a,vec3(.012,.026,.099),vec3(.050,.034,.078),.0050,.0035),6.)

  if(ES>=7){vec3 b=a;float q_=PZ==12?.55:1.;
   if(ES==7){float d=sm(el(p-vec3(0,.055,-.012),vec3(.118,.118,.128)),cn(p,vec3(0,.0,.06),vec3(0,-.115,.205),.074,.040),.06);d=sm(d,cn(a,vec3(.035,.055,.105),vec3(.100,.035,.065),.022,.016),.03);d=sM(d,-el(a-vec3(.060,.002,.125),vec3(.032,.027,.060)),.014);d=sM(d,-el(a-vec3(.016,-.098,.240),vec3(.010,.022,.030)),.008);d+=.006*S(.006,.0,abs(p.x))*S(.02,.06,p.y);d=max(d,-(.008-abs(p.y+.128+.12*(p.z-.15)))-step(p.z,.10));U(d*.85,9.) U(length(a-vec3(.056,.004,.098))-.019,15.)
    for(int i=0;i<2;i++){float f=float(i);U(cn(p,vec3(0,-.09-.05*f,-.06),vec3(.03-.06*f,-.28-.03*f,-.13),.075,.012),7.)}
    U(cn(b,vec3(.085,.120,-.02),vec3(.190,.120+.13*q_,-.06),.024,.018)+.002*sin(p.y*90.),9.) U(cn(b,vec3(.190,.12+.13*q_,-.06),vec3(.215,.12+.33*q_,-.01),.018,.003),9.) U(cn(b,vec3(.150,.12+.08*q_,-.045),vec3(.275,.12+.17*q_,.03),.016,.002),9.) U(cn(b,vec3(.200,.12+.22*q_,-.04),vec3(.30,.12+.29*q_,-.05),.013,.002),9.)}
   if(ES==8){float d=el(p-vec3(0,.030,-.012),vec3(.120,.142,.138));d=sm(d,cn(p,vec3(0,.10,.108),vec3(0,-.125,.130),.030,.022),.05);d=max(d,-.135-p.y);float ra=max(abs(p.y-.014+.25*a.x)-.013,.04-p.z);d=max(d,-ra);bool tr=abs(ra)<.010&&p.z>.04||abs(p.y+.115)<.014;U(d*.9,tr?2.:16.) U(el(p-vec3(0,.012,.070),vec3(.080,.030,.030)),15.)
    U(bx(a-vec3(.034,-.066,.122),vec3(.006,.028,.02),.003),2.) U(cn(b,vec3(.100,.065,-.01),vec3(.215,.085,-.01),.042,.034),9.) U(cn(b,vec3(.215,.085,-.01),vec3(.285,.085+.15*q_,.03),.034,.018)+.002*sin(p.y*110.),9.) U(cn(b,vec3(.285,.085+.15*q_,.03),vec3(.245,.085+.28*q_,.085),.018,.002),9.) U(to((b-vec3(.13,.07,-.01)).yxz,.042,.010),2.)}
   if(ES==9){float c=el(p-vec3(0,.035,-.025),vec3(.120,.150,.150));c=sm(c,cn(p,vec3(0,.13,-.08),vec3(0,.10,-.22),.05,.008),.06);c=max(c,-el(p-vec3(0,.005,.13),vec3(.098,.128,.150)));c=sm(c,el(p-vec3(0,-.145,-.03),vec3(.150,.060,.125)),.05);c+=.004*sin(atan(p.x,p.y)*9.+p.z*30.);U(c*.8,12.)
    {vec3 p0=p,a0=a;vec3 p=p0-vec3(0,0,.030),a=a0-vec3(0,0,.030);
    float m=el(p-vec3(0,-.004,.052),vec3(.080,.112,.074));m=sm(m,cn(p,vec3(0,.02,.118),vec3(0,-.03,.126),.008,.010),.02);m=sM(m,-el(a-vec3(.032,.010,.116),vec3(.021,.0075,.030)),.006);m=sM(m,-el(p-vec3(0,-.062,.118),vec3(.020,.0035,.02)),.004);m=max(m,-bx(p-vec3(.040+.02*sin(p.y*40.),.065,.10),vec3(.0022,.05,.05),.001));U(m,9.) U(el(a-vec3(.032,.010,.098),vec3(.022,.012,.012)),15.)}
    vec3 k=p-vec3(0,.060,-.115);float R=length(k.xy),an=atan(k.x,k.y),z=.014*S(.5,.9,cos(an*12.));U(max(abs(R-.205*mix(.8,1.,q_))-.012,abs(k.z)-.007),2.) U(max(max(R-.265*mix(.8,1.,q_)-.03*cos(an*6.),.19-R),max(abs(k.z)-.005,(.72-cos(an*12.))*.03)),2.)}
   if(ES==10){float c=sm(el(p-vec3(0,.025,-.008),vec3(.108,.138,.120)),cn(p,vec3(0,.10,-.03),vec3(.045,.10+.25*q_,-.13),.082,.008),.08);c=sm(c,el(p-vec3(0,-.150,.0),vec3(.155,.066,.130)),.06);c=sm(c,cn(p,vec3(0,.03,.105),vec3(0,-.03,.122),.012,.016),.03);c+=.005*sin(atan(p.x,p.z)*11.+p.y*26.);c=sM(c,-el(a-vec3(.036,.014,.116),vec3(.019,.015,.035)),.006);U(c*.8,12.) U(length(a-vec3(.035,.014,.086))-.019,15.) U(to(p-vec3(0,-.115,.0),.096,.013)-.003*sin(atan(p.x,p.z)*26.),4.) U(cn(p,vec3(.03,-.12,.095),vec3(.045,-.25,.115),.011,.008),4.)}
   if(ES==11){float d=sm(el(p-vec3(0,.030,-.012),vec3(.098,.116,.114)),el(p-vec3(0,-.050,.030),vec3(.070,.076,.078)),.05);float v=p.y+.35*p.x*sign(p.z)+.05*sin(p.x*20.);d-=.006*abs(sin(v*58.));d=sM(d,-el(p-vec3(-.032,.010,.112),vec3(.026,.014,.030)),.006);d=sM(d,-el(p-vec3(.01,-.060,.110),vec3(.030,.006,.02)),.004);U(d*.8,9.) U(length(p-vec3(-.031,.008,.088))-.017,15.) U(cn(p,vec3(.06,-.02,-.10),vec3(.15,-.14,-.20),.012,.018),9.) U(cn(p,vec3(.02,-.05,-.11),vec3(.03,-.24,-.22),.012,.016),9.) for(int i=0;i<5;i++){float f=float(i)-2.;U(cn(p,vec3(f*.022,.12,-.03),vec3(f*.060,.16+.05*q_-.02*abs(f),-.09),.024,.003),6.)}}
   if(ES==12){U(el(p-vec3(0,-.045,-.050),vec3(.074,.105,.060))-.003*sin(p.x*190.),6.) U(sm(el(p-vec3(0,-.080,.022),vec3(.080,.058,.096)),el(p-vec3(0,-.140,-.01),vec3(.125,.050,.105)),.04)+.004*sin(atan(p.x,p.z)*12.+p.y*50.),3.)
    vec3 k=p-vec3(0,.072,-.012);k.yz=rt(-.13)*k.yz;float R=length(k.xz);float y=k.y+.55*R*R-.02*sin(atan(k.x,k.z)*3.+1.);U(max(R-.265-.012*sin(atan(k.x,k.z)*7.),abs(y)-.008)*.7,abs(R-.262)<.014?2.:4.) float c=sm(cn(k,vec3(0,.01,0),vec3(.012,.07+.11*q_,-.04),.098,.055),9.,.01);U(c*.9,abs(k.y-.045)<.013?3.:4.) U(cn(k,vec3(.09,.05,-.02),vec3(.20,.06+.14*q_,-.15),.012,.022)-.004*sin(k.x*150.),7.)}
  } else
{  if(ES==0||ES==2||ES==3||ES==6)U(el(p-vec3(0,-.045,-.050),vec3(.070,.105,.058))-.003*sin(p.x*190.),6.)
  if(ES==6){  float h=el(p-vec3(0,.055,-.030),vec3(.092,.100,.102));h=max(h,-(p.y-(.030+.42*max(p.z,0.)+ -.10*S(.0,-.06,p.z)*1.2)));
  for(int i=0;i<15;i++){float f=float(i),t=f*2.39996,q=sqrt((f+.5)/15.);vec3 n=normalize(vec3(sin(t)*q*1.15,1.15-q*.95,cos(t)*q*.8-.42));vec3 b=vec3(0,.05,-.03)+n*.070;float l=.10+.085*h1(vec3(f,3.,1.));vec3 e=b+normalize(n+vec3(.0,.12,-1.05))*l;h=sm(h,cn(p,b,e,.036,.003),.022);}
  for(int i=0;i<5;i++){float f=float(i)-2.;h=sm(h,cn(p,vec3(f*.026,.105,.055),vec3(f*.034+.012,.045+.014*abs(f),.100-.010*abs(f)),.018,.003),.012);}
  for(int i=0;i<5;i++){float f=float(i)-2.;h=sm(h,cn(p,vec3(f*.032,.0,-.095),vec3(f*.045+.02,-.10-.02*sin(f*3.),-.150),.030,.004),.02);}
  h-=.0020*sin(atan(p.x,p.z+.03)*34.+p.y*40.);U(h*.8,6.)
  vec3 q=p-vec3(0,.060,-.018);q.yz=rt(-.16)*q.yz;U(max(abs(length(q.xz/vec2(.96,1.04))-.094)-.006,abs(q.y)-.011)*.9,2.) vec3 g=p-vec3(0,.077,.084);U((abs(g.x)*1.2+abs(g.y)*.8+abs(g.z)*1.)*.6-.012,18.) 
}
  else {
  float h=el(p-vec3(0,.055,-.030),vec3(.090,.098,.102));h=max(h,-(p.y-(.030+.42*max(p.z,0.)+ -.12*S(.0,-.06,p.z)*1.2)));
  if(ES==0){for(int i=0;i<13;i++){float f=float(i),t=f*2.39996,q=sqrt((f+.5)/13.);vec3 n=normalize(vec3(sin(t)*q*1.1,1.1-q*.9,cos(t)*q*.9-.15));vec3 b=vec3(0,.05,-.03)+n*.072;h=sm(h,cn(p,b,b+normalize(n+vec3(.3*sin(f),.1,-.5))*(.045+.03*h1(vec3(f,1.,4.))),.032,.006),.02);}
    for(int i=0;i<4;i++){float f=float(i)-1.5;h=sm(h,cn(p,vec3(f*.03,.110,.05),vec3(f*.036+.012,.050+.01*f*f,.096-.008*f*f),.019,.004),.014);}}
  if(ES==1){h=sm(h,el(p-vec3(0,.085,.0),vec3(.086,.060,.095)),.03);vec3 b=vec3(abs(p.x),p.yz);
    for(int i=0;i<5;i++){float f=float(i);h=sm(h,cn(b,vec3(.030+f*.014,.100-f*.012,.045-f*.034),vec3(.088-f*.006,-.02,.030-f*.030),.026,.022),.02);h=sm(h,cn(b,vec3(.088-f*.006,-.02,.030-f*.030),vec3(.098-f*.012+.01*sin(f*4.),-.20-.03*sin(f*3.),.020-f*.032),.022,.006),.02);}
    h=sm(h,cn(p,vec3(0,.03,-.085),vec3(0,-.24,-.11),.072,.030),.03);}
  if(ES==2){for(int i=0;i<15;i++){float f=float(i),t=f*2.39996,q=sqrt((f+.5)/15.);vec3 n=normalize(vec3(sin(t)*q*1.2,1.05-q*.95,cos(t)*q*.9-.25));vec3 b=vec3(0,.05,-.03)+n*.070;h=sm(h,cn(p,b,b+normalize(n+vec3(.7*sin(f*3.),-.1+.5*h1(vec3(f)),-.4))*(.06+.06*h1(vec3(f,3.,2.))),.034,.003),.02);}
    for(int i=0;i<4;i++){float f=float(i)-1.5;h=sm(h,cn(p,vec3(f*.03,.100,.055),vec3(f*.042-.02,.030+.012*f*f,.098-.010*f*f),.018,.003),.012);}
    vec3 q=p-vec3(0,.055,-.018);q.yz=rt(-.14)*q.yz;U(max(abs(length(q.xz/vec2(.97,1.05))-.098)-.006,abs(q.y)-.016)*.9,3.)
    for(int i=0;i<2;i++){float f=float(i);U(cn(p,vec3(.02*f,.05,-.118),vec3(.05+.06*f,-.02-.10*f,-.20-.02*f),.014,.006),3.) U(cn(p,vec3(.05+.06*f,-.02-.10*f,-.20-.02*f),vec3(.02+.09*f,-.06-.12*f,-.28),.007,.012),3.)}}
  if(ES==3){h=sm(h,el(p-vec3(0,.075,-.01),vec3(.088,.072,.096)),.03);for(int i=0;i<4;i++){float f=float(i)-1.5;h=sm(h,cn(p,vec3(f*.03,.115,.045),vec3(f*.050+.012,.035+.006*f*f,.092-.012*f*f),.018,.003),.012);}
    U(to((p-vec3(0,.115,-.105)).xzy,.024,.012),2.)
    for(int i=0;i<6;i++){float f=float(i)-2.5;vec3 m=vec3(f*.018,.10-.01*abs(f),-.205-.01*sin(f*5.));h=sm(h,cn(p,vec3(f*.006,.118,-.11),m,.022,.030),.02);h=sm(h,cn(p,m,vec3(f*.034,-.10-.035*sin(f*2.+1.),-.25),.030,.003),.02);}}
  if(ES!=4&&ES!=5){h-=.0020*sin(atan(p.x,p.z+.03)*34.+p.y*40.);U(h*.8,6.)}
  if(ES==4){float c=el(p-vec3(0,.040,-.012),vec3(.108,.128,.128));float cara=max(max(abs(p.x)-.058+.15*max(p.y,0.),-p.z+.02),max(p.y-.040,-.2-p.y));c=max(c,-cara);c=max(c,-.115-p.y+.25*max(-p.z,0.));bool fi=abs(cara)<.012&&p.z>0.;U(c*.9,fi?2.:1.)
    U(max(cn(p,vec3(0,.045,.118),vec3(0,.10,.100),.012,.016),0.)+0.,2.) U(bx(vec3(abs(p.x),p.yz)-vec3(.108,.02,.0),vec3(.010,.030,.030),.008),2.)
    U(cn(vec3(abs(p.x),p.yz),vec3(.10,.05,-.02),vec3(.155,.17,-.07),.020,.002),2.)
    vec3 q=p-vec3(0,.10,-.02);float an=atan(q.y,-q.z);float rr=length(q.yz);float w=el(q-vec3(0,.06,-.05),vec3(.022,.090,.155));w=sm(w,cn(p,vec3(0,.16,-.16),vec3(0,.00,-.27),.045,.006),.04);w-=.006*sin(an*26.);U(w*.7,6.)}
  if(ES==5){float c=el(p-vec3(0,.035,-.025),vec3(.118,.150,.150));c=sm(c,cn(p,vec3(0,.13,-.08),vec3(0,.10,-.22),.05,.008),.06);c=max(c,-el(p-vec3(0,.005,.10),vec3(.072,.115,.13)));c=sm(c,el(p-vec3(0,-.145,-.03),vec3(.150,.060,.125)),.05);c+=.004*sin(atan(p.x,p.y)*9.+p.z*30.);U(c*.8,abs(el(p-vec3(0,.005,.10),vec3(.072,.115,.13)))<.007?2.:12.)}
  }
}
  return r;}
float capaZ(vec3 p){float t=clamp((1.50-p.y)/1.35,0.,1.);return -.14-.10*t-(.34+.75*VI.y)*t*t+.030*sin(p.x*26.+t*3.)*S(.05,.5,t)+.045*sin(p.x*9.-t*7.+VI.x)*t+(.05+.06*abs(VI.y))*sin(t*6.+p.x*2.-VI.x)*t;}
vec2 torso(vec3 p){vec2 r=vec2(9,0);
  if(TR==0){  // torso
  float t=sm(el(p-vec3(0,1.33,.0),vec3(.195,.20,.135)),el(p-vec3(0,1.12,.005),vec3(.145,.17,.108)),.10);U(t,12.)
  vec3 a=vec3(abs(p.x),p.yz);float pe=sm(el(p-vec3(0,1.345,.012),vec3(.205,.185,.150)),el(a-vec3(.085,1.37,.085),vec3(.10,.095,.075)),.05);pe=sm(pe,cn(p,vec3(0,1.44,.13),vec3(0,1.20,.158),.012,.012),.03);
  float cu=p.y-(1.455-.35*max(0.,.1-a.x)*1.),ba=1.20+.25*a.x-p.y;pe=max(pe,max(cu-.06,ba));U(pe,ba>-.016?2.:19.)
  if(pe<.01&&p.z>0.&&abs(a.x-.115-.25*(p.y-1.3))<.007&&p.y<1.42)r.y=2.;
  for(int i=0;i<3;i++){float f=float(i);float l=el(p-vec3(0,1.175-f*.052,.006),vec3(.165-f*.004+.004*f*f,.075,.128));l=max(l,abs(p.y-(1.172-f*.052)+.12*a.x)-.030);U(l,abs(p.y-(1.172-f*.052)+.12*a.x+.024)<.006?2.:19.)}
  U(max(length(p.xz/vec2(1.28,1.))-.128,abs(p.y-1.005)-.026)*.8,4.) U(bx(p-vec3(0,1.005,.132),vec3(.038,.034,.012),.008),2.) U(length(p-vec3(0,1.005,.145))-.017,18.)
  U(bx(p-vec3(.15,.955,.07),vec3(.036,.05,.03),.014),4.) U(bx(p-vec3(-.155,.955,-.03),vec3(.03,.045,.034),.014),4.)
  // faldon y escarcelas
  
  {float y=clamp((1.0-p.y)/.42,0.,1.),an=atan(p.x,p.z);float R=.135+.13*y;float d=(length(p.xz/vec2(1.15,1.))-R+.012*sin(an*14.)*y+.006*sin(an*31.))*.7;d=max(abs(d)-.006,max(p.y-1.0,.60-p.y+.05*sin(an*5.)+.03*sin(an*13.)));float ab=.055+.10*y-a.x;d=max(d,p.z>0.?ab*.8:-9.);U(d,.625-p.y+.05*sin(an*5.)+.03*sin(an*13.)>-.012?2.:12.)}
  {float y=(1.0-p.y);vec3 q=p-vec3(0,0,.155+.22*y+.02*sin(y*12.));float d=max(bx(q-vec3(0,.77,0),vec3(.062,.24,.006),.004),(.56-p.y+a.x*.9)*.7);U(d*.8,abs(a.x-.052)<.006||.58-p.y+a.x*.9>-.0?2.:3.)}
  for(int i=0;i<3;i++){float f=float(i);vec3 q=a-vec3(.165+f*.014,.925-f*.07,.045);q.xy=rt(-.22)*q.xy;U(max(el(q,vec3(.055,.075,.115)),-q.y-.040),q.y<-.030?2.:19.)}
}
  if(TR==1){p.x/=1.10;  // torso
  float t=sm(el(p-vec3(0,1.33,.0),vec3(.195,.20,.135)),el(p-vec3(0,1.12,.005),vec3(.145,.17,.108)),.10);U(t,12.)
  vec3 a=vec3(abs(p.x),p.yz);float pe=sm(el(p-vec3(0,1.345,.012),vec3(.205,.185,.150)),el(a-vec3(.085,1.37,.085),vec3(.10,.095,.075)),.05);pe=sm(pe,cn(p,vec3(0,1.44,.13),vec3(0,1.20,.158),.012,.012),.03);
  float cu=p.y-(1.455-.35*max(0.,.1-a.x)*1.),ba=1.20+.25*a.x-p.y;pe=max(pe,max(cu-.06,ba));U(pe,ba>-.016?2.:1.)
  if(pe<.01&&p.z>0.&&abs(a.x-.115-.25*(p.y-1.3))<.007&&p.y<1.42)r.y=2.;
  for(int i=0;i<3;i++){float f=float(i);float l=el(p-vec3(0,1.175-f*.052,.006),vec3(.165-f*.004+.004*f*f,.075,.128));l=max(l,abs(p.y-(1.172-f*.052)+.12*a.x)-.030);U(l,abs(p.y-(1.172-f*.052)+.12*a.x+.024)<.006?2.:1.)}
  U(max(length(p.xz/vec2(1.28,1.))-.128,abs(p.y-1.005)-.026)*.8,4.) U(bx(p-vec3(0,1.005,.132),vec3(.038,.034,.012),.008),2.) U(length(p-vec3(0,1.005,.145))-.017,18.)
  U(bx(p-vec3(.15,.955,.07),vec3(.036,.05,.03),.014),4.) U(bx(p-vec3(-.155,.955,-.03),vec3(.03,.045,.034),.014),4.)
  // faldon y escarcelas
  
  {float y=clamp((1.0-p.y)/.42,0.,1.),an=atan(p.x,p.z);float R=.135+.13*y;float d=(length(p.xz/vec2(1.15,1.))-R+.012*sin(an*14.)*y+.006*sin(an*31.))*.7;d=max(abs(d)-.006,max(p.y-1.0,.60-p.y+.05*sin(an*5.)+.03*sin(an*13.)));float ab=.055+.10*y-a.x;d=max(d,p.z>0.?ab*.8:-9.);U(d,.625-p.y+.05*sin(an*5.)+.03*sin(an*13.)>-.012?2.:12.)}
  {float y=(1.0-p.y);vec3 q=p-vec3(0,0,.155+.22*y+.02*sin(y*12.));float d=max(bx(q-vec3(0,.77,0),vec3(.062,.24,.006),.004),(.56-p.y+a.x*.9)*.7);U(d*.8,abs(a.x-.052)<.006||.58-p.y+a.x*.9>-.0?2.:12.)}
  for(int i=0;i<3;i++){float f=float(i);vec3 q=a-vec3(.165+f*.014,.925-f*.07,.045);q.xy=rt(-.22)*q.xy;U(max(el(q,vec3(.055,.075,.115)),-q.y-.040),q.y<-.030?2.:1.)}
 U(to(p-vec3(0,1.50,.0),.095,.030),1.) U(to(p-vec3(0,1.535,.0),.092,.008),2.) U(bx(p-vec3(0,1.34,.165),vec3(.026,.060,.012),.01),2.) U(length(p-vec3(0,1.345,.178))-.020,18.)}
  if(TR==2){vec3 a=vec3(abs(p.x),p.yz);float t=sm(el(p-vec3(0,1.33,.0),vec3(.205,.21,.145)),el(p-vec3(0,1.12,.005),vec3(.158,.19,.122)),.10);t-=.006*sin((p.x*1.2-p.y*.8)*60.)*S(1.0,1.2,p.y);float so=abs(p.x*.9*sign(p.z)+(p.y-1.28)*.75);U(t,p.z>0.&&so<.016?2.:p.z>0.&&p.x*.9+(p.y-1.28)*.75>0.&&p.y>1.24?3.:12.)
   float y=clamp((1.05-p.y)/.80,0.,1.),an=atan(p.x,p.z);float R=.140+.17*y;float d=(length(p.xz/vec2(1.12,1.))-R+.020*sin(an*9.+y*2.)*y+.007*sin(an*23.))*.65;float bo=.24+.05*sin(an*3.)+.02*sin(an*11.);d=max(abs(d)-.007,max(p.y-1.05,bo-p.y));d=max(d,p.z>0.?(.012+.10*y-abs(p.x-.03))*.8:-9.);U(d,bo+.030-p.y>0.?2.:12.)
   U(max(length(p.xz/vec2(1.26,1.))-.140,abs(p.y-1.04)-.045)*.8-.004*sin(p.y*120.),3.) U(bx(p-vec3(.07,.90,.155),vec3(.030,.13,.008),.006),3.) U(bx(p-vec3(0,1.04,.146),vec3(.030,.030,.010),.006),2.) U(length(p-vec3(0,1.04,.160))-.015,18.)
   U(to(p-vec3(0,1.51,.01),.085,.030),12.) }
  if(TR==4){vec3 a=vec3(abs(p.x),p.yz);  // coloso: un muro de hierro negro
  float t=sm(el(p-vec3(0,1.32,-.01),vec3(.285,.24,.200)),el(p-vec3(0,1.04,.025),vec3(.235,.21,.190)),.12);U(t,12.)
  float pe=sm(el(p-vec3(0,1.37,.015),vec3(.292,.205,.215)),el(a-vec3(.110,1.38,.105),vec3(.135,.110,.105)),.06);float ba=1.225+.16*a.x-p.y;pe=max(pe,ba);U(pe,ba>-.020?2.:abs(a.x-.02-.9*(p.y-1.28))<.010&&p.z>0.?2.:16.)
  for(int i=0;i<4;i++){float f=float(i),y=1.195-f*.062;float l=el(p-vec3(0,y,.020),vec3(.252-.004*f,.095,.205));l=max(l,abs(p.y-y+.05*a.x)-.036);U(l,abs(p.y-y+.05*a.x+.028)<.007?2.:16.)}
  for(int i=0;i<4;i++){float f=float(i);vec3 q=a-vec3(.055+.062*f,1.475-.014*f*f,.155-.030*f);U(cn(q,vec3(0),vec3(.008+.012*f,.060,.055),.018,.002),9.)}
  U(max(length(p.xz/vec2(1.22,1.))-.205,abs(p.y-.955)-.042)*.8,4.) {vec3 q=p-vec3(0,.960,.215);float k=sm(el(q,vec3(.060,.058,.040)),el(q-vec3(0,-.045,.006),vec3(.034,.030,.030)),.02);k=sM(k,-el(vec3(abs(q.x),q.yz)-vec3(.022,.004,.040),vec3(.014,.013,.022)),.006);U(k,9.)}
  {float y=clamp((.95-p.y)/.45,0.,1.),an=atan(p.x,p.z);float R=.200+.09*y;float d=(length(p.xz/vec2(1.16,1.))-R+.016*sin(an*12.)*y)*.7;float bo=.50+.05*sin(an*5.)+.03*sin(an*17.);d=max(abs(d)-.007,max(p.y-.95,bo-p.y));U(d,bo+.03-p.y>0.?2.:12.)}
  for(int i=0;i<3;i++){float f=float(i);vec3 q=a-vec3(.225+f*.020,.885-f*.085,.05);q.xy=rt(-.20)*q.xy;U(max(el(q,vec3(.070,.090,.150)),-q.y-.050),q.y<-.038?2.:16.)}
  {vec3 q=p-vec3(0,1.18,0);q.xy=rt(.62)*q.xy;float an=atan(q.x,q.z);float d=max(abs(length(q.xz/vec2(1.08,.90))-.262)-.014,abs(q.y)-.018-.008*sin(an*44.));if(p.z>0.)U(d*.7,1.)}}
  if(TR==5){vec3 a=vec3(abs(p.x),p.yz);  // armadura rota: costillas y media coraza
  float t=sm(el(p-vec3(0,1.33,-.01),vec3(.158,.185,.105)),el(p-vec3(0,1.09,.0),vec3(.098,.16,.080)),.09);U(t,16.)
  for(int i=0;i<5;i++){float f=float(i),y=1.425-f*.062;vec3 q=p-vec3(0,y-.30*a.x*a.x*8.*(.4+.1*f)*.5,.004);float R=.170-.011*f;float d=max(abs(length(q.xz/vec2(1.,.72))-R)-.011,abs(q.y)-.013);U(d*.75,9.)} U(cn(p,vec3(0,1.46,.118),vec3(0,1.17,.100),.018,.010)+.003*sin(p.y*90.),9.) U(cn(p,vec3(0,1.16,-.02),vec3(0,.98,-.01),.030,.034)-.006*sin(p.y*110.),9.)
  {float pe=sm(el(p-vec3(0,1.345,.012),vec3(.205,.185,.150)),el(a-vec3(.085,1.37,.085),vec3(.10,.095,.075)),.05);float ro=p.x-.030+.035*sin(p.y*46.)+.02*sin(p.y*97.+1.),ba=1.19+.25*a.x-p.y;pe=max(abs(pe+.004)-.012,max(-ro*.7,max(ba,p.y-1.475)));U(pe,ro<.018||ba>-.016?2.:1.)}
  U(max(length(p.xz/vec2(1.28,1.))-.112,abs(p.y-.985)-.024)*.8-.004*sin(atan(p.x,p.z)*30.+p.y*60.),4.)
  {float y=clamp((1.0-p.y)/.62,0.,1.),an=atan(p.x,p.z);float R=.120+.12*y;float d=(length(p.xz/vec2(1.15,1.))-R+.020*sin(an*9.+y*3.)*y+.008*sin(an*27.))*.65;float bo=.44+.14*sin(an*4.+1.)+.08*sin(an*9.)+.05*sin(an*23.);d=max(abs(d)-.006,max(p.y-.99,bo-p.y));d=max(d,(.52-abs(sin(an*3.5+.4)))*.10*y-.0);U(d,bo+.022-p.y>0.?3.:12.)}
  {vec3 q=p-vec3(0,1.28,0);q.xy=rt(-.75)*q.xy;float d=max(abs(length(q.xz/vec2(1.,.78))-.192)-.010,abs(q.y)-.014);U(d*.7,4.)}
  U(cn(p,vec3(-.10,1.40,.09),vec3(-.16,1.66,.20),.010,.010),4.) U(cn(p,vec3(-.16,1.66,.20),vec3(-.175,1.74,.235),.020,.001),7.)}
  if(TR==6){vec3 a=vec3(abs(p.x),p.yz);  // brujo: sotana hasta el suelo, collar alto y huesos
  float t=sm(el(p-vec3(0,1.33,.0),vec3(.200,.21,.140)),el(p-vec3(0,1.10,.005),vec3(.150,.19,.118)),.10);t-=.006*sin((p.x*1.2-p.y*.8)*60.)*S(1.0,1.2,p.y);U(t,12.)
  float y=clamp((1.08-p.y)/.90,0.,1.),an=atan(p.x,p.z);float R=.138+.235*pow(y,1.25);float d=(length(p.xz/vec2(1.10,1.))-R+.026*sin(an*9.+y*2.)*y+.009*sin(an*23.))*.6;float bo=.14+.05*sin(an*3.)+.03*sin(an*11.)+.02*sin(an*29.);d=max(d,max(p.y-1.08,bo-p.y));U(d,bo+.035-p.y>0.?2.:12.)
  {float an2=.085+.03*y;vec3 q=p-vec3(0,0,R+.010-.012*sin(y*9.));float e=max(max(a.x-an2,abs(q.z)-.010),max(p.y-1.42,.26+.8*abs(a.x-.5*an2)-p.y));float yy=mod(p.y,.17)-.085;if(p.y>1.06)e=max(max(a.x-.070,abs(p.z-.150+.5*(p.y-1.2)*(p.y-1.2)*3.)-.010),max(p.y-1.46,1.0-p.y));U(e*.6,abs(a.x-an2)<.013||abs(a.x+abs(yy)-.045)<.009?2.:3.)}
  for(int i=0;i<7;i++){float f=float(i)-3.;vec3 q=p-vec3(f*.052,1.375-.0115*f*f*-1.-.03,.150-.010*f*f);U(cn(q,vec3(0),vec3(f*.006,-.085+.008*abs(f),.018),.014,.006),9.)} 
  U(max(length(p.xz/vec2(1.26,1.))-.140,abs(p.y-1.06)-.035)*.8-.004*sin(p.y*120.),4.) {vec3 q=p-vec3(.10,.99,.150);float k=sm(el(q,vec3(.038,.040,.034)),el(q-vec3(0,-.032,.006),vec3(.022,.020,.022)),.015);k=sM(k,-el(vec3(abs(q.x),q.yz)-vec3(.014,.003,.030),vec3(.010,.009,.016)),.004);U(k,9.)} U(cn(p,vec3(-.11,1.05,.12),vec3(-.13,.74,.20),.008,.008),4.) U(bx(p-vec3(-.13,.70,.205),vec3(.034,.045,.014),.008),2.)
  {float h=p.y-1.46,c=atan(p.x,p.z),R2=.135+.42*h;float e=abs(length(p.xz/vec2(1.15,1.))-R2)-.007;e=max(e,max(-h-.02,h-.27+.06*abs(sin(c*4.))));e=max(e,(p.z-.045-.10*(.25-h))*.8);U(e*.7,h>.235-.06*abs(sin(c*4.))?2.:p.z>-.02?3.:12.)}}
  return r;}
vec2 cuello(vec3 p){vec2 r=vec2(9,0);vec3 a=vec3(abs(p.x),p.yz);  {vec3 q=p-vec3(0,1.515,-.045);q.yz=rt(.42)*q.yz;float an=atan(q.x,q.z);float f=to(q/vec3(1.28,1.,1.),.122,.040);f-=.040*ns(vec3(an*8.,q.y*9.,length(q.xz)*9.))+.012*sin(an*34.+q.y*60.+6.*ns(q*20.));U(f*.6,7.)}
  U(length(a-vec3(.155,1.475,.105))-.026,2.) U(length(a-vec3(.155,1.475,.125))-.014,18.)
return r;}
vec2 capa(vec3 p){vec2 r=vec2(9,0);  {float z=capaZ(p),t=clamp((1.50-p.y)/1.35,0.,1.);float w=.20+.42*t;float cx=-.16*t*t;float d=(abs(p.z-z)-.006)*.55;d=max(d,abs(p.x-cx)-w);float bo=.16+.07*sin(p.x*17.)+.05*sin(p.x*41.+1.)+.05*sin(p.x*7.);d=max(d,max(p.y-1.51,bo-p.y));U(d,(bo+.030-p.y>0.||abs(p.x-cx)-w>-.022)&&p.z<z?2.:3.)}
return r;}
vec2 pantalon(vec3 p,vec3 h,vec3 k,vec3 a,float fx){vec2 r=vec2(9,0);vec3 f=normalize(vec3(fx,0,1));
  float d=sm(cn(p,h,k,.098,.084),cn(p,k,a+vec3(0,.16,0),.084,.070),.03);d-=.006*sin(p.y*46.+p.x*20.)*S(.3,.0,abs(p.y-k.y));U(d*.8,12.)
  float b=cn(p,a+vec3(0,.21,0),a+vec3(0,.05,0),.066,.050);U(b-.004*sin(p.y*120.),4.) U(cn(p,a+vec3(-.0,.205,0),a+vec3(0,.215,0),.072,.072),2.)
  vec3 q=p-a;q.xz=rt(-atan(fx,1.))*q.xz;float bo=sm(el(q-vec3(0,-.005,.07),vec3(.054,.055,.150)),el(q-vec3(0,.02,0),vec3(.058,.07,.065)),.04);U(max(bo,-p.y),4.) return r;}
vec2 brazoA(vec3 p){vec2 r=vec2(9,0);float L=.315;vec3 e=vec3(L,0,0);if(TR==5){float v=abs(sin(p.x*62.+p.y*16.));U(cn(p,vec3(0),e,.058,.042)-.005*v,v<.35?4.:9.) return r;}
  if(TR==4){U(cn(p,vec3(0),e,.098,.078)-.003*sin(p.x*90.)*sin(p.y*90.),12.) U(cn(p,vec3(.09,0,0),vec3(.25,0,0),.102,.088),16.) U(abs(p.x-.245)-.010+max(length(p.yz)-.098,0.),2.) return r;}
  if(TR==2||TR==6){float d=cn(p,vec3(0),e,.092,.082)-.006*sin(p.x*50.+p.y*20.);U(d*.8,12.) return r;}
  U(cn(p,vec3(0),e,.074,.056)-.003*sin(p.x*90.)*sin(p.y*90.),TR==1?16.:12.) if(TR==1){U(cn(p,vec3(.12,0,.0),vec3(.24,0,0),.076,.066),1.) U(abs(p.x-.235)-.008+max(length(p.yz)-.075,0.),2.)} U(max(abs(p.x-.15)-.012,length(p.yz)-.072),4.) return r;}
vec2 brazoB(vec3 p){vec2 r=vec2(9,0);float L=.305;if(TR==5){float v=abs(sin(p.x*58.-p.y*16.));U(cn(p,vec3(0),vec3(L*.9,0,0),.046,.034)-.005*v,v<.35?4.:9.) U(el(p,vec3(.050,.052,.052)),1.) U(cn(p,vec3(.05,.03,.02),vec3(-.07,.085,.04),.016,.002),9.) return r;}
  if(TR==4){U(el(p,vec3(.088,.090,.090)),16.) U(cn(p,vec3(0,.03,.04),vec3(-.085,.100,.075),.032,.003),9.) float v=cn(p,vec3(.035,0,0),vec3(L*.80,0,0),.092,.070);U(v,abs(p.x-.060)<.012||abs(p.x-.215)<.011?2.:16.) for(int i=0;i<2;i++)U(cn(p,vec3(.10+.075*float(i),.05,.03),vec3(.075+.075*float(i),.125,.055),.022,.002),9.) U(cn(p,vec3(L*.76,0,0),vec3(L*.92,0,0),.078,.082),16.) return r;}
  if(TR==2||TR==6){float d=cn(p,vec3(-.0,0,0),vec3(L*.80,-.012,0),.078,.100)-.006*sin(p.x*44.);d=max(d,p.x-L*.84);U(d*.8,p.x>L*.76?2.:12.) U(cn(p,vec3(L*.6,0,0),vec3(L*.95,0,0),.046,.042),4.) return r;}
  U(el(p,vec3(.064,.066,.066)),1.) U(cn(p,vec3(0,.02,.03),vec3(-.055,.062,.055),.022,.003),2.)
  float v=cn(p,vec3(.035,0,0),vec3(L*.78,0,0),.068,.047);v=sm(v,cn(p,vec3(.05,0,.045),vec3(L*.7,0,.035),.030,.014),.03);U(v,abs(p.x-.055)<.010||abs(p.x-.205)<.008?2.:1.) U(cn(p,vec3(L*.76,0,0),vec3(L*.90,0,0),.056,.060),1.) return r;}
// mano que empuña: el mango corre por x (la guarda hacia +x), la muñeca queda abajo. ES 0 dorso, 1 dedos, 2 mano suelta (la muñeca en el origen, los dedos hacia +x)
vec2 manoP(vec3 p){vec2 r=vec2(9,0);if(TR==4)p/=1.14;bool ar=TR<2||TR==4;float F=ar?1.:TR==5?9.:5.,C=ar?16.:TR==5?4.:5.,w=.0138;
  if(ES==2){U(bx(p-vec3(.040,0,0),vec3(.052,.047,.027),.020),ar?4.:C) if(ar)U(bx(p-vec3(.036,-.002,.018),vec3(.044,.042,.018),.014),p.x>.066?2.:1.) U(cn(p,vec3(-.04,0,0),vec3(.01,0,0),.034,.034),ar?16.:4.)
    for(int i=0;i<4;i++){float f=float(i)-1.5,l=i==0?.80:i==3?.86:1.;vec3 a=vec3(.084,f*.0290,.016),b=a+vec3(.034*l,f*.004,-.002),c=b+vec3(.022*l,-.004,-.026);U(cn(p,a,b,w+.001,w),F) U(cn(p,b,c,w-.001,w-.004),F)}
    U(cn(p,vec3(.008,.040,.016),vec3(.050,.068,.022),.020,.017),F) U(cn(p,vec3(.050,.068,.022),vec3(.088,.064,.016),.016,.012),F) return r;}
  U(el(p-vec3(-.002,-.064,.0),vec3(.040,.040,.032)),ar?16.:4.)
  if(ES==0){U(bx(p-vec3(0,-.012,.0),vec3(.060,.050,.030),.024),C) if(ar){float d=bx(p-vec3(-.002,-.016,.022),vec3(.052,.036,.020),.014);U(d,p.y<-.040?2.:1.)} else U(bx(p-vec3(-.002,-.014,.016),vec3(.052,.040,.022),.020),F)
    for(int i=0;i<4;i++){float f=float(i)-1.5,y=.030-.006*abs(f-.5);U(el(p-vec3(f*.0300,y,.032),vec3(.0160,.0175,.018)),F) U(cn(p,vec3(f*.0300,y+.012,.026),vec3(f*.0300,y+.024,-.014),w,w),F)}
    U(cn(p,vec3(.032,-.050,.022),vec3(.080,-.028,.034),.0225,.020),F) U(cn(p,vec3(.080,-.028,.034),vec3(.088,.014,.026),.0190,.0155),F) return r;}
  U(el(p-vec3(-.012,-.036,.012),vec3(.050,.036,.034)),ar?4.:C) U(bx(p-vec3(0,.016,-.006),vec3(.060,.040,.024),.02),C)
  for(int i=0;i<4;i++){float f=float(i)-1.5,y=.046-.007*abs(f-.5);U(cn(p,vec3(f*.0300,y,.012),vec3(f*.0300,y-.018,.038),w,w+.0012),F) U(cn(p,vec3(f*.0300,y-.018,.038),vec3(f*.0295,y-.058,.036),w+.0010,w-.0015),F)}
  U(cn(p,vec3(.030,-.056,.022),vec3(.066,-.026,.044),.0205,.018),F) U(cn(p,vec3(.066,-.026,.044),vec3(.040,.004,.060),.0170,.0135),F) return r;}
vec2 punoP(vec3 p){vec2 r=vec2(9,0);if(TR==4)p/=1.18;vec3 q=vec3(-p.y,p.x,p.z);float f=fist(q);U(f,TR==2||TR==6?5.:TR==5?9.:16.) if(TR<2||TR==4){U(bx(q-vec3(-.0,.0,.030),vec3(.040,.044,.020),.014),1.)} else U(cn(q,vec3(-.05,-.05,0),vec3(-.05,.05,0),.03,.03),4.) return r;}
vec3 rtx(vec3 p){p.xy=rt(-.72)*p.xy;return p;}
vec2 hombro(vec3 p,float s){
  if(TR==4){vec2 r=vec2(9,0);vec3 q=p;q.x*=s;q-=vec3(.275,1.485,0);q.xy=rt(-.34)*q.xy;for(int i=3;i>=0;i--){float f=float(i);vec3 k=q-vec3(.022+f*.046,-.010-f*.062,0);float c=-.020-k.y-.18*max(k.x,0.)+.10*abs(k.z);float d=max(abs(el(k,vec3(.178-f*.015,.135-f*.007,.180-f*.014)))-.009,c);U(d,abs(c+.012)<.015?2.:16.)}
    for(int i=0;i<3;i++){float f=float(i)-1.;vec3 b=vec3(.03+.02*abs(f),.105-.02*abs(f),f*.085),e=vec3(.085-.02*abs(f),.300-.085*abs(f),f*.155);U(cn(q,b,e,.036,.002),9.) U(to(q-mix(b,e,.10),.038,.011),2.)} return r;}
  if(TR==5){vec2 r=vec2(9,0);if(s>0.){r=hombrera(p,s);vec3 q=p;q.x*=s;float ro=q.x-.335+.03*sin(q.y*60.)+.03*sin(q.z*48.);r.x=max(r.x,ro);if(r.y==19.)r.y=1.;for(int i=0;i<2;i++){float f=float(i);U(cn(q,vec3(.24,1.53,-.05+.09*f),vec3(.33+.05*f,1.72-.07*f,-.10+.16*f),.020,.002),9.)}} else {vec3 q=p;q.x*=s;float d=el(q-vec3(.205,1.435,0),vec3(.078,.070,.076));U(d-.005*abs(sin(q.y*60.+q.x*20.)),9.) U(to((q-vec3(.215,1.40,0)).yxz,.066,.010),4.)} return r;}
  if(TR==6){vec2 r=vec2(9,0);p.x*=s;vec3 q=p-vec3(.220,1.455,0);float d=el(q,vec3(.128,.100,.120));d=max(abs(d)-.008,-q.y-.055-.3*q.x+.02*sin(atan(q.z,q.x)*9.));U(d-.004*sin(atan(q.z,q.x)*12.),-q.y-.035-.3*q.x>0.?2.:12.) for(int i=0;i<4;i++){float f=float(i);U(cn(q,vec3(.00+.030*f,.085-.012*f,-.02),vec3(.035+.062*f,.215-.045*f,-.05),.020,.003),9.)} return r;}
  if(TR==2){vec2 r=vec2(9,0);p.x*=s;vec3 q=p-vec3(.215,1.45,0);float d=el(q,vec3(.115,.100,.110));d=max(abs(d)-.008,-q.y-.05-.3*q.x);U(d-.004*sin(atan(q.z,q.x)*12.),-q.y-.03-.3*q.x>0.?2.:4.) return r;}
  vec2 r=hombrera(p,s);if(TR==1){if(r.y==19.)r.y=1.;vec3 q=p;q.x*=s;U(cn(q,vec3(.25,1.53,.0),vec3(.40,1.70,-.02),.040,.002),16.) U(to(rtx(q-vec3(.262,1.543,0)),.036,.011),2.)}return r;}
vec2 vhorr(vec3 p){vec2 r=vec2(9,0);float B=length((p-vec3(0,2.,0))/vec3(1.,1.25,1.))-1.95;
  vec3 p0=p;{float k=1.-.42*VI.z;p.y/=k;}
  vec3 a=vec3(abs(p.x),p.yz);float an=atan(p.x,p.z),y=p.y;
  // manto
  {float R=mix(1.08,.42,S(0.,1.,pow(clamp(y/2.3,0.,1.),.62)));float fo=(.060*sin(an*13.+.6*sin(y*2.+VI.x))+.030*sin(an*29.+y*1.5)+.05*sin(an*3.+VI.x)*S(1.6,0.,y))*S(2.3,.6,y);float d=(length(p.xz/vec2(1.,.82))-R-fo)*.55;float bo=.05+.10*sin(an*6.)*sin(an*11.)+.06*sin(an*23.);d=max(d,max(y-2.35,bo-y));U(d,8.)
   float d2=(length(p.xz/vec2(1.,.82))-R-.085)*.55;float ab=abs(p.x)-(.17+.07*S(2.,0.,y));d2=max(d2,max(ab,max(y-1.85,.16+.9*abs(abs(p.x)-.1)-y)));if(p.z>0.){float or=ab>-.035||.16+.9*abs(abs(p.x)-.1)-y>-.05?2.:3.;float yy=mod(y,.34)-.17;if(abs(abs(p.x)+abs(yy)-.085)<.012||abs(p.x)+abs(yy)<.03)or=2.;U(d2,or)}}
  r.x*=.9;p=p0;a=vec3(abs(p.x),p.yz);y=p.y;
  // coraza horno
  {float d=sm(el(p-vec3(0,2.38,.02),vec3(.56,.46,.40)),el(p-vec3(0,1.96,.03),vec3(.38,.34,.32)),.15);float hu=el(p-vec3(0,2.26,.42),vec3(.25,.36,.26));float bz=abs(hu);d=sM(d,-hu,.03);U(d,bz<.035&&p.z>.2?2.:16.) U(el(p-vec3(0,2.26,.17),vec3(.25,.36,.17))-.02*fb(p*9.),10.)
   for(int i=0;i<4;i++){float f=float(i);float yy=2.48-f*.145;vec3 q=vec3(a.x,y-yy+1.9*a.x*a.x-.04,p.z-.43+1.1*a.x*a.x);U(max(length(q.yz)-.026+.05*a.x,a.x-.26+f*.02)*.8,9.)} U(cn(p,vec3(0,2.58,.40),vec3(0,1.96,.36),.030,.024)+.006*sin(y*60.),9.)
   U(max(length(p.xz/vec2(1.2,1.))-.335,abs(y-1.80)-.055)*.8,4.) U(bx(p-vec3(0,1.80,.34),vec3(.10,.085,.03),.02),2.) U(length(p-vec3(0,1.80,.375))-.040,10.)}
  // hombreras
  {vec3 q=a-vec3(.70,2.68,0.);q.xy=rt(-.30)*q.xy;for(int i=3;i>=0;i--){float f=float(i);vec3 k=q-vec3(.03+f*.085,-.03-f*.125,0);float d=el(k,vec3(.37-f*.035,.30-f*.02,.40-f*.035));float c=-.05-k.y+.05*sin(atan(k.z,k.x)*3.);d=max(abs(d)-.016,c);U(d,c>-.045?2.:16.)}
   for(int i=0;i<3;i++){float f=float(i)-1.;vec3 b=vec3(.02+.05*abs(f)*0.,.22,f*.20),e=vec3(.20-.05*abs(f),.66-.16*abs(f),f*.34);U(cn(q,b,mix(b,e,.5)+vec3(.05,0,0),.070,.042),i==1?16.:16.) U(cn(q,mix(b,e,.5)+vec3(.05,0,0),e,.042,.002),16.) U(to(q-mix(b,e,.12),.072,.018),2.)}}
  // cabeza
  {vec3 q=(p-vec3(0,3.02,.22));q.yz=rt(-.16)*q.yz;q/=1.14;float c=max(el(q-vec3(0,.02,-.05),vec3(.29,.36,.30)),-el(q-vec3(0,-.03,.20),vec3(.195,.29,.26)));c=sm(c,el(q-vec3(0,-.34,-.08),vec3(.40,.17,.30)),.10)-.008*sin(atan(q.x,q.y)*24.);U(c*.8,8.)
   vec3 b=vec3(abs(q.x),q.yz);float m=el(q-vec3(0,.02,.06),vec3(.158,.19,.16));m=sm(m,el(q-vec3(0,-.12,.10),vec3(.105,.12,.10)),.06);m=sm(m,el(b-vec3(.085,-.04,.15),vec3(.05,.03,.05)),.05);m=sM(m,-el(b-vec3(.065,.025,.205),vec3(.048,.036,.08)),.02);m=sM(m,-el(b-vec3(.012,-.065,.235),vec3(.014,.030,.04)),.01);m=sm(m,cn(b,vec3(.012,.050,.222),vec3(.13,.105,.160),.022,.012),.02);
   float di=max(abs(q.y+.135)-.030,b.x-.075);if(di<0.&&q.z>.1)m+=.010*S(.35,.0,abs(fract(q.x*40.)-.5))+.006*S(.006,.0,abs(q.y+.135));U(m,9.) U(length(b-vec3(.064,.022,.165))-.023,10.)
if(ES==0){   vec3 k=q-vec3(0,.20,-.02);U(max(abs(length(k.xz/vec2(1.,1.05))-.265)-.022,abs(k.y)-.045)*.8,2.) U(length(k-vec3(0,.0,.30))-.030,10.)
   float aa=atan(k.x,k.z),s=3.14159/5.5,i=clamp(floor(aa/s+.5),-5.,5.);vec3 g=k;g.xz=vec2(k.x*cos(i*s)-k.z*sin(i*s),k.x*sin(i*s)+k.z*cos(i*s));float hh=abs(mod(i,2.))<.5?.40:.24;if(i==0.)hh=.52;float w=.036*(1.-S(hh*.6,hh,g.y));U(max((abs(g.x)-w)*.8,max(abs(g.z-.27-g.y*.16)-.014,max(-g.y,g.y-hh))),abs(g.x)<w*.35?10.:2.)}
   else if(ES==2){vec3 g=vec3(abs(q.x),q.yz);U(cn(g,vec3(.15,.20,-.02),vec3(.52,.24,-.06),.105,.085)+.006*sin(q.x*60.),9.) U(cn(g,vec3(.52,.24,-.06),vec3(.80,.50,.02),.085,.050)+.005*sin(q.y*60.),9.) U(cn(g,vec3(.80,.50,.02),vec3(.74,.86,.12),.050,.003),9.) U(to((g-vec3(.27,.215,-.03)).yxz,.100,.022),2.) U(cn(q,vec3(0,-.04,.14),vec3(0,-.30,.42),.120,.075),9.) U(el(g-vec3(.035,-.28,.49),vec3(.020,.028,.030)),16.) U(to((q-vec3(0,-.36,.47)).xzy,.055,.014),2.)}
   else if(ES==3){U(el(q-vec3(0,.0,.06),vec3(.19,.26,.20)),16.) U(bx(vec3(abs(q.x)-.0,q.y-.0,q.z-.25),vec3(.012,.19,.02),.004),10.) U(bx(q-vec3(0,.055,.25),vec3(.13,.012,.02),.004),10.)
    for(int i=0;i<7;i++){float an_=(float(i)-3.)*.42;vec3 w=q-vec3(0,-.15,-.34);w.xy=rt(an_)*w.xy;float l=1.02-.10*abs(float(i)-3.);U(max((abs(w.x)+abs(w.z)*1.6-.050*(1.-S(l*.72,l,w.y)))*.7,max(.50-w.y,w.y-l)),abs(w.x)<.008?10.:1.) U(bx(w-vec3(0,.50,0),vec3(.095,.018,.022),.006),2.) U(cn(w,vec3(0,.50,0),vec3(0,.34,0),.020,.022),4.)}}
   else {vec3 g=vec3(abs(q.x),q.yz);for(int i=0;i<3;i++){float f=float(i);vec3 b=vec3(.10+.09*f,.30-.06*f,-.03-.04*f),e=b+vec3(.05+.10*f,.20-.02*f,-.02-.05*f);U(cn(g,b,e,.040,.002),2.)} U(to(q-vec3(0,.20,-.02),.27,.018),2.) U(length(q-vec3(0,.235,.27))-.034,18.)}}
  return r;}
// gente del mapa: el cuerpo entero en una pieza y la cabeza aparte, más grande para que se lea de lejos
vec3 eje(vec3 p,vec3 a,vec3 b){vec3 x=normalize(b-a),z=normalize(cross(x,vec3(0,0,1))+vec3(0,0,1e-4)),y=cross(z,x);p-=a;return vec3(dot(p,x),dot(p,y),dot(p,z));}
#define MN(e) {vec2 q_=(e);if(q_.x<r.x)r=q_;}
vec2 gente(vec3 p){vec2 r=torso(p);vec3 S0=vec3(-.235,1.40,0),S1=vec3(.235,1.40,0);
  MN(brazoA(eje(p,S0,E0))) MN(brazoA(eje(p,S1,E1))) MN(brazoB(eje(p,E0,P0))) MN(brazoB(eje(p,E1,P1))) MN(punoP(eje(p,P0,P0+P0-E0))) MN(punoP(eje(p,P1,P1+P1-E1)))
  if(TR==2||TR>4){MN(pantalon(p,A0,K0,F0,-.1)) MN(pantalon(p,A1,K1,F1,.1))} else {MN(pierna(p,A0,K0,F0,-.1)) MN(pierna(p,A1,K1,F1,.1))}
  if(ES>0){MN(hombro(p,1.)) MN(hombro(p,-1.)) if(TR<5)MN(cuello(p)) MN(capa(p))} return r;}
vec3 gH(vec3 p){p.xz=rt(-YAW)*p.xz;return p;}
vec2 map(vec3 p){if(PZ==7)return brazoA(p);if(PZ==8)return brazoB(p);if(PZ==9)return punoP(p);if(PZ==13)return manoP(p);p=gH(p);
  if(PZ==1)return torso(p);if(PZ==2)return capa(p);if(PZ==3)return cuello(p);
  if(PZ==4){vec3 hc=vec3(0,1.56,0);float g=YAW>1.5?-.15:.22;p.xz=rt(-g)*p.xz;vec2 l=cabeza((p-hc)/1.15+hc-vec3(0,.01,.015)/1.15);l.x*=1.1;return l;}
  if(PZ==5){vec3 f=F0-K0;vec2 r=TR==2?pantalon(p,A0,K0,F0,.15):pierna(p,A0,K0,F0,.15),l=TR==2?pantalon(p,A1,K1,F1,-.35):pierna(p,A1,K1,F1,-.35);return l.x<r.x?l:r;}
  if(PZ==11)return gente(p);
  if(PZ==12){vec3 hc=vec3(0,1.56,0);vec2 l=cabeza((p-hc)/1.85+hc-vec3(0,.025,.015)/1.85);l.x*=1.75;return l;}
  if(PZ==6)return hombro(p,sign(OX2));return vhorr(p);}
float dt(vec3 p,float m){if(m==19.||m==1.||m==16.||m==11.)return .0035*fb(p*26.)+.0016*S(.62,.7,ns(p*vec3(60,14,60)));if(m==3.||m==8.||m==12.)return .004*fb(p*vec3(40,10,40));if(m==14.)return .03*fb(p*7.);if(m==7.)return .012*ns(p*vec3(70,24,70));if(m==4.||m==2.)return .003*fb(p*40.);if(m==9.)return .004*fb(p*30.);if(m==6.)return .003*ns(p*vec3(90,20,90));return 0.;}
vec3 nr(vec3 p,float m,float e){vec2 k=vec2(1,-1)*e;vec3 n=vec3(0);
#define G(v) n+=v*(map(p+v).x+dt(p+v,m));
  G(k.xyy) G(k.yyx) G(k.yxy) G(k.xxx) return normalize(n);}

void main(){float c=cos(PIT),e=sin(PIT);vec3 d=vec3(0,-e,-c);vec2 w=vec2(gl_FragCoord.x-OX,gl_FragCoord.y-OY)/ORT;vec3 up=vec3(0,c,-e),ro=vec3(w.x,0,0)+w.y*up-d*6.;
  float t=.3;vec2 h;bool ok=false;for(int i=0;i<170;i++){h=map(ro+d*t);if(h.x<.25/ORT){ok=true;break;}t+=h.x*.85;if(t>12.)break;}
  o0=vec4(0);o1=vec4(0);if(!ok)return;
  vec3 p=ro+d*t;float m=h.y;vec3 n=nr(p,m,.55/ORT);float ao=0.,q=1.;for(int i=1;i<6;i++){float z=.035*float(i*i)*.5+.01;ao+=q*(z-map(p+n*z).x);q*=.62;}ao=clamp(1.-2.6*ao,0.,1.);
  o0=vec4((m+.5)/32.,n.x*.5+.5,dot(n,up)*.5+.5,1.);o1=vec4(ao,fb(p*14.),clamp(t/12.,0.,1.),floor(mod(t*64.,1.)*255.)/255.);}