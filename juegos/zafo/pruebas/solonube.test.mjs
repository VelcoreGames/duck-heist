// Jugar solo: las marcas que se guardan en la cuenta.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { levantarBase } from './base.mjs';

let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });
const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b';
const marca = (j, g, m) => ({ j, g, e: 0, r: 0, mr: g, ...(m ? { m } : {}) });
const pon = (p, p_aparato, p_marcas) => p.llamar('solo', { p_aparato, p_marcas });

test('cada celular guarda lo suyo y recibe lo de los otros de la misma cuenta', async () => {
  const yo = await db.persona({ anonima: false, email: 'lupe@example.com' }), otra = await db.persona({ anonima: false, email: 'ana@example.com' });
  assert.deepEqual(await pon(yo, A, { 'ajedrez.facil': marca(3, 2) }), { ok: true, otros: [] });
  assert.deepEqual(await pon(yo, B, { 'sudoku.normal': marca(1, 1, 300) }), { ok: true, otros: [{ 'ajedrez.facil': marca(3, 2) }] });
  // Mandar de nuevo cambia el renglón de ese celular: no se suma dos veces.
  assert.deepEqual(await pon(yo, A, { 'ajedrez.facil': marca(4, 3) }), { ok: true, otros: [{ 'sudoku.normal': marca(1, 1, 300) }] });
  assert.deepEqual((await pon(yo, B, {})).otros, [{ 'ajedrez.facil': marca(4, 3) }], 'sin nada que mandar, solo trae');
  assert.deepEqual((await pon(otra, A, {})).otros, [], 'nadie ve las de otra persona');
  assert.equal((await db.sql('select count(*)::int n from public.mdu_solo_marcas'))[0].n, 2);
});
test('solo entra lo que puede ser una marca', async () => {
  const yo = await db.persona({ anonima: false, email: 'paco@example.com' });
  await pon(yo, A, { 'gato.normal': { j: 2.9, g: 'x', r: -4, m: 1e12, hola: 5 }, 'MALA clave': marca(1, 1), texto: 'x', vacia: {}, lista: [1] });
  assert.deepEqual((await pon(yo, B, {})).otros, [{ 'gato.normal': { j: 2 } }]);
  for (const mal of [null, '"hola"', '[1,2]', '7']) assert.equal((await pon(yo, A, mal)).ok, true);
  assert.equal((await pon(yo, null, {})).code, 'datos');
  await pon(yo, A, Object.fromEntries(Array.from({ length: 900 }, (_, i) => [`j${i}`, marca(1, 1)])));
  assert.equal(Object.keys((await pon(yo, B, {})).otros[0]).length, 300);
});
test('a un invitado no se le guarda nada y la tabla no se toca directo', async () => {
  const yo = await db.persona();
  assert.equal((await pon(yo, A, { gato: marca(1, 1) })).code, 'invitado');
  await assert.rejects(db.llamarComo('anon', null, 'mdu_solo', { p_aparato: A, p_marcas: {} }));
  const [f] = await db.sql(`select has_table_privilege('authenticated','public.mdu_solo_marcas','select') l, has_table_privilege('anon','public.mdu_solo_marcas','insert') i, relrowsecurity r from pg_class where oid='public.mdu_solo_marcas'::regclass`);
  assert.deepEqual(f, { l: false, i: false, r: true });
});
test('se guardan veinte celulares y al borrar la cuenta se va todo', async () => {
  const yo = await db.persona({ anonima: false, email: 'beto@example.com' }), id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  for (let i = 1; i <= 23; i++) await pon(yo, id(i), { gato: marca(i, 0) });
  const q = async () => (await db.sql('select count(*)::int n from public.mdu_solo_marcas where user_id=$1', [yo.id]))[0].n;
  assert.equal(await q(), 20);
  await db.sql('delete from auth.users where id=$1', [yo.id]);
  assert.equal(await q(), 0);
});
