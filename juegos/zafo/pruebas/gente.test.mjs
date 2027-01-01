// El historial del grupo, la gente conocida, las invitaciones y las cartas de temporada.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levantarBase, partida } from './base.mjs';
import { temporadaDe, TEMPORADAS } from '../src/temporada.ts';

const leer = f => JSON.parse(readFileSync(new URL(`../src/${f}.json`, import.meta.url), 'utf8')), CARTAS = leer('cartas'), MAZOS = leer('mazos');
let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });
const codigo = async (promesa, c) => assert.equal((await promesa).code, c);
const bien = async promesa => { const r = await promesa; assert.equal(r.ok, true, r.code); return r; };
const celular = async p => { const d = `https://fcm.googleapis.com/fcm/send/${Math.random().toString(36).slice(2)}`; await db.sql(`insert into public.mdu_celulares(user_id,direccion,p256dh,auth) values($1,$2,$3,$4)`, [p.id, d, 'B'.repeat(87), 'a'.repeat(22)]); return d; };

async function noche(tipo = 'nunca', o = {}) {
  const j = await partida(db, { tipo, nombres: ['Lupe', 'Ana', 'Beto'], modo: 'amigos', duracion: 'noche', ...o }), [a] = j.gente;
  j.acaba = async (...puntos) => { for (const [i, p] of puntos.entries()) await db.sql('update public.mdu_jugadores set puntos=$2 where id=$1', [j.gente[i].jugador, p]); await bien(a.llamar('acabar', { p_sala: j.sala })); };
  j.cambia = tipo => bien(a.llamar('cambiar', { p_sala: j.sala, p_tipo: tipo, p_estado: 'terminada' }));
  return j;
}
/** Historial sin lo que cambia solo (fechas y números). */
const historial = async (p, sala = null) => { const h = await bien(p.llamar('historial', { p_sala: sala })); return { ...h, filas: h.partidas.map(x => [x.tipo, x.gente.map(g => `${g.nombre}${g.yo ? '*' : ''} ${g.puntos}${g.gano ? '!' : ''}`).join(', ')]) }; };

test('cada partida con ganador se guarda, con empates y sin los juegos que no cuentan', async () => {
  const j = await noche(), [a, b] = j.gente;
  await j.acaba(3, 7, 7);
  assert.deepEqual((await historial(a)).filas, [['nunca', 'Ana 7!, Beto 7!, Lupe* 3']]);
  await j.cambia('probable'); await j.acaba(0, 0, 0);
  await j.cambia('fondo'); await j.acaba(4, 0, 0);
  assert.equal((await historial(b)).partidas.length, 1, 'sin puntos, o de platicar, no hay quien gane');
  const h = await historial(b);
  assert.deepEqual(h.gente.map(g => [g.nombre, g.yo, g.jugo, g.gano, g.noches, g.mejor?.tipo ?? null]), [['Ana', true, 1, 1, 0, 'nunca'], ['Beto', false, 1, 1, 0, 'nunca'], ['Lupe', false, 1, 0, 0, null]]);
});

test('los juegos de cama no se guardan nunca', async () => {
  const j = await partida(db, { tipo: 'nunca', modo: 'pareja', duracion: 'noche' });
  for (const tipo of ['caliente', 'ardientes', 'antojos']) await db.sql(`update public.mdu_salas set tipo=$2,estado='jugando' where id=$1`, [j.sala, tipo]).then(() => db.sql('update public.mdu_jugadores set puntos=5 where id=$1', [j.gente[0].jugador])).then(() => db.sql(`update public.mdu_salas set estado='terminada' where id=$1`, [j.sala]));
  assert.deepEqual((await historial(j.gente[0])).partidas, []);
});

