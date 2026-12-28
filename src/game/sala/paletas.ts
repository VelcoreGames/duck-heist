// Colores de los seis pisos. Suelo y pared en tonos medios y apagados: lo vivo se
// reserva para lo que se mueve o lastima (se mide en src/partida/revisaSala.ts).
import type { FloorTheme } from '../constants';

export interface Paleta {
  /** Suelo: dos tonos, junta, brillo, cenefa y su sombra. */
  a: string; b: string; j: string; luz: string; cen: string; cen2: string;
  /** Muro visto desde arriba, cara de la pared, zócalo y filo de metal. */
  tapa: string; tapaL: string; cara: string; caraL: string; caraS: string; zoc: string; zocL: string; filo: string; foco: string;
  /** Camino hacia las puertas: fondo, brillo, sombra y orilla. */
  via: string; viaL: string; viaS: string; viaF: string;
}
/** Puntos de muro que se pintan alrededor de la sala, para las ventanas más anchas. */
export const MARGEN = 160;

export const PALETAS: Paleta[] = [
  // Entrada del banco: mármol claro y azul rey.
  { a: '#aebdd3', b: '#a5b5cd', j: '#94a5c0', luz: '#c4d0e2', cen: '#7f94ba', cen2: '#6a80ab',
    tapa: '#28345f', tapaL: '#40508a', cara: '#4a78b4', caraL: '#6d9ad2', caraS: '#3a6199', zoc: '#2f4a82', zocL: '#46659f', filo: '#f2c65a', foco: '#fff0b8',
    via: '#4a68a8', viaL: '#6584c2', viaS: '#38528a', viaF: '#f2c65a' },
  // Oficinas de seguridad: loseta gris verdosa.
  { a: '#8fa9a6', b: '#87a19f', j: '#768f8e', luz: '#a6bebb', cen: '#6b8584', cen2: '#5c7675',
    tapa: '#1c3a42', tapaL: '#2f5963', cara: '#57878c', caraL: '#79a9ac', caraS: '#456f75', zoc: '#2f555d', zocL: '#467078', filo: '#e8c98a', foco: '#eafcff',
    via: '#a3bab6', viaL: '#b5cac6', viaS: '#8ea6a3', viaF: '#7d9694' },
  // Almacén de pan: madera.
  { a: '#9c8256', b: '#93794e', j: '#775d3e', luz: '#b09367', cen: '#7a5a45', cen2: '#6b4d3a',
    tapa: '#33201c', tapaL: '#553a31', cara: '#a8765a', caraL: '#c49474', caraS: '#8b5e46', zoc: '#5f3d30', zocL: '#7b5241', filo: '#e6b060', foco: '#ffe2a0',
    via: '#93794e', viaL: '#b09367', viaS: '#775d3e', viaF: '#e8b93e' },
  // Panadería subterránea: barro rojo.
  { a: '#b56a53', b: '#ab624c', j: '#8e4c3a', luz: '#c87f66', cen: '#c78e6c', cen2: '#b27a5b',
    tapa: '#33171c', tapaL: '#57292e', cara: '#8f4a40', caraL: '#aa6353', caraS: '#733831', zoc: '#4c2428', zocL: '#6a3436', filo: '#f0a34a', foco: '#ffcf8a',
    via: '#6b3f3a', viaL: '#83504a', viaS: '#55302d', viaF: '#3e2224' },
  // Bóveda: acero morado.
  { a: '#625c88', b: '#5b5580', j: '#474168', luz: '#7a74a2', cen: '#7f79aa', cen2: '#4c4670',
    tapa: '#1f1938', tapaL: '#3b3260', cara: '#5a5488', caraL: '#7d77ab', caraS: '#474170', zoc: '#342d57', zocL: '#4c4474', filo: '#f2c65a', foco: '#d8d0ff',
    via: '#4a4472', viaL: '#6660a0', viaS: '#383259', viaF: '#7fd8e8' },
  // Cámara del Pan Dorado: mármol azul con oro.
  { a: '#33457a', b: '#2f4072', j: '#26345f', luz: '#46599a', cen: '#c99a45', cen2: '#8f7040',
    tapa: '#11142f', tapaL: '#2a2f5c', cara: '#2c3a72', caraL: '#4a5ca0', caraS: '#212c5a', zoc: '#1a2147', zocL: '#2f3a6c', filo: '#ffd45e', foco: '#ffe9a0',
    via: '#6e2f49', viaL: '#8f4763', viaS: '#4d1f33', viaF: '#ffd45e' },
];

const PISOS = ['lobby', 'security', 'storage', 'bakery', 'vault', 'golden'];
/** Número de piso (0 a 5) de un tema. */
export const pisoDe = (tema: FloorTheme) => Math.max(0, PISOS.indexOf(tema.deco));
