// Qué hay en el mundo, qué cuesta y qué da. Todo lo que se puede ajustar sin tocar las reglas vive aquí.

/** Casillas por lado de cada isla. */
export const N = 96;
/** Un paso del motor, en segundos. */
export const PASO = 1 / 60;
export const DIA = 150, NOCHE = 80, VUELTA = DIA + NOCHE;
export const HAMBRE_POR_SEGUNDO = .27, VIDA_MAX = 100, HAMBRE_MAX = 100;
export const CABEN = 4;

// ---- lo que se lleva en la mochila
export const COSAS = ['madera', 'piedra', 'fibra', 'cobre', 'hierro', 'trigo', 'baya', 'platano', 'pescado', 'pan', 'pan_platano', 'pan_bayas', 'empanada'] as const;
export type Cosa = typeof COSAS[number];
export type Bolsa = Partial<Record<Cosa, number>>;
export const NOMBRE_COSA: Record<Cosa, [uno: string, varios: string]> = {
  madera: ['madera', 'maderas'], piedra: ['piedra', 'piedras'], fibra: ['fibra', 'fibras'], cobre: ['cobre', 'cobres'], hierro: ['hierro', 'hierros'], trigo: ['trigo', 'trigos'], baya: ['baya', 'bayas'], platano: ['plátano', 'plátanos'],
  pescado: ['pescado', 'pescados'], pan: ['pan', 'panes'], pan_platano: ['pan de plátano', 'panes de plátano'], pan_bayas: ['pan de bayas', 'panes de bayas'], empanada: ['empanada', 'empanadas'],
};
export const cuantas = (c: Cosa, n: number) => `${n} ${NOMBRE_COSA[c][n === 1 ? 0 : 1]}`;

export type Efecto = 'veloz' | 'fuerte' | 'abrigado';
export const EFECTOS: Record<Efecto, { nombre: string; dice: string }> = {
  veloz: { nombre: 'Veloz', dice: 'Caminas más rápido' }, fuerte: { nombre: 'Fuerte', dice: 'Pegas más duro y cortas más rápido' }, abrigado: { nombre: 'Abrigado', dice: 'La tormenta no te quita vida' },
};
/** Lo que se come: cuánto llena, cuánto cura y qué efecto deja. */
export const COMIDA: Partial<Record<Cosa, { hambre: number; vida: number; efecto?: Efecto; dura?: number }>> = {
  baya: { hambre: 6, vida: 1 }, platano: { hambre: 11, vida: 2 }, pescado: { hambre: 14, vida: 3 },
  pan: { hambre: 38, vida: 10 }, pan_platano: { hambre: 45, vida: 14, efecto: 'veloz', dura: 60 }, pan_bayas: { hambre: 45, vida: 14, efecto: 'fuerte', dura: 60 }, empanada: { hambre: 55, vida: 20, efecto: 'abrigado', dura: 120 },
};
export type Receta = 'pan' | 'pan_platano' | 'pan_bayas' | 'empanada';
export const RECETAS: Record<Receta, { nombre: string; pide: Bolsa }> = {
  pan: { nombre: 'Pan', pide: { trigo: 2, madera: 1 } },
  pan_platano: { nombre: 'Pan de plátano', pide: { trigo: 2, platano: 2, madera: 1 } },
  pan_bayas: { nombre: 'Pan de bayas', pide: { trigo: 2, baya: 3, madera: 1 } },
  empanada: { nombre: 'Empanada de pescado', pide: { trigo: 2, pescado: 1, madera: 1 } },
};

