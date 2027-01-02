// Expansión masiva de jefes para Duck Heist.
// Cada enemigo nuevo recibe una firma de combate data-driven única.

import { COCHINITO } from '../sucursal/ficha';
import { JEFES_TREN } from '../tren/fichasJefes';

export type BossTier='mini'|'sub'|'boss';
export type BossFamily='command'|'finance'|'bakery'|'tech'|'riot'|'war'|'wealth'|'vault';
export type BossAttackKind='fan'|'ring'|'spiral'|'crossfire'|'cage'|'mines'|'lanes'|'rush'|'summon'|'sniper'|'nova'|'warp';
export type BossMobility='hunter'|'orbit'|'skirmish'|'fortress'|'ambush';
export type BossCombatRole=
  |'artillery'|'duelist'|'bulwark'|'swarm'|'sniper'|'storm'
  |'warden'|'charger'|'vortex'|'executioner'|'reactor'|'trickster';

export interface BossPatternDef {
  signature:string;
  sequence:BossAttackKind[];
  projectile:string;
  altProjectile:string;
  support:string[];
  mobility:BossMobility;
  tempo:number;
  count:number;
  spread:number;
  speed:number;
  phaseShift:number;
  hazardRadius:number;
  orbitBias:number;
}

export interface BossDef {
  id:string;name:string;subtitle:string;
  hp:number;speed:number;size:number;phases:number;
  family:BossFamily;accent:string;secondary:string;
  pattern:BossPatternDef;
  floorBand:number;
  /** Índice visual único dentro de su jerarquía: evita repetir siluetas completas. */
  visualIndex:number;
  /** Escala visual y hurtbox elíptica propias del encuentro. */
  scaleX:number;scaleY:number;hitboxW:number;hitboxH:number;
  /** Algunos encuentros son estructuras gigantes que dominan la arena sin perseguir. */
  stationary?:boolean;
  /** Rol de combate: cambia armas, ritmo, movimiento, efectos y lectura visual. */
  role:BossCombatRole;
  /** Variante 0-3 del rol. Modifica geometría y firma sin duplicar el encuentro. */
  roleVariant:number;
  /** Orden de ataques por fase para encuentros icónicos. Mantiene una coreografía reconocible sin repetir siempre lo mismo. */
  phaseAttackPlan?:number[][];
  legacy?:boolean;
  finalBoss?:boolean;
  /** Jefe del tren del pan: su tramo, contando desde cero. No sale en ningún otro lado. */
  tren?:number;
  /** El de la sucursal: solo sale en su último piso. */
  sucursal?:boolean;
}

type Seed=[string,string,BossFamily,string,boolean?];

export const BOSS_FAMILY_STYLE:Record<BossFamily,{accent:string;secondary:string;projectile:string;altProjectile:string;support:string[]}> = {
  // Paletas de facción v2: cada familia debe leerse por silueta y material
  // incluso antes de que el jugador lea el nombre del encuentro.
  command:{accent:'#4f8bd7',secondary:'#e5b954',projectile:'enemy_bullet',altProjectile:'buckshot',support:['policia_pato','policia_rapido','policia_capitan']},
  finance:{accent:'#4fa58d',secondary:'#d9b45b',projectile:'coin_proj',altProjectile:'briefcase',support:['banker_chicken','policia_pato','policia_capitan']},
  bakery:{accent:'#d9874d',secondary:'#ffd27a',projectile:'dough_ball',altProjectile:'toast',support:['evil_croissant','rolling_bagel','toaster_turret']},
  tech:{accent:'#48c7df',secondary:'#ef5e62',projectile:'drone_shot',altProjectile:'enemy_bullet',support:['dron_policial','security_camera','camara_movil']},
  riot:{accent:'#71889a',secondary:'#4f76a8',projectile:'enemy_bullet',altProjectile:'buckshot',support:['policia_antidisturbios','policia_escopeta','ganso_k9']},
  war:{accent:'#79866b',secondary:'#d85f50',projectile:'buckshot',altProjectile:'enemy_bullet',support:['policia_rapido','policia_escopeta','policia_capitan']},
  wealth:{accent:'#d5aa3f',secondary:'#f0df9b',projectile:'coin_proj',altProjectile:'briefcase',support:['banker_chicken','policia_capitan','policia_medico']},
  vault:{accent:'#7c74cf',secondary:'#58cfc2',projectile:'drone_shot',altProjectile:'coin_proj',support:['security_camera','dron_policial','policia_antidisturbios']},
};

const ATTACKS:BossAttackKind[]=['fan','ring','spiral','crossfire','cage','mines','lanes','rush','summon','sniper','nova','warp'];
const MOBILITY:BossMobility[]=['hunter','orbit','skirmish','fortress','ambush'];
const COMBAT_ROLES:BossCombatRole[]=[
  'artillery','duelist','bulwark','swarm','sniper','storm',
  'warden','charger','vortex','executioner','reactor','trickster',
];

function combatRoleFor(tier:BossTier,index:number):BossCombatRole {
  // La rotación cambia por jerarquía para que el mismo índice de miniboss,
  // subjefe y jefe no repita rol. En 48 entradas cada rol aparece 4 veces,
  // pero con variante, familia y secuencia de ataques distintas.
  const offset=tier==='mini'?0:tier==='sub'?5:9;
  return COMBAT_ROLES[(index*5+offset)%COMBAT_ROLES.length];
}

