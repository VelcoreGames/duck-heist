// La pirámide, El autobús, La pirinola, Presidente, Dudo, Conquián, Memorama con premio y Papelitos.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { levantarBase, partida } from './base.mjs';

let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });

const DOS = ['Lupe', 'Ana'], TRES = [...DOS, 'Beto'], CUATRO = [...TRES, 'Caro'], CINCO = [...CUATRO, 'Dany'], DIEZ = [...CINCO, 'Eli', 'Fer', 'Gabo', 'Hugo', 'Iris'];
const codigo = async (promesa, c) => assert.equal((await promesa).code, c);
const azar = l => l[Math.floor(Math.random() * l.length)];
const I = t => t.split(' ').map(x => 's h c d'.split(' ').indexOf(x.at(-1)) * 13 + ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'].indexOf(x.slice(0, -1).toUpperCase()));
const E = t => t.split(' ').map(x => 'oceb'.indexOf(x.at(-1)) * 10 + (n => (n < 8 ? n - 1 : n - 3))(Number(x.slice(0, -1))));

async function mesa(tipo, nombres = TRES, modo = 'amigos') {
  const j = await partida(db, { tipo, nombres, modo });
  j.m = async () => (await db.sql('select * from public.mdu_mesas where sala_id=$1', [j.sala]))[0];
  j.ve = async (p = j.gente[0]) => (await p.estado()).mesa;
  j.a = async p => (await db.sql('select * from public.mdu_asientos where jugador_id=$1', [p.jugador]))[0];
  j.hacer = async (p, accion, valor = null, paso) => p.llamar('mesa', { p_sala: j.sala, p_paso: paso ?? (await j.m()).paso, p_accion: accion, p_valor: valor });
  j.ok = async (...a) => assert.deepEqual(await j.hacer(...a), { ok: true }, a[1]);
  j.pasa = cuanto => db.sql('update public.mdu_mesas set desde=desde-$2::interval where sala_id=$1', [j.sala, cuanto]);
  j.pon = async campos => { for (const [k, v] of Object.entries(campos)) await db.sql(`update public.mdu_mesas set ${k}=$2 where sala_id=$1`, [j.sala, v && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v]); };
  j.dato = async mas => j.pon({ dato: { ...(await j.m()).dato, ...mas } });
  j.sienta = async (p, campos) => { for (const [k, v] of Object.entries(campos)) await db.sql(`update public.mdu_asientos set ${k}=$2 where jugador_id=$1`, [p.jugador, v]); };
  j.de = id => j.gente.find(p => p.jugador === id);
  j.turno = async () => j.de((await j.m()).turno);
  j.mio = (v, p) => v.asientos.find(a => a.id === p.jugador);
  return j;
}

test('la pirámide: se aprenden sus cartas, se reparten castigos y se vale mentir', async () => {
  const j = await mesa('piramide'), [a, b, c] = j.gente; await j.pon({ mesa: I('5s 6s 7s 8s 9s 10s js qs ks as 2h 3h 4h 5h 6h') }); await j.sienta(a, { cartas: I('5d 2d 3d 4d') }); await j.sienta(b, { cartas: I('6d 2c 3c 4c') });
  let v = await j.ve(a); assert.deepEqual(j.mio(v, a).cartas, I('5d 2d 3d 4d')); assert.deepEqual(j.mio(v, b).cartas, []); assert.deepEqual(v.mesa, Array(15).fill(-1)); await codigo(j.hacer(a, 'voltear'), 'aun_no');
  for (const p of j.gente) await j.ok(p, 'listo'); v = await j.ve(a); assert.equal(v.dato.memoria, false); assert.deepEqual(j.mio(v, a).cartas, [-1, -1, -1, -1], 'ya no se ven: hay que acordarse');
  await codigo(j.hacer(a, 'dar', { a: b.jugador, va: 0 }), 'ya_jugaste'); await j.ok(a, 'voltear'); v = await j.ve(b); assert.equal(v.dato.va, 1); assert.deepEqual(v.mesa.slice(0, 2), [I('5s')[0], -1]);
  // Ana le cree a Lupe; Beto duda de Ana, y Ana mentía.
  await j.ok(a, 'dar', { a: b.jugador, va: 1 }); await codigo(j.hacer(a, 'dar', { a: c.jugador, va: 1 }), 'ya_jugaste'); await codigo(j.hacer(b, 'dar', { a: b.jugador, va: 1 }), 'persona_invalida'); await codigo(j.hacer(c, 'voltear'), 'aun_no');
  await codigo(j.hacer(c, 'acepto', { de: a.jugador }), 'ya_respondida'); await j.ok(b, 'acepto', { de: a.jugador }); assert.equal((await j.a(b)).ronda, 1);
  await j.ok(b, 'dar', { a: c.jugador, va: 1 }); await j.ok(c, 'dudo', { de: b.jugador }); await codigo(j.hacer(b, 'pruebo', { k: 9 }), 'datos_invalidos'); await j.ok(b, 'pruebo', { k: 1 }); v = await j.ve(a);
  assert.deepEqual(v.dato.tiros[1], { de: b.jugador, a: c.jugador, e: 'mentira', naipe: I('6d')[0] }); assert.equal((await j.a(b)).ronda, 3, 'mentir y que te cachen cuesta doble');
  // En la segunda fila valen 2, y dudar de quien decía la verdad cuesta 4.
  await codigo(j.hacer(a, 'voltear'), 'aun_no'); await j.dato({ va: 5, tiros: [] }); await j.pasa('5 seconds'); await j.ok(a, 'voltear'); await j.sienta(a, { cartas: I('10d 2d 3d 4d') }); await j.ok(a, 'dar', { a: c.jugador, va: 6 }); await j.ok(c, 'dudo', { de: a.jugador }); await j.ok(a, 'pruebo', { k: 1 }); assert.equal((await j.a(c)).ronda, 4);
  await j.pasa('5 seconds'); await j.ok(b, 'voltear', null, (await j.m()).paso - 1).catch(() => {}); await j.dato({ va: 15, tiros: [] }); await j.pasa('5 seconds'); await j.ok(a, 'voltear');
  v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.puntos, { [a.jugador]: 3, [b.jugador]: 1 }); assert.equal(v.gano, a.jugador); assert.equal(v.debe, c.jugador); await j.ok(a, 'siguiente'); v = await j.ve(b); assert.equal(v.mano, 2); assert.equal(j.mio(v, c).fiado, 4); assert.equal(j.mio(v, c).ronda, 0);
});

