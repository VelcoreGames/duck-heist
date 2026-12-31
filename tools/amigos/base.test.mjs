// Amigos: la base de datos, probada en un Postgres temporal con las migraciones del sitio.
//   (cd juegos/me-debes-una/pruebas && npm ci) && node --test tools/amigos/base.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { levantarBase } from '../../juegos/me-debes-una/pruebas/base.mjs';

let db, van = 0;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });

/** Una cuenta con correo confirmado y nombre de usuario. */
async function gente(...nombres) {
  const l = [];
  for (const n of nombres) {
    const u = `${n}_${++van}`, id = await db.nuevaCuenta({ anonima: false, email: `${u.toLowerCase()}@prueba.test` });
    const llama = (fn, args) => db.llamarComo('authenticated', id, 'vg_amigos_' + fn, args);
    assert.equal((await db.llamarComo('authenticated', id, 'vg_auth_claim_username', { p_username: u })).ok, true);
    l.push({ id, u, llama, ver: (h = 'guarida', a = 'robber') => llama('ver', { p_haciendo: h, p_aspecto: a }), pedir: q => llama('pedir', { p_usuario: q?.u ?? q }), contestar: (q, si) => llama('contestar', { p_usuario: q.u, p_si: si }),
      quitar: q => llama('quitar', { p_usuario: q.u }), invitar: (q, c = 'ACDEF') => llama('invitar', { p_usuario: q.u, p_codigo: c }), invitacion: (q, si) => llama('invitacion', { p_usuario: q.u, p_si: si }), cerrar: c => llama('cerrar', { p_codigo: c }) });
  }
  return l;
}
const amigos = async (...n) => { const l = await gente(...n); for (const q of l.slice(1)) { await l[0].pedir(q); await q.contestar(l[0], true); } return l; };
const nombres = l => l.map(q => q.u);

test('pedir, ver la solicitud y aceptarla', async () => {
  const [a, b] = await gente('Ana', 'Beto');
  assert.deepEqual(await a.ver(), { ok: true, amigos: [], piden: [], pedi: [], invitan: [] });
  assert.equal((await a.pedir(b.u.toUpperCase())).code, 'mandada');
  assert.deepEqual((await a.ver()).pedi, [b.u]);
  assert.deepEqual((await b.ver()).piden, [{ u: a.u, aspecto: 'robber' }]);
  assert.equal((await b.contestar(a, true)).ok, true);
  const v = await a.ver();
  assert.deepEqual(v.amigos, [{ u: b.u, aspecto: 'robber', haciendo: 'guarida', invite: null }]); assert.deepEqual(v.pedi, []);
  assert.deepEqual(nombres((await b.ver()).amigos), [a.u]);
});

test('lo que contesta pedir en cada caso', async () => {
  const [a, b] = await gente('Ana', 'Beto');
  assert.equal((await a.pedir(a)).code, 'tu');
  for (const n of ['nadie_aqui', '', 'x', "o'; drop table", null]) assert.equal((await a.pedir(n)).code, 'no_existe');
  assert.equal((await a.pedir(` ${b.u} `)).code, 'mandada'); assert.equal((await a.pedir(b)).code, 'mandada');
  await b.contestar(a, true); assert.equal((await a.pedir(b)).code, 'ya'); assert.equal((await b.pedir(a)).code, 'ya');
});

test('si los dos se agregan quedan de amigos, aunque sea al mismo tiempo', async () => {
  const [a, b] = await gente('Ana', 'Beto'); await a.pedir(b); assert.equal((await b.pedir(a)).code, 'amigos'); assert.deepEqual(nombres((await a.ver()).amigos), [b.u]);
  for (let i = 0; i < 8; i++) {
    const [x, y] = await gente('Uno', 'Dos'); const r = await Promise.all([x.pedir(y), y.pedir(x)]);
    assert.deepEqual(r.map(q => q.code).sort(), ['amigos', 'mandada']); assert.equal((await x.ver()).amigos.length, 1); assert.equal((await y.ver()).amigos.length, 1);
  }
});

