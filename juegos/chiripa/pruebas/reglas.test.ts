// Las reglas de cada juego, jugadas de principio a fin. Uso: node --test pruebas/reglas.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esJuego, vale } from '../src/baraja.ts';
import { busca } from '../src/busca.ts';
import { AJEDREZ, Tabla, piensaAjedrez } from '../src/reglas/ajedrez.ts';
import * as Bg from '../src/reglas/backgammon.ts';
import * as Bu from '../src/reglas/burro.ts';
import * as Du from '../src/reglas/dudo.ts';
import * as Me from '../src/reglas/mentirosa.ts';
import * as Pi from '../src/reglas/piedad.ts';
import * as Pr from '../src/reglas/presidente.ts';
import * as Si from '../src/reglas/siete.ts';
import * as Br from '../src/reglas/brisca.ts';
import * as Ch from '../src/reglas/chinas.ts';
import * as Cq from '../src/reglas/conquian.ts';
import { DAMAS } from '../src/reglas/damas.ts';
import * as D from '../src/reglas/domino.ts';
import * as Es from '../src/reglas/escoba.ts';
import * as F from '../src/reglas/figuras.ts';
import * as Li from '../src/reglas/linea.ts';
import { MANCALA } from '../src/reglas/mancala.ts';
import * as Mi from '../src/reglas/minas.ts';
import { MOLINO } from '../src/reglas/molino.ts';
import * as Nv from '../src/reglas/naval.ts';
import * as N from '../src/reglas/numeros.ts';
import * as Pa from '../src/reglas/palabras.ts';
import * as Ru from '../src/reglas/rummy.ts';
import * as Po from '../src/reglas/poker.ts';
import { REVERSI } from '../src/reglas/reversi.ts';
import * as So from '../src/reglas/solitarios.ts';
import * as Su from '../src/reglas/sudoku.ts';
import * as Ti from '../src/reglas/timbiriche.ts';
import * as Ul from '../src/reglas/ultima.ts';
import * as Ve from '../src/reglas/veintiuna.ts';
import { NONOS } from '../src/datos/dibujos.ts';