function permutationCount(n:number,k:number){
  let total=1;for(let i=0;i<k;i++)total*=n-i;return total;
}

function uniqueAttackSequence(tier:BossTier,index:number,wanted:number):BossAttackKind[] {
  // Codifica el índice como una k-permutación. Para los primeros 48 índices
  // garantiza secuencias distintas sin depender del azar ni de la seed de la partida.
  const pool=[...ATTACKS];
  const total=permutationCount(pool.length,wanted);
  const firstBlock=permutationCount(pool.length-1,wanted-1);
  // Saltos coprimos al espacio de permutaciones reparten también el primer ataque,
  // evitando que docenas de jefes comiencen con la misma apertura.
  const step=firstBlock-1;
  let rank=(index*step+(tier==='mini'?0:tier==='sub'?137:281))%total;
  const sequence:BossAttackKind[]=[];
  for(let pos=0;pos<wanted;pos++){
    const block=permutationCount(pool.length-1,wanted-pos-1);
    const choice=block>0?Math.floor(rank/block):0;
    rank=block>0?rank%block:0;
    sequence.push(pool.splice(choice,1)[0]);
  }
  return sequence;
}

function patternFor(tier:BossTier,index:number,family:BossFamily):BossPatternDef {
  const salt=tier==='mini'?0:tier==='sub'?4:8;
  const wanted=tier==='mini'?4:tier==='sub'?5:6;
  // La secuencia base conserva la k-permutación única por encuentro. La
  // identidad de familia se añade por proyectiles, apoyos y bossSignatureAttack;
  // no sacrificamos variedad entre jefes de la misma familia.
  const sequence=uniqueAttackSequence(tier,index,wanted);
  const style=BOSS_FAMILY_STYLE[family];
  const mobility=MOBILITY[(index*2+salt)%MOBILITY.length];
  const tempo=Number((.82+(index%7)*.045+(tier==='mini'?.04:tier==='boss'?-0.035:0)).toFixed(3));
  const count=3+(index%5)*2+(tier==='boss'?2:tier==='sub'?1:0);
  const spread=Number((.08+(index%6)*.022).toFixed(3));
  const speed=Number((2.45+(index%7)*.18+(tier==='boss'?.15:0)).toFixed(2));
  const phaseShift=1+(index%3);
  const hazardRadius=15+(index%5)*3+(tier==='boss'?3:tier==='sub'?1:0);
  const orbitBias=Number((((index%7)-3)*.075).toFixed(3));
  return {
    signature:[tier,index+1,family,mobility,...sequence,tempo,count,spread,speed,phaseShift,hazardRadius,orbitBias].join(':'),
    sequence,projectile:style.projectile,altProjectile:style.altProjectile,support:[...style.support],
    mobility,tempo,count,spread,speed,phaseShift,hazardRadius,orbitBias,
  };
}

const LEGACY_STATS:Record<string,Partial<BossDef>>={
  // Los encuentros clásicos reciben perfiles explícitos para que tampoco
  // compartan la silueta genérica del sistema anterior.
  tax_collector:{hp:125,speed:1.9,size:27,scaleX:.74,scaleY:1.38},
  sargento_migajas:{hp:135,speed:1.35,size:32,scaleX:1.42,scaleY:.80},
  dron_centinela:{hp:145,speed:1.55,size:30,scaleX:1.48,scaleY:.70},
  panadero_loco:{hp:150,speed:1.25,size:31,scaleX:1.05,scaleY:1.18},
  head_baker:{hp:190,speed:1.18,size:38,scaleX:.90,scaleY:1.36,role:'reactor',roleVariant:0,phaseAttackPlan:[[1,0,2],[3,1,2,0]]},
  el_auditor:{hp:185,speed:1.24,size:34,scaleX:.68,scaleY:1.52,role:'executioner',roleVariant:1,phaseAttackPlan:[[1,0,2],[3,1,0,2]]},
  ganso_antidisturbios:{hp:220,speed:.88,size:43,scaleX:1.52,scaleY:.80,role:'bulwark',roleVariant:2,phaseAttackPlan:[[0,2,1],[3,0,2,1]]},
  cajero_3000:{hp:230,speed:.06,size:50,scaleX:1.60,scaleY:.84,stationary:true,role:'artillery',roleVariant:3,phaseAttackPlan:[[1,0,2],[3,1,2,0]]},
  captain_honk:{hp:260,speed:1.5,size:40,scaleX:1.00,scaleY:1.20,role:'swarm',roleVariant:0,phaseAttackPlan:[[2,0,1],[3,2,0,1],[4,2,3,1,0]]},
  comisario_pico_duro:{hp:300,speed:1.34,size:39,scaleX:.82,scaleY:1.34,role:'executioner',roleVariant:1,phaseAttackPlan:[[2,0,1],[3,0,2,1],[4,0,3,2,1]]},
  toaster_9000:{hp:340,speed:.06,size:58,scaleX:1.64,scaleY:.80,stationary:true,role:'reactor',roleVariant:2,phaseAttackPlan:[[1,0,2],[3,1,0,2],[4,3,1,0,2]]},
  general_ganso:{hp:380,speed:1.10,size:46,scaleX:.82,scaleY:1.40,role:'charger',roleVariant:3,phaseAttackPlan:[[0,1,2],[3,0,2,1],[4,0,3,2,1]]},
  don_levadura:{hp:360,speed:.82,size:54,scaleX:1.34,scaleY:1.22,role:'vortex',roleVariant:0,phaseAttackPlan:[[1,0,2],[3,1,0,2],[4,1,3,2,0]]},
  director_seguridad:{hp:420,speed:.06,size:64,scaleX:1.70,scaleY:.92,stationary:true,role:'warden',roleVariant:1,phaseAttackPlan:[[2,0,1],[3,2,1,0],[4,3,2,1,0]]},
};

