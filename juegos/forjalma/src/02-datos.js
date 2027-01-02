/* ============================================================
   MÓDULO 2 · DATOS: tipos, familias, técnicas, objetos
   ============================================================ */
/* r = rampa de color [brillo, claro, medio, oscuro, profundo] */
const TYPES = {
  forja:  { n: 'Forja',  c: '#8e99ab', r: ['#ffffff', '#dfe6ee', '#aeb9c6', '#7f8b9b', '#566070'], o: '#2a2f3c', strong: [] },
  fuego:  { n: 'Fuego',  c: '#e2502c', r: ['#fff6b0', '#ffc23c', '#f5792a', '#cf3b22', '#8e1f1f'], o: '#4a1418', strong: ['hielo', 'natura'] },
  agua:   { n: 'Agua',   c: '#3a80e0', r: ['#e6fbff', '#8fd8ff', '#4a9cf0', '#2a63cf', '#1d3c94'], o: '#142456', strong: ['fuego', 'tierra'] },
  natura: { n: 'Natura', c: '#3f9c3a', r: ['#f0ffc0', '#a8e45c', '#58ba48', '#2f8a44', '#1c5a38'], o: '#123822', strong: ['agua', 'tierra', 'rayo'] },
  rayo:   { n: 'Rayo',   c: '#d9a514', r: ['#ffffe0', '#ffec5c', '#f2c21e', '#b98416', '#6d3f7e'], o: '#3a2350', strong: ['agua', 'viento'] },
  hielo:  { n: 'Hielo',  c: '#4fb4cc', r: ['#ffffff', '#d2f6ff', '#8fdcf0', '#58aed6', '#3a74ac'], o: '#1c3a60', strong: ['viento', 'natura'] },
  tierra: { n: 'Tierra', c: '#a06c34', r: ['#ffe9b8', '#dcb26c', '#b0803e', '#7d5630', '#543a28'], o: '#2e1e16', strong: ['fuego', 'rayo', 'hielo'] },
  viento: { n: 'Viento', c: '#45b48c', r: ['#ffffff', '#d6ffe9', '#98ecc6', '#5abf9e', '#37807a'], o: '#173f44', strong: ['tierra', 'natura'] },
  luz:    { n: 'Luz',    c: '#dcb868', r: ['#ffffff', '#fffbe2', '#ffedb4', '#f0b8a0', '#b87c88'], o: '#55354c', strong: ['sombra'] },
  sombra: { n: 'Sombra', c: '#6c4aa6', r: ['#f0d0ff', '#b48ae0', '#7d54b8', '#4f3384', '#2c1d52'], o: '#160d2c', strong: ['luz'] }
};
const TYPE_IDS = Object.keys(TYPES);
/* Mito: el tipo de las armas legendarias. Queda fuera de TYPE_IDS a propósito: no sale en la hierba, no tiene orbe ni núcleo y no se forja */
TYPES.mito = { n: 'Mito', c: '#c8922c', r: ['#fffdf0', '#ffe48c', '#f0b43c', '#b8702c', '#6a3a4c'], o: '#3a1c34', strong: ['mito'] };
/* Tipo A débil contra B equivale a B fuerte contra A. Luz y Sombra se superan mutuamente. */
function typeMult(atk, defTypes) {
  let m = 1;
  for (const d of defTypes) {
    if (TYPES[atk].strong.includes(d)) m *= 1.5;
    else if (TYPES[d].strong.includes(atk)) m *= .5;
  }
  return m;
}
const TYPE_INFO = {
  forja: 'Sin ventajas ni debilidades. Sus golpes físicos hacen un 10% más de daño.',
  fuego: 'Quemadura: daño por turno y menos ataque físico.',
  agua: 'Fluidez: baja la evasión rival y devuelve vida.',
  natura: 'Toxina: daño que crece cada turno, o drenaje.',
  rayo: 'Parálisis: reduce la velocidad y puede impedir actuar.',
  hielo: 'Escarcha: actúa al final y puede congelarse.',
  tierra: 'Fractura: reduce la defensa física del rival.',
  viento: 'Vendaval: prioridad, crítico y evasión.',
  luz: 'Purificación: limpia estados y ciega al rival.',
  sombra: 'Maldición: impide sanar; golpes de riesgo.',
  mito: 'Armas de cuento, hechas de tanto contarlas. Ningún elemento le gana ni la resiste; solo un Mito hiere más a otro Mito.'
};
const STATUS = {
  quemadura: { n: 'Quemadura', s: 'QUE', c: '#e2502c', on: 'arde al rojo vivo' },
  toxina:    { n: 'Toxina',    s: 'TOX', c: '#8a48b0', on: 'se corroe por la toxina' },
  paralisis: { n: 'Parálisis', s: 'PAR', c: '#c89814', on: 'quedó en parálisis' },
  escarcha:  { n: 'Escarcha',  s: 'ESC', c: '#4aa8c8', on: 'se cubrió de escarcha' },
  fractura:  { n: 'Fractura',  s: 'FRA', c: '#8c5c2c', on: 'tiene la armadura fracturada' },
  maldicion: { n: 'Maldición', s: 'MAL', c: '#503080', on: 'cayó bajo una maldición' }
};
const STAT_N = { ps: 'Vida', atq: 'Ataque', def: 'Defensa', mag: 'Éter', res: 'Resistencia', vel: 'Velocidad', pre: 'Precisión', eva: 'Evasión', crit: 'Crítico' };

