import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizarCodigo, tiempoRestante, lugares, verdesUtiles, novedades, esVerde, inicial, sigueDe, cerradasNuevas } from '../src/utiles.ts';
import { comoVa, cronicaTurno, lista, loQueQueda, MODOS } from '../src/textos.ts';
import { completar, resultado } from '../src/rondas.ts';
import { DIBUJOS, DIBUJO_MODO, trazo, type Dibujo } from '../src/dibujos/index.ts';
import type { Estado, Jugada, Jugador, Respuesta, Ronda, Tarjeta } from '../src/tipos.ts';

const jugador = (id: string, puntos = 0, mas: Partial<Jugador> = {}): Jugador => ({ id, nombre: id, puntos, cumplidas: 0, cartas: 6, pendientes: 0, escudo: false, creador: false, activo: true, aceptaPicantes: false, ...mas });
const jugada = (mas: Partial<Jugada>): Jugada => ({ id: 'g', carta: 1, de: 'a', para: 'b', nota: '', estado: 'lanzada', respuesta: null, sinVerde: false, trato: '', volado: null, rechazos: 0, creada: '', vence: '', cerrada: null, ...mas });
const estado = (yo: string, jugadas: Jugada[], mas: Partial<Estado> = {}): Estado => ({
  rev: 1, ahora: '', sala: { id: 's', codigo: 'TACO7', nombre: null, modo: 'amigos', tipo: 'clasico', meta: null, turno: null, saltar: null, duracion: 'semana', estado: 'jugando', picantes: false, empezada: null, termina: null, soyCreador: true, revancha: null },
  yo: { id: yo, nombre: yo, puntos: 0, aceptaPicantes: false, escudoHasta: null, proximaCarta: null }, jugadores: ['a', 'b', 'c'].map(x => jugador(x)), mano: [], jugadas, ...mas,
});

test('código: minúsculas, espacios, cero y enlace pegado', () => {
  assert.equal(normalizarCodigo(' taco7 '), 'TACO7');
  assert.equal(normalizarCodigo('tac07'), 'TACO7');
  assert.equal(normalizarCodigo('TA-CO 7'), 'TACO7');
  assert.equal(normalizarCodigo('Únete: https://velcoregames.com/me-debes-una/?sala=TACO7'), 'TACO7');
  assert.equal(normalizarCodigo('TACO789'), 'TACO7');
});

test('tiempo restante', () => {
  const t = (min: number) => tiempoRestante(new Date(min * 60000).toISOString(), 0);
  assert.equal(t(-5), '1 min'); assert.equal(t(12), '12 min'); assert.equal(t(61), '2 h'); assert.equal(t(24 * 60), '24 h');
  assert.equal(t(25 * 60), '2 días'); assert.equal(t(7 * 24 * 60), '7 días'); assert.equal(tiempoRestante(null, 0), '');
});

test('podio con empates y sin quien se fue', () => {
  const r = lugares([jugador('a', 3), jugador('b', 7), jugador('c', 3), jugador('d', 9, { activo: false }), jugador('e', 1)]);
  assert.deepEqual(r.map(x => [x.id, x.lugar]), [['b', 1], ['a', 2], ['c', 2], ['e', 4]]);
});

test('verdes que sirven', () => {
  const mano = [{ id: '1', carta: 1, soloPara: null }, { id: '2', carta: 139, soloPara: null }, { id: '3', carta: 145, soloPara: null }];
  const g = jugada({});
  assert.deepEqual(verdesUtiles(estado('b', [g], { mano }), g).map(m => m.id), ['2', '3']);
  assert.deepEqual(verdesUtiles(estado('b', [g], { mano, jugadores: [jugador('a'), jugador('b'), jugador('c', 0, { pendientes: 2 })] }), g).map(m => m.id), ['2']);
  assert.deepEqual(verdesUtiles(estado('b', [g], { mano }), jugada({ sinVerde: true })), []);
});

test('novedades: avisa lo que decidió la otra persona', () => {
  const de = (e: Jugada['estado']) => estado('a', [jugada({ estado: e })]), para = (e: Jugada['estado']) => estado('b', [jugada({ estado: e })]);
  assert.equal(novedades(null, de('lanzada')).length, 0);
  assert.equal(novedades(de('lanzada'), de('lanzada')).length, 0);
  assert.equal(novedades(de('lanzada'), de('cancelada')).length, 1);
  assert.equal(novedades(para('lanzada'), para('aceptada')).length, 0);
  assert.equal(novedades(para('por_confirmar'), para('aceptada')).length, 1);
  assert.equal(novedades(para('por_confirmar'), para('cumplida')).length, 1);
});

