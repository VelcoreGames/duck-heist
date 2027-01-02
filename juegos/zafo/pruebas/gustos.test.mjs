// Cuánto dura cada juego, las cuentas sin nombres de qué juegos gustan y el buzón de opiniones.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { levantarBase, partida } from './base.mjs';

let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });
const codigo = async (promesa, c) => assert.equal((await promesa).code, c);
const bien = async promesa => { const r = await promesa; assert.equal(r.ok, true, r.code); return r; };
const NOMBRES = ['Lupe', 'Ana', 'Beto', 'Caro', 'Dani', 'Eli', 'Fer', 'Gabo', 'Hugo', 'Ivan'];
const cuantas = async (t, l, n, e = null) => (await db.sql('select private.mdu_cuantas($1,$2,$3,$4) as n', [t, l, n, e]))[0].n;
const limpiaUso = () => db.sql('delete from public.mdu_uso');
const uso = async () => Object.fromEntries((await db.sql('select tipo,donde,largo,empezadas,acabadas,dejadas,gente,avance from public.mdu_uso order by tipo,largo')).map(u => [`${u.tipo}${u.donde === 'celular' ? ' cel' : ''}${u.largo ? ` ${u.largo}` : ''}`, [u.empezadas, u.acabadas, u.dejadas, u.gente, u.avance]]));

async function jugar(tipo, { n = 4, ...o } = {}) {
  const j = await partida(db, { tipo, nombres: NOMBRES.slice(0, n), modo: n === 2 && o.modo !== 'amigos' ? 'pareja' : 'amigos', duracion: 'noche', ...o });
  j.largo = (l, p = j.gente[0]) => p.llamar('largo', { p_sala: j.sala, p_largo: l });
  j.ronda = async () => (await j.gente[0].estado()).ronda;
  j.pon = (tabla, campos) => { const k = Object.keys(campos); return db.sql(`update public.mdu_${tabla} set ${k.map((c, i) => `${c}=$${i + 2}`).join(',')} where sala_id=$1${tabla === 'rondas' ? ' and num=(select max(num) from public.mdu_rondas where sala_id=$1)' : ''}`, [j.sala, ...Object.values(campos)]); };
  j.sigue = async () => { const r = await j.ronda(); return j.gente[0].llamar('ronda', { p_sala: j.sala, p_ronda: r.num, p_fase: r.clave, p_accion: 'siguiente', p_valor: null }); };
  j.de = async () => { const e = await j.gente[0].estado(), x = e.ronda ?? e.ultima ?? e.mesa; return x?.de; };
  j.cambia = (t, estado = 'jugando') => j.gente[0].llamar('cambiar', { p_sala: j.sala, p_tipo: t, p_estado: estado });
  return j;
}

test('normal dura lo mismo que antes; corta es menos y larga es más', async () => {
  const antes = { impostor: 5, frase: 8, probable: 12, nunca: 15, basta: 5, telepatia: 10, piensen: 8, dibujado: 2, fondo: 12, ardientes: 12, antojos: 15, ultima: 3, piedad: 2, veintiuna: 6, siete: 6, poker: 8, mayor: 5, caballos: 4, mentirosa: 2, burro: 3, loteria: 4, presidente: 3, piramide: 2, autobus: 2, conquian: 2, memorama: 2, rummy: 350 };
  for (const [t, n] of Object.entries(antes)) {
    const [c, m, l] = [await cuantas(t, -1, 4), await cuantas(t, 0, 4), await cuantas(t, 1, 4)];
    assert.equal(m, n, t); assert.ok(c < m && m < l, `${t}: ${c} ${m} ${l}`);
  }
  // Los de turnos: a todos les toca lo mismo.
  const base = { conoces: 10, sintonia: 8, bomba: 8, paranoia: 8, tres: 8, cuento: 6, prohibida: 6, mimica: 6, rey: 15 };
  for (const [t, b] of Object.entries(base)) for (let n = 2; n <= 10; n++) {
    const [c, m, l] = [await cuantas(t, -1, n), await cuantas(t, 0, n), await cuantas(t, 1, n)];
    assert.equal(m, Math.ceil(b / n) * n); for (const x of [c, m, l]) assert.equal(x % n, 0); assert.ok(c >= n && c <= m && m < l, `${t} con ${n}: ${c} ${m} ${l}`);
  }
  for (const n of [2, 4, 7, 10]) assert.equal(await cuantas('pirinola', 0, n), Math.min(40, n * 8));
  for (const n of [4, 7, 8, 10]) assert.equal(await cuantas('papelitos', 0, n), n >= 8 ? 2 : 3);
  for (const e of [2, 3, 5]) assert.deepEqual([await cuantas('mimica', -1, 2 * e, e), await cuantas('mimica', 0, 2 * e, e), await cuantas('mimica', 1, 2 * e, e)], [2 * Math.max(2, e), 2 * Math.max(3, e), 2 * Math.max(6, 2 * e)]);
  // El divisor de Más a fondo: las tres partes llevan lo mismo.
  for (const l of [-1, 0, 1]) assert.equal(await cuantas('fondo', l, 4) % 3, 0);
  for (const t of ['lobo', 'dudo', 'verdad', 'clasico', 'turbo', 'infinito', 'caliente']) assert.equal(await cuantas(t, 1, 4), null);
});