/* ---------- 12 familias ----------
   b: [ps, atq, def, mag, res, vel], cr: % crítico, ev: % evasión, strong: ventaja física x1.25 */
const FAM = {
  espada:      { n: 'Espada',      cls: 'Filo Equilibrado', b: [54, 56, 52, 50, 50, 54], cr: 7,  ev: 0, strong: [], rol: 'Estadísticas balanceadas, fiable en cualquier duelo.', st: ['Espada Corta', 'Espada Larga', 'Filo Soberano'] },
  katana:      { n: 'Katana',      cls: 'Filo Rápido',      b: [47, 62, 40, 46, 43, 70], cr: 16, ev: 2, strong: ['hacha', 'mazo', 'mandoble'], rol: 'Velocidad y críticos altos; sufre ante impactos pesados.', st: ['Katana Rústica', 'Uchigatana', 'Masamune'] },
  dagas:       { n: 'Dagas',       cls: 'Filo Rápido',      b: [40, 54, 36, 46, 42, 80], cr: 12, ev: 7, strong: ['hacha', 'mazo', 'mandoble'], rol: 'Velocidad extrema, evasión y ataques dobles.', st: ['Dagas Gemelas', 'Colmillos', 'Garras del Ocaso'] },
  guadana:     { n: 'Guadaña',     cls: 'Filo Especial',    b: [48, 58, 43, 56, 45, 52], cr: 14, ev: 0, strong: ['baston', 'guanteletes'], rol: 'Críticos, estados alterados y drenaje.', st: ['Hoz Salvaje', 'Segadora', 'Parca de Ánima'] },
  hacha:       { n: 'Hacha',       cls: 'Impacto Pesado',   b: [58, 70, 50, 40, 42, 40], cr: 8,  ev: 0, strong: ['lanza', 'escudo'], rol: 'Gran ataque físico y ruptura de defensas.', st: ['Hacha de Hierro', 'Hacha de Guerra', 'Labrys Titánica'] },
  mazo:        { n: 'Mazo',        cls: 'Impacto Pesado',   b: [64, 70, 60, 38, 48, 26], cr: 5,  ev: 0, strong: ['lanza', 'escudo'], rol: 'Demoledor de escudos y corazas; lento.', st: ['Mazo Tosco', 'Martillo Bélico', 'Quebrantamundos'] },
  mandoble:    { n: 'Mandoble',    cls: 'Impacto Pesado',   b: [65, 74, 53, 38, 46, 34], cr: 7,  ev: 0, strong: ['lanza', 'escudo'], rol: 'Daño masivo y barridos; baja velocidad.', st: ['Mandoble Mellado', 'Claymore', 'Matadragones'] },
  guanteletes: { n: 'Guanteletes', cls: 'Impacto Rápido',   b: [51, 57, 47, 40, 42, 57], cr: 8,  ev: 2, strong: ['escudo', 'arco'], rol: 'Golpes encadenados y ruptura de guardia.', st: ['Guantes Herrados', 'Cestus de Acero', 'Puños de Coloso'] },
  lanza:       { n: 'Lanza',       cls: 'Asta Larga',       b: [54, 60, 57, 46, 51, 50], cr: 7,  ev: 0, strong: ['espada', 'katana', 'dagas', 'guanteletes'], rol: 'Alcance, control y ventaja ante filos rápidos.', st: ['Lanza Ligera', 'Alabarda', 'Pica Celestial'] },
  escudo:      { n: 'Escudo',      cls: 'Defensa',          b: [72, 42, 80, 44, 68, 26], cr: 3,  ev: 0, strong: ['katana', 'dagas', 'arco'], rol: 'Defensa máxima: aguanta, provoca y contraataca.', st: ['Broquel', 'Escudo Torre', 'Égida'] },
  arco:        { n: 'Arco',        cls: 'Distancia',        b: [47, 64, 40, 52, 47, 66], cr: 11, ev: 2, strong: ['katana', 'dagas', 'baston'], rol: 'Pasa la guardia; daño extra a objetivos ágiles.', st: ['Arco Corto', 'Ballesta', 'Arco Celestial'] },
  baston:      { n: 'Bastón',      cls: 'Canalizador',      b: [54, 36, 48, 67, 62, 50], cr: 5,  ev: 0, strong: [], rol: 'Potencia elemental máxima, soporte y curación.', st: ['Vara Nudosa', 'Báculo Rúnico', 'Cetro Arcano'] }
};
const FAM_IDS = Object.keys(FAM);
const PESADO = ['hacha', 'mazo', 'mandoble'], FILO = ['espada', 'katana', 'dagas', 'guadana'], AGIL = ['katana', 'dagas'];
const famMult = (a, d) => FAM[a].strong.includes(d) ? 1.25 : FAM[d].strong.includes(a) ? .8 : 1;