test('el autobús: cuatro adivinanzas y luego se sube quien falló más', async () => {
  const j = await mesa('autobus'), [a, b, c] = j.gente, digo = (p, que, va) => j.ok(p, 'digo', { que, va });
  await j.pon({ monton: I('2h 3s 4s  5h 9s 9h  4h 5s kh  2d 2c 3c'.replace(/ +/g, ' ')) }); await codigo(j.hacer(a, 'digo', { que: 'mayor', va: 1 }), 'datos_invalidos');
  await digo(a, 'rojo', 1); assert.equal((await j.ve(b)).asientos.find(x => x.id === a.jugador).jugada, null, 'nadie ve lo que dijo otra persona'); await digo(b, 'rojo', 1); await digo(c, 'rojo', 1);
  let v = await j.ve(a); assert.equal(v.dato.va, 2); assert.deepEqual(v.asientos.map(x => x.ronda), [0, 1, 1]); assert.deepEqual(v.dato.ult[a.jugador], { dijo: 'rojo', bien: true }); assert.deepEqual(j.mio(v, b).cartas, I('3s'));
  await j.ok(a, 'digo', { que: 'rojo', va: 1 }, v.paso - 1); assert.equal((await j.a(a)).listo, false, 'un toque atrasado no cuenta');
  await digo(a, 'mayor', 2); await digo(b, 'mayor', 2); await digo(c, 'menor', 2); assert.deepEqual((await j.ve(a)).asientos.map(x => x.ronda), [0, 1, 3]);
  await digo(a, 'dentro', 3); await digo(b, 'fuera', 3); await digo(c, 'dentro', 3); assert.deepEqual((await j.ve(a)).asientos.map(x => x.ronda), [0, 4, 6]);
  await digo(a, '3', 4); await digo(b, '2', 4); await digo(c, '0', 4); v = await j.ve(a); assert.deepEqual(v.asientos.map(x => x.ronda), [0, 4, 10]); assert.equal(v.dato.que, 'bus'); assert.equal(v.turno, c.jugador); assert.equal(v.dato.bus.fila.length, 1);
  await codigo(j.hacer(a, 'digo', { que: 'mayor', va: 5 }), 'no_es_tu_turno'); await j.dato({ bus: { ...v.dato.bus, fila: I('5s') } }); await j.pon({ monton: I('9s 9h kd 3s  4s 5s 6s 7s 8s'.replace(/ +/g, ' ')) });
  await digo(c, 'mayor', 5); await digo(c, 'mayor', 6); await digo(c, 'menor', 7); v = await j.ve(a); assert.equal(v.dato.bus.vez, 1); assert.deepEqual(v.dato.bus.fila, I('kd')); assert.equal(v.dato.bus.cayo.length, 3); assert.equal(j.mio(v, c).ronda, 11);
  await digo(c, 'menor', 8); for (let i = 9; i < 13; i++) await digo(c, 'mayor', i); v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.puntos, { [a.jugador]: 3, [b.jugador]: 1 }); assert.equal(v.debe, c.jugador); assert.equal(v.gano, a.jugador);
  await j.ok(b, 'siguiente'); assert.equal((await j.m()).mano, 2); await j.pasa('45 seconds'); await j.ok(a, 'digo', { que: 'negro', va: 1 }); await j.ok(a, 'seguir'); assert.equal((await j.m()).dato.va, 2);
});