// ---- herramientas: 0 es no tenerla; 1 piedra, 2 cobre, 3 hierro
export const UTILES = ['hacha', 'pico', 'lanza', 'cana', 'espada', 'armadura'] as const;
export type Util = typeof UTILES[number];
export type Niveles = Record<Util, number>;
export const NIVEL = ['', 'piedra', 'cobre', 'hierro'] as const;
export const UTIL: Record<Util, { nombre: string; sirve: string; /** Solo se hace junto a la fragua. */ fragua?: boolean; /** La espada y la armadura empiezan en cobre. */ desde: number; pide: (Bolsa | null)[] }> = {
  hacha: { nombre: 'Hacha', sirve: 'Tala más rápido', desde: 1, pide: [null, { madera: 3, piedra: 2 }, { madera: 4, cobre: 4 }, { madera: 4, hierro: 5 }] },
  pico: { nombre: 'Pico', sirve: 'Pica peñas y minerales', desde: 1, pide: [null, { madera: 4, piedra: 3 }, { madera: 4, cobre: 5 }, { madera: 4, hierro: 6 }] },
  lanza: { nombre: 'Lanza', sirve: 'Pega de lejos', desde: 1, pide: [null, { madera: 3, piedra: 2, fibra: 2 }, { madera: 3, cobre: 4, fibra: 2 }, { madera: 3, hierro: 5, fibra: 2 }] },
  cana: { nombre: 'Caña', sirve: 'Pesca frente al agua', desde: 1, pide: [null, { madera: 3, fibra: 4 }, { madera: 2, fibra: 3, cobre: 2 }, { madera: 2, fibra: 3, hierro: 2 }] },
  espada: { nombre: 'Espada', sirve: 'Pega más que la lanza', fragua: true, desde: 2, pide: [null, null, { madera: 2, cobre: 6 }, { madera: 2, hierro: 8 }] },
  armadura: { nombre: 'Armadura', sirve: 'Aguantas más golpes', fragua: true, desde: 2, pide: [null, null, { fibra: 4, cobre: 8 }, { fibra: 6, hierro: 10 }] },
};
export const nombreUtil = (u: Util, n: number) => `${UTIL[u].nombre} de ${u === 'cana' && n === 1 ? 'madera' : NIVEL[n]}`;
/** Cuánto quita cada golpe con la mano o con cada nivel. */
export const GOLPE = { mano: 1, hacha: [1, 2, 3, 5], pico: [1, 2, 3, 5], puno: 2, lanza: [0, 5, 7, 9], espada: [0, 0, 9, 12] } as const;
export const ALCANCE = { mano: 1.25, lanza: 2.15, espada: 1.7 } as const, CUBRE = [0, 0, .3, .5] as const;
/** Segundos que tarda en picar la pesca con cada caña. */
export const PICA = [0, [2.6, 4.4], [1.8, 3.2], [1.2, 2.2]] as const;

// ---- suelo
export const S = { hondo: 0, agua: 1, arena: 2, pasto: 3, bosque: 4, tierra: 5, roca: 6, tablas: 7, empedrado: 8 } as const;
export const esAgua = (s: number) => s < 2;

