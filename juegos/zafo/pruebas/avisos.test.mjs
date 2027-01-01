import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { levantarBase, partida } from './base.mjs';
import { suscribir } from './navegador-falso.mjs';
import { repartir } from '../../../supabase/functions/mdu-avisos/repartir.ts';

let db, clave;
before(async () => {
  db = await levantarBase();
  clave = (await db.sql('select clave from private.mdu_buzon'))[0].clave;
  // Que de noche no cambie el resultado: aquí siempre es mediodía, salvo donde se prueba la hora.
  await db.sql(`create function private.zona_de_dia() returns text language sql as $$ select 'Etc/GMT'||case when h>=0 then '+' else '' end||h from (select extract(hour from now() at time zone 'UTC')::int-12 as h) x $$`);
});
after(async () => { await db?.parar(); });
beforeEach(async () => { await db.sql('delete from public.mdu_celulares'); await db.sql('delete from public.mdu_avisos'); await db.sql('delete from net.pedidos'); });

const deDia = async () => (await db.sql('select private.zona_de_dia() z'))[0].z;
/** Prende los avisos de alguien, como si tocara el botón en su celular. */
async function prender(p, servicio) {
  const s = suscribir(servicio);
  assert.deepEqual(await p.llamar('avisos_prender', { ...s.datos, p_zona: await deDia() }), { ok: true });
  p.celular = s;
  return s;
}
const base = (f, datos) => db.llamarComo('service_role', null, 'cartero_mdu_' + f, datos);
/** Lo que está por mandarse a cada quien: "Ana: título | cuerpo". */
const porMandar = async () => (await db.sql(`select j.nombre||': '||a.titulo||' | '||a.cuerpo as t from public.mdu_avisos a join public.mdu_jugadores j on j.id=a.jugador_id where a.tomado_en is null order by a.id`)).map(r => r.t);
const vaciar = () => db.sql('delete from public.mdu_avisos where clave is null');
const nuevos = async () => { const r = await porMandar(); await vaciar(); return r; };
async function lista(opciones, quienes) {
  const j = await partida(db, opciones);
  for (const p of quienes ?? j.gente) await prender(typeof p === 'string' ? j.gente.find(x => x.nombre === p) : p);
  await vaciar(); await db.sql('delete from net.pedidos');
  return j;
}
const recordar = () => db.pool.query('select private.mdu_recordar()');
const timbres = async () => (await db.sql('select count(*)::int n from net.pedidos'))[0].n;

test('lanzar avisa solo a quien le toca, con el nombre de la carta y sin la nota', async () => {
  const j = await lista(), [lupe, ana] = j.gente;
  const id = await j.lanzar(lupe, ana, 1, 'nota secreta');
  const [{ nombre }] = await db.sql('select nombre from public.mdu_cartas where num=1');
  assert.deepEqual(await porMandar(), [`Ana: Lupe te lanzó una carta | ${nombre}.`]);
  const [a] = await db.sql('select * from public.mdu_avisos');
  assert.equal(a.codigo, j.codigo); assert.equal(a.etiqueta, id.replaceAll('-', ''));
  assert.equal(await timbres(), 1);
});

test('todo el camino de una carta: aceptar, ya cumplí, todavía no, ya cumplí otra vez', async () => {
  const j = await lista(), [lupe, ana] = j.gente, c = (await db.sql('select nombre from public.mdu_cartas where num=1'))[0].nombre;
  const id = await j.lanzar(lupe, ana); await vaciar();
  await j.responder(ana, id, 'acepto'); assert.deepEqual(await nuevos(), [`Lupe: Ana aceptó tu carta | La va a cumplir: ${c}.`]);
  await ana.llamar('cumplir', { p_jugada: id }); assert.deepEqual(await nuevos(), [`Lupe: Ana dice que ya cumplió | ${c}. Confírmalo para que gane sus puntos.`]);
  await lupe.llamar('confirmar', { p_jugada: id, p_ok: false }); assert.deepEqual(await nuevos(), [`Ana: Lupe dice que todavía no | Te falta cumplir ${c}.`]);
  await ana.llamar('cumplir', { p_jugada: id }); assert.deepEqual(await nuevos(), [`Lupe: Ana ya cumplió | ${c}.`]);
  const otra = await j.lanzar(lupe, ana); await j.responder(ana, otra, 'acepto'); await ana.llamar('cumplir', { p_jugada: otra }); await vaciar();
  await lupe.llamar('confirmar', { p_jugada: otra, p_ok: true }); assert.deepEqual(await nuevos(), [`Ana: ¡Ganaste 3 puntos! | Cumpliste ${c}.`]);
});

