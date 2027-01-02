// Cada nivel de la IA le gana al anterior, y en los juegos sin rival el nivel difícil de veras cuesta más. Uso: node --test pruebas/niveles.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { numIngles, vale } from '../src/baraja.ts';
import { TIEMPO, juega } from '../src/ia.ts';
import { AJEDREZ } from '../src/reglas/ajedrez.ts';
import * as Bg from '../src/reglas/backgammon.ts';
import * as Bu from '../src/reglas/burro.ts';
import * as Du from '../src/reglas/dudo.ts';
import * as Me from '../src/reglas/mentirosa.ts';
import * as Pi from '../src/reglas/piedad.ts';
import * as Pr from '../src/reglas/presidente.ts';
import * as Si from '../src/reglas/siete.ts';
import * as Br from '../src/reglas/brisca.ts';
import { CHINAS } from '../src/reglas/chinas.ts';
import * as Cq from '../src/reglas/conquian.ts';
import { DAMAS } from '../src/reglas/damas.ts';
import * as D from '../src/reglas/domino.ts';
import * as Es from '../src/reglas/escoba.ts';
import * as F from '../src/reglas/figuras.ts';
import { CINCO, CUATRO, GATO } from '../src/reglas/linea.ts';
import { MANCALA } from '../src/reglas/mancala.ts';
import { MOLINO } from '../src/reglas/molino.ts';
import * as N from '../src/reglas/numeros.ts';
import * as Ru from '../src/reglas/rummy.ts';
import * as Po from '../src/reglas/poker.ts';
import { REVERSI } from '../src/reglas/reversi.ts';
import { TIMBIRICHE } from '../src/reglas/timbiriche.ts';
import * as Ul from '../src/reglas/ultima.ts';
import * as Ve from '../src/reglas/veintiuna.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
TIEMPO.ms = 40; // En la app piensa hasta un segundo: aquí, mucho menos y aun así debe ganar.
type Piensa = (e: any) => any;
/** Juega `n` partidas cambiando quién empieza y dice qué parte ganó el primero. Un empate vale medio. */
const serie = (n: number, una: (turnoDe: (j: number) => string) => number | null, a: string, b: string) => { let s = 0; for (let i = 0; i < n; i++) { const g = una(j => (j % 2 === i % 2 ? a : b)); s += g === null ? 0.5 : g % 2 === i % 2 ? 1 : 0; } return s / n; };
const sube = (id: string, [n1, n2]: [number, number], una: (p: Piensa, de: (j: number) => string) => number | null) => test(`${id}: cada nivel le gana al anterior`, t => {
  const con = (de: (j: number) => string) => una(e => juega(id.split(' ')[0], e, de(e.turno)), de), x = serie(n1, con, 'normal', 'facil'), y = serie(n2, con, 'dificil', 'normal');
  t.diagnostic(`normal a fácil ${Math.round(x * 100)}%, difícil a normal ${Math.round(y * 100)}%`); assert.ok(x > 0.5, `normal contra fácil: ${x}`); assert.ok(y > 0.5, `difícil contra normal: ${y}`);
});
const tablero = (id: string, R: any, n: [number, number], op = {}) => sube(id, n, p => { let e = R.nueva(op); for (let k = 0; k < (id === 'chinas' ? 600 : 160); k++) { const f = R.fin(e); if (f) return f.gana; e = R.aplica(e, p(e)); } return null; });

