// Las reglas del encargo, una por una. Uso: node --test juegos/migajas/pruebas/motor.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { blanco, bocado } from '../src/motor/acciones.ts';
import { BITACORA, C, DIA, ISLENO, N, PIEZA, PIEZAS, RECETAS, S, UTIL, VUELTA } from '../src/motor/datos.ts';
import { abreMapa, diceFaltan, guardaPanadero, Motor, nuevoMapa, nuevoPanadero } from '../src/motor/motor.ts';
import { carta } from '../src/motor/carta.ts';
import { aTira, camina, deTira, forma, ij, lejos, libre, px, py, VECINOS, type Tierra } from '../src/motor/mundo.ts';
import type { MapaGuardado } from '../src/motor/tipos.ts';
import { alMar, arrima, da, junto, llano, nuevo, pasa, viajaA } from './ayuda.ts';

const bien = (q: string | null) => assert.equal(q, null), no = (q: string | null, r: RegExp) => assert.match(q ?? 'sí se pudo', r);

const CUATRO = ['naufragio', 'cobre', 'hierro', 'puerto'] as const, sitio = (s: number, isla: typeof CUATRO[number], gen = 3) => carta(s, gen).de[isla]!;
test('las islas de la historia miden 96×96 y se alcanza a pie lo importante, con 60 semillas', () => {
  assert.equal(N, 96);
  for (let s = 0; s < 60; s++) for (const isla of CUATRO) {
    const q = s * 7717 + 3, t = forma(sitio(q, isla, s % 3 + 1), q), d = camina(t, t.llegada, i => libre(t, i)), cuenta = (c: number) => t.cosa.filter(q => q === c).length, junta = (i: number) => VECINOS.some(([a, b]) => d[i + a + b * N] >= 0);
    assert.ok(libre(t, t.llegada) && t.suelo[t.orilla] === S.agua, `${isla} ${s}: llegada`);
    if (isla !== 'puerto') { assert.ok(d[t.cosa.indexOf(C.botella)] > 0, `${isla} ${s}: botella`); assert.equal(t.monte.length, 4); }
    if (isla !== 'naufragio') assert.ok(d[t.gente] >= 0, `${isla} ${s}: isleño`);
    if (isla === 'cobre') { assert.ok(t.cosa.reduce((n, c, i) => n + Number(c === C.veta_cobre && junta(i)), 0) >= 15, `cobre ${s}`); assert.equal(cuenta(C.veta_hierro), 0); }
    if (isla === 'hierro') { assert.ok(t.cosa.reduce((n, c, i) => n + Number(c === C.veta_hierro && junta(i)), 0) >= 15, `hierro ${s}`); assert.equal(cuenta(C.veta_cobre), 0); }
    if (isla === 'naufragio') assert.equal(cuenta(C.veta_cobre) + cuenta(C.veta_hierro), 0);
  }
});
test('la misma semilla forma la misma isla, y otra forma otra', () => { const f = (s: number) => forma(sitio(s, 'cobre'), s).cosa; assert.deepEqual(f(5), f(5)); assert.notDeepEqual(f(5), f(6)); });
test('las tiras guardan sin perder nada', () => { const m = new Uint8Array(N * N).map((_, i) => (i * 7919) % 61 < 20 ? 9 : i % 64); assert.deepEqual(deTira(aTira(m)), m); assert.throws(() => deTira('A.')); });
test('el día dura 150 segundos y la noche 80', () => { const { m } = nuevo(); assert.equal(DIA, 150); assert.equal(VUELTA, 230); m.mapa.t = 149; assert.equal(m.deNoche, false); pasa(m, 2); assert.equal(m.deNoche, true); assert.ok(m.sucesos.some(s => s.q === 'anochece')); m.mapa.t = 229; pasa(m, 2); assert.equal(m.dia, 2); assert.equal(m.deNoche, false); });
test('el hambre baja con el tiempo y en cero quita vida', () => { const { m, j } = nuevo(); pasa(m, 30); assert.ok(j.hambre < 95 && j.hambre > 85); j.hambre = 0; const v = j.vida; pasa(m, 10); assert.ok(j.vida < v - 8); });

