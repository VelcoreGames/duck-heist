// Quién es el jefe de la sucursal. Cómo se ve y cómo pelea está en src/jefes, con los demás.
import type { BossDef } from '../game/bossExpansion';

/** El jefe del último piso. Solo sale aquí: ni en el banco, ni en el Diario, ni en Sin fin. */
export const COCHINITO: BossDef = {
  id: 'el_cochinito', name: 'EL COCHINITO', subtitle: 'Rueda sobre ti · llueven monedas · se traga lo que encuentra', phases: 3, floorBand: 3, visualIndex: 70, scaleX: 1, scaleY: 1, hp: 300, speed: 1.05, size: 50, hitboxW: 50, hitboxH: 50,
  stationary: false, roleVariant: 0, sucursal: true, family: 'finance', accent: '#f08aa8', secondary: '#ffc23a', role: 'bulwark',
  pattern: { signature: 'SUCURSAL:cochinito', sequence: ['rush', 'fan', 'ring', 'mines'], projectile: 'coin_proj', altProjectile: 'coin_proj', support: ['policia_pato', 'policia_rapido', 'security_pigeon'], mobility: 'skirmish', tempo: 1, count: 5, spread: .18, speed: 3, phaseShift: 1, hazardRadius: 24, orbitBias: .2 },
};