function build(seed:Seed,index:number,tier:BossTier):BossDef {
  const [id,name,family,subtitle,legacy]=seed;
  const band=Math.min(4,Math.floor(index/10)),slot=index%10;
  const style=BOSS_FAMILY_STYLE[family];
  const pattern=patternFor(tier,index,family);
  const hp=tier==='mini'?122+band*13+slot*4:tier==='sub'?184+band*20+slot*6:255+band*34+slot*9;
  const baseSpeed=tier==='mini'?1.22+(slot%5)*.12:tier==='sub'?1.02+(slot%5)*.09:.92+(slot%5)*.085;
  const baseSize=tier==='mini'?25+(slot%3):tier==='sub'?30+(slot%4):35+(slot%5);

  // Seis perfiles corporales radicalmente distintos. Junto con 12 rigs y 4
  // placas frontales, los primeros 48 encuentros de cada tier no comparten
  // la misma silueta completa.
  const profile=index%6;
  const proportions=[
    [.78,1.32], // alto / ejecutor
    [1.38,.78], // ancho / tanque
    [1.08,1.08],// redondo / dron
    [.90,.94],  // compacto / cazador
    [1.46,1.12],// coloso
    [.72,1.46], // torre / francotirador
  ][profile] as [number,number];

  const role=combatRoleFor(tier,index);
  const roleVariant=Math.floor(index/12)%4;
  const fortress=pattern.mobility==='fortress'||role==='bulwark'||role==='artillery';
  const stationary=(role==='artillery'||role==='bulwark'||fortress) && (tier!=='mini' || index%2===0);
  const giant=stationary || profile===4 || role==='reactor';
  const roleSize=(role==='sniper'||role==='duelist')?0.94:(role==='bulwark'||role==='reactor')?1.1:1;
  const size=Math.round(baseSize*(giant?(tier==='boss'?1.28:tier==='sub'?1.2:1.12):1)*roleSize);
  const scaleX=proportions[0]*(role==='charger'?1.12:role==='sniper'?0.88:1);
  const scaleY=proportions[1]*(role==='sniper'?1.15:role==='bulwark'?0.9:1);
  const hitboxW=Math.max(18,Math.round(size*scaleX*.88));
  const hitboxH=Math.max(18,Math.round(size*scaleY*.84));
  const roleSpeed=role==='charger'?1.14:role==='duelist'?1.08:role==='sniper'?0.95:1;
  const speed=stationary?0.06:baseSpeed*roleSpeed;

  const base:BossDef={
    id,name,subtitle,hp,speed,size,phases:tier==='mini'?1:tier==='sub'?2:3,
    family,accent:style.accent,secondary:style.secondary,
    pattern,floorBand:band,visualIndex:index,scaleX,scaleY,hitboxW,hitboxH,stationary,
    role,roleVariant,legacy,
  };
  const merged={...base,...(LEGACY_STATS[id]??{})};
  // Si un legado cambia size, su hurtbox debe seguir la nueva silueta.
  merged.hitboxW=Math.max(18,Math.round(merged.size*merged.scaleX*.88));
  merged.hitboxH=Math.max(18,Math.round(merged.size*merged.scaleY*.84));
  return merged;
}

