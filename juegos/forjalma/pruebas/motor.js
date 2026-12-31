const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['01-core','02-datos','03-armas','04-combate-motor'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8')).join('\n');
const ctx={console,Math,Date,Object,Set,parseInt,performance};vm.createContext(ctx);
vm.runInContext(src+`;Object.assign(globalThis,{TYPES,TYPE_IDS,typeMult,FAM,FAM_IDS,famMult,MOVES,describeMove,estiloDe,mkWeapon,maxHp,baseStat,Battle,wName,gainXp,evolve,repair,ITEMS,BRANCH,RND,mulberry,canEvolve,xpFor,learnset,setBranch,alive})`,ctx);
module.exports=ctx;
if(require.main===module){
 const assert=require('assert');const c=ctx;c.RND.f=c.mulberry(7);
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
 // estilos: cada pareja de armas tiene uno, sin importar el orden, y se pierde al quedar una mano vacía
 for(const a of c.FAM_IDS)for(const b of c.FAM_IDS){const e=c.estiloDe({f:a},{f:b});assert(e&&e.n,a+b);assert.equal(e,c.estiloDe({f:b},{f:a}));}
 {const W=(f)=>c.mkWeapon(f,'forja',20,{iv:10}),m=[W('mazo'),W('hacha')],b=new c.Battle({n:2,mine:m,foe:[W('espada')],foeName:'X'}),u=b.act[0][0],con=b.stat(u,'atq');assert.equal(b.estilo(0).n,'Doble martillo');assert.equal(b.estilo(1),null);m[1].hp=0;assert.equal(b.estilo(0),null);assert(Math.abs(con/b.stat(u,'atq')-1.12)<.02,'bono '+con/b.stat(u,'atq'));}
 // simulación masiva
 let stats={};const cnt={win:0,lose:0},turns=[];const fw={};c.FAM_IDS.forEach(f=>fw[f]=[0,0]);
 for(let i=0;i<9000;i++){const n=2,lv=[6,14,26,34][i%4];const mk=()=>{const k=1+i%4;return Array.from({length:k},()=>c.mkWeapon(c.FAM_IDS[Math.floor(c.RND.f()*12)],c.TYPE_IDS[Math.floor(c.RND.f()*10)],lv,lv>=26?{br:Object.keys(c.BRANCH)[Math.floor(c.RND.f()*5)]}:{}))};
  const A=mk(),B=mk();const b=new c.Battle({n,wild:i%5==0,mine:A,foe:B,foeName:'X',ai:2,heals:1,bag:{sello_b:2,kit:2}});let t=0;
  while(!b.over&&t++<200){const acts=b.act[0].map((u,k)=>{if(!b.ok(u))return null;if(b.wild&&t==4&&k==0)return{type:'item',id:'sello_b',tg:0};if(t==3&&k==0&&b.bench(0).length)return{type:'swap',to:b.bench(0)[0].i};return b.think(u)});
   const ev=b.turn(acts);for(const e of ev)if(e.k==='msg')assert(!/undefined|NaN|null/.test(e.text),e.text);
   if(!b.over)for(const k of b.needs())b.sendIn(0,k,b.bench(0)[0]);b.flush();
   for(const s of[0,1])for(const u of b.team[s]){assert(u.w.hp>=0&&u.w.hp<=c.maxHp(u.w),'hp '+u.w.hp+'/'+c.maxHp(u.w));assert(Number.isInteger(u.w.hp))}}
  assert(b.over,'sin fin');if(!b.wild){cnt[b.over]=(cnt[b.over]||0)+1;turns.push(t);if(A.length==1&&B.length==1){fw[A[0].f][b.over==='win'?0:1]++;fw[B[0].f][b.over==='win'?1:0]++}}}
 console.log('OK motor',cnt,'turnos medios',(turns.reduce((a,b)=>a+b)/turns.length).toFixed(1));
 console.log(Object.entries(fw).map(([f,[w,l]])=>f+' '+(100*w/(w+l)).toFixed(0)+'%').join('  '));
}