test('se escoge en la espera, lo ve toda la sala y así empieza', async () => {
  const gente = []; let sala, cod;
  for (const n of ['Lupe', 'Ana', 'Beto']) { const p = await db.persona(); const r = await bien(sala ? p.llamar('unirse', { p_codigo: cod, p_nombre: n }) : p.llamar('crear_sala', { p_nombre: n, p_modo: 'amigos', p_duracion: 'noche', p_tipo: 'mimica' })); sala = r.sala; cod = r.codigo; gente.push(p); }
  const ver = async p => (await p.llamar('estado', { p_sala: sala })).sala;
  assert.deepEqual([(await ver(gente[0])).largo, (await ver(gente[0])).cuantas], [0, [3, 6, 12]]);
  const rev = (await gente[2].llamar('estado', { p_sala: sala })).rev;
  await bien(gente[1].llamar('largo', { p_sala: sala, p_largo: 1 }));
  assert.equal((await ver(gente[2])).largo, 1); assert.ok((await gente[2].llamar('estado', { p_sala: sala })).rev > rev);
  await codigo(gente[1].llamar('largo', { p_sala: sala, p_largo: 2 }), 'datos_invalidos'); await codigo(gente[1].llamar('largo', { p_sala: sala, p_largo: null }), 'datos_invalidos');
  await codigo((await db.persona()).llamar('largo', { p_sala: sala, p_largo: -1 }), 'no_estas');
  await bien(gente[0].llamar('empezar', { p_sala: sala }));
  assert.equal((await gente[0].llamar('estado', { p_sala: sala })).ronda.de, 12);
  // El siguiente juego de la noche sigue igual de largo.
  await bien(gente[0].llamar('cambiar', { p_sala: sala, p_tipo: 'nunca', p_estado: 'jugando' })); assert.equal((await gente[0].llamar('estado', { p_sala: sala })).ronda.de, 25);
  await bien(gente[0].llamar('cambiar', { p_sala: sala, p_tipo: 'loteria', p_estado: 'jugando' })); assert.equal((await gente[0].llamar('estado', { p_sala: sala })).mesa.de, 7);
  await bien(gente[0].llamar('cambiar', { p_sala: sala, p_tipo: 'piedad', p_estado: 'jugando' })); assert.equal((await gente[0].llamar('estado', { p_sala: sala })).ultima.de, 4);
  await bien(gente[0].llamar('cambiar', { p_sala: sala, p_tipo: 'lobo', p_estado: 'jugando' }).then(r => (r.ok ? r : { ok: true }))); // de 5 en adelante
  await bien(gente[0].llamar('cambiar', { p_sala: sala, p_tipo: 'dudo', p_estado: 'jugando' })); const e = await gente[0].llamar('estado', { p_sala: sala }); assert.deepEqual([e.mesa.de, e.sala.cuantas], [1, null]);
  await bien(gente[0].llamar('acabar', { p_sala: sala }));
  const r = await bien(gente[0].llamar('revancha', { p_sala: sala })); assert.equal((await gente[0].llamar('estado', { p_sala: r.sala })).sala.largo, 1);
});