// ---- lo que está parado en una casilla
export const C = {
  nada: 0, arbol: 1, palmera: 2, palmera_sola: 3, arbusto: 4, arbusto_solo: 5, roca: 6, hierba: 7, trigo: 8, pena: 9, veta_cobre: 10, veta_hierro: 11, tocon: 12, botella: 13, flor: 14, tronco: 15, piedrita: 16,
  pared: 30, puerta: 31, fogata: 32, cama: 33, trigal: 34, horno: 35, barco: 36, trampa: 37, platanar: 38, banco: 39, cofre: 40, mesa: 41, silla: 42, fragua: 43,
  muro: 50, barril: 51, farol: 52, puesto: 53, horno_viejo: 54,
} as const;
export type Ide = typeof C[keyof typeof C];
type Herramienta = 'hacha' | 'pico' | 'mano';
export interface Natural { nombre: string; verbo: string; con: Herramienta; /** Nivel que exige. */ pide?: number; vida: number; solida: boolean; da: [Cosa, number, number][]; /** En qué se vuelve y en cuántos segundos regresa a ser `vuelve`. */ queda?: Ide; tarda?: number; vuelve?: Ide }
export const NATURAL: Partial<Record<Ide, Natural>> = {
  [C.arbol]: { nombre: 'Árbol', verbo: 'Talar', con: 'hacha', vida: 8, solida: true, da: [['madera', 3, 4], ['fibra', 0, 1]], queda: C.tocon, tarda: 420, vuelve: C.arbol },
  [C.palmera]: { nombre: 'Palmera', verbo: 'Bajar plátanos', con: 'mano', vida: 1, solida: true, da: [['platano', 2, 2]], queda: C.palmera_sola, tarda: 200, vuelve: C.palmera },
  [C.palmera_sola]: { nombre: 'Palmera', verbo: 'Talar', con: 'hacha', vida: 8, solida: true, da: [['madera', 2, 3], ['fibra', 1, 2]], queda: C.tocon, tarda: 420, vuelve: C.palmera_sola },
  [C.arbusto]: { nombre: 'Arbusto', verbo: 'Recoger', con: 'mano', vida: 1, solida: false, da: [['baya', 2, 3]], queda: C.arbusto_solo, tarda: 150, vuelve: C.arbusto },
  [C.arbusto_solo]: { nombre: 'Arbusto sin bayas', verbo: 'Arrancar', con: 'mano', vida: 3, solida: false, da: [['fibra', 1, 1]], queda: C.nada },
  [C.roca]: { nombre: 'Roca', verbo: 'Picar', con: 'pico', vida: 8, solida: true, da: [['piedra', 3, 4]], queda: C.nada },
  [C.hierba]: { nombre: 'Hierba alta', verbo: 'Recoger', con: 'mano', vida: 1, solida: false, da: [['fibra', 1, 2]], queda: C.nada, tarda: 260, vuelve: C.hierba },
  [C.trigo]: { nombre: 'Trigo silvestre', verbo: 'Cosechar', con: 'mano', vida: 1, solida: false, da: [['trigo', 1, 1]], queda: C.nada, tarda: 300, vuelve: C.trigo },
  [C.pena]: { nombre: 'Peña', verbo: 'Picar', con: 'pico', pide: 1, vida: 6, solida: true, da: [['piedra', 1, 2]], queda: C.nada },
  [C.veta_cobre]: { nombre: 'Veta de cobre', verbo: 'Picar', con: 'pico', pide: 1, vida: 10, solida: true, da: [['cobre', 2, 3]], queda: C.nada },
  [C.veta_hierro]: { nombre: 'Veta de hierro', verbo: 'Picar', con: 'pico', pide: 2, vida: 14, solida: true, da: [['hierro', 2, 3]], queda: C.nada },
  [C.tocon]: { nombre: 'Tocón', verbo: 'Arrancar', con: 'hacha', vida: 4, solida: false, da: [['madera', 1, 1]], queda: C.nada },
  [C.flor]: { nombre: 'Flor', verbo: 'Recoger', con: 'mano', vida: 1, solida: false, da: [['fibra', 1, 1]], queda: C.nada },
  [C.tronco]: { nombre: 'Madera del naufragio', verbo: 'Recoger', con: 'mano', vida: 1, solida: false, da: [['madera', 2, 2]], queda: C.nada },
  [C.piedrita]: { nombre: 'Piedra suelta', verbo: 'Recoger', con: 'mano', vida: 1, solida: false, da: [['piedra', 1, 1]], queda: C.nada },
};