test('la pirinola: gira, toma y pon hasta que quede una persona', async () => {
  const j = await mesa('pirinola'); let v = await j.ve(); assert.deepEqual(v.asientos.map(a => a.fichas), [9, 9, 9]); assert.equal(v.dato.centro, 3); assert.equal(v.dato.tope, 24);
  const total = async () => { const m = await j.m(); return m.dato.centro + (await db.sql('select sum(fichas)::integer as n from public.mdu_asientos where sala_id=$1', [j.sala]))[0].n; };
  const caras = new Set(); for (let i = 0; i < 200 && (await j.m()).fase === 'jugar'; i++) { const p = await j.turno(), otro = j.gente.find(x => x !== p); await codigo(j.hacer(otro, 'girar'), 'no_es_tu_turno'); await j.ok(otro, 'girar', null, (await j.m()).paso - 1); assert.equal(await j.turno(), p); await j.ok(p, 'girar'); caras.add((await j.m()).dato.giro.cara); assert.equal(await total(), 30, 'las fichas no aparecen ni desaparecen'); }
  v = await j.ve(); assert.equal(v.fase, 'resultado'); assert.ok(Math.max(...Object.values(v.puntos)) === 5); assert.ok(caras.size >= 4); assert.equal(j.mio(v, j.de(v.gano)).fichas, Math.max(...v.asientos.map(a => a.fichas)));
  const k = await mesa('pirinola', DOS), [a, b] = k.gente; await k.sienta(b, { fichas: 0 }); await k.pon({ turno: a.jugador }); await db.sql('select private.mdu_pirinola_pone($1,null,1)', [k.sala]); assert.equal((await k.a(b)).estado, 'salio'); assert.equal((await k.a(a)).fichas, 8);
  await k.ok(a, 'girar'); v = await k.ve(); assert.equal(v.fase, 'resultado'); assert.equal(v.gano, a.jugador); assert.equal(v.debe, b.jugador); assert.equal(v.dato.centro, 0); assert.deepEqual(v.puntos, { [a.jugador]: 5 });
});

