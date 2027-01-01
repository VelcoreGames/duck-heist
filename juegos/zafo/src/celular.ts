// Las reglas de jugar con un solo celular, que se van pasando. No usa internet: todo pasa aquí.
import type { Largo, Tipo } from './tipos';

/** Sale una carta para todos y se tocan las caras de quienes suman. */
export type DeTodos = 'nunca' | 'probable' | 'piensen' | 'fondo';
/** Le toca a una persona a la vez, con su carta o sus palabras. */
export type DeTurno = 'mimica' | 'prohibida' | 'bomba' | 'tres' | 'cuento' | 'conoces' | 'sintonia';
export type DeUno = DeTodos | 'verdad' | 'impostor' | DeTurno;
export const DE_UNO: DeUno[] = ['nunca', 'mimica', 'impostor', 'verdad', 'prohibida', 'bomba', 'probable', 'tres', 'cuento', 'conoces', 'sintonia', 'piensen', 'fondo'];
const DE_TODOS: DeUno[] = ['nunca', 'probable', 'piensen', 'fondo'];
export const esDeUno = (t: Tipo): t is DeUno => (DE_UNO as Tipo[]).includes(t);
export const MAXIMO_CEL = 10;
export const minimoCel = (j: DeUno) => (j === 'impostor' || j === 'probable' || j === 'piensen' ? 3 : 2);
/** Los que también se juegan por equipos, desde 4 personas. */
export const conEquipos = (j: DeUno) => j === 'mimica' || j === 'prohibida';

/** Algo que puede salir. `clave` es para no repetirlo otro día; `num`, su carta; `tema`, el de la palabra. */
export interface Sale { /** De la temporada de ahora: sale más seguido. */ fiesta?: boolean; clave: string; texto: string; num?: number; tema?: string; /** Las respuestas, los extremos o las prohibidas. */ opciones?: string[]; }
export interface Quien { nombre: string; cara: number; puntos: number; }
export type FaseImpostor = 'pasar' | 'pistas' | 'senalar' | 'adivinar' | 'resultado';
interface Base { gente: Quien[]; /** En qué van, desde 1. Cuando pasa de `de`, se acabó. */ va: number; de: number; /** En qué equipo va cada quien, si juegan así: 0 o 1. */ equipos?: number[] | null; /** Qué tan larga la pidieron. */ largo?: Largo; }
export type FaseTurno = 'listo' | 'corre' | 'contestan' | 'resultado';
/** Una carta a la vez, y el turno va pasando. Cada juego usa solo lo suyo. */
export interface PorTurno extends Base {
  juego: DeTurno; mazo: Sale[]; turno: number; fase: FaseTurno;
  /** Cuándo empezó a correr el tiempo. */ desde: number;
  /** Sintonía: la marca secreta. La bomba: los segundos que dura. */ dato: number;
  /** ¿Me conoces?: lo que contestó. Puro cuento: 1 si es verdad. Sintonía: dónde la pusieron. */ eligio: number | null;
  /** Quién adivinó cada palabra (-1 es nadie), quién cree el cuento, o qué dijo cada quien en ¿Me conoces? */ lista: number[];
  sumo: number[];
}
export type Partida =
  | PorTurno
  | Base & { juego: DeTodos; frases: Sale[] }
  | Base & { juego: 'verdad'; turno: number; carta: 'pregunta' | 'reto' | null; pregunta: Sale[]; reto: Sale[] }
  | Base & { juego: 'impostor'; palabras: Sale[]; impostor: number; empieza: number; fase: FaseImpostor; /** Quién tiene el celular. */ ve: number; atrapado: boolean; atino: boolean; sumo: number[] };
export type Mazos = Record<'frases' | 'pregunta' | 'reto' | 'palabras', Sale[]>;