tablero('ajedrez', AJEDREZ, [6, 6]); tablero('damas', DAMAS, [10, 8]); tablero('chinas', CHINAS, [10, 10]); tablero('reversi', REVERSI, [14, 10]); tablero('cuatro', CUATRO, [14, 12]); tablero('gato', GATO, [200, 200]); tablero('cinco', CINCO, [12, 10]); tablero('molino', MOLINO, [12, 8]); tablero('timbiriche', TIMBIRICHE, [20, 20], { tam: '4' }); tablero('mancala', MANCALA, [20, 12]);
sube('backgammon', [60, 60], p => { let e: any = { ...Bg.nuevoBackgammon(), turno: Math.random() < 0.5 ? 0 : 1 }; for (;;) { const f = Bg.finBackgammon(e); if (f) return f.gana; e = Bg.tiraDados(e); if (!Bg.jugadasBackgammon(e).length) { e = Bg.pasaBackgammon(e); continue; } for (const m of p(e)) e = Bg.aplicaBackgammon(e, m); } });
for (const parejas of [false, true]) sube('domino', [60, 80], p => { let e = D.nuevoDomino(parejas); for (;;) { if (e.cierre) { const g = D.ganoDomino(e); if (g !== null) return g; e = D.otraMano(e); } e = D.jugadasDomino(e).length ? D.ponDomino(e, p(e)) : D.robaOPasa(e); } });
sube('brisca', [200, 200], p => { let e = Br.nuevaBrisca(); while (!Br.finBrisca(e)) e = e.mesa.length === 2 ? Br.recogeBrisca(e) : Br.ponBrisca(e, p(e)); return e.puntos[0] === 60 ? null : e.puntos[0] > 60 ? 0 : 1; });
sube('escoba', [200, 500], p => { let e = Es.nuevaEscoba(); for (;;) { if (e.cierre) { const g = Es.ganoEscoba(e); if (g !== null) return g; e = Es.repartoEscoba(e.puntos, 1 - e.empieza, e.mano + 1); } const o = p(e); e = Es.juegaEscoba(e, o.c, o.lleva); } });
sube('conquian', [300, 200], p => { let e = Cq.nuevoConquian(); while (e.fase !== 'fin') { const o = p(e); e = e.fase === 'tira' ? Cq.tiraConquian(e, o) : o ? Cq.bajaConquian(e, o) : Cq.pasaConquian(e); } return e.gana; });
for (const g of [2, 3]) sube(`rummy entre ${g}`, [60, 60], p => { let e = Ru.nuevoRummy(g, 500); for (;;) { const w = Ru.ganoRummy(e); if (w !== null) return w; if (e.cierre) { e = Ru.otraRummy(e); continue; } const q = p(e) as Ru.JugadaR; e = q.que === 'mazo' ? Ru.tomaMazo(e) : q.que === 'pozo' ? Ru.tomaPozo(e, q.i) : q.que === 'baja' ? Ru.bajaRummy(e, q.b) : Ru.tiraRummy(e, q.c); } });
sube('ultima', [300, 160], p => { let e: any = { ...Ul.nuevaUltima(2), turno: Math.random() < 0.5 ? 0 : 1 }; while (e.gana === null) { const o = p(e); e = o.c === null ? (e.tomo !== null ? Ul.pasaUltima(e) : Ul.tomaUltima(e)) : Ul.ponUltima(e, o.c, o); } return e.gana; });
sube('poker', [200, 160], p => { let e = Po.nuevoPoker(2); for (;;) { if (e.cierre) { const q = Po.quedanPoker(e); if (q.length === 1) return q[0]; e = Po.otraManoPoker(e); continue; } e = Po.juegaPoker(e, p(e)); } });
// Estos se prueban entre dos y entre cuatro, con dos de cada nivel.
for (const g of [2, 4]) sube(`burro entre ${g}`, [4000, 300], p => { let e: any = { ...Bu.nuevoBurro(g) }; while (e.gana === null) { if (e.cierre) { e = Bu.recogeBurro(e); continue; } const c = p(e); e = c === null ? Bu.tomaBurro(e) : Bu.tiraBurro(e, c); } return e.gana; });
for (const g of [2, 4]) sube(`dudo entre ${g}`, [400, g === 2 ? 120 : 40], p => { let e = Du.nuevoDudo(g); while (e.gana === null) { if (e.cierre) { e = Du.otraDudo(e); continue; } const q = p(e); e = q ? Du.pujaDudo(e, q.n, q.c) : Du.dudaDudo(e); } return e.gana; });
for (const g of [2, 4]) sube(`mentirosa entre ${g}`, [300, 300], p => { let e = Me.nuevaMentirosa(g), n = 0; while (e.gana === null && n++ < 6000) { if (e.fase === 've') { e = Me.llevaMentirosa(e); continue; } const q = p(e); e = e.fase === 'pone' ? Me.poneMentirosa(e, q) : q ? Me.dudaMentirosa(e) : Me.creeMentirosa(e); } return e.gana; });
sube('presidente', [300, 80], p => { let e = Pr.nuevoPresidente(4); for (;;) { const g = Pr.ganoP(e); if (g !== null) return g; if (e.cierre) { e = Pr.otraP(e); continue; } const q = p(e); e = q ? Pr.tiraP(e, q) : Pr.pasaP(e); } });
for (const g of [2, 4]) sube(`piedad entre ${g}`, [600, 120], p => { let e: any = { ...Pi.nuevaPiedad(g), turno: Math.floor(Math.random() * g) }; while (e.gana === null) { const o = p(e); e = o.c === null ? Pi.tomaPiedad(e) : Pi.ponePiedad(e, o.c, o); } return e.gana; });