test('decir que no es en silencio y no se puede insistir', async () => {
  const [a, b] = await gente('Ana', 'Beto'); await a.pedir(b); assert.equal((await b.contestar(a, false)).ok, true);
  const limpio = async () => { const v = await b.ver(); assert.deepEqual([v.piden, v.amigos], [[], []]); };
  await limpio(); assert.deepEqual((await a.ver()).pedi, [b.u]);
  assert.equal((await a.pedir(b)).code, 'mandada'); await limpio();
  await a.quitar(b); assert.deepEqual((await a.ver()).pedi, []); assert.equal((await a.pedir(b)).code, 'mandada'); await limpio(); assert.deepEqual((await a.ver()).pedi, [b.u]);
  // No puede aceptarse a sí misma, ni contestar por la otra persona.
  assert.equal((await a.contestar(b, true)).code, 'no_hay'); await limpio();
  assert.equal((await b.pedir(a)).code, 'amigos'); assert.deepEqual(nombres((await a.ver()).amigos), [b.u]);
});

test('quien dijo que no y luego agrega a quien ya retiró su solicitud, le pide', async () => {
  const [a, b] = await gente('Ana', 'Beto'); await a.pedir(b); await b.contestar(a, false); await a.quitar(b);
  assert.equal((await b.pedir(a)).code, 'mandada'); assert.deepEqual(nombres((await a.ver()).piden), [b.u]); assert.deepEqual((await b.ver()).pedi, [a.u]);
  assert.equal((await a.contestar(b, true)).ok, true); assert.equal((await b.ver()).amigos.length, 1);
});

test('retirar una solicitud y quitar a un amigo', async () => {
  const [a, b] = await gente('Ana', 'Beto'); await a.pedir(b); await a.quitar(b); assert.deepEqual((await b.ver()).piden, []); assert.equal((await b.contestar(a, true)).code, 'no_hay');
  await a.pedir(b); await b.contestar(a, true); await b.invitar(a); assert.equal((await b.quitar(a)).ok, true);
  const v = await a.ver(); assert.deepEqual([v.amigos, v.invitan, v.pedi], [[], [], []]); assert.equal((await a.invitar(b)).code, 'no_amigos'); assert.equal((await a.pedir(b)).code, 'mandada');
});

test('quién está y qué hace', async () => {
  const [a, b] = await amigos('Ana', 'Beto'); await b.ver('sinfin', 'gangster');
  assert.deepEqual((await a.ver()).amigos[0], { u: b.u, aspecto: 'gangster', haciendo: 'sinfin', invite: null });
  await b.ver('<b>hola', '../../x'); assert.deepEqual((await a.ver()).amigos[0], { u: b.u, aspecto: 'robber', haciendo: 'guarida', invite: null });
  await db.sql(`update public.vg_amigos_yo set visto_en=now()-interval '2 minutes' where user_id=$1`, [b.id]); assert.equal((await a.ver()).amigos[0].haciendo, '');
});

test('invitar, enterarse y entrar', async () => {
  const [a, b] = await amigos('Ana', 'Beto'); assert.equal((await a.invitar(b, 'ACDEF')).code, 'mandada'); assert.equal((await a.ver()).amigos[0].invite, 'mandada');
  const i = (await b.ver()).invitan; assert.equal(i.length, 1); assert.deepEqual([i[0].u, i[0].codigo, i[0].aspecto], [a.u, 'ACDEF', 'robber']); assert.ok(i[0].quedan > 590 && i[0].quedan <= 600);
  assert.deepEqual(await b.invitacion(a, true), { ok: true, code: 'ok', codigo: 'ACDEF' }); assert.deepEqual((await b.ver()).invitan, []); assert.equal((await a.ver()).amigos[0].invite, null);
});

