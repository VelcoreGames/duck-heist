import { COLLECTION_TABS, collectionEntries, type CatalogEntry } from './catalog';
import { esDelTren } from '../tren/pinta/jefes';
import { BOSSES } from './bossExpansion';
import { RARITY_COLORS, SYNERGIES } from './data';
import { drawItemIcon } from './itemArt';
import { drawBoss, drawDuckSkin, drawPoliciaPato, drawPoliciaRapido, drawPoliciaEscopeta, drawPoliciaAntidisturbios, drawDronPolicial, drawGuardGoose, drawSecurityPigeon, drawToasterTurret, drawRollingBagel, drawEvilCroissant, drawBankerChicken } from './sprites';
import type { GameEngine } from './types';
import { SPECIAL_ENEMIES,drawTacticalEnemy } from './tacticalSprites';

export function collectionViewEntries(e:GameEngine) {
  let list=[...collectionEntries(e.collectionTab)];
  if(e.collectionFilter==='known') list=list.filter(i=>known(e,i));
  else if(e.collectionFilter==='unknown') list=list.filter(i=>!known(e,i));
  if(e.collectionSort==='name') list.sort((a,b)=>a.name.localeCompare(b.name,'es'));
  else if(e.collectionSort==='rarity') list.sort((a,b)=>b.rarity-a.rarity||a.name.localeCompare(b.name,'es'));
  return list;
}
export function cycleCollectionFilter(e:GameEngine) {
  const values:GameEngine['collectionFilter'][]=['all','known','unknown'];
  e.collectionFilter=values[(values.indexOf(e.collectionFilter)+1)%values.length];
  e.collectionIndex=0;e.collectionScroll=0;
}
export function cycleCollectionSort(e:GameEngine) {
  const values:GameEngine['collectionSort'][]=['default','name','rarity'];
  e.collectionSort=values[(values.indexOf(e.collectionSort)+1)%values.length];
  e.collectionIndex=0;e.collectionScroll=0;
}
export function collectionTab(e:GameEngine,index:number) {
  const n=COLLECTION_TABS.length;
  e.collectionTab=COLLECTION_TABS[(index+n)%n].id;e.collectionIndex=0;e.collectionScroll=0;
}
export function known(e:GameEngine,entry:CatalogEntry) {
  return entry.category==='skins'?e.unlockedSkins.includes(entry.id):e.discovered[entry.category].includes(entry.id);
}
/** Solo el dibujo de la pieza, sin pedestal. Lo usan también los menús. */
export function pintarFicha(c:CanvasRenderingContext2D,entry:CatalogEntry,x:number,y:number,size:number,f:number,unknown=false) {
  const accent=unknown?'#53686d':RARITY_COLORS[entry.rarity]??'#9abf9f';
  if(entry.category==='items' || entry.category==='weapons') { drawItemIcon(c,x,y,unknown?'mystery':entry.id,size,accent,unknown);return; }
  if(entry.category==='synergies') {
    const def=SYNERGIES.find(s=>s.id===entry.id);
    if(unknown||!def){drawItemIcon(c,x,y,'mystery',size,'#9b7bb8',true);return;}
    const sub=Math.max(12,Math.floor(size*.68));
    drawItemIcon(c,x,y+Math.floor(size*.18),def.requires[0]??'mystery',sub,'#c39be0');
    drawItemIcon(c,x+Math.floor(size*.32),y,def.requires[1]??'mystery',sub,'#8fb7c8');
    return;
  }
  c.save();c.translate(x+size/2,y+size/2);c.scale(size/40,size/40);c.globalAlpha=unknown?.22:1;
  if(entry.category==='skins') drawDuckSkin(c,-8,-8,f,entry.id);
  // Los del tren traen los brazos llenos y son más anchos: caben enteros y centrados.
  else if(entry.category==='bosses'&&esDelTren(entry.id)) { const t=BOSSES[entry.id].size;c.scale(.51,.51);drawBoss(c,-t/2,14-t/2,entry.id,f,1,1,false); }
  else if(entry.category==='bosses') { c.scale(.68,.68);drawBoss(c,-18,-10,entry.id,f,1,1,false); }
  else if(SPECIAL_ENEMIES.has(entry.id))drawTacticalEnemy(c,entry.id,-9,-9,f);
  else switch(entry.id) {
    case 'policia_pato':drawPoliciaPato(c,-8,-8,f,false,1);break;
    case 'policia_rapido':drawPoliciaRapido(c,-7,-7,f,false,1);break;
    case 'policia_escopeta':drawPoliciaEscopeta(c,-9,-9,f,false,1,0);break;
    case 'policia_antidisturbios':drawPoliciaAntidisturbios(c,-11,-11,f,false,{x:0,y:1},false);break;
    case 'dron_policial':drawDronPolicial(c,-8,-8,f,false);break;
    case 'guard_goose':drawGuardGoose(c,-10,-10,f,false);break;
    case 'security_pigeon':drawSecurityPigeon(c,-8,-8,f,false);break;
    case 'toaster_turret':drawToasterTurret(c,-10,-10,f,false);break;
    case 'rolling_bagel':drawRollingBagel(c,-8,-8,f,false);break;
    case 'evil_croissant':drawEvilCroissant(c,-8,-8,f,false);break;
    case 'banker_chicken':drawBankerChicken(c,-8,-8,f,false);break;
  }
  c.restore();
}