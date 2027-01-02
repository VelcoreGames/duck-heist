// Quién piensa en cada juego y qué tanto según el nivel. Corre aparte (obrero.ts) para que la pantalla no se trabe.
import { busca, type Cabeza } from './busca.ts';
import type { Jugada, Reglas } from './tipos.ts';
import { AJEDREZ, piensaAjedrez, type Ajedrez } from './reglas/ajedrez.ts';
import { DAMAS } from './reglas/damas.ts';
import { piensaChinas, type Chinas } from './reglas/chinas.ts';
import { REVERSI } from './reglas/reversi.ts';
import { CINCO, CUATRO, GATO, cincoFacil, type Linea } from './reglas/linea.ts';
import { MOLINO } from './reglas/molino.ts';
import { TIMBIRICHE, piensaTimbiriche, type Timbiriche } from './reglas/timbiriche.ts';
import { MANCALA } from './reglas/mancala.ts';
import { piensaBackgammon, type Backgammon } from './reglas/backgammon.ts';
import { piensaNaval, type Mar } from './reglas/naval.ts';
import { piensaDomino, type Domino } from './reglas/domino.ts';
import { piensaBrisca, type Brisca } from './reglas/brisca.ts';
import { piensaEscoba, type Escoba } from './reglas/escoba.ts';
import { piensaRummy, type Rummy } from './reglas/rummy.ts';
import { piensaSirve, piensaTira, type Conquian } from './reglas/conquian.ts';
import { piensaUltima, type UltimaSolo } from './reglas/ultima.ts';
import { piensaBurro, type Burro } from './reglas/burro.ts';
import { piensaDudo, type Dudo } from './reglas/dudo.ts';
import { piensaMentirosa, type Mentirosa } from './reglas/mentirosa.ts';
import { piensaPiedad, type Piedad } from './reglas/piedad.ts';
import { piensaP, type Presidente } from './reglas/presidente.ts';
import { piensaPoker, type Poker } from './reglas/poker.ts';
import { pistaDosmil, salidaSenku, type Dosmil, type Senku } from './reglas/numeros.ts';
import { salidaTubos, type Tubos } from './reglas/figuras.ts';

type Niveles = Record<string, Cabeza>;
const con = <E extends { turno: number }>(r: Reglas<E>, n: Niveles) => (e: unknown, nivel: string, rnd: () => number) => busca(r, e as E, n[nivel] ?? n.normal, rnd);
/** Lo más que piensa en difícil, en milésimas. Las pruebas lo bajan para jugar muchas partidas. */
export const TIEMPO = { ms: 1000 };
/** Con ruido la IA escoge entre jugadas parecidas; `loca` es cada cuánto se distrae y juega cualquiera. */
const QUIEN: Record<string, (e: never, nivel: string, rnd: () => number) => unknown> = {
  ajedrez: (e: Ajedrez, nivel, rnd) => piensaAjedrez(e, nivel === 'facil' ? { prof: 1, ms: 300, ruido: 90, loca: 0.12 } : nivel === 'normal' ? { prof: 2, ms: 700, ruido: 25, loca: 0 } : { prof: 12, ms: TIEMPO.ms * 1.3, ruido: e.vistas.length < 7 && AJEDREZ.jugadas(e).length > 18 && e.t.filter(Boolean).length > 30 ? 12 : 0, loca: 0 }, rnd),
  damas: con(DAMAS, { facil: { prof: 1, ruido: 60, loca: 0.15 }, normal: { prof: 3, ruido: 15 }, dificil: { prof: 14, get ms() { return TIEMPO.ms; } } }),
  chinas: (e: Chinas, nivel, rnd) => piensaChinas(e, nivel, rnd),
  reversi: con(REVERSI, { facil: { prof: 1, ruido: 60, loca: 0.2 }, normal: { prof: 2, ruido: 15 }, dificil: { prof: 14, get ms() { return TIEMPO.ms; } } }),
  gato: con(GATO, { facil: { prof: 1, loca: 0.55 }, normal: { prof: 2, loca: 0.2 }, dificil: { prof: 9 } }),
  cuatro: con(CUATRO, { facil: { prof: 2, ruido: 12, loca: 0.2 }, normal: { prof: 4, ruido: 6 }, dificil: { prof: 20, get ms() { return TIEMPO.ms; } } }),
  cinco: (e: Linea, nivel, rnd) => (nivel === 'facil' ? cincoFacil(e, rnd) : busca(CINCO, e, nivel === 'normal' ? { prof: 1, ruido: 20 } : { prof: 8, get ms() { return TIEMPO.ms; } }, rnd)),
  molino: con(MOLINO, { facil: { prof: 1, ruido: 50, loca: 0.2 }, normal: { prof: 2, ruido: 10 }, dificil: { prof: 12, get ms() { return TIEMPO.ms; } } }),
  timbiriche: (e: Timbiriche, nivel, rnd) => piensaTimbiriche(e, nivel, prof => busca(TIMBIRICHE, e, { prof, get ms() { return TIEMPO.ms; } }, rnd), rnd),
  mancala: con(MANCALA, { facil: { prof: 1, ruido: 25, loca: 0.2 }, normal: { prof: 3, ruido: 8 }, dificil: { prof: 20, get ms() { return TIEMPO.ms; } } }),
  backgammon: (e: Backgammon, nivel, rnd) => piensaBackgammon(e, nivel, rnd, TIEMPO.ms),
  naval: (m: Mar, nivel, rnd) => piensaNaval(m, nivel, rnd),
  domino: (e: Domino, nivel, rnd) => piensaDomino(e, nivel, rnd, TIEMPO.ms * 0.7),
  brisca: (e: Brisca, nivel, rnd) => piensaBrisca(e, nivel, rnd, TIEMPO.ms * 0.5),
  escoba: (e: Escoba, nivel, rnd) => piensaEscoba(e, nivel, rnd),
  conquian: (e: Conquian, nivel, rnd) => (e.fase === 'sirve' ? piensaSirve(e, nivel, rnd, TIEMPO.ms * 0.5) : piensaTira(e, nivel, rnd, TIEMPO.ms * 0.5)),
  rummy: (e: Rummy, nivel, rnd) => piensaRummy(e, nivel, rnd, TIEMPO.ms * 0.5),
  ultima: (e: UltimaSolo, nivel, rnd) => piensaUltima(e, nivel, rnd, TIEMPO.ms * 0.45),
  poker: (e: Poker, nivel, rnd) => piensaPoker(e, nivel, rnd),
  burro: (e: Burro, nivel, rnd) => piensaBurro(e, nivel, rnd, TIEMPO.ms * 0.45),
  dudo: (e: Dudo, nivel, rnd) => piensaDudo(e, nivel, rnd, TIEMPO.ms * 0.45),
  mentirosa: (e: Mentirosa, nivel, rnd) => piensaMentirosa(e, nivel, rnd),
  piedad: (e: Piedad, nivel, rnd) => piensaPiedad(e, nivel, rnd, TIEMPO.ms * 0.45),
  presidente: (e: Presidente, nivel, rnd) => piensaP(e, nivel, rnd, TIEMPO.ms * 0.45),
  // Pistas que tardan
  senku: (e: Senku) => salidaSenku(e, 2500),
  tubos: (e: Tubos) => salidaTubos(e, 60000),
  dosmil: (e: Dosmil, _, rnd) => pistaDosmil(e, rnd),
};
export const sabe = (id: string) => id in QUIEN;
export const juega = (id: string, e: unknown, nivel: string, rnd = Math.random) => QUIEN[id](e as never, nivel, rnd);
export type { Jugada };
