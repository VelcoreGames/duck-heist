import { test } from 'node:test';
import { valorDe } from '../src/naipes.ts';
import assert from 'node:assert/strict';
import { curva, moverGrano, subiendo, viajes, type Grano } from '../src/movimientos.ts';
import type { Ultima } from '../src/tipos.ts';

const mesa = (mas: Partial<Ultima> = {}): Ultima => ({
  mano: 1, de: 3, fase: 'jugar', paso: 1, turno: 'a', sentido: 1, color: 0, mesa: [12], monton: 60, orden: ['a', 'b', 'c'], voy: true,
  cuantas: { a: 3, b: 3, c: 3 }, mias: [2, 4, 30], robada: null, tomo: false, callado: null, cachar: '', saltar: '', ultimo: null,
  gano: null, debe: null, prenda: null, quedan: {}, puntos: {}, pila: 0, fuera: [], ...mas,
});

test('última carta: al empezar una mano se reparten las mías', () => {
  assert.deepEqual(viajes(null, mesa()), { reparte: true, puso: null, tomaron: [], mias: [2, 4, 30], cambian: [], grita: null });
  assert.equal(viajes(mesa(), mesa({ mano: 2 })).reparte, true);
});

test('última carta: si no pasó nada, nada se mueve', () => {
  assert.deepEqual(viajes(mesa(), mesa({ paso: 2 })), { reparte: false, puso: null, tomaron: [], mias: [], cambian: [], grita: null });
});

test('última carta: la carta sale de quien la puso', () => {
  const u = mesa({ paso: 2, mesa: [12, 8], cuantas: { a: 3, b: 2, c: 3 }, ultimo: { quien: 'b', que: 'jugo', naipe: 8 } });
  assert.deepEqual(viajes(mesa(), u).puso, { quien: 'b', naipe: 8 });
  assert.equal(viajes(mesa(), u).grita, null, 'un número no hace alboroto');
});

test('última carta: dos cartas iguales seguidas también son una jugada', () => {
  // Hay dos de cada número: 12 y 13 son el mismo 7 de Corazón.
  assert.deepEqual(viajes(mesa(), mesa({ paso: 2, mesa: [12, 13], ultimo: { quien: 'c', que: 'jugo', naipe: 13 } })).puso, { quien: 'c', naipe: 13 });
});

test('última carta: si se me pasó una jugada, se ve la carta aunque no sepa de quién', () => {
  // Entre una pregunta y otra, b puso y c ya tomó: lo último que se sabe es de c.
  const u = mesa({ paso: 3, mesa: [12, 8], cuantas: { a: 3, b: 2, c: 4 }, ultimo: { quien: 'c', que: 'tomo', n: 1 } });
  const v = viajes(mesa(), u);
  assert.deepEqual(v.puso, { quien: null, naipe: 8 });
  assert.deepEqual(v.tomaron, [{ quien: 'c', n: 1 }]);
});

test('última carta: salta, voltea, cambia color y los que hacen tomar le gritan a quien le tocó', () => {
  const con = (naipe: number, a: string | null, n?: number, cuantas = { a: 3, b: 3, c: 3 }) => viajes(mesa(), mesa({ paso: 2, mesa: [12, naipe], cuantas, ultimo: { quien: 'a', que: 'jugo', naipe, a, n } }));
  assert.deepEqual(con(18, 'b').grita, { quien: 'b', que: 'salta' });
  assert.deepEqual(con(20, null).grita, { quien: null, que: 'voltea' });
  assert.deepEqual(con(22, 'b', 2, { a: 2, b: 5, c: 3 }), { reparte: false, puso: { quien: 'a', naipe: 22 }, tomaron: [{ quien: 'b', n: 2 }], mias: [], cambian: [], grita: { quien: 'b', que: 'toma', n: 2 } });
  assert.deepEqual(con(96, null).grita, { quien: null, que: 'color' });
  assert.deepEqual(con(100, 'c', 3, { a: 2, b: 3, c: 6 }).grita, { quien: 'c', que: 'debes', n: 3 });
});

