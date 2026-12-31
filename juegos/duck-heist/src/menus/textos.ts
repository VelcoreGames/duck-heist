// Textos propios de los menús: dicen lo mismo que los datos del juego, con palabras de todos los días.
import type { DailyMedal, DailyModifier } from '../game/types';
import { nombreNivel } from '../sebusca/sebusca';

export const MEDALLA: Record<DailyMedal, string> = { NONE: 'Sin medalla', BRONZE: 'Bronce', SILVER: 'Plata', GOLD: 'Oro', PLATINUM: 'Platino' };
export const COLOR_MEDALLA: Record<DailyMedal, string> = { NONE: '#cdbfae', BRONZE: '#c97f45', SILVER: '#b9c3cf', GOLD: '#f4b92e', PLATINUM: '#8fd6e4' };

export const REGLA_DIA: Record<DailyModifier, { nombre: string; texto: string }> = {
  SECURITY_SURGE: { nombre: 'Seguridad reforzada', texto: 'Los guardias aguantan 18% más y pegan 12% más fuerte.' },
  ELITE_AUDIT: { nombre: 'Auditoría de élite', texto: 'Salen más guardias de élite.' },
  SPEED_CHECK: { nombre: 'Respuesta rápida', texto: 'Los guardias se mueven y disparan antes.' },
  GLASS_BEAK: { nombre: 'Pico de cristal', texto: 'Empiezas con 3 corazones, pero haces 25% más daño.' },
  NO_LUNCH: { nombre: 'Sin hora de comer', texto: 'Curarte solo recupera el 65%.' },
  HOT_START: { nombre: 'Alarma previa', texto: 'Empiezas con una sirena encendida.' },
};

export const DIFICULTAD = [
  { nombre: 'Fácil', texto: 'Guardias lentos y un corazón extra.' },
  { nombre: 'Normal', texto: 'Ni te regala nada ni te persigue de más.' },
  { nombre: 'Difícil', texto: 'Más guardias y más resistentes.' },
  { nombre: 'Loco por el pan', texto: 'Más élites y casi sin respiro.' },
];

export const MEJORA: Record<string, { texto: string; icono: string }> = {
  hp: { texto: 'Empiezas con un corazón más.', icono: 'reinforced_loaf' },
  damage: { texto: 'Haces 10% más daño.', icono: 'golden_beak' },
  crumbs: { texto: 'Empiezas con 15 migajas más.', icono: 'crumb_bag' },
  dash: { texto: 'Puedes esquivar más seguido.', icono: 'running_feet' },
};

export const DIFICULTAD_DE: Record<string, string> = { easy: 'Fácil', normal: 'Normal', hard: 'Difícil', mad: 'Loco por el pan' };
/** Qué tan duro va un atraco: su dificultad o, si es de Se busca, su nivel. */
export const dureza = (d: string, nivel = 0) => nivel ? nombreNivel(nivel) : DIFICULTAD_DE[d];

/** De común a legendario. Con letra oscura encima: por eso son claros. */
export const COLOR_RAREZA = ['#cbb8cf', '#8fe07a', '#7ec4ff', '#d3a1ff', '#ffc23a'];