test('ahora no, y volver a invitar', async () => {
  const [a, b] = await amigos('Ana', 'Beto'); await a.invitar(b); assert.equal((await b.invitacion(a, false)).ok, true); assert.deepEqual((await b.ver()).invitan, []); assert.equal((await a.ver()).amigos[0].invite, 'no');
  await a.invitar(b, 'GHJKM'); assert.equal((await b.ver()).invitan[0].codigo, 'GHJKM'); assert.equal((await a.ver()).amigos[0].invite, 'mandada');
});

test('la invitación se acaba sola o al cerrar la sala', async () => {
  const [a, b, c] = await amigos('Ana', 'Beto', 'Caro'); await a.invitar(b, 'ACDEF'); await a.invitar(c, 'GHJKM'); await a.cerrar('ACDEF');
  assert.deepEqual((await b.ver()).invitan, []); assert.equal((await b.invitacion(a, true)).code, 'vencida'); assert.equal((await c.ver()).invitan.length, 1);
  await db.sql(`update public.vg_invitaciones set vence_en=now()-interval '1 second' where para=$1`, [c.id]); assert.deepEqual((await c.ver()).invitan, []); assert.equal((await c.invitacion(a, true)).code, 'vencida'); assert.equal((await a.ver()).amigos.find(q => q.u === c.u).invite, null);
});

test('si quien invitó ya no está, la invitación no se ve ni se puede aceptar; si regresa, sigue ahí', async () => {
  const [a, b] = await amigos('Ana', 'Beto'); await db.sql('delete from public.vg_amigos_yo where user_id=$1', [a.id]); await a.invitar(b); assert.equal((await b.ver()).invitan.length, 1);
  await db.sql(`update public.vg_amigos_yo set visto_en=now()-interval '4 minutes' where user_id=$1`, [a.id]); assert.deepEqual((await b.ver()).invitan, []); assert.equal((await b.invitacion(a, true)).code, 'vencida');
  await a.ver('juntos'); assert.equal((await b.ver()).invitan.length, 1); assert.equal((await b.invitacion(a, true)).codigo, 'ACDEF');
});

test('solo un amigo invita, y con un código de verdad', async () => {
  const [a, b, c] = await gente('Ana', 'Beto', 'Caro'); assert.equal((await a.invitar(b)).code, 'no_amigos'); await a.pedir(b); assert.equal((await a.invitar(b)).code, 'no_amigos'); assert.equal((await b.invitar(a)).code, 'no_amigos');
  await b.contestar(a, true); for (const x of ['', 'ACDE', 'ACDEFG', 'acdef', 'ACDE1', '<a>bc', null]) assert.equal((await a.invitar(b, x)).code, 'codigo');
  assert.equal((await c.invitacion(a, true)).code, 'vencida');
});

test('topes', async () => {
  const [a] = await gente('Ana'), otros = await gente(...Array.from({ length: 32 }, (_, i) => 'Otro' + i)); let r;
  for (let i = 0; i < 20; i++) assert.equal((await a.pedir(otros[i])).code, 'mandada'); r = await a.pedir(otros[20]); assert.equal(r.code, 'muchas');
  // Retirarlas no regresa el turno; la hora siguiente sí, pero con treinta sin contestar ya no salen más.
  await a.quitar(otros[0]); assert.equal((await a.pedir(otros[20])).code, 'muchas'); await db.sql(`update public.vg_amigos_yo set pidio_desde=now()-interval '61 minutes' where user_id=$1`, [a.id]);
  for (let i = 20; i < 31; i++) assert.equal((await a.pedir(otros[i])).code, 'mandada', String(i)); assert.equal((await a.pedir(otros[31])).code, 'pendientes');
  const [m, n] = await amigos('Eme', 'Ene'); for (let i = 0; i < 40; i++) assert.equal((await m.invitar(n)).code, 'mandada'); assert.equal((await m.invitar(n)).code, 'muchas');
});

