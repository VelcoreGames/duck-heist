// Los juegos de baraja del lado del celular: cartas, cuentas, lo que se lee al cerrar y lo que suena.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { acomodar, cantadas, carrera, cifra, cobraria, conFichas, cuanto, letraInglesa, linea, LINEAS, manoDePoker, nombreEspanol, nombreIngles, tantos, vale } from '../src/baraja.ts';
import { cierre, ganaron, quedaron, sinFichas } from '../src/mesas.ts';
import { deMesa, sonidosDe } from '../src/sonidosDe.ts';
import { ESPANOLES } from '../src/dibujos/baraja.ts';
import { DIBUJOS } from '../src/dibujos/index.ts';
import { GRUPOS, MODOS } from '../src/textos.ts';
import { B, REGLAS_BARAJA, cronicaMesa } from '../src/textosBaraja.ts';
import type { Asiento, Estado, JuegoMesa, Mesa } from '../src/tipos.ts';

const JUEGOS: JuegoMesa[] = ['veintiuna', 'siete', 'poker', 'mayor', 'caballos', 'mentirosa', 'burro', 'loteria', 'rey'];
const asiento = (id: string, mas: Partial<Asiento> = {}): Asiento => ({ id, juega: true, fichas: 100, fiado: 0, apuesta: 0, ronda: 0, n: 0, listo: false, estado: null, gana: null, jugada: null, cartas: [], ...mas });
const mesa = (juego: JuegoMesa, mas: Partial<Mesa> = {}): Mesa => ({ juego, mano: 1, de: 6, fase: 'jugar', paso: 3, turno: null, desde: '', saltar: '', faltan: [], dato: {}, ultimo: null, monton: 30, mesa: [], gano: null, debe: null, prenda: null, puntos: {}, tengo: null, asientos: [asiento('a'), asiento('b')], ...mas });
const tu = (id: string | null) => (id === 'a' ? 'tú' : id ?? '');

test('baraja: nombres, números y cuánto valen', () => {
  assert.deepEqual([0, 12, 25, 26, 51, 52 + 11].map(letraInglesa), ['2', 'A', 'A', '2', 'A', 'K']);
  assert.equal(nombreIngles(12), 'As de picas'); assert.equal(nombreEspanol(17), 'Sota de copas'); assert.equal(nombreEspanol(39), 'Rey de bastos'); assert.deepEqual([0, 6, 7, 9].map(cifra), [1, 7, 10, 12]);
  assert.equal(tantos(1, 6), '1 siete'); assert.equal(tantos(3, 8), '3 caballos');
  assert.deepEqual([[12, 11], [12, 25, 7], [8, 9, 0], [12, 25, 38, 51], [-1, 8], []].map(l => vale('veintiuna', l)), [21, 21, 22, 14, 10, 0]);
  assert.deepEqual([[6, 17], [3], [7], [6, 0]].map(l => cuanto('siete', vale('siete', l))), ['7½', '4', '½', '8']);
  assert.deepEqual([0, 1, 2, 5].map(v => cobraria(5, v)), [0, 8, 10, 40]);
  assert.deepEqual(acomodar('burro', [30, 9, 1, 12]), [1, 9, 12, 30]); assert.deepEqual(acomodar('mentirosa', [30, 9, 1, 12]), [30, 1, 12, 9]);
  assert.equal(ESPANOLES.length, 4);
});

test('póker: lo que traigo se dice con palabras', () => {
  assert.deepEqual([[8, 14], [8, 9], [7, 2], [6, 13, 5], [5, 14], [4, 5], [3, 11], [2, 12, 4], [1, 14], [0, 13]].map(manoDePoker), ['Escalera real', 'Escalera de color', 'Póker de doses', 'Full de reyes y cincos', 'Color', 'Escalera al 5', 'Tercia de jotas', 'Dos pares: reinas y cuatros', 'Par de ases', 'Carta alta: rey']);
});

