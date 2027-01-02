import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ORDEN, levantarBase, partida } from './base.mjs';

const CARTAS = JSON.parse(readFileSync(new URL('../src/cartas.json', import.meta.url), 'utf8'));
const de = Object.fromEntries(CARTAS.map(c => [c.num, c]));
let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });

const crear = (p, nombre = 'Lupe', modo = 'amigos', duracion = 'semana') => p.llamar('crear_sala', { p_nombre: nombre, p_modo: modo, p_duracion: duracion });
const unir = (p, codigo, nombre) => p.llamar('unirse', { p_codigo: codigo, p_nombre: nombre });

test('el catálogo de la base es el mismo que ve el celular', async () => {
  const filas = await db.sql('select num,familia,modo,picante,nivel,noche,nombre,mazo,temporada,grandes from public.mdu_cartas where activa or temporada is not null order by num');
  assert.deepEqual(filas, CARTAS.map(({ texto, ...c }) => ({ nivel: 1, temporada: null, grandes: false, ...c })));
  const mazos = JSON.parse(readFileSync(new URL('../src/mazos.json', import.meta.url), 'utf8'));
  assert.deepEqual(await db.sql('select num,mazo,modo,picante,nivel,grupo,nombre,temporada,grandes from public.mdu_tarjetas where activa or temporada is not null order by num'),
    mazos.map(({ opciones, ...c }) => ({ num: c.num, mazo: c.mazo, modo: c.modo ?? 'todos', picante: c.picante ?? false, nivel: c.nivel ?? 1, grupo: c.grupo ?? null, nombre: c.nombre, temporada: c.temporada ?? null, grandes: c.grandes ?? false })));
});

test('crear sala da un código de 5 caracteres sin letras confusas', async () => {
  const p = await db.persona();
  const r = await crear(p);
  assert.equal(r.ok, true);
  assert.match(r.codigo, /^[ABCDEFGHJKMNOPQRSTUVWXYZ2-9]{5}$/);
  const e = await p.llamar('estado', { p_sala: r.sala, p_rev: null });
  assert.equal(e.sala.estado, 'espera');
  assert.equal(e.sala.soyCreador, true);
  assert.deepEqual(e.jugadores.map(j => j.nombre), ['Lupe']);
});

test('datos inválidos al crear', async () => {
  const p = await db.persona();
  assert.equal((await crear(p, 'A')).code, 'nombre_invalido');
  assert.equal((await crear(p, 'x'.repeat(17))).code, 'nombre_invalido');
  assert.equal((await crear(p, 'Lu\u0007pe')).code, 'nombre_invalido');
  assert.equal((await crear(p, '\u200b\u200b\u200b')).code, 'nombre_invalido');
  assert.equal((await crear(p, 'Lupe', 'oficina')).code, 'datos_invalidos');
  assert.equal((await crear(p, 'Lupe', 'amigos', 'siempre')).code, 'datos_invalidos');
  assert.equal((await crear(p, 'Lupe', null)).code, 'datos_invalidos');
});

test('nadie crea más de 10 salas en una hora', async () => {
  const p = await db.persona();
  for (let i = 0; i < 10; i++) assert.equal((await crear(p)).ok, true);
  assert.equal((await crear(p)).code, 'demasiadas_salas');
});

test('el código entra en minúsculas, con espacios y con cero en lugar de O', async () => {
  const a = await db.persona(), b = await db.persona(), c = await db.persona();
  const { sala } = await crear(a);
  await db.sql(`update public.mdu_salas set codigo='TOC27' where id=$1`, [sala]);
  assert.equal((await unir(b, ' toc27 ', 'Ana')).ok, true);
  assert.equal((await unir(c, 't0c-27', 'Beto')).ok, true);
});

test('nombres repetidos no entran, aunque cambien mayúsculas o espacios', async () => {
  const a = await db.persona(), b = await db.persona();
  const { codigo } = await crear(a, 'Lupe  M');
  assert.equal((await unir(b, codigo, ' lupe m ')).code, 'nombre_repetido');
  assert.equal((await unir(b, codigo, 'Lupita')).ok, true);
});

test('volver a entrar con el mismo celular regresa a la misma silla', async () => {
  const a = await db.persona(), b = await db.persona();
  const { codigo, sala } = await crear(a);
  await unir(b, codigo, 'Ana');
  const r = await unir(b, codigo, 'Otro nombre');
  assert.equal(r.ok, true);
  const e = await b.llamar('estado', { p_sala: sala, p_rev: null });
  assert.deepEqual(e.jugadores.map(j => j.nombre), ['Lupe', 'Ana']);
});