/* ---------- Ramas evolutivas por mineral ---------- */
const BRANCH = {
  solar:    { n: 'Solar',    t: ['fuego', 'luz'],     up: { atq: 1.14, mag: 1.14 } },
  abisal:   { n: 'Abisal',   t: ['agua', 'hielo'],    up: { ps: 1.14, res: 1.14 } },
  tormenta: { n: 'Tormenta', t: ['rayo', 'viento'],   up: { vel: 1.18, atq: 1.08 }, cr: 6 },
  astral:   { n: 'Astral',   t: ['luz', 'viento'],    up: { mag: 1.16, def: 1.12 } },
  umbria:   { n: 'Umbría',   t: ['sombra', 'natura'], up: { atq: 1.16, vel: 1.08 }, cr: 6 }
};
const BR_NAMES = {
  espada: ['Filo del Alba', 'Filo Abisal', 'Filo Tonante', 'Filo Astral', 'Filo del Ocaso'],
  katana: ['Amaterasu', 'Ryujin', 'Raikiri', 'Tsukuyomi', 'Muramasa'],
  dagas: ['Garras Solares', 'Dientes de Orca', 'Aguijones Gemelos', 'Plumas Astrales', 'Susurros Gemelos'],
  guadana: ['Segadora Solar', 'Segadora Abisal', 'Hoz del Trueno', 'Luna Segadora', 'Parca Umbría'],
  hacha: ['Hacha del Sol', 'Hacha Leviatán', 'Hacha Tonante', 'Hacha Celeste', 'Verdugo Umbrío'],
  mazo: ['Maza del Sol', 'Maza de Coral', 'Maza del Trueno', 'Maza Estelar', 'Maza del Vacío'],
  mandoble: ['Ragnarok', 'Matakrakens', 'Hendetormentas', 'Hoja Celestial', 'Devoraalmas'],
  guanteletes: ['Puños Solares', 'Puños de Marea', 'Puños del Rayo', 'Puños Astrales', 'Garras del Abismo'],
  lanza: ['Lanza del Alba', 'Tridente Abisal', 'Lanza del Rayo', 'Lanza Estelar', 'Pica Umbría'],
  escudo: ['Égida Solar', 'Égida Coralina', 'Égida Tonante', 'Égida Astral', 'Égida Umbría'],
  arco: ['Arco del Alba', 'Arco de Marea', 'Arco del Trueno', 'Arco Estelar', 'Arco Nocturno'],
  baston: ['Cetro Solar', 'Cetro Abisal', 'Cetro Tonante', 'Cetro Astral', 'Cetro Umbrío']
};

/* ---------- Armas de Dos Almas: la cuarta forma, al fusionar dos con Zaahita ---------- */
const ALMAS = { ps: 1.12, atq: 1.15, def: 1.12, mag: 1.15, res: 1.12, vel: 1.1, cr: 5 };
const ALMAS_N = { espada: 'Filo de Zaah', katana: 'Luna Partida', dagas: 'Doble Colmillo', guadana: 'Siega Eterna', hacha: 'Ira del Abismo', mazo: 'Puño del Monte', mandoble: 'Matarreyes', guanteletes: 'Manos del Titán', lanza: 'Aguja Fatal', escudo: 'Última Muralla', arco: 'Ocaso Tenso', baston: 'Voz Primera' };

