import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { deJugada, deResultado, deUltima, sonidosDe, type Sonido } from '../src/sonidosDe.ts';
import type { Estado, EstadoJugada, Jugada, Jugador, Jugo, Ronda, Ultima } from '../src/tipos.ts';

const SRC = new URL('../src/', import.meta.url);
const mapa = JSON.parse(readFileSync(new URL('sonidos/mapa.json', SRC), 'utf8')) as { clic: number; sonidos: Record<string, [number, number][]> };
const nombres = Object.keys(mapa.sonidos);

const jugador = (id: string, activo = true): Jugador => ({ id, nombre: id, puntos: 0, cumplidas: 0, cartas: 6, pendientes: 0, escudo: false, creador: false, activo, aceptaPicantes: false, sinAlcohol: false, cara: null, gesto: null, bando: null });
const jugada = (mas: Partial<Jugada>): Jugada => ({ id: 'g', carta: 1, de: 'a', para: 'b', nota: '', estado: 'lanzada', respuesta: null, sinVerde: false, trato: '', volado: null, rechazos: 0, creada: '', vence: '', cerrada: null, propia: null, ...mas });
const ronda = (mas: Partial<Ronda>): Ronda => ({ num: 1, juego: 'probable', fase: 'responder', va: 1, de: 8, carta: 1, grupo: null, propia: null, van: ['a', 'b', 'c'], voy: true, soyImpostor: false, quien: null, empieza: null, saltar: null, faltan: [], mia: null, jugue: null, mano: null, opciones: null, respuestas: [], puntos: {}, desde: '', cartas: null, dato: null, pista: null, mas: null, clave: mas.fase ?? 'responder', ...mas });
const estado = (sala: Partial<Estado['sala']> = {}, mas: Partial<Estado> = {}): Estado => ({
  rev: 1, ahora: '', sala: { id: 's', codigo: 'TACO7', nombre: null, modo: 'amigos', tipo: 'clasico', meta: null, turno: null, saltar: null, duracion: 'semana', estado: 'jugando', picantes: false, nivel: 0, tragos: false, familiar: false, equipos: false, ayuda: false, largo: 0, cuantas: null, empezada: null, termina: null, soyCreador: true, revancha: null, ...sala },
  yo: { id: 'a', nombre: 'a', puntos: 0, aceptaPicantes: false, nivel: 1, sinAlcohol: false, escudoHasta: null, proximaCarta: null }, jugadores: [jugador('a'), jugador('b')], mano: [], jugadas: [], ...mas,
});
const suenan = (a: Estado | null, b: Estado) => sonidosDe(a, b).map(x => x.s);

test('sonidos: el archivo es ligero y cada recorte cae en su lugar, sin encimarse', () => {
  assert.ok(statSync(new URL('sonidos/sonidos.mp3', SRC)).size < 480_000);
  let fin = mapa.clic;
  for (const [n, clips] of Object.entries(mapa.sonidos)) for (const [desde, dura] of clips) {
    assert.ok(desde >= fin + 0.05, `${n} se encima con el anterior`);
    assert.ok(dura > 0.05 && dura < 3, `${n} dura ${dura}`);
    fin = desde + dura;
  }
});

test('sonidos: todo nombre que usa el juego existe y ninguno sobra', () => {
  const codigo = ['', 'pantallas/', 'piezas/'].flatMap(d => readdirSync(new URL(d, SRC)).filter(f => /\.tsx?$/.test(f) && f !== 'OirSonidos.tsx').map(f => readFileSync(new URL(d + f, SRC), 'utf8'))).join('\n');
  for (const [, n] of codigo.matchAll(/data-suena="(\w+)"/g)) assert.ok(nombres.includes(n), `data-suena="${n}" no existe`);
  for (const n of nombres) assert.match(codigo, new RegExp(`['"]${n}['"]`), `nadie usa ${n}`);
});

test('sonidos: al abrir la sala no suena lo que ya había pasado, solo si me toca', () => {
  assert.deepEqual(suenan(null, estado({}, { jugadas: [jugada({ estado: 'cumplida' })] })), []);
  assert.deepEqual(suenan(null, estado({ tipo: 'verdad', turno: 'a' })), ['teToca']);
  assert.deepEqual(suenan(null, estado({ tipo: 'verdad', turno: 'b' })), []);
  assert.deepEqual(suenan(estado({ id: 'otra' }), estado()), []);
});

