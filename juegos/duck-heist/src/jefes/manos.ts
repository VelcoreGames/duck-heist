// Lo que usan los ataques de los jefes: moverse, voltear, apuntar, aventar, avisar en el piso y quedarse abiertos.
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../game/constants';
import { bossDef } from '../game/bossExpansion';
import { gameRandom as azar } from '../game/random';
import type { Enemy, RoomContent } from '../game/types';
import type { ManosJefe } from '../tren/jefes';
import { alBorde, pon, type Golpe, type Pide } from './golpes';
import { codoDe, MEDIDA, type Ficha } from './estilos';

export type Ruido = 'pisoton' | 'mazazo' | 'tajo' | 'clang' | 'motor' | 'ametralla' | 'laser' | 'misil' | 'garra' | 'gruta' | 'zarpazo' | 'jalon' | 'estalla' | 'hunde' | 'lona' | 'campana' | 'silla' | 'ruge' | 'avienta' | 'choca' | 'monedas';
/** Lo que el motor le presta. `piso` va de 0 a 5 y dice qué tan peligroso es el lugar. */
export interface ManosPelea extends ManosJefe { piso: number; dispara(x: number, y: number, a: number, v: number, tipo: string): void; ruido(q: Ruido, x?: number): void; /** El lugar libre más cerca de ahí donde quepan sus pies. */ sitio(x: number, y: number): { x: number; y: number }; /** ¿Le cerraron el paso? */ camina(dx: number, dy: number): boolean; /** Terminó un ataque. */ acabo(): void; quema(x: number, y: number, con: { r: number; avisa: number; dura: number; de: 'masa' | 'aceite'; desde?: { x: number; y: number } }): void }
/** Un jefe peleando: él, la sala, las manos, en qué cuadro va del ataque, la fase y qué tan grande es (0 a 3). */
export interface Turno { q: Enemy; c: RoomContent; m: ManosPelea; t: number; f: number; n: number; ficha: Ficha; /** Centro de lo que pisa. */ x: number; y: number }
/** Un ataque. Contesta sí cuando ya acabó. */
export type Hace = (o: Turno) => boolean | void;