test('cien amigos y ni uno más', async () => {
  const [a, b, c] = await gente('Ana', 'Beto', 'Caro');
  await db.sql(`with g as (insert into auth.users(is_anonymous,email,email_confirmed_at) select false,'m'||i||'@prueba.test',now() from generate_series(1,100) i returning id), p as (insert into public.vg_auth_profiles(user_id,username,username_norm) select id,'m_'||left(replace(id::text,'-',''),16),'m_'||left(replace(id::text,'-',''),16) from g returning user_id)
    insert into public.vg_amigos(a,b,pidio,estado) select least(user_id,$1::uuid),greatest(user_id,$1::uuid),user_id,'amigos' from p`, [a.id]);
  assert.equal((await a.ver()).amigos.length, 100); assert.equal((await a.pedir(b)).code, 'lleno'); await b.pedir(a); assert.equal((await a.contestar(b, true)).code, 'lleno'); assert.equal((await a.pedir(b)).code, 'lleno');
  assert.equal((await c.pedir(b)).code, 'mandada');
});

test('sin sesión, sin usuario o por la puerta de atrás no se puede nada', async () => {
  const [a, b] = await amigos('Ana', 'Beto'); const FN = [['ver', { p_haciendo: 'guarida', p_aspecto: 'robber' }], ['pedir', { p_usuario: a.u }], ['contestar', { p_usuario: a.u, p_si: true }], ['quitar', { p_usuario: a.u }], ['invitar', { p_usuario: a.u, p_codigo: 'ACDEF' }], ['invitacion', { p_usuario: a.u, p_si: true }], ['cerrar', { p_codigo: 'ACDEF' }]];
  const nuevo = await db.nuevaCuenta({ anonima: false, email: 'nueva@prueba.test' }), invitado = await db.nuevaCuenta({});
  for (const [fn, args] of FN) {
    await assert.rejects(db.llamarComo('anon', null, 'vg_amigos_' + fn, args), /permission denied/, fn);
    assert.equal((await db.llamarComo('authenticated', null, 'vg_amigos_' + fn, args)).code, 'invalid_session', fn);
    for (const id of [nuevo, invitado]) assert.equal((await db.llamarComo('authenticated', id, 'vg_amigos_' + fn, args)).code, 'sin_usuario', fn);
  }
  for (const t of ['vg_amigos', 'vg_amigos_yo', 'vg_invitaciones']) for (const rol of ['anon', 'authenticated']) {
    const c = await db.pool.connect();
    try { for (const q of [`select * from public.${t}`, `delete from public.${t}`]) { await c.query('begin'); await c.query(`set local role ${rol}`); await c.query(`select set_config('request.jwt.claims',$1,true)`, [JSON.stringify({ sub: b.id, role: rol })]); await assert.rejects(c.query(q), /permission denied/, `${rol} ${q}`); await c.query('rollback'); } } finally { c.release(); }
    const [r] = await db.sql(`select relrowsecurity as r from pg_class where oid=$1::regclass`, ['public.' + t]); assert.equal(r.r, true);
  }
});

test('no se cuela ningún dato de más, y borrar la cuenta borra todo', async () => {
  const [a, b] = await amigos('Ana', 'Beto'); await a.invitar(b); const t = JSON.stringify([await a.ver(), await b.ver()]); assert.ok(!/@|[0-9a-f]{8}-[0-9a-f]{4}/i.test(t), t);
  await db.sql('delete from auth.users where id=$1', [a.id]); assert.deepEqual(await b.ver(), { ok: true, amigos: [], piden: [], pedi: [], invitan: [] });
});

test('la migración se puede aplicar dos veces sin perder nada', async () => {
  const { readFileSync } = await import('node:fs'); const [a, b] = await amigos('Ana', 'Beto'); await db.pool.query(readFileSync(new URL('../../supabase/migrations/20261231_amigos.sql', import.meta.url), 'utf8')); assert.deepEqual(nombres((await a.ver()).amigos), [b.u]);
});