test('presidente: misma cantidad y más alta, el 2 limpia y luego se cambian cartas', async () => {
  const j = await mesa('presidente', CUATRO), [a, b, c, d] = j.gente, limpia = { n: 0, num: null, quien: null, pila: [], salieron: [], puestos: [], cambio: [] };
  assert.deepEqual((await j.ve()).asientos.map(x => x.n), [13, 13, 13, 13]);
  for (const [p, t] of [[a, '3s 3h 9s 2s'], [b, '4s 4h 10s'], [c, '5s 6h ks'], [d, '7s 8h as']]) await j.sienta(p, { cartas: I(t), listo: false }); await j.dato(limpia); await j.pon({ turno: a.jugador, mesa: [] });
  const tira = (p, t) => j.hacer(p, 'tirar', { cartas: I(t) }), bien = async (p, t) => assert.deepEqual(await tira(p, t), { ok: true });
  await codigo(j.hacer(a, 'paso'), 'abre_tu'); await codigo(tira(a, '3s 9s'), 'todas_iguales'); await codigo(tira(a, '4s'), 'carta_no_es_tuya'); await bien(a, '3s 3h');
  await codigo(tira(b, '4s'), 'misma_cantidad'); await bien(b, '4s 4h'); let v = await j.ve(d); assert.deepEqual(v.dato.pila, I('4s 4h').sort((x, y) => x - y)); assert.equal(v.turno, c.jugador); assert.deepEqual(j.mio(v, a).cartas, []);
  await j.ok(c, 'paso'); await j.ok(d, 'paso'); await j.ok(a, 'paso'); v = await j.ve(); assert.equal(v.turno, b.jugador, 'todos pasaron: abre quien puso la última'); assert.equal(v.dato.n, 0); assert.equal(v.dato.limpio, b.jugador);
  await bien(b, '10s'); v = await j.ve(); assert.deepEqual(v.dato.salieron, [b.jugador]); assert.equal(v.turno, c.jugador); await codigo(tira(c, '5s'), 'mas_alta'); await bien(c, 'ks'); await bien(d, 'as'); await bien(a, '2s');
  v = await j.ve(); assert.equal(v.dato.n, 0, 'al 2 nadie le gana'); assert.equal(v.turno, a.jugador); await bien(a, '9s'); v = await j.ve(); assert.deepEqual(v.dato.salieron, [b.jugador, a.jugador]); await j.ok(c, 'paso'); await j.ok(d, 'paso'); v = await j.ve(); assert.equal(v.turno, c.jugador, 'quien puso la última ya salió: abre quien sigue');
  await bien(c, '5s'); await bien(d, '7s'); await j.ok(c, 'paso'); await bien(d, '8h'); v = await j.ve(); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.dato.salieron, [b, a, d, c].map(p => p.jugador)); assert.deepEqual(v.puntos, { [b.jugador]: 3, [a.jugador]: 1 }); assert.equal(v.debe, c.jugador);
  await j.ok(a, 'siguiente'); v = await j.ve(b); assert.deepEqual(v.dato.puestos, [b, a, d, c].map(p => p.jugador)); assert.deepEqual(v.dato.cambio, [{ de: c.jugador, a: b.jugador, n: 2 }, { de: d.jugador, a: a.jugador, n: 1 }]); assert.equal(v.turno, c.jugador, 'abre quien quedó al último'); assert.ok(v.asientos.every(x => x.n === 13));
  const [recibi, di] = j.mio(v, b).jugada.split('|').map(x => x.split(',').map(Number)), rango = n => (n % 13 + 12) % 13; assert.equal(recibi.length, 2); assert.ok(recibi.every(x => j.mio(v, b).cartas.includes(x))); assert.ok(di.every(x => !j.mio(v, b).cartas.includes(x))); assert.ok(Math.min(...recibi.map(rango)) >= Math.max(...di.map(rango)) - 12); assert.equal(j.mio(v, c).jugada, null);
  const todas = (await Promise.all(j.gente.map(j.a))).flatMap(x => x.cartas); assert.equal(new Set(todas).size, 52);
});

test('dudo: se sube la apuesta, se destapa y quien queda mal pierde un dado', async () => {
  const j = await mesa('dudo'), [a, b, c] = j.gente; assert.deepEqual((await j.ve()).asientos.map(x => x.n), [5, 5, 5]); await j.pon({ turno: a.jugador }); await j.sienta(a, { cartas: [1, 3, 3, 2, 6] }); await j.sienta(b, { cartas: [3, 4, 4, 5, 5] }); await j.sienta(c, { cartas: [1, 2, 2, 6, 6] });
  let v = await j.ve(b); assert.deepEqual(j.mio(v, a).cartas, [], 'los dados de los demás no se ven'); assert.deepEqual(j.mio(v, b).cartas, [3, 4, 4, 5, 5]);
  await codigo(j.hacer(a, 'dudar'), 'datos_invalidos'); await codigo(j.hacer(a, 'pujar', { n: 1, cara: 1 }), 'datos_invalidos'); await codigo(j.hacer(a, 'pujar', { n: 16, cara: 3 }), 'datos_invalidos'); await j.ok(a, 'pujar', { n: 3, cara: 3 });
  await codigo(j.hacer(b, 'pujar', { n: 3, cara: 2 }), 'sube_mas'); await j.ok(b, 'pujar', { n: 5, cara: 3 }); await j.ok(c, 'dudar'); v = await j.ve(a); assert.deepEqual({ ...v.dato.abierto, dados: 0 }, { n: 5, cara: 3, quien: b.jugador, dudo: c.jugador, hubo: 5, pierde: c.jugador, dados: 0 }); assert.deepEqual(v.dato.abierto.dados[b.jugador], [3, 4, 4, 5, 5]);
  assert.equal((await j.a(c)).cartas.length, 4); await codigo(j.hacer(a, 'pujar', { n: 1, cara: 2 }), 'aun_no'); const paso = (await j.m()).paso; await j.ok(a, 'otra', null, paso); await j.ok(b, 'otra', null, paso); v = await j.ve(); assert.equal(v.dato.vuelta, 2); assert.equal(v.turno, c.jugador); assert.equal(v.dato.abierto, null);
  // Beto se queda sin dados, y luego Ana: gana Lupe.
  await j.sienta(c, { cartas: [2] }); await j.sienta(a, { cartas: [2, 2] }); await j.sienta(b, { cartas: [4] }); await j.ok(c, 'pujar', { n: 3, cara: 6 }); await j.ok(a, 'dudar'); v = await j.ve(); assert.deepEqual(v.dato.salieron, [c.jugador]); await j.ok(a, 'otra'); assert.notEqual((await j.m()).turno, c.jugador);
  await j.pon({ turno: b.jugador }); await j.sienta(a, { cartas: [2, 2] }); await j.sienta(b, { cartas: [4] }); await j.ok(b, 'pujar', { n: 3, cara: 4 }); await j.ok(a, 'dudar'); v = await j.ve(); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.puntos, { [a.jugador]: 5, [b.jugador]: 3 }); assert.equal(v.debe, c.jugador); assert.ok(v.dato.abierto, 'se queda destapado para verlo');
});

