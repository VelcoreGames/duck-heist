// Los juegos de la 1.7 del lado del celular: lo que se lee al revelar, los dibujos, las cartas y los cierres.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esJuego, hacenJuego, rango, acomodar } from '../src/baraja.ts';
import { cierre } from '../src/mesas.ts';
import { aTexto, aTrazos, curva, NUEVOS, resultadoNuevo, TOPE_DIBUJO, vaConLetra } from '../src/rondasNuevas.ts';
import { deMesa, deResultado } from '../src/sonidosDe.ts';
import { ICONO } from '../src/dibujos/index.ts';
import { esCaliente, maximoDe, minimoDe, MODOS } from '../src/textos.ts';
import { COMO_NUEVOS, REGLAS_NUEVAS } from '../src/textosNuevos.ts';
import { COMO_MESAS, castigos, cronicaNueva, iguales, MESAS_NUEVAS, REGLAS_MESAS } from '../src/textosMesas.ts';
import type { Asiento, Jugador, Mas, Mesa, JuegoMesa, Ronda, UltimoMesa } from '../src/tipos.ts';

const jugadores = ['a', 'b', 'c'].map((id): Jugador => ({ id, nombre: id.toUpperCase(), puntos: 0, cumplidas: 0, cartas: 0, pendientes: 0, escudo: false, creador: false, activo: true, aceptaPicantes: false, sinAlcohol: false, cara: 3, gesto: { n: 1, en: "2027-01-01T00:00:00Z" }, bando: 0 }));
const ronda = (juego: Ronda['juego'], mas: Partial<Ronda>): Ronda => ({ num: 1, juego, fase: 'resultado', clave: 'resultado', va: 1, de: 12, carta: 501, grupo: null, propia: null, van: ['a', 'b', 'c'], voy: true, soyImpostor: false, quien: null, empieza: null, saltar: null, faltan: [], mia: null, jugue: null, mano: null, opciones: null, respuestas: [], puntos: {}, desde: '', cartas: null, dato: null, pista: null, mas: null, ...mas });
const ver = (r: Ronda, yo = 'a') => resultadoNuevo({ jugadores, yo: { id: yo, nombre: yo.toUpperCase(), puntos: 0, aceptaPicantes: false, nivel: 1, sinAlcohol: false, escudoHasta: null, proximaCarta: null } }, r);
const asiento = (id: string, mas: Partial<Asiento> = {}): Asiento => ({ id, juega: true, fichas: 9, fiado: 0, apuesta: 0, ronda: 0, n: 0, listo: false, estado: null, gana: null, jugada: null, cartas: [], ...mas });
const mesa = (juego: JuegoMesa, mas: Partial<Mesa> = {}): Mesa => ({ juego, mano: 1, de: 1, fase: 'jugar', paso: 3, turno: null, desde: '', saltar: '', faltan: [], dato: {}, ultimo: null, monton: 0, mesa: [], gano: null, debe: null, prenda: null, puntos: {}, tengo: null, asientos: ['a', 'b', 'c'].map(x => asiento(x)), ...mas });
const tu = (id: string | null) => (id === 'a' ? 'tú' : (id ?? '').toUpperCase());

test('los 18 modos nuevos tienen dibujo, explicación, reglas y cuánta gente cabe', () => {
  for (const j of [...NUEVOS, ...MESAS_NUEVAS]) {
    const m = MODOS.find(x => x.id === j); assert.ok(m, j); assert.ok(ICONO[j].length > 300, `${j} tiene icono`);
    assert.ok(({ ...COMO_NUEVOS, ...COMO_MESAS } as Record<string, string>)[j].length > 20, j); assert.ok(({ ...REGLAS_NUEVAS, ...REGLAS_MESAS } as Record<string, string[]>)[j].length > 2, j);
  }
  assert.deepEqual(MODOS.map(m => m.id).filter(esCaliente).sort(), ['antojos', 'ardientes', 'caliente']);
  assert.deepEqual([minimoDe('lobo'), minimoDe('papelitos'), minimoDe('piramide'), minimoDe('dudo')], [5, 4, 3, 2]); assert.deepEqual([maximoDe('telepatia'), maximoDe('conquian'), maximoDe('memorama'), maximoDe('rummy'), maximoDe('lobo')], [2, 3, 4, 8, 10]);
});

test('¡Basta!: la letra no distingue acentos ni mayúsculas', () => {
  assert.ok(vaConLetra(' árbol', 'A')); assert.ok(vaConLetra('Ñandú', 'N')); assert.ok(!vaConLetra('perro', 'B')); assert.ok(!vaConLetra('', 'B'));
  const p = (vale: number) => [{ t: 'Beto', vale }, { t: '', vale: 0 }];
  const r = ver(ronda('basta', { mas: { hojas: [{ jugador: 'a', palabras: p(5) }, { jugador: 'b', palabras: p(10) }], tachas: {}, mias: [] } as Partial<Mas> }));
  assert.deepEqual(r.filas.map(f => [f.id, f.n, f.marca]), [['b', 10, true], ['a', 5, false]]); assert.match(r.titulo, /B/);
});