test('la noche se guarda con su campeón, sumando los juegos, y seguir jugando la vuelve a abrir', async () => {
  const j = await noche(), [a, b] = j.gente;
  await j.acaba(1, 5, 3); await j.cambia('probable'); await j.acaba(1, 5, 3);
  await bien(a.llamar('noche', { p_sala: j.sala, p_accion: 'campeon' }));
  let h = await historial(a);
  assert.deepEqual(h.filas[0], ['noche', 'Ana 6!, Beto 4, Lupe* 2']);
  assert.equal(h.gente.find(g => g.nombre === 'Ana').noches, 1);
  assert.deepEqual(h.gente.find(g => g.nombre === 'Ana').mejor.gano, 1, 'la noche no cuenta como un juego');
  await bien(a.llamar('noche', { p_sala: j.sala, p_accion: 'seguir' })); assert.equal((await historial(b)).partidas.some(p => p.tipo === 'noche'), false);
  await bien(a.llamar('noche', { p_sala: j.sala, p_accion: 'campeon' })); assert.equal((await historial(b)).partidas.filter(p => p.tipo === 'noche').length, 1);
});

test('una noche de un solo juego no se anota dos veces, y si borran la sala se queda quién iba ganando', async () => {
  const j = await noche(), [a] = j.gente;
  await j.acaba(1, 5, 3); await bien(a.llamar('noche', { p_sala: j.sala, p_accion: 'campeon' })); assert.deepEqual((await historial(a)).partidas.map(p => p.tipo), ['nunca']);
  const k = await noche(); await k.acaba(1, 5, 3); await k.cambia('probable'); await k.acaba(9, 5, 3);
  await bien(k.gente[1].llamar('borrar', { p_sala: k.sala }));
  const h = await historial(k.gente[0]);
  assert.deepEqual(h.partidas.map(p => p.tipo), ['noche', 'probable', 'nunca']);
  // Lupe: 1 y 3. Ana: 3 y 2. Beto: 2 y 1.
  assert.equal(h.filas[0][1], 'Ana 5!, Lupe* 4, Beto 3'); assert.equal(h.gente.find(g => g.nombre === 'Ana').noches, 1);
});

test('desde la sala solo sale lo de quienes están ahí, y nadie de fuera lo ve', async () => {
  const j = await noche(), [a, b] = j.gente; await j.acaba(1, 5, 3);
  const k = await db.persona(), r = await bien(k.llamar('crear_sala', { p_nombre: 'Caro', p_modo: 'amigos', p_duracion: 'noche', p_tipo: 'nunca' }));
  await bien(a.llamar('unirse', { p_codigo: r.codigo, p_nombre: 'Lupe' }));
  assert.deepEqual((await historial(a, r.sala)).partidas, [], 'con Caro nunca ha jugado');
  await bien(b.llamar('unirse', { p_codigo: r.codigo, p_nombre: 'Anita' }));
  const h = await historial(a, r.sala);
  assert.equal(h.partidas.length, 1); assert.deepEqual(h.gente.map(g => g.nombre).sort(), ['Ana', 'Lupe'], 'Beto no está en esta sala');
  await codigo(j.gente[2].llamar('historial', { p_sala: r.sala }), 'no_estas');
  await codigo(db.llamarComo('authenticated', null, 'mdu_historial'), 'sin_sesion');
});

test('borrar mi historial quita lo mío y a los demás les deja lo suyo; sin nadie, la partida se va', async () => {
  const j = await noche(), [a, b, c] = j.gente; await j.acaba(1, 5, 3);
  await bien(a.llamar('historial_borrar')); assert.deepEqual((await historial(a)).partidas, []);
  assert.deepEqual((await historial(b)).filas, [['nunca', 'Ana* 5!, Beto 3']]);
  for (const p of [b, c]) await bien(p.llamar('historial_borrar'));
  await db.sql('select private.mdu_limpiar()'); assert.equal((await db.sql('select count(*)::int n from public.mdu_partidas where sala_id=$1', [j.sala]))[0].n, 0);
});

test('un fallo al guardar no detiene el juego', async () => {
  const j = await noche(); await db.sql('alter table public.mdu_partidas rename to mdu_partidas_x');
  try { await j.acaba(1, 2, 3); assert.equal((await j.gente[0].estado()).sala.estado, 'terminada'); } finally { await db.sql('alter table public.mdu_partidas_x rename to mdu_partidas'); }
});