const MINI_SEEDS:Seed[]=[
  [
    "tax_collector",
    "EL RECAUDADOR",
    "finance",
    "Maletines, cobros y multas de área",
    true
  ],
  [
    "sargento_migajas",
    "SARGENTO MIGAJAS",
    "war",
    "Escopeta, carga y refuerzos",
    true
  ],
  [
    "dron_centinela",
    "DRON CENTINELA",
    "tech",
    "Anillos, barridos y microdrones",
    true
  ],
  [
    "panadero_loco",
    "EL PANADERO LOCO",
    "bakery",
    "Bombas de masa y zonas de horno",
    true
  ],
  [
    "cobrador_nocturno",
    "COBRADOR NOCTURNO",
    "finance",
    "Deudas marcadas · ráfagas cerradas · retirada súbita"
  ],
  [
    "teniente_tostada",
    "TENIENTE TOSTADA",
    "command",
    "Formación corta · fuego cruzado · carga disciplinada"
  ],
  [
    "sabueso_de_caja",
    "SABUESO DE CAJA",
    "riot",
    "Persecución feroz · cerco móvil · mordida de choque"
  ],
  [
    "cajero_fantasma",
    "CAJERO FANTASMA",
    "tech",
    "Teletransporte corto · monedas rápidas · emboscada digital"
  ],
  [
    "inspectora_miga",
    "INSPECTORA MIGA",
    "finance",
    "Auditoría móvil · minas de recibos · disparos de precisión"
  ],
  [
    "granadero_mantequilla",
    "GRANADERO MANTEQUILLA",
    "war",
    "Bombardeo resbaladizo · abanicos · avance agresivo"
  ],
  [
    "chef_de_guardia",
    "CHEF DE GUARDIA",
    "bakery",
    "Masa caliente · jaulas de horno · persecución corta"
  ],
  [
    "dron_avispa",
    "DRON AVISPA",
    "tech",
    "Picadas rápidas · espiral eléctrica · reposicionamiento"
  ],
  [
    "cabo_candado",
    "CABO CANDADO",
    "command",
    "Bloqueo de rutas · ráfagas · entrada por sorpresa"
  ],
  [
    "corredor_de_valores",
    "CORREDOR DE VALORES",
    "wealth",
    "Monedas veloces · órbitas doradas · salto de mercado"
  ],
  [
    "ganso_de_cobranza",
    "GANSO DE COBRANZA",
    "riot",
    "Empuje frontal · muro de plumas · presión continua"
  ],
  [
    "tostador_tactico",
    "TOSTADOR TÁCTICO",
    "tech",
    "Líneas calientes · doble anillo · sobrecarga breve"
  ],
  [
    "contador_rojo",
    "CONTADOR ROJO",
    "finance",
    "Cuentas explosivas · abanico fino · jaula fiscal"
  ],
  [
    "hornero_fugitivo",
    "HORNERO FUGITIVO",
    "bakery",
    "Carreras impredecibles · minas de masa · llamaradas"
  ],
  [
    "centinela_boveda",
    "CENTINELA DE BÓVEDA",
    "vault",
    "Barrido de bóveda · pulso radial · defensa orbital"
  ],
  [
    "patrullero_brioche",
    "PATRULLERO BRIOCHE",
    "command",
    "Patrulla en arco · refuerzo rápido · ráfaga de cobertura"
  ],
  [
    "alguacil_bagel",
    "ALGUACIL BAGEL",
    "war",
    "Carga circular · metralla · cerco de choque"
  ],
  [
    "robot_cobrador",
    "ROBOT COBRADOR",
    "tech",
    "Facturas láser · salto mecánico · anillos sincronizados"
  ],
  [
    "inspector_glaseado",
    "INSPECTOR GLASEADO",
    "bakery",
    "Charcos pegajosos · disparo fino · espiral dulce"
  ],
  [
    "guardia_moneda",
    "GUARDIA MONEDA",
    "wealth",
    "Escudo de capital · nova dorada · contraataque"
  ],
  [
    "agente_croissant",
    "AGENTE CROISSANT",
    "command",
    "Pinza veloz · abanico curvo · llamada de apoyo"
  ],
  [
    "liquidador_de_pan",
    "LIQUIDADOR DE PAN",
    "finance",
    "Cobro total · líneas contables · ráfaga de maletines"
  ],
  [
    "dron_buitre",
    "DRON BUITRE",
    "tech",
    "Órbita alta · picado láser · cerco de proyectiles"
  ],
  [
    "sargento_horno",
    "SARGENTO HORNO",
    "war",
    "Marcha ardiente · disparos alternos · carga larga"
  ],
  [
    "cerrajero_negro",
    "CERRAJERO NEGRO",
    "vault",
    "Cierra salidas · minas de llave · emboscada lateral"
  ],
  [
    "interventor_manteca",
    "INTERVENTOR MANTECA",
    "finance",
    "Círculos de embargo · disparos lentos · reposición"
  ],
  [
    "ganso_cerrojo",
    "GANSO CERROJO",
    "riot",
    "Ariete frontal · jaula defensiva · lluvia corta"
  ],
  [
    "repostero_balistico",
    "REPOSTERO BALÍSTICO",
    "bakery",
    "Bollos balísticos · espiral · horno de proximidad"
  ],
  [
    "visor_de_boveda",
    "VISOR DE BÓVEDA",
    "vault",
    "Tiro de precisión · telemetría · anillo de seguridad"
  ],
  [
    "cobrador_dorado",
    "COBRADOR DORADO",
    "wealth",
    "Monedas pesadas · salto brillante · abanico de lujo"
  ],
  [
    "caporal_centeno",
    "CAPORAL CENTENO",
    "war",
    "Ráfaga militar · embestida · refuerzos de choque"
  ],
  [
    "dron_cerbero",
    "DRON CERBERO",
    "tech",
    "Tres líneas de fuego · órbita doble · salto digital"
  ],
  [
    "alguacil_deposito",
    "ALGUACIL DEPÓSITO",
    "command",
    "Control territorial · fuego cruzado · captura rápida"
  ],
  [
    "fiscal_del_pan",
    "FISCAL DEL PAN",
    "finance",
    "Sentencia radial · multas explosivas · tiro estrecho"
  ],
  [
    "guardia_fortuna",
    "GUARDIA FORTUNA",
    "wealth",
    "Nova de monedas · jaula dorada · retirada táctica"
  ],
  [
    "vigilante_levadura",
    "VIGILANTE LEVADURA",
    "bakery",
    "Fermentación rápida · minas vivas · espiral final"
  ],
  [
    "verdugo_del_ticket",
    "VERDUGO DEL TICKET",
    "finance",
    "Recibos cortantes · jaula de deuda · salto fiscal"
  ],
  [
    "centinela_termico",
    "CENTINELA TÉRMICO",
    "tech",
    "Barrido de calor · órbita rápida · mina de reactor"
  ],
  [
    "brigadier_baguette",
    "BRIGADIER BAGUETTE",
    "war",
    "Lanzas de pan · carga oblicua · fuego de cobertura"
  ],
  [
    "cazador_de_claves",
    "CAZADOR DE CLAVES",
    "vault",
    "Cerrojos móviles · disparo espejo · emboscada de bóveda"
  ],
  [
    "ganso_de_reserva",
    "GANSO DE RESERVA",
    "riot",
    "Ariete corto · bloqueo lateral · nova defensiva"
  ],
  [
    "operador_central",
    "OPERADOR CENTRAL",
    "command",
    "Órdenes remotas · refuerzo medido · fuego triangular"
  ],
  [
    "pastelero_de_choque",
    "PASTELERO DE CHOQUE",
    "bakery",
    "Bombas dulces · suelo pegajoso · espiral de horno"
  ],
  [
    "corredor_platino",
    "CORREDOR PLATINO",
    "wealth",
    "Órbitas de capital · teletransporte · disparo bursátil"
  ]
];
const SUB_SEEDS:Seed[]=[
  [
    "head_baker",
    "EL PANADERO JEFE",
    "bakery",
    "Masa explosiva · transformación de fermento",
    true
  ],
  [
    "el_auditor",
    "EL AUDITOR",
    "finance",
    "Maletines explosivos · revisión total",
    true
  ],
  [
    "ganso_antidisturbios",
    "GANSO ANTIDISTURBIOS",
    "riot",
    "Escudo frontal · furia sin blindaje",
    true
  ],
  [
    "cajero_3000",
    "CAJERO DE COMBATE 3000",
    "finance",
    "Blindaje bancario · cañones de moneda · núcleo de emergencia",
    true
  ],
  [
    "interventor_general",
    "INTERVENTOR GENERAL",
    "finance",
    "Embargos concéntricos · inspección móvil · cierre de cuentas"
  ],
  [
    "mariscal_tostada",
    "MARISCAL TOSTADA",
    "war",
    "Artillería de horno · cargas · contraofensiva"
  ],
  [
    "custodio_boveda",
    "CUSTODIO DE BÓVEDA",
    "vault",
    "Cercos de acero · teletransporte · sello de seguridad"
  ],
  [
    "maestra_horno",
    "MAESTRA DEL HORNO",
    "bakery",
    "Oleadas de calor · masa viva · anillos incendiarios"
  ],
  [
    "comandante_caja",
    "COMANDANTE CAJA",
    "command",
    "Fuego escalonado · refuerzos · maniobra de pinza"
  ],
  [
    "auditor_espectral",
    "AUDITOR ESPECTRAL",
    "finance",
    "Apariciones fiscales · disparos gemelos · jaula de deuda"
  ],
  [
    "coloso_antidisturbios",
    "COLOSO ANTIDISTURBIOS",
    "riot",
    "Muralla móvil · embestida doble · ondas de choque"
  ],
  [
    "terminal_omega",
    "TERMINAL OMEGA",
    "tech",
    "Barridos láser · espirales · protocolos de emergencia"
  ],
  [
    "prefecto_migajas",
    "PREFECTO MIGAJAS",
    "command",
    "Formaciones · castigo radial · refuerzo selectivo"
  ],
  [
    "chef_incendiario",
    "CHEF INCENDIARIO",
    "bakery",
    "Líneas de horno · minas calientes · persecución"
  ],
  [
    "inspector_de_oro",
    "INSPECTOR DE ORO",
    "wealth",
    "Monedas orbitales · embargo dorado · salto de capital"
  ],
  [
    "guardian_cerbero",
    "GUARDIÁN CERBERO",
    "vault",
    "Tres frentes · jaulas · reposicionamiento defensivo"
  ],
  [
    "coronel_centeno",
    "CORONEL CENTENO",
    "war",
    "Ráfagas militares · cargas en fases · fuego cruzado"
  ],
  [
    "notario_negro",
    "NOTARIO NEGRO",
    "finance",
    "Sellos explosivos · sentencia de área · tiro quirúrgico"
  ],
  [
    "dron_arconte",
    "DRON ARCONTE",
    "tech",
    "Órbitas múltiples · picado · relámpagos radiales"
  ],
  [
    "hornero_de_hierro",
    "HORNERO DE HIERRO",
    "bakery",
    "Blindaje caliente · nova · fermentación agresiva"
  ],
  [
    "alguacil_capital",
    "ALGUACIL CAPITAL",
    "command",
    "Cerco legal · líneas de tiro · llamada de élite"
  ],
  [
    "cobrador_supremo",
    "COBRADOR SUPREMO",
    "finance",
    "Cobros sucesivos · maletines · persecución de deuda"
  ],
  [
    "muralla_ganso",
    "MURALLA GANSO",
    "riot",
    "Bloqueo frontal · anillos lentos · ariete"
  ],
  [
    "protocolo_sigma",
    "PROTOCOLO SIGMA",
    "tech",
    "Secuencias láser · teleport · sobrecarga de arena"
  ],
  [
    "tesorero_roto",
    "TESORERO ROTO",
    "wealth",
    "Tormenta de monedas · mina dorada · carrera errática"
  ],
  [
    "verdugo_brioche",
    "VERDUGO BRIOCHE",
    "war",
    "Cuchilladas de metralla · carga · cerco ardiente"
  ],
  [
    "maestro_candado",
    "MAESTRO CANDADO",
    "vault",
    "Cierra rutas · jaulas concéntricas · salto de bóveda"
  ],
  [
    "interventora_escarlata",
    "INTERVENTORA ESCARLATA",
    "finance",
    "Auditoría roja · abanicos · zonas prohibidas"
  ],
  [
    "bastion_caja",
    "BASTIÓN CAJA",
    "riot",
    "Defensa inmóvil · explosión radial · avance pesado"
  ],
  [
    "ingeniero_horno",
    "INGENIERO DEL HORNO",
    "bakery",
    "Geometría térmica · líneas · espirales de masa"
  ],
  [
    "canciller_miga",
    "CANCILLER MIGA",
    "command",
    "Orden de ataque · pinza · refuerzos sincronizados"
  ],
  [
    "auditor_cero",
    "AUDITOR CERO",
    "finance",
    "Vacío contable · teletransporte · disparos sin margen"
  ],
  [
    "leviatan_deposito",
    "LEVIATÁN DEPÓSITO",
    "vault",
    "Pulso de bóveda · anillos densos · embestida"
  ],
  [
    "general_bagel",
    "GENERAL BAGEL",
    "war",
    "Artillería circular · carga prolongada · escuadra"
  ],
  [
    "oraculo_cajero",
    "ORÁCULO CAJERO",
    "tech",
    "Predicción de ruta · láseres · minas digitales"
  ],
  [
    "jefe_de_turno",
    "JEFE DE TURNO",
    "command",
    "Cambio de formación · ráfaga · captura territorial"
  ],
  [
    "comisaria_glaseado",
    "COMISARIA GLASEADO",
    "bakery",
    "Pegamento dulce · jaula · proyectiles de masa"
  ],
  [
    "ariete_boveda",
    "ARIETE DE BÓVEDA",
    "riot",
    "Choque frontal · líneas blindadas · onda de presión"
  ],
  [
    "fiscal_mayor",
    "FISCAL MAYOR",
    "finance",
    "Sentencias sucesivas · abanico preciso · embargo total"
  ],
  [
    "custodio_umbra",
    "CUSTODIO UMBRA",
    "vault",
    "Sombras de bóveda · teleport · nova oscura"
  ],
  [
    "magistrado_del_pan",
    "MAGISTRADO DEL PAN",
    "finance",
    "Sentencia de área · sellos orbitales · persecución legal"
  ],
  [
    "arquitecta_de_boveda",
    "ARQUITECTA DE BÓVEDA",
    "vault",
    "Muros temporales · saltos geométricos · jaula de seguridad"
  ],
  [
    "mariscal_de_harina",
    "MARISCAL DE HARINA",
    "war",
    "Nube de harina · cargas dobles · artillería de masa"
  ],
  [
    "nucleo_cajero",
    "NÚCLEO CAJERO",
    "tech",
    "Reactor de monedas · espiral láser · teleport de emergencia"
  ],
  [
    "prefecta_antidisturbios",
    "PREFECTA ANTIDISTURBIOS",
    "riot",
    "Escudos rotativos · ariete · corredor de presión"
  ],
  [
    "tesorera_real",
    "TESORERA REAL",
    "wealth",
    "Anillos de oro · lluvia de capital · emboscada brillante"
  ],
  [
    "maestro_de_turno_negro",
    "MAESTRO DE TURNO NEGRO",
    "command",
    "Fuego por sectores · refuerzos élite · cerco sincronizado"
  ],
  [
    "abadesa_levadura",
    "ABADESA LEVADURA",
    "bakery",
    "Fermentación ritual · minas vivas · corona de fuego"
  ]
];
const BOSS_SEEDS:Seed[]=[
  [
    "captain_honk",
    "CAPITÁN HONK",
    "command",
    "Jefe de seguridad · control, supresión y ley marcial",
    true
  ],
  [
    "comisario_pico_duro",
    "COMISARIO PICO DURO",
    "command",
    "Formaciones, cerco y ejecución",
    true
  ],
  [
    "toaster_9000",
    "DRON DE ASALTO 9000",
    "tech",
    "Artillería aérea · sensores térmicos · sobrecarga de combate",
    true
  ],
  [
    "general_ganso",
    "GENERAL GANSO",
    "war",
    "Armadura pesada que termina en furia de guerra",
    true
  ],
  [
    "don_levadura",
    "DON LEVADURA",
    "bakery",
    "Fermentación, expansión y horno vivo",
    true
  ],
  [
    "director_seguridad",
    "NÚCLEO DIRECTOR DE SEGURIDAD",
    "tech",
    "IA táctica · contención autónoma · bloqueo total",
    true
  ],
  [
    "mariscal_boveda",
    "MARISCAL DE LA BÓVEDA",
    "vault",
    "Sellos de seguridad · anillos blindados · salto táctico"
  ],
  [
    "reina_caja_fuerte",
    "REINA CAJA FUERTE",
    "wealth",
    "Capital orbital · jaulas doradas · ejecución financiera"
  ],
  [
    "almirante_migaja",
    "ALMIRANTE MIGAJA",
    "war",
    "Flotas de proyectiles · cargas · fuego cruzado"
  ],
  [
    "gobernador_tostado",
    "GOBERNADOR TOSTADO",
    "bakery",
    "Horno político · minas · nova de brasas"
  ],
  [
    "baron_del_cobro",
    "BARÓN DEL COBRO",
    "finance",
    "Impuestos en espiral · embargo · persecución"
  ],
  [
    "arquitecto_horno",
    "ARQUITECTO DEL HORNO",
    "bakery",
    "Laberintos térmicos · líneas · fermentación"
  ],
  [
    "comandante_omega",
    "COMANDANTE OMEGA",
    "tech",
    "Protocolos rotativos · teleport · tormenta láser"
  ],
  [
    "dama_del_candado",
    "DAMA DEL CANDADO",
    "vault",
    "Cierres concéntricos · jaulas · emboscada"
  ],
  [
    "patriarca_brioche",
    "PATRIARCA BRIOCHE",
    "bakery",
    "Masa ancestral · anillos · oleadas de horno"
  ],
  [
    "general_deposito",
    "GENERAL DEPÓSITO",
    "command",
    "Fuerza combinada · refuerzos · avance por fases"
  ],
  [
    "duque_moneda",
    "DUQUE MONEDA",
    "wealth",
    "Lluvia dorada · órbitas · carga de capital"
  ],
  [
    "maestre_antidisturbios",
    "MAESTRE ANTIDISTURBIOS",
    "riot",
    "Muralla viviente · ariete · ondas de choque"
  ],
  [
    "oraculo_boveda",
    "ORÁCULO DE LA BÓVEDA",
    "vault",
    "Predice rutas · teleport · cerco geométrico"
  ],
  [
    "forjador_de_pan",
    "FORJADOR DE PAN",
    "bakery",
    "Horno de guerra · proyectiles densos · suelo ardiente"
  ],
  [
    "canciller_honk",
    "CANCILLER HONK",
    "command",
    "Órdenes encadenadas · fuego cruzado · escuadras"
  ],
  [
    "emperador_cajero",
    "EMPERADOR CAJERO",
    "finance",
    "Imperio de monedas · láser fiscal · embargo absoluto"
  ],
  [
    "reina_levadura",
    "REINA LEVADURA",
    "bakery",
    "Colonias de masa · espirales · explosión fermentada"
  ],
  [
    "titan_del_sello",
    "TITÁN DEL SELLO",
    "finance",
    "Sellos de impacto · minas · sentencia radial"
  ],
  [
    "director_omega",
    "DIRECTOR OMEGA",
    "tech",
    "IA de seguridad · barridos · salto de protocolo"
  ],
  [
    "mariscal_dorado",
    "MARISCAL DORADO",
    "wealth",
    "Ejército de capital · nova · cargas doradas"
  ],
  [
    "profeta_del_horno",
    "PROFETA DEL HORNO",
    "bakery",
    "Presagios de fuego · jaulas · espiral incandescente"
  ],
  [
    "leviatan_financiero",
    "LEVIATÁN FINANCIERO",
    "finance",
    "Deuda masiva · órbitas · presión incesante"
  ],
  [
    "duquesa_cerrojo",
    "DUQUESA CERROJO",
    "vault",
    "Bóveda móvil · cierres · teleport de castigo"
  ],
  [
    "regente_bagel",
    "REGENTE BAGEL",
    "war",
    "Artillería circular · persecución · cerco militar"
  ],
  [
    "general_caja_negra",
    "GENERAL CAJA NEGRA",
    "command",
    "Operación secreta · refuerzos · fuego en pinza"
  ],
  [
    "arconte_del_pan",
    "ARCONTE DEL PAN",
    "bakery",
    "Masa ritual · anillos dobles · horno de arena"
  ],
  [
    "gran_auditor",
    "GRAN AUDITOR",
    "finance",
    "Revisión total · sentencias · cero escapatoria"
  ],
  [
    "soberano_tostada",
    "SOBERANO TOSTADA",
    "tech",
    "Máquina regia · láseres · sobrecarga térmica"
  ],
  [
    "monarca_boveda",
    "MONARCA DE LA BÓVEDA",
    "vault",
    "Dominio territorial · jaulas · pulso blindado"
  ],
  [
    "comandante_absoluto",
    "COMANDANTE ABSOLUTO",
    "war",
    "Guerra total · cargas encadenadas · barridos"
  ],
  [
    "tesorero_inmortal",
    "TESORERO INMORTAL",
    "wealth",
    "Capital eterno · tormentas · anillos de monedas"
  ],
  [
    "guardian_del_nucleo",
    "GUARDIÁN DEL NÚCLEO",
    "tech",
    "Núcleo de seguridad · teleport · nova energética"
  ],
  [
    "ministro_de_hierro",
    "MINISTRO DE HIERRO",
    "riot",
    "Blindaje político · ariete · muro de proyectiles"
  ],
  [
    "rey_de_las_migajas",
    "REY DE LAS MIGAJAS",
    "wealth",
    "Corona de botín · jaulas doradas · ejecución radial"
  ],
  [
    "gran_mariscal_honk",
    "GRAN MARISCAL HONK",
    "war",
    "Doctrina total · cargas encadenadas · artillería circular"
  ],
  [
    "madre_de_la_boveda",
    "MADRE DE LA BÓVEDA",
    "vault",
    "Geometría imposible · jaulas móviles · salto de núcleo"
  ],
  [
    "zar_del_capital",
    "ZAR DEL CAPITAL",
    "wealth",
    "Tormenta bursátil · anillos dorados · embargo imperial"
  ],
  [
    "rector_del_horno",
    "RECTOR DEL HORNO",
    "bakery",
    "Horno absoluto · corredores de fuego · masa en espiral"
  ],
  [
    "primer_auditor",
    "PRIMER AUDITOR",
    "finance",
    "Auditoría suprema · sentencias cruzadas · cero margen"
  ],
  [
    "centurion_omega",
    "CENTURIÓN OMEGA",
    "tech",
    "Red de seguridad · teleport táctico · tormenta de pulsos"
  ],
  [
    "gran_comisaria",
    "GRAN COMISARIA",
    "command",
    "Cerco maestro · escuadras sincronizadas · fuego de ejecución"
  ],
  [
    "bastion_imperial",
    "BASTIÓN IMPERIAL",
    "riot",
    "Fortaleza móvil · ondas de choque · muro final"
  ]
];

