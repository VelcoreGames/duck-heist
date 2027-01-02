// Los colores de la gente: quién se queda con cuál.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLORES, repartirColores } from '../src/colores.ts';

const de = (...l: (number | null)[]) => repartirColores(l.map(color => ({ color }))), nombre = (i: number) => COLORES[i].t;

test('sin escoger, a cada lugar le toca el suyo y nunca se repiten', () => {
  assert.deepEqual(de(...Array(10).fill(null)).slice(0, 10), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  for (let v = 0; v < 400; v++) { const l = Array.from({ length: 2 + (v % 9) }, () => (Math.random() < 0.3 ? null : Math.floor(Math.random() * 12))), van = de(...l); assert.equal(new Set(van).size, 12, l.join()); }
});
test('si dos quieren el mismo, se lo queda quien entró primero y a la otra persona le toca uno parecido', () => {
  const van = de(8, 8, null); assert.equal(nombre(van[0]), 'Rojo'); assert.equal(nombre(van[1]), 'Naranja'); assert.equal(de(2, 5, 2)[2] === 2 || de(2, 5, 2)[2] === 5, false);
  for (let c = 0; c < 12; c++) { const [a, b] = de(c, c); assert.equal(a, c); assert.notEqual(b, c); }
});
test('quien sí escogió va antes que el lugar de quien no, y quien ya se fue no le quita el color a nadie', () => {
  const van = de(null, 0); assert.equal(van[1], 0); assert.notEqual(van[0], 0);
  const l = repartirColores([{ color: 3, activo: false }, { color: 3 }]); assert.equal(l[1], 3); assert.notEqual(l[0], 3);
});
test('un color que no existe no rompe nada', () => { assert.equal(de(99, -1)[0], 0); });
