// Colores de los cuatro tramos, con los nombres de los del banco (src/game/sala/paletas.ts).
import type { Paleta } from '../../game/sala/paletas';

export const PALETAS_TREN: Paleta[] = [
  // Equipaje: madera con verde botella.
  { a: '#a18657', b: '#977c4f', j: '#775d3e', luz: '#b5996c', cen: '#7c5f45', cen2: '#6b4f39',
    tapa: '#1a2d28', tapaL: '#33564a', cara: '#3f7358', caraL: '#5d9775', caraS: '#2d5643', zoc: '#5f3d30', zocL: '#7b5241', filo: '#e6b060', foco: '#ffe2a0',
    via: '#8d7349', viaL: '#a98d60', viaS: '#6f573a', viaF: '#5f4a33' },
  // Pasajeros: vino, latón y tapete.
  { a: '#84604d', b: '#7a5745', j: '#5b3e32', luz: '#997560', cen: '#9b7a4a', cen2: '#7d6140',
    tapa: '#2a0f1e', tapaL: '#54233a', cara: '#7c2c49', caraL: '#a24865', caraS: '#5c1e37', zoc: '#4a1a2c', zocL: '#6d2a42', filo: '#f0c052', foco: '#ffd9a0',
    via: '#7a3048', viaL: '#96455f', viaS: '#5a2036', viaF: '#c99a45' },
  // Comedor: crema y menta a cuadros.
  { a: '#d2d9c6', b: '#8ab5a6', j: '#6d9a8c', luz: '#e6ebda', cen: '#6fa294', cen2: '#5b8b7e',
    tapa: '#1f3d3a', tapaL: '#3b6a63', cara: '#c4b894', caraL: '#e4dabb', caraS: '#a2956f', zoc: '#4f8f82', zocL: '#6fb0a1', filo: '#f0c052', foco: '#fff3cf',
    via: '#a9c4b4', viaL: '#c3d8ca', viaS: '#86a899', viaF: '#5b8b7e' },
  // Máquina: hierro negro y brasa.
  { a: '#57536e', b: '#4e4a64', j: '#393650', luz: '#6d6987', cen: '#7a5a52', cen2: '#463f58',
    tapa: '#131022', tapaL: '#2f2a48', cara: '#3b3850', caraL: '#595573', caraS: '#29263c', zoc: '#1d1a2e', zocL: '#363248', filo: '#ff9a3d', foco: '#ffc98a',
    via: '#46425c', viaL: '#5e5a78', viaS: '#332f47', viaF: '#c86a35' },
];