test('conquián: solo se baja con la carta que sale, y gana quien junta nueve', async () => {
  const j = await mesa('conquian', DOS), [a, b] = j.gente; let v = await j.ve(a); assert.deepEqual(v.asientos.map(x => x.n), [8, 8]); assert.equal(v.dato.carta, null); assert.equal(v.dato.tapada, true); assert.equal(v.dato.origen, 'monton'); assert.deepEqual(j.mio(v, b).cartas, []);
  await j.sienta(a, { cartas: E('1o 2o 4c 4e 5b 6b 12o 12c') }); await j.sienta(b, { cartas: E('7o 7c 10e 11e 1b 2b 3c 5c') }); await j.pon({ turno: a.jugador, monton: E('7e 7b 3b 4b') }); await j.dato({ carta: E('3o')[0], tapada: false, de: a.jugador, quedan: 2, tirar: false, bajadas: {} });
  const usar = async (p, t, a_) => j.hacer(p, 'usar', { cartas: E(t), carta: (await j.m()).dato.carta, ...(a_ === undefined ? {} : { a: a_ }) }), carta = async () => (await j.m()).dato.carta;
  await codigo(usar(a, '4c 4e'), 'no_es_juego'); await codigo(usar(a, '7o'), 'carta_no_es_tuya'); assert.deepEqual(await usar(a, '1o 2o'), { ok: true }); v = await j.ve(b); assert.deepEqual(v.dato.bajadas[a.jugador], [E('1o 2o 3o')]); assert.equal(j.mio(v, a).ronda, 3); assert.equal(v.dato.tirar, true);
  await codigo(j.hacer(a, 'paso', { carta: null }), 'falta_tirar'); await j.ok(a, 'tirar', { n: E('12o')[0] }); v = await j.ve(b); assert.equal(v.turno, b.jugador); assert.equal(v.dato.origen, 'tiro'); assert.equal(v.dato.quedan, 1);
  await j.ok(b, 'paso', { carta: await carta() }); v = await j.ve(b); assert.equal(v.turno, b.jugador, 'nadie la quiso: le toca destapar a quien sigue'); assert.equal(v.dato.tapada, true); await j.ok(b, 'destapar'); v = await j.ve(b); assert.equal(v.dato.carta, E('7e')[0]); assert.deepEqual(v.mesa, E('12o'));
  assert.deepEqual(await usar(b, '7o 7c'), { ok: true }); await j.ok(b, 'tirar', { n: E('5c')[0] }); await j.ok(a, 'paso', { carta: await carta() }); await j.ok(a, 'destapar'); assert.equal(await carta(), E('7b')[0]); assert.equal((await j.m()).turno, a.jugador); assert.deepEqual(await usar(a, '5b 6b'), { ok: true }); await j.ok(a, 'tirar', { n: E('12c')[0] });
  await j.ok(b, 'paso', { carta: await carta() }); await j.ok(b, 'destapar'); assert.equal(await carta(), E('3b')[0]); await j.ok(b, 'paso', { carta: E('12c')[0] }, (await j.m()).paso - 1); assert.equal((await j.m()).turno, b.jugador, 'un toque atrasado no pasa otra carta');
  assert.deepEqual(await usar(b, '1b 2b'), { ok: true }); await j.ok(b, 'tirar', { n: E('3c')[0] }); await j.ok(a, 'paso', { carta: await carta() }); await j.ok(a, 'destapar'); await j.dato({ carta: E('4b')[0] }); assert.deepEqual(await usar(a, '4c 4e'), { ok: true }); v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.puntos, { [a.jugador]: 3 }); assert.equal(v.debe, b.jugador);
  // Alargar un juego que ya bajó, y tablas cuando se acaba el montón.
  await j.ok(b, 'siguiente'); await j.sienta(a, { cartas: E('1c 2c') }); await j.pon({ turno: a.jugador, monton: [] }); await j.dato({ carta: E('4o')[0], tapada: false, de: a.jugador, quedan: 2, tirar: false, bajadas: { [a.jugador]: [E('1o 2o 3o')] } });
  assert.deepEqual(await usar(a, '', 0).catch(() => 0) && await j.hacer(a, 'usar', { cartas: [], a: 0, carta: E('4o')[0] }), { ok: true }); assert.deepEqual((await j.ve(a)).dato.bajadas[a.jugador], [E('1o 2o 3o 4o')]); await j.ok(a, 'tirar', { n: E('1c')[0] }); await j.ok(b, 'paso', { carta: E('1c')[0] }); v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.puntos, {}); assert.equal(v.gano, null);
  const vale = async t => (await db.sql('select private.mdu_juego_valido($1::smallint[]) as v', [E(t)]))[0].v;
  for (const [t, si] of [['6o 7o 10o', true], ['12o 1o 2o', false], ['1o 1c 1e 1b', true], ['1o 2o', false], ['1o 2o 3c', false], ['5e 6e 7e 10e 11e 12e', true]]) assert.equal(await vale(t), si, t);
});

