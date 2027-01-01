import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { acomodar, normalizarCodigo, tiempoRestante, lugares, verdesUtiles, novedades, esVerde, sigueDe, cerradasNuevas, losDemas } from '../src/utiles.ts';
import { comoVa, cronicaTurno, cronicaUltima, GRUPOS, lista, loQueQueda, MODOS } from '../src/textos.ts';
import { nombreNaipe, ordenar, paloDe, sePuede, sigueEn, valorDe } from '../src/naipes.ts';
import { completar, resultado } from '../src/rondas.ts';
import { DIBUJOS } from '../src/dibujos/cartas.ts';
import { ICONO, trazo, type Dibujo } from '../src/dibujos/index.ts';
import type { Estado, Jugada, Jugador, Respuesta, Ronda, Tarjeta } from '../src/tipos.ts';

const jugador = (id: string, puntos = 0, mas: Partial<Jugador> = {}): Jugador => ({ id, nombre: id, puntos, cumplidas: 0, cartas: 6, pendientes: 0, escudo: false, creador: false, activo: true, aceptaPicantes: false, sinAlcohol: false, cara: null, gesto: null, bando: null, ...mas });
const jugada = (mas: Partial<Jugada>): Jugada => ({ id: 'g', carta: 1, de: 'a', para: 'b', nota: '', estado: 'lanzada', respuesta: null, sinVerde: false, trato: '', volado: null, rechazos: 0, creada: '', vence: '', cerrada: null, propia: null, ...mas });
const estado = (yo: string, jugadas: Jugada[], mas: Partial<Estado> = {}): Estado => ({
  rev: 1, ahora: '', sala: { id: 's', codigo: 'TACO7', nombre: null, modo: 'amigos', tipo: 'clasico', meta: null, turno: null, saltar: null, duracion: 'semana', estado: 'jugando', picantes: false, nivel: 0, tragos: false, familiar: false, equipos: false, largo: 0, cuantas: null, empezada: null, termina: null, soyCreador: true, revancha: null },
  yo: { id: yo, nombre: yo, puntos: 0, aceptaPicantes: false, nivel: 1, sinAlcohol: false, escudoHasta: null, proximaCarta: null }, jugadores: ['a', 'b', 'c'].map(x => jugador(x)), mano: [], jugadas, ...mas,
});

test('código: minúsculas, espacios, cero y enlace pegado', () => {
  assert.equal(normalizarCodigo(' taco7 '), 'TACO7');
  assert.equal(normalizarCodigo('tac07'), 'TACO7');
  assert.equal(normalizarCodigo('TA-CO 7'), 'TACO7');
  for (const d of ['zafo', 'me-debes-una']) assert.equal(normalizarCodigo(`Únete: https://velcoregames.com/${d}/?sala=TACO7`), 'TACO7');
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
  assert.equal(MODOS.length, 44);
  assert.deepEqual(GRUPOS.flatMap(g => g.modos).sort(), MODOS.map(m => m.id).sort(), 'cada modo está en un solo grupo del menú');
  for (const g of GRUPOS) assert.equal(g.modos.length % 2, 0, `${g.t}: van de dos en dos`);
  for (const m of MODOS) assert.ok(!/undefined|null/.test(comoVa({ tipo: m.id, duracion: 'semana', meta: 20 })), m.id);
  assert.equal(loQueQueda({ tipo: 'infinito', termina: null }, 0), 'Sin límite');
  assert.equal(loQueQueda({ tipo: 'turbo', termina: en(3), meta: 20 }, 0), 'Meta: 20 puntos');
  assert.equal(loQueQueda({ tipo: 'turbo', termina: en(0.5), meta: 20 }, 0), 'Quedan 30 min');
  assert.equal(loQueQueda({ tipo: 'clasico', termina: en(48), meta: null }, 0), 'Quedan 2 días');
});

test('las verdes son justo las de la familia verde', () => {
  const cartas = JSON.parse(readFileSync(new URL('../src/cartas.json', import.meta.url), 'utf8')) as { num: number; familia: string; texto: string; nombre: string }[];
  for (const c of cartas) assert.equal(esVerde(c.num), c.familia === 'verde', c.nombre);
  assert.equal(cartas.length, 465);
  assert.equal(new Set(cartas.map(c => c.nombre.toLowerCase())).size, cartas.length, 'no hay dos cartas con el mismo nombre');
});


