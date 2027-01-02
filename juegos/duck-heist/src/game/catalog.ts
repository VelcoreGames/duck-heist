import { TODOS as GENTE_DEL_TREN } from '../tren/gente';
import { ITEMS, ACTIVE_ITEMS, WEAPONS, ENEMIES, BOSSES, SUBBOSSES, MINIBOSSES, SKINS, FLAVOR, SYNERGIES } from './data';
import { ITEM_ART, getIconPixels } from './itemArt';
import { hasHeldWeapon } from './heldWeapons';
import { ACTIVE_RULES, FOODS, PASSIVE_RULES } from './itemRules';

export type CollectionCategory = 'items' | 'weapons' | 'bosses' | 'enemies' | 'skins' | 'synergies';
export const COLLECTION_TABS: { id:CollectionCategory; name:string }[] = [
  {id:'items',name:'OBJETOS'}, {id:'weapons',name:'ARMAS'}, {id:'enemies',name:'ENEMIGOS'},
  {id:'bosses',name:'JEFES'}, {id:'skins',name:'ASPECTOS'}, {id:'synergies',name:'SINERGIAS'},
];
export interface CatalogEntry {
  id:string; name:string; description:string; flavor:string; rarity:number;
  category:CollectionCategory; sprite:string; mechanic:string;
}
const enemyInfo: Record<string,string> = {
  chaser_shooter:'Se acerca y dispara. Esquiva sus balas lentas.', swarmer:'Rápido e imprevisible. No dejes que te rodee.',
  shotgunner:'Avisa antes de disparar perdigones. Mantén tu distancia.', shielded:'Bloquea por delante. Rodéalo durante su carga y recuperación.',
  drone:'Sobrevuela obstáculos y dispara ráfagas.', shooter:'Mantiene distancia y dispara.',
  chaser:'Persigue al pato sin descanso.', turret:'No se mueve. Busca cobertura entre disparos.', roller:'Rebota por la sala. Vigila su trayectoria.',
  sniper:'Fija una mira durante 1 s antes de disparar. El tiro causa 2 de daño.',
  medic:'Cura aliados cercanos cada 2.5 s. Es débil cuando está solo.',
  captain:'Aumenta la velocidad y cadencia de policías cercanos. Derrótalo primero.',
  k9:'Anuncia su carga y queda vulnerable después. Es un ganso, no un perro.',
  camera:'Activa refuerzos si no la destruyes en 9 s.',
  grenadier:'Marca el suelo y lanza una granada a donde vas. No predice perfecto.',
  baton:'Se acerca por un costado y carga. Queda vulnerable al fallar.',
  atm:'Lento. Dispara monedas. Al caer suelta migajas extra.',
  mobileCam:'Recorre las paredes. Si te ve un rato, llama refuerzos.',
  caja:'Cerrada rebota las balas. Dale cuando se abre a escupir monedas: recibe el doble.',
  gemelo:'Van en pareja y los une un rayo. Si tumbas a uno, el otro se apaga.',
  real:'Su alabarda desvía lo que le llega de frente. Dale por los lados, por detrás o cuando la baja.',
  cisne:'Cruza la sala en curvas y al girar suelta cinco plumas. Aguanta poco, pero cuesta atinarle.',
  cargador:'Empuja sus maletas por delante y embiste. Aguantan cinco tiros; o dale por la espalda.',
  cartera:'Sus cartas van y regresan por el mismo camino. Hazte a un lado dos veces.',
  revisor:'Corre a perforarte el boleto: además del golpe, prende una sirena. Tírale antes de que llegue.',
  dormilon:'Duerme en su lugar. Si disparas cerca, despierta y suelta plumas. Dormido no cierra la puerta.',
  mesero:'Se barre de panza en línea recta y lanza platos que rebotan una vez. Al frenar queda tirado un segundo.',
  gallo_sarten:'Con el sartén arriba te regresa las balas. Tírale cuando lo baja, y no pises su crepé.',
  carbonero:'Avienta cinco brasas que se quedan dos segundos en el piso. No te quedes quieto.',
  guardagujas:'No ataca. Con su farol verde los demás corren y disparan más. Primero a ella.',
};
export const CATALOG: CatalogEntry[] = [
  ...Object.values({...ITEMS,...ACTIVE_ITEMS}).map(i=>({
    id:i.id,name:i.name,description:i.description,flavor:i.flavor ?? FLAVOR[i.id] ?? '',rarity:i.rarity,
    category:'items' as const,sprite:i.id,mechanic:i.passive?'PASIVO · Se aplica al recoger':'ACTIVO · Usa el control de objeto activo',
  })),
  ...Object.entries(FOODS).map(([id,f])=>({id,name:f.name,description:f.description,flavor:f.flavor,rarity:f.rarity,
    category:'items' as const,sprite:id,mechanic:'COMIDA · Recupera corazones al recoger'})),
  ...Object.values(WEAPONS).map(w=>({id:w.id,name:w.name,description:w.special,flavor:FLAVOR[w.id] ?? '',rarity:w.rarity,category:'weapons' as const,sprite:w.id,mechanic:'ARMA · Cambia con la rueda'})),
  ...Object.values({...BOSSES,...SUBBOSSES,...MINIBOSSES}).map(b=>({id:b.id,name:b.name,description:b.subtitle,flavor:BOSSES[b.id]?.sucursal?'Guarda los ahorros de toda la sucursal.':BOSSES[b.id]?.tren!==undefined?'Lo encuentras en el tren del pan. Y él a ti.':BOSSES[b.id]?'El banco tiene un problema contigo.':'Un problema menor. Con peor humor.',rarity:BOSSES[b.id]?4:SUBBOSSES[b.id]?3:2,category:'bosses' as const,sprite:b.id,mechanic:BOSSES[b.id]?.tren!==undefined?`JEFE DEL TREN · Tramo ${BOSSES[b.id].tren!+1} · 3 fases`:BOSSES[b.id]?'JEFE DE PISO · 3 fases · Botín garantizado':SUBBOSSES[b.id]?'SUBJEFE · 2 fases · Encuentro de alto riesgo':'MINIJEFE · Enrage · Riesgo y recompensa'})),
  ...Object.values(ENEMIES).map(e=>({id:e.id,name:e.name,description:enemyInfo[e.behavior],flavor:'Empleado del mes. En detenciones.',rarity:0,category:'enemies' as const,sprite:e.id,mechanic:GENTE_DEL_TREN.includes(e.id)?'GENTE DEL TREN':'SEGURIDAD DEL BANCO'})),
  ...SKINS.filter(s=>!s.temporada).map(s=>({id:s.id,name:s.name,description:s.description,flavor:'Solo cambia tu estilo, nunca tus estadísticas.',rarity:s.cost>=500||s.gana?4:1,category:'skins' as const,sprite:s.id,mechanic:s.gana?'COSMÉTICO · Se gana en el tren':`COSMÉTICO · ${s.cost} monedas doradas`})),
  ...SYNERGIES.map(s=>({id:s.id,name:s.name,description:s.flavor,flavor:'Combina piezas concretas durante una partida para activarla.',rarity:3,category:'synergies' as const,sprite:s.requires[0] ?? 'mystery',mechanic:'SINERGIA · '+s.requires.join(' + ')})),
];