test('pasar, cancelar con verde, rebotar y mandar suplente', async () => {
  const j = await lista({ modo: 'amigos', nombres: ['Lupe', 'Ana', 'Beto'] }), [lupe, ana, beto] = j.gente, c = (await db.sql('select nombre from public.mdu_cartas where num=1'))[0].nombre;
  let id = await j.lanzar(lupe, ana); await vaciar();
  await j.responder(ana, id, 'no'); assert.deepEqual(await nuevos(), [`Lupe: Ana pasó tu carta | ${c} regresó a tu mano.`]);
  id = await j.lanzar(lupe, ana); await vaciar();
  await j.verde(ana, id, 139); assert.deepEqual(await nuevos(), [`Lupe: Ana canceló tu carta con El Nel | ${c}.`]);
  id = await j.lanzar(lupe, ana); await vaciar();
  await j.verde(ana, id, 140); assert.deepEqual(await nuevos(), [`Lupe: Ana te rebotó tu carta | Ahora te toca a ti: ${c}.`]);
  id = await j.lanzar(lupe, ana); await vaciar();
  await j.verde(ana, id, 145, { para: beto.jugador });
  assert.deepEqual(await nuevos(), [`Beto: Te toca en lugar de Ana | Lupe lanzó ${c}.`, `Lupe: Ana mandó a alguien más | ${c}.`]);
  id = await j.lanzar(lupe, ana); await vaciar();
  await j.verde(ana, id, 143); assert.match((await nuevos())[0], /^Lupe: Ana te respondió con .+ \| La va a cumplir: /);
});

test('el nombre de una carta picante nunca sale en el aviso', async () => {
  const j = await lista({ picantes: true, tipo: 'caliente' }), [lupe, ana] = j.gente;
  const picantes = await db.sql(`select num,nombre from public.mdu_cartas where picante and activa and mazo='normal'`);
  const todos = [];
  for (const { num } of picantes.slice(0, 3)) {
    const id = await j.lanzar(lupe, ana, num);
    await db.sql(`update public.mdu_jugadas set vence_en=now()+interval '3 hours' where id=$1`, [id]); await recordar();
    await j.responder(ana, id, 'acepto');
    await db.sql(`update public.mdu_jugadas set vence_en=now()+interval '3 hours' where id=$1`, [id]); await recordar();
    await ana.llamar('cumplir', { p_jugada: id }); await lupe.llamar('confirmar', { p_jugada: id, p_ok: false }); await ana.llamar('cumplir', { p_jugada: id });
    const otra = await j.lanzar(lupe, ana, num); await j.responder(ana, otra, 'no');
    const tres = await j.lanzar(lupe, ana, num); await j.verde(ana, tres, 140);
    await j.responder(lupe, (await db.sql(`select id from public.mdu_jugadas where estado='lanzada' and sala_id=$1`, [j.sala]))[0].id, 'no');
    todos.push(...await porMandar()); await db.sql('delete from public.mdu_avisos');
  }
  assert.ok(todos.length > 20, `${todos.length}`);
  for (const t of todos) for (const c of picantes) assert.ok(!t.includes(c.nombre), t);
  assert.ok(todos.includes('Ana: Lupe te lanzó una carta | Entra a ver qué te tocó.'));
  assert.ok(!todos.some(t => /picante|caliente|coquet/i.test(t)));
});