test('la gente conocida: quién, cuántas veces, y las últimas primero', async () => {
  const j = await noche(), [a] = j.gente;
  const g = (await bien(a.llamar('gente'))).gente;
  assert.deepEqual(g.map(x => [x.nombre, x.veces, x.deAntes, x.avisa, x.como]), [['Ana', 1, true, false, null], ['Beto', 1, true, false, null]]);
  assert.ok(!JSON.stringify(g).includes(j.gente[1].id), 'no sale el id de la cuenta de nadie');
  await j.acaba(1, 2, 3); await j.cambia('probable'); await bien(a.llamar('gente')).then(r => assert.equal(r.gente[0].veces, 2));
  await bien(a.llamar('gente_quitar', { p_id: g[0].id })); assert.deepEqual((await a.llamar('gente')).gente.map(x => x.nombre), ['Beto']);
  assert.equal((await j.gente[1].llamar('gente')).gente.length, 2, 'quitar a alguien de mi lista no la quita de la suya');
});

async function otraSala(p, o = {}) { const r = await bien(p.llamar('crear_sala', { p_nombre: 'Lupe', p_modo: 'amigos', p_duracion: 'noche', p_tipo: 'nunca', ...o })); return r; }
const conocidos = async (p, sala = null) => Object.fromEntries((await bien(p.llamar('gente', { p_sala: sala }))).gente.map(x => [x.nombre, x]));
const meInvitan = async p => (await bien(p.llamar('mis_salas'))).invitaciones;

test('invitar: le suena, la ve al abrir, entra con un toque y con su nombre de siempre', async () => {
  const j = await noche(), [a, b, c] = j.gente, r = await otraSala(a), g = await conocidos(a, r.sala); await celular(b);
  const antes = (await db.sql('select count(*)::int n from public.mdu_avisos'))[0].n;
  assert.equal((await bien(a.llamar('invitar', { p_sala: r.sala, p_gente: [g.Ana.id, g.Beto.id] }))).van, 2);
  const [aviso, ...resto] = await db.sql('select * from public.mdu_avisos order by id desc limit 1'); assert.equal(resto.length, 0);
  assert.equal(aviso.user_id, b.id); assert.equal(aviso.titulo, 'Lupe te invita a jugar'); assert.equal(aviso.codigo, r.codigo);
  assert.equal((await db.sql('select count(*)::int n from public.mdu_avisos'))[0].n, antes + 1, 'a Beto no le suena: no tiene avisos');
  const [i] = await meInvitan(b); assert.deepEqual([i.de, i.nombre, i.codigo, i.tipo, i.van], ['Lupe', 'Ana', r.codigo, 'nunca', 1]);
  assert.deepEqual(Object.values(await conocidos(a, r.sala)).map(x => x.como), ['invitada', 'invitada']);
  assert.deepEqual((await a.llamar('estado', { p_sala: r.sala, p_rev: null })).invitados.map(x => [x.nombre, x.no]), [['Ana', false], ['Beto', false]]);
  assert.equal((await bien(b.llamar('invitacion', { p_id: i.id, p_accion: 'si' }))).sala, r.sala);
  const e = await a.llamar('estado', { p_sala: r.sala, p_rev: null });
  assert.deepEqual(e.jugadores.map(x => x.nombre), ['Lupe', 'Ana']); assert.deepEqual(e.invitados.map(x => x.nombre), ['Beto']);
  assert.equal((await conocidos(a, r.sala)).Ana.como, 'aqui'); assert.deepEqual(await meInvitan(b), []);
  const [k] = await meInvitan(c); await bien(c.llamar('invitacion', { p_id: k.id, p_accion: 'no' }));
  assert.equal((await conocidos(a, r.sala)).Beto.como, 'no'); assert.deepEqual(await meInvitan(c), []);
  await codigo(b.llamar('invitacion', { p_id: k.id, p_accion: 'si' }), 'invitacion_vencida');
});

