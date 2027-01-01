import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DE_UNO, aSenalar, acabo, adivina, avance, adivinaron, alcanzo, arranca, conEquipos, confiesan, creen, dice, esDeTodos, esPorTurno, escoge, explota, falta, minimoCel, otroTema, ponen, salieron, seAcabo, sigue, vanEquipos, cuantas, cumple, empezar, esDeUno, otraPalabra, pide, podioCel, prepara, revuelve, sale, senalan, yaVio, type Mazos, type Partida, type PorTurno, type Sale } from '../src/celular.ts';
import { componer, mazosDe, usaPropias } from '../src/propias.ts';
import { PARA, sugerencias } from '../src/sugerir.ts';
import { ESPERA_SIGUIENTE, siguienteDe, tablaNoche } from '../src/noche.ts';
import { MODOS, esCaliente, maximoDe, minimoDe } from '../src/textos.ts';
import { premiosDe } from '../src/premios.ts';
import { CARAS, GESTOS, cara } from '../src/dibujos/caras.ts';
import type { Jugador, Largo } from '../src/tipos.ts';

const mazo = (p: string, n: number): Sale[] => Array.from({ length: n }, (_, i) => ({ clave: `${p}${i}`, texto: `${p} ${i}` }));
const mazos: Mazos = { frases: mazo('f', 40), pregunta: mazo('p', 20), reto: mazo('r', 20), palabras: mazo('w', 30) };
const gente = (...n: string[]) => n.map((nombre, cara) => ({ nombre, cara }));
const puntos = (p: Partida) => p.gente.map(q => q.puntos);