test('a media partida se acorta o se alarga sin cortar la ronda ni saltarse a nadie', async () => {
  const j = await jugar('nunca');
  await j.pon('rondas', { va: 3 }); await bien(j.largo(-1)); assert.equal(await j.de(), 8);
  await j.pon('rondas', { va: 11, de: 15 }); await bien(j.largo(0)); await bien(j.largo(-1, j.gente[3])); assert.equal(await j.de(), 11);
  // Ya en la última, con el resultado a la vista: alargarla deja seguir.
  await j.pon('rondas', { fase: 'resultado' }); await bien(j.largo(1)); assert.equal(await j.de(), 25);
  await bien(j.sigue()); const r = await j.ronda(); assert.deepEqual([r.va, r.de], [12, 25]);

  const m = await jugar('mimica'); await m.pon('rondas', { va: 5, de: 8 }); await bien(m.largo(-1)); assert.equal(await m.de(), 8); // la vuelta se completa
  await bien(m.largo(1)); assert.equal(await m.de(), 12);
  const q = await jugar('mimica'); await bien(q.gente[0].llamar('equipos', { p_sala: q.sala, p_que: 'si' })); await bien(q.cambia('nunca')); await bien(q.cambia('mimica'));
  assert.equal(await q.de(), 6); assert.deepEqual((await q.gente[0].estado()).sala.cuantas, [4, 6, 12]);
  await q.pon('rondas', { va: 5 }); await bien(q.largo(-1)); assert.equal(await q.de(), 6); await q.pon('rondas', { va: 1 }); await bien(q.largo(0)); await bien(q.largo(-1)); assert.equal(await q.de(), 4);

  const u = await jugar('ultima'); await bien(u.largo(-1)); assert.equal(await u.de(), 1); await bien(u.largo(1)); assert.equal(await u.de(), 5);
  const v = await jugar('veintiuna'); await bien(v.largo(1)); assert.equal(await v.de(), 10);
  // Una mano ya contada que no era la última: falta al menos otra, que es donde las fichas se vuelven puntos.
  await v.pon('mesas', { mano: 5, fase: 'resultado' }); await bien(v.largo(-1)); assert.equal(await v.de(), 6);
  await db.sql('select private.mdu_mesa_mano($1,6)', [v.sala]); assert.equal(await v.de(), 6); // la que sigue dice «6 de 6», no «6 de 3»
  await v.pon('mesas', { mano: 6, de: 6, fase: 'resultado' }); await bien(v.largo(1)); assert.equal(await v.de(), 6);
  const k = await jugar('rey', { n: 3 }); await k.pon('mesas', { mano: 10 }); await bien(k.largo(-1)); assert.equal(await k.de(), 12);
  const p = await jugar('pirinola'); await bien(p.largo(1)); assert.equal(await p.de(), 1); await bien(p.cambia('nunca')); await bien(p.cambia('pirinola')); assert.equal((await p.gente[0].estado()).mesa.dato.tope, 56);
  await bien(p.cambia('papelitos')); const e = await p.gente[0].estado(); assert.deepEqual([e.mesa.de, e.mesa.dato.cada, e.sala.cuantas], [3, 4, [2, 3, 4]]);
});