test('el cartero recoge el aviso de la invitación para quien todavía no está en la sala', async () => {
  const j = await noche(), [a, b] = j.gente, r = await otraSala(a), g = await conocidos(a, r.sala), d = await celular(b);
  await db.sql(`update public.mdu_avisos set tomado_en=now() where tomado_en is null`); await bien(a.llamar('invitar', { p_sala: r.sala, p_gente: [g.Ana.id] }));
  const clave = (await db.sql('select clave from private.mdu_buzon'))[0].clave, cartero = (f, d) => db.llamarComo('service_role', null, 'cartero_mdu_' + f, { p_clave: clave, ...d });
  await cartero('llaves', { p_publica: 'B'.repeat(87), p_privada: 'x'.repeat(43) }); const t = await cartero('tomar');
  const mio = t.avisos.find(x => x.sala === r.codigo); assert.ok(mio, JSON.stringify(t)); assert.equal(mio.titulo, 'Lupe te invita a jugar'); assert.deepEqual(mio.celulares.map(x => x.direccion), [d]);
});

test('invitar tiene límites: solo gente conocida, sin repetir el aviso, sin salas llenas ni de otros', async () => {
  const j = await noche(), [a, b, c] = j.gente, r = await otraSala(a), g = await conocidos(a, r.sala); await celular(b);
  const suya = (await conocidos(b)).Beto;
  await codigo(a.llamar('invitar', { p_sala: r.sala, p_gente: [suya.id] }), 'persona_invalida');
  await codigo(a.llamar('invitar', { p_sala: r.sala, p_gente: [] }), 'datos_invalidos');
  await codigo(c.llamar('invitar', { p_sala: r.sala, p_gente: [g.Ana.id] }), 'no_estas');
  const sonidos = async () => (await db.sql('select count(*)::int n from public.mdu_avisos where user_id=$1', [b.id]))[0].n;
  await bien(a.llamar('invitar', { p_sala: r.sala, p_gente: [g.Ana.id] })); await bien(a.llamar('invitar', { p_sala: r.sala, p_gente: [g.Ana.id] })); assert.equal(await sonidos(), 1);
  await db.sql(`update public.mdu_invitaciones set creada_en=now()-interval '3 minutes' where sala_id=$1`, [r.sala]); await bien(a.llamar('invitar', { p_sala: r.sala, p_gente: [g.Ana.id] })); assert.equal(await sonidos(), 2);
  await db.sql(`update public.mdu_invitaciones set creada_en=now()-interval '25 hours' where sala_id=$1`, [r.sala]); assert.deepEqual(await meInvitan(b), [], 'vence en un día');
  const dos = await otraSala(a, { p_modo: 'pareja' }); await bien(c.llamar('unirse', { p_codigo: dos.codigo, p_nombre: 'Beto' })); await codigo(a.llamar('invitar', { p_sala: dos.sala, p_gente: [g.Ana.id] }), 'sala_llena');
});

test('callar a alguien: no me suena ni la veo, y a quien invita no se le dice', async () => {
  const j = await noche(), [a, b] = j.gente, r = await otraSala(a), g = await conocidos(a, r.sala); await celular(b);
  await bien(a.llamar('invitar', { p_sala: r.sala, p_gente: [g.Ana.id] })); await bien(b.llamar('invitacion', { p_id: (await meInvitan(b))[0].id, p_accion: 'callar' }));
  assert.equal((await conocidos(b)).Lupe, undefined);
  const s = await otraSala(a); await db.sql('delete from public.mdu_avisos');
  assert.equal((await bien(a.llamar('invitar', { p_sala: s.sala, p_gente: [g.Ana.id] }))).van, 1); assert.deepEqual(await meInvitan(b), []);
  assert.equal((await db.sql('select count(*)::int n from public.mdu_avisos'))[0].n, 0); assert.equal((await conocidos(a, s.sala)).Ana.como, 'invitada');
});

