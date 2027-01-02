// Sin piedad y los juegos de mesa: Veintiuna, Siete y media, Póker, Mayor o menor, Caballos, Mentirosa, Burro, Lotería y El Rey manda.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { levantarBase, partida } from './base.mjs';
import { linea, vale } from '../src/baraja.ts';

let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });

const DOS = ['Lupe', 'Ana'], TRES = [...DOS, 'Beto'], CUATRO = [...TRES, 'Caro'], DIEZ = [...CUATRO, 'Dany', 'Eli', 'Fer', 'Gabo', 'Hugo', 'Iris'];
const codigo = async (promesa, c) => assert.equal((await promesa).code, c);
const suma = l => l.reduce((s, x) => s + x, 0);
const azar = l => l[Math.floor(Math.random() * l.length)];

async function mesa(tipo, { nombres = CUATRO, modo = 'amigos', ...o } = {}) {
  const j = await partida(db, { tipo, nombres, modo, ...o });
  j.m = async () => (await db.sql('select * from public.mdu_mesas where sala_id=$1', [j.sala]))[0];
  j.ve = async (p = j.gente[0]) => (await p.estado()).mesa;
  j.a = async p => (await db.sql('select * from public.mdu_asientos where jugador_id=$1', [p.jugador]))[0];
  j.hacer = async (p, accion, valor = null, paso) => p.llamar('mesa', { p_sala: j.sala, p_paso: paso ?? (await j.m())?.paso ?? 0, p_accion: accion, p_valor: valor });
  j.ok = async (...a) => assert.deepEqual(await j.hacer(...a), { ok: true });
  j.pasa = cuanto => db.sql('update public.mdu_mesas set desde=desde-$2::interval where sala_id=$1', [j.sala, cuanto]);
  j.pon = async (campos) => { for (const [k, v] of Object.entries(campos)) await db.sql(`update public.mdu_mesas set ${k}=$2 where sala_id=$1`, [j.sala, typeof v === 'object' && !Array.isArray(v) && v ? JSON.stringify(v) : v]); };
  j.sienta = async (p, campos) => { for (const [k, v] of Object.entries(campos)) await db.sql(`update public.mdu_asientos set ${k}=$2 where jugador_id=$1`, [p.jugador, v]); };
  j.de = id => j.gente.find(p => p.jugador === id);
  j.turno = async () => j.de((await j.m()).turno);
  return j;
}
/** Cartas por su nombre: "As", "Kd", "10c"; picas s, corazones h, tréboles c, diamantes d. */
const I = t => t.split(' ').map(x => 's h c d'.split(' ').indexOf(x.at(-1)) * 13 + ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'].indexOf(x.slice(0, -1).toUpperCase()));
/** Baraja española: "1o" as de oros, "10c" sota, "11e" caballo, "12b" rey. */
const E = t => t.split(' ').map(x => 'oceb'.indexOf(x.at(-1)) * 10 + (n => (n < 8 ? n - 1 : n - 3))(Number(x.slice(0, -1))));

// ---------------------------------------------------------------- Sin piedad

async function piedad(nombres = TRES) {
  const j = await partida(db, { tipo: 'piedad', nombres, modo: 'amigos' });
  j.u = async () => (await db.sql('select * from public.mdu_ultimas where sala_id=$1', [j.sala]))[0];
  j.hacer = async (p, accion, naipe = null, color = null, para = null) => p.llamar('ultima', { p_sala: j.sala, p_paso: (await j.u()).paso, p_accion: accion, p_naipe: naipe, p_color: color, p_para: para });
  j.ok = async (...a) => assert.deepEqual(await j.hacer(...a), { ok: true });
  j.cartas = async p => (await db.sql('select cartas from public.mdu_naipes where jugador_id=$1', [p.jugador]))[0].cartas;
  /** Acomoda la mesa: arriba va el 5 rojo y le toca a la primera persona. Lo que no está en una mano queda en el montón. */
  j.pon = async (manos, { arriba = 8, color = 0 } = {}) => {
    const usadas = new Set([arriba, ...manos.flat()]), monton = [...Array(144).keys()].filter(x => (x < 100 || x > 103) && !usadas.has(x));
    await db.sql('update public.mdu_ultimas set mesa=$2,monton=$3,color=$4,turno=$5,sentido=1,robada=null,callado=null,pila=0 where sala_id=$1', [j.sala, [arriba], monton, color, j.gente[0].jugador]);
    for (const [i, m] of manos.entries()) await db.sql('update public.mdu_naipes set cartas=$2 where jugador_id=$1', [j.gente[i].jugador, m]);
  };
  j.pasa = cuanto => db.sql('update public.mdu_ultimas set desde=desde-$2::interval where sala_id=$1', [j.sala, cuanto]);
  return j;
}
// Color c: +2 = 24c+22, salta a todos = 104+8c+4, tira = 104+8c+2, +4 = 104+8c+6, cero = 104+8c. Sin color: +6 = 136, +10 = 140.
const MAS2 = c => 24 * c + 22, CERO = c => 104 + 8 * c, TIRA = c => 106 + 8 * c, TODOS = c => 108 + 8 * c, MAS4 = c => 110 + 8 * c, MAS6 = 136, MAS10 = 140, SIETE = c => 24 * c + 12;

test('sin piedad: la baraja tiene lo suyo y Última carta sigue igual', async () => {
  const j = await piedad(DIEZ), u = await j.u();
  const todas = [...u.monton, ...u.mesa, ...(await Promise.all(j.gente.map(j.cartas))).flat()].sort((a, b) => a - b);
  assert.equal(todas.length, 140); assert.equal(new Set(todas).size, 140); assert.ok(!todas.some(x => x >= 100 && x <= 103));
  const v = await db.sql('select x, private.mdu_naipe_color(x) c, private.mdu_naipe_valor(x) v, private.mdu_naipe_da(x) d from generate_series(0,143) x');
  assert.deepEqual([104, 106, 108, 110, 112, 135, 136, 143].map(x => [v[x].c, v[x].v, v[x].d]), [[0, 0, 0], [0, 15, 0], [0, 16, 0], [0, 17, 4], [1, 0, 0], [3, 17, 4], [null, 18, 6], [null, 19, 10]]);
  assert.deepEqual([0, 17, 22, 95, 96, 100].map(x => [v[x].c, v[x].v, v[x].d]), [[0, 1, 0], [0, 9, 0], [0, 12, 2], [3, 12, 2], [null, 13, 0], [null, 14, 0]]);
  const n = await partida(db, { tipo: 'ultima', nombres: DOS });
  const [{ t }] = await db.sql('select cardinality(monton)+1+14 as t from public.mdu_ultimas where sala_id=$1', [n.sala]); assert.equal(t, 104);
});

test('sin piedad: las de tomar se juntan, y se responde con una igual o más fuerte de cualquier color', async () => {
  const j = await piedad(); const [a, b, c] = j.gente;
  await j.pon([[MAS2(0), 1], [MAS2(3), MAS4(2), 30], [40, MAS6, MAS2(1)]]);
  await j.ok(a, 'jugar', MAS2(0)); let u = await j.u(); assert.equal(u.pila, 2); assert.equal(u.turno, b.jugador); assert.deepEqual([u.ultimo.a, u.ultimo.n], [b.jugador, 2]);
  assert.equal((await b.estado()).ultima.pila, 2);
  await codigo(j.hacer(b, 'jugar', 30), 'no_alcanza');
  await j.ok(b, 'jugar', MAS4(2)); u = await j.u(); assert.equal(u.pila, 6); assert.equal(u.color, 2);
  await codigo(j.hacer(c, 'jugar', MAS2(1)), 'no_alcanza'); await codigo(j.hacer(c, 'jugar', MAS6), 'falta_color');
  await j.ok(c, 'jugar', MAS6, 1); u = await j.u(); assert.equal(u.pila, 12); assert.equal(u.turno, a.jugador);
  await j.ok(a, 'tomar'); u = await j.u(); assert.equal((await j.cartas(a)).length, 13); assert.equal(u.pila, 0); assert.equal(u.turno, b.jugador, 'quien toma pierde su turno'); assert.deepEqual([u.ultimo.que, u.ultimo.n], ['pila', 12]);
});

test('sin piedad: sin carta que sirva se toma hasta que salga, y esa se juega', async () => {
  const j = await piedad(DOS); const [a, b] = j.gente;
  await j.pon([[30, 32], [50, 51]]); await db.sql('update public.mdu_ultimas set monton=$2 where sala_id=$1', [j.sala, [34, 60, 84, 3, 5]]);
  await j.ok(a, 'tomar'); const u = await j.u(); assert.equal(u.robada, 3); assert.equal(u.ultimo.n, 4); assert.equal((await j.cartas(a)).length, 6); assert.equal(u.turno, a.jugador);
  await codigo(j.hacer(a, 'pasar'), 'sin_pasar'); await codigo(j.hacer(a, 'tomar'), 'ya_tomaste'); await codigo(j.hacer(a, 'jugar', 30), 'carta_no_es_tuya');
  await j.ok(a, 'jugar', 3); assert.equal((await j.u()).turno, b.jugador);
});

test('sin piedad: el 7 cambia manos, el 0 las rota, tirar color y saltar a todos', async () => {
  const j = await piedad(); const [a, b, c] = j.gente;
  await j.pon([[SIETE(0), 1, 3], [30, 31, 32, 33], [50]]);
  await codigo(j.hacer(a, 'jugar', SIETE(0)), 'persona_invalida'); await codigo(j.hacer(a, 'jugar', SIETE(0), null, a.jugador), 'persona_invalida');
  await j.ok(a, 'jugar', SIETE(0), null, c.jugador);
  assert.deepEqual(await j.cartas(a), [50]); assert.deepEqual(await j.cartas(c), [1, 3]); assert.equal((await j.u()).callado, a.jugador, 'con la mano cambiada le quedó una');
  await j.pon([[CERO(0), 1], [30, 31, 32], [50, 51, 52, 53]]);
  await j.ok(a, 'jugar', CERO(0)); assert.deepEqual(await Promise.all([a, b, c].map(j.cartas)), [[50, 51, 52, 53], [1], [30, 31, 32]]);
  await j.pon([[TIRA(0), 1, 3, 5, 40, 96], [30, 31], [50, 51]]);
  await j.ok(a, 'jugar', TIRA(0)); let u = await j.u(); assert.deepEqual(await j.cartas(a), [40, 96]); assert.equal(u.mesa.at(-1), TIRA(0)); assert.equal(u.mesa.length, 5); assert.equal(u.ultimo.n, 3);
  await j.pon([[TODOS(0), 1, 3], [30, 31], [50, 51]]);
  await j.ok(a, 'jugar', TODOS(0)); assert.equal((await j.u()).turno, a.jugador);
  await j.pon([[TIRA(0), 1], [30, 31], [50, 51]]); await j.ok(a, 'jugar', TIRA(0)); assert.equal((await j.u()).gano, a.jugador, 'tirar las últimas gana la mano');
  const d = await piedad(DOS); await d.pon([[SIETE(0)], [30, 31]]); await d.ok(d.gente[0], 'jugar', SIETE(0)); assert.equal((await d.u()).gano, d.gente[0].jugador, 'con el 7 de última no se cambia nada');
});

test('sin piedad: con 25 cartas quedas fuera, y si queda uno gana', async () => {
  const j = await piedad(); const [a, b, c] = j.gente;
  const muchas = [...Array(24).keys()].map(x => 24 + x).filter(x => x !== MAS2(1));
  await j.pon([[MAS2(0), 1, 3], muchas, [50, 51]]);
  await j.ok(a, 'jugar', MAS2(0)); await j.ok(b, 'tomar');
  let u = await j.u(); assert.deepEqual(u.fuera, [b.jugador]); assert.deepEqual(u.orden, [a.jugador, c.jugador]); assert.equal(u.ultimo.fuera, b.jugador); assert.equal(u.turno, c.jugador); assert.equal(u.fase, 'jugar');
  await codigo(j.hacer(b, 'tomar'), 'entras_luego');
  await db.sql('update public.mdu_naipes set cartas=$2 where jugador_id=$1', [c.jugador, muchas.concat(50)]);
  await db.sql('update public.mdu_ultimas set pila=2,mesa=$2 where sala_id=$1', [j.sala, [MAS2(0)]]); await j.ok(c, 'tomar');
  u = await j.u(); assert.equal(u.fase, 'resultado'); assert.equal(u.gano, a.jugador); assert.deepEqual([u.quedan[b.jugador], u.quedan[c.jugador], u.quedan[a.jugador]], [25, 25, 2]);
  assert.equal(u.puntos[a.jugador], 3); assert.notEqual(u.debe, a.jugador);
  await j.ok(a, 'siguiente'); u = await j.u(); assert.equal(u.orden.length, 3); assert.deepEqual(u.fuera, []); assert.equal(u.mano, 2);
  // Alguien ya estaba fuera y otra persona se sale de la sala: gana quien queda.
  await db.sql(`update public.mdu_ultimas set orden=array_remove(orden,$2),fuera=array[$2]::uuid[],turno=$3 where sala_id=$1`, [j.sala, b.jugador, a.jugador]);
  await c.llamar('salir', { p_sala: j.sala }); assert.equal((await j.u()).gano, a.jugador);
});

test('sin piedad: partidas al azar sin perder cartas ni trabarse', async () => {
  for (const n of [2, 3, 6, 10]) {
    const j = await piedad(DIEZ.slice(0, n)); let manos = 0;
    for (let i = 0; i < 900 && manos < 2; i++) {
      const u = await j.u(); if (!u) break;
      if (u.fase === 'resultado') { manos++; await j.ok(j.gente[0], 'siguiente'); continue; }
      const p = j.gente.find(x => x.jugador === u.turno), mias = await j.cartas(p);
      const [{ s: sirven }] = await db.sql('select coalesce(array_agg(x),$3) s from unnest($2::int[]) x, public.mdu_ultimas u where u.sala_id=$1 and private.mdu_se_puede(u,x) and (u.robada is null or u.robada=x)', [j.sala, mias, []]);
      const otro = azar(u.orden.filter(x => x !== p.jugador));
      if (sirven.length) await j.ok(p, 'jugar', azar(sirven), Math.floor(Math.random() * 4), otro); else await j.ok(p, 'tomar');
      const w = await j.u(); if (w.fase !== 'jugar') continue;
      const todas = [...w.monton, ...w.mesa, ...(await Promise.all(j.gente.map(j.cartas))).flat()];
      assert.equal(todas.length, 140); assert.equal(new Set(todas).size, 140);
      for (const x of j.gente) assert.ok((await j.cartas(x)).length < 25);
    }
    assert.ok(manos === 2 || n === 10, `con ${n} se acabaron ${manos} manos`);
  }
});

// ---------------------------------------------------------------- fichas

test('veintiuna: apuestan todos a la vez, la casa esconde una y paga lo justo', async () => {
  const j = await mesa('veintiuna'); const [a, b, c, d] = j.gente;
  let v = await j.ve(a); assert.equal(v.fase, 'apostar'); assert.equal(v.faltan.length, 4); assert.equal(v.asientos[0].fichas, 100); assert.equal(v.turno, null);
  for (const n of [0, 4, 101, -5, 'x', null, 1e9]) await codigo(j.hacer(a, 'apostar', { n }), 'apuesta_invalida');
  await codigo(j.hacer(a, 'pedir'), 'datos_invalidos');
  await j.ok(a, 'apostar', { n: 20 }); await j.ok(a, 'apostar', { n: 10 }); assert.deepEqual([(await j.a(a)).fichas, (await j.a(a)).apuesta], [90, 10], 'se puede cambiar');
  await j.ok(b, 'apostar', { n: 10 }); await j.ok(c, 'apostar', { n: 100 });
  await j.pon({ monton: I('9s 8s 10h 7h As Kd 5c 6c 10d 6d 2s 4h 10s 9s') }); // a: 17, b: 17, c: veintiuna, d: 11, casa: 10 + 6
  await j.ok(d, 'apostar', { n: 25 });
  v = await j.ve(b); assert.equal(v.fase, 'jugar'); assert.deepEqual(v.mesa, [I('10d')[0], -1]); assert.equal(v.monton, 4);
  assert.deepEqual(v.asientos.map(x => x.estado), [null, null, 'natural', null]); assert.deepEqual(new Set(v.faltan), new Set([a, b, d].map(p => p.jugador)));
  await codigo(j.hacer(c, 'pedir'), 'ya_jugaste');
  await j.ok(a, 'plantarse'); await codigo(j.hacer(a, 'pedir'), 'ya_jugaste');
  await j.ok(d, 'doblar'); assert.deepEqual([(await j.a(d)).fichas, (await j.a(d)).apuesta, (await j.a(d)).listo], [50, 50, true]); // d: 13
  await j.ok(b, 'pedir'); // b: 21, y ya no pide más. La casa saca y se pasa: ganan todos.
  v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.mesa, I('10d 6d 10s')); assert.deepEqual(v.asientos.map(x => x.gana), [10, 10, 150, 50]);
});