test('un celular: trece juegos, todos con su mínimo de gente', () => {
  assert.equal(DE_UNO.length, 13); assert.equal(new Set(DE_UNO).size, 13); assert.equal(MODOS.filter(m => esDeUno(m.id)).length, 13);
  for (const j of DE_UNO) { assert.equal(minimoCel(j), minimoDe(j), j); assert.ok(!esCaliente(j)); }
});
const turno = (j: Parameters<typeof empezar>[0], n: number, equipos: number[] | null = null, azar = () => 0) => { const p = empezar(j, gente(...'ABCDEFGHIJ'.slice(0, n)), mazos, azar, equipos); assert.ok(esPorTurno(p)); return p; };
test('un celular: más probable y piensen igual suman a quien tocan, y se acaban', () => {
  for (const [j, de] of [['probable', 15], ['piensen', 10], ['fondo', 12]] as const) { let p = empezar(j, gente('Ana', 'Beto', 'Caro'), mazos); assert.ok(esDeTodos(j)); assert.equal(p.de, de); for (let i = 0; i < de; i++) p = confiesan(p, [1]); assert.ok(acabo(p)); assert.deepEqual(puntos(p), [0, de, 0]); }
});
test('un celular: mímica suma a quien actúa y a quien atina, y no repite palabras', () => {
  let p = turno('mimica', 3); assert.equal(p.de, 6); assert.equal(p.turno, 0); assert.deepEqual(salieron(p), []);
  assert.equal(adivinaron(p, [1]), p, 'sin empezar no cuenta');
  p = adivinaron(arranca(p, 1000), [1, -1, 2, 1]); assert.equal(p.desde, 1000); assert.deepEqual(p.sumo, [3, 2, 1]); assert.deepEqual(salieron(p).map(s => s.clave), ['f0', 'f1', 'f2', 'f3']);
  p = sigue(p); assert.equal(p.turno, 1); assert.equal(p.va, 2); assert.equal(sale(p)?.clave, 'f4'); assert.equal(p.fase, 'listo'); assert.deepEqual(puntos(p), [3, 2, 1]);
  assert.equal(turno('prohibida', 8).de, 8);
});
test('un celular: por equipos va una vez cada uno, pasan todos y el punto es de todo el equipo', () => {
  let p = turno('prohibida', 5, [0, 1, 1, 0, 1]); const pasan: number[] = []; assert.ok(conEquipos('prohibida') && !conEquipos('bomba')); assert.equal(p.de, 6);
  while (!acabo(p)) { pasan.push(p.turno); p = sigue(adivinaron(arranca(p, 1), p.equipos![p.turno] ? [9] : [9, -1, 9])); }
  assert.deepEqual(pasan, [0, 1, 3, 2, 0, 4]); assert.deepEqual(puntos(p), [6, 3, 3, 6, 3]); assert.deepEqual(vanEquipos(p), [6, 3]);
});
test('un celular: la bomba, di 3 y cambiar de tema', () => {
  let b = turno('bomba', 3); assert.ok(b.dato >= 20 && turno('bomba', 3, null, () => 0.999).dato <= 50); assert.equal(sale(otroTema(b))?.clave, 'f1');
  b = explota(arranca(b, 5), 2); assert.deepEqual(puntos(b), [1, 1, 0]); assert.equal(otroTema(b), b);
  let t = turno('tres', 2); assert.equal(t.de, 10); t = alcanzo(seAcabo(arranca(t, 5)), true); assert.deepEqual(puntos(t), [1, 0]); assert.equal(t.va, 2); assert.equal(t.turno, 1); assert.equal(t.fase, 'listo');
  t = alcanzo(seAcabo(arranca(t, 5)), false); assert.deepEqual(puntos(t), [1, 0]);
});
test('un celular: ¿me conoces?, puro cuento y sintonía', () => {
  let c = escoge(turno('conoces', 4), 2); assert.equal(falta(c), 1); c = dice(c, 2); assert.equal(falta(c), 2); c = dice(dice(c, 0), 2); assert.equal(c.fase, 'resultado'); assert.deepEqual(puntos(c), [0, 1, 0, 1]); assert.equal(dice(c, 1), c);
  const verdad = creen(escoge(turno('cuento', 4), 1), [1]), cuento = creen(escoge(turno('cuento', 4), 0), [1, 2]);
  assert.deepEqual(puntos(verdad), [2, 1, 0, 0]); assert.deepEqual(puntos(cuento), [2, 0, 0, 1]);
  for (const [lejos, n] of [[0, 3], [5, 3], [6, 2], [12, 2], [20, 1], [21, 0]]) { const s = turno('sintonia', 2, null, () => 0.5), p: PorTurno = ponen(escoge(s, null), s.dato + lejos); assert.deepEqual(puntos(p).map((x, i) => (i === p.turno ? x : -x)), p.turno ? [-0, n] : [n, -0]); }
  for (const a of [0, 0.999]) { const s = turno('sintonia', 2, null, () => a); assert.ok(s.dato >= 4 && s.dato <= 96); }
});
test('un celular: corta, normal y larga; a todos les toca igual y larga siempre dura más', () => {
  assert.deepEqual([-1, 0, 1].map(l => cuantas('nunca', 4, null, l as Largo)), [8, 15, 25]); assert.deepEqual([-1, 0, 1].map(l => cuantas('mimica', 3, null, l as Largo)), [3, 6, 12]);
  for (const j of DE_UNO) for (let n = minimoCel(j); n <= 10; n++) for (const eq of conEquipos(j) && n >= 4 ? [null, Array.from({ length: n }, (_, i) => i % 2)] : [null]) {
    const [c, m, l] = [-1, 0, 1].map(x => cuantas(j, n, eq, x as Largo)); assert.ok(c <= m && m < l, `${j} con ${n}: ${c} ${m} ${l}`);
    if (esPorTurno({ juego: j } as Partida) && j !== 'bomba' && !eq) for (const x of [c, m, l]) assert.equal(x % n, 0, `${j} con ${n}`);
    if (j === 'fondo') for (const x of [c, m, l]) assert.equal(x % 3, 0);
  }
  let p = empezar('nunca', gente('Ana', 'Beto'), mazos, Math.random, null, -1); assert.equal(p.de, 8); assert.equal(p.largo, -1); assert.equal(avance(p), 0); for (let i = 0; i < 4; i++) p = confiesan(p, []); assert.equal(avance(p), 50); for (let i = 0; i < 4; i++) p = confiesan(p, []); assert.ok(acabo(p)); assert.equal(avance(p), 99);
});
test('un celular: revolver no pierde ni repite', () => { assert.deepEqual(revuelve([1, 2, 3, 4, 5]).sort(), [1, 2, 3, 4, 5]); });
test('un celular: primero sale lo que no ha salido, con algunas del grupo', () => {
  const r = prepara(mazo('a', 30), mazo('g', 10), new Set(mazo('a', 10).map(s => s.clave)), 15);
  const primeras = r.slice(0, 15);
  assert.equal(primeras.filter(s => s.clave.startsWith('g')).length, 5);
  assert.ok(primeras.every(s => s.clave.startsWith('g') || Number(s.clave.slice(1)) >= 10));
  assert.equal(new Set(r.map(s => s.clave)).size, r.length);
});
test('un celular: con un mazo corto y sin propias no truena', () => { assert.equal(prepara(mazo('a', 3), [], new Set(), 15).length, 3); assert.equal(prepara([], [], new Set(), 15).length, 0); });
test('yo nunca: suma a quien sí y se acaba a las 15', () => {
  let p = empezar('nunca', gente('Ana', 'Beto', 'Caro'), mazos);
  assert.equal(p.de, 15); assert.equal(sale(p)?.clave, 'f0');
  p = confiesan(p, [0, 2]); assert.deepEqual(puntos(p), [1, 0, 1]); assert.equal(sale(p)?.clave, 'f1');
  for (let i = 0; i < 14; i++) { assert.ok(!acabo(p)); p = confiesan(p, [0]); }
  assert.ok(acabo(p)); assert.deepEqual(puntos(p), [15, 0, 1]); assert.equal(sale(p), null);
});
test('pregunta o reto: turnos parejos, 1 y 2 puntos, y pasar es gratis', () => {
  let p = empezar('verdad', gente('Ana', 'Beto'), mazos, () => 0);
  assert.equal(p.de, 12); assert.equal(sale(p), null);
  p = cumple(pide(p, 'pregunta'), true); p = cumple(pide(p, 'reto'), true); assert.deepEqual(puntos(p), [1, 2]);
  p = pide(p, 'reto'); assert.equal(sale(p)?.clave, 'r1'); assert.equal(pide(p, 'pregunta'), p, 'ya escogida no se cambia');
  p = cumple(p, false); assert.deepEqual(puntos(p), [1, 2]);
  assert.equal(cumple(p, true), p, 'sin carta no hay nada que cumplir');
  assert.equal(cuantas('verdad', 10) / 10, 3); assert.equal(cuantas('verdad', 5) % 5, 0);
});
const aVotar = (azar: () => number) => { let p = empezar('impostor', gente('Ana', 'Beto', 'Caro', 'Dani'), mazos, azar); for (let i = 0; i < 4; i++) { assert.equal(p.juego === 'impostor' && p.fase, 'pasar'); p = yaVio(p); } return aSenalar(p); };
test('impostor: si se escapa gana 3', () => {
  for (const a of [1, null]) { const p = senalan(aVotar(() => 0), a); assert.deepEqual(puntos(p), [3, 0, 0, 0]); assert.ok(p.juego === 'impostor' && p.fase === 'resultado' && !p.atrapado); }
});
test('impostor: atrapado puede adivinar', () => {
  const p = senalan(aVotar(() => 0), 0); assert.deepEqual(puntos(p), [0, 1, 1, 1]);
  const si = adivina(p, true), no = adivina(p, false);
  assert.deepEqual(puntos(si), [2, 1, 1, 1]); assert.deepEqual(puntos(no), [0, 2, 2, 2]); assert.deepEqual(no.juego === 'impostor' && no.sumo, [0, 2, 2, 2]);
  assert.equal(adivina(no, true), no, 'una sola oportunidad');
  let q = otraPalabra(no, () => 0.99); assert.ok(q.juego === 'impostor' && q.fase === 'pasar' && q.impostor === 3 && q.va === 2); assert.deepEqual(puntos(q), [0, 2, 2, 2]);
  for (let i = 0; i < 4; i++) { q = aSenalar(yaVio(yaVio(yaVio(yaVio(q))))); q = otraPalabra(senalan(q, null)); } assert.ok(acabo(q));
});
test('un celular: el podio respeta empates', () => { assert.deepEqual(podioCel([{ nombre: 'A', cara: 0, puntos: 2 }, { nombre: 'B', cara: 1, puntos: 5 }, { nombre: 'C', cara: 2, puntos: 2 }]).map(q => [q.nombre, q.lugar, q.i]), [['B', 1, 1], ['A', 2, 0], ['C', 2, 2]]); });

