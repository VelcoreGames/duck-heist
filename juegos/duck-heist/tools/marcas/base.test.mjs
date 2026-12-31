// Marcas entre amigos: la base de datos, probada en un Postgres temporal con las migraciones del sitio.
//   (cd ../zafo/pruebas && npm ci) && node --test tools/marcas/base.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { levantarBase } from '../../../zafo/pruebas/base.mjs';

let db, van = 0;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });

/** El día del banco: hoy, o tantos días antes o después. */
const dia = (n = 0) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
async function gente(...nombres) {
  const l = [];
  for (const n of nombres) {
    const u = `${n}_${++van}`, id = await db.nuevaCuenta({ anonima: false, email: `${u.toLowerCase()}@prueba.test` });
    const llama = (fn, args) => db.llamarComo('authenticated', id, fn, args);
    assert.equal((await llama('vg_auth_claim_username', { p_username: u })).ok, true);
    l.push({ id, u, llama, ver: (d = dia()) => llama('vg_marcas_ver', { p_dia: d }),
      poner: (puntos, piso = 3, d = dia(), records = {}) => llama('vg_marcas_poner', { p_dia: d, p_puntos: puntos, p_piso: piso, p_records: records }),
      records: r => llama('vg_marcas_poner', { p_records: r }) });
  }
  return l;
}
const une = async (a, b) => { await a.llama('vg_amigos_pedir', { p_usuario: b.u }); await b.llama('vg_amigos_contestar', { p_usuario: a.u, p_si: true }); };
const amigos = async (...n) => { const l = await gente(...n); for (const q of l.slice(1)) await une(l[0], q); return l; };
const tabla = r => r.gente.map(q => [q.u, q.puntos ?? null]);

test('la tabla lleva a quien va ganando arriba y a quien no ha jugado al final', async () => {
  const [a, b, c, d] = await amigos('Ana', 'Beto', 'Caro', 'Dani');
  await b.llama('vg_amigos_ver', { p_haciendo: 'guarida', p_aspecto: 'king' });
  await a.poner(6000, 4); await b.poner(9000, 5);
  const r = await c.poner(7000, 2); assert.deepEqual(tabla(r), [[c.u, 7000], [a.u, 6000], [b.u, 9000]].filter(q => q[0] !== b.u), 'Caro solo tiene a Ana');
  const v = await a.ver();
  assert.equal(v.ok, true); assert.equal(v.dia, dia()); assert.equal(v.ayer, null);
  assert.deepEqual(tabla(v), [[b.u, 9000], [c.u, 7000], [a.u, 6000], [d.u, null]]);
  assert.deepEqual(v.gente.map(q => !!q.yo), [false, false, true, false]);
  assert.equal(v.gente[0].aspecto, 'king'); assert.equal(v.gente[0].piso, 5); assert.equal(v.gente[3].aspecto, 'robber'); assert.equal('puntos' in v.gente[3], false);
});

test('sin amigos la tabla es solo tuya, y quien no es tu amigo no sale', async () => {
  const [a, x] = await gente('Ana', 'Ximena'); await x.poner(15000);
  assert.deepEqual(tabla(await a.ver()), [[a.u, null]]); await a.poner(100, 1); assert.deepEqual(tabla(await a.ver()), [[a.u, 100]]);
  await a.llama('vg_amigos_pedir', { p_usuario: x.u }); assert.equal((await a.ver()).gente.length, 1, 'una solicitud sin contestar no enseña nada'); assert.equal((await x.ver()).gente.length, 1);
  await x.llama('vg_amigos_contestar', { p_usuario: a.u, p_si: false }); assert.equal((await a.ver()).gente.length, 1);
});

test('al quitar a alguien los dos dejan de verse', async () => {
  const [a, b] = await amigos('Ana', 'Beto'); await a.poner(1); await b.poner(2); assert.equal((await a.ver()).gente.length, 2);
  await b.llama('vg_amigos_quitar', { p_usuario: a.u }); assert.deepEqual(tabla(await a.ver()), [[a.u, 1]]); assert.deepEqual(tabla(await b.ver()), [[b.u, 2]]);
});

