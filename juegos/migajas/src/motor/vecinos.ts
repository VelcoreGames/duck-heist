// La gente de los pueblos: quiénes son, a qué hora andan dónde, y cómo se gana o se pierde su cariño.
import type { Aldea } from './aldeas.ts';
import type { Entero } from './aspecto.ts';
import { fijo } from './azar.ts';
import { C, N, VUELTA, type Bolsa, type Cosa, type Isla } from './datos.ts';
import { libre, lejos, px, py, type Tierra } from './mundo.ts';
import type { Chamba } from './oficios.ts';
import { enRuta, ruta, type Ruta } from './pueblo.ts';
import type { Trama } from './vidas.ts';

/** Con qué nombre se guarda a cada quien: `ines` y los demás en los mapas de antes de la 3.3, `v0`, `v1`... en los nuevos. */
export type Quien = string;
/** Con quiénes se podía ligar en los mapas de antes. */
export const LIGAN = ['ines', 'tomas', 'renata', 'julian', 'lucia', 'bruno', 'alma', 'elias'] as const;
/** Cómo va la relación. 0 nada, 1 pareja, 2 prometidos, 3 casados, 4 terminaron. */
export type Estado = 0 | 1 | 2 | 3 | 4;
export interface Lazo {
  /** Cariño, de 0 a 100. */ p: number; /** Pláticas que ya tuvieron. */ n: number; e: Estado;
  /** Último día en que platicaron, recibió un regalo, hubo coqueteo y hubo beso. */ dia: number; reg: number; coq: number; beso: number; /** Último día en que trajo algo a la casa. */ ayu?: number;
  /** Supo que coqueteaste con alguien más. */ celos?: Quien; /** La cama de la casa donde viven. */ casa?: { isla: Isla; i: number };
}
export const nuevoLazo = (): Lazo => ({ p: 0, n: 0, e: 0, dia: 0, reg: 0, coq: 0, beso: 0 });
/** Lo que trae además de su aspecto. `pantalon` 1 es café; `bufanda` es un color de la ropa; `cuero`, un mandil de fragua. */
export interface Senas { alto?: number; edad?: number; lentes?: boolean; cicatriz?: boolean; aretes?: boolean; pecas?: boolean; flor?: boolean; parche?: boolean; bufanda?: number; pantalon?: number; gorro?: 'marino' | 'visera'; cuero?: boolean }
export interface Persona {
  nombre: string; /** Nombre corto. */ corto: string; edad: number; oficio: string; mujer: boolean; isla: Isla; aspecto: Entero; senas: Senas; /** A partir de qué hora del día va a qué lugar del pueblo. */ agenda: [number, string][]; /** En qué casa duerme. */ casa: string;
  /** Si busca con quién, si ya es mayor o si atiende la cantina. */ papel: 'liga' | 'mayor' | 'cantina'; chamba?: Chamba; /** Lo que se trae con sus vecinos. */ lazos?: { v: Quien; que: Trama }[];
}
const A = (sexo: number, piel: number, pelo: number, peinado: number, ojos: number, barba: number, estilo: number, ropa: number, cuerpo = 1, gorro = 0, mandil = 0): Entero => ({ sexo, piel, pelo, peinado, ojos, barba, estilo, ropa, cuerpo, gorro, mandil });
/** La gente de siempre, para los mapas que empezaron antes de la 3.3. */
export const PERSONA: Record<string, Persona> = {
  ines: { nombre: 'Inés Barragán', corto: 'Inés', edad: 31, oficio: 'Pescadora y buza', mujer: true, isla: 'naufragio', aspecto: A(1, 2, 0, 9, 1, 0, 2, 1), senas: { aretes: true, cicatriz: true }, papel: 'liga', casa: '2', agenda: [[7, 'x'], [84, '6'], [112, 'q'], [172, '2']] },
  tomas: { nombre: 'Tomás Arce', corto: 'Tomás', edad: 34, oficio: 'Carpintero de ribera', mujer: false, isla: 'naufragio', aspecto: A(0, 1, 5, 2, 2, 4, 1, 5, 2), senas: { pantalon: 1 }, papel: 'liga', casa: '1', agenda: [[4, 'u'], [92, '7'], [124, 'j'], [180, '1']] },
  chucho: { nombre: 'Don Chucho', corto: 'Don Chucho', edad: 71, oficio: 'Pescador retirado', mujer: false, isla: 'naufragio', aspecto: A(0, 3, 7, 11, 5, 5, 0, 7, 0, 2), senas: { edad: 71 }, papel: 'mayor', casa: '3', agenda: [[14, '9'], [70, '8'], [140, 'o'], [166, '3']] },
  renata: { nombre: 'Renata Quiroga', corto: 'Renata', edad: 29, oficio: 'Geóloga de la mina', mujer: true, isla: 'cobre', aspecto: A(1, 0, 4, 4, 2, 0, 1, 8), senas: { pecas: true }, papel: 'liga', casa: '1', agenda: [[5, 'y'], [96, '8'], [128, 'o'], [182, '1']] },
  julian: { nombre: 'Julián Ferrer', corto: 'Julián', edad: 33, oficio: 'Médico del pueblo', mujer: false, isla: 'cobre', aspecto: A(0, 4, 0, 3, 4, 1, 3, 6), senas: { lentes: true, pantalon: 1 }, papel: 'liga', casa: '2', agenda: [[10, 'x'], [60, '2'], [98, '7'], [134, 'q'], [190, '2']] },
  lucia: { nombre: 'Lucía Montes', corto: 'Lucía', edad: 27, oficio: 'Cantante de la cantina', mujer: true, isla: 'cobre', aspecto: A(1, 1, 5, 7, 0, 0, 4, 9, 0), senas: { aretes: true, flor: true }, papel: 'liga', casa: '3', agenda: [[34, '9'], [88, '6'], [118, 'j'], [196, '3']] },
  evaristo: { nombre: 'Don Evaristo', corto: 'Don Evaristo', edad: 58, oficio: 'Dueño de la cantina La Veta Negra', mujer: false, isla: 'cobre', aspecto: A(0, 2, 3, 3, 0, 2, 1, 6, 2, 0, 1), senas: { edad: 58 }, papel: 'cantina', casa: '4', agenda: [[0, '4']] },
  bruno: { nombre: 'Bruno Salvatierra', corto: 'Bruno', edad: 36, oficio: 'Guardia, antes soldado', mujer: false, isla: 'hierro', aspecto: A(0, 3, 0, 1, 1, 4, 3, 5, 2), senas: { cicatriz: true, alto: 4 }, papel: 'liga', casa: '2', agenda: [[24, '8'], [66, 'p'], [104, 'u'], [206, '2']] },
  alma: { nombre: 'Alma Rivas', corto: 'Alma', edad: 30, oficio: 'Armera', mujer: true, isla: 'hierro', aspecto: A(1, 5, 0, 10, 5, 0, 0, 0, 1, 3, 1), senas: { aretes: true }, papel: 'liga', casa: '1', agenda: [[5, 'x'], [90, '7'], [126, 'q'], [178, '1']] },
  elias: { nombre: 'Elías Noriega', corto: 'Elías', edad: 28, oficio: 'Farero y poeta', mujer: false, isla: 'hierro', aspecto: A(0, 0, 6, 6, 3, 0, 2, 2, 0, 4), senas: { bufanda: 3 }, papel: 'liga', casa: '5', agenda: [[40, '9'], [82, '6'], [116, 'z'], [198, '5']] },
  matilde: { nombre: 'Matilde la Güera', corto: 'Matilde', edad: 49, oficio: 'Dueña de la cantina El Último Trago', mujer: true, isla: 'hierro', aspecto: A(1, 4, 2, 8, 3, 0, 4, 4, 2, 0, 1), senas: { edad: 49, aretes: true }, papel: 'cantina', casa: '4', agenda: [[0, '4']] },
};
export const liga = (P: Persona) => P.papel === 'liga';
export const delPueblo = (A: Aldea, isla: Isla) => A.quienes.filter(v => A.de[v].isla === isla);