test('cuentas: lo que se termina, lo que se deja a medias y hasta dónde iban', async () => {
  await limpiaUso();
  const j = await jugar('nunca'); assert.deepEqual(await uso(), { nunca: [1, 0, 0, 4, 0] });
  await j.pon('rondas', { va: 4 }); await bien(j.cambia('piensen')); // iban 3 de 15
  assert.deepEqual(await uso(), { nunca: [1, 0, 1, 4, 20], piensen: [1, 0, 0, 4, 0] });
  await j.pon('rondas', { va: 8, fase: 'resultado' }); await bien(j.sigue()); // la última, completa
  assert.deepEqual((await uso()).piensen, [1, 1, 0, 4, 0]); assert.equal((await j.gente[0].estado()).sala.estado, 'terminada');
  // Terminada, escoger otro ya no vuelve a contar el anterior.
  await bien(j.cambia('ultima', 'terminada')); assert.deepEqual((await uso()).piensen, [1, 1, 0, 4, 0]);
  await bien(j.gente[1].llamar('acabar', { p_sala: j.sala })); await codigo(j.gente[1].llamar('acabar', { p_sala: j.sala }), 'no_esta_jugando');
  assert.deepEqual((await uso()).ultima, [1, 0, 1, 4, 0]);
  // Borrar la sala a media partida también cuenta; ya terminada, no.
  await bien(j.gente[0].llamar('borrar', { p_sala: j.sala })); assert.deepEqual((await uso()).ultima, [1, 0, 1, 4, 0]);
  const b = await jugar('veintiuna', { n: 3 }); await bien(b.largo(1)); await b.pon('mesas', { mano: 6 }); await bien(b.gente[0].llamar('borrar', { p_sala: b.sala }));
  assert.deepEqual([(await uso()).veintiuna, (await uso())['veintiuna 1']], [[1, 0, 0, 3, 0], [0, 0, 1, 0, 50]]);
  // Quien se queda sin fichas acaba el juego: eso es terminarlo.
  const f = await jugar('siete', { n: 2, modo: 'amigos' }); await f.pon('mesas', { fase: 'resultado', dato: JSON.stringify({ sin: [f.gente[0].jugador] }) }); await db.sql('select private.mdu_mesa_mano($1,2)', [f.sala]); assert.deepEqual((await uso()).siete, [1, 1, 0, 2, 0]);
  // Pregunta o reto: no tiene final, cuenta como jugado si a todos les tocó dos veces.
  const t = await jugar('verdad', { n: 2, modo: 'amigos' }); await db.sql(`insert into public.mdu_jugadas(sala_id,carta,de,para,estado,vence_en) select $1,(select min(num) from public.mdu_cartas where mazo='turno'),$2,$2,'cumplida',now() from generate_series(1,2)`, [t.sala, t.gente[0].jugador]);
  await bien(t.gente[0].llamar('acabar', { p_sala: t.sala })); assert.deepEqual((await uso()).verdad, [1, 0, 1, 2, 50]);
  // Los de favores cuentan por su plazo.
  const c = await jugar('clasico', { n: 2 }); await db.sql(`update public.mdu_salas set juego_desde=now()-interval '3 hours',termina_en=now()+interval '1 hour' where id=$1`, [c.sala]); await bien(c.gente[0].llamar('acabar', { p_sala: c.sala })); const x = (await uso()).clasico; assert.deepEqual(x.slice(0, 4), [1, 0, 1, 2]); assert.ok(x[4] >= 74 && x[4] <= 75);
  const d = await jugar('clasico', { n: 2 }); await db.sql(`update public.mdu_salas set termina_en=now()-interval '1 minute' where id=$1`, [d.sala]); await d.gente[0].estado(); assert.equal((await uso()).clasico[1], 1);
});

test('cuentas: los de cama no se cuentan y una sala de antes no se cuenta a medias', async () => {
  await limpiaUso();
  const j = await jugar('ardientes', { n: 2, picantes: true }); await bien(j.cambia('antojos')); await bien(j.gente[0].llamar('acabar', { p_sala: j.sala })); assert.deepEqual(await uso(), {});
  const k = await jugar('nunca', { n: 2, picantes: true }); await limpiaUso(); await bien(k.cambia('ardientes')); assert.deepEqual(Object.keys(await uso()), ['nunca']);
  await limpiaUso(); await bien(k.cambia('conoces')); assert.deepEqual(await uso(), { conoces: [1, 0, 0, 2, 0] });
  await limpiaUso(); const v = await jugar('nunca'); await db.sql('update public.mdu_salas set juego_desde=null where id=$1', [v.sala]); await limpiaUso(); await bien(v.gente[0].llamar('acabar', { p_sala: v.sala })); assert.deepEqual(await uso(), {});
  // En la tabla no hay nada de la gente ni de la sala.
  assert.deepEqual((await db.sql(`select column_name c from information_schema.columns where table_schema='public' and table_name='mdu_uso' order by 1`)).map(x => x.c), ['acabadas', 'avance', 'dejadas', 'dia', 'donde', 'empezadas', 'gente', 'largo', 'tipo']);
  assert.deepEqual((await db.sql(`select column_name c from information_schema.columns where table_schema='public' and table_name='mdu_opiniones' order by 1`)).map(x => x.c), ['cara', 'dia', 'id', 'texto', 'tipo', 'version']);
});