test('la sala: entrar, empezar, terminar con ganador o empate, y revancha', async () => {
  const a = await db.persona(), b = await db.persona(), c = await db.persona();
  const { sala, codigo } = await a.llamar('crear_sala', { p_nombre: 'Lupe', p_modo: 'amigos', p_duracion: 'semana', p_tipo: 'clasico' });
  for (const p of [a, b, c]) await prender(p);
  await a.llamar('nombrar', { p_sala: sala, p_titulo: 'Operación Tacos' });
  assert.deepEqual(await nuevos(), []);
  await b.llamar('unirse', { p_codigo: codigo, p_nombre: 'Ana' }); assert.deepEqual(await nuevos(), ['Lupe: Ana entró a la sala | Operación Tacos: Ya son 2: empieza cuando quieras.']);
  await c.llamar('unirse', { p_codigo: codigo, p_nombre: 'Beto' }); await vaciar();
  await a.llamar('empezar', { p_sala: sala });
  assert.deepEqual((await nuevos()).sort(), ['Ana: Ya empezó la partida | Operación Tacos: Tus cartas te esperan.', 'Beto: Ya empezó la partida | Operación Tacos: Tus cartas te esperan.']);
  await db.sql(`update public.mdu_jugadores set puntos=5 where sala_id=$1 and nombre='Ana'`, [sala]);
  await a.llamar('acabar', { p_sala: sala });
  assert.deepEqual((await nuevos()).sort(), ['Ana: Se acabó la partida | Operación Tacos: ¡Ganaste!', 'Beto: Se acabó la partida | Operación Tacos: Ganó Ana.']);
  const r = await b.llamar('revancha', { p_sala: sala });
  assert.deepEqual((await porMandar()).sort(), ['Beto: Ana quiere la revancha | Operación Tacos: Entra y juegan otra vez.', 'Lupe: Ana quiere la revancha | Operación Tacos: Entra y juegan otra vez.']);
  assert.deepEqual([...new Set((await db.sql('select codigo from public.mdu_avisos')).map(x => x.codigo))], [r.codigo], 'el aviso abre la sala nueva');
  await vaciar();
  const j = await lista(); await j.gente[0].llamar('acabar', { p_sala: j.sala });
  assert.deepEqual(await nuevos(), ['Ana: Se acabó la partida | Quedó en empate.']);
});

test('en pareja se dice que ya están los dos, y en El Impostor cuántos faltan', async () => {
  const a = await db.persona(); const r = await a.llamar('crear_sala', { p_nombre: 'Lupe', p_modo: 'pareja', p_duracion: 'semana' }); await prender(a);
  await (await db.persona()).llamar('unirse', { p_codigo: r.codigo, p_nombre: 'Ana' });
  assert.deepEqual(await nuevos(), ['Lupe: Ana entró a la sala | Ya están los dos: empieza cuando quieras.']);
  const i = await a.llamar('crear_sala', { p_nombre: 'Lupe', p_modo: 'amigos', p_duracion: 'noche', p_tipo: 'impostor' });
  await (await db.persona()).llamar('unirse', { p_codigo: i.codigo, p_nombre: 'Ana' });
  assert.deepEqual(await nuevos(), ['Lupe: Ana entró a la sala | Van 2, falta más gente.']);
});

test('pregunta o reto: avisa a quien le toca', async () => {
  const j = await lista({ tipo: 'verdad', duracion: 'noche' }), turno = async () => j.gente.find(p => p.jugador === t), [{ turno_id: t }] = await db.sql('select turno_id from public.mdu_salas where id=$1', [j.sala]);
  const yo = await turno(), otro = j.gente.find(p => p !== yo);
  await yo.llamar('turno', { p_sala: j.sala, p_accion: 'pregunta' }); assert.deepEqual(await nuevos(), []);
  await yo.llamar('turno', { p_sala: j.sala, p_accion: 'listo' });
  assert.deepEqual(await nuevos(), [`${otro.nombre}: Te toca | ¿Pregunta o reto?`]);
});