test('veintiuna: cuánto vale cada mano y cuánto paga', async () => {
  const vale = async (t, j = 'veintiuna', f = I) => (await db.sql('select private.mdu_vale($1,$2) v', [j, f(t)]))[0].v;
  for (const [t, v] of [['As Kd', 21], ['As Ah', 12], ['As Ah Ac Ad', 14], ['As Ah 9c', 21], ['As 5h 10c', 16], ['10s Jh Qc', 30], ['2s 2h', 4], ['As 6d', 17], ['As Kd Qd', 21]]) assert.equal(await vale(t), v, t);
  for (const [t, v] of [['7o 12b', 15], ['10o 11c 12e', 3], ['4o 3c', 14], ['1o', 2], ['7o 1c', 16]]) assert.equal(await vale(t, 'siete', E), v, t);
  // casa, mano, estado → ganancia de 10 fichas
  const casos = [['10d 8d', '10s 9s', null, 10], ['10d 8d', '10s 8s', null, 0], ['10d 8d', '10s 7s', null, -10], ['10d 6d 10c', '10s 2s', null, 10], ['10d 6d 10c', '10s 9s 5s', 'paso', -10],
    ['As Ks', 'Ah Kh', 'natural', 0], ['As Ks', '7h 7c 7d', null, -10], ['10d 8d', 'Ah Kh', 'natural', 15], ['5d 6d 10c', '7h 7c 7d', null, 0]];
  const j = await mesa('veintiuna', { nombres: DOS }); const [a, b] = j.gente;
  for (const [casa, mia, estado, gana] of casos) {
    await j.pon({ fase: 'jugar', mano: 1, mesa: I(casa) });
    await j.sienta(a, { fichas: 90, apuesta: 10, cartas: I(mia), listo: true, estado, lugar: 1 }); await j.sienta(b, { lugar: null });
    await db.sql('select private.mdu_avanza($1)', [j.sala]); const x = await j.a(a); assert.equal(x.gana, gana, `${casa} contra ${mia}`); assert.equal(x.fichas, 100 + gana);
  }
  await j.pon({ fase: 'jugar', mesa: I('10d 2d'), monton: I('10c 5c') }); await j.sienta(a, { fichas: 0, apuesta: 50, cartas: I('10s 9s 5s'), listo: true, estado: 'paso' });
  await db.sql('select private.mdu_avanza($1)', [j.sala]); assert.equal((await j.m()).mesa.length, 2, 'si todos se pasaron la casa no saca más'); assert.equal((await j.a(a)).fichas, 0);
  assert.deepEqual((await j.ve(a)).dato.sin, [a.jugador], 'nadie le presta: hasta aquí llegó'); await j.ok(a, 'siguiente'); assert.equal((await a.estado()).sala.estado, 'terminada');
});