export const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const entero = (n: number) => Math.floor(azar() * n), dado = (a: number, b: number) => a + azar() * (b - a), signo = () => azar() < .5 ? -1 : 1;
export const medio = (q: Enemy) => ({ x: q.x + q.size / 2, y: q.y + q.size / 2 });
/** De aquí a su presa. */
export const hacia = (o: Turno) => Math.atan2(o.m.y - o.y, o.m.x - o.x), lejos = (o: Turno) => Math.hypot(o.m.x - o.x, o.m.y - o.y);
/** La pose en la que va y qué tanto lleva. */
export const haz = (o: Turno, gesto: string | undefined, k = 0) => { o.q.gesto = gesto; o.q.gestoK = entre(k, 0, 1); if (gesto !== 'apunta' && gesto !== 'dispara') o.q.mira = undefined; };
export const ve = (o: Turno, a = hacia(o)) => { o.q.moveAngle = a; if (Math.abs(Math.cos(a)) > .18) o.q.voltea = Math.cos(a) > 0; };
/** Camina sin perder hacia dónde ve. Dice si pudo. */
export function anda(o: Turno, dx: number, dy: number) { const a = o.q.moveAngle, libre = o.m.camina(dx, dy); o.q.moveAngle = a; const p = medio(o.q); o.x = p.x; o.y = p.y; return libre; }
/** Se le acerca si está lejos. */
export const arrima = (o: Turno, cuanto: number, hasta = 60) => { const a = hacia(o); if (lejos(o) > hasta) anda(o, Math.cos(a) * o.m.paso * cuanto, Math.sin(a) * o.m.paso * cuanto); };
/** Se mueve a media marcha, a esa distancia. */
export const medioPaso = (o: Turno, aqui: number) => { const a = hacia(o), r = entre((lejos(o) - aqui) / 50, -1, 1); anda(o, Math.cos(a) * r * o.m.paso * .7, Math.sin(a) * r * o.m.paso * .7); };
/** De dónde le salen los tiros: la mano de enfrente, el pecho o la boca. */
export function boca(o: Turno, alto = .4, al = .34) { const m = MEDIDA[o.ficha.nivel], l = o.q.voltea ? 1 : -1; return { x: entre(o.x + l * m.ancho * al, T * .7, AN - T * .7), y: Math.max(T * .9, o.y - m.alto * alto + m.pisa * .3) }; }
/** La punta del cañón de una máquina, apuntando para allá. */
export function canon(o: Turno, a: number) { const c = codoDe(o.q); o.q.mira = a; return { x: entre(c.x + Math.cos(a) * c.l, T * .7, AN - T * .7), y: entre(c.y + Math.sin(a) * c.l, T * .7, AL - T * .7) }; }
/** Hacia dónde está su presa vista desde el cañón. */
export const apuntale = (o: Turno) => { const c = codoDe(o.q); return Math.atan2(o.m.y - c.y, o.m.x - c.x); };
/** A dónde tirarle desde ahí: una sí a donde está y otra no, a donde va a estar. */
export function tino(o: Turno, p: { x: number; y: number }, i: number, vel: number) { const { m } = o, d = Math.hypot(m.x - p.x, m.y - p.y), k = i % 2 ? 0 : Math.min(70, d / vel) * .85; return Math.atan2(entre(m.y + m.vy * k, T, AL - T) - p.y, entre(m.x + m.vx * k, T, AN - T) - p.x); }
/** Avienta varias en abanico. */
export function abanico(o: Turno, cuantas: number, abre: number, vel: number, tipo: string, i = 1, p = boca(o)) { const a = tino(o, p, i, vel); for (let j = 0; j < cuantas; j++) o.m.dispara(p.x, p.y, a + (j - (cuantas - 1) / 2) * abre, vel, tipo); }
export function corona(o: Turno, cuantas: number, vel: number, tipo: string, gira = azar() * 6.3, p = { x: o.x, y: o.y - 10 }) { for (let j = 0; j < cuantas; j++) o.m.dispara(p.x, p.y, gira + j / cuantas * Math.PI * 2, vel, tipo); }
export const golpe = (o: Turno, g: Omit<Pide, 'x' | 'y'> & Partial<Golpe>) => pon(o.c, { x: o.x, y: o.y, c: o.ficha.b, ...g } as Pide);
/** La onda que sale de sus pies. Siempre deja un paso cerca de ti. */
export function onda(o: Turno, con: { pasos: number; vel: number; hasta?: number; fx?: Golpe['fx']; lleno?: boolean; w?: number }) {
  const a = hacia(o) + signo() * dado(.35, .9), hasta = con.hasta ?? 300; return golpe(o, { k: 'onda', fx: con.fx ?? 'polvo', avisa: 1, r: o.q.size * .5, v: con.vel, w: con.w ?? 15, abre: .3, huecos: con.lleno ? undefined : [...Array(con.pasos).keys()].map(i => a + i / con.pasos * Math.PI * 2), dura: Math.ceil(hasta / con.vel), viva: 999 });
}
/** Se queda abierto: cada tiro le duele la mitad más. */
export function abre(o: Turno, cuanto: number, gesto = 'mareo') { o.q.abierto = Math.max(o.q.abierto ?? 0, cuanto); o.q.turnoAbierto = o.q.abierto; o.q.telegraph = 0; o.q.cubre = undefined; haz(o, gesto, 0); }
/** Corre derecho hasta topar. Dice si ya topó. */
export function embiste(o: Turno, vel: number) { const a = o.q.moveAngle, { x, y } = o; anda(o, Math.cos(a) * vel, Math.sin(a) * vel); return Math.hypot(o.x - x, o.y - y) < vel * .45; }
/** Por dónde va a pasar corriendo. */
export const carril = (o: Turno, avisa: number, fx: Golpe['fx'] = 'carril', hasta?: number) => golpe(o, { k: 'linea', fx, avisa, a: o.q.moveAngle, l: Math.min(hasta ?? 999, alBorde(o.x, o.y, o.q.moveAngle)), w: o.q.size + 12, dura: 1, viva: 0 });
/** Con quién se acompaña. */
export const refuerzo = (o: Turno) => { const l = bossDef(o.q.bossType)?.pattern?.support; return l?.length ? l : ['policia_pato', 'policia_rapido']; };
/** Qué avienta cada familia. */
export const BALA: Record<string, string> = { finance: 'coin_proj', wealth: 'coin_proj', bakery: 'dough_ball', tech: 'drone_shot', vault: 'coin_proj', war: 'buckshot', command: 'enemy_bullet', riot: 'enemy_bullet' };
export const bala = (o: Turno) => o.ficha.estilo === 'maldicion' ? 'bola_masa' : o.ficha.estilo === 'lucha' ? 'estrella' : o.ficha.estilo === 'maquinas' ? 'perno' : o.ficha.estilo === 'acero' ? 'pluma_acero' : BALA[o.ficha.familia] ?? 'enemy_bullet';

/** Un estilo: sus ataques y cuáles hace en cada fase según qué tan grande es. */
export interface Repertorio { hace: Record<string, Hace>; /** Mini, sub, jefe. Cada fase suma los suyos. */ plan: [string[][], string[][], string[][]]; /** Mientras hace esto no avienta nada aparte. */ calla: string[]; /** Ataques que dependen de una pieza que se le puede romper. */ usa?: Record<string, string> }