export function collectionEntries(category:CollectionCategory) { return CATALOG.filter(c=>c.category===category); }

// A inspectable manifest, not a hand-maintained list of supposedly valid IDs.
export function auditContent() {
  const obtainables = [
    ...Object.values({...ITEMS,...ACTIVE_ITEMS}).map(i=>({id:i.id,name:i.name,description:i.description,rarity:i.rarity,sprite:i.sprite,category:i.category,effect:i.effect,pickup:i.pickupBehavior})),
    ...Object.values(WEAPONS).map(w=>({id:w.id,name:w.name,description:w.special,rarity:w.rarity,sprite:w.id,category:'weapon',effect:w.projectileType,pickup:'two-slot-transaction'})),
    ...Object.entries(FOODS).map(([id,f])=>({id,name:f.name,description:f.description,rarity:f.rarity,sprite:id,category:'healing',effect:`heal:${f.heal}`,pickup:'contact-if-injured'})),
    ...['crumb','golden_crumb'].map(id=>({id,name:id==='crumb'?'MIGAJAS':'MONEDAS DORADAS',description:'Moneda de atraco',rarity:id==='crumb'?0:4,sprite:id,category:'currency',effect:id==='crumb'?'temporary':'permanent',pickup:'magnet'})),
  ];
  const issues:string[] = [];
  for(const item of obtainables) {
    for(const field of ['id','name','description','sprite','category','effect','pickup'] as const) if(!item[field]) issues.push(`${item.id}: ${field}`);
    if (!ITEM_ART[item.id] && !hasHeldWeapon(item.id)) issues.push(`${item.id}: missing custom art`);
    if (getIconPixels(item.id).filter(Boolean).length < 16) issues.push(`${item.id}: blank art`);
    if (item.rarity < 0 || item.rarity > 4) issues.push(`${item.id}: invalid rarity`);
  }
  for(const id of Object.keys(ITEMS)) if(!PASSIVE_RULES[id]) issues.push(`${id}: missing passive rule`);
  for(const id of Object.keys(ACTIVE_ITEMS)) if(!ACTIVE_RULES[id]) issues.push(`${id}: missing active rule`);
  return { count:obtainables.length, issues, entries:obtainables };
}