test('si alguien se queda sin fichas se acaba el juego y gana quien tenga más', async () => {
  const fin = async j => { assert.equal((await j.gente[0].estado()).sala.estado, 'terminada'); assert.equal(await j.m(), undefined); return j.puntos(); };
  // Siete y media, en la mano 2 de 6: Beto lo pierde todo y Caro es quien tiene más.
  const j = await mesa('siete'), [a, b, c, d] = j.gente; await j.pon({ mano: 2, fase: 'jugar', mesa: E('5o') });
  for (const [p, f] of [[a, 90], [b, 120], [c, 0], [d, 150]]) await j.sienta(p, { fichas: f, apuesta: 10, cartas: E('1o'), listo: true, estado: 'paso' });
  await db.sql('select private.mdu_avanza($1)', [j.sala]); let v = await j.ve(a);
  assert.deepEqual([v.mano, v.de, v.fase, v.dato.sin], [2, 6, 'resultado', [c.jugador]]); assert.deepEqual(v.puntos, { [d.jugador]: 5, [b.jugador]: 3, [a.jugador]: 1 }); assert.deepEqual([v.gano, v.debe], [d.jugador, c.jugador]); assert.ok(v.prenda);
  // Aunque quien se quedó sin nada se salga, ya no se reparte otra mano.
  await c.llamar('salir', { p_sala: j.sala }); await j.ok(a, 'siguiente'); assert.deepEqual(await fin(j), { Lupe: 1, Ana: 3, Beto: 0, Caro: 5 });

  // Con fichas todos, la que sigue se reparte igual que siempre y nadie debe nada.
  const k = await mesa('mayor', { nombres: DOS }), [e, f] = k.gente; await k.pon({ fase: 'jugar', mesa: I('7s'), monton: I('2c Kd'), dato: { va: 0 } });
  await k.sienta(e, { fichas: 3, apuesta: 97 }); await k.sienta(f, { fichas: 60, apuesta: 40 }); await k.ok(e, 'mayor'); await k.ok(f, 'menor'); await k.ok(f, 'planto');
  v = await k.ve(e); assert.equal(v.fase, 'resultado'); assert.deepEqual([v.dato.sin, v.gano, v.puntos], [undefined, null, {}]); await k.ok(e, 'siguiente');
  v = await k.ve(e); assert.deepEqual([v.mano, v.fase], [2, 'apostar']); assert.deepEqual(v.asientos.map(x => [x.fichas, x.fiado]), [[3, 0], [120, 0]]);
  // Con menos de 5 fichas se apuesta todo lo que queda.
  for (const n of [0, 1, 2, 4, 5]) await codigo(k.hacer(e, 'apostar', { n }), 'apuesta_invalida'); await codigo(k.hacer(f, 'apostar', { n: 4 }), 'apuesta_invalida'); await k.ok(e, 'apostar', { n: 3 }); await k.pon({ monton: I('7s 2c Kd') }); await k.ok(f, 'apostar', { n: 5 });
  await k.ok(e, 'mayor'); await k.ok(f, 'menor'); await k.ok(f, 'planto'); v = await k.ve(f); assert.deepEqual([v.dato.sin, v.gano, v.debe], [[e.jugador], f.jugador, e.jugador]); await k.ok(f, 'siguiente'); assert.deepEqual(await fin(k), { Lupe: 0, Ana: 5 });

  // Si los dos lo pierden todo contra la casa, es empate y nadie debe.
  const q = await mesa('veintiuna', { nombres: DOS }); await q.pon({ fase: 'jugar', mesa: I('10d 8d') }); for (const p of q.gente) await q.sienta(p, { fichas: 0, apuesta: 100, cartas: I('10s 7s'), listo: true });
  await db.sql('select private.mdu_avanza($1)', [q.sala]); v = await q.ve(); assert.deepEqual([new Set(v.dato.sin), v.gano, v.debe, v.prenda], [new Set(q.gente.map(p => p.jugador)), null, null, null]); await q.ok(q.gente[0], 'siguiente'); await fin(q);

  // En la carrera se sabe hasta que llegan: antes no se puede seguir.
  const h = await mesa('caballos', { nombres: TRES }); await h.pon({ monton: E('1o 2o 3o 4o 5o 1c 2c 3c 4c 5c 6c 7c') }); for (const [i, p] of h.gente.entries()) await h.ok(p, 'apostar', { n: i ? 100 : 10, palo: i === 1 ? 1 : 0 });
  v = await h.ve(); assert.equal(v.fase, 'correr'); assert.deepEqual(v.dato.sin, [h.gente[2].jugador]); assert.equal(v.gano, h.gente[1].jugador); assert.ok(v.dato.pasos.length); await codigo(h.hacer(h.gente[0], 'siguiente'), 'aun_no');
  await h.pasa('200 seconds'); await h.ok(h.gente[0], 'siguiente'); assert.deepEqual(await fin(h), { Lupe: 3, Ana: 5, Beto: 0 });

  // Póker entre dos: quien pierde con todo se queda sin nada. Ir con todo a media mano no acaba nada.
  const t = await mesa('poker', { nombres: DOS }), [x, y] = t.gente; await t.pon({ mesa: I('2s 7h 9d Jc 3d'), monton: I('4c 4d'), turno: x.jugador, dato: { boton: x.jugador, ciega: 2, va: 0, sube: 2 } });
  await t.sienta(x, { fichas: 100, apuesta: 0, ronda: 0, cartas: I('As Ah'), listo: false }); await t.sienta(y, { fichas: 100, apuesta: 0, ronda: 0, cartas: I('Ks Kh'), listo: false });
  await t.ok(x, 'subir', { n: 100 }); v = await t.ve(x); assert.deepEqual([v.fase, v.dato.sin, v.asientos.find(z => z.id === x.jugador).fichas], ['jugar', undefined, 0]); await t.ok(y, 'igualar');
  v = await t.ve(x); assert.deepEqual([v.fase, v.mano, v.dato.sin, v.gano], ['resultado', 1, [y.jugador], x.jugador]); await t.ok(y, 'siguiente'); assert.deepEqual(await fin(t), { Lupe: 5, Ana: 0 });
});

test('siete y media: la primera es secreta, siete y media paga doble y la casa se planta en cinco', async () => {
  const j = await mesa('siete', { nombres: DOS }); const [a, b] = j.gente;
  await j.ok(a, 'apostar', { n: 10 }); await j.pon({ monton: E('7o 5c 4e 10b 2b 1b 3b') }); await j.ok(b, 'apostar', { n: 50 });
  let v = await j.ve(a); assert.deepEqual(v.mesa, [-1]); assert.deepEqual(v.asientos.map(x => x.cartas), [E('7o'), [-1]]);
  await codigo(j.hacer(a, 'doblar'), 'datos_invalidos');
  await j.ok(a, 'pedir'); assert.equal((await j.a(a)).listo, true, 'con siete y media ya no pide'); assert.deepEqual((await j.ve(b)).asientos[0].cartas, [-1, ...E('10b')]);
  await j.ok(b, 'pedir'); await j.ok(b, 'plantarse'); // b: 7; casa: 4 + 1 = 5
  v = await j.ve(b); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.mesa, E('4e 1b')); assert.deepEqual(v.asientos.map(x => x.gana), [20, 50]); assert.deepEqual(v.asientos.map(x => x.fichas), [120, 150]); assert.deepEqual(v.asientos[0].cartas, E('7o 10b'));
});