// ---- dónde anda cada quien: sale de la hora, así que en todos los aparatos es lo mismo sin tener que avisarse
export interface Donde { v: Quien; x: number; y: number; dir: number; anda: boolean; duerme: boolean; /** La cama donde duerme. */ cama: number }
const PASOS_S = 2, rutas = new WeakMap<Tierra, Map<string, Ruta | null>>();
const camino = (t: Tierra, a: number, b: number, clave: string) => { let m = rutas.get(t); if (!m) rutas.set(t, m = new Map()); let r = m.get(clave); if (r === undefined) { if (m.size > 160) m.clear(); m.set(clave, r = ruta(t, a, b)); } return r; };
/** Cada quien camina un poco de su lado: si dos llevan el mismo rumbo van juntos y no uno encima del otro. */
const CARRIL = [[0, 0], [.18, .34], [-.18, -.34], [.2, -.3], [-.2, .3]];
export function dondeEnPueblo(t: Tierra, v: Quien, q: Persona, hora: number): Donde | null {
  const p = t.pueblo; if (!p || q.isla !== t.isla) return null; const g = q.agenda, h = hora; let k = g.length - 1; for (let n = 0; n < g.length; n++) if (h >= g[n][0]) k = n; if (h < g[0][0]) k = g.length - 1;
  const sitio = g[k][1], a = p.sitio[sitio], antes = p.sitio[g[(k + g.length - 1) % g.length][1]], lleva = (h - g[k][0] + VUELTA) % VUELTA; if (a === undefined || antes === undefined) return null;
  if (a !== antes) { const r = camino(t, antes, a, `${antes}|${a}`); if (r) { const n = lleva * PASOS_S, L = r.d[r.d.length - 1]; if (n < L) { const e = enRuta(r, n), [x, y] = CARRIL[v[0] === 'v' ? (+v.slice(1) || 0) % 5 : 0], q = Math.min(1, n, L - n); return { v, ...e, x: e.x + x * q, y: e.y + y * q, anda: true, duerme: false, cama: -1 }; } } }
  const cama = sitio !== q.casa ? -1 : t.cosa[a - 1] === C.cama_p ? a - 1 : t.cosa[a + 1] === C.cama_p ? a + 1 : -1, duerme = cama >= 0 && (h > 168 || h < 24) && g.length > 1, z = Math.floor(h / 5), giro = fijo(z, a, 7); return { v, x: px(a), y: py(a), dir: p.mira[sitio] ?? (giro > .8 ? 0 : giro < .2 ? Math.PI : Math.PI / 2), anda: false, duerme, cama };
}
/** Quien ya se casó vive contigo: anda por la casa y de noche duerme. */
export function dondeEnCasa(t: Tierra, v: Quien, i: number, seg: number, hora: number): Donde | null {
  if (t.cosa[i] !== C.cama) return null; const X = i % N, Y = Math.floor(i / N), l: number[] = []; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const j = (Y + b) * N + X + a; if (X + a < 1 || X + a >= N - 1 || Y + b < 1 || Y + b >= N - 1 || !libre(t, j) || !(t.piso[j] || fijo(a, b, i) > .7)) continue; l.push(j); }
  const junto = [i + N, i - 1, i + 1, i - N].find(j => libre(t, j)); if (junto === undefined) return null; if (hora > 176 || hora < 6 || !l.length) return { v, x: px(junto), y: py(junto), dir: Math.PI / 2, anda: false, duerme: true, cama: i };
  const B = 14, z = Math.floor(seg / B), sitio = (k: number) => l[Math.floor(fijo(k, i, 3) * l.length)], de = sitio(z - 1), a = sitio(z), r = de !== a ? camino(t, de, a, `${t.ver}|${de}|${a}`) : null, n = (seg % B) * 1.6, largo = r ? r.d[r.d.length - 1] : 0;
  if (r && largo < B * 1.6 && n < largo) return { v, ...enRuta(r, n), anda: true, duerme: false, cama: -1 }; return { v, x: px(a), y: py(a), dir: fijo(z, 9, i) > .5 ? Math.PI / 2 : fijo(z, 8, i) > .5 ? 0 : Math.PI, anda: false, duerme: false, cama: -1 };
}
export const cercaDe = (d: Donde, x: number, y: number, r: number) => lejos(d.x, d.y, x, y) <= r;

