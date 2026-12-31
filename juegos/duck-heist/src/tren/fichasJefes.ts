// Quiénes son los cuatro jefes del tren. Solo salen ahí: ni en el banco, ni en el Diario, ni en Sin fin.
// Lo que hace cada uno está en jefes.ts; aquí va su ficha, con la misma forma que la de los jefes del banco.
import type { BossDef, BossPatternDef } from '../game/bossExpansion';

const pelea = (id: string, sequence: BossPatternDef['sequence'], projectile: string, altProjectile: string, support: string[]): BossPatternDef =>
  ({ signature: `TREN:${id}`, sequence, projectile, altProjectile, support, mobility: 'skirmish', tempo: 1, count: 5, spread: .18, speed: 3, phaseShift: 1, hazardRadius: 24, orbitBias: .2 });
const ficha = (tren: number, id: string, name: string, subtitle: string, con: Pick<BossDef, 'hp' | 'speed' | 'size' | 'family' | 'accent' | 'secondary' | 'role' | 'pattern'>): BossDef =>
  ({ id, name, subtitle, phases: 3, floorBand: tren + 1, visualIndex: 60 + tren, scaleX: 1, scaleY: 1, hitboxW: con.size, hitboxH: con.size, stationary: false, roleVariant: tren, tren, ...con });

/** De la cola a la máquina, uno por tramo. */
export const DEL_TREN: BossDef[] = [
  ficha(0, 'el_maletero', 'EL MALETERO', 'Paredes de maletas · embestida con diablito · una trae premio',
    { hp: 330, speed: 1.02, size: 46, family: 'riot', accent: '#4f9a6c', secondary: '#f0c052', role: 'bulwark', pattern: pelea('maletero', ['lanes', 'rush', 'fan', 'cage'], 'briefcase', 'briefcase', ['cargador', 'cartera', 'policia_rapido']) }),
  ficha(1, 'la_inspectora', 'LA INSPECTORA', 'Boletos con fila · perforadora gigante · silbato de última llamada',
    { hp: 352, speed: 1.24, size: 42, family: 'finance', accent: '#a8405e', secondary: '#ffd45e', role: 'executioner', pattern: pelea('inspectora', ['lanes', 'fan', 'rush', 'ring'], 'boleto', 'boleto', ['revisor', 'dormilon', 'policia_rapido']) }),
  ficha(2, 'chef_campana', 'CHEF CAMPANA', 'Tres campanas de plata · crepés encendidos · una es la buena',
    { hp: 420, speed: 1.1, size: 42, family: 'bakery', accent: '#e6e8f6', secondary: '#ff6b7f', role: 'trickster', pattern: pelea('chef', ['mines', 'fan', 'ring', 'cage'], 'plato', 'plato', ['mesero', 'gallo_sarten', 'evil_croissant']) }),
  ficha(3, 'el_maquinista', 'EL MAQUINISTA', 'Vapor, freno y silbato · paladas de brasas · a toda máquina',
    { hp: 540, speed: 1.14, size: 46, family: 'war', accent: '#5677d0', secondary: '#ff9a3d', role: 'reactor', pattern: pelea('maquinista', ['lanes', 'summon', 'mines', 'fan'], 'carbon', 'palanca', ['carbonero', 'policia_rapido', 'guardagujas']) }),
];
export const JEFES_TREN: Record<string, BossDef> = Object.fromEntries(DEL_TREN.map(d => [d.id, d]));
