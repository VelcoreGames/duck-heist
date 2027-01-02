// Modo tragos: a quién le toca según cómo quedó cada juego.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { retoDe, tragoDeJugada, tragosDe } from '../src/tragos.ts';
import { M } from '../src/textosNuevos.ts';
import { MODOS, esCaliente, esJuntos } from '../src/textos.ts';
import type { Asiento, Estado, Jugada, Jugador, JuegoMesa, Mesa, Ronda, Sala, Ultima } from '../src/tipos.ts';

const jugador = (id: string, sinAlcohol = false): Jugador => ({ id, nombre: id, puntos: 0, cumplidas: 0, cartas: 0, pendientes: 0, escudo: false, creador: false, activo: true, aceptaPicantes: false, sinAlcohol, cara: null, gesto: null, bando: null });
const sala: Sala = { id: 's', codigo: 'TACO7', nombre: null, modo: 'amigos', tipo: 'nunca', duracion: 'noche', estado: 'jugando', picantes: false, nivel: 0, tragos: true, familiar: false, equipos: false, ayuda: false, largo: 0, cuantas: null, empezada: null, termina: null, soyCreador: true, revancha: null, meta: null, turno: null, saltar: null };
const e = (mas: Partial<Estado>, sin: string[] = []) => ({ sala, jugadores: ['a', 'b', 'c'].map(x => jugador(x, sin.includes(x))), ...mas });
const ronda = (juego: Ronda['juego'], mas: Partial<Ronda>): Ronda => ({ num: 1, juego, fase: 'resultado', clave: 'resultado', va: 1, de: 12, carta: 501, grupo: null, propia: null, van: ['a', 'b', 'c'], voy: true, soyImpostor: false, quien: null, empieza: null, saltar: null, faltan: [], mia: null, jugue: null, mano: null, opciones: null, respuestas: [], puntos: {}, desde: '', cartas: null, dato: null, pista: null, mas: null, ...mas });
const dijo = (fase: Ronda['fase'], v: Record<string, string>) => Object.entries(v).map(([jugador, valor]) => ({ jugador, fase, valor }));
const asiento = (id: string, mas: Partial<Asiento> = {}): Asiento => ({ id, juega: true, fichas: 9, fiado: 0, apuesta: 0, ronda: 0, n: 0, listo: false, estado: null, gana: null, jugada: null, cartas: [], ...mas });
const mesa = (juego: JuegoMesa, mas: Partial<Mesa> = {}): Mesa => ({ juego, mano: 1, de: 3, fase: 'resultado', paso: 3, turno: null, desde: '', saltar: '', faltan: [], dato: {}, ultimo: null, monton: 0, mesa: [], gano: null, debe: null, prenda: null, puntos: {}, tengo: null, asientos: ['a', 'b', 'c'].map(x => asiento(x)), ...mas });
const cuentas = (x: Partial<Estado>) => { const t = tragosDe(e(x)); return t && Object.fromEntries(t.toman.flatMap(y => y.ids.map(id => [id, y.n]))); };