const ronda = (mas: Partial<Ronda>): Ronda => ({
  num: 1, juego: 'probable', fase: 'resultado', va: 1, de: 12, carta: 501, grupo: null, van: ['a', 'b', 'c'], voy: true, soyImpostor: false, quien: null,
  empieza: null, saltar: null, faltan: [], mia: null, jugue: null, mano: null, opciones: null, respuestas: [], puntos: {}, desde: '', cartas: null, dato: null, pista: null, mas: null, clave: mas.fase ?? 'resultado', ...mas,
} as Ronda);
const votos = (fase: Respuesta['fase'], v: Record<string, string>): Respuesta[] => Object.entries(v).map(([jugador, valor]) => ({ jugador, fase, valor }));
const tarjeta = (num: number): Tarjeta => ({ num, mazo: 'conoces', nombre: `carta ${num}`, opciones: ['w', 'x', 'y', 'z'] });
const ver = (yo: string, mas: Partial<Ronda>) => resultado(estado(yo, [], { jugadores: ['a', 'b', 'c', 'd'].map(x => jugador(x)) }), ronda(mas), tarjeta);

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

test('puro cuento y sintonía: qué ve cada quien al final', () => {
  const cuento = (yo: string, pista: string) => ver(yo, { juego: 'cuento', quien: 'a', pista, puntos: { c: 1, a: 1 }, respuestas: votos('responder', { b: 'si', c: 'no' }) });
  assert.equal(cuento('b', 'no').titulo, 'Era puro cuento'); assert.equal(cuento('b', 'no').sub, 'a engañó a 1 persona.'); assert.equal(cuento('a', 'no').sub, 'Engañaste a 1 persona.');
  assert.deepEqual(cuento('b', 'no').filas.map(f => [f.titulo, f.detalle, f.marca]), [['Le creyeron', 'Tú', false], ['No le creyeron', 'c', true]]);
  assert.equal(cuento('b', 'si').titulo, 'Era verdad'); assert.equal(cuento('c', 'si').filas[0].marca, true);
  assert.equal(ver('b', { juego: 'cuento', quien: 'a', pista: 'si', respuestas: votos('responder', { b: 'si' }) }).sub, 'a no engañó a nadie.');
  const s = (yo: string) => ver(yo, { juego: 'sintonia', quien: 'a', dato: 40, pista: 'pan', puntos: { a: 3, b: 3, c: 1 }, respuestas: votos('responder', { c: '57', b: '43', d: '90' }) });
  assert.deepEqual(s('b').filas.map(f => [f.titulo, f.detalle, f.n]), [['Tú', 'A 3 de la marca', 3], ['c', 'A 17 de la marca', 1], ['d', 'A 50 de la marca', 0]]);
  assert.deepEqual(['a', 'b', 'c', 'd'].map(y => s(y).titulo), ['¡En sintonía!', '¡En sintonía!', 'Cerca', 'En otro canal']); assert.equal(s('a').sub, 'La pista fue tuya.');
  assert.deepEqual(acomodar([['a', 50], ['b', 55], ['c', 70], ['d', 56]].map(([id, valor]) => ({ id: String(id), nombre: '', color: '', valor: Number(valor) }))).map(m => [m.id, m.piso]), [['a', 0], ['b', 1], ['d', 2], ['c', 0]]);
});