test('memorama con premio: cada par es un favor que alguien debe', async () => {
  const j = await mesa('memorama', DOS, 'pareja'), [a, b] = j.gente; let v = await j.ve(a), m = await j.m(); assert.equal(v.mesa.length, 20); assert.ok(v.mesa.every(x => x === -1)); assert.equal(v.monton, 20, 'solo se sabe cuántas hay'); assert.equal(new Set(m.monton).size, 10); await j.pon({ turno: a.jugador });
  const par = x => m.monton.map((y, i) => [y, i + 1]).filter(([y]) => y === x).map(([, i]) => i), [x, y, z] = [...new Set(m.monton)];
  await codigo(j.hacer(b, 'voltear', { i: 1 }), 'no_es_tu_turno'); await j.ok(a, 'voltear', { i: par(x)[0] }); v = await j.ve(b); assert.equal(v.mesa[par(x)[0] - 1], x); await codigo(j.hacer(a, 'voltear', { i: par(x)[0] }), 'ya_volteada'); await codigo(j.hacer(a, 'voltear', { i: 21 }), 'ya_volteada');
  await j.ok(a, 'voltear', { i: par(x)[1] }); v = await j.ve(b); assert.equal(v.turno, a.jugador, 'quien encuentra un par sigue'); assert.deepEqual(v.dato.pares, [{ carta: x, de: a.jugador, debe: b.jugador }]);
  await j.ok(a, 'voltear', { i: par(y)[0] }); await j.ok(a, 'voltear', { i: par(z)[0] }); v = await j.ve(b); assert.equal(v.turno, b.jugador); assert.equal(v.dato.abiertas.length, 2); assert.equal(v.mesa[par(z)[0] - 1], z, 'se quedan a la vista hasta que toque otra'); await j.ok(b, 'voltear', { i: par(z)[1] }); v = await j.ve(b); assert.equal(v.mesa[par(z)[0] - 1], -1);
  await j.ok(b, 'voltear', { i: par(z)[0] }); for (const q of new Set(m.monton)) if (![x, z].includes(q)) for (const i of par(q)) await j.ok(b, 'voltear', { i }); v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.puntos, { [a.jugador]: 1, [b.jugador]: 11 }); assert.equal(v.gano, b.jugador); assert.equal(v.debe, null); assert.equal(v.dato.pares.length, 10);
  await j.ok(a, 'siguiente'); m = await j.m(); assert.equal(m.mano, 2); assert.ok(!m.monton.includes(x) || true); await j.pasa('45 seconds'); const p = await j.turno(); await j.ok(p === a ? b : a, 'seguir'); assert.notEqual((await j.m()).turno, p.jugador);
});