test('lotería: hay doce formas de ganar y las cartas salen con el reloj', () => {
  const tabla = Array.from({ length: 16 }, (_, i) => i + 100); assert.equal(LINEAS.length, 12);
  assert.deepEqual(linea(tabla, c => [100, 105, 110, 115].includes(c)), [1, 6, 11, 16]); assert.equal(linea(tabla, c => c < 103), null);
  assert.deepEqual([0, 4.9, 5, 9.5, 9999].map(s => cantadas(54, s, { cada: 4.5, antes: 5 })), [0, 0, 1, 2, 54]);
  const sql = readFileSync(new URL('../../../supabase/migrations/20270104_me_debes_una_baraja.sql', import.meta.url), 'utf8'), l = sql.slice(sql.indexOf('function private.mdu_loteria()')).match(/array\[([\d,\s]+)\]/)![1].split(',').map(Number);
  const cartas = JSON.parse(readFileSync(new URL('../src/cartas.json', import.meta.url), 'utf8')) as { num: number; nombre: string; picante?: boolean }[];
  assert.equal(new Set(l).size, 54);
  for (const n of l) { const c = cartas.find(x => x.num === n); assert.ok(c, `existe la ${n}`); assert.ok(!c.picante, `${c.nombre} no es picante`); assert.ok(DIBUJOS[n], `${c.nombre} tiene dibujo`); }
});

test('caballos: la carrera se ve igual a cualquier segundo y acaba cuando acaba', () => {
  const d = { pasos: [[0, 1], [11, 1], [12, 1], [23, 1], [34, 1], [15, -1]] as [number, 1 | -1][], primero: 0, cada: 1, antes: 2 };
  assert.deepEqual(carrera(d, 0), { van: 0, donde: [0, 0, 0, 0], lados: 0, ultima: null, acabo: false });
  assert.deepEqual(carrera(d, 4.5).donde, [1, 2, 0, 0]); assert.deepEqual(carrera(d, 7).donde, [1, 1, 1, 1]); assert.equal(carrera(d, 7).lados, 1); assert.equal(carrera(d, 7.9).acabo, false); assert.equal(carrera(d, 8).acabo, true);
});

test('cierre: se entiende quién ganó, cuánto y por qué en cada juego', () => {
  const c = (m: Mesa) => cierre(m, 'a', tu), fin = (j: JuegoMesa, mas: Partial<Mesa>) => c(mesa(j, { fase: 'resultado', ...mas }));
  let r = fin('veintiuna', { mesa: [8, 4, 7], asientos: [asiento('a', { gana: -10, apuesta: 10, cartas: [8, 9, 7], estado: 'paso' }), asiento('b', { gana: 15, cartas: [12, 11], estado: 'natural' })] });
  assert.deepEqual([r.titulo, r.filas.map(f => [f.id, f.n, f.marca])], ['Perdiste 10', [['b', '+15', true], ['a', '−10', false]]]); assert.match(r.sub, /casa se pasó con 25/);
  r = fin('poker', { dato: { muestra: true }, asientos: [asiento('a', { gana: 30, jugada: '1,14', cartas: [12, 25] }), asiento('b', { gana: -30, estado: 'fuera' })] }); assert.deepEqual([r.titulo, r.sub, r.filas[0].detalle], ['¡Ganaste 30!', 'Tú: Par de ases', 'Par de ases']);
  r = fin('caballos', { dato: { primero: 2 }, asientos: [asiento('a', { gana: 0 }), asiento('b', { gana: null })] }); assert.equal(r.titulo, 'Quedaste igual'); assert.match(r.sub, /espadas/); assert.equal(r.filas.length, 1);
  assert.equal(fin('mentirosa', { gano: 'a' }).titulo, 'Ganaste la mano'); assert.equal(fin('burro', { debe: 'a', dato: { salieron: ['b'] } }).titulo, 'Te tocó ser el burro');
  assert.equal(fin('loteria', { gano: null }).titulo, B.nadieLoteria); assert.match(fin('rey', { debe: 'b' }).titulo, /^b perdió más veces/);
  assert.deepEqual(quedaron(mesa('poker', { asientos: [asiento('a', { fichas: 20 }), asiento('b')] })).map(x => [x.id, x.n]), [['b', 100], ['a', 20]]);
});

test('sin fichas se acaba: se dice quién se quedó sin nada y quién ganó, aunque empaten', () => {
  const con = (j: JuegoMesa, n: number[], mas: Partial<Mesa> = {}) => mesa(j, { fase: 'resultado', asientos: n.map((fichas, i) => asiento('abc'[i], { fichas })), ...mas });
  assert.deepEqual(sinFichas(con('veintiuna', [0, 3, 5])), ['a', 'b']); assert.deepEqual(sinFichas(con('poker', [0, 3, 5])), ['a']); assert.deepEqual(sinFichas(con('pirinola', [0, 3, 5])), []);
  assert.equal(B.sinFichas('tú', false), 'Te quedaste sin fichas.'); assert.equal(B.sinFichas('Ana', false), 'Ana se quedó sin fichas.'); assert.equal(B.sinFichas('Ana y Beto', true), 'Ana y Beto se quedaron sin fichas.');
  assert.deepEqual(ganaron(con('siete', [0, 110, 110], { gano: 'b', puntos: { b: 5, c: 5 } })), ['b', 'c']); assert.deepEqual(ganaron(con('siete', [0, 0, 0], { puntos: { a: 5, b: 5, c: 5 } })), []);
  // Ninguna regla habla ya de que la casa preste, y todas avisan cuándo se acaba.
  for (const j of JUEGOS.filter(conFichas)) { const r = REGLAS_BARAJA[j].join(' '); assert.doesNotMatch(r, /presta|descuenta/); assert.match(r, /se queda sin fichas, ahí se acaba/); }
});