test('sonidos: la gente entra y sale, y el juego empieza', () => {
  const sola = estado({ estado: 'espera' }, { jugadores: [jugador('a')] }), dos = estado({ estado: 'espera' });
  assert.deepEqual(suenan(sola, dos), ['entra']);
  assert.deepEqual(suenan(dos, sola), ['sale']);
  assert.deepEqual(suenan(estado(), estado({}, { jugadores: [jugador('a'), jugador('b', false)] })), ['sale']);
  assert.deepEqual(suenan(dos, estado()), ['empieza']);
  assert.deepEqual(suenan(estado({ estado: 'terminada', tipo: 'verdad' }), estado({ tipo: 'verdad', turno: 'a' })), ['empieza', 'teToca']);
  assert.deepEqual(suenan(estado(), estado({ estado: 'terminada' })), []);
  assert.deepEqual(suenan(dos, dos), []);
});

test('sonidos: con más de dos personas, lo que es de todos baja', () => {
  const tres = { jugadores: [jugador('a'), jugador('b'), jugador('c')] };
  assert.equal(sonidosDe(estado({ estado: 'espera' }, tres), estado({}, tres))[0].db, -4);
  assert.equal(sonidosDe(estado({ estado: 'espera' }), estado())[0].db, 0);
});

test('sonidos: cada final de carta tiene el suyo', () => {
  const mio = (e: EstadoJugada, respuesta: number | null = null) => deJugada(jugada({ estado: e, respuesta }), 'a'), suyo = (e: EstadoJugada) => deJugada(jugada({ estado: e }), 'b');
  assert.deepEqual([mio('aceptada'), mio('aceptada', 144), mio('por_confirmar'), mio('cumplida'), mio('cancelada'), mio('rebotada'), mio('suplida'), mio('pasada'), mio('vencida'), mio('no_cumplida')],
    ['va', 'verde', 'cumplida', 'cumplida', 'verde', 'verde', 'verde', 'paso', 'vencida', 'vencida']);
  assert.deepEqual([suyo('cumplida'), suyo('aceptada'), suyo('vencida'), suyo('no_cumplida')], ['puntos', 'paso', 'vencida', 'vencida']);
  const antes = estado({}, { jugadas: [jugada({ id: '1' }), jugada({ id: '2' })] });
  assert.deepEqual(suenan(antes, estado({}, { jugadas: [jugada({ id: '1', estado: 'vencida' }), jugada({ id: '2', estado: 'aceptada' })] })), ['va'], 'de dos a la vez suena una');
});

test('sonidos: pregunta o reto', () => {
  const v = (turno: string, jugadas: Jugada[] = []) => estado({ tipo: 'verdad', turno }, { jugadas });
  const abierta = jugada({ estado: 'aceptada', de: 'b', para: 'b' });
  assert.deepEqual(suenan(v('b'), v('b', [abierta])), ['saca']);
  assert.deepEqual(suenan(v('b', [abierta]), v('a', [{ ...abierta, estado: 'cumplida' }])), ['puntos', 'teToca']);
  assert.deepEqual(suenan(v('a', [abierta]), v('b', [{ ...abierta, estado: 'pasada' }])), ['paso', 'leToca']);
  assert.deepEqual(suenan(v('b'), v('a')), ['teToca']);
});

test('sonidos: las rondas', () => {
  const con = (r: Partial<Ronda>) => estado({ tipo: r.juego ?? 'probable' }, { ronda: ronda(r) });
  assert.deepEqual(suenan(con({}), con({ num: 2 })), ['saca']);
  assert.deepEqual(suenan(con({}), con({ faltan: ['b'] })), [], 'que alguien conteste no suena');
  assert.deepEqual(suenan(con({}), con({ fase: 'resultado', puntos: { a: 1 } })), ['revela', 'bien']);
  assert.deepEqual(suenan(con({}), con({ fase: 'resultado', puntos: { b: 1 } })), ['revela']);
  const i = (mas: Partial<Ronda>) => con({ juego: 'impostor', ...mas });
  assert.deepEqual(suenan(i({ fase: 'ver' }), i({ fase: 'votar' })), ['leToca']);
  assert.deepEqual(suenan(i({ fase: 'votar' }), i({ fase: 'adivinar', quien: 'a' })), ['teToca']);
  const como = (r: Partial<Ronda>): Sonido | null => deResultado(ronda(r), 'a');
  assert.deepEqual([como({ juego: 'impostor', quien: 'a', puntos: { a: 3 } }), como({ juego: 'impostor', quien: 'a', puntos: { b: 1 } }), como({ juego: 'impostor', quien: 'b', puntos: { b: 3 } }), como({ juego: 'impostor', quien: 'b', puntos: { a: 1 } })], ['bien', 'mal', 'escapa', 'bien']);
  const conteste = [{ jugador: 'a', fase: 'responder' as const, valor: '1' }];
  assert.deepEqual([como({ juego: 'conoces', quien: 'b', respuestas: conteste }), como({ juego: 'conoces', quien: 'a', respuestas: conteste }), como({ juego: 'nunca' })], ['mal', null, null]);
});