test('pareja admite 2 y amigos admite 10', async () => {
  const llenar = async (modo, cupo) => {
    const a = await db.persona();
    const { codigo } = await crear(a, 'P0', modo);
    for (let i = 1; i < cupo; i++) assert.equal((await unir(await db.persona(), codigo, 'P' + i)).ok, true);
    assert.equal((await unir(await db.persona(), codigo, 'Extra')).code, 'sala_llena');
  };
  await llenar('pareja', 2);
  await llenar('amigos', 10);
});

test('dos personas que entran a la vez no rebasan el cupo', async () => {
  const a = await db.persona();
  const { codigo, sala } = await crear(a, 'Lupe', 'pareja');
  const otros = await Promise.all(Array.from({ length: 6 }, () => db.persona()));
  const r = await Promise.all(otros.map((p, i) => unir(p, codigo, 'Amor' + i)));
  assert.equal(r.filter(x => x.ok).length, 1);
  assert.equal((await db.sql('select count(*)::int n from public.mdu_jugadores where sala_id=$1', [sala]))[0].n, 2);
});

test('diez códigos equivocados y hay que esperar', async () => {
  const p = await db.persona();
  for (let i = 0; i < 10; i++) assert.equal((await unir(p, 'ZZZZ' + (2 + i % 8), 'Ana')).code, 'codigo_no_existe');
  assert.equal((await unir(p, 'ZZZZ2', 'Ana')).code, 'demasiados_intentos');
  await db.sql(`update public.mdu_intentos set en=now()-interval '11 minutes' where user_id=$1`, [p.id]);
  assert.equal((await unir(p, 'ZZZZ2', 'Ana')).code, 'codigo_no_existe');
});

test('solo empieza quien creó la sala, y con gente suficiente', async () => {
  const a = await db.persona(), b = await db.persona();
  const { codigo, sala } = await crear(a, 'Lupe', 'pareja');
  assert.equal((await a.llamar('empezar', { p_sala: sala })).code, 'faltan_jugadores');
  await unir(b, codigo, 'Ana');
  assert.equal((await b.llamar('empezar', { p_sala: sala })).code, 'solo_creador');
  assert.equal((await a.llamar('empezar', { p_sala: sala })).ok, true);
  assert.equal((await a.llamar('empezar', { p_sala: sala })).code, 'ya_empezo');
});

test('reparto en pareja: una de cada familia y una verde', async () => {
  for (let i = 0; i < 8; i++) {
    const j = await partida(db);
    for (const p of j.gente) {
      const e = await p.estado();
      assert.deepEqual(e.mano.map(m => de[m.carta].familia).sort(), ['carino', 'favor', 'juntos', 'mando', 'reto', 'verde']);
      for (const m of e.mano) { assert.notEqual(de[m.carta].modo, 'amigos'); assert.equal(de[m.carta].picante, false); }
    }
  }
});