export const MINIBOSSES:Record<string,BossDef>=Object.fromEntries(MINI_SEEDS.map((s,i)=>{const d=build(s,i,'mini');return [d.id,d];}));
export const SUBBOSSES:Record<string,BossDef>=Object.fromEntries(SUB_SEEDS.map((s,i)=>{const d=build(s,i,'sub');return [d.id,d];}));
const ROTATING_BOSSES:Record<string,BossDef>=Object.fromEntries(BOSS_SEEDS.map((s,i)=>{const d=build(s,i,'boss');return [d.id,d];}));

export const FINAL_BOSS_ID='bread_banker';
export const FINAL_BOSS:BossDef={
  id:FINAL_BOSS_ID,
  name:'EL GRAN JEFE DEL BANCO',
  subtitle:'Presidente del banco · exotraje de bóveda · IA ejecutiva en tres fases',
  hp:560,speed:1.18,size:44,phases:3,family:'wealth',
  accent:'#f4d03f',secondary:'#fff1a3',floorBand:5,finalBoss:true,
  visualIndex:47,scaleX:1.18,scaleY:1.22,hitboxW:46,hitboxH:45,stationary:false,
  role:'executioner',roleVariant:4,
  pattern:{
    signature:'FINAL:wealth:warp:nova:crossfire:cage:summon:spiral',
    sequence:['warp','nova','crossfire','cage','summon','spiral'],
    projectile:'coin_proj',altProjectile:'briefcase',
    support:['banker_chicken','policia_capitan','dron_policial'],
    mobility:'ambush',tempo:.72,count:11,spread:.075,speed:3.15,phaseShift:2,hazardRadius:27,orbitBias:.12,
  },
};