const ultima = (mas: Partial<Ultima>): Ultima => ({ mano: 1, de: 3, fase: 'jugar', paso: 5, turno: 'b', sentido: 1, color: 0, mesa: [0], monton: 50, orden: ['a', 'b'], voy: true, cuantas: {}, mias: [], robada: null, tomo: false, callado: null, cachar: '', saltar: '', ultimo: null, gano: null, debe: null, prenda: null, quedan: {}, puntos: {}, pila: 0, fuera: [], ...mas });

test('sonidos: los juegos donde alguien prepara avisan a quien le toca', () => {
  const con = (r: Partial<Ronda>) => estado({ tipo: 'bomba' }, { ronda: ronda({ juego: 'bomba', ...r }) });
  assert.deepEqual(suenan(con({ num: 1, fase: 'resultado', quien: 'b' }), con({ num: 2, fase: 'preparar', quien: 'a' })), ['saca', 'teToca']);
  assert.deepEqual(suenan(con({ num: 1, fase: 'resultado', quien: 'a' }), con({ num: 2, fase: 'preparar', quien: 'b' })), ['saca']);
  assert.deepEqual(suenan(con({ fase: 'preparar', quien: 'b' }), con({ fase: 'jugar', quien: 'b' })), ['leToca']);
  assert.deepEqual(suenan(con({ fase: 'preparar', quien: 'a' }), con({ fase: 'jugar', quien: 'a' })), []);
  assert.deepEqual(suenan(estado({ estado: 'espera', tipo: 'bomba' }), con({ fase: 'preparar', quien: 'a' })), ['empieza', 'teToca']);
  const fin = (juego: Ronda['juego'], mas: Partial<Ronda>) => deResultado(ronda({ juego, fase: 'resultado', quien: 'b', ...mas }), 'a');
  assert.equal(fin('bomba', { respuestas: [{ jugador: 'b', fase: 'jugar', valor: 'a' }] }), 'mal'); assert.equal(fin('bomba', { puntos: { a: 1 }, respuestas: [{ jugador: 'b', fase: 'jugar', valor: 'b' }] }), 'bien');
  assert.equal(fin('sintonia', {}), 'mal'); assert.equal(fin('sintonia', { voy: false }), null); assert.equal(fin('cuento', { puntos: { a: 1 } }), 'bien'); assert.equal(fin('mimica', {}), null);
});

test('sonidos: última carta suena con lo que hacen los demás y cuando me toca', () => {
  const en = (mas: Partial<Ultima>) => estado({ tipo: 'ultima' }, { ultima: ultima(mas) }), hizo = (x: Partial<Jugo>) => deUltima(ultima({ ultimo: { quien: 'b', que: 'jugo', ...x } }), 'a');
  assert.deepEqual([hizo({}), hizo({ que: 'tomo', n: 1 }), hizo({ que: 'paso' }), hizo({ que: 'paso', n: 1 }), hizo({ a: 'a', n: 2 }), hizo({ a: 'a' }), hizo({ que: 'canto' }), hizo({ que: 'cacho', a: 'c', n: 2 }), hizo({ quien: 'a' })], ['carta', 'saca', 'paso', 'saca', 'llega', 'paso', 'verde', 'vencida', null]);
  assert.deepEqual(suenan(en({}), en({ paso: 6, turno: 'a', ultimo: { quien: 'b', que: 'jugo', naipe: 3 } })), ['carta', 'teToca']);
  assert.deepEqual(suenan(en({ turno: 'a' }), en({ paso: 6, turno: 'b', ultimo: { quien: 'a', que: 'jugo', naipe: 3 } })), []);
  assert.deepEqual(suenan(en({ paso: 6 }), en({ paso: 6 })), []); assert.deepEqual(suenan(null, en({ turno: 'a' })), ['teToca']);
  assert.deepEqual(suenan(en({}), en({ paso: 7, fase: 'resultado', turno: null, gano: 'a' })), ['revela', 'bien']); assert.deepEqual(suenan(en({}), en({ paso: 7, fase: 'resultado', turno: null, gano: 'b', debe: 'a' })), ['revela', 'mal']);
  assert.deepEqual(suenan(en({ fase: 'resultado' }), en({ mano: 2, paso: 1, turno: 'a' })), ['empieza', 'teToca']);
});