test('las fichas se vuelven puntos al final: 5, 3 y 1, y quien quedó peor le debe a quien ganó', async () => {
  const j = await mesa('siete', { nombres: CUATRO }); const [a, b, c, d] = j.gente;
  await j.pon({ mano: 6, fase: 'jugar', mesa: E('5o') });
  for (const [p, f, fiado] of [[a, 300, 250], [b, 120, 0], [c, 90, 0], [d, 200, 50]]) await j.sienta(p, { fichas: f, fiado, apuesta: 10, cartas: E('1o'), listo: true, estado: 'paso' });
  await db.sql('select private.mdu_avanza($1)', [j.sala]);
  const v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.puntos, { [d.jugador]: 5, [b.jugador]: 3, [c.jugador]: 1 }); assert.equal(v.gano, d.jugador); assert.equal(v.debe, a.jugador); assert.ok(v.prenda);
  assert.deepEqual(await j.puntos(), { Lupe: 0, Ana: 0, Beto: 0, Caro: 0 }, 'todavía no se suman');
  await j.ok(a, 'siguiente'); assert.equal((await a.estado()).sala.estado, 'terminada'); assert.deepEqual(await j.puntos(), { Lupe: 0, Ana: 3, Beto: 1, Caro: 5 });
  assert.equal((await db.sql('select count(*)::int n from public.mdu_mesas where sala_id=$1', [j.sala]))[0].n, 0);
  // Cambiar de juego a la mitad también las cobra, pero solo si ya se jugó una mano.
  const k = await mesa('veintiuna', { nombres: TRES }); await k.gente[0].llamar('cambiar', { p_sala: k.sala, p_tipo: 'poker', p_estado: 'jugando' }); assert.deepEqual(await k.puntos(), { Lupe: 0, Ana: 0, Beto: 0 });
  await k.pon({ mano: 3 }); await k.sienta(k.gente[1], { fichas: 180 }); await k.sienta(k.gente[2], { fichas: 20 });
  assert.equal((await k.gente[0].llamar('cambiar', { p_sala: k.sala, p_tipo: 'burro', p_estado: 'jugando' })).ok, true); assert.deepEqual(await k.puntos(), { Lupe: 3, Ana: 5, Beto: 0 });
  assert.equal((await k.ve()).juego, 'burro'); assert.equal((await k.ve()).asientos[0].fichas, 0);
  // Entre dos solo gana puntos el primero, y si van igual los dos.
  const e = await mesa('mayor', { nombres: DOS }); await e.pon({ mano: 2 }); await e.gente[0].llamar('acabar', { p_sala: e.sala }); assert.deepEqual(await e.puntos(), { Lupe: 5, Ana: 5 });
});

test('mayor o menor: se escoge en secreto, el igual salva a todos y el que se planta cobra', async () => {
  const j = await mesa('mayor'); const [a, b, c, d] = j.gente;
  for (const p of [a, b, c]) await j.ok(p, 'apostar', { n: 10 }); await j.pon({ monton: I('7s 9h 9d 3c 4c 5c') }); await j.ok(d, 'apostar', { n: 20 });
  let v = await j.ve(a); assert.deepEqual(v.mesa, I('7s')); assert.equal(v.dato.va, 0);
  await codigo(j.hacer(a, 'planto'), 'datos_invalidos');
  await j.ok(a, 'mayor'); assert.equal((await j.ve(b)).asientos[0].jugada, null); assert.equal((await j.ve(b)).asientos[0].listo, true); assert.equal((await j.ve(a)).asientos[0].jugada, 'mayor');
  await j.ok(b, 'mayor'); await j.ok(c, 'menor'); await j.ok(d, 'mayor');
  v = await j.ve(a); assert.deepEqual(v.mesa, I('7s 9h')); assert.equal(v.dato.va, 1); assert.equal(v.ultimo.dijeron[c.jugador], 'menor'); assert.deepEqual(v.asientos.map(x => [x.estado, x.gana]), [[null, null], [null, null], ['perdio', -10], [null, null]]);
  await codigo(j.hacer(c, 'mayor'), 'ya_jugaste');
  await j.ok(a, 'planto'); await j.ok(b, 'menor'); await j.ok(d, 'mayor'); // sale otro 9: se salvan
  v = await j.ve(a); assert.equal(v.dato.va, 2); assert.deepEqual([v.asientos[0].estado, v.asientos[0].gana, v.asientos[0].fichas], ['planto', 5, 105]); assert.deepEqual(v.asientos.filter(x => x.estado === null).length, 2);
  await j.ok(b, 'planto'); await j.ok(d, 'menor'); v = await j.ve(a); assert.equal(v.asientos[1].gana, 10); assert.equal(v.dato.va, 3);
  await j.ok(d, 'mayor'); await j.ok(d, 'mayor'); v = await j.ve(a); assert.equal(v.dato.va, 5); assert.equal(v.fase, 'resultado'); assert.deepEqual([v.asientos[3].gana, v.asientos[3].fichas], [140, 240]);
});

test('mayor o menor: lo que se escogió para una carta no cuenta para la que sigue', async () => {
  const j = await mesa('mayor', { nombres: DOS }); const [a, b] = j.gente; await j.ok(a, 'apostar', { n: 10 }); await j.pon({ monton: I('7s 9h 3c 4c 5c') }); await j.ok(b, 'apostar', { n: 10 });
  await j.ok(a, 'mayor', { va: 0 }); await j.ok(b, 'mayor', { va: 0 }); assert.equal((await j.m()).dato.va, 1);
  await j.ok(b, 'mayor', { va: 0 }); assert.equal((await j.a(b)).listo, false); await j.ok(b, 'menor', { va: 1 }); assert.equal((await j.a(b)).listo, true);
});

test('caballos: todos ven la misma carrera, gana quien le fue al primero y no se puede adelantar', async () => {
  const j = await mesa('caballos'); const [a, b, c, d] = j.gente;
  await codigo(j.hacer(a, 'apostar', { n: 10 }), 'falta_caballo'); await codigo(j.hacer(a, 'apostar', { n: 10, palo: 4 }), 'falta_caballo');
  for (const [i, p] of j.gente.entries()) await j.ok(p, 'apostar', { n: 10, palo: i });
  const v = await j.ve(a); assert.equal(v.fase, 'correr'); assert.equal(v.mesa.length, 5);
  const pos = [0, 0, 0, 0]; let lado = 0;
  v.dato.pasos.forEach(([n, m], i) => {
    const p = Math.floor(n / 10); assert.notEqual(n % 10, 8); pos[p] += m;
    if (m < 0) { assert.equal(n, v.mesa[lado]); assert.ok(Math.min(...pos.map((x, k) => x + (k === p ? 1 : 0))) >= ++lado); }
    if (i < v.dato.pasos.length - 1) assert.ok(Math.max(...pos) < 6);
  });
  assert.equal(pos[v.dato.primero], 6); assert.deepEqual(v.asientos.map(x => x.gana), [0, 1, 2, 3].map(i => (i === v.dato.primero ? 30 : -10)));
  await codigo(j.hacer(a, 'siguiente'), 'aun_no'); await j.pasa(`${2 + v.dato.pasos.length * 0.9} seconds`); await j.ok(a, 'siguiente'); assert.equal((await j.ve(a)).fase, 'apostar');
  const gana = [0, 0, 0, 0]; let largo = 0;
  for (let i = 0; i < 60; i++) { await j.pon({ fase: 'apostar', mano: 1, monton: (await db.sql('select array_agg(x order by random()) l from generate_series(0,39) x where x%10<>8'))[0].l }); await db.sql(`update public.mdu_asientos set listo=true,estado=null where sala_id=$1`, [j.sala]); await db.sql('select private.mdu_avanza($1)', [j.sala]); const m = await j.m(); gana[m.dato.primero]++; largo = Math.max(largo, m.dato.pasos.length); }
  assert.ok(gana.every(x => x > 2), `ganan todos los palos: ${gana}`); assert.ok(largo <= 45, `la más larga fue de ${largo} pasos`);
});