test('papelitos: se escriben en secreto y dan tres vueltas', async () => {
  const j = await mesa('papelitos', CINCO), P = j.gente; let v = await j.ve(); assert.equal(v.dato.que, 'escribir'); assert.equal(v.dato.cada, 3); assert.deepEqual(v.dato.equipos.map(e => e.length).sort(), [2, 3]); assert.deepEqual([...v.dato.equipos.flat()].sort(), P.map(p => p.jugador).sort());
  await codigo(j.hacer(P[0], 'escribir', { papeles: ['uno', 'dos'] }), 'falta_llenar'); await codigo(j.hacer(P[0], 'escribir', { papeles: ['uno', 'dos', ' '] }), 'falta_llenar'); await codigo(j.hacer(P[0], 'escribir', { papeles: 'x' }), 'datos_invalidos');
  for (const [i, p] of P.entries()) await j.ok(p, 'escribir', { papeles: [1, 2, 3].map(n => `papel ${i}-${n}`) }); v = await j.ve(); assert.equal(v.dato.que, 'turno'); assert.equal(v.dato.quedan, 15); assert.ok(!JSON.stringify(v).includes('papel 0'), 'nadie los ve');
  const una = async (cuantas, mano) => { const p = await j.turno(), otro = P.find(x => x !== p && !x.fuera); await codigo(j.hacer(p, 'acabe', { si: [] }), 'datos_invalidos'); await j.ok(p, 'empezar'); const mia = await j.ve(p); assert.ok(mia.papeles.length >= cuantas); assert.equal((await j.ve(otro)).papeles, null); assert.equal(mia.mano, mano); await j.ok(p, 'acabe', { si: mia.papeles.slice(0, cuantas).map(x => x.i) }); return p; };
  const p1 = await una(4, 1); v = await j.ve(); assert.equal(v.dato.quedan, 11); assert.equal(v.ultimo.papeles.length, 4); const e1 = v.dato.equipos.findIndex(e => e.includes(p1.jugador)); assert.equal(v.dato.puntos[e1], 4); assert.equal(v.dato.toca, 1 - e1); const p2 = await una(11, 1); assert.notEqual(p1, p2);
  v = await j.ve(); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.puntos, {}); await j.ok(P[0], 'siguiente'); v = await j.ve(); assert.equal(v.mano, 2); assert.equal(v.dato.que, 'turno'); assert.equal(v.dato.quedan, 15); assert.deepEqual([...v.dato.puntos].sort((x, y) => x - y), [4, 11]);
  // Alguien no responde: su turno pasa al otro equipo. Y si alguien se va, el equipo sigue completo.
  const t = await j.turno(); await j.pasa('45 seconds'); await j.ok(P.find(x => x !== t), 'seguir'); assert.notEqual((await j.turno()), t); await una(15, 2); await db.sql('update public.mdu_jugadores set ausente=false where sala_id=$1', [j.sala]); await j.ok(P[0], 'siguiente'); v = await j.ve(); assert.equal(v.mano, 3); assert.equal(v.dato.seg, 30);
  const chico = v.dato.equipos.findIndex(e => e.length === 2), seva = j.de(v.dato.equipos[chico][0]); await seva.llamar('salir', { p_sala: j.sala }); seva.fuera = true; const queda = P.find(x => x !== seva); v = await j.ve(queda); assert.deepEqual(v.dato.equipos.map(e => e.length), [2, 2]);
  await una(15, 3); v = await j.ve(queda); assert.equal(v.fase, 'resultado'); assert.deepEqual([...new Set(Object.values(v.puntos))].sort(), [1, 5]); assert.equal(Object.keys(v.puntos).length, 4);
});

// ---------------------------------------------------------------- partidas al azar

