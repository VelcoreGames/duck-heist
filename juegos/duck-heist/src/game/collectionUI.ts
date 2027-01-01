import { COLLECTION_TABS, collectionEntries, type CatalogEntry } from './catalog';
import { RARITY_COLORS, SYNERGIES } from './data';
import { drawItemIcon } from './itemArt';
import { pintaRetrato } from '../jefes/pinta/retrato';
import { drawDuckSkin } from './sprites';
import type { GameEngine } from './types';
import { pintaChico } from '../guardias/chico';
import { MEDIDAS } from '../guardias/medidas';
import { visteDe } from '../guardias/quien';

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
export function pintarFicha(c:CanvasRenderingContext2D,entry:CatalogEntry,x:number,y:number,size:number,f:number,unknown=false,silueta=false,facha?:string) {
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
  if(entry.category==='bosses'){pintaRetrato(c,entry.id,x,y,size,{sinLuz:silueta});return;}
  c.save();c.globalAlpha=unknown?.22:1;
  if(entry.category==='skins'){c.translate(x+size/2,y+size/2);c.scale(size/40,size/40);drawDuckSkin(c,-8,-8,f,entry.id);}
  else {
    // Parado en su base y del tamaño que quepa: los altos, un poco más chicos.
    const casa=visteDe(entry.id,facha),[,,alto]=MEDIDAS[casa][entry.id]??[16,50,50],k=size/Math.max(56,alto+6);
    c.translate(x+size/2,y+size*.5+(alto*k)*.5);c.scale(k,k);pintaChico(c,entry.id,0,0,{t:f/60,mira:-1,estilo:casa});
  }
  c.restore();
}