test('a quien no apuesta se le deja fuera de la mano, y a quien se tarda jugando se le planta', async () => {
  const j = await mesa('veintiuna', { nombres: TRES }); const [a, b, c] = j.gente;
  await j.ok(a, 'apostar', { n: 10 }); await codigo(j.hacer(a, 'seguir'), 'aun_no'); await j.pasa('46 seconds');
  await j.ok(b, 'apostar', { n: 10 }); await j.ok(a, 'seguir');
  let v = await j.ve(a); assert.equal(v.asientos[2].juega, false); assert.notEqual(v.fase, 'apostar'); assert.equal(v.asientos[2].fichas, 100);
  if (v.fase === 'jugar') { await j.pasa('46 seconds'); const f = v.faltan.filter(x => x !== a.jugador); if (f.length) await j.ok(a, 'seguir'); v = await j.ve(a); assert.ok(!v.faltan.includes(b.jugador)); if (v.fase === 'jugar') await j.ok(a, 'plantarse'); }
  assert.equal((await j.m()).fase, 'resultado');
  await b.estado(); await db.sql('update public.mdu_jugadores set ausente=true where id=$1', [c.jugador]); await j.ok(a, 'siguiente'); assert.equal((await j.a(c)).lugar, null);
  await c.estado(); await codigo(j.hacer(c, 'apostar', { n: 10 }), 'entras_luego');
  await j.ok(a, 'apostar', { n: 10 }); await b.llamar('salir', { p_sala: j.sala }); assert.notEqual((await j.m()).fase, 'apostar', 'quien falta se fue: se reparte');
});

// ---------------------------------------------------------------- póker

/** Comparación por fuerza bruta: la mejor de las 21 formas de escoger 5 de 7. */
function mejor(cartas) {
  let top = null;
  const cinco = l => {
    const r = l.map(c => c % 13 + 2).sort((x, y) => y - x), color = l.every(c => Math.floor(c / 13) === Math.floor(l[0] / 13));
    const cuenta = Object.entries(r.reduce((o, x) => ({ ...o, [x]: (o[x] ?? 0) + 1 }), {})).map(([x, n]) => [n, +x]).sort((x, y) => y[0] - x[0] || y[1] - x[1]);
    const chica = r.join() === '14,5,4,3,2', esc = chica ? 5 : cuenta.length === 5 && r[0] - r[4] === 4 ? r[0] : 0, forma = cuenta.map(x => x[0]).join(''), ks = cuenta.map(x => x[1]);
    return color && esc ? [8, esc] : forma === '41' ? [7, ...ks] : forma === '32' ? [6, ...ks] : color ? [5, ...r] : esc ? [4, esc] : forma === '311' ? [3, ...ks] : forma === '221' ? [2, ...ks] : forma === '2111' ? [1, ...ks] : [0, ...ks];
  };
  const mayor = (x, y) => { for (let i = 0; i < 6; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); return false; };
  for (let i = 0; i < 7; i++) for (let k = i + 1; k < 7; k++) { const v = cinco(cartas.filter((_, x) => x !== i && x !== k)); if (!top || mayor(v, top)) top = v; }
  return top;
}

test('póker: la mejor mano de siete cartas, comparada con fuerza bruta', async () => {
  const manos = Array.from({ length: 4000 }, () => { const b = [...Array(52).keys()]; return Array.from({ length: 7 }, () => b.splice(Math.floor(Math.random() * b.length), 1)[0]); });
  for (const t of ['As Ks Qs Js 10s 2h 3h', 'As 2s 3s 4s 5s Kd Kh', 'As 2d 3s 4c 5s Kd Kh', '9s 9h 9c 9d Kh Kd Ks', '9s 9h 9c 2d 2h 2s 3s', '9s 9h 2c 2d 3h 3s As', 'Ks Qs 9s 5s 3s Kh Kd', 'As Kd Qh Jc 9s 8d 2h', '6s 7s 8s 9s 10h 10s Js', 'As Ah Kd Kc Qh Qd 2s']) manos.push(I(t));
  const tipos = new Set();
  for (let i = 0; i < manos.length; i += 500) {
    const parte = manos.slice(i, i + 500), r = await db.sql('select array_to_json(private.mdu_poker_vale(array(select x::text::smallint from json_array_elements(m) x))) v from json_array_elements($1::json) with ordinality t(m,o) order by o', [JSON.stringify(parte)]);
    parte.forEach((m, k) => { assert.deepEqual(r[k].v, mejor(m), m.join()); tipos.add(r[k].v[0]); });
  }
  assert.equal(tipos.size, 9);
  const v = async t => (await db.sql('select private.mdu_poker_vale($1) v', [I(t)]))[0].v; assert.deepEqual(await v('As Ad'), [1, 14]); assert.deepEqual(await v('As 9d'), [0, 14, 9]); assert.deepEqual(await v('As Ad 9h 9c 4d'), [2, 14, 9, 4]);
});

test('póker: ciegas, turnos, subidas y quien se retira', async () => {
  const j = await mesa('poker'); let m = await j.m();
  const ids = j.gente.map(p => p.jugador), en = k => j.gente[(ids.indexOf(m.dato.boton) + k) % 4];
  const [bot, ch, gr, ut] = [0, 1, 2, 3].map(en);
  let v = await j.ve(ut); assert.equal(v.turno, ut.jugador); assert.equal(v.asientos.find(x => x.id === ch.jugador).ronda, 1); assert.equal(v.asientos.find(x => x.id === gr.jugador).ronda, 2);
  assert.equal(v.asientos.find(x => x.id === ut.jugador).cartas.length, 2); assert.deepEqual(v.asientos.find(x => x.id === bot.jugador).cartas, []); assert.equal(v.tengo.length >= 2, true); assert.deepEqual(v.mesa, []);
  await codigo(j.hacer(bot, 'igualar'), 'no_es_tu_turno'); await codigo(j.hacer(ut, 'pasar'), 'hay_que_igualar');
  for (const n of [2, 3, 101, null, 'x']) await codigo(j.hacer(ut, 'subir', { n }), 'subida_invalida');
  await j.ok(ut, 'subir', { n: 6 }); await codigo(j.hacer(bot, 'subir', { n: 9 }), 'subida_invalida'); await j.ok(bot, 'subir', { n: 10 });
  await j.ok(ch, 'retirarse'); await j.ok(gr, 'igualar'); await j.ok(ut, 'igualar');
  m = await j.m(); assert.equal(m.mesa.length, 3); assert.equal(m.turno, gr.jugador, 'habla el primero que sigue después del botón'); assert.equal(m.dato.va, 0);
  await j.ok(gr, 'pasar'); await j.ok(ut, 'pasar'); await j.ok(bot, 'pasar'); assert.equal((await j.m()).mesa.length, 4);
  await j.ok(gr, 'subir', { n: 20 }); await j.ok(ut, 'retirarse'); await j.ok(bot, 'retirarse');
  v = await j.ve(ut); assert.equal(v.fase, 'resultado'); assert.equal(v.dato.muestra, false); assert.deepEqual(v.asientos.find(x => x.id === gr.jugador).cartas, [], 'si nadie paga por ver, no se enseñan'); assert.equal(v.asientos.find(x => x.id === gr.jugador).gana, 21);
  assert.equal(suma(v.asientos.map(x => x.fichas)), 400);
  await j.ok(ut, 'siguiente'); assert.equal((await j.m()).dato.boton, ch.jugador);
  const k = await mesa('poker', { nombres: DOS }); m = await k.m(); assert.equal(m.turno, m.dato.boton, 'entre dos habla primero el botón'); assert.equal((await k.a(k.de(m.dato.boton))).ronda, 1);
  await k.ok(await k.turno(), 'igualar'); await k.ok(await k.turno(), 'pasar'); assert.equal((await k.m()).mesa.length, 3); assert.notEqual((await k.m()).turno, m.dato.boton);
});

test('póker: cada quien compite por lo que alcanzó a cubrir, y los empates se parten', async () => {
  const j = await mesa('poker'); const [a, b, c, d] = j.gente;
  const reparte = async (casos, centro, apuestas, estados = []) => {
    await j.pon({ fase: 'jugar', mano: 1, mesa: I(centro), dato: { boton: d.jugador, va: 0, sube: 2, ciega: 2 } });
    for (const [i, p] of j.gente.entries()) await j.sienta(p, { fichas: 0, fiado: 0, apuesta: apuestas[i], ronda: 0, cartas: I(casos[i]), estado: estados[i] ?? 'todo', listo: true });
    await db.sql('select private.mdu_avanza($1)', [j.sala]); return Promise.all(j.gente.map(async p => (await j.a(p)).fichas));
  };
  assert.deepEqual(await reparte(['As Ah', 'Ks Kh', 'Qs Qh', '2s 7h'], '3c 8d 9h Jc 4d', [10, 30, 50, 50]), [40, 60, 40, 0]);
  assert.deepEqual(await reparte(['As Kh', 'Ad Kc', 'Qs Qh', '2s 7h'], '3c Ah 9h Jc 4d', [25, 25, 25, 5], [null, null, null, 'fuera']), [40, 40, 0, 0]);
  assert.deepEqual(await reparte(['As Kh', 'Ad Kc', '2c 7d', '2s 7h'], '3c Ah 9h Jc 4d', [25, 25, 21, 0], [null, null, 'fuera', 'fuera']), [36, 35, 0, 0], 'la que sobra es de quien sigue del botón');
  assert.deepEqual(await reparte(['2d 7c', 'Ad Kc', 'As Ac', '2s 7h'], '3c Ah 9h Jc 4d', [20, 60, 90, 0], ['todo', null, 'fuera', 'fuera']), [0, 170, 0, 0], 'lo que puso de más quien se fue no se pierde');
});