test('preguntas del grupo: la frase queda completa aunque repitan el principio', () => {
  assert.equal(componer('nunca', 'he llorado en el cine'), 'Yo nunca he llorado en el cine.');
  assert.equal(componer('nunca', '  Yo nunca  me he dormido en una junta. '), 'Yo nunca me he dormido en una junta.');
  assert.equal(componer('nunca', 'Yo nunca'), '');
  assert.equal(componer('probable', 'Llegue tarde a su boda'), '¿Quién es más probable que llegue tarde a su boda?');
  assert.equal(componer('probable', '¿Quien es mas probable que se ría en misa?'), '¿Quién es más probable que se ría en misa?');
  assert.equal(componer('paranoia', 'quién de aquí miente mejor'), '¿Quién de aquí miente mejor?');
  assert.equal(componer('fondo', '¿Qué te da paz?'), '¿Qué te da paz?');
  assert.equal(componer('pregunta', 'cuéntanos tu peor cita.'), 'Cuéntanos tu peor cita.');
  assert.equal(componer('reto', 'imita a tu jefe'), 'Imita a tu jefe'); assert.equal(componer('fondo', '¿?'), '');
});
test('preguntas del grupo: el mazo del juego va primero y en pareja no hay de señalar', () => {
  assert.equal(mazosDe('probable', 'amigos')[0], 'probable'); assert.deepEqual(mazosDe('verdad', 'amigos').slice(0, 2), ['pregunta', 'reto']);
  assert.ok(!mazosDe('fondo', 'pareja').some(m => m === 'probable' || m === 'paranoia')); assert.ok(usaPropias('nunca') && !usaPropias('poker'));
});