// ---- lo que se construye
export const PIEZAS = ['piso', 'pared', 'puerta', 'fogata', 'cama', 'trigal', 'horno', 'barco', 'trampa', 'platanar', 'banco', 'cofre', 'mesa', 'silla', 'fragua'] as const;
export type Pieza = typeof PIEZAS[number];
export type Plano = 'trampa' | 'platanar';
export interface DatoPieza { nombre: string; sirve: string; pide: Bolsa; /** El piso va debajo de lo demás: no ocupa la casilla. */ cosa: Ide | 0; solida: boolean; banco?: boolean; plano?: Plano; campo?: boolean; agua?: boolean; /** Lo que da al cosechar y cada cuánto. */ da?: [Cosa, number]; tarda?: number; luz?: number; duele?: number }
export const PIEZA: Record<Pieza, DatoPieza> = {
  piso: { nombre: 'Piso', sirve: 'Con paredes y puerta, el cuarto se techa solo', pide: { madera: 1 }, cosa: 0, solida: false },
  pared: { nombre: 'Pared', sirve: 'No pasa nadie', pide: { madera: 2 }, cosa: C.pared, solida: true },
  puerta: { nombre: 'Puerta', sirve: 'Se abre para ti, no para los jabalíes', pide: { madera: 3 }, cosa: C.puerta, solida: false },
  fogata: { nombre: 'Fogata', sirve: 'Alumbra, ahuyenta y te abriga en la tormenta', pide: { madera: 3, piedra: 2 }, cosa: C.fogata, solida: true, luz: 5.5 },
  cama: { nombre: 'Cama', sirve: 'Duerme hasta que amanezca', pide: { madera: 6, fibra: 4 }, cosa: C.cama, solida: true },
  trigal: { nombre: 'Trigal', sirve: 'Da 3 trigos cada rato; con lluvia crece el doble', pide: { madera: 2, fibra: 3 }, cosa: C.trigal, solida: false, campo: true, da: ['trigo', 3], tarda: 75 },
  horno: { nombre: 'Horno', sirve: 'Hornea los cuatro panes', pide: { piedra: 8, madera: 4 }, cosa: C.horno, solida: true, luz: 3 },
  barco: { nombre: 'Barco', sirve: 'Ponlo en el agua, junto a la orilla, y viaja a otra isla', pide: { madera: 25, fibra: 10, piedra: 5 }, cosa: C.barco, solida: true, agua: true },
  trampa: { nombre: 'Trampa de púas', sirve: 'Lastima a los jabalíes que la pisan', pide: { madera: 5, piedra: 2 }, cosa: C.trampa, solida: false, plano: 'trampa', duele: 12 },
  platanar: { nombre: 'Platanar', sirve: 'Da 2 plátanos cada rato', pide: { madera: 2, fibra: 4, platano: 1 }, cosa: C.platanar, solida: false, plano: 'platanar', campo: true, da: ['platano', 2], tarda: 90 },
  banco: { nombre: 'Mesa de trabajo', sirve: 'Te deja hacer cofres, mesas y sillas', pide: { madera: 8, piedra: 4 }, cosa: C.banco, solida: true },
  cofre: { nombre: 'Cofre', sirve: 'Si mueres, despiertas junto a él con lo guardado', pide: { madera: 8, fibra: 2 }, cosa: C.cofre, solida: true, banco: true },
  mesa: { nombre: 'Mesa', sirve: 'Comer a la mesa llena más', pide: { madera: 4 }, cosa: C.mesa, solida: true, banco: true },
  silla: { nombre: 'Silla', sirve: 'Comer a la mesa llena más', pide: { madera: 2 }, cosa: C.silla, solida: false, banco: true },
  fragua: { nombre: 'Fragua', sirve: 'Forja la espada y la armadura', pide: { piedra: 14, madera: 6 }, cosa: C.fragua, solida: true, luz: 3 },
};
export const PIEZA_DE = Object.fromEntries(PIEZAS.filter(p => PIEZA[p].cosa).map(p => [PIEZA[p].cosa, p])) as Partial<Record<number, Pieza>>;

const SOLIDAS = new Uint8Array(64);
for (const [i, n] of Object.entries(NATURAL)) SOLIDAS[+i] = n.solida ? 1 : 0;
for (const p of PIEZAS) if (PIEZA[p].cosa) SOLIDAS[PIEZA[p].cosa] = PIEZA[p].solida ? 1 : 0;
for (const c of [C.muro, C.barril, C.farol, C.puesto, C.horno_viejo]) SOLIDAS[c] = 1;
export const esSolida = (c: number) => SOLIDAS[c] === 1;
/** Lo que cierra un cuarto. */
export const cierra = (c: number) => c === C.pared || c === C.puerta || c === C.muro || c === C.pena;