test('por rondas: solo se le avisa a quien tiene a todos esperando', async () => {
  const j = await lista({ tipo: 'nunca', modo: 'amigos', duracion: 'noche', nombres: ['Lupe', 'Ana', 'Beto'] }), [lupe, ana] = j.gente;
  const contesta = async (p, v = 'si') => { const e = await p.estado(); return p.llamar('ronda', { p_sala: j.sala, p_ronda: e.ronda.num, p_fase: e.ronda.fase, p_accion: 'responder', p_valor: v }); };
  await contesta(lupe); assert.deepEqual(await nuevos(), []);
  await contesta(ana); assert.deepEqual(await nuevos(), ['Beto: Solo faltas tú | Ya contestaron los demás.']);
  await contesta(ana, 'no'); assert.deepEqual(await nuevos(), [], 'cambiar la respuesta no vuelve a avisar');
  await contesta(j.gente[2]); assert.deepEqual(await nuevos(), []);
});

test('sin celulares prendidos no se guarda nada ni se toca el timbre, y quien salió no recibe', async () => {
  const j = await partida(db, { modo: 'amigos', nombres: ['Lupe', 'Ana', 'Beto'] }), [lupe, ana, beto] = j.gente;
  await j.lanzar(lupe, ana);
  assert.equal((await db.sql('select count(*)::int n from public.mdu_avisos'))[0].n, 0); assert.equal(await timbres(), 0);
  await prender(beto); await beto.llamar('salir', { p_sala: j.sala }); await vaciar();
  await lupe.llamar('acabar', { p_sala: j.sala });
  assert.deepEqual(await porMandar(), []);
});

test('si los avisos fallan, el juego sigue', async () => {
  const j = await lista(), [lupe, ana] = j.gente;
  await db.sql('alter function net.http_post rename to http_post_roto');
  try {
    const id = await j.lanzar(lupe, ana);
    assert.equal((await j.responder(ana, id, 'acepto')).ok, true);
    assert.equal((await j.jugada(id)).estado, 'aceptada');
  } finally { await db.sql('alter function net.http_post_roto rename to http_post'); }
});

test('recordatorios: contestar, cumplir, se acaba y carta nueva, una sola vez cada uno', async () => {
  const j = await lista(), [lupe, ana] = j.gente, c = (await db.sql('select nombre from public.mdu_cartas where num=1'))[0].nombre;
  const uno = await j.lanzar(lupe, ana), dos = await j.lanzar(lupe, ana); await j.responder(ana, dos, 'acepto'); await vaciar();
  await recordar(); assert.deepEqual(await nuevos(), [], 'recién lanzadas no se recuerdan');
  await db.sql(`update public.mdu_jugadas set vence_en=now()+interval '5 hours' where id=any($1)`, [[uno, dos]]);
  await recordar();
  assert.deepEqual((await porMandar()).sort(), [`Ana: Lupe espera tu respuesta | Quedan 5 horas para contestar ${c}.`, `Ana: Te falta cumplir ${c} | Quedan 5 horas y vale 3 puntos.`]);
  await recordar(); assert.equal((await porMandar()).length, 2, 'no se repiten');
  await db.sql('delete from public.mdu_avisos'); await db.sql('delete from public.mdu_jugadas where sala_id=$1', [j.sala]);
  await db.sql(`update public.mdu_jugadores set robo_desde=now()-interval '25 hours' where sala_id=$1`, [j.sala]);
  await recordar(); await recordar();
  assert.deepEqual((await porMandar()).sort(), ['Ana: Te espera una carta nueva | Ábrela y lánzasela a Lupe.', 'Lupe: Te espera una carta nueva | Ábrela y lánzasela a Ana.']);
  assert.equal((await ana.estado()).mano.length, 7, 'la carta llega al abrir, como siempre');
  await db.sql('delete from public.mdu_avisos'); await recordar(); assert.deepEqual(await porMandar(), []);
  await db.sql(`update public.mdu_salas set termina_en=now()+interval '20 hours' where id=$1`, [j.sala]);
  await recordar(); await recordar();
  assert.deepEqual((await porMandar()).sort(), ['Ana: La partida está por acabarse | Quedan 20 horas para lanzar tus cartas.', 'Lupe: La partida está por acabarse | Quedan 20 horas para lanzar tus cartas.']);
});