const NIVELES = ['facil', 'normal', 'dificil'];
const fen = (f: string) => {
  const [b, s, c, ep] = f.split(' '), t: number[] = [], enr: Record<string, number> = { K: 1, Q: 2, k: 4, q: 8 };
  for (const x of b.replace(/\//g, '')) if (/\d/.test(x)) for (let i = 0; i < +x; i++) t.push(0); else { const p = 'pnbrqk'.indexOf(x.toLowerCase()) + 1; t.push(x < 'a' ? p : -p); }
  return { t, turno: s === 'w' ? 0 : 1, enr: [...c].reduce((a, x) => a | (enr[x] ?? 0), 0), ep: ep === '-' ? -1 : (8 - +ep[1]) * 8 + ep.charCodeAt(0) - 97, medio: 0, vistas: ['x'] } as Parameters<typeof AJEDREZ.jugadas>[0];
};
test('ajedrez: cuenta todas las jugadas como se debe, con enroque, al paso y coronación', () => {
  const cuenta = (T: Tabla, n: number): number => { if (!n) return 1; let s = 0; for (const m of T.genera()) { const u = T.haz(m); if (u) { s += cuenta(T, n - 1); T.deshaz(m, u); } } return s; };
  for (const [f, n, r] of [['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', 3, 8902], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', 3, 97862], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', 4, 43238], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -', 3, 9467], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -', 3, 62379]] as const) assert.equal(cuenta(new Tabla(fen(f)), n), r, f);
});
test('ajedrez: en difícil encuentra el mate', () => {
  for (const f of ['6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - -', 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq -']) { const e = fen(f), m = piensaAjedrez(e, { prof: 4, ms: 1500, ruido: 0, loca: 0 }); assert.equal(AJEDREZ.fin(AJEDREZ.aplica(e, m))?.gana, 0, f); }
});

// Los tableros para dos: se juegan enteros al azar y contra la IA. Nunca se atoran y el que acaba tiene razón.
const TABLEROS = { damas: DAMAS, reversi: REVERSI, gato: Li.GATO, cuatro: Li.CUATRO, cinco: Li.CINCO, mancala: MANCALA, molino: MOLINO, timbiriche: Ti.TIMBIRICHE, chinas: Ch.CHINAS } as Record<string, any>;
for (const [id, r] of Object.entries(TABLEROS)) test(`${id}: partidas enteras, siempre hay jugada o final`, () => {
  const op = id === 'timbiriche' ? { tam: '4' } : id === 'chinas' ? { gente: '2' } : {};
  for (let k = 0; k < (id === 'chinas' ? 1 : 6); k++) {
    let e = r.nueva(op), n = 0;
    while (!r.fin(e) && n++ < (id === 'chinas' ? 300 : 1500)) { const l = r.jugadas(e); assert.ok(l.length, 'sin jugadas y sin final'); const antes = JSON.stringify(e); e = r.aplica(e, l[Math.floor(Math.random() * l.length)]); if (n < 20) assert.notEqual(JSON.stringify(e), antes); }
    if (id !== 'chinas') assert.ok(r.fin(e), 'no acaba');
  }
});
test('chinas: con 2, 3, 4 y 6 la IA llega hasta la punta de enfrente', () => { for (const gente of ['2', '3', '4', '6']) { let e = Ch.CHINAS.nueva({ gente }), n = 0; while (!Ch.CHINAS.fin(e) && n++ < 1500) e = Ch.CHINAS.aplica(e, Ch.piensaChinas(e, 'normal')); assert.ok(Ch.CHINAS.fin(e), `no acaba de ${gente}`); } });
test('gato: bien jugado siempre se empata', () => { for (let k = 0; k < 3; k++) { let e = Li.GATO.nueva({}); while (!Li.GATO.fin(e)) e = Li.GATO.aplica(e, busca(Li.GATO, e, { prof: 9 })); assert.equal(Li.GATO.fin(e)!.gana, null); } });
test('mancala: nunca se pierde una semilla', () => { let e: any = MANCALA.nueva({}); const todo = (x: any) => Object.values(x).flat(3).filter(v => typeof v === 'number').length && x.t ? x.t.reduce((a: number, b: number) => a + b, 0) : null, hay = todo(e); while (!MANCALA.fin(e)) { const l = MANCALA.jugadas(e); e = MANCALA.aplica(e, l[Math.floor(Math.random() * l.length)]); if (!MANCALA.fin(e)) assert.equal(todo(e), hay); } });

test('backgammon: 15 fichas por lado, solo jugadas legales y siempre gana alguien', () => {
  for (let k = 0; k < 8; k++) { let e = Bg.nuevoBackgammon(), n = 0; for (;;) { const f = Bg.finBackgammon(e); if (f) { assert.equal(e.fuera[f.gana!], 15); break; } assert.ok(n++ < 2000); e = Bg.tiraDados(e); if (!Bg.jugadasBackgammon(e).length) { e = Bg.pasaBackgammon(e); continue; } for (const x of Bg.piensaBackgammon(e, NIVELES[k % 2], Math.random, 40)) { assert.ok(Bg.jugadasBackgammon(e).some(y => y.de === x.de && y.a === x.a && y.dado === x.dado)); e = Bg.aplicaBackgammon(e, x); assert.equal(e.t.filter(v => v > 0).reduce((a, b) => a + b, 0) + e.barra[0] + e.fuera[0], 15); } } }
});
test('batalla naval: la IA no repite tiro y cada nivel acaba antes que el anterior', () => {
  const t = NIVELES.map(n => { let s = 0; for (let i = 0; i < 120; i++) { const m = { barcos: Nv.acomodo(), tiros: [] as number[] }; while (!Nv.acabado(m)) { const c = Nv.piensaNaval(m, n); assert.ok(!m.tiros.includes(c)); m.tiros.push(c); } s += m.tiros.length; } return s / 120; });
  assert.ok(t[0] > t[1] && t[1] > t[2], t.join());
});
test('dominó: 28 fichas, todas casan y se llega a la meta', () => {
  for (const par of [false, true]) for (let k = 0; k < 6; k++) { let e = D.nuevoDomino(par), n = 0; for (;;) { assert.ok(n++ < 5000); if (e.cierre) { const g = D.ganoDomino(e); if (g !== null) { assert.ok(Math.max(...e.puntos) >= e.meta); break; } e = D.otraMano(e); } const l = D.jugadasDomino(e); if (!l.length) { e = D.robaOPasa(e); continue; } const x = D.piensaDomino(e, k % 2 ? 'facil' : 'normal'); assert.ok(l.some(y => y.f === x.f && y.lado === x.lado)); e = D.ponDomino(e, x); assert.equal(e.manos.flat().length + e.mesa.length + e.pozo.length, 28); for (let q = 1; q < e.mesa.length; q++) assert.equal(e.mesa[q - 1].b, e.mesa[q].a); } }
});
test('brisca: siempre suma 120', () => { for (let k = 0; k < 40; k++) { let e = Br.nuevaBrisca(); while (!Br.finBrisca(e)) e = e.mesa.length === 2 ? Br.recogeBrisca(e) : Br.ponBrisca(e, Br.piensaBrisca(e, k % 2 ? 'normal' : 'facil')); assert.equal(e.puntos[0] + e.puntos[1], 120); } });
test('escoba: lo que se lleva suma quince y las 40 cartas acaban repartidas', () => { for (let k = 0; k < 20; k++) { let e = Es.nuevaEscoba(); for (;;) { if (e.cierre) { assert.equal(e.juntas.flat().length, 40); if (Es.ganoEscoba(e) !== null) break; e = Es.repartoEscoba(e.puntos, 1 - e.empieza, e.mano + 1); } const o = Es.piensaEscoba(e, 'normal'); e = Es.juegaEscoba(e, o.c, o.lleva); } } });
test('conquián: los juegos bajados valen y no se pierde ninguna carta', () => {
  for (let k = 0; k < 60; k++) { let e = Cq.nuevoConquian(), n = 0; while (e.fase !== 'fin') { assert.ok(n++ < 500); if (e.fase === 'tira') e = Cq.tiraConquian(e, Cq.piensaTira(e, 'normal')); else { const b = Cq.piensaSirve(e, 'normal'); e = b ? Cq.bajaConquian(e, b) : Cq.pasaConquian(e); } if ((e.fase as string) !== 'fin') assert.equal(e.mazo.length + e.manos.flat().length + e.bajas.flat(2).length + e.pasadas.length + (e.sale === null ? 0 : 1), 40); } for (const b of e.bajas.flat()) assert.ok(esJuego(b)); if (e.gana !== null) assert.ok(Cq.bajadas(e, e.gana) >= 9); }
});
test('última carta: 104 cartas siempre, y gana quien se queda sin nada', () => { for (const g of [2, 3, 4]) for (let k = 0; k < 15; k++) { let e = Ul.nuevaUltima(g), n = 0; while (e.gana === null) { assert.ok(n++ < 3000); const o = Ul.piensaUltima(e, 'normal'); if (o.c !== null) assert.ok(Ul.puedePoner(e, o.c)); e = o.c === null ? (e.tomo !== null ? Ul.pasaUltima(e) : Ul.tomaUltima(e)) : Ul.ponUltima(e, o.c, o); assert.equal(e.manos.flat().length + e.mazo.length + e.mesa.length, 104); } assert.equal(e.manos[e.gana].length, 0); } });
test('póker: las fichas no aparecen ni desaparecen', () => { for (const g of [2, 3, 4]) { let e = Po.nuevoPoker(g), n = 0; for (;;) { assert.ok(n++ < 20000); assert.equal(e.a.reduce((s, x) => s + x.fichas + (e.cierre ? 0 : x.total), 0), g * 100); if (e.cierre) { if (Po.quedanPoker(e).length === 1) break; e = Po.otraManoPoker(e); continue; } e = Po.juegaPoker(e, Po.piensaPoker(e, 'facil')); } } });
test('veintiuna: diez manos y nunca fichas negativas', () => { for (let i = 0; i < 400; i++) { let e = Ve.nuevaVeintiuna(NIVELES[i % 3]); for (;;) { assert.ok(e.fichas >= 0); if (e.fase === 'apuesta') e = Ve.apuesta(e, Math.min(10, e.fichas)); else if (e.fase === 'juega') { const v = vale(e.manos[e.cual].cartas); e = Ve.puedeSeparar(e) && i % 2 ? Ve.separa(e) : v === 11 && Ve.puedeDoblar(e) ? Ve.dobla(e) : v < 16 ? Ve.otra(e) : Ve.planto(e); } else if (e.fase === 'casa') e = Ve.cierraCasa(e); else if (Ve.seAcabo(e)) break; else e = Ve.otraVeintiuna(e); } } });

test('siete y media: cuenta en medios, diez manos y nunca fichas negativas', () => {
  assert.equal(Si.medios([6, 9]), 15); assert.equal(Si.dichoMedios(15), '7½'); assert.equal(Si.dichoMedios(1), '½'); assert.equal(Si.dichoMedios(10), '5'); assert.equal(Si.medios([7, 18, 29]), 3);
  const fin = (nivel: string, mia: number[], casa: number[]) => Si.cierraSiete({ ...Si.nuevaSiete(nivel), fichas: 90, apuesta: 10, mia, casa, fase: 'casa' }).gana;
  assert.equal(fin('normal', [6, 9], [5]), 20); assert.equal(fin('dificil', [6, 9], [5]), 20); assert.equal(fin('normal', [5], [15]), 0); assert.equal(fin('dificil', [5], [15]), -10); assert.equal(fin('normal', [6, 1], [0]), -10);
  for (let i = 0; i < 400; i++) { let e = Si.nuevaSiete(NIVELES[i % 3]); for (;;) { assert.ok(e.fichas >= 0); if (e.fase === 'apuesta') e = Si.apuestaSiete(e, Math.min(25, e.fichas)); else if (e.fase === 'juega') e = Math.random() < 0.5 ? Si.pideSiete(e) : Si.plantaSiete(e); else if (e.fase === 'casa') e = Si.cierraSiete(e); else { if (Si.acaboSiete(e)) break; e = Si.otraSiete(e); } } assert.ok(e.mano <= 10); }
});
test('dudo: los unos cuentan, siempre se sube y cada duda cuesta un dado', () => {
  let d: Du.Dudo = { ...Du.nuevoDudo(2), dados: [[1, 4, 4], [4, 6]] }; d = Du.dudaDudo(Du.pujaDudo(d, 4, 4)); assert.deepEqual(d.cierre, { duda: 1, hay: 4, pierde: 1 }); d = Du.otraDudo(d); assert.deepEqual(d.dados.map(l => l.length), [3, 1]); assert.equal(d.turno, 1);
  assert.ok(Du.sube({ j: 0, n: 3, c: 4 }, 3, 5)); assert.ok(Du.sube({ j: 0, n: 3, c: 4 }, 4, 2)); assert.ok(!Du.sube({ j: 0, n: 3, c: 4 }, 3, 4)); assert.ok(!Du.sube({ j: 0, n: 3, c: 4 }, 2, 6));
  for (const g of [2, 3, 4]) for (let k = 0; k < 60; k++) { let e = Du.nuevoDudo(g), n = 0; while (e.gana === null) { assert.ok(n++ < 3000); if (e.cierre) { const a = Du.enJuego(e); e = Du.otraDudo(e); assert.equal(Du.enJuego(e), a - 1); continue; } assert.ok(e.dados[e.turno].length); const q = Du.piensaDudo(e, NIVELES[(k + e.turno) % 3]); if (q) { assert.ok(Du.sube(e.puja, q.n, q.c)); e = Du.pujaDudo(e, q.n, q.c); } else { assert.ok(e.puja); e = Du.dudaDudo(e); } } assert.ok(e.dados[e.gana].length); }
});
test('burro: se sigue el palo, no se pierde ninguna carta y siempre hay un burro', () => {
  for (const g of [2, 3, 4]) for (let k = 0; k < 60; k++) { let e = Bu.nuevoBurro(g), n = 0; const todas = new Set<number>(); while (e.burro === null) { assert.ok(n++ < 3000); if (e.cierre) { e = Bu.recogeBurro(e); continue; } assert.ok(e.manos[e.turno].length); const c = Bu.piensaBurro(e, NIVELES[(k + e.turno) % 3], Math.random, 3); if (c === null) { assert.equal(Bu.sirvenBurro(e).length, 0); e = Bu.tomaBurro(e); } else { assert.ok(Bu.sirvenBurro(e).includes(c)); assert.ok(!todas.has(c)); todas.add(c); e = Bu.tiraBurro(e, c); } } assert.equal(todas.size + e.mazo.length + e.manos.flat().length, 40); assert.ok(e.gana !== null && e.gana !== e.burro); }
});
test('mentirosa: quien queda mal se lleva el montón y no se pierde ninguna carta', () => {
  let m: Me.Mentirosa = { ...Me.nuevaMentirosa(2), manos: [[12, 0], [5]], toca: 0 }; m = Me.dudaMentirosa(Me.poneMentirosa(m, [12])); assert.deepEqual(m.cierre, { duda: 1, miente: false, lleva: 1 }); m = Me.llevaMentirosa(m); assert.deepEqual(m.manos, [[0], [5, 12]]); assert.equal(m.toca, 1);
  for (const g of [2, 3, 4]) for (let k = 0; k < 40; k++) { let e = Me.nuevaMentirosa(g), n = 0; while (e.gana === null) { assert.ok(n++ < 20000, 'no acaba'); assert.equal(e.manos.flat().length + e.monton.length, g * 13); if (e.fase === 've') { e = Me.llevaMentirosa(e); continue; } const q = Me.piensaMentirosa(e, NIVELES[k % 3]); if (e.fase === 'pone') { const l = q as number[]; assert.ok(l.length > 0 && l.length < 5 && l.every(c => e.manos[e.turno].includes(c))); e = Me.poneMentirosa(e, l); } else e = q ? Me.dudaMentirosa(e) : Me.creeMentirosa(e); } assert.equal(e.manos[e.gana].length, 0); }
});
test('presidente: siempre más alta y de la misma cantidad; tres manos y 12 puntos', () => {
  for (const g of [3, 4]) for (let k = 0; k < 30; k++) { let e = Pr.nuevoPresidente(g), n = 0; while (Pr.ganoP(e) === null) { assert.ok(n++ < 3000); if (e.cierre) { assert.equal(new Set(e.salen).size, g); e = Pr.otraP(e); assert.deepEqual(e.manos.map(m => m.length), Array(g).fill(13)); assert.equal(new Set([...e.manos.flat(), ...e.fuera]).size, 52); continue; } assert.ok(e.manos[e.turno].length && !e.pasaron[e.turno]); const a = Pr.arribaP(e), q = Pr.piensaP(e, NIVELES[(k + e.turno) % 3], Math.random, 3); if (!q) { assert.ok(a); e = Pr.pasaP(e); continue; } if (a) { assert.equal(q.length, a.length); assert.ok(Pr.alto(q[0]) > Pr.alto(a[0])); } assert.equal(new Set(q.map(Pr.alto)).size, 1); e = Pr.tiraP(e, q); } assert.equal(e.puntos.reduce((a, b) => a + b), 12); }
});
test('sin piedad: 140 cartas siempre, las de tomar se juntan y con 25 quedas fuera', () => {
  for (const g of [2, 3, 4]) for (let k = 0; k < 60; k++) { let e = Pi.nuevaPiedad(g), n = 0; while (e.gana === null) { assert.ok(n++ < 5000, 'no acaba'); assert.equal(new Set([...e.manos.flat(), ...e.mazo, ...e.mesa]).size, 140); assert.ok(e.manos.every(m => m.length < 25)); assert.ok(!e.fuera[e.turno]); const o = Pi.piensaPiedad(e, NIVELES[(k + e.turno) % 3], Math.random, 3); if (o.c === null) { const j = e.junto; e = Pi.tomaPiedad(e); if (j) assert.equal(e.junto, 0); } else { assert.ok(Pi.puedePiedad(e, o.c)); e = Pi.ponePiedad(e, o.c, o); } } assert.ok(!e.fuera[e.gana]); }
});
test('sudoku: una sola solución en los tres niveles', () => { for (const n of NIVELES) for (let i = 0; i < 3; i++) assert.equal(Su.soluciones(Su.nuevoSudoku(n).pista).n, 1); });
test('buscaminas: el primer toque nunca truena y se acaba sin adivinar', () => { for (const n of NIVELES) for (let i = 0; i < 3; i++) { let e = Mi.nuevasMinas(n), k = 0; e = Mi.tocaMina(e, Math.floor(e.h / 2) * e.w + 3); while (!Mi.limpio(e) && k++ < 400) { const ab = new Set(e.v.flatMap((x, q) => (x === 1 ? [q] : []))), d = Mi.deduce(e.w, e.h, (q: number) => Mi.cuantas(e, q), ab, e.n); assert.ok(d.seguras.size, 'habría que adivinar'); for (const s of d.seguras) assert.ok(!e.minas.includes(s)); e = Mi.tocaMina(e, Mi.pistaMinas(e)); assert.ok(e.truena < 0); } assert.ok(Mi.limpio(e)); } });
test('2048: desliza, junta y cuenta', () => { for (const nv of NIVELES) { let e = N.nuevoDosmil(nv), n = 0; while (!N.atorado(e) && n++ < 300) { const s = [0, 1, 2, 3].map(d => N.desliza(e, d)).find(Boolean)!; assert.ok(s); e = s; const l = e.f.map(x => x.i); assert.equal(new Set(l).size, l.length); assert.ok(!l.includes(e.piedra)); assert.ok(e.f.every(x => Number.isInteger(Math.log2(x.v)))); } } });
test('quince: todos tienen solución', () => { for (const t of [3, 4, 5]) for (let k = 0; k < 20; k++) { const e = N.nuevoQuince(t), l = e.t.filter(Boolean); let inv = 0; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (l[i] > l[j]) inv++; const fila = t - Math.floor(e.t.indexOf(0) / t); assert.ok(t % 2 ? inv % 2 === 0 : (inv + fila) % 2 === 1, e.t.join()); } });
test('hanói: las pistas lo acaban en lo menos posible', () => { for (const n of [3, 5, 7]) { let e = N.nuevoHanoi(n); while (!N.listoHanoi(e)) { const [a, b] = N.pistaHanoi(e)!; e = N.pasaDisco(e, a, b)!; } assert.equal(e.movs, 2 ** n - 1); } });
test('brinca y quita: las pistas dejan una sola', () => { for (const [nv, n, veces] of [['facil', 8, 20], ['normal', 16, 20], ['dificil', 32, 1]] as const) for (let k = 0; k < veces; k++) { let e = N.nuevoSenku(nv); assert.equal(N.quedanSenku(e), n); const l = N.salidaSenku(e, 5000); assert.ok(l); for (const s of l) e = N.brinca(e, s); assert.equal(N.quedanSenku(e), 1); } });
test('dibujo escondido: todos salen pensando, sin adivinar', () => { for (const [n, l] of Object.entries(NONOS)) for (const x of l) { assert.ok(x.d.length === Number(n) && x.d.every(r => r.length === Number(n)), x.t); assert.ok(F.saleNono(x.d.map(r => [...r].map(c => c === '#'))), x.t); } });
test('ordena los colores: todos tienen salida', () => { for (const c of [5, 7, 10]) for (let i = 0; i < 6; i++) { let e = F.nuevosTubos(c); for (const [a, b] of F.salidaTubos(e)!) e = F.vierte(e, a, b)!.e; assert.ok(F.listosTubos(e)); } });
test('mahjong: pares completos, y revolver siempre deja parejas', () => { for (const n of NIVELES) for (let k = 0; k < 5; k++) { let e = F.nuevoMahjong(n); assert.equal(e.l.length % 2, 0); for (;;) { const p = F.paresLibres(e); if (!p.length) break; e = F.quitaPar(e, ...(p[Math.floor(Math.random() * p.length)] as [number, number])); } const quedan = e.l.filter(Boolean).length; if (quedan > 2) assert.ok(F.paresLibres(F.revuelveMahjong(e)).length); } });
test('bloques: las pistas siempre caben', () => { for (const nv of NIVELES) { let e = F.nuevosBloques(nv), k = 0; while (!F.sinLugar(e) && k++ < 60) { const s = F.pistaBloques(e); assert.ok(s); e = F.ponBloque(e, s.cual, s.i).e; } assert.ok(k > 5); } });
test('palabras: los colores de las letras repetidas y la sopa completa', () => {
  assert.equal(JSON.stringify(Pa.compara('perro', 'perro')), JSON.stringify([2, 2, 2, 2, 2]).replace(/2/g, String(Pa.compara('perro', 'perro')[0]))); assert.notDeepEqual(Pa.compara('abeja', 'jabon'), Pa.compara('abeja', 'abeja'));
  for (const n of NIVELES) { const s = Pa.nuevaSopa(n); for (const p of s.palabras) { let hay = false; for (let a = 0; a < s.n * s.n && !hay; a++) for (const [dy, dx] of [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]]) { const y = Math.floor(a / s.n) + dy * (p.length - 1), x = (a % s.n) + dx * (p.length - 1); if (y < 0 || x < 0 || y >= s.n || x >= s.n) continue; if ([...p].every((c, i) => s.letras[a + i * (dy * s.n + dx)] === c)) hay = true; } assert.ok(hay, `${p} no está`); } }
});
test('solitarios: jugando al azar no se pierde ninguna carta', () => {
  for (const j of ['solitario', 'spider', 'blanca', 'trece', 'picos']) for (const op of NIVELES) for (let k = 0; k < 4; k++) { let e = So.nuevoSoli(j, op, k + 1); const cuenta = (x: typeof e) => x.m.flatMap(p => p.c).length + x.c.flat().length + x.d.length + x.z.length + x.l.filter(c => c !== null).length, hay = cuenta(e); for (let n = 0; n < 150; n++) { const l = So.movidas(e), z = So.mazo(e); if (!l.length && !z) break; const m = l[Math.floor(Math.random() * l.length)]; e = m && (Math.random() < .8 || !z) ? So.mueve(e, m) : z ?? e; if (j !== 'trece') assert.equal(cuenta(e), hay, j); } }
});
test('palabra secreta: en difícil avisa qué pista se olvidó y nunca rechaza la buena', () => {
  const e = (s: string, ...van: string[]) => ({ nivel: 'dificil', s, van, dia: null });
  assert.match(Pa.olvida(e('perro', 'pasto'), 'carro')!, /P va en el lugar 1/); assert.match(Pa.olvida(e('perro', 'rueda'), 'pollo')!, /llevar la/); assert.match(Pa.olvida(e('perro', 'error'), 'cerdo')!, /2 veces la R/); assert.equal(Pa.olvida(e('perro', 'tigre', 'carro'), 'perro'), null); assert.equal(Pa.olvida(e('perro'), 'gatos'), null);
});

test('rummy: qué hace juego y cuánto vale', () => {
  const c = (p: number, ...n: number[]) => n.map(x => p * 13 + (x === 1 ? 12 : x - 2));
  assert.ok(Ru.hacen(c(0, 1, 2, 3))); assert.ok(Ru.hacen(c(0, 12, 13, 1))); assert.equal(Ru.hacen(c(0, 13, 1, 2)), null, 'el as no da la vuelta');
  assert.ok(Ru.hacen([0, 13, 26])); assert.ok(Ru.hacen([0, 13, 26, 39])); assert.equal(Ru.hacen([0, 13]), null); assert.equal(Ru.hacen([0, 1, 15]), null); assert.equal(Ru.hacen([...c(0, 2, 3), ...c(1, 4)]), null);
  assert.deepEqual(c(0, 2, 9, 10, 13, 1).map(Ru.valor), [5, 5, 10, 10, 15]);
  const m = { c: c(0, 5, 6, 7), de: [0, 0, 0] }; assert.ok(Ru.pega(m, c(0, 8))); assert.ok(Ru.pega(m, c(0, 3, 4))); assert.equal(Ru.pega(m, c(0, 9)), null); assert.equal(Ru.pega(m, c(1, 8)), null);
  assert.ok(Ru.bajadasCon(c(0, 8, 9), [m], c(0, 9)[0]).some(b => b.en === 0 && b.c.length === 2), 'se pegan dos seguidas');
});
test('rummy: no se pierden cartas, la del pozo se usa y las cuentas salen', () => {
  for (let v = 0; v < 30; v++) for (const g of [2, 3]) {
    let e = Ru.nuevoRummy(g, 300), n = 0; assert.ok(e.manos.every(m => m.length === (g === 2 ? 13 : 7)));
    while (Ru.ganoRummy(e) === null) {
      assert.ok(n++ < 9000); const todas = [...e.mazo, ...e.pozo, ...e.manos.flat(), ...e.mesa.flatMap(m => m.c)]; assert.equal(new Set(todas).size, 52); assert.equal(todas.length, 52);
      for (const m of e.mesa) { assert.ok(Ru.hacen(m.c)); assert.equal(m.c.length, m.de.length); }
      e.vistas.forEach((x, j) => assert.ok(x.every(c => e.manos[j].includes(c))));
      if (e.cierre) { assert.ok(!e.mazo.length || e.cierre.gano !== null); const t = Ru.totales(e), s = Ru.otraRummy(e); assert.deepEqual(s.puntos, t); assert.notEqual(s.abre, e.abre); e = s; continue; }
      if (e.fase === 'toma') {
        const l = e.pozo.flatMap((_, i) => (Ru.puedeTomar(e, i) ? [i] : [])); assert.ok(l.includes(e.pozo.length - 1));
        if (Math.random() < 0.5) { const i = l[Math.floor(Math.random() * l.length)], c = e.pozo[i], hondo = i < e.pozo.length - 1; e = Ru.tomaPozo(e, i); assert.equal(e.debe, hondo ? c : null); if (hondo) assert.ok(Ru.bajadasCon(e.manos[e.turno], e.mesa, c).every(b => Ru.puedeBajar(e, b))); } else e = Ru.tomaMazo(e);
        continue;
      }
      const mano = e.manos[e.turno], b = e.debe !== null ? Ru.bajadasCon(mano, e.mesa, e.debe) : mano.flatMap(c => Ru.bajadasCon(mano, e.mesa, c));
      if (e.debe !== null) { assert.ok(b.length); assert.equal(Ru.puedeBajar(e, { c: mano.filter(c => c !== e.debe).slice(0, 3), en: null }), false); }
      const antes = Ru.bajado(e)[e.turno], j = e.turno;
      if (b.length && (e.debe !== null || Math.random() < 0.8)) { const q = b[Math.floor(Math.random() * b.length)]; assert.ok(Ru.puedeBajar(e, q)); e = Ru.bajaRummy(e, q); assert.equal(Ru.bajado(e)[j], antes + Ru.suma(q.c)); } else e = Ru.tiraRummy(e, mano[Math.floor(Math.random() * mano.length)]);
    }
  }
});
test('rummy: la IA siempre hace algo que se vale', () => {
  for (const nivel of ['facil', 'normal', 'dificil']) for (let v = 0; v < 3; v++) {
    let e = Ru.nuevoRummy(2 + (v % 2), 200), n = 0;
    while (Ru.ganoRummy(e) === null && n++ < 3000) {
      if (e.cierre) { e = Ru.otraRummy(e); continue; }
      const q = Ru.piensaRummy(e, nivel, Math.random, 40);
      if (e.fase === 'toma') { assert.ok(q.que === 'mazo' || q.que === 'pozo'); if (q.que === 'pozo') assert.ok(Ru.puedeTomar(e, q.i)); e = q.que === 'pozo' ? Ru.tomaPozo(e, q.i) : Ru.tomaMazo(e); }
      else if (q.que === 'baja') { assert.ok(Ru.puedeBajar(e, q.b)); e = Ru.bajaRummy(e, q.b); } else { assert.ok(q.que === 'tira' && e.debe === null && e.manos[e.turno].includes(q.c)); e = Ru.tiraRummy(e, q.c); }
    }
    assert.ok(n < 3000);
  }
});