test('cada juego nuevo tiene su lugar en el menú, sus reglas y una crónica que se puede leer', () => {
  const enMenu = GRUPOS.flatMap(g => g.modos); assert.equal(enMenu.length, 44); assert.equal(new Set(enMenu).size, 44); assert.equal(MODOS.length, 44);
  for (const j of JUEGOS) { assert.ok(enMenu.includes(j), j); assert.ok(REGLAS_BARAJA[j].length >= 3, `${j} tiene reglas`); assert.equal(cronicaMesa(j, null, 'a', x => x ?? ''), ''); }
  assert.deepEqual(JUEGOS.filter(conFichas), ['veintiuna', 'siete', 'poker', 'mayor', 'caballos']);
});

test('sonidos: repartir, apostar, lo de los demás y cómo me fue', () => {
  const oye = (a: Mesa, m: Mesa) => deMesa(a, m, 'a').map(x => x.s), v = mesa('veintiuna');
  assert.deepEqual(oye(v, { ...v, mano: 2, fase: 'apostar' }), ['fichas']); assert.deepEqual(oye(mesa('burro'), mesa('burro', { mano: 2 })), ['baraja']); assert.deepEqual(oye(mesa('caballos', { fase: 'apostar' }), mesa('caballos', { fase: 'correr' })), ['galope']);
  const ap = mesa('mayor', { fase: 'apostar' }); assert.deepEqual(oye(ap, { ...ap, paso: 4, asientos: [asiento('a', { listo: true }), asiento('b')] }), [], 'mi apuesta ya sonó en el botón'); assert.deepEqual(oye(ap, { ...ap, paso: 4, asientos: [asiento('a'), asiento('b', { listo: true })] }), ['ficha']);
  assert.deepEqual(oye(v, { ...v, paso: 4, fase: 'resultado', asientos: [asiento('a', { gana: 20 }), asiento('b')] }), ['revela', 'bien', 'fichas']); assert.deepEqual(oye(v, { ...v, paso: 4, fase: 'resultado', asientos: [asiento('a', { gana: -20 }), asiento('b')] }), ['revela', 'mal']); assert.deepEqual(oye(v, { ...v, paso: 4, fase: 'resultado', asientos: [asiento('a', { gana: 0 }), asiento('b')] }), ['revela']);
  const b = mesa('burro'); assert.deepEqual([{ que: 'tiro', quien: 'b' }, { que: 'tiro', quien: 'a' }, { que: 'tomo', quien: 'b' }].map(u => oye(b, { ...b, paso: 4, ultimo: u as Mesa['ultimo'] })), [['carta'], [], ['saca']]);
  const n = mesa('mentirosa'), mentira = { que: 'mentira', quien: 'b', a: 'a', era: false, cartas: [1] } as unknown as Mesa['ultimo']; assert.deepEqual(oye(n, { ...n, paso: 4, ultimo: mentira }), ['revela', 'mal']); assert.deepEqual(deMesa(n, { ...n, paso: 4, ultimo: mentira }, 'b').map(x => x.s), ['revela', 'bien']); assert.deepEqual(deMesa(n, { ...n, paso: 4, ultimo: mentira }, 'c').map(x => x.s), ['revela']);
  const en = (m: Mesa) => ({ rev: 1, ahora: '', sala: { id: 's', tipo: m.juego, estado: 'jugando' }, yo: { id: 'a' }, jugadores: [], mano: [], jugadas: [], mesa: m }) as unknown as Estado;
  assert.deepEqual(sonidosDe(en(b), en({ ...b, paso: 4, turno: 'a', ultimo: { que: 'tiro', quien: 'b' } as Mesa['ultimo'] })).map(x => x.s), ['carta', 'teToca']); assert.deepEqual(sonidosDe(en({ ...b, turno: 'a' }), en({ ...b, turno: 'a', paso: 4 })).map(x => x.s), [], 'si ya me tocaba no se repite');
});