test('palabra prohibida, mímica y la bomba: quién le atinó y a quién le explotó', () => {
  const p = (yo: string, valor: string) => ver(yo, { juego: 'prohibida', quien: 'a', cartas: [1, 2, 3], respuestas: votos('jugar', { a: valor }) });
  assert.equal(p('b', 'b,,c').titulo, 'Adivinaron 2'); assert.equal(p('b', 'b,,c').sub, 'Explicó a.'); assert.equal(p('a', ',,').titulo, 'No adivinaron ninguna'); assert.equal(p('a', ',,').sub, 'Explicaste tú.');
  assert.deepEqual(p('b', 'b,,c').filas.map(f => [f.titulo, f.detalle, f.marca]), [['carta 1', 'Le atinaste tú', true], ['carta 2', 'Nadie le atinó', false], ['carta 3', 'Le atinó c', true]]);
  assert.equal(ver('a', { juego: 'mimica', quien: 'a', cartas: [1], respuestas: votos('jugar', { a: 'b' }) }).sub, 'Actuaste tú.');
  assert.equal(ver('a', { juego: 'bomba', quien: 'a', respuestas: votos('jugar', { a: 'b' }) }).titulo, 'Le explotó a b'); assert.equal(ver('b', { juego: 'bomba', quien: 'a', respuestas: votos('jugar', { a: 'b' }) }).titulo, 'Te explotó a ti');
});

test('última carta: qué es cada naipe, cuál se puede poner y a quién le sigue', () => {
  const todos = Array.from({ length: 104 }, (_, i) => i);
  assert.deepEqual([0, 24, 48, 72].map(paloDe), [0, 1, 2, 3]); assert.equal(paloDe(96), null); assert.deepEqual([0, 1, 2, 17, 18, 20, 23, 96, 99, 100, 103].map(valorDe), [1, 1, 2, 9, 10, 11, 12, 13, 13, 14, 14]);
  assert.equal(new Set(todos.map(nombreNaipe)).size, 4 * 12 + 2); assert.equal(nombreNaipe(36), '7 de Luna'); assert.equal(nombreNaipe(90), 'Salta de Sol'); assert.equal(nombreNaipe(100), 'Me debes una');
  const u = { color: 2, mesa: [0, 36] }; // hay un 7 de Luna y el color que va es Hoja
  assert.deepEqual([12, 48, 36, 24, 97].map(n => sePuede(u, n)), [true, true, true, false, true]);
  assert.equal(sePuede({ color: 1, mesa: [98] }, 97), true); assert.equal(sePuede({ color: 1, mesa: [98] }, 0), false);
  assert.deepEqual(ordenar([100, 5, 72, 24]), [5, 24, 72, 100]);
  const o = { orden: ['a', 'b', 'c'], sentido: 1 as const }; assert.equal(sigueEn(o, 'c'), 'a'); assert.equal(sigueEn({ ...o, sentido: -1 }, 'a'), 'c'); assert.equal(sigueEn(o, null), null);
  // Sin piedad: con cartas juntándose solo se contesta con una que dé lo mismo o más.
  const dos = [0, 1, 2, 3].map(c => c * 24 + 22), junta = { color: 0, mesa: [dos[0]], pila: 2 };
  assert.deepEqual(dos.map(valorDe), [12, 12, 12, 12]); assert.deepEqual([dos[1], 0, 96, 136, 140].map(n => sePuede(junta, n)), [true, false, false, true, true]);
  assert.deepEqual([dos[1], 136, 140].map(n => sePuede({ color: 0, mesa: [136], pila: 6 }, n)), [false, true, true]);
});

test('última carta: se cuenta bien lo que pasó, visto por cada quien', () => {
  const di = (x: Parameters<typeof cronicaUltima>[0], yo = 'yo', dos = false) => cronicaUltima(x, yo, id => (id === 'yo' ? 'Lupe' : id === 'a' ? 'Ana' : 'Beto'), dos);
  assert.equal(di({ quien: 'a', que: 'jugo', naipe: 36 }), 'Ana puso 7 de Luna.'); assert.equal(di({ quien: 'yo', que: 'jugo', naipe: 90, a: 'a' }), 'Tú pusiste Salta de Sol. Ana pierde su turno.'); assert.equal(di({ quien: 'a', que: 'jugo', naipe: 18, a: 'yo' }), 'Ana puso Salta de Corazón. Pierdes tu turno.');
  assert.equal(di({ quien: 'a', que: 'jugo', naipe: 20 }), 'Ana puso Voltea de Corazón. Cambia la dirección.'); assert.equal(di({ quien: 'yo', que: 'jugo', naipe: 20 }, 'yo', true), 'Tú pusiste Voltea de Corazón. Juegas otra vez.');
  assert.equal(di({ quien: 'a', que: 'jugo', naipe: 22, a: 'yo', n: 2 }), 'Ana puso Toma dos de Corazón. Tú tomas 2.'); assert.equal(di({ quien: 'a', que: 'jugo', naipe: 97, color: 3 }), 'Ana puso Cambia color. Sigue Sol.'); assert.equal(di({ quien: 'a', que: 'jugo', naipe: 101, color: 3, a: 'b', n: 3 }), 'Ana puso Me debes una. Beto toma 3.');
  assert.equal(di({ quien: 'a', que: 'cacho', a: 'yo', n: 2 }), 'Ana te cachó: tomas 2.'); assert.equal(di({ quien: 'yo', que: 'cacho', a: 'b', n: 2 }), 'Tú cachaste a Beto: toma 2.'); assert.equal(di({ quien: 'yo', que: 'canto' }), 'Tú dijiste ¡Última carta!'); assert.equal(di({ quien: 'yo', que: 'salto' }), 'Te saltaron el turno.');
});