test('pregunta o reto: quién sigue y qué se cerró', () => {
  const js = [jugador('a'), jugador('b', 0, { activo: false }), jugador('c')];
  assert.equal(sigueDe(js, 'a')?.id, 'c'); assert.equal(sigueDe(js, 'c')?.id, 'a'); assert.equal(sigueDe(js, 'b')?.id, 'c');
  const g = (id: string, e: Jugada['estado']) => jugada({ id, estado: e, de: 'a', para: 'a' });
  assert.deepEqual(cerradasNuevas(null, estado('b', [g('1', 'cumplida')])), []);
  assert.deepEqual(cerradasNuevas(estado('b', [g('1', 'cumplida')]), estado('b', [g('3', 'aceptada'), g('2', 'pasada'), g('1', 'cumplida')])).map(x => x.id), ['2']);
  const carta = { nombre: 'El Oso', familia: 'pregunta' as const };
  assert.equal(cronicaTurno(g('1', 'cumplida'), 'b', () => 'Ana', carta), 'Ana contestó El Oso');
  assert.equal(cronicaTurno(g('1', 'vencida'), 'a', () => 'Ana', carta), 'A ti te saltaron el turno con El Oso');
});

test('cada modo dice de qué va y cuánto le queda', () => {
  const en = (h: number) => new Date(h * 36e5).toISOString();
  assert.equal(MODOS.length, 10);
  for (const m of MODOS) assert.ok(!/undefined|null/.test(comoVa({ tipo: m.id, duracion: 'semana', meta: 20 })), m.id);
  assert.equal(loQueQueda({ tipo: 'infinito', termina: null }, 0), 'Sin límite');
  assert.equal(loQueQueda({ tipo: 'turbo', termina: en(3), meta: 20 }, 0), 'Meta: 20 puntos');
  assert.equal(loQueQueda({ tipo: 'turbo', termina: en(0.5), meta: 20 }, 0), 'Quedan 30 min');
  assert.equal(loQueQueda({ tipo: 'clasico', termina: en(48), meta: null }, 0), 'Quedan 2 días');
});

test('las verdes son justo las de la familia verde', () => {
  const cartas = JSON.parse(readFileSync(new URL('../src/cartas.json', import.meta.url), 'utf8')) as { num: number; familia: string; texto: string; nombre: string }[];
  for (const c of cartas) assert.equal(esVerde(c.num), c.familia === 'verde', c.nombre);
  assert.equal(cartas.length, 340);
  assert.equal(new Set(cartas.map(c => c.nombre.toLowerCase())).size, cartas.length, 'no hay dos cartas con el mismo nombre');
});

test('inicial aguanta acentos y emojis', () => { assert.equal(inicial('óscar'), 'Ó'); assert.equal(inicial('🌮taco'), '🌮'); });

const ronda = (mas: Partial<Ronda>): Ronda => ({
  num: 1, juego: 'probable', fase: 'resultado', va: 1, de: 12, carta: 501, grupo: null, van: ['a', 'b', 'c'], voy: true, soyImpostor: false, quien: null,
  empieza: null, saltar: null, faltan: [], mia: null, jugue: null, mano: null, opciones: null, respuestas: [], puntos: {}, ...mas,
});
const votos = (fase: Respuesta['fase'], v: Record<string, string>): Respuesta[] => Object.entries(v).map(([jugador, valor]) => ({ jugador, fase, valor }));
const tarjeta = (num: number): Tarjeta => ({ num, mazo: 'conoces', nombre: `carta ${num}`, opciones: ['w', 'x', 'y', 'z'] });
const ver = (yo: string, mas: Partial<Ronda>) => resultado(estado(yo, []), ronda(mas), tarjeta);

test('más probable: mayoría, empate y sin acuerdo', () => {
  const gana = ver('a', { respuestas: votos('responder', { a: 'b', b: 'b', c: 'a' }) });
  assert.equal(gana.titulo, 'Ganó b'); assert.deepEqual(gana.filas.map(f => [f.titulo, f.n, f.marca, f.detalle]), [['b', 2, true, 'Votaron b y tú'], ['Tú', 1, false, 'Votó c']]);
  assert.equal(ver('b', { respuestas: votos('responder', { a: 'b', b: 'b', c: 'a' }) }).titulo, 'Ganaste tú');
  assert.equal(ver('c', { van: ['a', 'b', 'c'], respuestas: votos('responder', { a: 'b', b: 'b', c: 'a', d: 'a' }) }).titulo, 'Empate: a y b');
  const nadie = ver('a', { respuestas: votos('responder', { a: 'a', b: 'b', c: 'c' }) }); assert.equal(nadie.titulo, 'No se pusieron de acuerdo'); assert.ok(nadie.filas.every(f => !f.marca));
});