test('dibujos: un trazo va y regresa igual, y lo que no sirve se ignora', () => {
  const t = [[1, 2, 30, 40, 50, 60], [7, 8]]; assert.equal(aTexto(t), '1,2,30,40,50,60;7,8,7,8'); assert.deepEqual(aTrazos(aTexto(t)), [[1, 2, 30, 40, 50, 60], [7, 8, 7, 8]]);
  assert.deepEqual(aTrazos(null), []); assert.deepEqual(aTrazos('x,y,z,w'), []); assert.match(curva([1, 2, 30, 40, 50, 60]), /^M1 2Q30 40/); assert.ok(TOPE_DIBUJO < 16000);
});

test('al revelar se entiende qué pasó en cada juego', () => {
  const todo = [
    ver(ronda('paranoia', { quien: 'b', mas: { nombro: 'a', moneda: 'sol', salio: true } })), ver(ronda('paranoia', { quien: 'b', mas: { nombro: 'c', moneda: 'sol', salio: false } })),
    ver(ronda('telepatia', { mas: { grupos: [{ t: 'Mar', de: ['a', 'b'] }], iguales: true } })), ver(ronda('piensen', { puntos: { a: 1, b: 1, c: -1 }, mas: { grupos: [{ t: 'Taco', de: ['a', 'b'] }, { t: 'Pan', de: ['c'] }] } })),
    ver(ronda('tres', { quien: 'b', puntos: { b: 1 }, respuestas: [{ jugador: 'a', fase: 'votar', valor: 'si' }] })), ver(ronda('antojos', { mas: { coinciden: 0 } })), ver(ronda('antojos', { mas: { coinciden: 2 } })),
    ver(ronda('dibujado', { puntos: { a: 2, b: 0 } })), ver(ronda('lobo', { mas: { gana: 'lobo', papeles: { a: 'lobo', b: 'pueblo', c: 'vidente' }, vivos: ['a', 'b'] } })),
  ];
  for (const r of todo) assert.ok(r.titulo && !/undefined|null|\btú tú\b/.test(JSON.stringify(r)), JSON.stringify(r));
  const lobo = todo.at(-1)!; assert.deepEqual(lobo.filas.map(f => [f.id, f.marca]), [['a', true], ['b', false], ['c', false]]);
  // En Antojos no se dice quién no quiso.
  assert.deepEqual(todo[5].filas, []); assert.ok(!/\b[ABC]\b/.test(todo[5].titulo + todo[5].sub));
  assert.equal(deResultado(ronda('antojos', { mas: { coinciden: 0 } }), 'a'), null); assert.equal(deResultado(ronda('telepatia', { puntos: {} }), 'a'), 'mal');
});

test('presidente: el dos es la más alta y el tres la más baja', () => {
  assert.ok(rango(0) > rango(12) && rango(12) > rango(11) && rango(1) === 0); assert.deepEqual(acomodar('presidente', [0, 1, 12, 14]), [1, 14, 12, 0]);
});

test('conquián: qué es juego y cuáles me sirven con la que salió', () => {
  // Oros van del 0 al 9 y luego copas del 10 al 19: 6 y 10 son siete y as.
  assert.ok(esJuego([0, 10, 20])); assert.ok(esJuego([3, 4, 5])); assert.ok(esJuego([6, 7, 8])); assert.ok(!esJuego([9, 10, 11])); assert.ok(!esJuego([3, 4])); assert.ok(!esJuego([3, 4, 6]));
  assert.deepEqual(hacenJuego(5, [3, 4, 15, 30]).sort(), [3, 4]); assert.deepEqual(hacenJuego(5, [15, 25, 9]).sort(), [15, 25]); assert.deepEqual(hacenJuego(5, [4, 15, 30]), []);
  assert.deepEqual(hacenJuego(6, [2, 7], [[3, 4, 5]]).sort(), [2, 7], 'se le agrega a lo que ya bajé'); assert.deepEqual(hacenJuego(10, [9, 8]), [], 'no se brinca de palo');
});