/** Lo mismo en los tres niveles, con el mismo jugador: debe ir de más a menos. */
const baja = (id: string, mide: (nivel: string) => number) => test(`${id}: cada nivel cuesta más que el anterior`, t => { const [a, b, c] = ['facil', 'normal', 'dificil'].map(mide); t.diagnostic(`fácil ${a}, normal ${b}, difícil ${c}`); assert.ok(a > b && b > c, `${a} > ${b} > ${c}`); });
const veces = (n: number, una: () => number) => { let s = 0; for (let i = 0; i < n; i++) s += una(); return Math.round((s / n) * 100) / 100; };
baja('veintiuna (qué tan seguido se gana)', nivel => veces(3000, () => {
  let e = Ve.nuevaVeintiuna(nivel);
  for (;;) {
    if (e.fase === 'apuesta') e = Ve.apuesta(e, Math.min(10, e.fichas)); else if (e.fase === 'casa') e = Ve.cierraCasa(e); else if (e.fase === 'cierre') { if (Ve.seAcabo(e)) return e.fichas > 100 ? 1 : 0; e = Ve.otraVeintiuna(e); }
    else { const v = vale(e.manos[e.cual].cartas), x = numIngles(e.casa[1]), u = x === 12 ? 11 : Math.min(10, x + 2), d = vale(e.casa), pide = nivel === 'facil' ? (d >= 17 ? v < d || (v === d && v < 15) : v < (d >= 12 ? 12 : 15)) : v < (u > 6 ? 17 : 13); e = Ve.puedeDoblar(e) && v === 11 ? Ve.dobla(e) : pide && v < 21 ? Ve.otra(e) : Ve.planto(e); }
  }
}));
baja('siete y media (qué tan seguido se gana)', nivel => veces(6000, () => {
  let e = Si.nuevaSiete(nivel);
  for (;;) {
    if (e.fase === 'apuesta') e = Si.apuestaSiete(e, Math.min(10, e.fichas)); else if (e.fase === 'casa') e = Si.cierraSiete(e); else if (e.fase === 'cierre') { if (Si.acaboSiete(e)) return e.fichas > 100 ? 1 : 0; e = Si.otraSiete(e); }
    else { const v = Si.medios(e.mia), c = Si.medios(e.casa), pide = nivel === 'facil' ? v < (c >= 10 ? c + 1 : c > 5 && c < 9 ? 7 : 10) : v < 10; e = pide ? Si.pideSiete(e) : Si.plantaSiete(e); }
  }
}));
baja('2048 (la ficha más grande)', nivel => veces(nivel === 'facil' ? 2 : 8, () => { let e = N.nuevoDosmil(nivel), k = 0; while (!N.atorado(e) && !e.lleva && k++ < 2500) e = N.desliza(e, N.pistaDosmil(e, Math.random, 10))!; return Math.max(...e.f.map(x => x.v)); }));
baja('bloques (jugadas que se aguantan)', nivel => veces(20, () => { let e = F.nuevosBloques(nivel), k = 0; while (!F.sinLugar(e) && k < 250) { const s = F.pistaBloques(e)!; e = F.ponBloque(e, s.cual, s.i).e; k++; } return k; }));