/** Corta, normal o larga de los que no dependen de cuántos son. */
const CARTAS_CEL: Partial<Record<DeUno, readonly [number, number, number]>> = { nunca: [8, 15, 25], probable: [8, 15, 25], fondo: [6, 12, 18], piensen: [5, 10, 16], bomba: [4, 8, 15], impostor: [3, 5, 8] };
/** Cuántas cartas o turnos dura. A todos les toca igual. Por equipos, `equipos` dice en cuál va cada quien, y pasan todos. */
export function cuantas(juego: DeUno, son: number, equipos?: number[] | null, largo: Largo = 0): number {
  const fijas = CARTAS_CEL[juego], k = largo + 1, vueltas = (minimo: number[], turnos: number[]) => son * Math.max(minimo[k], Math.ceil(turnos[k] / son));
  if (fijas) return fijas[k];
  if (juego === 'verdad') return vueltas([2, 3, 5], [6, 12, 20]);
  if (juego === 'tres') return vueltas([1, 2, 3], [4, 10, 18]);
  if (!equipos) return son * (son < 6 ? [1, 2, 4] : [1, 1, 2])[k];
  const luna = equipos.filter(Boolean).length, mas = Math.max(luna, son - luna);
  return 2 * [Math.max(2, mas), Math.max(3, mas), Math.max(6, 2 * mas)][k];
}
export const acabo = (p: Partida) => p.va > p.de;
/** Qué tanto llevan, de 0 a 99. */
export const avance = (p: Partida) => Math.min(99, Math.max(0, Math.floor((100 * (p.va - 1)) / p.de)));

export const esDeTodos = (j: DeUno): j is DeTodos => DE_TODOS.includes(j);
export const esPorTurno = (p: Partida): p is PorTurno => 'mazo' in p;