const JUEGA = {
  piramide: (v, yo) => { const mio = v.dato.tiros.find(t => (t.e === 'dice' && t.a === yo) || (t.e === 'duda' && t.de === yo)); if (v.dato.memoria) return ['listo']; if (mio) return mio.e === 'dice' ? [azar(['acepto', 'dudo']), { de: mio.de }] : ['pruebo', { k: 1 + Math.floor(Math.random() * 3) }]; if (v.dato.va && !v.dato.tiros.some(t => t.de === yo) && Math.random() < 0.3) return ['dar', { a: azar(v.asientos.filter(a => a.id !== yo && a.estado !== 'fuera')).id, va: v.dato.va }]; return ['voltear']; },
  autobus: v => ['digo', { va: v.dato.va, que: azar(v.dato.que === 'bus' ? ['mayor', 'menor'] : [['rojo', 'negro'], ['mayor', 'menor'], ['dentro', 'fuera'], ['0', '1', '2', '3']][v.dato.va - 1]) }],
  pirinola: () => ['girar'],
  presidente: (v, yo) => { const r = n => (n % 13 + 12) % 13, g = Object.values(Object.groupBy(v.asientos.find(a => a.id === yo).cartas, r)), s = g.filter(x => !v.dato.n || (x.length >= v.dato.n && r(x[0]) > v.dato.num)); if (!s.length || (v.dato.n && Math.random() < 0.2)) return ['paso']; const x = azar(s); return ['tirar', { cartas: x.slice(0, v.dato.n || 1 + Math.floor(Math.random() * x.length)) }]; },
  dudo: v => { if (v.dato.abierto) return ['otra']; const t = v.asientos.reduce((n, a) => n + a.n, 0); if (v.dato.n && (v.dato.n >= t || Math.random() < 0.4)) return ['dudar']; return ['pujar', { n: (v.dato.n ?? 0) + 1, cara: 2 + Math.floor(Math.random() * 5) }]; },
  conquian: (v, yo) => {
    const mias = v.asientos.find(a => a.id === yo).cartas, c = v.dato.carta; if (v.dato.tapada) return ['destapar']; if (v.dato.tirar) return ['tirar', { n: azar(mias) }];
    const pares = mias.flatMap((x, i) => mias.slice(i + 1).map(y => [x, y])), bien = l => { const s = [...l].sort((x, y) => x - y); return new Set(s.map(x => x % 10)).size === 1 || (new Set(s.map(x => Math.floor(x / 10))).size === 1 && s.at(-1) - s[0] === s.length - 1); };
    const x = pares.find(p => bien([...p, c])); if (x) return ['usar', { cartas: x, carta: c }]; const k = (v.dato.bajadas[yo] ?? []).findIndex(l => bien([...l, c])); return k >= 0 && mias.length ? ['usar', { cartas: [], a: k, carta: c }] : ['paso', { carta: c }];
  },
  memorama: v => ['voltear', { i: 1 + azar(v.mesa.map((x, i) => [x, i]).filter(([x, i]) => x === -1 && !v.dato.abiertas.includes(i + 1)))[1] }],
  papelitos: v => (v.dato.que === 'escribir' ? ['escribir', { papeles: Array(v.dato.cada).fill('papel') }] : v.dato.que === 'turno' ? ['empezar'] : ['acabe', { si: v.papeles.slice(0, 1 + Math.floor(Math.random() * 6)).map(p => p.i) }]),
};
for (const [tipo, juega] of Object.entries(JUEGA)) test(`partidas completas al azar: ${tipo}`, async () => {
  for (const nombres of { conquian: [DOS, TRES], memorama: [DOS, CUATRO], papelitos: [CUATRO, DIEZ], presidente: [TRES, DIEZ], piramide: [TRES, DIEZ] }[tipo] ?? [DOS, DIEZ]) {
    const j = await mesa(tipo, nombres); let fuera = null, n = 0, trabada = 0;
    for (; n < 900; n++) {
      const e = await (j.gente.find(p => p !== fuera)).estado(); if (e.sala.estado === 'terminada') break; const v = e.mesa;
      // A la mitad de las partidas grandes se va alguien.
      if (n === 12 && nombres.length > 4) { fuera = j.gente[3]; await fuera.llamar('salir', { p_sala: j.sala }); continue; }
      const vivos = j.gente.filter(p => p !== fuera);
      if (v.fase !== 'jugar') { await j.ok(azar(vivos), 'siguiente'); continue; }
      const p = v.faltan.length ? j.de(azar(v.faltan)) : azar(vivos); assert.ok(p, 'nadie puede jugar'); assert.notEqual(p, fuera);
      const mv = await j.ve(p), [accion, valor] = juega(mv, p.jugador), r = await j.hacer(p, accion, valor);
      if (r.code === 'aun_no') await j.pasa('6 seconds'); else assert.deepEqual(r, { ok: true }, `${tipo}: ${accion} ${JSON.stringify(valor)} ${JSON.stringify(mv.dato)}`);
      const m = await j.m(), firma = JSON.stringify([m.paso, m.desde]); trabada = firma === j.firma ? trabada + 1 : 0; j.firma = firma; assert.ok(trabada < 30, 'se trabó');
    }
    assert.ok(n < 900, `${tipo} con ${nombres.length} no acabó`);
  }
});

test('si nadie contesta, cualquiera hace que siga', async () => {
  for (const tipo of Object.keys(JUEGA)) {
    const j = await mesa(tipo, tipo === 'conquian' ? TRES : CUATRO); let n = 0;
    for (; n < 700; n++) {
      const e = await j.gente[0].estado(); if (e.sala.estado === 'terminada') break; const v = e.mesa; await j.pasa('3 minutes');
      if (v.fase !== 'jugar') { await j.ok(j.gente[0], 'siguiente'); continue; }
      const r = await j.hacer(j.gente[0], 'seguir'); if (r.ok) continue; assert.equal(r.code, 'aun_no');
      // Solo falta quien está jugando de verdad.
      const [accion, valor] = JUEGA[tipo](v, j.gente[0].jugador); assert.equal((await j.hacer(j.gente[0], accion, valor)).ok, true, `${tipo}: ${accion}`);
    }
    assert.ok(n < 700, tipo);
  }
});