test('un solo celular: manda sus cuentas juntas, y lo que no cuadra se ignora', async () => {
  await limpiaUso(); const p = await db.persona(), manda = l => db.llamarComo('authenticated', p.id, 'mdu_contar_cel', { p_lista: { toJSON: () => l } });
  const x = (t, q, o = {}) => ({ t, l: 0, q, g: 4, p: 0, ...o });
  await bien(manda([x('nunca', 'empezo'), x('nunca', 'acabo'), x('mimica', 'empezo', { l: 1, g: 6 }), x('mimica', 'dejo', { l: 1, g: 6, p: 33 }), x('ardientes', 'empezo'), x('nunca', 'empezo', { g: 99 }), x('nunca', 'otra'), x('nunca', 'dejo', { p: -4 }), {}, 7, null]));
  assert.deepEqual(await uso(), { 'nunca cel': [1, 1, 0, 4, 0], 'mimica cel 1': [1, 0, 1, 6, 33] });
  await codigo(manda([]), 'datos_invalidos'); await codigo(manda({ a: 1 }), 'datos_invalidos'); await codigo(manda(Array.from({ length: 61 }, () => x('nunca', 'empezo'))), 'datos_invalidos');
  for (let i = 0; i < 6; i++) await bien(manda(Array.from({ length: 60 }, () => x('bomba', 'empezo'))));
  assert.equal((await uso())['bomba cel'][0], 240); // de ahí en adelante, hoy ya no suman
});

test('opiniones: llegan sin nombre, con tope por día, y solo las ve quien hizo el juego', async () => {
  const p = await db.persona(), q = await db.persona({ anonima: false, email: 'alguien@example.com' }), di = (o, x = p) => x.llamar('opinar', { p_cara: null, p_texto: null, p_tipo: null, p_version: null, ...o });
  await bien(di({ p_cara: 3, p_texto: '  Me gustó\nmucho  ', p_tipo: 'nunca', p_version: '2.4' })); await bien(di({ p_texto: 'x'.repeat(900) })); await bien(di({ p_cara: 1, p_tipo: 'ardientes', p_version: "2'; --" }));
  for (const o of [{}, { p_texto: '  \n ' }, { p_cara: 0 }, { p_cara: 9, p_texto: 'hola' }]) await codigo(di(o), 'opinion_vacia');
  const l = await db.sql('select cara,texto,tipo,version from public.mdu_opiniones order by id'); assert.deepEqual(l[0], { cara: 3, texto: 'Me gustó mucho', tipo: 'nunca', version: '2.4' }); assert.equal(l[1].texto.length, 500); assert.deepEqual(l[2], { cara: 1, texto: '', tipo: null, version: null });
  for (let i = 0; i < 3; i++) await bien(di({ p_cara: 2 })); await codigo(di({ p_cara: 2 }), 'muchas_opiniones'); await bien(di({ p_cara: 2 }, q));
  await codigo(p.llamar('como_va', {}), 'solo_dueno'); await codigo(q.llamar('como_va', {}), 'solo_dueno');
  await limpiaUso(); await jugar('nunca'); await bien(p.llamar('no_me_gusta', { p_tarjetas: [(await db.sql(`select num from public.mdu_tarjetas where mazo='nunca' and not picante limit 1`))[0].num], p_cartas: [], p_si: true }));
  await db.sql('insert into private.mdu_duenos values($1)', [q.id]);
  const v = await bien(q.llamar('como_va', { p_dias: 7 }));
  assert.deepEqual(v.juegos, [{ tipo: 'nunca', empezadas: 1, acabadas: 0, dejadas: 0, celular: 0, gente: 4, avance: null }]); assert.deepEqual(v.largos, [0, 1, 0]); assert.deepEqual(v.caras, [1, 4, 1]); assert.equal(v.opiniones.length, 2); assert.equal(v.malas[0].veces, 1);
  await codigo(p.llamar('como_va', {}), 'solo_dueno');
  // Nadie lee ni escribe las tablas directo.
  for (const t of ['public.mdu_uso', 'public.mdu_opiniones', 'public.mdu_topes', 'private.mdu_duenos']) for (const rol of ['anon', 'authenticated']) assert.equal((await db.sql('select has_table_privilege($1,$2,$3) s', [rol, t, 'select,insert,update,delete']))[0].s, false, `${rol} ${t}`);
  for (const f of ['mdu_opinar', 'mdu_contar_cel', 'mdu_como_va', 'mdu_largo']) assert.equal((await db.sql(`select bool_or(has_function_privilege('anon',p.oid,'execute')) s from pg_proc p where p.proname=$1`, [f]))[0].s, false);
});