export function revuelve<X>(l: readonly X[], azar = Math.random): X[] {
  const r = [...l];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
/** Revuelve un mazo con lo que no ha salido hasta arriba. De las del grupo mete hasta una de cada tres, y de las de temporada hasta una de cada cuatro. */
export function prepara(mazo: Sale[], propias: Sale[], vistas: ReadonlySet<string>, n: number, azar = Math.random): Sale[] {
  const nuevas = (l: Sale[]) => { const r = revuelve(l, azar); return [...r.filter(s => !vistas.has(s.clave)), ...r.filter(s => vistas.has(s.clave))]; };
  const suyas = [...nuevas(propias).slice(0, Math.ceil(n / 3)), ...nuevas(mazo.filter(s => s.fiesta)).slice(0, Math.ceil(n / 4))], resto = nuevas(mazo.filter(s => !suyas.includes(s))), caben = Math.max(0, n - suyas.length);
  return [...revuelve([...suyas, ...resto.slice(0, caben)], azar), ...resto.slice(caben)];
}

const uno = (n: number, azar: () => number) => Math.min(n - 1, Math.floor(azar() * n));
const suma = (gente: Quien[], cuanto: (i: number) => number) => gente.map((q, i) => ({ ...q, puntos: q.puntos + cuanto(i) }));
const limpio = (juego: DeTurno, son: number, azar: () => number) => ({ fase: 'listo' as const, desde: 0, dato: juego === 'bomba' ? 20 + uno(31, azar) : juego === 'sintonia' ? 4 + uno(93, azar) : 0, eligio: null, lista: [] as number[], sumo: Array<number>(son).fill(0) });
const reparte = (son: number, azar: () => number) => ({ impostor: uno(son, azar), empieza: uno(son, azar), fase: 'pasar' as const, ve: 0, atrapado: false, atino: false, sumo: [] });

export function empezar(juego: DeUno, personas: Omit<Quien, 'puntos'>[], m: Mazos, azar = Math.random, equipos: number[] | null = null, largo: Largo = 0): Partida {
  const son = personas.length, base = { gente: personas.map(q => ({ nombre: q.nombre, cara: q.cara, puntos: 0 })), va: 1, de: cuantas(juego, son, equipos, largo), equipos, largo };
  if (esDeTodos(juego)) return { ...base, juego, frases: m.frases, de: Math.min(base.de, m.frases.length) };
  if (juego === 'verdad') return { ...base, juego, turno: uno(personas.length, azar), carta: null, pregunta: m.pregunta, reto: m.reto };
  if (juego === 'impostor') return { ...base, juego, palabras: m.palabras, ...reparte(son, azar) };
  return { ...base, juego, mazo: m.frases, turno: equipos ? equipos.indexOf(0) : uno(son, azar), ...limpio(juego, son, azar) };
}
/** Lo que está a la vista. */
export function sale(p: Partida): Sale | null {
  if (acabo(p)) return null;
  return 'mazo' in p ? p.mazo[0] ?? null : 'frases' in p ? p.frases[p.va - 1] ?? null : p.juego === 'impostor' ? p.palabras[p.va - 1] ?? null : p.carta ? p[p.carta][0] ?? null : null;
}

/** Lo que ya vieron, para que otro día salgan otras. */
export const salieron = (p: Partida): Sale[] => (esPorTurno(p) && conEquipos(p.juego) ? (p.fase === 'resultado' ? p.mazo.slice(0, p.lista.length) : []) : [sale(p)].filter(s => s !== null));

// Las de todos: un punto para cada quien que tocaron.
export const confiesan = (p: Partida, quienes: number[]): Partida => ('frases' in p ? { ...p, gente: suma(p.gente, i => (quienes.includes(i) ? 1 : 0)), va: p.va + 1 } : p);

// Pregunta o reto: la pregunta da 1, el reto 2, y pasar no quita nada.
export const pide = (p: Partida, carta: 'pregunta' | 'reto'): Partida => (p.juego === 'verdad' && !p.carta ? { ...p, carta } : p);
export function cumple(p: Partida, hizo: boolean): Partida {
  if (p.juego !== 'verdad' || !p.carta) return p;
  const vale = hizo ? (p.carta === 'pregunta' ? 1 : 2) : 0;
  // La que salió se va hasta abajo.
  return { ...p, gente: suma(p.gente, i => (i === p.turno ? vale : 0)), [p.carta]: [...p[p.carta].slice(1), p[p.carta][0]], carta: null, turno: (p.turno + 1) % p.gente.length, va: p.va + 1 };
}

// El Impostor: cada quien ve su carta, dan pistas y señalan.
export const yaVio = (p: Partida): Partida => (p.juego !== 'impostor' || p.fase !== 'pasar' ? p : p.ve + 1 < p.gente.length ? { ...p, ve: p.ve + 1 } : { ...p, fase: 'pistas' });
export const aSenalar = (p: Partida): Partida => (p.juego === 'impostor' && p.fase === 'pistas' ? { ...p, fase: 'senalar' } : p);
/** A quién señaló el grupo; null si no se pusieron de acuerdo. Si se escapa, el impostor gana 3. */
export function senalan(p: Partida, a: number | null): Partida {
  if (p.juego !== 'impostor' || p.fase !== 'senalar') return p;
  const atrapado = a === p.impostor, sumo = p.gente.map((_, i) => (atrapado ? (i === p.impostor ? 0 : 1) : i === p.impostor ? 3 : 0));
  return { ...p, atrapado, sumo, fase: atrapado ? 'adivinar' : 'resultado', gente: suma(p.gente, i => sumo[i]) };
}
/** Atrapado, todavía puede ganar 2 si sabe cuál era la palabra; si no, los demás ganan otro. */
export function adivina(p: Partida, atino: boolean): Partida {
  if (p.juego !== 'impostor' || p.fase !== 'adivinar') return p;
  const mas = p.gente.map((_, i) => (atino ? (i === p.impostor ? 2 : 0) : i === p.impostor ? 0 : 1));
  return { ...p, atino, fase: 'resultado', sumo: p.sumo.map((n, i) => n + mas[i]), gente: suma(p.gente, i => mas[i]) };
}
export const otraPalabra = (p: Partida, azar = Math.random): Partida => (p.juego === 'impostor' && p.fase === 'resultado' ? { ...p, va: p.va + 1, ...reparte(p.gente.length, azar) } : p);

// Los que van por turnos.
const cierra = (p: PorTurno, cuanto: (i: number) => number, mas: Partial<PorTurno> = {}): PorTurno => ({ ...p, ...mas, fase: 'resultado', sumo: p.gente.map((_, i) => cuanto(i)), gente: suma(p.gente, cuanto) });
/** Empieza a correr el tiempo de quien le toca. */
export const arranca = (p: PorTurno, ahora: number): PorTurno => (p.fase === 'listo' ? { ...p, fase: 'corre', desde: ahora } : p);
/** Que salga otra carta, sin gastar el turno. */
export const otroTema = (p: PorTurno): PorTurno => (p.fase === 'listo' ? { ...p, mazo: [...p.mazo.slice(1), p.mazo[0]] } : p);
/** Mímica y Palabra prohibida: quién adivinó cada palabra, o -1. Ganan quien la dijo y quien le atinó; por equipos, todo el equipo. */
export function adivinaron(p: PorTurno, quienes: number[]): PorTurno {
  if (p.fase !== 'corre' || !conEquipos(p.juego)) return p;
  const son = quienes.filter(q => q >= 0), suyo = p.equipos?.[p.turno];
  return cierra(p, i => (p.equipos ? (p.equipos[i] === suyo ? son.length : 0) : i === p.turno ? son.length : son.filter(q => q === i).length), { lista: quienes });
}
/** La bomba le explotó a alguien: los demás ganan 1. */
export const explota = (p: PorTurno, a: number): PorTurno => (p.juego === 'bomba' && p.fase === 'corre' ? cierra(p, i => (i === a ? 0 : 1), { lista: [a] }) : p);
/** Di 3: se acabaron los 5 segundos, o dijo que ya. */
export const seAcabo = (p: PorTurno): PorTurno => (p.juego === 'tres' && p.fase === 'corre' ? { ...p, fase: 'contestan' } : p);
export const alcanzo = (p: PorTurno, si: boolean, azar = Math.random): PorTurno => (p.juego === 'tres' && p.fase === 'contestan' ? sigue(cierra(p, i => (si && i === p.turno ? 1 : 0)), azar) : p);
/** Lo que escoge en secreto quien tiene el celular. */
export const escoge = (p: PorTurno, n: number | null): PorTurno => (p.fase === 'listo' ? { ...p, fase: 'contestan', eligio: n } : p);
/** ¿Me conoces?: a quién le falta decir qué cree. */
export const falta = (p: PorTurno) => p.gente.findIndex((_, i) => i !== p.turno && (p.lista[i] ?? -1) < 0);
export function dice(p: PorTurno, n: number): PorTurno {
  const i = falta(p);
  if (p.juego !== 'conoces' || p.fase !== 'contestan' || i < 0) return p;
  const lista = p.gente.map((_, k) => (k === i ? n : p.lista[k] ?? -1)), q = { ...p, lista };
  return falta(q) < 0 ? cierra(q, k => (k !== p.turno && lista[k] === p.eligio ? 1 : 0)) : q;
}
/** Puro cuento: quiénes le creen. Atinarle da 1, y quien cuenta gana 1 por cada persona que engañó. */
export function creen(p: PorTurno, quienes: number[]): PorTurno {
  if (p.juego !== 'cuento' || p.fase !== 'contestan') return p;
  const atina = (i: number) => quienes.includes(i) === (p.eligio === 1);
  return cierra(p, i => (i === p.turno ? p.gente.filter((_, k) => k !== i && !atina(k)).length : atina(i) ? 1 : 0), { lista: quienes });
}
/** Sintonía: entre más cerca la pongan, más gana quien dio la pista. */
export const cerca = (lejos: number) => (lejos <= 5 ? 3 : lejos <= 12 ? 2 : lejos <= 20 ? 1 : 0);
export const ponen = (p: PorTurno, donde: number): PorTurno => (p.juego === 'sintonia' && p.fase === 'contestan' ? cierra(p, i => (i === p.turno ? cerca(Math.abs(donde - p.dato)) : 0), { eligio: donde }) : p);
/** Pasa el turno. Lo que ya salió se va hasta abajo; por equipos va una vez cada uno. */
export function sigue(p: PorTurno, azar = Math.random): PorTurno {
  if (p.fase !== 'resultado') return p;
  const n = conEquipos(p.juego) ? p.lista.length : 1, toca = p.va % 2, suyos = p.gente.flatMap((_, i) => (p.equipos?.[i] === toca ? [i] : []));
  return { ...p, va: p.va + 1, mazo: [...p.mazo.slice(n), ...p.mazo.slice(0, n)], turno: p.equipos ? suyos[Math.floor(p.va / 2) % suyos.length] : (p.turno + 1) % p.gente.length, ...limpio(p.juego, p.gente.length, azar) };
}
/** Cómo van los equipos: todos los de un equipo llevan lo mismo. */
export const vanEquipos = (p: Partida): [number, number] => [0, 1].map(e => p.gente[p.equipos?.indexOf(e) ?? -1]?.puntos ?? 0) as [number, number];

/** Del primero al último, con empates. */
export function podioCel(gente: Quien[]): (Quien & { i: number; lugar: number })[] {
  const orden = gente.map((q, i) => ({ ...q, i })).sort((a, b) => b.puntos - a.puntos);
  return orden.map(q => ({ ...q, lugar: orden.findIndex(x => x.puntos === q.puntos) + 1 }));
}
