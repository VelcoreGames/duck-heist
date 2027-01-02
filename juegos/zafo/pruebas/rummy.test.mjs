// Rummy 500, el ajuste «Con ayuda», la Lotería cantada en falso y Conquián destapado a mano.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { levantarBase, partida } from './base.mjs';
import { bajadasCon, hacen, suma, valor } from '../src/baraja.ts';

let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });

const DOS = ['Lupe', 'Ana'], TRES = [...DOS, 'Beto'], OCHO = [...TRES, 'Caro', 'Dany', 'Eli', 'Fer', 'Gabo'];
const codigo = async (promesa, c) => assert.equal((await promesa).code, c);
const bien = async promesa => { const r = await promesa; assert.equal(r.ok, true, JSON.stringify(r)); return r; };
const azar = l => l[Math.floor(Math.random() * l.length)];
const I = t => t.split(' ').filter(Boolean).map(x => 's h c d'.split(' ').indexOf(x.at(-1)) * 13 + ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'].indexOf(x.slice(0, -1).toUpperCase()));
const igual = (a, b, m) => assert.deepEqual([...a].sort((x, y) => x - y), [...b].sort((x, y) => x - y), m);

async function mesa(tipo, nombres = TRES) {
  const j = await partida(db, { tipo, nombres, modo: 'amigos' });
  j.m = async () => (await db.sql('select * from public.mdu_mesas where sala_id=$1', [j.sala]))[0];
  j.ve = async (p = j.gente[0]) => (await p.estado()).mesa;
  j.hacer = async (p, accion, valor = null, paso) => p.llamar('mesa', { p_sala: j.sala, p_paso: paso ?? (await j.m()).paso, p_accion: accion, p_valor: valor });
  j.ok = async (...a) => assert.deepEqual(await j.hacer(...a), { ok: true }, a[1]);
  j.pasa = cuanto => db.sql('update public.mdu_mesas set desde=desde-$2::interval where sala_id=$1', [j.sala, cuanto]);
  j.pon = async campos => { for (const [k, v] of Object.entries(campos)) await db.sql(`update public.mdu_mesas set ${k}=$2 where sala_id=$1`, [j.sala, v && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v]); };
  j.dato = async mas => j.pon({ dato: { ...(await j.m()).dato, ...mas } });
  j.sienta = async (p, campos) => { for (const [k, v] of Object.entries(campos)) await db.sql(`update public.mdu_asientos set ${k}=$2 where jugador_id=$1`, [p.jugador, v]); };
  j.de = id => j.gente.find(p => p.jugador === id);
  j.turno = async () => j.de((await j.m()).turno);
  j.mio = (v, p) => v.asientos.find(a => a.id === p.jugador);
  j.puntos = async p => (await p.estado()).jugadores.find(x => x.id === p.jugador).puntos;
  return j;
}

test('qué hace juego y cuánto vale: la base dice lo mismo que el celular', async () => {
  const junta = async l => (await db.sql('select private.mdu_rummy_junta($1::smallint[]) as v', [l]))[0].v, usa = async (juegos, mano, c) => (await db.sql('select private.mdu_rummy_usa($1,$2::smallint[],$3::smallint) as v', [JSON.stringify(juegos), mano, c]))[0].v;
  for (const [t, si] of [['5s 5h 5c', 1], ['5s 5h 5c 5d', 1], ['3h 4h 5h', 1], ['As 2s 3s', 1], ['Qs Ks As', 1], ['Ks As 2s', 0], ['5s 5h', 0], ['3h 4h 5s', 0], ['3h 4h 6h', 0], ['2d 3d 4d 5d 6d 7d 8d 9d 10d Jd Qd Kd Ad', 1], ['9c 10c Jc Qc', 1]]) {
    const l = I(t), r = await junta([...l].reverse()); assert.equal(!!r, !!si, t); assert.deepEqual(r, hacen([...l].reverse()), t); if (si) assert.deepEqual(r.map(c => c % 13), (t.startsWith('5s 5h') ? l : l).map(c => c % 13), t);
  }
  assert.deepEqual(await junta([3, 55, 16]), hacen([3, 55, 16]), 'con dos barajas se valen dos iguales'); assert.equal(await junta([3, 55, 4]), null);
  assert.equal((await db.sql('select private.mdu_rummy_puntos($1::smallint[]) as v', [I('2s 9s 10s Ks As')]))[0].v, 45); assert.equal(suma(I('2s 9s 10s Ks As')), 45); assert.equal(valor(I('Ah')[0]), 15);
  for (let k = 0; k < 400; k++) {
    const dos = k % 2, l = Array.from({ length: dos ? 104 : 52 }, (_, i) => i).sort(() => Math.random() - 0.5), n = 3 + Math.floor(Math.random() * 3), base = Math.random() < 0.6 ? Array.from({ length: n }, (_, i) => (Math.floor(Math.random() * 11) + i) % 13 + 13 * (k % 4)) : l.slice(0, n), x = [...new Set(base)];
    assert.deepEqual(await junta(x), hacen(x), x.join());
    // Si se puede usar una carta, la base encuentra con qué; y si no, tampoco la encuentra el celular.
    const juegos = [I('4h 5h 6h'), I('9s 9h 9c'), I('Qd Kd Ad')].map(c => ({ c, de: [] })), libres = l.filter(c => !juegos.some(g => g.c.includes(c))), mano = libres.slice(0, 9), c = libres[9], r = await usa(juegos, [...mano, c], c);
    assert.equal(!!r, bajadasCon([...mano, c], juegos, c).length > 0, `${c}: ${mano}`);
    if (r) { assert.ok(r.cartas.includes(c) && r.cartas.every(z => z === c || mano.includes(z))); assert.ok(hacen([...(r.a === undefined ? [] : juegos[r.a].c), ...r.cartas]), JSON.stringify(r)); }
  }
});

test('rummy: se toma, se baja, se pega y se tira; el pozo de en medio obliga a usar la carta', async () => {
  const j = await mesa('rummy', DOS), [a, b] = j.gente; let v = await j.ve(a);
  assert.deepEqual(v.asientos.map(x => x.n), [13, 13]); assert.equal(v.mesa.length, 1); assert.equal(v.monton, 25); assert.deepEqual(j.mio(v, b).cartas, []); assert.equal(v.dato.meta, 350); assert.deepEqual([v.mano, v.de], [1, 2]);
  await j.pon({ turno: a.jugador, mesa: I('7h 2d Kc 9d'), monton: I('3s 8c Jd 4d') }); await j.sienta(a, { cartas: I('7s 7c 5h 6h 10s') }); await j.sienta(b, { cartas: I('8h Qh Qs Qc 2c') });
  await codigo(j.hacer(b, 'robar'), 'no_es_tu_turno'); await codigo(j.hacer(a, 'tirar', { n: I('10s')[0] }), 'toma_primero'); await codigo(j.hacer(a, 'levantar', { i: 1 }), 'no_te_sirve'); await codigo(j.hacer(a, 'levantar', { i: 4 }), 'datos_invalidos');
  // Se lleva las cuatro por el 7 de corazones, y antes que nada tiene que usarlo.
  await j.ok(a, 'levantar', { i: 0 }); v = await j.ve(a); assert.equal(v.dato.debe, I('7h')[0]); assert.deepEqual(v.mesa, []); assert.equal(j.mio(v, a).n, 9); assert.deepEqual(v.ultimo.cartas, I('7h 2d Kc 9d')); assert.equal(j.mio(v, a).jugada, I('7h 2d Kc 9d').join()); assert.equal(j.mio(await j.ve(b), a).jugada, null);
  await codigo(j.hacer(a, 'tirar', { n: I('10s')[0] }), 'usa_la_del_pozo'); await codigo(j.hacer(a, 'bajar', { cartas: I('7h 7s') }), 'no_es_juego'); await codigo(j.hacer(a, 'bajar', { cartas: I('8h 7h 6h') }), 'carta_no_es_tuya'); await codigo(j.hacer(a, 'levantar', { i: 0 }), 'ya_tomaste'); await codigo(j.hacer(a, 'bajar', { cartas: I('5h 6h 10s') }), 'usa_la_del_pozo');
  await j.ok(a, 'bajar', { cartas: I('6h 7h 5h') }); v = await j.ve(b); assert.deepEqual(v.dato.juegos, [{ c: I('5h 6h 7h'), de: [a.jugador, a.jugador, a.jugador] }]); assert.equal(v.dato.debe, null); assert.equal(j.mio(v, a).ronda, 15); assert.equal(v.turno, a.jugador);
  await j.ok(a, 'tirar', { n: I('10s')[0] }); v = await j.ve(b); assert.equal(v.turno, b.jugador); assert.equal(v.dato.que, 'tomar'); assert.deepEqual(v.mesa, I('10s')); await j.ok(a, 'tirar', { n: I('2d')[0] }, v.paso - 1); assert.deepEqual((await j.m()).mesa, I('10s'), 'un toque atrasado no tira otra');
  // Ana pega en el juego de Lupe: esos puntos son de Ana.
  await j.ok(b, 'robar'); v = await j.ve(b); assert.equal(j.mio(v, b).jugada, `${I('3s')[0]}`); assert.equal(v.ultimo.cartas, undefined, 'nadie más sabe cuál salió'); await codigo(j.hacer(b, 'pegar', { cartas: I('2c'), a: 0 }), 'ahi_no_queda'); await codigo(j.hacer(b, 'pegar', { cartas: I('2c'), a: 3 }), 'datos_invalidos');
  await j.ok(b, 'pegar', { cartas: I('8h'), a: 0 }); await j.ok(b, 'bajar', { cartas: I('Qs Qh Qc') }); v = await j.ve(a); assert.deepEqual(v.dato.juegos[0], { c: I('5h 6h 7h 8h'), de: [a.jugador, a.jugador, a.jugador, b.jugador] }); assert.equal(j.mio(v, b).ronda, 35); await j.ok(b, 'tirar', { n: I('2c')[0] });
  // Una de arriba se toma sin compromiso. Ana cierra al tirar la última.
  await j.ok(a, 'levantar', { i: 1 }); assert.equal((await j.m()).dato.debe, null); await j.ok(a, 'tirar', { n: I('2c')[0] }); await j.ok(b, 'robar'); await j.sienta(b, { cartas: I('8c') }); await j.ok(b, 'tirar', { n: I('8c')[0] });
  v = await j.ve(a); assert.equal(v.fase, 'resultado'); assert.equal(v.dato.cerro, b.jugador); const queda = suma(j.mio(v, a).cartas); assert.equal(j.mio(v, a).gana, 15 - queda); assert.ok(15 - queda < 0); assert.equal(j.mio(v, b).gana, 35); assert.equal(v.gano, b.jugador); assert.equal(v.debe, null); assert.deepEqual([v.mano, v.de], [1, 2]);
  igual(j.mio(await j.ve(b), a).cartas, j.mio(v, a).cartas, 'al final se enseñan las que quedaron'); assert.equal(await j.puntos(a), 0, 'en la sala nadie baja de cero'); assert.equal(await j.puntos(b), 35);
  await j.ok(b, 'siguiente'); v = await j.ve(a); assert.equal(v.mano, 2); assert.equal(j.mio(v, a).fichas, 15 - queda); assert.equal(j.mio(v, a).ronda, 0); assert.equal(v.turno, b.jugador, 'abre la otra persona'); assert.deepEqual(v.dato.juegos, []);
});

test('rummy: gana quien llega a la meta sin empatar, y quien va al último debe el favor', async () => {
  const j = await mesa('rummy', TRES), [a, b, c] = j.gente; assert.deepEqual((await j.ve()).asientos.map(x => x.n), [7, 7, 7]);
  const arma = async (fichas, ronda) => { await j.pon({ turno: a.jugador, monton: I('3s 4s') }); await j.dato({ que: 'jugar', debe: null }); for (const [i, p] of j.gente.entries()) await j.sienta(p, { fichas: fichas[i], ronda: ronda[i], cartas: i ? I('2s') : I('3c') }); await db.sql('update public.mdu_jugadores set puntos=greatest(0,(select fichas from public.mdu_asientos where jugador_id=id)) where sala_id=$1', [j.sala]); await j.ok(a, 'tirar', { n: I('3c')[0] }); return j.ve(); };
  let v = await arma([300, 310, 0], [50, 45, 0]); assert.equal(v.fase, 'resultado'); assert.deepEqual(v.asientos.map(x => x.fichas), [350, 350, -5]); assert.deepEqual([v.mano, v.de], [1, 2], 'empatados arriba: se juega otra'); assert.equal(v.gano, a.jugador, 'de la mano'); assert.equal(v.debe, null);
  await j.ok(a, 'siguiente'); v = await arma([340, 340, -5], [60, 0, 20]); assert.deepEqual(v.asientos.map(x => x.fichas), [400, 335, 10]); assert.deepEqual([v.mano, v.de], [2, 2]); assert.equal(v.gano, a.jugador); assert.equal(v.debe, c.jugador); assert.ok(v.prenda); assert.deepEqual(await Promise.all([j.puntos(a), j.puntos(b), j.puntos(c)]), [400, 335, 10]);
  await codigo(a.llamar('largo', { p_sala: j.sala, p_largo: 3 }), 'datos_invalidos'); await bien(a.llamar('largo', { p_sala: j.sala, p_largo: 1 })); assert.deepEqual([(await j.ve()).mano, (await j.ve()).de], [2, 2], 'ya ganó alguien: alargar no la revive');
  await j.ok(b, 'siguiente'); assert.equal((await a.estado()).sala.estado, 'terminada');
  const u = (await db.sql("select sum(acabadas)::int as si,sum(dejadas)::int as no from public.mdu_uso where tipo='rummy'"))[0]; assert.deepEqual(u, { si: 1, no: 0 });
});

test('rummy: se puede alargar a media partida, y se acaba la mano cuando no queda mazo', async () => {
  const j = await mesa('rummy', TRES), [a, b] = j.gente; let e = await a.estado(); assert.deepEqual(e.sala.cuantas, [200, 350, 500]);
  await bien(b.llamar('largo', { p_sala: j.sala, p_largo: 1 })); assert.equal((await j.ve()).dato.meta, 500); assert.equal((await j.ve()).de, 2); await bien(b.llamar('largo', { p_sala: j.sala, p_largo: -1 })); assert.equal((await j.ve()).dato.meta, 200);
  await j.pon({ turno: a.jugador, monton: I('3s') }); await j.sienta(a, { cartas: I('As Kd') }); await j.ok(a, 'robar'); await j.ok(a, 'tirar', { n: I('As')[0] }); const v = await j.ve(); assert.equal(v.fase, 'resultado'); assert.equal(v.dato.cerro, null); assert.equal(j.mio(v, a).gana, -15);
});

test('rummy: si alguien no contesta se juega por esa persona, y si se va sus cartas regresan al mazo', async () => {
  const j = await mesa('rummy', TRES), [a, b, c] = j.gente; await j.pon({ turno: a.jugador, mesa: I('7h 2d'), monton: I('3s 4s 5s 6s') }); await j.sienta(a, { cartas: I('7s 7c 10s') });
  await j.ok(a, 'levantar', { i: 0 }); await codigo(j.hacer(b, 'seguir'), 'aun_no'); await j.pasa('91 seconds'); await j.ok(b, 'seguir'); let v = await j.ve(b); assert.deepEqual(v.dato.juegos.map(g => g.c), [I('7s 7h 7c')], 'usa la que debía'); assert.deepEqual(v.mesa, I('10s'), 'y tira la que más vale'); assert.equal(v.turno, b.jugador); assert.equal(v.dato.debe, null);
  await j.pasa('91 seconds'); await j.ok(c, 'seguir'); v = await j.ve(c); assert.equal(v.turno, c.jugador); assert.equal(v.monton, 3);
  await j.ok(c, 'robar'); const suyas = (await j.ve(c)).asientos.find(x => x.id === c.jugador).cartas; await bien(c.llamar('salir', { p_sala: j.sala })); v = await j.ve(a); assert.equal(v.turno, a.jugador); assert.equal(v.dato.que, 'tomar'); assert.equal(v.monton, 2 + suyas.length); igual((await j.m()).monton.slice(2), suyas);
});

test('rummy: partidas completas al azar, sin que se pierda ni se repita una carta', async () => {
  for (const nombres of [DOS, TRES, OCHO]) {
    const j = await mesa('rummy', nombres); let n = 0, mano = 0, fuera = null, meta = 0; const total = nombres.length > 4 ? 104 : 52;
    for (; n < 2500; n++) {
      const vivos = j.gente.filter(p => p !== fuera), e = await vivos[0].estado(); if (e.sala.estado === 'terminada') break; const v = e.mesa;
      if (v.mano !== mano) { mano = v.mano; meta = Math.max(20, 120 - mano * 20); await j.dato({ meta }); }
      if (n === 15 && nombres.length > 4) { fuera = j.gente[3]; await bien(fuera.llamar('salir', { p_sala: j.sala })); continue; }
      const todas = [...(await db.sql('select cartas from public.mdu_asientos where sala_id=$1', [j.sala])).flatMap(x => x.cartas), ...v.mesa, ...(await j.m()).monton, ...v.dato.juegos.flatMap(g => g.c)]; assert.equal(todas.length, total); assert.equal(new Set(todas).size, total);
      for (const g of v.dato.juegos) { assert.deepEqual(hacen(g.c), g.c); assert.equal(g.de.length, g.c.length); }
      for (const a of v.asientos.filter(x => x.juega)) assert.equal(a.ronda, v.dato.juegos.reduce((s, g) => s + g.c.reduce((t, c, i) => t + (g.de[i] === a.id ? valor(c) : 0), 0), 0));
      if (v.fase !== 'jugar') { await j.ok(azar(vivos), 'siguiente'); continue; }
      const p = j.de(v.turno), mia = await j.ve(p), cartas = mia.asientos.find(x => x.id === p.jugador).cartas, { juegos, que, debe } = mia.dato; let r;
      if (que === 'tomar') {
        const sirven = mia.mesa.flatMap((c, i) => (i === mia.mesa.length - 1 || bajadasCon([...cartas, ...mia.mesa.slice(i)], juegos, c).length ? [i] : []));
        r = await j.hacer(p, ...(Math.random() < 0.4 && sirven.length ? ['levantar', { i: azar(sirven) }] : ['robar']));
      } else {
        const b = (debe !== null ? [debe] : cartas).flatMap(c => bajadasCon(cartas, juegos, c));
        r = b.length ? await (x => j.hacer(p, x.en === null ? 'bajar' : 'pegar', { cartas: x.c, ...(x.en === null ? {} : { a: x.en }) }))(azar(b)) : await j.hacer(p, 'tirar', { n: azar(cartas) });
      }
      assert.deepEqual(r, { ok: true }, JSON.stringify([que, debe, cartas, juegos]));
    }
    assert.ok(n < 2500, `con ${nombres.length} no acabó`);
  }
});

test('con ayuda: empieza apagada, la prende cualquiera, la ven todos y sigue en la revancha', async () => {
  const j = await mesa('conquian', DOS), [a, b] = j.gente; assert.equal((await a.estado()).sala.ayuda, false); const rev = (await b.estado()).rev;
  await bien(b.llamar('ayuda', { p_sala: j.sala, p_si: true })); assert.equal((await a.estado()).sala.ayuda, true); assert.ok((await a.estado()).rev > rev); await codigo((await db.persona()).llamar('ayuda', { p_sala: j.sala, p_si: false }), 'no_estas');
  await bien(a.llamar('acabar', { p_sala: j.sala })); const r = await bien(a.llamar('revancha', { p_sala: j.sala })); assert.equal((await a.llamar('estado', { p_sala: r.sala })).sala.ayuda, true); await bien(a.llamar('ayuda', { p_sala: r.sala, p_si: null })); assert.equal((await a.llamar('estado', { p_sala: r.sala })).sala.ayuda, false);
});

test('lotería: sin ayuda, cantar en falso se ve y cuesta tres cartas; con ayuda solo avisa', async () => {
  const j = await mesa('loteria', DOS), [a, b] = j.gente, m = await j.m(); await j.sienta(a, { cartas: [...m.mesa.slice(5, 9), ...m.mesa.slice(20, 32)] });
  await j.pasa('12 seconds'); let v; await j.ok(a, 'loteria'); v = await j.ve(b); assert.deepEqual(v.ultimo, { quien: a.jugador, que: 'falsa' }); assert.equal(v.fase, 'jugar'); assert.equal(j.mio(v, a).ronda, 5); await codigo(j.hacer(a, 'loteria'), 'loteria_espera');
  await bien(a.llamar('ayuda', { p_sala: j.sala, p_si: true })); await j.pasa('15 seconds'); await codigo(j.hacer(a, 'loteria'), 'sin_loteria'); assert.equal(j.mio(await j.ve(b), a).ronda, 5);
  await j.pasa('18 seconds'); await j.ok(a, 'loteria'); v = await j.ve(b); assert.equal(v.fase, 'resultado'); assert.equal(v.gano, a.jugador); assert.deepEqual(v.puntos, { [a.jugador]: 3 }); assert.equal(v.ultimo, null);
});

test('conquián: cada quien destapa su carta, y por quien no contesta se destapa y se deja pasar', async () => {
  const j = await mesa('conquian', TRES); let v = await j.ve(); assert.deepEqual([v.dato.carta, v.dato.tapada, v.dato.quedan], [null, true, 3]); const n = v.monton, p = await j.turno(), q = j.gente.find(x => x !== p);
  await codigo(j.hacer(p, 'paso', { carta: null }), 'falta_destapar'); await codigo(j.hacer(p, 'usar', { cartas: [], carta: null }), 'falta_destapar'); await codigo(j.hacer(q, 'destapar'), 'no_es_tu_turno'); await j.ok(p, 'destapar'); v = await j.ve(q); assert.equal(v.turno, p.jugador); assert.equal(v.dato.tapada, false); assert.equal(v.monton, n - 1); assert.equal(v.ultimo.que, 'destapo'); assert.equal(v.ultimo.naipe, v.dato.carta);
  await codigo(j.hacer(p, 'destapar'), 'datos_invalidos'); await j.ok(p, 'destapar', null, v.paso - 1); assert.equal((await j.m()).monton.length, n - 1, 'dos toques no destapan dos');
  for (let k = 0; k < 3; k++) await j.ok(await j.turno(), 'paso', { carta: v.dato.carta }); v = await j.ve(); assert.equal(v.dato.tapada, true); assert.notEqual(v.turno, p.jugador);
  const t = await j.turno(); await j.pasa('61 seconds'); await j.ok(j.gente.find(x => x !== t), 'seguir'); v = await j.ve(); assert.equal(v.dato.tapada, false); assert.equal(v.dato.quedan, 2); assert.notEqual(v.turno, t.jugador);
  // Una partida que ya iba antes de este cambio no trae "tapada", y sigue igual.
  const d = (await j.m()).dato; delete d.tapada; await j.pon({ dato: d }); await j.ok(await j.turno(), 'paso', { carta: d.carta });
});