test('los juegos de una noche no mandan recordatorios', async () => {
  for (const o of [{ duracion: 'noche' }, { duracion: 'turbo', tipo: 'turbo' }]) {
    const j = await lista(o), id = await j.lanzar(j.gente[0], j.gente[1]); await vaciar();
    await db.sql(`update public.mdu_jugadas set vence_en=now()+interval '2 minutes' where id=$1`, [id]);
    await recordar(); assert.deepEqual(await nuevos(), []);
  }
});

test('el reloj avanza solo en salas con avisos: vence la carta y se acaba la partida', async () => {
  const con = await lista(), sin = await partida(db);
  for (const j of [con, sin]) {
    j.id = await j.lanzar(j.gente[0], j.gente[1]);
    await db.sql(`update public.mdu_jugadas set vence_en=now()-interval '1 minute' where id=$1`, [j.id]);
  }
  await vaciar(); await recordar();
  assert.equal((await con.jugada(con.id)).estado, 'vencida'); assert.equal((await sin.jugada(sin.id)).estado, 'lanzada');
  assert.match((await nuevos()).join(), /^Lupe: Ana no contestó a tiempo \| .+ regresó a tu mano\.$/);
  await db.sql(`update public.mdu_salas set termina_en=now()-interval '1 minute' where id=any($1)`, [[con.sala, sin.sala]]);
  await recordar();
  assert.deepEqual((await db.sql('select estado from public.mdu_salas where id=any($1) order by estado', [[con.sala, sin.sala]])).map(x => x.estado), ['jugando', 'terminada']);
  assert.equal((await nuevos()).length, 2);
});

test('de noche lo que no urge espera a las 9 de la mañana; una carta lanzada sale ya', async () => {
  const j = await lista(), [lupe, ana] = j.gente;
  const noche = (await db.sql(`select 'Etc/GMT'||case when h>=0 then '+' else '' end||h z from (select ((extract(hour from now() at time zone 'UTC')::int-3+36)%24)-12 as h) x`))[0].z;
  await db.sql('update public.mdu_celulares set zona=$1', [noche]);
  const [{ h }] = await db.sql('select extract(hour from now() at time zone $1)::int h', [noche]);
  assert.ok(h < 9 || h > 21, `${noche} ${h}`);
  const id = await j.lanzar(lupe, ana);
  assert.equal((await db.sql('select desde<=now() ya from public.mdu_avisos'))[0].ya, true); await vaciar(); await db.sql('delete from net.pedidos');
  await db.sql(`update public.mdu_jugadas set vence_en=now()+interval '5 hours' where id=$1`, [id]);
  await recordar(); assert.deepEqual(await porMandar(), [], 'los recordatorios no salen de noche');
  await db.sql(`update public.mdu_jugadas set vence_en=now()-interval '1 minute' where id=$1`, [id]); await recordar();
  const [a] = await db.sql(`select titulo,desde>now() espera,extract(hour from desde at time zone $1)::int hora,extract(minute from desde at time zone $1)::int minuto,desde<now()+interval '24 hours' pronto from public.mdu_avisos`, [noche]);
  assert.deepEqual(a, { titulo: 'Ana no contestó a tiempo', espera: true, hora: 9, minuto: 0, pronto: true });
  assert.equal(await timbres(), 0);
  await db.sql('update public.mdu_avisos set desde=now()'); await recordar(); assert.equal(await timbres(), 1, 'al llegar la hora, el reloj toca el timbre');
});