test('yo nunca y ¿me conoces?: quién dijo qué', () => {
  const n = ver('b', { juego: 'nunca', respuestas: votos('responder', { a: 'si', b: 'si', c: 'no' }) });
  assert.equal(n.titulo, '2 de 3 sí lo han hecho'); assert.deepEqual(n.filas.map(f => f.detalle), ['Tú y a', 'c']);
  assert.equal(ver('b', { juego: 'nunca', respuestas: votos('responder', { a: 'no', b: 'no' }) }).titulo, 'Nadie lo ha hecho'); assert.equal(ver('b', { juego: 'nunca', respuestas: votos('responder', { a: 'si', b: 'si' }) }).titulo, 'Todos lo han hecho');
  const c = ver('b', { juego: 'conoces', quien: 'a', respuestas: votos('responder', { a: '2', b: '2', c: '0' }) });
  assert.equal(c.titulo, 'Esto contestó a'); assert.deepEqual(c.filas.map(f => [f.titulo, f.detalle, f.marca]), [['w', 'c', false], ['x', '', false], ['y', 'Tú', true], ['z', '', false]]);
});

test('impostor: se escapa, lo atrapan y adivina, lo atrapan y falla', () => {
  const con = (yo: string, puntos: Record<string, number>) => ver(yo, { juego: 'impostor', quien: 'c', puntos, respuestas: votos('votar', { a: 'c', b: 'c', c: 'a' }) });
  assert.equal(con('a', { c: 3 }).sub, 'Se escapó y gana 3 puntos.'); assert.equal(con('c', { c: 2, a: 1, b: 1 }).sub, 'Adivinaste la palabra y ganas 2 puntos.'); assert.equal(con('b', { a: 2, b: 2 }).sub, 'No adivinó la palabra: ganan los demás.');
  assert.deepEqual(con('c', {}).filas.map(f => [f.titulo, f.marca]), [['Tú', true], ['a', false]]);
});

test('la mejor respuesta: ganadora, empate, nadie votó y el hueco', () => {
  const f = (elegir: Record<string, string>) => ver('a', { juego: 'frase', carta: 901, respuestas: [...votos('responder', { a: '1', b: '2', c: '3' }), ...votos('elegir', elegir)] });
  assert.equal(f({ b: '1', c: '1', a: '2' }).titulo, 'Ganó la tuya'); assert.equal(f({ a: '2', c: '2' }).titulo, 'Ganó la de b'); assert.equal(f({ a: '2', b: '3' }).titulo, 'Empate: b y c'); assert.equal(f({}).titulo, 'Nadie votó esta vez');
  assert.deepEqual(completar('Traje ____ a la fiesta', 'un pato'), ['Traje ', 'un pato', ' a la fiesta']);
  assert.equal(lista(['Ana', 'Iris']), 'Ana e Iris'); assert.equal(lista(['Ana', 'Beto', 'Hilda']), 'Ana, Beto e Hilda'); assert.equal(lista([]), '');
});

test('cada carta tiene su propio dibujo, y todos están bien escritos', () => {
  const vistos = new Map<string, number>();
  const revisar = (d: Dibujo, num: number): number => {
    let formas = 0;
    for (const capa of d) {
      if (typeof capa !== 'string') { assert.ok([capa.x, capa.y, capa.e, capa.g].every(Number.isFinite), `carta ${num}`); formas += revisar(capa.n, num); continue; }
      const t = trazo(capa);
      assert.match(t.d, /^[Mm][-+\d\s.,a-zA-Z]+$/, `carta ${num}: ${capa}`);
      assert.doesNotMatch(t.d, /NaN|undefined|Infinity/, `carta ${num}: ${capa}`);
      formas++;
    }
    return formas;
  };
  const cartas = JSON.parse(readFileSync(new URL('../src/cartas.json', import.meta.url), 'utf8')) as { num: number }[];
  for (const { num } of cartas) {
    assert.ok(DIBUJOS[num], `la carta ${num} no tiene dibujo`);
    assert.ok(revisar(DIBUJOS[num], num) >= 2, `carta ${num}`);
    const huella = JSON.stringify(DIBUJOS[num]);
    assert.equal(vistos.get(huella), undefined, `las cartas ${vistos.get(huella)} y ${num} comparten dibujo`);
    vistos.set(huella, num);
  }
  assert.equal(Object.keys(DIBUJOS).length, cartas.length);
  Object.values(DIBUJO_MODO).forEach(d => revisar(d, 0));
});