test('sin piedad: las manos que cambian vuelan de quien a quien, y se grita quién tomó o quién salió', () => {
  const con = (naipe: number, a: string | null, mas = {}) => viajes(mesa(), mesa({ paso: 2, mesa: [12, naipe], cuantas: { a: 2, b: 5, c: 3 }, ultimo: { quien: 'a', que: 'jugo', naipe, a }, ...mas })), siete = 12, u = mesa();
  assert.equal(valorDe(siete), 7);
  assert.deepEqual([con(siete, 'b').cambian, con(siete, 'b').tomaron, con(siete, 'b').grita], [[['a', 'b'], ['b', 'a']], [], { quien: 'b', que: 'cambio' }]);
  assert.deepEqual(con(siete, null).cambian, [], 'en Última carta el 7 es un número más');
  assert.deepEqual(viajes(u, mesa({ paso: 2, ultimo: { quien: 'b', que: 'pila', n: 10 } })).grita, { quien: 'b', que: 'toma', n: 10 });
  assert.deepEqual(viajes(u, mesa({ paso: 2, ultimo: { quien: 'b', que: 'pila', n: 10, fuera: 'b' } })).grita, { quien: 'b', que: 'fuera' });
});

test('última carta: cantar y cachar', () => {
  assert.deepEqual(viajes(mesa(), mesa({ paso: 2, ultimo: { quien: 'b', que: 'canto' } })).grita, { quien: 'b', que: 'canto' });
  assert.deepEqual(viajes(mesa(), mesa({ paso: 2, cuantas: { a: 3, b: 5, c: 3 }, ultimo: { quien: 'a', que: 'cacho', a: 'b', n: 2 } })).grita, { quien: 'b', que: 'cacho', n: 2 });
});

test('última carta: lo que tomé son las que no tenía', () => {
  const v = viajes(mesa(), mesa({ paso: 2, mias: [2, 4, 30, 50, 70], cuantas: { a: 5, b: 3, c: 3 }, ultimo: { quien: 'b', que: 'jugo', naipe: 22, a: 'a', n: 2 } }));
  assert.deepEqual(v.mias, [50, 70]);
});

test('última carta: al terminar la mano ya no vuela nada', () => {
  assert.deepEqual(viajes(mesa(), mesa({ paso: 2, fase: 'resultado', mesa: [12, 8] })), { reparte: false, puso: null, tomaron: [], mias: [], cambian: [], grita: null });
});

test('una carta que vuela sale de un lugar, sube y llega justo al otro', () => {
  const c = curva({ x: 0, y: 100, e: 1 }, { x: 200, y: 100, e: 0.5 }, 80, 10);
  assert.equal(c.length, 11);
  assert.deepEqual(c[0], { x: 0, y: 100, e: 1 }); assert.deepEqual(c[10], { x: 200, y: 100, e: 0.5 });
  const alto = Math.min(...c.map(p => p.y)); assert.ok(alto < 40 && alto >= 19, `subió hasta ${alto}`);
  for (let i = 1; i < c.length; i++) assert.ok(c[i].x > c[i - 1].x, 'nunca se regresa');
});

test('los puntos se cuentan del que tenía al que tiene, sin pasarse', () => {
  assert.equal(subiendo(3, 9, 0), 3); assert.equal(subiendo(3, 9, 1), 9); assert.equal(subiendo(3, 9, 2), 9); assert.equal(subiendo(9, 3, 1), 3);
  let antes = 0; for (let t = 0; t <= 1; t += 0.05) { const v = subiendo(0, 40, t); assert.ok(v >= antes && v <= 40 && Number.isInteger(v)); antes = v; }
});

test('un papelito cae, se frena y se acaba', () => {
  const g: Grano = { x: 0, y: 0, vx: 100, vy: -200, g: 900, roce: 1, giro: 0, vgiro: 2, vuelta: 0, vvuelta: 3, tam: 10, crece: 0, color: '#fff', forma: 'papel', edad: 0, dura: 1 };
  let vivo = true, arriba = 0, pasos = 0;
  while (vivo && pasos < 1000) { vivo = moverGrano(g, 1 / 60); arriba = Math.min(arriba, g.y); pasos++; }
  assert.ok(pasos >= 60 && pasos <= 62, `duró ${pasos} cuadros`); assert.ok(arriba < -15 && g.y > 0); assert.ok(g.vx < 100 && g.vx > 0);
  // El que sale con retraso espera quieto.
  const tarde: Grano = { ...g, x: 5, y: 5, edad: -0.5 }; moverGrano(tarde, 0.1); assert.deepEqual([tarde.x, tarde.y], [5, 5]);
});