test('prender: solo direcciones de servicios de avisos, con llaves bien formadas y con sesión', async () => {
  const p = await db.persona(), { datos } = suscribir();
  for (const mal of ['http://fcm.googleapis.com/x', 'https://malo.example/fcm.googleapis.com/', 'https://fcm.googleapis.com.malo.example/x', 'https://yo@fcm.googleapis.com/x', 'https://localhost/x', 'https://169.254.169.254/x', 'https://malogoogleapis.com/x', 'https://fcm.googleapis.com:99/x', 'https://fcm.googleapis.com/a b', 'https://fcm.googleapis.com/' + 'x'.repeat(1000), '', null])
    assert.equal((await p.llamar('avisos_prender', { ...datos, p_direccion: mal })).code, 'datos_invalidos', String(mal));
  for (const [k, v] of [['p_auth', 'corta'], ['p_auth', null], ['p_p256dh', 'A' + datos.p_p256dh.slice(1)], ['p_p256dh', null]]) assert.equal((await p.llamar('avisos_prender', { ...datos, [k]: v })).code, 'datos_invalidos');
  for (const bien of ['https://fcm.googleapis.com/fcm/send/abc:DEF-_', 'https://jmt17.google.com/fcm/send/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/x', 'https://sg2p.notify.windows.com/w/?token=a%2fb'])
    assert.equal((await p.llamar('avisos_prender', { ...datos, p_direccion: bien })).ok, true, bien);
  assert.equal((await db.llamarComo('authenticated', null, 'mdu_avisos_prender', datos)).code, 'sin_sesion');
  for (const [z, queda] of [['America/Tijuana', 'America/Tijuana'], ['No/Existe', 'America/Mexico_City'], ["'; drop", 'America/Mexico_City'], [null, 'America/Mexico_City']]) {
    await p.llamar('avisos_prender', { ...datos, p_zona: z });
    assert.equal((await db.sql('select zona from public.mdu_celulares where direccion=$1', [datos.p_direccion]))[0].zona, queda);
  }
});

test('hasta 5 celulares por persona; el mismo celular con otra cuenta cambia de dueño; apagar borra solo el mío', async () => {
  const p = await db.persona(), q = await db.persona(), s = [];
  for (let i = 0; i < 7; i++) s.push(await prender(p));
  const quedan = (await db.sql('select direccion from public.mdu_celulares where user_id=$1', [p.id])).map(x => x.direccion);
  assert.deepEqual(quedan.sort(), s.slice(2).map(x => x.direccion).sort());
  await q.llamar('avisos_prender', s[6].datos);
  assert.equal((await db.sql('select user_id from public.mdu_celulares where direccion=$1', [s[6].direccion]))[0].user_id, q.id);
  await p.llamar('avisos_apagar', { p_direccion: s[6].direccion });
  assert.equal((await db.sql('select count(*)::int n from public.mdu_celulares where direccion=$1', [s[6].direccion]))[0].n, 1, 'no se apaga el de otra persona');
  await q.llamar('avisos_apagar', { p_direccion: s[6].direccion });
  assert.equal((await db.sql('select count(*)::int n from public.mdu_celulares where direccion=$1', [s[6].direccion]))[0].n, 0);
});