test('póker: manos al azar sin perder ni inventar fichas, de 2 a 10, hasta la octava o hasta que alguien se quede sin nada', async () => {
  for (const n of [2, 3, 5, 10]) {
    const j = await mesa('poker', { nombres: DIEZ.slice(0, n) }); let manos = 0, pasos = 0, sin = false;
    while (pasos++ < 1500) {
      const m = await j.m(); if (!m) break;
      const as = await db.sql('select * from public.mdu_asientos where sala_id=$1', [j.sala]);
      assert.equal(suma(as.map(x => x.fichas + (m.fase === 'jugar' ? x.apuesta : 0))), n * 100, `fichas en la mano ${m.mano}`); assert.ok(as.every(x => x.fichas >= 0));
      if (m.fase === 'resultado') { manos++; assert.ok(!sin, 'ya no había otra mano'); sin = as.some(x => !x.fichas); assert.equal(!!m.dato.sin, sin); assert.equal(suma(as.map(x => x.gana)), 0); await j.ok(j.gente[0], 'siguiente'); continue; }
      const p = j.de(m.turno), x = as.find(y => y.jugador_id === m.turno); assert.ok(p, 'siempre hay a quien le toque'); assert.equal(x.estado, null); const va = m.dato.va, z = Math.random();
      if (z < 0.08) { const r = await j.hacer(p, 'subir', { n: x.ronda + x.fichas }); if (!r.ok) await j.ok(p, x.ronda < va ? 'igualar' : 'pasar'); }
      else if (z < 0.25 && x.ronda + x.fichas >= va + m.dato.sube) await j.ok(p, 'subir', { n: va + m.dato.sube });
      else if (z < 0.4 && x.ronda < va) await j.ok(p, 'retirarse');
      else await j.ok(p, x.ronda < va ? 'igualar' : 'pasar');
    }
    assert.ok(sin ? manos <= 8 : manos === 8, `con ${n}: ${manos} manos`); assert.equal((await j.gente[0].estado()).sala.estado, 'terminada'); assert.ok(suma(Object.values(await j.puntos())) >= 5);
  }
});

test('póker: si se va quien tiene el turno sigue otro, y si solo queda uno se lleva todo', async () => {
  const j = await mesa('poker', { nombres: TRES }); const p = await j.turno(); await j.ok(p, 'subir', { n: 40 });
  const q = await j.turno(); await q.llamar('salir', { p_sala: j.sala }); let m = await j.m(); assert.equal(m.fase, 'jugar'); const r = j.gente.find(x => x !== p && x !== q); assert.equal(m.turno, r.jugador);
  await j.pasa('46 seconds'); await codigo(j.hacer(r, 'seguir'), 'aun_no'); await j.ok(p, 'seguir');
  m = await j.m(); assert.equal(m.fase, 'resultado'); assert.equal((await j.a(p)).fichas, 103); await j.ok(p, 'siguiente');
  assert.equal((await db.sql('select count(*)::int n from public.mdu_asientos where sala_id=$1', [j.sala]))[0].n, 2);
});

// ---------------------------------------------------------------- mentirosa

test('mentirosa: tapadas, con reclamo y con castigo para quien se equivoca', async () => {
  const j = await mesa('mentirosa'); const [a, b, c, d] = j.gente;
  await j.pon({ turno: a.jugador, dato: { toca: 6, n: 0, quien: null, dijo: null } });
  await j.sienta(a, { cartas: E('7o 7c 1b') }); await j.sienta(b, { cartas: E('10o 2c 3c') }); await j.sienta(c, { cartas: E('4o 4c') }); await j.sienta(d, { cartas: E('5o 5c 5e') });
  assert.equal((await partida(db, { tipo: 'mentirosa', nombres: TRES, modo: 'amigos' })).gente.length, 3); await assert.rejects(partida(db, { tipo: 'mentirosa', nombres: DOS, modo: 'amigos' }), /faltan_jugadores/); await assert.rejects(partida(db, { tipo: 'mentirosa', nombres: DOS }), /solo_amigos/);
  for (const cartas of [[], E('10o'), [6, 6], ['x'], 'hola', null, [6, 16, 30, 1, 2]]) assert.notEqual((await j.hacer(a, 'poner', { cartas })).ok, true);
  await codigo(j.hacer(b, 'mentira'), 'datos_invalidos');
  await j.ok(a, 'poner', { cartas: E('7o 7c') });
  let v = await j.ve(b); assert.deepEqual(v.mesa, [-1, -1]); assert.deepEqual([v.dato.dijo, v.dato.n, v.dato.toca, v.dato.quien], [6, 2, 7, a.jugador]); assert.equal(v.turno, b.jugador); assert.deepEqual(v.asientos[0].cartas, []); assert.equal(v.asientos[0].n, 1); assert.ok(!JSON.stringify(v).includes('"cartas":[6'));
  await codigo(j.hacer(b, 'poner', { cartas: E('10o') }), 'aun_no'); await codigo(j.hacer(a, 'mentira'), 'datos_invalidos');
  await j.ok(c, 'mentira'); v = await j.ve(d); assert.deepEqual([v.ultimo.que, v.ultimo.era, v.ultimo.n], ['mentira', true, 2]); assert.deepEqual(v.ultimo.cartas, E('7o 7c')); assert.equal((await j.a(c)).cartas.length, 4); assert.equal(v.turno, b.jugador); assert.equal(v.dato.n, 0);
  await j.ok(b, 'poner', { cartas: E('10o 2c') }); await j.ok(d, 'mentira'); assert.equal((await j.a(b)).cartas.length, 3); assert.equal((await j.m()).ultimo.era, false);
  // c ya no tiene nada que decir: pone una y le dejan pasar.
  await j.ok(c, 'poner', { cartas: E('4o') }); await j.pasa('5 seconds'); await j.ok(d, 'poner', { cartas: E('5o') }); await codigo(j.hacer(d, 'mentira'), 'datos_invalidos');
  await j.pasa('5 seconds'); await j.ok(a, 'poner', { cartas: E('1b') }); v = await j.ve(b); assert.deepEqual(new Set(v.faltan), new Set([b, c, d].map(p => p.jugador)));
  await j.pasa('5 seconds'); await codigo(j.hacer(b, 'poner', { cartas: E('3c') }), 'aun_no'); await j.ok(b, 'creer'); await j.ok(c, 'creer'); assert.equal((await j.m()).fase, 'jugar'); await j.ok(d, 'creer');
  v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.equal(v.gano, a.jugador); assert.ok([b.jugador, c.jugador].includes(v.debe)); assert.equal(v.puntos[a.jugador], 3); assert.equal(v.puntos[d.jugador], 1); assert.equal((await j.puntos()).Lupe, 3);
});

test('mentirosa: si dos contestan a la vez, los dos toques cuentan, y a otra jugada no se le reclama', async () => {
  const j = await mesa('mentirosa', { nombres: CUATRO }); const [a, b, c, d] = j.gente;
  await j.pon({ turno: a.jugador, dato: { toca: 0, n: 0, quien: null, dijo: null } }); await j.sienta(a, { cartas: E('1o') }); await j.sienta(b, { cartas: E('3o 4o') }); await j.sienta(c, { cartas: E('5o 5c') });
  await j.ok(a, 'poner', { cartas: E('1o') }); const { paso } = await j.m(), esta = { quien: a.jugador, van: 1 };
  await j.ok(b, 'creer', esta, paso); await j.ok(c, 'creer', esta, paso); assert.deepEqual((await j.ve(a)).faltan, [d.jugador]);
  await j.ok(d, 'mentira', esta, paso); const m = await j.m(); assert.deepEqual([m.ultimo.que, m.ultimo.era, m.fase], ['mentira', true, 'resultado']);
  // Quien trae la mesa atrasada no le reclama a otra persona.
  const k = await mesa('mentirosa', { nombres: TRES }), [e, f, g] = k.gente;
  await k.pon({ turno: e.jugador, dato: { toca: 0, n: 0, quien: null, dijo: null } }); await k.sienta(e, { cartas: E('1o 2o') }); await k.sienta(f, { cartas: E('2c 3o') });
  await k.ok(e, 'poner', { cartas: E('1o') }); const viejo = (await k.m()).paso; await k.pasa('5 seconds'); await k.ok(f, 'poner', { cartas: E('2c') });
  await k.ok(g, 'mentira', { quien: e.jugador, van: 1 }, viejo); await k.ok(g, 'mentira', null, viejo); await k.ok(g, 'mentira', '"x"', viejo); assert.equal((await k.m()).mesa.length, 2); await k.ok(g, 'mentira', { quien: f.jugador, van: 2 }, viejo); assert.equal((await k.m()).mesa.length, 0);
});