/* ---------- Armas de Cuatro Almas: dos ya fusionadas vuelven al fuego. Solo en la partida plus ---------- */
const ALMAS2 = { ps: 1.24, atq: 1.28, def: 1.24, mag: 1.28, res: 1.24, vel: 1.18, cr: 10 };
const ALMAS2_N = { espada: 'Juicio de Zaah', katana: 'Cuatro Lunas', dagas: 'Jauría', guadana: 'Último Otoño', hacha: 'Parte Mundos', mazo: 'Corazón del Monte', mandoble: 'Fin de Reyes', guanteletes: 'Manos del Origen', lanza: 'Eje del Cielo', escudo: 'Cuatro Murallas', arco: 'Horizonte', baston: 'Coro Primero' };
const CATACLISMO = { espada: 'Sentencia de Cuatro Filos', katana: 'Eclipse de Cuatro Lunas', dagas: 'Hambre de Jauría', guadana: 'Caen Todas las Hojas', hacha: 'Grieta del Mundo', mazo: 'Latido del Monte', mandoble: 'Nadie Lleva Corona', guanteletes: 'Modelar la Tierra', lanza: 'El Cielo se Inclina', escudo: 'Aquí No Pasa Nadie', arco: 'Más Allá del Horizonte', baston: 'Canción del Principio' };

/* ---------- Técnicas ----------
   [nivel, nombre, categoría(fis|mag|est), potencia, precisión(0 = infalible), usos, efectos] */