test('el cartero: crea sus llaves una vez, manda cifrado a cada celular y borra los que ya no existen', async () => {
  await db.sql('update private.mdu_buzon set publica=null,privada=null');
  const j = await lista(), [lupe, ana] = j.gente, cel1 = ana.celular, cel2 = await prender(ana, 'https://web.push.apple.com/'), ido = await prender(ana, 'https://updates.push.services.mozilla.com/wpush/v2/');
  assert.equal((await ana.llamar('avisos_llave')).llave, null);
  await j.lanzar(lupe, ana);
  const llegan = [];
  const servicio = async (url, o) => {
    if (url === ido.direccion) return new Response('gone', { status: 410 });
    llegan.push({ url, o }); return new Response(null, { status: 201 });
  };
  assert.equal(await repartir('0'.repeat(64), base, servicio), null, 'sin la clave no hay nada');
  assert.equal(llegan.length, 0);
  assert.equal(await repartir(clave, base, servicio), 2);
  const [{ nombre }] = await db.sql('select nombre from public.mdu_cartas where num=1');
  for (const c of [cel1, cel2]) {
    const { o } = llegan.find(x => x.url === c.direccion);
    const a = c.abrir(o.body);
    assert.deepEqual({ ...a, etiqueta: 0 }, { titulo: 'Lupe te lanzó una carta', cuerpo: `${nombre}.`, sala: j.codigo, etiqueta: 0 });
    assert.equal(o.headers.Topic, a.etiqueta); assert.ok(a.etiqueta.length <= 32); assert.equal(o.headers.TTL, '86400'); assert.equal(o.headers['Content-Encoding'], 'aes128gcm');
    assert.ok(o.headers.Authorization.endsWith(`k=${(await ana.llamar('avisos_llave')).llave}`));
  }
  assert.equal((await db.sql('select count(*)::int n from public.mdu_celulares where direccion=$1', [ido.direccion]))[0].n, 0);
  assert.equal(await repartir(clave, base, servicio), 0, 'cada aviso se manda una sola vez');
  const antes = (await db.sql('select publica,privada from private.mdu_buzon'))[0];
  await base('llaves', { p_clave: clave, p_publica: 'B' + 'x'.repeat(86), p_privada: 'x'.repeat(43) });
  assert.deepEqual((await db.sql('select publica,privada from private.mdu_buzon'))[0], antes, 'las primeras llaves se quedan');
});

test('el cartero: reintenta un tropiezo, no insiste con un rechazo, no manda lo que ya no vale y puede con muchos', async () => {
  const j = await lista(), [lupe, ana] = j.gente;
  const con = async respuestas => { const vistos = []; const n = await repartir(clave, base, async () => { const r = respuestas[Math.min(vistos.length, respuestas.length - 1)]; vistos.push(r); if (r === 0) throw new Error('sin red'); return new Response(null, { status: r }); }); return [n, vistos]; };
  const error = console.error; console.error = () => {};
  try {
    await j.lanzar(lupe, ana); assert.deepEqual(await con([503, 201]), [1, [503, 201]]);
    await vaciar(); await j.lanzar(lupe, ana); assert.deepEqual(await con([0, 201]), [1, [0, 201]]);
  } finally { console.error = error; }
  await db.sql('delete from public.mdu_jugadas where sala_id=$1', [j.sala]); await db.sql('delete from public.mdu_avisos');
  console.error = () => {};
  try { await j.lanzar(lupe, ana); assert.deepEqual((await con([403]))[1], [403]); } finally { console.error = error; }
  assert.equal((await db.sql('select count(*)::int n from public.mdu_celulares where user_id=$1', [ana.id]))[0].n, 1, 'un rechazo no borra el celular');
  const poner = (n, desde) => db.sql(`insert into public.mdu_avisos(jugador_id,titulo,cuerpo,codigo,etiqueta,dura,desde) select $1,'t','c','AAAAA','x'||i,60,$3::timestamptz from generate_series(1,$2) i`, [ana.jugador, n, desde]);
  await poner(3, new Date(Date.now() - 120000)); assert.deepEqual(await con([201]), [0, []]);
  await poner(95, new Date(Date.now() - 1000)); assert.equal((await con([201]))[0], 95);
});

test('dos carteros a la vez no mandan doble', async () => {
  const j = await lista(), { jugador } = j.gente[1];
  await db.sql(`insert into public.mdu_avisos(jugador_id,titulo,cuerpo,codigo,etiqueta,dura) select $1,'t','c','AAAAA','x'||i,600 from generate_series(1,60) i`, [jugador]);
  const servicio = async () => new Response(null, { status: 201 });
  const n = await Promise.all([1, 2, 3].map(() => repartir(clave, base, servicio)));
  assert.equal(n[0] + n[1] + n[2], 60);
});