test('solo cuenta tu mejor intento, y mandarlo dos veces no cambia nada', async () => {
  const [a, b] = await amigos('Ana', 'Beto'); await a.poner(8000, 5); await b.poner(8000, 4);
  assert.deepEqual(tabla(await a.ver()), [[a.u, 8000], [b.u, 8000]], 'en empate va arriba quien lo hizo primero');
  await a.poner(8000, 5); await a.poner(3000, 6); assert.deepEqual(tabla(await b.ver()), [[a.u, 8000], [b.u, 8000]], 'repetir no la baja');
  assert.equal((await b.ver()).gente[0].piso, 6); assert.deepEqual(tabla(await b.poner(8001, 1)), [[b.u, 8001], [a.u, 8000]]); assert.equal((await a.ver()).gente[0].piso, 4);
});

test('el pan de ayer es de quien ganó ayer entre dos o más', async () => {
  const [a, b, c] = await amigos('Ana', 'Beto', 'Caro');
  await a.poner(5000, 3, dia(-1)); assert.equal((await a.ver()).ayer, null, 'jugar solo no gana nada');
  await b.poner(7000, 3, dia(-1)); assert.equal((await a.ver()).ayer, b.u); assert.equal((await a.ver()).gente.every(q => q.puntos === undefined), true, 'lo de ayer no se mezcla con hoy');
  await c.poner(9000, 3, dia(-1)); assert.equal((await a.ver()).ayer, c.u); assert.equal((await b.ver()).ayer, a.u === c.u ? null : b.u, 'Beto no tiene a Caro');
  assert.equal((await a.ver(dia(-1))).ayer, null); assert.deepEqual(tabla(await a.ver(dia(-1))), [[c.u, 9000], [b.u, 7000], [a.u, 5000]]);
  assert.equal((await a.ver(dia(1))).ayer, null, 'el pan es del día anterior, no de hace dos');
});

test('los días y los números que no pueden ser no entran', async () => {
  const [a] = await gente('Ana');
  for (const d of [dia(-3), dia(2), '2026-13-45', '2027-02-30', 'hoy', '', "2027-01-01'; drop table x"]) assert.equal((await a.poner(10, 1, d)).code, 'dia', `poner ${d}`);
  for (const d of [dia(-15), dia(2), 'hoy', '', null]) assert.equal((await a.ver(d)).code, 'dia', `ver ${d}`);
  for (const [p, s] of [[-1, 3], [100000, 3], [null, 3], [10, 0], [10, 7], [10, null]]) assert.equal((await a.poner(p, s)).code, 'no_se_puede', `${p} en ${s}`);
  assert.deepEqual(tabla(await a.ver()), [[a.u, null]]); for (const d of [dia(-2), dia(-1), dia(), dia(1)]) assert.equal((await a.poner(0, 1, d)).ok, true, d);
});

test('los récords solo mejoran, y lo raro se queda fuera', async () => {
  const [a, b] = await amigos('Ana', 'Beto'); const de = async () => { const q = (await b.ver()).gente.find(x => x.u === a.u); return [q.sinfin, q.banco, q.tren, q.sebusca]; };
  assert.deepEqual(await de(), [undefined, undefined, undefined, undefined]);
  assert.equal((await a.records({ sinfin: { easy: 12, hard: 4 }, banco: { normal: 1300 }, tren: { normal: 754 }, sebusca: 4 })).ok, true);
  assert.deepEqual(await de(), [{ easy: 12, hard: 4 }, { normal: 1300 }, { normal: 754 }, 4]);
  await a.records({ sinfin: { easy: 3, hard: 9, mad: 1 }, banco: { normal: 1400, hard: 2000 }, tren: { normal: 700 }, sebusca: 2 });
  assert.deepEqual(await de(), [{ easy: 12, hard: 9, mad: 1 }, { normal: 1300, hard: 2000 }, { normal: 700 }, 4]);
  const antes = await de(); for (const r of [{}, { sinfin: { easy: 1e9, otra: 5, hard: '99', mad: -3, normal: null } }, { banco: { normal: 3 }, tren: { normal: 0 } }, { sinfin: [1, 2], banco: 'x', tren: 7 }, { sebusca: 'diez' }, [1], 5, null]) assert.equal((await a.records(Array.isArray(r) || r === null || typeof r !== 'object' ? JSON.stringify(r) : r)).ok, true, JSON.stringify(r));
  assert.deepEqual(await de(), antes); await a.records({ sebusca: 99, sinfin: { easy: 12.9 } }); assert.deepEqual((await de())[3], 10); assert.equal((await de())[0].easy, 12);
});