test('si el nombre ya está ocupado en la sala, entra con un número', async () => {
  const j = await noche(), [a, b] = j.gente, r = await otraSala(a), g = await conocidos(a, r.sala), otra = await db.persona();
  await bien(otra.llamar('unirse', { p_codigo: r.codigo, p_nombre: 'Ana' })); await bien(a.llamar('invitar', { p_sala: r.sala, p_gente: [g.Ana.id] }));
  await bien(b.llamar('invitacion', { p_id: (await meInvitan(b))[0].id, p_accion: 'si' }));
  assert.deepEqual((await a.llamar('estado', { p_sala: r.sala, p_rev: null })).jugadores.map(x => x.nombre), ['Lupe', 'Ana', 'Ana 2']);
});

test('al entrar con Google se van también el historial, la gente y las invitaciones', async () => {
  const j = await noche(), [a, b] = j.gente; await j.acaba(1, 5, 3);
  const r = await otraSala(a), g = await conocidos(a, r.sala); await bien(a.llamar('invitar', { p_sala: r.sala, p_gente: [g.Ana.id] }));
  const cuenta = await db.persona({ anonima: false, email: `g${Date.now()}@ejemplo.test` }), { pase } = await bien(b.llamar('pase_crear'));
  await bien(cuenta.llamar('pase_usar', { p_pase: pase }));
  assert.equal((await historial(cuenta)).partidas.length, 1); assert.deepEqual((await historial(b)).partidas, []);
  assert.deepEqual(Object.keys(await conocidos(cuenta)).sort(), ['Beto', 'Lupe']); assert.equal((await meInvitan(cuenta)).length, 1);
  assert.equal((await conocidos(a, r.sala)).Ana.como, 'invitada');
});

test('las fechas de temporada son las mismas en la base y en el celular', async () => {
  const filas = await db.sql(`select d::date::text d,private.mdu_temporada(d::date) t from generate_series('2027-01-01'::date,'2028-12-31'::date,interval '1 day') d`);
  for (const { d, t } of filas) assert.equal(temporadaDe(new Date(`${d}T18:00:00Z`)), t, d);
  assert.deepEqual(new Set(filas.map(f => f.t)), new Set([null, ...TEMPORADAS.map(t => t[0])]));
  assert.equal(temporadaDe(new Date('2027-02-01T05:59:00Z')), null); assert.equal(temporadaDe(new Date('2027-02-01T06:00:00Z')), 'amor', 'cambia a la medianoche de México');
});

test('en su temporada salen esas cartas y ninguna de otra; fuera, ninguna', async () => {
  const activas = async () => (await db.sql(`select distinct temporada t from (select temporada,activa from public.mdu_cartas union all select temporada,activa from public.mdu_tarjetas) x where activa and temporada is not null order by 1`)).map(f => f.t);
  for (const [t] of TEMPORADAS) { await db.sql('select private.mdu_temporada_al_dia($1)', [t]); assert.deepEqual(await activas(), [t]); }
  const num = Object.fromEntries(MAZOS.map(c => [c.num, c])), j = await noche(), k = await partida(db, { tipo: 'turbo', modo: 'pareja' });
  await db.sql(`select private.mdu_temporada_al_dia('muertos')`);
  for (const mazo of ['nunca', 'probable', 'frase', 'palabra', 'mimica']) {
    let suyas = 0; for (let i = 0; i < 120; i++) { const [n] = (await db.sql('select private.mdu_tarjetas($1,$2,1,null,null) c', [j.sala, mazo]))[0].c; if (num[n].temporada) { assert.equal(num[n].temporada, 'muertos'); suyas++; } }
    assert.ok(suyas > 15 && suyas < 65, `${mazo}: ${suyas} de 120`);
  }
  await db.sql('delete from public.mdu_manos where sala_id=$1', [k.sala]); const cartas = Object.fromEntries(CARTAS.map(c => [c.num, c])); let suyas = 0;
  for (let i = 0; i < 150; i++) { const c = cartas[(await db.sql(`select private.mdu_escoger($1,'accion') c`, [k.sala]))[0].c]; if (c.temporada) { assert.equal(c.temporada, 'muertos'); suyas++; } }
  assert.ok(suyas > 15 && suyas < 110, `cartas: ${suyas} de 150`);
  await db.sql(`select private.mdu_temporada_al_dia('')`); assert.deepEqual(await activas(), []);
});