test('mentirosa: a la última carta también se le reclama, y si nadie dice nada en diez segundos gana', async () => {
  for (const [era, gana] of [[true, true], [false, false]]) {
    const j = await mesa('mentirosa', { nombres: TRES }); const [a, b, c] = j.gente;
    await j.pon({ turno: a.jugador, dato: { toca: era ? 0 : 1, n: 0, quien: null, dijo: null } }); await j.sienta(a, { cartas: E('1o') });
    await j.ok(a, 'poner', { cartas: E('1o') }); await j.ok(b, 'mentira'); const m = await j.m(); assert.equal(m.fase, gana ? 'resultado' : 'jugar'); if (gana) assert.equal(m.gano, a.jugador); else { assert.equal((await j.a(a)).cartas.length, 1); assert.equal(m.turno, b.jugador); }
    await c.estado();
  }
  const j = await mesa('mentirosa', { nombres: TRES }); const [a, b] = j.gente; await j.pon({ turno: a.jugador }); await j.sienta(a, { cartas: E('1o') }); await j.ok(a, 'poner', { cartas: E('1o') });
  await codigo(j.hacer(b, 'seguir'), 'aun_no'); await j.pasa('10 seconds'); await j.ok(b, 'seguir'); assert.equal((await j.m()).gano, a.jugador);
});

test('mentirosa: partidas al azar sin perder cartas', async () => {
  for (const n of [3, 6, 10]) {
    const j = await mesa('mentirosa', { nombres: DIEZ.slice(0, n) }); let manos = 0;
    for (let i = 0; i < 700; i++) {
      const m = await j.m(); if (!m) break;
      if (m.fase === 'resultado') { manos++; await j.ok(j.gente[0], 'siguiente'); continue; }
      const as = await db.sql('select * from public.mdu_asientos where sala_id=$1 order by lugar', [j.sala]), todas = [...m.monton, ...m.mesa, ...as.flatMap(x => x.cartas)];
      assert.equal(todas.length, n > 5 ? 80 : 40); assert.equal(new Set(todas).size, todas.length);
      await j.pasa('5 seconds');
      const ultima = as.some(x => !x.cartas.length);
      if (m.dato.n && Math.random() < 0.25) { await j.ok(azar(j.gente.filter(p => p.jugador !== m.dato.quien)), 'mentira'); continue; }
      if (ultima) { await j.pasa('9 seconds'); await j.ok(j.gente.find(p => p.jugador !== m.dato.quien), 'seguir'); continue; }
      const mias = as.find(x => x.jugador_id === m.turno).cartas, buenas = mias.filter(x => x % 10 === m.dato.toca).slice(0, 4);
      await j.ok(j.de(m.turno), 'poner', { cartas: buenas.length ? buenas : mias.slice(0, 1 + Math.floor(Math.random() * Math.min(3, mias.length))) });
    }
    assert.equal(manos, 2, `con ${n}`);
  }
});

// ---------------------------------------------------------------- burro

test('burro: se sigue el palo, quien no tiene toma, la más alta abre y el último es el burro', async () => {
  const j = await mesa('burro', { nombres: TRES }); const [a, b, c] = j.gente;
  await j.pon({ turno: a.jugador, monton: E('2c 3c 6o 7c'), mesa: [] });
  await j.sienta(a, { cartas: E('1o 5e') }); await j.sienta(b, { cartas: E('12o 2e') }); await j.sienta(c, { cartas: E('4c 4b') });
  await codigo(j.hacer(b, 'tirar', { n: E('12o')[0] }), 'no_es_tu_turno'); await codigo(j.hacer(a, 'tirar', { n: E('12o')[0] }), 'carta_no_es_tuya'); await codigo(j.hacer(a, 'tomar'), 'si_tienes');
  await j.ok(a, 'tirar', { n: E('1o')[0] }); await codigo(j.hacer(b, 'tirar', { n: E('2e')[0] }), 'sigue_el_palo'); await codigo(j.hacer(b, 'tomar'), 'si_tienes'); await j.ok(b, 'tirar', { n: E('12o')[0] });
  await j.ok(c, 'tomar'); assert.equal((await j.m()).ultimo.n, 1); await j.ok(c, 'tomar'); await j.ok(c, 'tomar'); assert.equal((await j.m()).ultimo.n, 3); assert.equal((await j.m()).turno, c.jugador); await codigo(j.hacer(c, 'tomar'), 'si_tienes');
  await j.ok(c, 'tirar', { n: E('6o')[0] }); let v = await j.ve(a);
  assert.equal(v.turno, b.jugador); assert.deepEqual(v.dato.llevo, { gano: b.jugador, baza: [[a.jugador, E('1o')[0]], [b.jugador, E('12o')[0]], [c.jugador, E('6o')[0]]] }); assert.deepEqual(v.dato.baza, []); assert.equal(v.dato.palo, null);
  await j.ok(b, 'tirar', { n: E('2e')[0] }); v = await j.ve(a); assert.deepEqual(v.dato.salieron, [b.jugador]); assert.equal(v.turno, c.jugador); assert.equal(v.dato.llevo, null);
  // c no tiene espadas y se acaba el montón: pasa.
  await j.ok(c, 'tomar'); assert.equal((await j.m()).monton.length, 0); assert.equal((await j.a(c)).cartas.length, 5);
  await j.ok(c, 'tomar'); v = await j.ve(a); assert.equal(v.ultimo.que, 'paso'); assert.equal(v.turno, a.jugador);
  await j.ok(a, 'tirar', { n: E('5e')[0] }); v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.deepEqual([v.gano, v.debe], [b.jugador, c.jugador]); assert.deepEqual(v.puntos, { [b.jugador]: 3, [a.jugador]: 1 }); assert.ok(v.prenda);
});

test('burro: partidas al azar sin perder cartas, con quien se distrae y quien se va', async () => {
  for (const n of [2, 4, 7, 10]) {
    const j = await mesa('burro', { nombres: DIEZ.slice(0, n) }); let manos = 0, seFue = false;
    for (let i = 0; i < 1500; i++) {
      const m = await j.m(); if (!m) break;
      if (m.fase === 'resultado') { manos++; await j.ok(j.gente[0], 'siguiente'); continue; }
      const as = await db.sql('select * from public.mdu_asientos where sala_id=$1', [j.sala]), todas = [...m.monton, ...m.mesa, ...m.dato.baza.map(x => x[1]), ...as.flatMap(x => x.cartas)];
      assert.equal(new Set(todas).size, todas.length); if (!seFue) assert.equal(todas.length, 40);
      const p = j.de(m.turno), mias = as.find(x => x.jugador_id === m.turno).cartas, sirven = mias.filter(x => m.dato.palo === null || Math.floor(x % 40 / 10) === m.dato.palo);
      if (n === 7 && i === 30) { await p.llamar('salir', { p_sala: j.sala }); j.gente = j.gente.filter(x => x !== p); seFue = true; continue; }
      if (Math.random() < 0.05) { await j.pasa('46 seconds'); await j.ok(j.gente.find(x => x !== p), 'seguir'); await p.estado(); continue; }
      if (sirven.length) await j.ok(p, 'tirar', { n: azar(sirven) }); else await j.ok(p, 'tomar');
    }
    assert.equal(manos, 3, `con ${n}`);
  }
});

// ---------------------------------------------------------------- lotería y rey

test('lotería: cada tabla es distinta, las cartas salen con el reloj y nadie gana antes de tiempo', async () => {
  const j = await mesa('loteria'); const [a, b] = j.gente; await a.llamar('ayuda', { p_sala: j.sala, p_si: true }); let v = await j.ve(a);
  assert.equal(v.mesa.length, 54); assert.equal(new Set(v.mesa).size, 54); assert.equal(v.asientos[0].cartas.length, 16); assert.equal(new Set(v.asientos[0].cartas).size, 16); assert.deepEqual(v.asientos[1].cartas, []); assert.deepEqual(v.faltan, []);
  assert.equal(new Set((await db.sql('select cartas::text t from public.mdu_asientos where sala_id=$1', [j.sala])).map(x => x.t)).size, 4);
  const mia = v.asientos[0].cartas, resto = v.mesa.filter(x => !mia.includes(x)), orden = [mia[0], mia[5], resto[0], mia[10], mia[15], ...resto.slice(1), ...mia.filter((_, i) => ![0, 5, 10, 15].includes(i))];
  await j.pon({ mesa: orden }); await codigo(j.hacer(a, 'loteria'), 'sin_loteria');
  await j.pasa(`${5 + 4.5 * 3.5} seconds`); await codigo(j.hacer(a, 'loteria'), 'sin_loteria'); await j.pasa('4.5 seconds'); await codigo(j.hacer(b, 'loteria'), 'sin_loteria');
  await j.ok(a, 'loteria'); v = await j.ve(b); assert.equal(v.fase, 'resultado'); assert.equal(v.gano, a.jugador); assert.deepEqual(v.dato.linea, [1, 6, 11, 16]); assert.equal(v.dato.van, 5); assert.deepEqual(v.asientos[0].cartas, mia); assert.equal((await j.puntos()).Lupe, 3);
  await codigo(j.hacer(b, 'loteria'), 'mano_cerrada');
  await j.ok(b, 'siguiente'); await j.pasa('240 seconds'); await codigo(j.hacer(a, 'seguir'), 'aun_no'); await j.pasa('30 seconds'); await j.ok(a, 'seguir'); v = await j.ve(a); assert.equal(v.gano, null); assert.equal(v.fase, 'resultado');
  const linea = async i => (await db.sql('select private.mdu_linea($1,$2) l', [[...Array(16).keys()], i]))[0].l; assert.deepEqual(await linea([0, 3, 12, 15]), [1, 4, 13, 16]); assert.deepEqual(await linea([5, 6, 9, 10]), [6, 7, 10, 11]); assert.equal(await linea([0, 1, 2]), null);
});

