// Las reglas de jugar con un solo celular, que se van pasando. No usa internet: todo pasa aquí.
import type { Tipo } from './tipos';

export type DeUno = 'nunca' | 'verdad' | 'impostor';
export const DE_UNO: DeUno[] = ['nunca', 'verdad', 'impostor'];
export const esDeUno = (t: Tipo): t is DeUno => (DE_UNO as Tipo[]).includes(t);
export const MAXIMO_CEL = 10;
export const minimoCel = (j: DeUno) => (j === 'impostor' ? 3 : 2);

/** Algo que puede salir. `clave` es para no repetirlo otro día; `num`, su carta; `tema`, el de la palabra. */
export interface Sale { /** De la temporada de ahora: sale más seguido. */ fiesta?: boolean; clave: string; texto: string; num?: number; tema?: string; }
export interface Quien { nombre: string; cara: number; puntos: number; }
export type FaseImpostor = 'pasar' | 'pistas' | 'senalar' | 'adivinar' | 'resultado';
interface Base { gente: Quien[]; /** En qué van, desde 1. Cuando pasa de `de`, se acabó. */ va: number; de: number; }
export type Partida =
  | Base & { juego: 'nunca'; frases: Sale[] }
  | Base & { juego: 'verdad'; turno: number; carta: 'pregunta' | 'reto' | null; pregunta: Sale[]; reto: Sale[] }
  | Base & { juego: 'impostor'; palabras: Sale[]; impostor: number; empieza: number; fase: FaseImpostor; /** Quién tiene el celular. */ ve: number; atrapado: boolean; atino: boolean; sumo: number[] };
export type Mazos = Record<'frases' | 'pregunta' | 'reto' | 'palabras', Sale[]>;

export const cuantas = (juego: DeUno, son: number) => (juego === 'nunca' ? 15 : juego === 'impostor' ? 5 : son * Math.max(3, Math.ceil(12 / son)));
export const acabo = (p: Partida) => p.va > p.de;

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
const reparte = (son: number, azar: () => number) => ({ impostor: uno(son, azar), empieza: uno(son, azar), fase: 'pasar' as const, ve: 0, atrapado: false, atino: false, sumo: [] });

export function empezar(juego: DeUno, personas: Omit<Quien, 'puntos'>[], m: Mazos, azar = Math.random): Partida {
  const base = { gente: personas.map(q => ({ ...q, puntos: 0 })), va: 1, de: cuantas(juego, personas.length) };
  if (juego === 'nunca') return { ...base, juego, frases: m.frases, de: Math.min(base.de, m.frases.length) };
  if (juego === 'verdad') return { ...base, juego, turno: uno(personas.length, azar), carta: null, pregunta: m.pregunta, reto: m.reto };
  return { ...base, juego, palabras: m.palabras, ...reparte(personas.length, azar) };
}
/** Lo que está a la vista. */
export function sale(p: Partida): Sale | null {
  if (acabo(p)) return null;
  return p.juego === 'nunca' ? p.frases[p.va - 1] ?? null : p.juego === 'impostor' ? p.palabras[p.va - 1] ?? null : p.carta ? p[p.carta][0] ?? null : null;
}

// Yo nunca: un punto para cada quien que sí.
export const confiesan = (p: Partida, quienes: number[]): Partida => (p.juego === 'nunca' ? { ...p, gente: suma(p.gente, i => (quienes.includes(i) ? 1 : 0)), va: p.va + 1 } : p);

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

/** Del primero al último, con empates. */
export function podioCel(gente: Quien[]): (Quien & { i: number; lugar: number })[] {
  const orden = gente.map((q, i) => ({ ...q, i })).sort((a, b) => b.puntos - a.puntos);
  return orden.map(q => ({ ...q, lugar: orden.findIndex(x => x.puntos === q.puntos) + 1 }));
}