const FAM_MV = {
  espada: [[1, 'Tajo', 'fis', 45, 100, 30, {}], [6, 'Postura Firme', 'est', 0, 0, 15, { up: { atq: 1, def: 1 } }], [12, 'Estocada', 'fis', 62, 95, 20, { crit: 15 }], [18, 'Corte Cruzado', 'fis', 42, 95, 15, { hits: [2, 2] }], [27, 'Juicio de Acero', 'fis', 114, 90, 8, { crit: 10 }]],
  katana: [[1, 'Corte Veloz', 'fis', 47, 100, 30, { prio: 1 }], [6, 'Filo Aguzado', 'est', 0, 0, 15, { up: { crit: 2, vel: 1 } }], [12, 'Iaijutsu', 'fis', 62, 95, 20, { crit: 25 }], [19, 'Luna Creciente', 'fis', 65, 95, 12, { all: 1, crit: 10 }], [28, 'Mil Cortes', 'fis', 100, 85, 6, { crit: 30 }]],
  dagas: [[1, 'Doble Puñalada', 'fis', 24, 100, 30, { hits: [2, 2] }], [6, 'Paso Sombrío', 'est', 0, 0, 15, { up: { eva: 1, vel: 1 } }], [11, 'Punto Vital', 'fis', 56, 95, 20, { crit: 30 }], [18, 'Ráfaga de Dagas', 'fis', 22, 95, 15, { hits: [3, 5] }], [27, 'Ejecución', 'fis', 90, 95, 8, { exec: 1.5, crit: 10 }]],
  guadana: [[1, 'Siega', 'fis', 45, 95, 30, { crit: 8 }], [6, 'Cosecha', 'fis', 46, 95, 15, { drain: .4 }], [12, 'Marca Funesta', 'est', 0, 90, 12, { rst: 1 }], [19, 'Siega Circular', 'fis', 65, 95, 12, { all: 1 }], [28, 'Última Cosecha', 'fis', 95, 90, 6, { drain: .35, crit: 15 }]],
  hacha: [[1, 'Hachazo', 'fis', 52, 95, 30, {}], [7, 'Rompecorazas', 'fis', 48, 95, 20, { dn: { def: 1 }, dnc: 100 }], [12, 'Grito de Guerra', 'est', 0, 0, 12, { up: { atq: 2 } }], [19, 'Tajo Brutal', 'fis', 85, 85, 12, {}], [28, 'Decapitar', 'fis', 120, 82, 6, { recoil: .12, crit: 15 }]],
  mazo: [[1, 'Mazazo', 'fis', 50, 95, 30, {}], [7, 'Quiebraescudos', 'fis', 52, 90, 18, { brk: 1, vsDef: 1.5 }], [13, 'Temblor', 'fis', 48, 95, 15, { all: 1, dn: { vel: 1 }, dnc: 50 }], [19, 'Aturdir', 'fis', 75, 90, 12, { flinch: 30 }], [29, 'Demolición', 'fis', 125, 82, 6, { brk: 1 }]],
  mandoble: [[1, 'Tajo Amplio', 'fis', 44, 95, 30, { all: 1 }], [7, 'Carga de Acero', 'fis', 60, 90, 18, {}], [12, 'Empuñadura Tenaz', 'est', 0, 0, 12, { up: { atq: 1, def: 1 } }], [19, 'Torbellino', 'fis', 78, 88, 10, { all: 1 }], [29, 'Partemontañas', 'fis', 125, 82, 6, { selfDn: { vel: 1 } }]],
  guanteletes: [[1, 'Combo', 'fis', 16, 100, 30, { hits: [2, 4] }], [6, 'Rompeguardia', 'fis', 50, 100, 20, { brk: 1, dn: { def: 1 }, dnc: 50 }], [12, 'Puño Interior', 'est', 0, 0, 12, { up: { atq: 1, vel: 1 } }], [18, 'Gancho', 'fis', 78, 92, 12, { flinch: 20 }], [27, 'Cien Puños', 'fis', 31, 95, 8, { hits: [3, 5], brk: 1 }]],
  lanza: [[1, 'Estocada Larga', 'fis', 45, 100, 30, {}], [6, 'Guardia de Asta', 'est', 0, 0, 15, { up: { def: 2 } }], [12, 'Perforar', 'fis', 62, 95, 18, { pierce: 1 }], [18, 'Barrido de Asta', 'fis', 62, 95, 12, { all: 1, dn: { vel: 1 }, dnc: 30 }], [27, 'Salto del Dragón', 'fis', 112, 85, 6, { noLine: 1 }]],
  escudo: [[1, 'Golpe de Broquel', 'fis', 49, 100, 30, { useDef: 1 }], [4, 'Bloqueo', 'est', 0, 0, 10, { protect: 1, prio: 4 }], [9, 'Provocar', 'est', 0, 0, 12, { taunt: 1, up: { def: 1 }, prio: 3 }], [15, 'Contraataque', 'est', 0, 0, 10, { counter: 1, prio: 3 }], [21, 'Muralla', 'est', 0, 0, 8, { upAll: { def: 1, res: 1 } }], [28, 'Embate de Égida', 'fis', 78, 95, 8, { useDef: 1, flinch: 20 }]],
  arco: [[1, 'Flecha Certera', 'fis', 49, 0, 30, { noLine: 1, far: 1 }], [6, 'Ojo de Halcón', 'est', 0, 0, 15, { up: { pre: 1, crit: 1 } }], [12, 'Lluvia de Flechas', 'fis', 50, 95, 15, { all: 1, noLine: 1, far: 1 }], [18, 'Flecha Perforante', 'fis', 72, 95, 12, { noLine: 1, agile: 1.3, pierce: 1, far: 1 }], [27, 'Tiro Letal', 'fis', 102, 92, 6, { noLine: 1, crit: 25, far: 1 }]],
  baston: [[1, 'Golpe de Vara', 'fis', 38, 100, 30, {}], [6, 'Canalizar', 'est', 0, 0, 12, { up: { mag: 2 } }], [11, 'Rezo Reparador', 'est', 0, 0, 8, { heal: .5 }], [18, 'Pulso Arcano', 'mag', 105, 95, 12, {}], [26, 'Círculo de Ánima', 'est', 0, 0, 5, { healAll: .35, cureAll: 1 }], [9, 'Orbe Rúnico', 'mag', 98, 95, 18, {}]]
};
const TYPE_MV = {
  forja: [[1, 'Pulso de Acero', 'mag', 42, 100, 25, {}], [8, 'Filo Puro', 'fis', 62, 100, 18, {}], [13, 'Templar', 'est', 0, 0, 12, { up: { atq: 1, mag: 1 } }], [20, 'Onda de Choque', 'fis', 70, 95, 12, { all: 1 }], [30, 'Fuerza Primordial', 'fis', 110, 90, 6, {}]],
  fuego: [[1, 'Chispa Ígnea', 'mag', 42, 100, 25, { st: ['quemadura', 12] }], [8, 'Filo Ardiente', 'fis', 60, 95, 18, { st: ['quemadura', 20] }], [13, 'Marca Ígnea', 'est', 0, 90, 12, { st: ['quemadura', 100] }], [20, 'Oleada de Llamas', 'mag', 70, 95, 12, { all: 1, st: ['quemadura', 12] }], [30, 'Infierno', 'mag', 112, 85, 6, { st: ['quemadura', 30] }]],
  agua: [[1, 'Chorro', 'mag', 42, 100, 25, { dn: { eva: 1 }, dnc: 20 }], [8, 'Filo de Marea', 'fis', 60, 95, 18, { dn: { eva: 1 }, dnc: 40 }], [13, 'Rocío Vital', 'est', 0, 0, 8, { heal: .5 }], [20, 'Marejada', 'mag', 70, 95, 12, { all: 1, dn: { eva: 1 }, dnc: 30 }], [30, 'Diluvio', 'mag', 112, 88, 6, { dn: { vel: 1 }, dnc: 50 }]],
  natura: [[1, 'Espora', 'mag', 40, 100, 25, { st: ['toxina', 15] }], [8, 'Filo Espinoso', 'fis', 56, 95, 18, { drain: .3 }], [13, 'Savia Tóxica', 'est', 0, 90, 12, { st: ['toxina', 100] }], [20, 'Enredadera', 'mag', 68, 95, 12, { all: 1, dn: { vel: 1 }, dnc: 40 }], [30, 'Ira del Bosque', 'mag', 98, 92, 6, { drain: .5 }]],
  rayo: [[1, 'Descarga', 'mag', 42, 100, 25, { st: ['paralisis', 12] }], [8, 'Filo Voltaico', 'fis', 60, 95, 18, { st: ['paralisis', 20] }], [13, 'Onda Estática', 'est', 0, 90, 12, { st: ['paralisis', 100] }], [20, 'Cadena de Rayos', 'mag', 70, 95, 12, { all: 1, st: ['paralisis', 10] }], [30, 'Trueno', 'mag', 118, 78, 6, { st: ['paralisis', 30] }]],
  hielo: [[1, 'Aguja de Hielo', 'mag', 40, 100, 25, { st: ['escarcha', 12] }], [8, 'Filo Gélido', 'fis', 60, 95, 18, { st: ['escarcha', 18] }], [13, 'Aliento Helado', 'est', 0, 85, 12, { st: ['escarcha', 100] }], [20, 'Ventisca', 'mag', 70, 92, 12, { all: 1, st: ['escarcha', 12] }], [30, 'Cero Absoluto', 'mag', 112, 82, 6, { st: ['escarcha', 35] }]],
  tierra: [[1, 'Pedrada', 'fis', 42, 100, 25, { st: ['fractura', 12] }], [8, 'Filo Sísmico', 'fis', 60, 95, 18, { st: ['fractura', 25] }], [13, 'Fracturar', 'est', 0, 90, 12, { st: ['fractura', 100] }], [20, 'Terremoto', 'fis', 74, 95, 10, { all: 1 }], [30, 'Colapso', 'mag', 115, 82, 6, { st: ['fractura', 40] }]],
  viento: [[1, 'Ráfaga', 'mag', 40, 100, 25, { prio: 1 }], [8, 'Filo Cortante', 'fis', 58, 100, 18, { crit: 20 }], [13, 'Vendaval', 'est', 0, 0, 10, { upAll: { vel: 1, crit: 1 } }], [20, 'Ciclón', 'mag', 70, 95, 12, { all: 1 }], [30, 'Tempestad', 'mag', 108, 90, 6, { crit: 20 }]],
  luz: [[1, 'Destello', 'mag', 42, 100, 25, { dn: { pre: 1 }, dnc: 20 }], [8, 'Filo Sagrado', 'fis', 62, 95, 18, {}], [13, 'Purificación', 'est', 0, 0, 8, { healAll: .2, cureAll: 1 }], [20, 'Lluvia Astral', 'mag', 70, 95, 12, { all: 1 }], [30, 'Juicio Celeste', 'mag', 110, 90, 6, { dn: { pre: 1 }, dnc: 40 }]],
  mito: [[1, 'Érase una Vez', 'mag', 46, 100, 25, {}], [8, 'Filo de Leyenda', 'fis', 64, 100, 18, { crit: 8 }], [13, 'Cantar la Hazaña', 'est', 0, 0, 10, { upAll: { atq: 1, mag: 1 } }], [20, 'Mil y Una Noches', 'mag', 72, 95, 12, { all: 1 }], [30, 'Así Termina el Cuento', 'fis', 112, 92, 6, { crit: 15 }]],
  sombra: [[1, 'Garra Umbría', 'mag', 44, 100, 25, { st: ['maldicion', 10] }], [8, 'Filo Maldito', 'fis', 70, 95, 18, { recoil: .1, risk: 1.3 }], [13, 'Maldición', 'est', 0, 90, 12, { st: ['maldicion', 100] }], [20, 'Eclipse', 'mag', 70, 95, 12, { all: 1, st: ['maldicion', 15] }], [30, 'Abismo', 'mag', 125, 90, 6, { recoil: .2, risk: 1.3 }]]
};
const MOVES = {};
const addMoves = (tbl, kind) => {
  for (const k in tbl) tbl[k].forEach((m, i) => {
    MOVES[k + '_' + i] = { id: k + '_' + i, lv: m[0], n: m[1], c: m[2], p: m[3], a: m[4], pp: m[5], fx: m[6], t: kind === 'fam' ? 'forja' : k, src: kind };
  });
};
addMoves(FAM_MV, 'fam'); addMoves(TYPE_MV, 'type');
MOVES.embate = { id: 'embate', lv: 0, n: 'Embate Agónico', c: 'fis', p: 40, a: 0, pp: 99, fx: { recoil: .3 }, t: 'forja', src: 'fam' };
const CAT_N = { fis: 'Físico', mag: 'Éter', est: 'Apoyo' };
function describeMove(m) {                            // la descripción sale de los efectos reales
  const f = m.fx, o = [];
  const st = d => Object.entries(d).map(([k, v]) => STAT_N[k] + (v > 1 ? ' x' + v : '')).join(' y ');
  if (f.all) o.push('Barrido: +25% contra quien lleva dos armas.');
  if (f.hits) o.push(f.hits[0] === f.hits[1] ? `Golpea ${f.hits[0]} veces.` : `Golpea de ${f.hits[0]} a ${f.hits[1]} veces.`);
  if (f.prio > 0 && m.p) o.push('Ataca antes que el rival.');
  if (f.protect) o.push('Bloquea todo ataque este turno.');
  if (f.taunt) o.push('Quita 1 de Ímpetu al rival.');
  if (f.counter) o.push('Devuelve x1.3 el daño físico recibido.');
  if (f.st) o.push(f.st[1] >= 100 ? `Causa ${STATUS[f.st[0]].n}.` : `${f.st[1]}% de causar ${STATUS[f.st[0]].n}.`);
  if (f.rst) o.push('Causa un estado alterado al azar.');
  if (f.dn) o.push(`${f.dnc >= 100 ? 'Baja' : f.dnc + '% de bajar'} ${st(f.dn)}.`);
  if (f.up) o.push(`Sube ${st(f.up)}.`);
  if (f.upAll) o.push(`Sube ${st(f.upAll)}.`);
  if (f.selfDn) o.push(`Baja tu ${st(f.selfDn)}.`);
  if (f.drain) o.push(`Drena el ${f.drain * 100 | 0}% del daño.`);
  if (f.recoil) o.push(`Riesgo: sufres el ${Math.round(f.recoil * 100)}% del daño.`);
  if (f.risk) o.push('Más fuerte contra malditos.');
  if (f.heal) o.push(`Recupera el ${Math.round(f.heal * 70)}% de tu vida.`);
  if (f.healAll) o.push(`Recupera el ${Math.round(f.healAll * 70)}% de tu vida.`);
  if (f.cureAll) o.push('Limpia los estados alterados.');
  if (f.crit) o.push('Crítico elevado.');
  if (f.exec) o.push('Más daño si el rival tiene menos de media vida.');
  if (f.flinch) o.push(`${f.flinch}% de aturdir.`);
  if (f.brk) o.push('Rompe la guardia.');
  if (f.vsDef) o.push('Letal contra lanzas y escudos.');
  if (f.pierce) o.push('Ignora mejoras de defensa.');
  if (f.noLine) o.push('Ignora la guardia.');
  if (f.agile) o.push('Más daño a armas ágiles.');
  if (f.useDef) o.push('Usa la Defensa como ataque.');
  if (!m.a && m.p) o.push('Nunca falla.');
  return o.join(' ') || 'Un golpe limpio y directo.';
}