export const BOSSES:Record<string,BossDef>={...ROTATING_BOSSES,[FINAL_BOSS_ID]:FINAL_BOSS,...JEFES_TREN,[COCHINITO.id]:COCHINITO};
/** Los que se quedan en su lugar: ni en el Diario ni en Sin fin. */
export const deOtroLugar=(d?:BossDef)=>d?.tren!==undefined||!!d?.sucursal;

function group(ids:string[],band:number){return ids.filter(id=>BOSSES[id]?.floorBand===band);}
function groupTier(record:Record<string,BossDef>,band:number){return Object.keys(record).filter(id=>record[id].floorBand===band);}

const rotatingIds=Object.keys(ROTATING_BOSSES);
export const FLOOR_BOSS_POOL:string[][]=[
  group(rotatingIds,0),group(rotatingIds,1),group(rotatingIds,2),group(rotatingIds,3),group(rotatingIds,4),[FINAL_BOSS_ID],
];
export const FLOOR_MINIBOSS_POOL:string[][]=[
  groupTier(MINIBOSSES,0),groupTier(MINIBOSSES,1),groupTier(MINIBOSSES,2),groupTier(MINIBOSSES,3),groupTier(MINIBOSSES,4),
  [...groupTier(MINIBOSSES,3),...groupTier(MINIBOSSES,4)],
];
export const FLOOR_SUBBOSS_POOL:string[][]=[
  groupTier(SUBBOSSES,0),groupTier(SUBBOSSES,1),groupTier(SUBBOSSES,2),groupTier(SUBBOSSES,3),groupTier(SUBBOSSES,4),
  [...groupTier(SUBBOSSES,3),...groupTier(SUBBOSSES,4)],
];

export function bossDef(id:string):BossDef|undefined{return BOSSES[id]??SUBBOSSES[id]??MINIBOSSES[id];}
export function rotatingBossIds(){return [...rotatingIds];}