// ---- lo que siente cada quien
export const ESTILO = ['Con sinceridad', 'Con atrevimiento', 'Con humor'] as const;
export interface Gusto { /** El modo de coquetear que le llega y el que le cae mal. */ si: number; no: number; ama: Cosa[]; gusta: Cosa[]; odia: Cosa[]; /** Lo que trae a la casa cada mañana cuando ya viven juntos. */ ayuda: Bolsa }
export const GUSTO: Record<string, Gusto> = {
  ines: { si: 2, no: 1, ama: ['vino', 'empanada'], gusta: ['pan', 'pan_bayas', 'flor', 'perla'], odia: ['piedra', 'fibra'], ayuda: { pescado: 3 } },
  tomas: { si: 0, no: 1, ama: ['pan_platano', 'hierro'], gusta: ['madera', 'pan', 'vino', 'empanada'], odia: ['piedra', 'baya'], ayuda: { madera: 8 } },
  renata: { si: 1, no: 0, ama: ['perla', 'cobre'], gusta: ['vino', 'pan_bayas', 'hierro', 'piedra'], odia: ['flor', 'pescado'], ayuda: { cobre: 3 } },
  julian: { si: 2, no: 1, ama: ['vino', 'pan_bayas'], gusta: ['flor', 'empanada', 'pan', 'baya'], odia: ['piedra', 'hierro'], ayuda: { baya: 5, fibra: 2 } },
  lucia: { si: 0, no: 1, ama: ['flor', 'perla'], gusta: ['vino', 'pan_platano', 'pan', 'baya'], odia: ['pescado', 'madera'], ayuda: { vino: 1, platano: 2 } },
  bruno: { si: 1, no: 2, ama: ['empanada', 'hierro'], gusta: ['pan', 'vino', 'pescado', 'pan_platano'], odia: ['flor', 'fibra'], ayuda: { piedra: 6, pescado: 1 } },
  alma: { si: 1, no: 2, ama: ['hierro', 'pan_bayas'], gusta: ['vino', 'cobre', 'empanada', 'pan'], odia: ['fibra', 'platano'], ayuda: { hierro: 3 } },
  elias: { si: 0, no: 2, ama: ['pan_bayas', 'flor'], gusta: ['vino', 'perla', 'pan', 'baya'], odia: ['hierro', 'cobre'], ayuda: { trigo: 5 } },
};
export const MINIMO = { coquetea: 20, declara: 50, propone: 80 } as const;
export type Como = 'ama' | 'gusta' | 'tibio' | 'odia';
const VALE: Record<Como, number> = { ama: 7, gusta: 4, tibio: 1, odia: -4 };
/** Cómo le cae un regalo y cuánto cariño deja. */
export const regalo = (g: Gusto, c: Cosa): [Como, number] => { const k: Como = g.ama.includes(c) ? 'ama' : g.odia.includes(c) ? 'odia' : g.gusta.includes(c) ? 'gusta' : 'tibio'; return [k, VALE[k]]; };
/** Cómo le cae un coqueteo. Con una copa encima sale un poco mejor. */
export const coqueteo = (g: Gusto, e: number, copas: boolean): ['bien' | 'tibio' | 'mal', number] => { const n = copas ? 1 : 0; return e === g.si ? ['bien', 6 + n] : e === g.no ? ['mal', -4 + n * 2] : ['tibio', 2 + n]; };
export const corazones = (l: Lazo | undefined) => Math.min(10, Math.floor((l?.p ?? 0) / 10));
/** 0 no se conocen, 1 se conocen, 2 se tienen confianza, 3 andan juntos, 4 casados. */
export const etapa = (l: Lazo | undefined) => !l ? 0 : l.e === 3 ? 4 : l.e === 1 || l.e === 2 ? 3 : l.p >= 40 ? 2 : l.p >= 12 ? 1 : 0;
export const comoVan = (l: Lazo | undefined, ellas = false) => l?.e === 3 ? ellas ? 'Casadas' : 'Casados' : l?.e === 2 ? ellas ? 'Prometidas' : 'Prometidos' : l?.e === 1 ? 'Pareja' : l?.e === 4 ? 'Terminaron' : ['Apenas se conocen', 'Se conocen', 'Se tienen confianza'][etapa(l)];