test('cierre de las mesas nuevas', () => {
  const fin = (j: JuegoMesa, mas: Partial<Mesa>, tragos = false) => cierre(mesa(j, { fase: 'resultado', ...mas }), 'a', tu, tragos);
  let r = fin('piramide', { gano: 'b', asientos: [asiento('a', { ronda: 6 }), asiento('b', { ronda: 1 })] }, true); assert.match(r.titulo, /B/); assert.deepEqual(r.filas.map(f => [f.id, f.detalle]), [['b', '1 trago'], ['a', '6 tragos']]);
  r = fin('piramide', { gano: 'b', asientos: [asiento('a', { ronda: 1 }), asiento('b', { ronda: 1 }), asiento('c', { ronda: 4 })] }); assert.equal(r.titulo, 'Empate: tú y B'); assert.deepEqual(r.filas.map(f => f.marca), [true, true, false]);
  r = fin('dudo', { gano: 'c', dato: { salieron: ['a', 'b'] }, asientos: [asiento('a'), asiento('b'), asiento('c', { n: 2 })] }); assert.deepEqual(r.filas.map(f => f.id), ['c', 'b', 'a']);
  r = fin('presidente', { gano: 'a', dato: { salieron: ['a', 'c', 'b'] } }); assert.deepEqual(r.filas.map(f => f.id), ['a', 'c', 'b']);
  r = fin('papelitos', { mano: 1, de: 3, dato: { equipos: [['a', 'b'], ['c']], puntos: [4, 6] } }); assert.deepEqual(r.filas, []); assert.match(r.sub, /4.*6/);
  r = fin('papelitos', { mano: 3, de: 3, dato: { equipos: [['a', 'b'], ['c']], puntos: [4, 6] } }); assert.deepEqual(r.filas.map(f => [f.id, f.marca]), [['c', true], ['a', false], ['b', false]]);
  for (const j of MESAS_NUEVAS) for (const gano of ['a', 'b', null]) assert.ok(!/undefined|null|NaN/.test(JSON.stringify(fin(j, { gano, dato: { salieron: ['a', 'b', 'c'], puntos: [1, 1], equipos: [['a'], ['b', 'c']] }, mano: 3, de: 3 }))), `${j} ${gano}`);
  assert.deepEqual([castigos(1, false), castigos(3, false), castigos(3, true)], ['1 castigo', '3 castigos', '3 tragos']); assert.notEqual(iguales(1, 5), iguales(2, 5));
});

test('lo último que pasó se lee completo en cada mesa', () => {
  const pasos: [JuegoMesa, UltimoMesa][] = [
    ['piramide', { que: 'volteo', quien: 'b', naipe: 4 }], ['piramide', { que: 'dio', quien: 'b', a: 'a', n: 2 }], ['piramide', { que: 'si', quien: 'a', a: 'b', n: 2 }], ['piramide', { que: 'duda', quien: 'b', a: 'a' }], ['piramide', { que: 'verdad', quien: 'b', a: 'a', naipe: 4, n: 4 }], ['piramide', { que: 'mentira', quien: 'b', a: 'a', naipe: 4, n: 4 }],
    ['autobus', { que: 'destapo', n: 2 }], ['autobus', { que: 'subio', quien: 'a' }], ['autobus', { que: 'bus', quien: 'b', dijo_: 'mayor', naipe: 4, era: false }], ['pirinola', { que: 'giro', quien: 'a', carta: 2, n: 4 }],
    ['presidente', { que: 'tiro', quien: 'b', cartas: [3, 16], salio: true }], ['presidente', { que: 'pasar', quien: 'a' }], ['dudo', { que: 'pujo', quien: 'b', n: 3, carta: 4 }], ['dudo', { que: 'dudo', quien: 'a', a: 'b', n: 2 }],
    ['conquian', { que: 'tiro', quien: 'b', naipe: 4 }], ['conquian', { que: 'pasar', quien: 'a' }], ['conquian', { que: 'muerta', naipe: 4 }], ['conquian', { que: 'bajo', quien: 'a', naipe: 4, cartas: [2, 3, 4] }],
    ['conquian', { que: 'destapo', quien: 'a', naipe: 4 }], ['rummy', { que: 'robo', quien: 'b' }], ['rummy', { que: 'levanto', quien: 'b', n: 3, cartas: [3, 4, 5] }], ['rummy', { que: 'levanto', quien: 'a', n: 1, cartas: [3] }], ['rummy', { que: 'bajo', quien: 'a', n: 15, cartas: [3, 4, 5], carta: 0 }], ['rummy', { que: 'pego', quien: 'b', n: 5, cartas: [3], carta: 0 }], ['rummy', { que: 'pego', quien: 'b', n: 10, cartas: [3, 4], carta: 0 }], ['rummy', { que: 'tiro', quien: 'b', naipe: 77 }],
    ['memorama', { que: 'par', quien: 'a', naipe: 12, a: 'b' }], ['memorama', { que: 'fallo', quien: 'b', naipe: 12 }], ['papelitos', { que: 'leyo', quien: 'a', n: 3, papeles: ['uno', 'dos', 'tres'] }],
  ];
  for (const [j, x] of pasos) for (const yo of ['a', 'c']) {
    const t = cronicaNueva(j as never, x, yo, id => (id ?? '').toUpperCase(), false); assert.ok(!/undefined|null|NaN/.test(t), `${j} ${x.que}: ${t}`);
    assert.ok(Array.isArray(deMesa(mesa(j, { paso: 3 }), mesa(j, { paso: 4, ultimo: x, dato: { va: 2 } }), yo)), `${j} ${x.que}`);
  }
});