test('¿qué jugamos?: nunca propone calientes ni algo para otra cantidad', () => {
  for (const ambiente of ['tranquilo', 'fiesta', 'pareja'] as const) {
    assert.ok(PARA[ambiente].every(t => !esCaliente(t) && MODOS.some(m => m.id === t && m.juntos))); assert.equal(new Set(PARA[ambiente]).size, PARA[ambiente].length);
    for (let gente = 2; gente <= 10; gente++) { const l = sugerencias({ gente, ambiente }); assert.ok(l.length >= 5, `${ambiente} ${gente}`); assert.ok(l.every(s => minimoDe(s.tipo) <= gente && maximoDe(s.tipo) >= gente)); }
  }
});
test('¿qué jugamos?: lo recién jugado se va al final y los favoritos suben', () => {
  const l = sugerencias({ gente: 5, ambiente: 'fiesta', favoritos: ['mimica', 'nunca'], ultimos: ['nunca', 'impostor'], azar: () => 0.5 });
  assert.equal(l[0].tipo, 'mimica'); assert.equal(l[0].por, 'favorito'); assert.deepEqual(l.slice(-2).map(s => s.tipo).sort(), ['impostor', 'nunca']); assert.equal(l[1].por, 'nuevo');
  assert.ok(!sugerencias({ gente: 5, ambiente: 'fiesta', sirve: t => t !== 'mimica' }).some(s => s.tipo === 'mimica'));
});