test('reparto en amigos: sin Cariño, dos Retos y una verde', async () => {
  for (let i = 0; i < 5; i++) {
    const j = await partida(db, { modo: 'amigos', nombres: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10'] });
    const todas = [];
    for (const p of j.gente) {
      const e = await p.estado();
      assert.deepEqual(e.mano.map(m => de[m.carta].familia).sort(), ['favor', 'juntos', 'mando', 'reto', 'reto', 'verde']);
      for (const m of e.mano) { assert.notEqual(de[m.carta].modo, 'pareja'); todas.push(m.carta); }
    }
    assert.equal(new Set(todas).size, 60, 'no se repiten cartas mientras haya libres');
  }
});

test('El Suplente no sale en amigos si solo son dos', async () => {
  const j = await partida(db, { modo: 'amigos' });
  await db.sql(`update public.mdu_salas set empezada_en=now(), termina_en=now()+interval '30 days', duracion='mes' where id=$1`, [j.sala]);
  for (let k = 0; k < 4; k++) {
    await db.sql('delete from public.mdu_manos where sala_id=$1', [j.sala]);
    await db.sql(`update public.mdu_jugadores set robo_desde=now()-interval '10 days 1 minute' where sala_id=$1`, [j.sala]);
    for (const p of j.gente) assert.ok(!(await p.estado()).mano.some(m => m.carta === 145));
  }
});

test('las picantes salen solo si los dos aceptan', async () => {
  const contar = async quienes => {
    let n = 0;
    for (let i = 0; i < 12; i++) {
      const a = await db.persona(), b = await db.persona();
      const { codigo, sala } = await crear(a, 'Lupe', 'pareja', 'mes');
      await unir(b, codigo, 'Ana');
      const g = [a, b];
      for (const q of quienes) assert.equal((await g[q].llamar('picantes', { p_sala: sala, p_acepto: true })).ok, true);
      await a.llamar('empezar', { p_sala: sala });
      for (const p of g) n += (await p.llamar('estado', { p_sala: sala, p_rev: null })).mano.filter(m => de[m.carta].picante).length;
    }
    return n;
  };
  assert.equal(await contar([]), 0);
  assert.equal(await contar([0]), 0);
  assert.ok(await contar([0, 1]) > 0);
});

test('en amigos no se pueden activar las picantes', async () => {
  const a = await db.persona();
  const { sala } = await crear(a);
  assert.equal((await a.llamar('picantes', { p_sala: sala, p_acepto: true })).code, 'solo_pareja');
});

test('en una noche no salen cartas de varios días', async () => {
  for (let i = 0; i < 12; i++) {
    const j = await partida(db, { duracion: 'noche' });
    for (const p of j.gente) for (const m of (await p.estado()).mano) assert.equal(de[m.carta].noche, true, de[m.carta].nombre);
  }
});

test('nadie ve las cartas de otra persona', async () => {
  const j = await partida(db);
  const [a, b] = j.gente;
  await db.sql('delete from public.mdu_manos where sala_id=$1', [j.sala]);
  await j.dar(a, 1); const secreta = await j.dar(b, 104);
  const e = await a.estado();
  assert.deepEqual(e.mano.map(m => m.carta), [1]);
  assert.ok(!JSON.stringify(e).includes(secreta));
  // Sin los identificadores: son al azar y a veces traen "104".
  const deLosDemas = JSON.stringify(e.jugadores, (k, v) => (typeof v === 'string' && /^[0-9a-f]{8}-/.test(v) ? undefined : v));
  assert.ok(!deLosDemas.includes('104'), deLosDemas);
  assert.equal(e.jugadores.find(x => x.nombre === 'Ana').cartas, 1);
});

test('quien no está en la sala no ve ni toca nada', async () => {
  const j = await partida(db);
  const x = await db.persona();
  assert.equal((await x.llamar('estado', { p_sala: j.sala, p_rev: null })).code, 'no_estas');
  assert.equal((await x.llamar('empezar', { p_sala: j.sala })).code, 'no_estas');
  assert.equal((await x.llamar('salir', { p_sala: j.sala })).code, 'no_estas');
  assert.equal((await x.llamar('estado', { p_sala: null, p_rev: null })).code, 'no_estas');
});

test('no hay acceso directo a tablas ni a funciones internas', async () => {
  const id = await db.nuevaCuenta();
  for (const rol of ['anon', 'authenticated']) {
    const c = await db.pool.connect();
    try {
      for (const t of ['cartas', 'salas', 'jugadores', 'manos', 'jugadas', 'intentos', 'tarjetas', 'rondas', 'respuestas', 'remates', 'ultimas', 'naipes', 'mesas', 'asientos', 'celulares', 'avisos', 'pases', 'partidas', 'partidas_gente', 'conocidos', 'invitaciones', 'uso', 'opiniones', 'topes']) {
        await c.query('begin'); await c.query(`set local role ${rol}`);
        await assert.rejects(c.query(`select * from public.mdu_${t}`), /permission denied/);
        await c.query('rollback');
        await c.query('begin'); await c.query(`set local role ${rol}`);
        await assert.rejects(c.query(`delete from public.mdu_${t}`), /permission denied/);
        await c.query('rollback');
      }
    } finally { c.release(); }
  }
  const publicas = (await db.sql(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname like 'mdu\\_%' order by 1`)).map(r => r.proname);
  assert.deepEqual(publicas, ['mdu_acabar', 'mdu_avisos_apagar', 'mdu_avisos_llave', 'mdu_avisos_prender', 'mdu_ayuda', 'mdu_borrar', 'mdu_cambiar', 'mdu_cara', 'mdu_color', 'mdu_como_va', 'mdu_confirmar', 'mdu_contar_cel', 'mdu_crear_sala', 'mdu_cumplir', 'mdu_empezar', 'mdu_equipos', 'mdu_estado', 'mdu_familiar', 'mdu_gente', 'mdu_gente_quitar', 'mdu_historial', 'mdu_historial_borrar', 'mdu_invitacion', 'mdu_invitar', 'mdu_lanzar', 'mdu_largo', 'mdu_lista', 'mdu_mesa', 'mdu_mis_salas', 'mdu_nivel', 'mdu_no_me_gusta', 'mdu_noche', 'mdu_nombrar', 'mdu_opinar', 'mdu_pase_crear', 'mdu_pase_usar', 'mdu_picantes', 'mdu_propia', 'mdu_propia_borrar', 'mdu_propias', 'mdu_reaccion', 'mdu_responder', 'mdu_revancha', 'mdu_ronda', 'mdu_sacar', 'mdu_salir', 'mdu_sin_alcohol', 'mdu_tragos', 'mdu_turno', 'mdu_ultima', 'mdu_unirse']);
  const abiertas = await db.sql(`select n.nspname||'.'||p.proname f, r.rol from pg_proc p join pg_namespace n on n.oid=p.pronamespace, (values('anon'),('authenticated')) r(rol)
    where p.proname like 'mdu\\_%' and has_function_privilege(r.rol,p.oid,'execute') order by 1,2`);
  assert.ok(!abiertas.some(a => a.rol === 'anon'));
  const internas = abiertas.filter(a => a.f.startsWith('private.')).map(a => a.f.slice(8));
  assert.deepEqual(internas, publicas, 'solo quedan abiertas las que tienen puerta pública');
  await assert.rejects(db.llamarComo('anon', null, 'mdu_mis_salas'), /permission denied/);
  assert.equal((await db.llamarComo('authenticated', null, 'mdu_mis_salas')).code, 'sin_sesion');
  assert.ok(id);
});

test('estado sin cambios responde corto', async () => {
  const j = await partida(db);
  const e = await j.gente[0].estado();
  const r = await j.gente[0].estado(e.rev);
  assert.equal(r.sinCambios, true);
  assert.equal(r.mano, undefined);
  await j.lanzar(j.gente[1], j.gente[0]);
  assert.equal((await j.gente[0].estado(e.rev)).sinCambios, undefined);
});

test('sala de espera: salir, sacar y pasar el mando', async () => {
  const [a, b, c] = [await db.persona(), await db.persona(), await db.persona()];
  const { codigo, sala } = await crear(a);
  await unir(b, codigo, 'Ana'); await unir(c, codigo, 'Beto');
  let e = await a.llamar('estado', { p_sala: sala, p_rev: null });
  const beto = e.jugadores.find(x => x.nombre === 'Beto').id;
  assert.equal((await b.llamar('sacar', { p_sala: sala, p_jugador: beto })).code, 'solo_creador');
  assert.equal((await a.llamar('sacar', { p_sala: sala, p_jugador: beto })).ok, true);
  assert.equal((await c.llamar('estado', { p_sala: sala, p_rev: null })).code, 'no_estas');
  assert.equal((await unir(c, codigo, 'Beto')).code, 'ya_saliste');
  assert.equal((await a.llamar('salir', { p_sala: sala })).ok, true);
  e = await b.llamar('estado', { p_sala: sala, p_rev: null });
  assert.equal(e.sala.soyCreador, true);
  assert.equal((await unir(a, codigo, 'Lupe')).ok, true, 'quien salió antes de empezar puede volver');
  await a.llamar('salir', { p_sala: sala }); await b.llamar('salir', { p_sala: sala });
  assert.equal((await db.sql('select count(*)::int n from public.mdu_salas where id=$1', [sala]))[0].n, 0);
});

test('cualquiera de la sala la borra, y se borra para todos', async () => {
  const j = await partida(db, { modo: 'amigos', nombres: ['Lupe', 'Ana', 'Beto'] }), otra = await partida(db);
  const [a, b, c] = j.gente, x = await db.persona();
  await j.lanzar(a, b);
  assert.equal((await x.llamar('borrar', { p_sala: j.sala })).code, 'no_estas', 'quien no está no puede');
  await c.llamar('salir', { p_sala: j.sala });
  assert.equal((await c.llamar('borrar', { p_sala: j.sala })).code, 'no_estas', 'quien ya se salió no puede');
  assert.equal((await a.estado()).ok, true);
  assert.deepEqual(await b.llamar('borrar', { p_sala: j.sala }), { ok: true }, 'no hace falta haberla creado');
  for (const t of ['salas where id', 'jugadores where sala_id', 'manos where sala_id', 'jugadas where sala_id']) assert.equal((await db.sql(`select count(*)::int n from public.mdu_${t}=$1`, [j.sala]))[0].n, 0, t);
  assert.equal((await a.estado()).code, 'sala_borrada', 'a los demás se les dice qué pasó');
  assert.deepEqual((await a.llamar('mis_salas')).salas, []);
  assert.equal((await unir(x, j.codigo, 'Dani')).code, 'codigo_no_existe');
  assert.deepEqual(await a.llamar('borrar', { p_sala: j.sala }), { ok: true }, 'si alguien se adelantó, no es error');
  assert.equal((await otra.gente[0].estado()).ok, true, 'las demás salas siguen');
  assert.equal((await db.sql('select count(*)::int n from auth.users where id=any($1)', [[a.id, b.id, c.id]]))[0].n, 3, 'no borra a las personas');
});

test('se borra también una sala sin empezar, una terminada y la revancha', async () => {
  const [a, b] = [await db.persona(), await db.persona()], s = await crear(a);
  await unir(b, s.codigo, 'Ana');
  assert.equal((await b.llamar('borrar', { p_sala: s.sala })).ok, true);
  assert.equal((await a.llamar('estado', { p_sala: s.sala, p_rev: null })).code, 'sala_borrada');
  const j = await partida(db), [c, d] = j.gente;
  await db.sql(`update public.mdu_salas set termina_en=now()-interval '1 second' where id=$1`, [j.sala]);
  const r = await c.llamar('revancha', { p_sala: j.sala });
  assert.equal((await c.llamar('borrar', { p_sala: r.sala })).ok, true);
  const r2 = await d.llamar('revancha', { p_sala: j.sala });
  assert.ok(r2.ok && r2.sala !== r.sala, 'borrar la revancha deja hacer otra');
  assert.equal((await d.llamar('borrar', { p_sala: j.sala })).ok, true);
  assert.equal((await d.llamar('estado', { p_sala: r2.sala, p_rev: null })).ok, true, 'borrar la terminada no borra la revancha');
});

test('la sala tiene un nombre que ven todos y que cualquiera de adentro cambia', async () => {
  const [a, b, c, x] = [await db.persona(), await db.persona(), await db.persona(), await db.persona()], { sala, codigo } = await crear(a);
  await unir(b, codigo, 'Ana'); await unir(c, codigo, 'Beto');
  const ver = async p => (await p.llamar('estado', { p_sala: sala, p_rev: null })).sala.nombre, poner = (p, n) => p.llamar('nombrar', { p_sala: sala, p_titulo: n });
  assert.equal(await ver(a), null, 'nace sin nombre');
  const { rev } = await a.llamar('estado', { p_sala: sala, p_rev: null });
  assert.deepEqual(await poner(b, '  Operación \n  Tacos '), { ok: true }, 'no hace falta haberla creado');
  const e = await a.llamar('estado', { p_sala: sala, p_rev: rev });
  assert.equal(e.sinCambios, undefined, 'a los demás les llega solo'); assert.equal(e.sala.nombre, 'Operación Tacos');
  assert.equal((await a.llamar('mis_salas')).salas[0].nombre, 'Operación Tacos');
  for (const n of ['7', '¡¿Quién?!', '❤️‍🔥', '👨‍👩‍👧 Fam', 'x'.repeat(24)]) { assert.equal((await poner(a, n)).ok, true, n); assert.equal(await ver(b), n); }
  await poner(a, 'Abc\u202e\u200bd'); assert.equal(await ver(b), 'Abcd', 'sin caracteres invisibles que volteen el texto');
  assert.equal((await poner(a, 'x'.repeat(25))).code, 'titulo_invalido'); assert.equal(await ver(b), 'Abcd');
  assert.equal((await poner(x, 'Ajena')).code, 'no_estas'); await c.llamar('salir', { p_sala: sala }); assert.equal((await poner(c, 'Me fui')).code, 'no_estas');
  for (const n of ['', '   ', null, '\u200d\u200b']) { await poner(a, 'Algo'); assert.equal((await poner(b, n)).ok, true); assert.equal(await ver(a), null, 'vacío lo quita'); }
});

test('el nombre se cambia a media partida y la revancha lo hereda', async () => {
  const j = await partida(db), [a, b] = j.gente;
  assert.equal((await b.llamar('nombrar', { p_sala: j.sala, p_titulo: 'Deudas' })).ok, true); assert.equal((await a.estado()).sala.nombre, 'Deudas');
  assert.equal((await a.estado()).mano.length, 6);
  await db.sql(`update public.mdu_salas set termina_en=now()-interval '1 second' where id=$1`, [j.sala]);
  const r = await a.llamar('revancha', { p_sala: j.sala }); await b.llamar('revancha', { p_sala: j.sala });
  assert.equal((await b.llamar('estado', { p_sala: r.sala, p_rev: null })).sala.nombre, 'Deudas');
});

test('en amigos se puede llegar tarde y recibir cartas', async () => {
  const j = await partida(db, { modo: 'amigos', nombres: ['Lupe', 'Ana', 'Beto'] });
  const t = await db.persona();
  assert.equal((await unir(t, j.codigo, 'Dani')).ok, true);
  assert.equal((await t.llamar('estado', { p_sala: j.sala, p_rev: null })).mano.length, 6);
});

test('mis salas lista las abiertas y avisa si alguien espera respuesta', async () => {
  const j = await partida(db);
  const [a, b] = j.gente;
  await j.lanzar(a, b);
  const r = await b.llamar('mis_salas');
  assert.equal(r.salas.length, 1);
  assert.equal(r.salas[0].codigo, j.codigo);
  assert.equal(r.salas[0].porResponder, 1);
  assert.deepEqual(r.salas[0].con, ['Lupe']);
});

test('robo diario: una por día, hasta 10, y se reciclan con 10 personas en un mes', async () => {
  const nombres = Array.from({ length: 10 }, (_, i) => 'Persona' + i);
  const j = await partida(db, { modo: 'amigos', duracion: 'mes', nombres });
  const [a] = j.gente;
  const dia = n => db.sql(`update public.mdu_jugadores set robo_desde=now()-($2||' days')::interval - interval '1 minute' where sala_id=$1`, [j.sala, n]);
  await dia(1); assert.equal((await a.estado()).mano.length, 7);
  assert.equal((await a.estado()).mano.length, 7);
  await dia(2); assert.equal((await a.estado()).mano.length, 9);
  await dia(9); assert.equal((await a.estado()).mano.length, 10);
  for (let k = 0; k < 4; k++) {
    await db.sql('delete from public.mdu_manos where sala_id=$1', [j.sala]);
    await dia(10);
    const e = await a.estado();
    assert.equal(e.mano.length, 10);
    assert.deepEqual(e.jugadores.map(x => x.cartas), Array(10).fill(10));
  }
});

test('limpieza: borra salas viejas e invitados sin salas, nunca cuentas con correo', async () => {
  const j = await partida(db);
  const conCorreo = await db.nuevaCuenta({ anonima: false, email: 'x@example.com' });
  const reciente = await db.nuevaCuenta();
  await db.sql(`update auth.users set created_at=now()-interval '90 days' where id = any($1)`, [[conCorreo, ...j.gente.map(p => p.id)]]);
  await db.sql(`update public.mdu_salas set estado='terminada', termina_en=now()-interval '31 days' where id=$1`, [j.sala]);
  await crear(await db.persona());
  const quedan = async ids => (await db.sql('select count(*)::int n from auth.users where id=any($1)', [ids]))[0].n;
  assert.equal((await db.sql('select count(*)::int n from public.mdu_salas where id=$1', [j.sala]))[0].n, 0);
  assert.equal(await quedan(j.gente.map(p => p.id)), 0);
  assert.equal(await quedan([conCorreo, reciente]), 2);
});

test('si Supabase no deja borrar invitados viejos, igual se pueden crear salas', async () => {
  await db.sql(`update auth.users set created_at=now()-interval '90 days' where id=$1`, [await db.nuevaCuenta()]);
  await db.sql('revoke delete on auth.users from dueno');
  try { assert.ok((await crear(await db.persona())).ok); }
  finally { await db.sql('grant delete on auth.users to dueno'); }
});

test('las migraciones se pueden aplicar dos veces sin perder nada', async () => {
  const j = await partida(db);
  for (const f of ORDEN.filter(f => f.includes('me_debes_una'))) await db.pool.query(readFileSync(new URL(`../../../supabase/migrations/${f}`, import.meta.url), 'utf8'));
  assert.equal((await j.gente[0].estado()).mano.length, 6);
});
