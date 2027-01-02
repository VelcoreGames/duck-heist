const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['01-core','02-datos','03-armas','04-combate-motor'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8')).join('\n');
const ctx={console,Math,Date,Object,Set,parseInt,performance};vm.createContext(ctx);
vm.runInContext("const $E = false;\n" + src+`;var G, curaK = () => 1;Object.assign(globalThis,{TYPES,TYPE_IDS,typeMult,FAM,FAM_IDS,famMult,MOVES,describeMove,modoDe,vidaMax,mkWeapon,maxHp,baseStat,Battle,wName,gainXp,evolve,repair,ITEMS,BRANCH,RND,mulberry,canEvolve,xpFor,learnset,setBranch,GRANDE,caben,tandas,vaSola,DOS_MANOS,estiloDe,REACCION,STATUS,fusiona,hacenPareja,empunadas,learnset})`,ctx);
module.exports=ctx;
if(require.main===module){
 const assert=require('assert');const c=ctx;c.RND.f=c.mulberry(7);const R=n=>Math.floor(c.RND.f()*n);
 // tabla de tipos según la especificación
 const spec={fuego:[['hielo','natura'],['agua','tierra']],agua:[['fuego','tierra'],['rayo','natura']],natura:[['agua','tierra','rayo'],['fuego','hielo','viento']],rayo:[['agua','viento'],['tierra','natura']],hielo:[['viento','natura'],['fuego','tierra']],tierra:[['fuego','rayo','hielo'],['agua','natura','viento']],viento:[['tierra','natura'],['rayo','hielo']]};
 for(const t in spec){for(const s of spec[t][0]){assert.equal(c.typeMult(t,[s]),1.5,t+'>'+s);assert.equal(c.typeMult(s,[t]),.5,s+'<'+t);}for(const s of spec[t][1])assert.equal(c.typeMult(s,[t]),1.5,s+'>'+t);
  const others=c.TYPE_IDS.filter(x=>!spec[t][0].includes(x)&&!spec[t][1].includes(x));for(const o of others)assert.equal(c.typeMult(t,[o]),1,t+'='+o);}
 assert.equal(c.typeMult('luz',['sombra']),1.5);assert.equal(c.typeMult('sombra',['luz']),1.5);
 for(const t of c.TYPE_IDS){assert.equal(c.typeMult('forja',[t]),1);assert.equal(c.typeMult(t,['forja']),1);}
 // triángulo
 assert.equal(c.famMult('katana','mazo'),1.25);assert.equal(c.famMult('mazo','katana'),.8);assert.equal(c.famMult('hacha','lanza'),1.25);assert.equal(c.famMult('lanza','dagas'),1.25);assert.equal(c.famMult('escudo','katana'),1.25);
 for(const a of c.FAM_IDS)for(const b of c.FAM_IDS)assert(!(c.FAM[a].strong.includes(b)&&c.FAM[b].strong.includes(a)),a+b);
 for(const id in c.MOVES)assert(c.describeMove(c.MOVES[id]).length>3);
 // cada pareja tiene modo y ataque combinado, con nombre propio, sin importar el orden
 const nombres=new Set();for(const a of c.TYPE_IDS)for(const b of c.TYPE_IDS){const m=c.modoDe({f:'espada',t:[a]},{f:'hacha',t:[b]}),q=c.modoDe({f:'hacha',t:[b]},{f:'espada',t:[a]});assert(m.duo.n,a+b);assert.equal(m.duo.n,q.duo.n);assert.equal(m.k,a===b?'resonancia':'sinergia');nombres.add(m.duo.n);}assert.equal(nombres.size,55);
 for(const f of c.FAM_IDS){const m=c.modoDe({f,t:['fuego']},null);assert.equal(m.k,'una');assert(m.duo.n);}
 const W=(f,t,lv=20,o={})=>c.mkWeapon(f,t,lv,{iv:10,...o}),B=(m,f,o={})=>new c.Battle({mine:m,foe:f,foeName:'X',...o}),MV=c.MOVES;
 {// una arma: pega y aguanta más; dos: suman debilidades y premian alternar
  const e=W('espada','fuego',45),h=W('hacha','agua',45),r=W('lanza','natura',45),una=B([e,h],[r],{manos:1}),dos=B([e,h],[r]),d=(b,w,k,m)=>b.damage(b.g[0],b.g[1],m,w,k).x,T=MV.espada_0;
  assert(d(una,e,0,T)>d(dos,e,0,T)*1.02,'una arma pega más');assert(una.stat(una.g[0],'def')>dos.stat(dos.g[0],'def'),'y aguanta más');
  const n=d(dos,e,0,T);dos.g[0].ult=1;assert(d(dos,e,0,T)>n*1.15,'alternar manos en sinergia');
  const at=(b,t)=>b.eficacia({t,c:'mag'},r,b.g[0]).eff;assert.equal(at(una,'rayo'),1);assert.equal(at(dos,'rayo'),1.5,'la segunda arma trae su debilidad');assert.equal(at(una,'hielo'),.5);
  const s=B([W('espada','fuego'),W('hacha','fuego')],[r]),s2=B([W('espada','fuego'),W('hacha','agua')],[r]);assert(d(s,s.g[0].d[0],0,MV.fuego_1)>d(s2,s2.g[0].d[0],0,MV.fuego_1)*1.12,'resonancia');
  assert.equal(una.g[0].mx,dos.g[0].mx,'la vida no cambia al soltar un arma');
 }
 {// Ímpetu: tres golpes cargan el combinado y usarlo lo vacía; cubrirse también carga
  const b=B([W('espada','fuego',30),W('hacha','agua',30)],[W('escudo','forja',60),W('escudo','forja',60)]);b.think=()=>({type:'cubre'});for(let i=0;i<3;i++){assert(b.turn({type:'duo'}).some(e=>e.text==='Falta Ímpetu.'));b.turn({type:'cubre'});}
  assert.equal(b.g[0].imp,3);const ev=b.turn({type:'duo'});assert(ev.some(e=>e.k==='move'&&e.duo&&e.m.n==='Niebla Hirviente'));assert.equal(b.g[0].imp,0);
  b.turn({type:'armas',d:[1,-1]});assert.equal(b.g[0].d[0].f,'hacha');assert.equal(b.g[0].d[1],null);
 }
 {// domar: quita un arma al Errante y la pelea sigue; con la última se gana. La Chispa levanta una vez
  const b=B([W('espada','fuego',30)],[W('dagas','agua',5),W('hacha','luz',5)],{wild:1,bag:{sello_m:9}});b.think=()=>({type:'cubre'});b.g[1].hp=1;let t=0;while(b.captured.length<1&&t++<9)b.turn({type:'item',id:'sello_m',tg:0});assert.equal(b.g[1].d.filter(Boolean).length,1);assert(!b.over);while(!b.over&&t++<30)b.turn({type:'item',id:'sello_m',tg:0});assert.equal(b.over,'win');assert.equal(b.captured.length,2);
  const q=B([W('espada','fuego',5)],[W('mazo','agua',50)],{bag:{chispa:3}});let n=0;while(!q.over&&n++<40)q.turn({type:'cubre'});assert.equal(q.over,'lose');assert.equal(q.bag.chispa,2);
 }
 {// el rival cambia de armas por partes de su vida
  const b=B([W('espada','fuego',40)],[W('mazo','agua',20),W('arco','luz',20),W('dagas','luz',20)],{foeManos:1});assert.equal(b.g[1].fases,3);b.g[1].hp=Math.floor(b.g[1].mx*.6);b.turn({type:'cubre'});assert.equal(b.g[1].d[0].f,'arco');b.g[1].hp=2;b.turn({type:'cubre'});assert.equal(b.g[1].d[0].f,'dagas');
 }
 {// arma de dos almas: mismo tipo, distinto elemento, forma final; siempre sola, mejor que las dos que la forman
  const L=30,e=W('espada','fuego',L),h=W('espada','hielo',L,{br:'astral'}),P=c.hacenPareja;assert(P(e,h));assert(!P(e,e));assert(!P(e,W('espada','fuego',L)),'mismo elemento');assert(!P(e,W('katana','hielo',L)),'otro tipo');assert(!P(e,W('espada','hielo',15)),'sin forma final');
  const w=c.fusiona(e,h),m=W('mazo','luz',L),g=c.fusiona(W('mazo','agua',L),W('mazo','luz',L));assert.equal(w.t.join(),'fuego,hielo');assert(!P(w,W('espada','luz',L)),'no se funde dos veces');for(const k of ['ps','atq','def','mag','res','vel'])assert(c.baseStat(w,k)>=Math.max(c.baseStat(e,k),W('espada','hielo',L)&&c.baseStat(W('espada','hielo',L),k)),k);assert(c.baseStat(w,'atq')>c.baseStat(e,'atq')*1.05);
  assert.equal(c.empunadas([w,m],2)[1],null);assert.equal(c.empunadas([m,w],2)[1],null,'tampoco va de segunda');assert.equal(c.empunadas([e,w,m,h],2)[1],h,'se salta lo que no cabe');
  const b=B([w,m,g,e],[m],{manos:2});assert.equal(b.g[0].d[1],null);assert.equal(b.modo(0).k,'una');assert(b.modo(0).almas);for(const d of [[1,0],[0,1],[2,3]]){b.empuna(b.g[0],d);assert(b.g[0].d.filter(Boolean).every(x=>!x.fus)||!b.g[0].d[1],'nunca al lado de otra '+d);}
  for(const f of c.FAM_IDS)for(let i=0;i<10;i++)for(let j=0;j<10;j++){if(i===j)continue;const q=c.fusiona(W(f,c.TYPE_IDS[i],L),W(f,c.TYPE_IDS[j],L)),D=c.modoDe(q,null).duo;assert(D.n&&D.t2===q.t[1]&&c.describeMove(D).length>3);assert(q.mv.length>=3&&q.t.every(t=>t==='forja'||q.mv.some(x=>c.MOVES[x.id].t===t)),'técnicas de los dos elementos '+f+q.t+q.mv.map(x=>x.id));}
  let v=0;const N=2400;for(let i=0;i<N;i++){const f=c.FAM_IDS[i%12],a=R(10),q=(a+1+R(9))%10,lv=[26,34,45][i%3],E=[0,1].map(()=>W(c.FAM_IDS[R(12)],c.TYPE_IDS[R(10)],lv,{br:Object.keys(c.BRANCH)[R(5)]})),z=B([c.fusiona(W(f,c.TYPE_IDS[a],lv),W(f,c.TYPE_IDS[q],lv))],E,{manos:1,foeManos:1+i%2,ai:2});z.g[1].fases=1;for(const u of z.g)u.mx=u.hp=c.vidaMax(E);let t=0;while(!z.over&&t++<200)z.turn(z.think(z.g[0]));if(z.over==='win')v++;}
  console.log('dos almas contra armas con rama:',Math.round(100*v/N)+'%');assert(v/N>.58&&v/N<.78,'la fusión mejora sin romper el juego '+v/N);
 }
 {// una o dos manos: qué cabe con qué, y nadie (ni jugador ni rival) pelea nunca con un par imposible
  const una=['espada','katana','dagas','hacha','guanteletes'],si=(a,b)=>c.caben(W(a,'fuego'),W(b,'agua'));
  for(const a of c.FAM_IDS)for(const b of c.FAM_IDS){const va=una.includes(a)&&(una.includes(b)||b==='escudo')||a==='escudo'&&(una.includes(b)||b==='lanza')||a==='lanza'&&b==='escudo';assert.equal(si(a,b),va,a+'+'+b);if(va)assert(c.estiloDe({f:a},{f:b}).d,a+b);}
  const e=W('escudo','luz',30),h=W('hacha','fuego',30),z=W('mazo','agua',30);assert.equal(c.empunadas([e,h],2)[1],e,'el escudo va en la izquierda');assert.equal(c.empunadas([z,h,e],2)[1],null);assert.equal(c.empunadas([h,z,e],2)[1],e);assert.equal(c.empunadas([h,e],1)[1],null);assert(!c.caben(h,{f:'espada',t:['mito'],ley:'excalibur'}),'una leyenda va sola');
  assert.deepEqual([...c.tandas([z,h,e,W('lanza','rayo'),e],2)].map(t=>[...t].map(w=>w?w.f:0).join()),['mazo,0','hacha,escudo','lanza,escudo']);
  for(let i=0;i<1500;i++){const mk=n=>Array.from({length:n},()=>W(c.FAM_IDS[R(12)],c.TYPE_IDS[R(10)],30)),b=B(mk(5),mk(2+R(4)),{foeManos:1+R(2),ai:2}),n=b.g[1].fases,vio=new Set();let t=0;while(!b.over&&t++<80){b.g[0].hp=b.g[0].mx;vio.add(b.g[1].d.map(w=>w&&w.uid).join());b.turn(t%6===3?{type:'armas',d:[R(5),R(5)]}:b.think(b.g[0]));for(const g of b.g){assert(g.d[0]);assert(!g.d[1]||c.caben(...g.d)&&g.d[0].f!=='escudo',g.d.map(w=>w?.f).join('+'));}}assert.equal(c.tandas(b.g[1].belt,b.o.foeManos).flat().filter(Boolean).length,b.g[1].belt.length,'nadie pierde un arma');}
  // lo que da cada pareja pasa de verdad
  const cuenta=(a,b,foe,f)=>{let n=0;for(let i=0;i<400;i++){const q=B([W(a,'forja',30),W(b,'forja',30)],[W(foe,'forja',30)],{foeK:9});q.g[0].mx=q.g[0].hp=9999;q.think=()=>({type:'move',h:0,mi:-1});n+=f(q.turn({type:'move',h:0,mi:-1}),q)?1:0;}return n/400;};
  const cont=cuenta('espada','escudo','mazo',ev=>ev.some(x=>x.text==='¡Tu guerrero contraataca!')),sin=cuenta('espada','katana','mazo',ev=>ev.some(x=>/contraataca/.test(x.text))),ex=cuenta('katana','dagas','escudo',ev=>ev.some(x=>x.text==='¡Golpeó 2 veces!')),ro=cuenta('hacha','espada','mazo',(ev,q)=>q.g[1].sg.def<0);
  assert(cont>.12&&cont<.35,'contraataque '+cont);assert.equal(sin,0);assert(ex>.12&&ex<.35,'golpe de más '+ex);assert(ro>.2&&ro<.5,'rompe '+ro);
  const p=B([W('espada','fuego',30),W('guanteletes','agua',30)],[W('mazo','luz',30)]),g=p.g[0],D=w=>p.damage(g,p.g[1],MV.embate,w,g.d.indexOf(w)).x,base=D(g.d[1]);g.ult=0;const rem=D(g.d[1])/base;assert(rem>1.35,'el puño remata '+rem);
 }
 {// un rival que evoluciona enseña todas sus partes, una por una, y un arma puede abandonarlo
  for(let N=0;N<40;N++){const F=c.TYPE_IDS.map((t,i)=>W(['espada','hacha','lanza','escudo','dagas','dagas','katana','guanteletes','espada','espada'][i],t,40)),b=B([W('mandoble','luz',95),W('hacha','agua',95)],F,{manos:2,foeManos:2,foeK:.5+N/40,ai:2,evol:[null,{},{},{},{}],suelta:{fase:3,i:6,turnos:2}}),f=b.g[1],vio=[];let t=0,solto=0;assert.equal(f.fases,5);
   while(!b.over&&t++<300){b.g[0].hp=b.g[0].mx;b.g[0].sta=null;for(const w of b.g[0].belt)for(const m of w.mv)m.pp=9;const a=f.fase;for(const e of b.turn(b.think(b.g[0]))){if(e.k==='evol')vio.push(e.i);if(e.k==='suelta')solto++;}assert(f.fase-a<=1,'salta de fase');}
   assert.equal(b.over,'win','se traba en la fase '+f.fase+' con '+f.hp+'/'+f.mx);assert.equal(vio.join(),'1,2,3,4');assert.equal(solto,1);}
 }
 {// reacciones: una por estado, gastan el estado y pegan más. A tiempo: más al pegar, menos al recibir. Dificultad: solo mueve lo del rival
  assert.equal(Object.keys(c.REACCION).sort().join(),Object.keys(c.STATUS).sort().join());const f0=c.RND.f;
  const pega=(o={},tino=0,sta=null,act={type:'move',i:0},hand='fuego')=>{c.RND.f=c.mulberry(11);const b=B([W('espada',hand,30)],[W('mazo','luz',30)],{foeK:9,...o}),g=b.g[act.foe?0:1];b.think=()=>act.foe?{type:'move',mi:0,h:0}:null;if(!act.foe)b.g[1].d[0].mv=[];if(sta)g.sta=sta;const mv=b.g[0].d[0].mv,k=mv.findIndex(m=>MV[m.id].p&&MV[m.id].t===hand);const ev=[];for(const _ of b.pasos(act.foe?{type:'kit'}:{type:'move',h:0,mi:k})){b.tino=tino;}ev.push(...b.flush());return{dm:ev.filter(e=>e.k==='hit').reduce((a,e)=>a+e.dm,0),ev,b};};
  const n=pega(),bien=pega({},1),per=pega({},2);assert(n.dm>0&&bien.dm>n.dm&&per.dm>bien.dm,'a tiempo pega más '+[n.dm,bien.dm,per.dm]);
  const r=pega({},0,'toxina');assert(r.ev.some(e=>e.k==='reac'&&e.n==='Combustión'),'reacción');assert.equal(r.b.g[1].sta===('toxina'),false,'gasta el estado');assert(r.dm>n.dm*1.2);assert(!pega({},0,'quemadura').ev.some(e=>e.k==='reac'),'el fuego no revienta una quemadura');
  const q=(o,t)=>pega(o,t,null,{foe:1}).dm;assert(q({},2)<q({},0),'cubrirse a tiempo');assert(q({dif:0},0)<q({},0)&&q({dif:2},0)>q({},0),'dificultad');assert(pega({dif:2}).b.g[1].mx>n.b.g[1].mx&&pega({dif:0}).b.g[1].mx<n.b.g[1].mx);c.RND.f=f0;
 }
 // simulación masiva
 const cnt={},turns=[],fw={},mw={una:[0,0],resonancia:[0,0],sinergia:[0,0]},gr={};c.FAM_IDS.forEach(f=>fw[f]=[0,0]);
 for(let i=0;i<9000;i++){const lv=[6,14,26,34][i%4],mk=()=>Array.from({length:1+R(3)+(i%3?1:0)},()=>W(c.FAM_IDS[R(12)],c.TYPE_IDS[R(10)],lv,lv>=26?{br:Object.keys(c.BRANCH)[R(5)]}:{}));
  const wild=i%5==0,A=mk(),F=wild?mk().slice(0,2):mk().slice(0,2),b=B(A,F,{manos:1+R(2),foeManos:1+R(2),wild,ai:2,heals:wild?0:0,bag:{sello_b:2,kit:2}});if(!wild){b.g[1].fases=1;b.g[1].mx=b.g[1].hp=c.vidaMax(F);}
  const k0=b.modo(0).k,k1=b.modo(1).k,f0=b.g[0].d[0].f,f1=b.g[1].d[0].f;let t=0;
  while(!b.over&&t++<200){const u=b.g[0],a=wild&&t===4?{type:'item',id:'sello_b',tg:0}:wild&&t===3&&A.length>1?{type:'armas',d:[A.length-1,0]}:wild&&t===5?{type:'item',id:'kit'}:b.think(u),ev=b.turn(a);
   for(const e of ev)if(e.k==='msg')assert(!/undefined|NaN|null/.test(e.text),e.text);for(const g of b.g){assert(g.hp>=0&&g.hp<=g.mx&&Number.isInteger(g.hp),'vida '+g.hp+'/'+g.mx);assert(b.over||g.d[0],'sin arma');assert(g.imp>=0&&g.imp<=3);}}
  if(!b.over)assert(0,'sin fin '+JSON.stringify(b.g.map(g=>[g.hp,g.mx,g.imp,g.sg,g.d.map(w=>w&&w.f+w.t+' '+w.mv.map(m=>m.id+m.pp)),b.think(g)])));if(!wild){cnt[b.over]=(cnt[b.over]||0)+1;turns.push(t);const w=b.over==='win'?0:1;if(k0!==k1){mw[k0][w]++;mw[k1][1-w]++;}if(k0==='una'&&k1==='una'){fw[f0][w]++;fw[f1][1-w]++;}}}
 const pc=([w,l])=>Math.round(100*w/(w+l))+'%';console.log('OK motor',cnt,'turnos medios',(turns.reduce((a,b)=>a+b)/turns.length).toFixed(1));console.log(Object.entries(mw).map(([k,v])=>k+' '+pc(v)).join('  '));console.log(Object.entries(fw).map(([k,v])=>k+' '+pc(v)).join('  '));
 for(const k in mw){const v=mw[k][0]/(mw[k][0]+mw[k][1]);assert(v>.4&&v<.6,'modo desbalanceado '+k+' '+v);}
}