/* ---------- Objetos ---------- */
const ITEMS = {
  sello_b: { n: 'Sello Básico', cat: 'sello', price: 120, mult: 1, d: 'Sello de Ánima que doma armas salvajes debilitadas.', ic: ['seal', '#c86a4a'] },
  sello_t: { n: 'Sello Templado', cat: 'sello', price: 350, mult: 1.7, d: 'Sello de Ánima más firme. Doma mejor.', ic: ['seal', '#4a88c8'] },
  sello_m: { n: 'Sello Maestro', cat: 'sello', price: 1200, mult: 4, d: 'Sello de los Maestros. Casi nunca falla.', ic: ['seal', '#a050c0'] },
  kit: { n: 'Kit de Afilado', cat: 'cura', price: 80, get heal() { return Math.round(60 * curaK()); }, get d() { return `Venda y afila: recuperas ${this.heal} de vida.`; }, ic: ['kit', '#58a858'] },
  kit2: { n: 'Kit Avanzado', cat: 'cura', price: 260, get heal() { return Math.round(170 * curaK()); }, get d() { return `Recuperas ${this.heal} de vida.`; }, ic: ['kit', '#4888d0'] },
  kit3: { n: 'Kit Maestro', cat: 'cura', price: 700, heal: 9999, d: 'Recuperas toda tu vida.', ic: ['kit', '#d8a030'] },
  aceite: { n: 'Aceite de Éter', cat: 'cura', price: 240, pp: 10, d: 'Recupera 10 usos de cada técnica de un arma.', ic: ['bottle', '#9060d0'] },
  pano: { n: 'Paño Purificador', cat: 'cura', price: 100, cure: 1, d: 'Limpia cualquier estado alterado.', ic: ['cloth', '#f0e8d0'] },
  chispa: { n: 'Chispa Vital', cat: 'cura', price: 600, revive: .5, d: 'Si caes en combate, se enciende sola y te levanta con media vida. Una vez por pelea.', ic: ['spark', '#ffb030'] },
  humo: { n: 'Humo de Forja', cat: 'uso', price: 150, repel: 150, d: 'Ahuyenta armas salvajes durante 150 pasos.', ic: ['bottle', '#808890'] },
  drusa: { n: 'Drusa de Éter', cat: 'mineral', get price() { return G?.plus ? 9600 : 2400; }, lvl: 1, d: 'Mineral raro. Sube 1 nivel al instante.', ic: ['druse', '#60d8f0'] },
  zaahita: { n: 'Zaahita', cat: 'mineral', price: 4800, une: 1, get d() { return `Mineral de dos caras, rarísimo. Fusiona dos armas del mismo tipo y distinto elemento${G?.plus ? ', o dos ya fusionadas' : ''}.`; }, ic: ['zaah', '#7a4cc8'] },
  hierro: { n: 'Hierro', cat: 'metal', price: 60, tier: 0, get d() { return `Metal base. Tres lingotes forjan un arma de Nv. ${METAL[0].lv}.`; }, ic: ['ingot', '#98a0ac'] },
  acero: { n: 'Acero', cat: 'metal', price: 220, tier: 1, get d() { return `Metal base. Tres lingotes forjan un arma de Nv. ${METAL[1].lv}.`; }, ic: ['ingot', '#6c98c8'] },
  mithril: { n: 'Mithril', cat: 'metal', price: 700, tier: 2, get d() { return `Metal base. Tres lingotes forjan un arma de Nv. ${METAL[2].lv}.`; }, ic: ['ingot', '#78e0d0'] }
};
const METAL = [{ id: 'hierro', get lv() { return forjaPlus(.8) || 5; }, iv: 8 }, { id: 'acero', get lv() { return forjaPlus(.88) || 12; }, iv: 16 }, { id: 'mithril', get lv() { return forjaPlus(.96) || [21, 21, 21, 24, 31, 39, 46, 54, 62, 70, 78][Math.min(10, emblems())]; }, iv: 24 }];
for (const t of TYPE_IDS.slice(1)) ITEMS['nucleo_' + t] = { n: $E ? TYPES[t].n + ' Core' : 'Núcleo de ' + TYPES[t].n, cat: 'nucleo', price: 280, el: t, d: `Infunde ${TYPES[t].n} al forjar un arma nueva.`, ic: ['orb', TYPES[t].r[2]] };
const STONE_C = { solar: '#ff9830', abisal: '#3070d8', tormenta: '#f0d030', astral: '#ffe8f0', umbria: '#7040a8' };
for (const b in BRANCH) ITEMS['piedra_' + b] = {
  n: $E ? BRANCH[b].n + ' Stone' : 'Piedra ' + BRANCH[b].n, cat: 'piedra', price: 1800, branch: b, ic: ['gem', STONE_C[b]],
  d: `Evolución ramificada: añade ${TYPES[BRANCH[b].t[0]].n} (o ${TYPES[BRANCH[b].t[1]].n}). Desde Nv. 10.`
};
const BAG_TABS = [['Sellos', ['sello']], ['Reparación', ['cura', 'uso']], ['Minerales', ['mineral', 'piedra']], ['Forja', ['metal', 'nucleo']]];