test('apagado no reparte nada, y a media ronda tampoco', () => {
  const r = ronda('nunca', { respuestas: dijo('responder', { a: 'si' }) });
  assert.equal(tragosDe({ ...e({ ronda: r }), sala: { ...sala, tragos: false } }), null); assert.equal(tragosDe(e({ ronda: { ...r, fase: 'responder' } })), null); assert.deepEqual(cuentas({ ronda: r }), { a: 1 });
});
test('en los de preguntas le toca a quien pierde', () => {
  const de = (j: Ronda['juego'], mas: Partial<Ronda>) => cuentas({ ronda: ronda(j, mas) });
  assert.deepEqual(de('probable', { respuestas: dijo('responder', { a: 'b', b: 'b', c: 'a' }) }), { b: 1 }); assert.deepEqual(de('probable', { respuestas: dijo('responder', { a: 'b', b: 'a', c: 'c' }) }), {});
  assert.deepEqual(de('conoces', { quien: 'a', respuestas: dijo('responder', { a: '1', b: '1', c: '2' }), puntos: { b: 1 } }), { c: 1 });
  assert.deepEqual(de('impostor', { quien: 'a', puntos: { b: 1, c: 1 } }), { a: 2 }); assert.deepEqual(de('impostor', { quien: 'a', puntos: { a: 3 } }), { b: 1, c: 1 });
  assert.deepEqual(de('cuento', { quien: 'a', pista: 'no', respuestas: dijo('responder', { b: 'si', c: 'no' }) }), { b: 1 }); assert.deepEqual(de('cuento', { quien: 'a', pista: 'si', respuestas: dijo('responder', { b: 'si', c: 'si' }) }), { a: 1 });
  assert.deepEqual(de('bomba', { quien: 'a', respuestas: dijo('jugar', { a: 'c' }) }), { c: 2 }); assert.deepEqual(de('mimica', { quien: 'a', respuestas: dijo('jugar', { a: 'b,,b' }) }), { c: 1 }); assert.deepEqual(de('mimica', { quien: 'a', respuestas: dijo('jugar', { a: ',,' }) }), { a: 2 });
  assert.deepEqual(de('paranoia', { quien: 'a', mas: { nombro: 'b', salio: true } }), { a: 1 }); assert.deepEqual(de('paranoia', { quien: 'a', mas: { nombro: 'b', salio: false } }), { b: 1 });
  assert.deepEqual(de('piensen', { puntos: { a: 1, b: 1, c: -1 } }), { c: 2 }); assert.deepEqual(de('tres', { quien: 'b' }), { b: 1 }); assert.deepEqual(de('tres', { quien: 'b', puntos: { b: 1 } }), {});
  assert.deepEqual(de('lobo', { mas: { gana: 'pueblo', papeles: { a: 'lobo', b: 'pueblo', c: 'bruja' } } }), { a: 1 }); assert.equal(de('fondo', {}), null); assert.deepEqual(de('fondo', { num: 3 }), { a: 1, b: 1, c: 1 });
});
test('en las mesas también', () => {
  const de = (j: JuegoMesa, mas: Partial<Mesa>) => cuentas({ mesa: mesa(j, mas) });
  assert.deepEqual(de('poker', { asientos: [asiento('a', { gana: -5 }), asiento('b', { gana: 5 }), asiento('c')] }), { a: 1 }); assert.deepEqual(de('burro', { debe: 'b' }), { b: 2 }); assert.deepEqual(de('presidente', { dato: { salieron: ['c', 'a', 'b'] } }), { b: 2 });
  assert.deepEqual(de('pirinola', { asientos: [asiento('a', { fichas: 0 }), asiento('b', { fichas: 12 }), asiento('c', { fichas: 3 })] }), { a: 1 }); assert.deepEqual(de('pirinola', {}), {}); assert.deepEqual(de('papelitos', { dato: { equipos: [['a', 'b'], ['c']], puntos: [2, 5] } }), { a: 1, b: 1 });
  assert.equal(de('dudo', { fase: 'jugar' }), null); assert.deepEqual(de('dudo', { fase: 'jugar', dato: { abierto: { n: 3, cara: 4, quien: 'a', dudo: 'b', hubo: 1, pierde: 'a', dados: {} } } }), { a: 1 });
  assert.equal(de('piramide', {}), null, 'los castigos se toman durante el juego'); assert.deepEqual(de('rey', { fase: 'jugar', ultimo: { que: 'perdio', a: 'c' } }), { c: 1 });
  const u = { mano: 1, de: 3, fase: 'resultado', orden: ['a', 'b', 'c'], gano: 'a', debe: 'c' } as unknown as Ultima; assert.deepEqual(cuentas({ ultima: u }), { b: 1, c: 2 });
});
test('quien no toma cumple un reto, y el mismo sale en todas las pantallas', () => {
  const x = e({ ronda: ronda('nunca', { respuestas: dijo('responder', { a: 'si', b: 'si' }) }) }, ['b']), t = tragosDe(x)!;
  assert.deepEqual([t.toman.map(y => y.ids), t.retos.map(y => y.id)], [[['a']], ['b']]); assert.ok(M.retos.includes(t.retos[0].reto) && M.retos.includes(t.toman[0].reto)); assert.deepEqual(tragosDe(x), t);
  assert.ok(new Set(Array.from({ length: 60 }, (_, i) => retoDe('s', i))).size > 8, 'no sale siempre el mismo');
});
test('cada cinco rondas y al acabar cada mesa hay agua', () => {
  assert.equal(tragosDe(e({ ronda: ronda('nunca', { num: 5 }) }))!.agua, true); assert.equal(tragosDe(e({ ronda: ronda('nunca', { num: 4 }) }))!.agua, false);
  assert.equal(tragosDe(e({ mesa: mesa('piramide', { mano: 3 }) }))!.agua, true); assert.equal(tragosDe(e({ mesa: mesa('piramide', { mano: 3, fase: 'jugar' }) })), null);
});
test('con las calientes nunca sale nada', () => { for (const m of MODOS.filter(x => esCaliente(x.id) && esJuntos(x.id))) assert.equal(tragosDe(e({ ronda: ronda(m.id as Ronda['juego'], { mas: { coinciden: 2 } }) })), null, m.id); });
test('en los que se lanzan cartas le toca a quien no cumplió', () => {
  const g = { id: 'g', de: 'a', para: 'b', estado: 'no_cumplida' } as Jugada, x = { ...e({}), yo: { id: 'b' } as Estado['yo'] };
  assert.equal(tragoDeJugada(g, x), ' Te tocan 1 trago.'.replace('tocan', 'toca')); assert.equal(tragoDeJugada({ ...g, estado: 'cumplida' }, x), ''); assert.match(tragoDeJugada(g, { ...x, ...e({}, ['b']) }), /^ Te toca: /);
});