test('los mazos nuevos vienen completos', () => {
  const mazo = JSON.parse(readFileSync(new URL('../src/mazos.json', import.meta.url), 'utf8')) as Tarjeta[], de = (m: string) => mazo.filter(c => c.mazo === m);
  assert.equal(new Set(mazo.map(c => c.num)).size, mazo.length); const limpia = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const [m, n] of [['prohibida', 140], ['mimica', 159], ['bomba', 188], ['cuento', 150], ['sintonia', 135], ['basta', 40], ['dibujado', 150], ['fondo', 144], ['paranoia', 150]] as const) { assert.equal(de(m).length, n, m); assert.equal(new Set(de(m).map(c => limpia(c.nombre))).size, n, `${m} repite`); }
  for (const c of de('prohibida')) { assert.equal(c.opciones?.length, 4, c.nombre); assert.equal(new Set([c.nombre, ...c.opciones!].map(limpia)).size, 5, `${c.nombre} se repite entre sus prohibidas`); }
  for (const c of de('sintonia')) assert.equal(c.opciones?.length, 2, c.nombre);
  for (const c of de('mimica')) assert.ok(c.grupo, c.nombre);
  for (const c of de('basta')) { assert.equal(new Set(c.opciones).size, 5, c.nombre); assert.ok(c.opciones!.every(o => o.length <= 24), `${c.nombre}: cabe en la hoja`); }
  for (const g of ['1', '2', '3']) assert.equal(de('fondo').filter(c => c.grupo === g).length, 48, `Más a fondo, parte ${g}`);
  assert.ok(de('paranoia').every(c => c.modo === 'amigos' && c.grandes && /de aquí/.test(c.nombre)));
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
  // Los iconos de los juegos: uno distinto para cada quien, bien escritos y que no se salgan mucho del cuadro.
  assert.deepEqual(Object.keys(ICONO).sort(), MODOS.map(m => m.id).sort()); assert.equal(new Set(Object.values(ICONO)).size, MODOS.length);
  for (const [k, v] of Object.entries(ICONO)) { assert.ok(!/NaN|undefined/.test(v), k); assert.equal((v.match(/<g\b/g) ?? []).length, (v.match(/<\/g>/g) ?? []).length, k); }
});

test('quienes faltan salen en el orden de la sala y sin mí', () => {
  const sala = ['a', 'b', 'c'].map(id => ({ id }));
  assert.deepEqual(losDemas(['c', 'b'], 'a', sala), ['b', 'c']);
  assert.deepEqual(losDemas(['c', 'a', 'b'], 'b', sala), ['a', 'c']);
  assert.deepEqual(losDemas([], 'a', sala), []);
});

test('la pantalla que se baja para cada juego de baraja es la que lo tiene', () => {
  const lee = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const bajan = [...lee('../src/pantallas.tsx').match(/CON_BARAJA: Tipo\[\] = \[([^\]]+)\]/)![1]!.matchAll(/'(\w+)'/g)].map(x => x[1]).sort();
  const tiene = [...lee('../src/pantallas/Baraja.tsx').match(/const JUEGOS = \{([^}]+)\}/)![1]!.matchAll(/(\w+):/g)].map(x => x[1]).sort();
  assert.ok(tiene.length > 10);
  assert.deepEqual(bajan, tiene);
});