const jug = (id: string, mas: Partial<Jugador> = {}): Jugador => ({ id, nombre: id, puntos: 9, cartas: 0, pendientes: 0, cumplidas: 0, escudo: false, creador: false, activo: true, aceptaPicantes: false, sinAlcohol: false, cara: null, gesto: null, bando: null, ...mas });
test('noche: suma todos los juegos y desempata con los ganados', () => {
  const t = tablaNoche([jug('a'), jug('b'), jug('c'), jug('d', { activo: false })], { juegos: [{ tipo: 'nunca', puntos: { a: 3, b: 2, c: 1 } }, { tipo: 'tres', puntos: { a: 1, b: 2, c: 3, d: 3 } }, { tipo: 'bomba', puntos: { c: 1, b: 1 } }] });
  assert.deepEqual(t.map(j => [j.id, j.puntos, j.cumplidas, j.lugar]), [['c', 5, 1, 1], ['b', 5, 0, 2], ['a', 4, 1, 3]]);
});
test('noche: se salta los juegos que no quedan con la gente', () => {
  const noche = { num: 1, fin: false, pausa: false, juegos: [], lista: ['impostor', 'nunca'] as ('impostor' | 'nunca')[] };
  assert.equal(siguienteDe({ noche, jugadores: [jug('a'), jug('b')] }), 'nunca'); assert.equal(siguienteDe({ noche, jugadores: [jug('a'), jug('b'), jug('c')] }), 'impostor');
  assert.equal(siguienteDe({ noche: { ...noche, lista: [] }, jugadores: [jug('a'), jug('b')] }), null); assert.ok(ESPERA_SIGUIENTE >= 15);
});
test('caras: 20 distintas y 6 reacciones, todas con dibujo', () => {
  assert.equal(CARAS.length, 20); assert.equal(GESTOS.length, 6); assert.equal(new Set(CARAS.map(c => c.t)).size, 20);
  for (const c of [...CARAS, ...GESTOS]) assert.ok(c.d.length && c.d.every(p => /^M/.test(p.d) && !/NaN|undefined/.test(p.d)), c.t);
  assert.equal(cara(23), CARAS[3]); assert.equal(cara(-1).t, CARAS[19].t);
});

test('premios: uno para cada quien, sin repetir, y cada quien el que más se ganó', () => {
  const ids = ['a', 'b', 'c', 'd'], j = ids.map(id => jug(id)), h = { a: { confeso: 9, votado: 3 }, b: { confeso: 4, engano: 3, gano: 2 }, c: { votado: 7, bomba: 1 }, d: {} };
  const p = premiosDe(j, h); assert.deepEqual(p.map(x => x.id), ids); assert.equal(new Set(p.map(x => x.t)).size, 4);
  assert.deepEqual(p.slice(0, 3).map(x => x.t), ['Libro abierto', 'Cara de póker', 'En boca de todos']); assert.equal(p[0].d, 'Confesó 9 cosas en Yo nunca.'); assert.deepEqual(premiosDe(j, h), p, 'en todos los celulares salen los mismos');
  const diez = 'abcdefghij'.split('').map(id => jug(id)); for (const x of [null, {}, Object.fromEntries(diez.map(q => [q.id, { confeso: 5, gano: 1 }]))]) { const r = premiosDe(diez, x); assert.equal(r.length, 10); assert.equal(new Set(r.map(q => q.t)).size, 10); assert.ok(r.every(q => q.t && q.d)); }
  assert.equal(premiosDe([jug('a'), jug('b', { activo: false })], h).length, 1);
});