// ---- islas
export const ISLAS = ['naufragio', 'cobre', 'hierro', 'puerto'] as const;
export type Isla = typeof ISLAS[number];
export const ISLA: Record<Isla, { nombre: string; dice: string; /** Jabalíes de esta isla. */ jabali: { nombre: string; vida: number; golpe: number; rapido: number; tope: number } }> = {
  naufragio: { nombre: 'Isla del Naufragio', dice: 'Donde te dejó Don Rancio', jabali: { nombre: 'Jabalí', vida: 14, golpe: 9, rapido: 2.5, tope: 2 } },
  cobre: { nombre: 'Isla del Cobre', dice: 'Hay cobre en sus peñas', jabali: { nombre: 'Jabalí cobrizo', vida: 24, golpe: 13, rapido: 2.8, tope: 3 } },
  hierro: { nombre: 'Isla de Hierro', dice: 'Hay hierro, y jabalíes acorazados', jabali: { nombre: 'Jabalí acorazado', vida: 38, golpe: 18, rapido: 3, tope: 4 } },
  puerto: { nombre: 'Puerto del Traidor', dice: 'Aquí se esconde Don Rancio', jabali: { nombre: 'Jabalí del puerto', vida: 34, golpe: 16, rapido: 3.1, tope: 3 } },
};
export const PISTAS = 3;

// ---- isleños
export type Isleno = 'marea' | 'herrero';
export interface Trato { da: Bolsa; recibe?: Bolsa; plano?: Plano }
export const ISLENO: Record<Isleno, { nombre: string; isla: Isla; saludo: string; tratos: Trato[] }> = {
  marea: { nombre: 'Doña Marea', isla: 'cobre', saludo: 'Huele a pan. Hace años que aquí solo comemos sal. ¿Hacemos trueque?', tratos: [{ da: { pan: 2 }, recibe: { cobre: 3 } }, { da: { pescado: 3 }, recibe: { cobre: 2 } }, { da: { pan: 3 }, plano: 'trampa' }] },
  herrero: { nombre: 'El Herrero Tuerto', isla: 'hierro', saludo: 'Con un ojo veo el hierro y con la nariz, tu pan. Habla.', tratos: [{ da: { pan: 2 }, recibe: { hierro: 2 } }, { da: { empanada: 1 }, recibe: { hierro: 3 } }, { da: { pan_bayas: 2 }, plano: 'platanar' }] },
};
export const NOMBRE_PLANO: Record<Plano, string> = { trampa: 'Plano de la trampa de púas', platanar: 'Semillas de platanar' };

// ---- criaturas
export const CHANGO = { pide: 3, rapido: 3.5, golpe: 3, trabajo: 1, cada: .95 } as const;
export const RANCIO = { vida: 80, descuido: 14, golpe: 18, porAmigo: 48, rapido: 2.5 } as const;
export const VIAJE_TORMENTA = 25;

// ---- historia
export const BITACORA: [titulo: string, texto: string][] = [
  ['Hoja 1 de la bitácora', 'Noche 3. Mi socio duerme. Mañana se queda en la isla del naufragio y en el puerto diré que se ahogó. La masa madre ya viaja en mi baúl: cien años de trabajo ajeno, y ahora son míos. Don Rancio.'],
  ['Hoja 2 de la bitácora', 'Día 9. El pan no me sube. Sigo la receta letra por letra y lo que sale del horno es piedra. La masa se apaga en mis manos, como si supiera de quién era. Pongo rumbo al norte, donde nadie me conozca.'],
  ['Hoja 3 de la bitácora', 'Día 21. Abrí mi panadería en un puerto escondido, entre los peñascos negros. Con hambre, la gente paga lo que sea por un pan duro. Quien junte estas tres hojas sabrá llegar. Por eso las tiré al mar.'],
];