test('hay un tope de guardados por hora', async () => {
  const [a] = await gente('Ana'); for (let i = 0; i < 60; i++) assert.equal((await a.poner(i)).ok, true, String(i));
  assert.equal((await a.poner(999)).code, 'muchas'); assert.deepEqual(tabla(await a.ver()), [[a.u, 59]]);
  await db.sql("update public.vg_records set guardo_desde=now()-interval '61 minutes' where user_id=$1", [a.id]); assert.equal((await a.poner(999)).ok, true);
});

test('las marcas viejas se borran solas y las cuentas borradas se llevan las suyas', async () => {
  const [a, b] = await amigos('Ana', 'Beto'); await a.poner(5); await b.poner(6);
  await db.sql("insert into public.vg_marcas(user_id,dia,puntos,piso) values($1,current_date-20,9,1),($1,current_date-10,9,1)", [a.id]); await a.poner(7);
  assert.equal((await db.sql('select count(*)::int n from public.vg_marcas where user_id=$1', [a.id]))[0].n, 2);
  await db.sql('delete from auth.users where id=$1', [a.id]); assert.equal((await db.sql('select count(*)::int n from public.vg_marcas where user_id=$1', [a.id]))[0].n, 0); assert.equal((await b.ver()).gente.length, 1);
});

test('PC y celular al mismo tiempo dejan lo mejor de los dos', async () => {
  const [a] = await gente('Ana'); await Promise.all(Array.from({ length: 20 }, (_, i) => a.poner(1000 + i * 100, 1 + i % 6, dia(), { sinfin: { easy: i + 1 } })));
  const q = (await a.ver()).gente[0]; assert.deepEqual([q.puntos, q.piso, q.sinfin.easy], [2900, 6, 20]);
});

test('sin sesión, sin nombre y directo a las tablas no se puede', async () => {
  const [a] = await gente('Ana'); await a.poner(5); const sin = await db.nuevaCuenta({ anonima: false, email: 'sin-nombre-marcas@prueba.test' });
  assert.equal((await db.llamarComo('authenticated', sin, 'vg_marcas_ver', { p_dia: dia() })).code, 'sin_usuario'); assert.equal((await db.llamarComo('authenticated', sin, 'vg_marcas_poner', {})).code, 'sin_usuario');
  assert.equal((await db.llamarComo('authenticated', null, 'vg_marcas_ver', { p_dia: dia() })).code, 'invalid_session');
  await assert.rejects(db.llamarComo('anon', null, 'vg_marcas_ver', { p_dia: dia() }), /permission denied/); await assert.rejects(db.llamarComo('anon', null, 'vg_marcas_poner', {}), /permission denied/);
  const c = await db.pool.connect();
  try {
    for (const rol of ['authenticated', 'anon']) for (const q of ['select * from public.vg_marcas', 'select * from public.vg_records', "update public.vg_marcas set puntos=99999", "select private.vg_marcas_junta('{}','{}',true)", "select private.vg_marcas_dia('2027-01-01')"]) {
      await c.query('begin'); await c.query(`set local role ${rol}`); await assert.rejects(c.query(q), /permission denied/, `${rol}: ${q}`); await c.query('rollback');
    }
  } finally { c.release(); }
});

test('la migración se puede aplicar dos veces sin perder nada', async () => {
  const { readFileSync } = await import('node:fs'), [a] = await gente('Ana'); await a.poner(1234);
  await db.pool.query(readFileSync(new URL('../../../../supabase/migrations/20270105_marcas.sql', import.meta.url), 'utf8')); assert.deepEqual(tabla(await a.ver()), [[a.u, 1234]]);
});