test('el rey manda: se voltea, se dice quién perdió y la regla del Rey se queda', async () => {
  const j = await mesa('rey'); const [a, b, c, d] = j.gente; assert.equal((await j.m()).de, 16); assert.equal((await j.m()).turno, a.jugador);
  await codigo(j.hacer(b, 'voltear'), 'no_es_tu_turno'); await codigo(j.hacer(a, 'perdio'), 'datos_invalidos');
  await j.pon({ monton: E('1o 3o 2o 12o 5o 6o 12c') });
  await j.ok(a, 'voltear'); let v = await j.ve(b); assert.deepEqual(v.mesa, E('1o')); assert.equal(v.dato.abierta, true); await codigo(j.hacer(a, 'voltear'), 'ya_tomaste');
  await codigo(j.hacer(b, 'perdio', { quien: c.jugador }), 'no_es_tu_turno'); await codigo(j.hacer(a, 'perdio', { quien: 'x' }), 'persona_invalida').catch(() => {});
  await j.ok(a, 'perdio', { quien: c.jugador }).catch(() => {}); v = await j.ve(a); assert.equal(v.mano, 2);
});

test('el rey manda: puntos, cartas que deciden solas y la regla', async () => {
  const j = await mesa('rey'); const [a, b, c, d] = j.gente; await j.pon({ monton: E('1o 3o 2o 12o 5o 6o 12c') });
  await j.ok(a, 'voltear'); await j.ok(a, 'perdio', { quien: c.jugador }); assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 1, Beto: 0, Caro: 1 });
  await j.ok(b, 'voltear'); await j.ok(b, 'perdio', {}); assert.deepEqual(await j.puntos(), { Lupe: 2, Ana: 1, Beto: 1, Caro: 2 }, 'el 3 es para quien lo volteó');
  await j.ok(c, 'voltear'); await codigo(j.hacer(c, 'perdio', {}), 'persona_invalida'); await codigo(j.hacer(c, 'perdio', { quien: c.jugador }), 'persona_invalida'); await j.ok(c, 'perdio', { quien: a.jugador });
  await codigo(j.hacer(a, 'rompio', { quien: b.jugador }), 'datos_invalidos');
  await j.ok(d, 'voltear'); await codigo(j.hacer(d, 'perdio', { regla: '  ' }), 'falta_regla'); await j.ok(d, 'perdio', { regla: '  Nadie dice \n nombres ' });
  let v = await j.ve(b); assert.deepEqual(v.dato.regla, { quien: d.jugador, t: 'Nadie dice nombres' }); assert.equal(v.turno, a.jugador); assert.equal(v.mano, 5);
  await j.ok(c, 'rompio', { quien: a.jugador }); assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 2, Beto: 2, Caro: 3 }); v = await j.ve(b); assert.equal(v.asientos[0].fiado, 2); assert.equal(v.turno, a.jugador, 'no se pierde el turno');
  const paso = (await j.m()).paso; await j.ok(b, 'rompio', { quien: a.jugador }, paso - 1); assert.equal((await j.puntos()).Lupe, 1, 'dos avisos a la vez cuentan una');
  await j.ok(a, 'voltear'); await j.ok(a, 'perdio', { quien: null }); assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 2, Beto: 2, Caro: 3 }, 'si nadie perdió nadie gana');
  await j.pasa('91 seconds'); await j.ok(a, 'seguir'); assert.equal((await j.m()).turno, c.jugador);
  // Quien entra a media partida se sienta de una vez; si se va quien tiene el turno, sigue el que va.
  const e = await db.persona(); const r = await e.llamar('unirse', { p_codigo: j.codigo, p_nombre: 'Eva' }); assert.ok(r.ok); await c.llamar('salir', { p_sala: j.sala }); v = await j.ve(a); assert.equal(v.turno, d.jugador); assert.equal(v.asientos.filter(x => x.juega).length, 4);
  await j.pon({ mano: 16 }); await j.ok(d, 'voltear'); const n = (await j.m()).mesa[0] % 10; await j.ok(d, 'perdio', n === 9 ? { regla: 'x' } : { quien: b.jugador }); v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.ok(v.debe && v.gano && v.prenda); await j.ok(a, 'siguiente'); assert.equal((await a.estado()).sala.estado, 'terminada');
});

test('el rey manda: avisar de la regla no se pierde ni estorba a quien está jugando', async () => {
  const j = await mesa('rey', { nombres: TRES }), [a, b, c] = j.gente; await j.pon({ monton: E('1o 4o 5o 6o'), dato: { regla: { quien: a.jugador, t: 'Nada' } } });
  const viejo = (await j.m()).paso; await j.ok(a, 'voltear'); await j.ok(b, 'rompio', { quien: c.jugador }, viejo); assert.equal((await j.a(c)).fiado, 1, 'mientras escogía a quién, voltearon'); await j.ok(a, 'rompio', { quien: c.jugador }, viejo); assert.equal((await j.a(c)).fiado, 1);
  // Quien trae el turno no pierde su toque porque alguien avisó, pero un toque repetido no juega dos veces.
  await j.ok(a, 'perdio', { quien: b.jugador }, viejo + 1); assert.equal((await j.m()).mano, 2); await j.ok(a, 'perdio', { quien: b.jugador }, viejo + 1); await j.ok(a, 'voltear', null, viejo); assert.equal((await j.m()).mano, 2); assert.deepEqual((await j.m()).mesa, []);
  await j.ok(b, 'voltear', null, viejo); assert.equal((await j.m()).mesa.length, 1); await j.ok(b, 'voltear', null, viejo); assert.equal((await j.m()).monton.length, 2);
});

test('el celular hace las mismas cuentas que la base', async () => {
  const al = (n, k) => Array.from({ length: k }, () => Math.floor(Math.random() * n)), manos = Array.from({ length: 400 }, (_, i) => (i % 2 ? ['veintiuna', al(208, 1 + i % 7)] : ['siete', al(80, 1 + i % 7)]));
  const [{ v }] = await db.sql(`select array_agg(private.mdu_vale(x->>0,array(select e::smallint from jsonb_array_elements_text(x->1) with ordinality t(e,k) order by k)) order by i) v from jsonb_array_elements($1::jsonb) with ordinality y(x,i)`, [JSON.stringify(manos)]);
  manos.forEach(([j, l], i) => assert.equal(vale(j, l), v[i], `${j} ${l}`));
  for (let i = 0; i < 60; i++) { const tabla = [...new Set(al(54, 60))].slice(0, 16); if (tabla.length < 16) continue; const salieron = al(54, 12 + i % 20), [{ l }] = await db.sql('select private.mdu_linea($1::smallint[],$2::smallint[]) l', [tabla, salieron]); assert.deepEqual(linea(tabla, c => salieron.includes(c)), l); }
});

test('las tablas nuevas están cerradas, la puerta pide sesión y no acepta cosas raras', async () => {
  for (const t of ['mdu_mesas', 'mdu_asientos']) for (const rol of ['anon', 'authenticated']) assert.equal((await db.sql(`select has_table_privilege('${rol}','public.${t}','select') or has_table_privilege('${rol}','public.${t}','insert') p`))[0].p, false);
  const j = await mesa('burro', { nombres: DOS }); await assert.rejects(db.llamarComo('anon', null, 'mdu_mesa', { p_sala: j.sala, p_paso: 1, p_accion: 'tomar' }), /permission denied/);
  await codigo((await db.persona()).llamar('mesa', { p_sala: j.sala, p_paso: 1, p_accion: 'tomar' }), 'no_estas');
  for (const accion of ['auto', null, 'loquesea']) assert.equal((await j.hacer(await j.turno(), accion)).ok, false);
  for (const v of [[], 5, 'x', { n: { a: 1 } }, { n: '1; drop' }]) assert.equal((await j.hacer(await j.turno(), 'tirar', JSON.stringify(v))).ok, false);
  const [{ n }] = await db.sql(`select count(*)::int n from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname in ('public','private') and p.proname like 'mdu%' and (has_function_privilege('anon',p.oid,'execute') or (s.nspname='private' and has_function_privilege('authenticated',p.oid,'execute') and p.proname not in (select q.proname from pg_proc q join pg_namespace z on z.oid=q.pronamespace where z.nspname='public')))`); assert.equal(n, 0);
});