test('pase: mueve mis salas a otro celular, una sola vez y por 30 minutos', async () => {
  const j = await lista(), [lupe, ana] = j.gente, app = await db.persona();
  assert.equal((await app.llamar('pase_crear')).code, 'no_estas');
  const viejo = (await ana.llamar('pase_crear')).pase, { pase } = await ana.llamar('pase_crear');
  assert.match(pase, /^[A-HJKM-Z2-9]{8}$/);
  assert.equal((await app.llamar('pase_usar', { p_pase: viejo })).code, 'pase_invalido', 'solo sirve el último');
  assert.equal((await app.llamar('pase_usar', { p_pase: ` ${pase.slice(0, 4).toLowerCase()}-${pase.slice(4)} ` })).ok, true);
  const e = await app.llamar('estado', { p_sala: j.sala, p_rev: null });
  assert.equal(e.yo.nombre, 'Ana'); assert.equal(e.mano.length, 6);
  assert.equal((await ana.estado()).code, 'no_estas');
  assert.equal((await (await db.persona()).llamar('pase_usar', { p_pase: pase })).code, 'pase_invalido');
  await prender(app); await vaciar(); await j.lanzar(lupe, ana); assert.equal((await nuevos()).length, 1, 'los avisos siguen a quien juega');
  const tarde = (await lupe.llamar('pase_crear')).pase;
  await db.sql(`update public.mdu_pases set vence_en=now()-interval '1 second'`);
  assert.equal((await app.llamar('pase_usar', { p_pase: tarde })).code, 'pase_invalido');
  const terco = await db.persona();
  for (let i = 0; i < 10; i++) assert.equal((await terco.llamar('pase_usar', { p_pase: 'AAAAAAAA' })).code, 'pase_invalido');
  assert.equal((await terco.llamar('pase_usar', { p_pase: 'AAAAAAAA' })).code, 'demasiados_intentos');
});

test('pase: quien ya está en la misma sala con las dos cuentas no pierde ninguna', async () => {
  const j = await partida(db), [lupe, ana] = j.gente;
  assert.equal((await ana.llamar('pase_usar', { p_pase: (await lupe.llamar('pase_crear')).pase })).ok, true);
  assert.equal((await lupe.estado()).yo.nombre, 'Lupe'); assert.equal((await ana.estado()).yo.nombre, 'Ana');
});

test('lo del cartero y el buzón están cerrados para los jugadores', async () => {
  const id = await db.nuevaCuenta();
  for (const rol of ['anon', 'authenticated']) {
    for (const [f, d] of [['tomar', { p_clave: clave }], ['llaves', { p_clave: clave, p_publica: '', p_privada: '' }], ['borrar', { p_clave: clave, p_celulares: null }]]) await assert.rejects(db.llamarComo(rol, id, 'cartero_mdu_' + f, d), /permission denied/);
    const c = await db.pool.connect();
    try { await c.query('begin'); await c.query(`set local role ${rol}`); await assert.rejects(c.query('select * from private.mdu_buzon'), /permission denied/); await c.query('rollback'); } finally { c.release(); }
  }
  assert.deepEqual(await db.sql('select jobname,schedule,command from cron.job order by 1'), [{ jobname: 'mdu-recordar', schedule: '*/5 * * * *', command: 'select private.mdu_recordar()' }, { jobname: 'mdu-temporada', schedule: '2 6 * * *', command: 'select private.mdu_temporada_al_dia()' }]);
});

test('limpieza: se borran avisos viejos, pases vencidos y celulares abandonados', async () => {
  const j = await lista(); await prender(j.gente[1]);
  await j.lanzar(...j.gente); await db.sql(`update public.mdu_avisos set tomado_en=now()-interval '2 days'`);
  await db.sql(`update public.mdu_celulares set usado_en=now()-interval '181 days' where direccion=$1`, [j.gente[1].celular.direccion]);
  await db.sql(`insert into cron.job_run_details select jobid,now()-interval '2 days' from cron.job where jobname='mdu-recordar'`);
  await recordar();
  assert.deepEqual((await db.sql(`select (select count(*)::int from public.mdu_avisos) a,(select count(*)::int from public.mdu_celulares) c,(select count(*)::int from cron.job_run_details) d`))[0], { a: 0, c: 2, d: 0 });
});