test('las recetas piden lo exacto', () => {
  assert.deepEqual(RECETAS.pan.pide, { trigo: 2, madera: 1 }); assert.deepEqual(RECETAS.pan_platano.pide, { trigo: 2, platano: 2, madera: 1 }); assert.deepEqual(RECETAS.pan_bayas.pide, { trigo: 2, baya: 3, madera: 1 }); assert.deepEqual(RECETAS.empanada.pide, { trigo: 2, pescado: 1, madera: 1 });
  const { m, j } = nuevo(), i0 = llano(m), i = i0 + 4 * N + 6; da(j.bolsa, { piedra: 8, madera: 4 }); bien(m.ordena('p1', { q: 'construye', p: 'horno', i })); assert.deepEqual(j.bolsa, {});
  assert.equal(diceFaltan({ trigo: 1 }, { trigo: 2 }), 'Te falta 1 trigo'); assert.equal(diceFaltan({}, { trigo: 2 }), 'Te faltan 2 trigos'); assert.equal(diceFaltan({}, { trigo: 1, madera: 1 }), 'Te faltan 1 trigo y 1 madera');
  for (const r of Object.keys(RECETAS) as (keyof typeof RECETAS)[]) { j.bolsa = {}; no(m.ordena('p1', { q: 'hornea', r, i }), /Te falta/); j.bolsa = { ...RECETAS[r].pide }; bien(m.ordena('p1', { q: 'hornea', r, i })); assert.deepEqual(j.bolsa, { [r]: 1 }); }
});
test('cada pan deja su efecto: Veloz y Fuerte un minuto, Abrigado dos', () => {
  const { m, j } = nuevo(); for (const [c, e, s] of [['pan_platano', 'veloz', 60], ['pan_bayas', 'fuerte', 60], ['empanada', 'abrigado', 120]] as const) { j.bolsa = { [c]: 1 }; bien(m.ordena('p1', { q: 'come', c })); assert.equal(j.efectos[e], s); } j.hambre = 100;
  pasa(m, 61); assert.equal(j.efectos.veloz, undefined); assert.equal(j.efectos.fuerte, undefined); assert.ok(j.efectos.abrigado! > 50); pasa(m, 60); assert.equal(j.efectos.abrigado, undefined);
});
test('el barco cuesta 25 maderas, 10 fibras y 5 piedras, va en el agua junto a la orilla y sale al mar', () => {
  assert.deepEqual(PIEZA.barco.pide, { madera: 25, fibra: 10, piedra: 5 }); const { m, j } = nuevo(), t = m.tierra('naufragio'); da(j.bolsa, { madera: 25, fibra: 10, piedra: 4 }); no(m.ordena('p1', { q: 'construye', p: 'barco', i: t.orilla }), /1 piedra/); j.bolsa.piedra = 5;
  no(m.ordena('p1', { q: 'construye', p: 'barco', i: t.llegada - 1 }), /agua/); bien(m.ordena('p1', { q: 'construye', p: 'barco', i: t.orilla })); assert.deepEqual(j.bolsa, {});
  bien(m.ordena('p1', { q: 'zarpa' })); assert.equal(j.isla, 'mar'); no(m.ordena('p1', { q: 'desembarca', a: 'cobre' }), /costa/); arrima(m, 'cobre'); bien(m.ordena('p1', { q: 'desembarca', a: 'cobre' })); assert.equal(j.isla, 'cobre'); assert.ok(m.tierra('cobre').cosa.includes(C.barco)); assert.ok(libre(m.tierra('cobre'), ij(j.x, j.y))); bien(viajaA(m, 'naufragio')); assert.equal(j.isla, 'naufragio');
});
test('el cobre pide pico de piedra y el hierro, pico de cobre', () => {
  const { m, j } = nuevo(); for (const [isla, c, pide] of [['cobre', C.veta_cobre, 1], ['hierro', C.veta_hierro, 2]] as const) { j.isla = isla; const i = junto(m, k => m.tierra(isla).cosa[k] === c); j.niv.pico = pide - 1; no(m.ordena('p1', { q: 'pica', i }), /pico de/); j.niv.pico = pide; for (let k = 0; k < 20 && m.tierra(isla).cosa[i]; k++) bien(m.ordena('p1', { q: 'pica', i })); assert.ok(j.bolsa[isla]! >= 2); }
});
test('las herramientas suben piedra, cobre, hierro; espada y armadura solo junto a la fragua', () => {
  const { m, j } = nuevo(), i0 = llano(m); da(j.bolsa, { madera: 99, piedra: 99, fibra: 99, cobre: 99, hierro: 99 }); for (const u of ['hacha', 'pico', 'lanza', 'cana'] as const) { for (let n = 1; n <= 3; n++) { bien(m.ordena('p1', { q: 'util', u })); assert.equal(j.niv[u], n); } no(m.ordena('p1', { q: 'util', u }), /mejor/); }
  no(m.ordena('p1', { q: 'util', u: 'espada' }), /fragua/); bien(m.ordena('p1', { q: 'construye', p: 'fragua', i: i0 + 4 * N + 6 })); for (const u of ['espada', 'armadura'] as const) { bien(m.ordena('p1', { q: 'util', u })); assert.equal(j.niv[u], 2); bien(m.ordena('p1', { q: 'util', u })); assert.equal(j.niv[u], 3); } assert.ok(UTIL.espada.fragua && UTIL.armadura.fragua);
});
test('la armadura de cobre quita 30% del daño y la de hierro 50%', () => { const { m, j } = nuevo(); for (const [n, queda] of [[0, 80], [2, 86], [3, 90]]) { j.vida = 100; j.herido = 0; j.niv.armadura = n; m.hiere(j, 20, j.x + 1, j.y, 'x'); assert.equal(j.vida, queda); } });
test('la mesa de trabajo desbloquea cofre, mesa y silla; los planos, la trampa y el platanar', () => {
  const { m, j } = nuevo(), i0 = llano(m); da(j.bolsa, { madera: 99, piedra: 99, fibra: 99, platano: 9 }); let k = 0; const aqui = () => i0 + N * 2 + 2 + k++; for (const p of ['cofre', 'mesa', 'silla'] as const) no(m.ordena('p1', { q: 'construye', p, i: aqui() }), /mesa de trabajo/); k = 0; bien(m.ordena('p1', { q: 'construye', p: 'banco', i: aqui() })); for (const p of ['cofre', 'mesa', 'silla'] as const) bien(m.ordena('p1', { q: 'construye', p, i: aqui() }));
  no(m.ordena('p1', { q: 'construye', p: 'trampa', i: aqui() }), /Marea/); no(m.ordena('p1', { q: 'construye', p: 'platanar', i: aqui() }), /Herrero/); m.mapa.planos.trampa = m.mapa.planos.platanar = true; k = 0; const otra = () => i0 + N * 6 + 2 + k++; bien(m.ordena('p1', { q: 'construye', p: 'trampa', i: otra() })); bien(m.ordena('p1', { q: 'construye', p: 'platanar', i: otra() }));
});
test('todo lo construido se quita y regresa completo', () => {
  const { m, j } = nuevo(), i0 = llano(m), i = i0 + 4 * N + 6; m.mapa.planos = { trampa: true, platanar: true }; m.tierra('naufragio').cosa[i0] = C.banco;
  for (const p of PIEZAS) { if (p === 'barco') continue; j.bolsa = { ...PIEZA[p].pide }; bien(m.ordena('p1', { q: 'construye', p, i })); assert.deepEqual(j.bolsa, {}, p); bien(m.ordena('p1', { q: 'quita', i })); assert.deepEqual(j.bolsa, PIEZA[p].pide, p); }
  no(m.ordena('p1', { q: 'quita', i }), /construyó/);
});
test('un cuarto cerrado con piso se techa solo y cubre de la tormenta', () => {
  const { m, j } = nuevo(), i0 = llano(m), t = m.tierra('naufragio'), c = i0 + 4 * N + 4; da(j.bolsa, { madera: 200 }); for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) bien(m.ordena('p1', { q: 'construye', p: 'piso', i: c + y * N + x })); assert.equal(t.techo[c], 0);
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.max(Math.abs(x), Math.abs(y)) === 2) bien(m.ordena('p1', { q: 'construye', p: x === 0 && y === 2 ? 'puerta' : 'pared', i: c + y * N + x })); assert.equal(t.techo[c], 1);
  m.mapa.clima = { que: 'tormenta', hasta: 1e9, sigue: 'despejado' }; pasa(m, .1); j.vida = 80; pasa(m, 5); assert.ok(j.vida >= 80); bien(m.ordena('p1', { q: 'quita', i: c + 2 })); pasa(m, .1); const v = j.vida; pasa(m, 5); assert.ok(j.vida < v - 4);
});
test('la tormenta quita vida, salvo junto a la fogata o con una empanada', () => {
  const { m, j } = nuevo(), i0 = llano(m); m.mapa.clima = { que: 'tormenta', hasta: 1e9, sigue: 'despejado' }; pasa(m, 5); assert.ok(j.vida < 96); let v = j.vida; j.efectos.abrigado = 30; pasa(m, 5); assert.ok(j.vida >= v); delete j.efectos.abrigado; v = j.vida; pasa(m, 3); assert.ok(j.vida < v); j.bolsa = { madera: 3, piedra: 2 }; bien(m.ordena('p1', { q: 'construye', p: 'fogata', i: i0 + 4 * N + 6 })); v = j.vida; pasa(m, 5); assert.ok(j.vida >= v - .1);
});
test('navegar con tormenta quita vida, y un arrecife golpea', () => {
  const { m, j } = nuevo(), t = m.tierra('naufragio'); t.cosa[t.orilla] = C.barco; m.mapa.barco = true; m.mapa.clima = { que: 'tormenta', hasta: 1e9, sigue: 'despejado' }; bien(alMar(m)); const v = j.vida; pasa(m, 10); assert.ok(j.vida < v - 9); m.mapa.clima = { que: 'despejado', hasta: 1e9, sigue: 'despejado' }; pasa(m, .1);
  const a = m.carta.arrecifes[0]; j.x = a.x - 6; j.y = a.y; j.vx = j.vy = 0; j.vida = 100; for (let k = 0; k < 60 * 5 && j.vida > 99; k++) { m.camina(j, 1, 0); m.paso(); } assert.ok(j.vida < 97, `quedó en ${j.vida}`); assert.ok(m.sucesos.some(s => s.q === 'encalla'));
});
test('un chango se hace amigo con 3 plátanos, te sigue, te ayuda y viaja contigo', () => {
  const { m, j } = nuevo(), t = m.tierra('naufragio'), a = m.animales.find(q => q.tipo === 'chango')!; j.x = a.x; j.y = a.y + .6; j.bolsa = { platano: 2 }; no(m.ordena('p1', { q: 'dale', c: a.id }), /Pide 3/); j.bolsa.platano = 3; bien(m.ordena('p1', { q: 'dale', c: a.id })); assert.equal(a.dueno, 'p1'); assert.deepEqual(j.bolsa, {});
  const arbol = junto(m, i => t.cosa[i] === C.arbol && VECINOS.filter(([p, q]) => libre(t, i + p + q * N)).length > 2); a.x = j.x; a.y = j.y; j.oficio = { que: 'hacha', hasta: 1e9 }; j.hambre = 100; pasa(m, 12); assert.equal(j.bolsa.madera ?? 0, 0, 'sin orden no trabaja'); bien(m.ordena('p1', { q: 'manda', c: a.id, e: 'ayuda' })); pasa(m, 25); assert.ok((j.bolsa.madera ?? 0) >= 3, `trajo ${j.bolsa.madera}`); void arbol;
  t.cosa[t.orilla] = C.barco; m.mapa.barco = true; j.x = px(t.llegada); j.y = py(t.llegada); a.x = j.x; a.y = j.y; m.mapa.clima.que = 'despejado'; bien(m.ordena('p1', { q: 'zarpa' })); assert.equal(a.isla, 'mar'); arrima(m, 'cobre'); pasa(m, .2); bien(m.ordena('p1', { q: 'desembarca', a: 'cobre' })); assert.equal(a.isla, 'cobre'); assert.ok(lejos(a.x, a.y, j.x, j.y) < 3);
});
/** Un panadero con un chango ya amigo, sin nadie más en la isla. */
function conChango(s = 7, g = 1) { const { m, j } = nuevo(s, g), t = m.tierra('naufragio'), a = m.animales.find(q => q.tipo === 'chango')!; m.animales = m.animales.filter(q => q === a); a.dueno = 'p1'; a.est = 'sigue'; j.hambre = 100; return { m, j, t, a }; }
const conSalida = (t: Tierra, i: number) => VECINOS.filter(([p, q]) => libre(t, i + p + q * N)).length > 2;
test('el chango solo trabaja si se lo mandas, y para cuando le dices', () => {
  const { m, j, t, a } = conChango(); junto(m, i => t.cosa[i] === C.arbol && conSalida(t, i)); a.x = j.x; a.y = j.y; pasa(m, 15); assert.deepEqual(j.bolsa, {}, 'de entrada nomás te sigue'); assert.ok(lejos(a.x, a.y, j.x, j.y) < 3);
  bien(m.ordena('p1', { q: 'manda', c: a.id, e: 'tala' })); assert.ok(m.sucesos.some(s => s.q === 'manda' && s.c === 'tala' && s.n === 1 && s.j === 'p1')); pasa(m, 25); const n = j.bolsa.madera ?? 0; assert.ok(n >= 3, `trajo ${n}`); assert.ok(!j.bolsa.piedra, 'solo lo que se le pidió'); assert.equal(j.oficio, null, 'sin que el panadero haga nada');
  bien(m.ordena('p1', { q: 'manda', c: a.id, e: 'sigue' })); pasa(m, 1); const ya = j.bolsa.madera; pasa(m, 15); assert.equal(j.bolsa.madera, ya, 'dejó de trabajar'); assert.equal(a.orden, undefined);
});
test('a cada chango se le manda lo suyo, o lo mismo a todos', () => {
  const { m, j, t, a } = conChango(), b = { ...structuredClone(a), id: 900, nombre: 'Otro' }, ajeno = { ...structuredClone(a), id: 901, dueno: 'p2' }, libre_ = { ...structuredClone(a), id: 902 }; delete libre_.dueno; m.animales.push(b, ajeno, libre_); junto(m, i => t.cosa[i] === C.roca && conSalida(t, i)); for (const q of [a, b]) { q.x = j.x; q.y = j.y; }
  bien(m.ordena('p1', { q: 'manda', c: b.id, e: 'pica' })); assert.equal(a.orden, undefined); assert.equal(b.orden, 'pica'); pasa(m, 25); assert.ok((j.bolsa.piedra ?? 0) >= 1, `trajo ${j.bolsa.piedra}`);
  bien(m.ordena('p1', { q: 'manda', c: -1, e: 'junta' })); assert.deepEqual([a.orden, b.orden, ajeno.orden, libre_.orden], ['junta', 'junta', undefined, undefined]); assert.equal(m.sucesos.findLast(s => s.q === 'manda')!.n, 2);
  no(m.ordena('p1', { q: 'manda', c: ajeno.id, e: 'tala' }), /no es tuyo/); no(m.ordena('p1', { q: 'manda', c: libre_.id, e: 'tala' }), /no es tuyo/); no(m.ordena('p1', { q: 'manda', c: a.id, e: 'baila' as 'tala' }), /no la entiende/); no(m.ordena('p1', { q: 'manda', c: a.id, e: 'constructor' as 'tala' }), /no la entiende/); assert.equal(a.orden, 'junta');
  m.animales = [ajeno]; no(m.ordena('p1', { q: 'manda', c: -1, e: 'tala' }), /No tienes changos/);
});
test('el que se queda cuida su lugar, espanta jabalíes y no se sube al barco', () => {
  const { m, j, t, a } = conChango(); j.x = px(t.llegada); j.y = py(t.llegada); a.x = j.x + .3; a.y = j.y; bien(m.ordena('p1', { q: 'manda', c: a.id, e: 'espera' })); pasa(m, 3); const x = a.x, y = a.y; assert.equal(a.est, 'espera'); assert.ok(lejos(x, y, j.x, j.y) < 2.5, 'se queda donde se lo pidieron'); assert.ok(libre(t, a.casa!));
  const lejitos = t.suelo.findIndex((s, i) => libre(t, i) && lejos(px(i), py(i), a.x, a.y) > 24 && !t.zona[i] && s > 2); j.x = px(lejitos); j.y = py(lejitos); pasa(m, 6); assert.ok(lejos(a.x, a.y, x, y) < .8, 'no lo sigue ni lo alcanza de un brinco');
  // Un jabalí se mete a su lugar: lo golpea y luego regresa.
  const sitio = [...Array(N * N).keys()].find(i => libre(t, i) && lejos(px(i), py(i), a.x, a.y) < 3.4 && lejos(px(i), py(i), a.x, a.y) > 2.2)!, ja = { ...structuredClone(a), id: 950, tipo: 'jabali' as const, x: px(sitio), y: py(sitio), vida: 4, max: 4, est: 'aturde' as const, t: 30 }; delete ja.dueno; delete ja.orden; m.mapa.t = 200; j.efectos.sigiloso = 999; m.animales.push(ja); pasa(m, 8); assert.ok(!m.animales.includes(ja), 'espantó al jabalí'); pasa(m, 5); assert.ok(lejos(a.x, a.y, px(a.casa!), py(a.casa!)) < 1.2, 'volvió a su lugar'); delete j.efectos.sigiloso; m.mapa.t = 300;
  // El barco se va sin él, y al volver lo llama desde donde sea.
  t.cosa[t.orilla] = C.barco; m.mapa.barco = true; j.x = px(t.llegada); j.y = py(t.llegada); m.mapa.clima = { que: 'despejado', hasta: 1e9, sigue: 'despejado' }; bien(m.ordena('p1', { q: 'zarpa' })); assert.equal(a.isla, 'naufragio'); assert.equal(m.sucesos.findLast(s => s.q === 'zarpa')!.n, 1); no(m.ordena('p1', { q: 'manda', c: a.id, e: 'sigue' }), /baja a tierra/); arrima(m, 'naufragio'); pasa(m, .2); bien(m.ordena('p1', { q: 'desembarca', a: 'naufragio' })); j.x = px(lejitos); j.y = py(lejitos); bien(m.ordena('p1', { q: 'manda', c: a.id, e: 'sigue' })); pasa(m, 1); assert.ok(lejos(a.x, a.y, j.x, j.y) < 3, 'viene cuando lo llamas');
});
test('el chango alcanza lo que tiene enfrente, venga de donde venga', () => {
  const { m, j, t, a } = conChango(), i = [...Array(N * N).keys()].find(i => i > N * 8 && i < N * 88 && [-3, -2, -1, 0, 1, 2, 3].every(q => [-3, -2, -1, 0, 1, 2, 3].every(p => libre(t, i + p + q * N) && !t.zona[i + p + q * N])))!; for (let q = -9; q <= 9; q++) for (let p = -9; p <= 9; p++) { const k = i + p + q * N; if (t.cosa[k] === C.arbol || t.cosa[k] === C.palmera_sola) t.cosa[k] = 0; }
  for (const [p, q] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 0], [0, 1], [2, 2], [-3, 1]]) { j.x = a.x = px(i); j.y = a.y = py(i); const k = i + p + q * N, n = j.bolsa.madera ?? 0; t.cosa[k] = C.arbol; bien(m.ordena('p1', { q: 'manda', c: -1, e: 'tala' })); pasa(m, 12); assert.ok((j.bolsa.madera ?? 0) > n, `no alcanzó el árbol en ${p},${q}`); t.cosa[k] = 0; }
});
test('los changos nacen con nombres distintos', () => { for (const s of [1, 7, 42, 500]) { const { m } = nuevo(s, 2), l = m.animales.filter(a => a.tipo === 'chango' && a.isla === 'naufragio').map(a => a.nombre); assert.ok(l.length); assert.equal(new Set(l).size, l.length, l.join()); } });
test('las órdenes se guardan, y los changos de antes abren tranquilos', () => {
  const { m, a } = conChango(); bien(m.ordena('p1', { q: 'manda', c: a.id, e: 'espera' })); const casa = a.casa, g = JSON.parse(JSON.stringify(m.guarda(5))) as MapaGuardado, d = abreMapa(g).changos.find(q => q.dueno === 'p1')!; assert.equal(d.orden, 'espera'); assert.equal(d.casa, casa);
  g.changos = g.changos.map(q => [q[0], q[1], q[2], q[3], q[4], q[5], 0]); assert.equal(abreMapa(g).changos.find(q => q.dueno === 'p1')!.orden, undefined); g.changos[0][6] = 77; assert.equal(abreMapa(g).changos[0].orden, undefined);
});
test('pescar da 1, y 2 si llueve', () => { const { m, j } = nuevo(), t = m.tierra('naufragio'); no(m.ordena('p1', { q: 'pesca', i: t.orilla }), /caña/); j.niv.cana = 1; bien(m.ordena('p1', { q: 'pesca', i: t.orilla })); pasa(m, 5); assert.equal(j.bolsa.pescado, 1); m.mapa.clima = { que: 'lluvia', hasta: 1e9, sigue: 'despejado' }; bien(m.ordena('p1', { q: 'pesca', i: t.orilla })); pasa(m, 5); assert.equal(j.bolsa.pescado, 3); });
test('los isleños cambian lo acordado y dan los dos planos', () => {
  assert.deepEqual(ISLENO.marea.tratos, [{ da: { pan: 2 }, recibe: { cobre: 3 } }, { da: { pescado: 3 }, recibe: { cobre: 2 } }, { da: { pan: 1 }, recibe: { vino: 1 } }, { da: { pan: 3 }, plano: 'trampa' }]); assert.deepEqual(ISLENO.herrero.tratos, [{ da: { pan: 2 }, recibe: { hierro: 2 } }, { da: { empanada: 1 }, recibe: { hierro: 3 } }, { da: { vino: 1 }, recibe: { hierro: 2 } }, { da: { pan_bayas: 2 }, plano: 'platanar' }]);
  for (const [s, g] of [[7, 2], [7, 3], [42, 3], [99, 3]]) { const { m, j } = nuevo(s, g); for (const o of ['chela', 'marea', 'herrero'] as const) { const q = m.aldea.trato[o]; j.isla = q.isla; assert.equal(m.marchante(j.isla), q); assert.ok(m.saludo(o).length > 3); const t = m.tierra(j.isla); j.x = px(t.gente); j.y = py(t.gente) + 1; for (let n = 0; n < 4; n++) { const r = q.tratos[n]; j.bolsa = {}; no(m.ordena('p1', { q: 'trueca', o, n }), /falta/); j.bolsa = { ...r.da }; bien(m.ordena('p1', { q: 'trueca', o, n })); assert.deepEqual(j.bolsa, r.recibe ?? {}); if (r.plano) assert.equal(m.mapa.planos[r.plano], true); } } assert.deepEqual(m.mapa.planos, { trampa: true, platanar: true }); }
});
test('el Puerto del Traidor solo abre con las 3 hojas', () => {
  const { m, j } = nuevo(); m.mapa.barco = true; m.mapa.clima.hasta = 1e9; const t0 = m.tierra('naufragio'); t0.cosa[t0.orilla] = C.barco; assert.equal(BITACORA.length, 3);
  for (const isla of ['naufragio', 'cobre', 'hierro'] as const) { if (j.isla !== isla) bien(viajaA(m, isla)); no(viajaA(m, 'puerto'), /hojas/); arrima(m, isla); bien(m.ordena('p1', { q: 'desembarca', a: isla })); const i = junto(m, k => m.tierra(isla).cosa[k] === C.botella); bien(m.ordena('p1', { q: 'botella', i })); } bien(viajaA(m, 'puerto')); assert.equal(j.isla, 'puerto');
});
test('Don Rancio tiene 80 de vida y pega 18; vencerlo gana y deja seguir', () => {
  const { m, j } = nuevo(); j.isla = 'puerto'; m.mapa.donde.p1 = { isla: 'puerto', x: 0, y: 0 }; const p = guardaPanadero(j); m.sale('p1'); m.mapa.donde.p1 = { isla: 'puerto', x: px(m.tierra('puerto').gente), y: py(m.tierra('puerto').gente) + 2 }; const k = m.entra(p), a = m.animales.find(q => q.tipo === 'rancio')!; assert.equal(a.vida, 80); m.lastima(a, 10, 0, 0, k); assert.equal(a.vida, 80, 'no se le pega antes del reto');
  bien(m.ordena('p1', { q: 'reta' })); let peor = 0; for (let s = 0; s < 60 * 40 && !peor; s++) { m.paso(); peor = Math.max(0, ...m.sucesos.filter(q => q.q === 'golpe').map(q => q.n!)); } assert.ok(peor === 18 || peor === 9, `pegó ${peor}`); k.vida = 100; a.est = 'busca'; const v = a.vida; m.lastima(a, 200, k.x, k.y, k); assert.equal(a.vida, v, 'se cubre con la charola'); a.est = 'aturde'; a.abierto = 0; m.lastima(a, 200, k.x, k.y, k); assert.equal(a.vida, v - 14); a.vida = 5; a.abierto = 0; a.est = 'aturde'; m.lastima(a, 200, k.x, k.y, k); assert.equal(m.mapa.vencio, true); assert.equal(a.est, 'vencido'); assert.ok(m.sucesos.some(q => q.q === 'gana')); assert.equal(m.fin, null); pasa(m, 3); assert.equal(k.caido, false);
});
test('morir sin cofre termina la partida', () => { const { m, j } = nuevo(); m.hiere(j, 500, j.x + 1, j.y, 'jabali'); assert.ok(j.caido); assert.deepEqual(m.fin, { causa: 'jabali' }); });
test('con cofre despiertas junto a él: lo guardado se queda, la mochila se pierde y las herramientas siguen', () => {
  const { m, j } = nuevo(), i0 = llano(m), i = i0 + 4 * N + 6; m.tierra('naufragio').cosa[i0] = C.banco; j.niv.hacha = 2; j.bolsa = { madera: 8, fibra: 2, pan: 5, cobre: 4 }; bien(m.ordena('p1', { q: 'construye', p: 'cofre', i })); bien(m.ordena('p1', { q: 'guarda', i, c: 'pan', n: 3 })); j.x += 20; j.y += 3; m.hiere(j, 500, j.x + 1, j.y, 'jabali'); assert.equal(m.fin, null); pasa(m, 4); assert.equal(j.caido, false); assert.ok(lejos(j.x, j.y, px(i), py(i)) < 2.5); assert.deepEqual(j.bolsa, {}); assert.equal(j.niv.hacha, 2); assert.deepEqual(m.tierra('naufragio').cofres.get(i), { pan: 3 });
});
test('de noche llegan jabalíes que atacan y al amanecer se van', () => {
  const { m, j } = nuevo(); llano(m); m.mapa.t = DIA; m.mapa.clima.hasta = 1e9; pasa(m, 45, () => { j.hambre = 100; if (j.vida < 50) j.vida = 100; }); assert.ok(m.animales.some(a => a.tipo === 'jabali')); assert.ok(m.sucesos.some(s => s.q === 'golpe')); m.mapa.t = VUELTA - .5; pasa(m, 8, () => { j.vida = 100; }); assert.ok(!m.animales.some(a => a.tipo === 'jabali'));
});
test('los jabalíes no cruzan puertas ni se acercan a la fogata, y caen en la trampa', () => {
  const { m, j } = nuevo(), i0 = llano(m), t = m.tierra('naufragio'), c = i0 + 4 * N + 4; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const i = c + y * N + x; t.piso[i] = 1; if (Math.max(Math.abs(x), Math.abs(y)) === 2) t.cosa[i] = x === 0 && y === 2 ? C.puerta : C.pared; } j.x = px(c); j.y = py(c); m.mapa.t = DIA; m.mapa.clima.hasta = 1e9; pasa(m, 75, () => { j.hambre = 90; }); assert.equal(j.vida, 100); assert.ok(!m.sucesos.some(s => s.q === 'golpe'));
  // Encerrado en trampas: la primera que pisa le duele.
  m.animales = m.animales.filter(a => a.tipo !== 'jabali'); m.animales.push({ id: 999, tipo: 'jabali', isla: 'naufragio', x: px(i0 + 2), y: py(i0 + 2), dir: 0, vida: 30, max: 30, est: 'busca', t: 1, anda: false, herido: 0, ex: 0, ey: 0, cansa: 0 }); t.cosa[i0 + 2] = C.trampa; m.mapa.t = DIA + 5; pasa(m, .1); assert.equal(m.animales.find(a => a.id === 999)!.vida, 30 - PIEZA.trampa.duele!);
});
test('dormir en la cama salta a la mañana, solo de noche', () => { const { m, j } = nuevo(), i0 = llano(m), i = i0 + 4 * N + 6; da(j.bolsa, { madera: 6, fibra: 4 }); bien(m.ordena('p1', { q: 'construye', p: 'cama', i })); no(m.ordena('p1', { q: 'duerme', i }), /sueño/); m.mapa.t = DIA + 1; bien(m.ordena('p1', { q: 'duerme', i })); pasa(m, 2); assert.equal(m.dia, 2); assert.ok(m.hora < 3); });
test('el trigal da 3 trigos y con lluvia crece más rápido', () => { const { m, j } = nuevo(), i0 = llano(m), i = i0 + 4 * N + 5; da(j.bolsa, { madera: 2, fibra: 3 }); bien(m.ordena('p1', { q: 'construye', p: 'trigal', i })); no(m.ordena('p1', { q: 'pica', i }), /listo/); m.mapa.clima = { que: 'lluvia', hasta: 1e9, sigue: 'despejado' }; pasa(m, 39); bien(m.ordena('p1', { q: 'pica', i })); assert.equal(j.bolsa.trigo, 3); });
test('el mapa y el panadero se guardan y se abren igual', () => {
  const { m, j } = nuevo(), i0 = llano(m); da(j.bolsa, { madera: 60, piedra: 20, fibra: 9, pan: 2 }); m.ordena('p1', { q: 'construye', p: 'banco', i: i0 + 4 * N + 6 }); m.ordena('p1', { q: 'construye', p: 'cofre', i: i0 + 3 * N + 6 }); m.ordena('p1', { q: 'guarda', i: i0 + 3 * N + 6, c: 'pan', n: 2 }); const a = m.animales[0]; a.dueno = 'p1'; pasa(m, 20);
  const g = JSON.parse(JSON.stringify(m.guarda(5))), p = JSON.parse(JSON.stringify(guardaPanadero(j, 5))), o = new Motor(abreMapa(g)), k = o.entra(p); assert.deepEqual(o.tierra('naufragio').cosa, m.tierra('naufragio').cosa); assert.deepEqual(o.tierra('naufragio').cofres.get(i0 + 3 * N + 6), { pan: 2 }); assert.ok(lejos(k.x, k.y, j.x, j.y) < .1); assert.equal(o.animales.filter(q => q.dueno === 'p1').length, 1); assert.ok(JSON.stringify(g).length < 12000, `pesa ${JSON.stringify(g).length}`); assert.deepEqual(JSON.parse(JSON.stringify(o.guarda(5))), g); assert.throws(() => abreMapa({} as never));
});
test('un panadero lleva sus cosas a otro mapa, y dos juegan en el mismo', () => {
  const { m, j } = nuevo(); j.niv.pico = 3; j.bolsa = { pan: 4 }; const otro = new Motor(nuevoMapa('m2', 'El de Beto', 99)), b = otro.entra(nuevoPanadero('p2', 'Beto', { piel: 0, pelo: 1, ropa: 2 })), v = otro.entra(guardaPanadero(j), true); assert.equal(v.niv.pico, 3); assert.equal(v.bolsa.pan, 4); pasa(otro, 5); otro.hiere(v, 500, v.x + 1, v.y, 'jabali'); assert.equal(otro.fin, null, 'queda alguien de pie'); pasa(otro, 9); assert.equal(v.caido, false); assert.deepEqual(v.bolsa, {}); otro.hiere(b, 500, b.x + 1, b.y, 'x'); v.herido = 0; otro.hiere(v, 500, v.x + 1, v.y, 'x'); assert.ok(otro.fin); m.sale('p1'); assert.equal(m.gente.size, 0);
});
test('el botón escoge lo que tienes enfrente y dice por qué no', () => {
  const { m, j } = nuevo(), i0 = llano(m), t = m.tierra('naufragio'), c = i0 + 4 * N + 4; j.x = px(c); j.y = py(c); t.cosa[c + 1] = C.arbol; t.cosa[c - 1] = C.pena; j.dir = 0; assert.equal(blanco(m, j, null)!.verbo, 'Talar'); j.dir = Math.PI; const b = blanco(m, j, null)!; assert.equal(b.verbo, 'Picar'); assert.match(b.no!, /pico de piedra/); assert.equal(blanco(m, j, [px(c + 1), py(c + 1)])!.verbo, 'Talar'); j.bolsa = { baya: 2, pan: 1 }; j.hambre = 92; assert.equal(bocado(j), 'baya'); j.hambre = 40; assert.equal(bocado(j), 'pan');
});
test('nadie atraviesa paredes ni el agua', () => { const { m, j } = nuevo(3), t = m.tierra('naufragio'); let s = 9; for (let k = 0; k < 60 * 120; k++) { if (k % 40 === 0) s = (s * 7 + 3) % 97; m.camina(j, Math.cos(s), Math.sin(s)); m.paso(); j.hambre = 100; j.vida = 100; assert.ok(libre(t, ij(j.x, j.y)), `paso ${k}`); } });
test('misma semilla y mismas órdenes, mismo juego', () => { const juega = () => { const { m, j } = nuevo(21); for (let k = 0; k < 60 * 200; k++) { m.camina(j, Math.cos(k / 90), Math.sin(k / 130)); if (k % 30 === 0) { const b = blanco(m, j, null); if (b?.orden && !b.no) m.ordena('p1', b.orden); } m.paso(); } return JSON.stringify(m.guarda(1)) + JSON.stringify(guardaPanadero(j, 1)); }; assert.equal(juega(), juega()); });
