// La noche de juegos, la lista que pasa sola, las caras, las reacciones y las preguntas del grupo.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levantarBase, partida } from './base.mjs';

const MAZOS = JSON.parse(readFileSync(new URL('../src/mazos.json', import.meta.url), 'utf8'));
let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });
const codigo = async (promesa, c) => assert.equal((await promesa).code, c);
const bien = async promesa => { const r = await promesa; assert.equal(r.ok, true, r.code); return r; };

async function noche(tipo = 'nunca', o = {}) {
  const j = await partida(db, { tipo, nombres: ['Lupe', 'Ana', 'Beto', 'Caro'], modo: 'amigos', duracion: 'noche', ...o });
  const [a] = j.gente;
  /** Termina el juego de ahora con esos puntos. */
  j.acaba = async (...puntos) => { for (const [i, p] of puntos.entries()) await db.sql('update public.mdu_jugadores set puntos=$2 where id=$1', [j.gente[i].jugador, p]); await bien(a.llamar('acabar', { p_sala: j.sala })); };
  j.cambia = (tipo, estado = 'terminada', p = a) => p.llamar('cambiar', { p_sala: j.sala, p_tipo: tipo, p_estado: estado });
  j.noche = async () => (await a.estado()).noche;
  j.tabla = async () => { const n = await j.noche(); return j.gente.map(p => n.juegos.reduce((s, x) => s + (x.puntos[p.jugador] ?? 0), 0)); };
  return j;
}

test('la noche suma cada juego: 3, 2 y 1, los empatados igual, y los puntos del siguiente empiezan en cero', async () => {
  const j = await noche();
  assert.deepEqual(await j.noche(), { num: 1, fin: false, hazanas: null, pausa: false, lista: [], juegos: [] });
  await j.acaba(5, 9, 5, 0);
  assert.deepEqual(await j.tabla(), [2, 3, 2, 0], 'sin puntos no se lleva nada, y quien empata se lleva lo mismo');
  await bien(j.cambia('probable'));
  assert.deepEqual(Object.values(await j.puntos()), [0, 0, 0, 0]);
  await j.acaba(1, 2, 3, 4);
  assert.deepEqual(await j.tabla(), [2, 4, 4, 3]);
  assert.deepEqual((await j.noche()).juegos.map(x => x.tipo), ['nunca', 'probable']);
  // Un juego sin puntos no cuenta, y los de platicar tampoco.
  await bien(j.cambia('nunca')); await j.acaba(0, 0, 0, 0); assert.equal((await j.noche()).juegos.length, 2);
  await bien(j.cambia('fondo')); await j.acaba(0, 3, 0, 0); assert.equal((await j.noche()).juegos.length, 2);
});

test('quien se salió no cuenta, y si se quedó una sola persona no hay lugares que repartir', async () => {
  const j = await noche();
  await db.sql('update public.mdu_jugadores set puntos=9 where id=$1', [j.gente[3].jugador]);
  await bien(j.gente[3].llamar('salir', { p_sala: j.sala }));
  await j.acaba(1, 2, 3);
  assert.deepEqual(await j.tabla(), [1, 2, 3, 0]);
  await bien(j.cambia('nunca'));
  for (const p of j.gente.slice(1, 3)) await bien(p.llamar('salir', { p_sala: j.sala }));
  const e = await j.gente[0].estado();
  assert.equal(e.sala.estado, 'terminada'); assert.equal(e.noche.juegos.length, 1);
});

test('las salas de cartas que duran días no llevan noche', async () => {
  const j = await partida(db, {}); await db.sql('update public.mdu_jugadores set puntos=3 where sala_id=$1', [j.sala]);
  await bien(j.gente[0].llamar('acabar', { p_sala: j.sala }));
  assert.deepEqual((await j.gente[0].estado()).noche.juegos, []);
  await codigo(j.gente[0].llamar('lista', { p_sala: j.sala, p_tipos: ['nunca'] }), 'datos_invalidos');
});

test('campeón: cierra la noche, se puede seguir sumando, y otro juego después empieza una nueva', async () => {
  const j = await noche(), [a, b] = j.gente;
  await bien(a.llamar('noche', { p_sala: j.sala, p_accion: 'campeon' })); assert.equal((await j.noche()).fin, false, 'a media partida no se cierra');
  await j.acaba(0, 0, 0, 0); await codigo(a.llamar('noche', { p_sala: j.sala, p_accion: 'campeon' }), 'datos_invalidos');
  await bien(j.cambia('nunca')); await j.acaba(3, 2, 1, 0);
  await bien(b.llamar('noche', { p_sala: j.sala, p_accion: 'campeon' })); assert.equal((await j.noche()).fin, true);
  await bien(a.llamar('noche', { p_sala: j.sala, p_accion: 'seguir' })); assert.equal((await j.noche()).fin, false);
  await bien(j.cambia('probable')); assert.equal((await j.noche()).juegos.length, 1, 'sigue la misma noche'); await j.acaba(3, 2, 1, 0);
  await bien(a.llamar('noche', { p_sala: j.sala, p_accion: 'campeon' })); await bien(j.cambia('nunca'));
  assert.deepEqual(await j.noche(), { num: 2, fin: false, hazanas: null, pausa: false, lista: [], juegos: [] });
  await codigo(a.llamar('noche', { p_sala: j.sala, p_accion: 'nada' }), 'datos_invalidos');
  await codigo((await db.persona()).llamar('noche', { p_sala: j.sala, p_accion: 'campeon' }), 'no_estas');
});

test('si regresan otro día, empieza otra noche sola', async () => {
  const j = await noche(); await j.acaba(3, 2, 1, 0);
  await db.sql(`update public.mdu_noches set jugado_en=now()-interval '11 hours' where sala_id=$1`, [j.sala]); await bien(j.cambia('probable')); assert.equal((await j.noche()).num, 1);
  await j.acaba(3, 2, 1, 0); await db.sql(`update public.mdu_noches set jugado_en=now()-interval '13 hours' where sala_id=$1`, [j.sala]);
  await bien(j.cambia('nunca')); assert.equal((await j.noche()).num, 2);
});

test('la lista de juegos: cualquiera la arma, se va gastando y no deja entrar lo que no cabe', async () => {
  const j = await noche(), [a, b] = j.gente, pon = (t, p = b) => p.llamar('lista', { p_sala: j.sala, p_tipos: t });
  await bien(pon(['probable', 'bomba', 'frase'])); assert.deepEqual((await j.noche()).lista, ['probable', 'bomba', 'frase']);
  await j.acaba(3, 2, 1, 0);
  // Todos los celulares lo piden al mismo tiempo: cambia una sola vez.
  for (const r of await Promise.all(j.gente.map(p => j.cambia('probable', 'terminada', p)))) assert.equal(r.ok, true, r.code);
  let e = await a.estado(); assert.equal(e.sala.tipo, 'probable'); assert.deepEqual(e.noche.lista, ['bomba', 'frase']); assert.equal(e.ronda.va, 1);
  // Escoger a mano uno de la lista lo saca de ahí y deja los demás.
  await bien(j.cambia('frase', 'jugando')); assert.deepEqual((await j.noche()).lista, ['bomba']);
  await codigo(pon(['ardientes']), 'datos_invalidos'); await codigo(pon(['clasico']), 'datos_invalidos'); await codigo(pon(['nada']), 'datos_invalidos');
  await codigo(pon(['nunca', 'nunca']), 'datos_invalidos'); await codigo(pon([null]), 'datos_invalidos');
  await codigo(pon(['nunca', 'probable', 'bomba', 'frase', 'basta', 'impostor', 'conoces', 'cuento', 'sintonia', 'prohibida', 'mimica', 'paranoia', 'tres']), 'datos_invalidos');
  await codigo(pon(['nunca'], await db.persona()), 'no_estas');
  await bien(pon([])); assert.deepEqual((await j.noche()).lista, []);
  const p = await noche('nunca', { modo: 'pareja', nombres: ['Lupe', 'Ana'] });
  await codigo(p.gente[0].llamar('lista', { p_sala: p.sala, p_tipos: ['probable'] }), 'solo_amigos'); await bien(p.gente[0].llamar('lista', { p_sala: p.sala, p_tipos: ['telepatia'] }));
});

test('la pausa detiene el paso solo, y se quita al empezar otro; el campeón vacía la lista', async () => {
  const j = await noche(), [a, b] = j.gente;
  await bien(a.llamar('lista', { p_sala: j.sala, p_tipos: ['probable', 'bomba'] })); await j.acaba(3, 2, 1, 0);
  await bien(b.llamar('noche', { p_sala: j.sala, p_accion: 'pausa' })); assert.equal((await j.noche()).pausa, true);
  await bien(j.cambia('probable')); assert.equal((await j.noche()).pausa, false); await j.acaba(3, 2, 1, 0);
  await bien(a.llamar('noche', { p_sala: j.sala, p_accion: 'campeon' })); assert.deepEqual((await j.noche()).lista, []);
});

test('en la sala de espera también se arma la lista, y el juego que se escoge sale de ella', async () => {
  const a = await db.persona(), { sala } = await bien(a.llamar('crear_sala', { p_nombre: 'Lupe', p_modo: 'amigos', p_duracion: 'noche', p_tipo: 'nunca' }));
  await bien(a.llamar('lista', { p_sala: sala, p_tipos: ['probable', 'bomba'] })); await bien(a.llamar('cambiar', { p_sala: sala, p_tipo: 'bomba', p_estado: 'espera' }));
  const e = await a.llamar('estado', { p_sala: sala, p_rev: null }); assert.equal(e.sala.tipo, 'bomba'); assert.deepEqual(e.noche.lista, ['probable']);
});

test('color: cada quien guarda su favorito, aunque otra persona ya lo traiga, y lo ven también quienes ya jugaron juntos', async () => {
  const j = await partida(db, { tipo: 'nunca', modo: 'amigos', duracion: 'noche', nombres: ['Lu', 'An', 'Be'] }), [a, b] = j.gente, colores = async () => (await a.estado()).jugadores.map(x => x.color);
  assert.deepEqual(await colores(), [null, null, null], 'sin escoger va vacío');
  await bien(a.llamar('color', { p_sala: j.sala, p_color: 8 })); await bien(b.llamar('color', { p_sala: j.sala, p_color: 8 })); assert.deepEqual(await colores(), [8, 8, null]);
  const { rev } = await a.estado(); await bien(b.llamar('color', { p_sala: j.sala, p_color: 8 })); assert.equal((await a.estado()).rev, rev, 'si es el mismo no avisa a nadie');
  for (const x of [-1, 12, null]) await codigo(a.llamar('color', { p_sala: j.sala, p_color: x }), 'datos_invalidos');
  const c = await db.persona(); await codigo(c.llamar('color', { p_sala: j.sala, p_color: 1 }), 'no_estas');
  const { gente } = await bien(b.llamar('gente', {})); assert.equal(gente.find(q => q.nombre === 'Lu').color, 8); assert.equal(gente.find(q => q.nombre === 'Be').color, null);
});

test('caras: cada quien entra con una distinta, la cambia, y no se puede tomar la de otra persona', async () => {
  const j = await partida(db, { tipo: 'nunca', modo: 'amigos', duracion: 'noche', nombres: ['Lu', 'An', 'Be', 'Ca', 'Da', 'El', 'Fe', 'Gu', 'Hu', 'In'] }), [a, b] = j.gente;
  const caras = async () => (await a.estado()).jugadores.map(x => x.cara), c = await caras();
  assert.equal(new Set(c).size, 10); assert.ok(c.every(x => x >= 0 && x <= 19));
  const libre = [...Array(20).keys()].find(x => !c.includes(x));
  await bien(a.llamar('cara', { p_sala: j.sala, p_cara: libre })); assert.equal((await caras())[0], libre); await bien(a.llamar('cara', { p_sala: j.sala, p_cara: libre }));
  await codigo(b.llamar('cara', { p_sala: j.sala, p_cara: libre }), 'cara_ocupada');
  for (const x of [-1, 20, null]) await codigo(a.llamar('cara', { p_sala: j.sala, p_cara: x }), 'datos_invalidos');
  await bien(a.llamar('salir', { p_sala: j.sala })); await bien(b.llamar('cara', { p_sala: j.sala, p_cara: libre }));
});

test('reacciones: las ven los demás unos segundos, y las muy seguidas no cuentan', async () => {
  const j = await noche(), [a, b] = j.gente, ve = async () => (await b.estado()).jugadores[0].gesto;
  assert.equal(await ve(), null);
  const rev = (await b.estado()).rev; await bien(a.llamar('reaccion', { p_sala: j.sala, p_n: 3 }));
  assert.equal((await ve()).n, 3); assert.ok((await b.estado()).rev > rev);
  await bien(a.llamar('reaccion', { p_sala: j.sala, p_n: 5 })); assert.equal((await ve()).n, 3, 'muy seguida');
  await db.sql(`update public.mdu_jugadores set gesto_en=gesto_en-interval '2 seconds' where id=$1`, [a.jugador]);
  await bien(a.llamar('reaccion', { p_sala: j.sala, p_n: 5 })); assert.equal((await ve()).n, 5);
  await db.sql(`update public.mdu_jugadores set gesto_en=gesto_en-interval '13 seconds' where id=$1`, [a.jugador]); assert.equal(await ve(), null);
  for (const x of [0, 7, null]) await codigo(a.llamar('reaccion', { p_sala: j.sala, p_n: x }), 'datos_invalidos');
  await codigo((await db.persona()).llamar('reaccion', { p_sala: j.sala, p_n: 1 }), 'no_estas');
});

const ESCRITAS = ['Yo nunca he roto la taza de Lupe.', 'Yo nunca he cantado en casa de Beto.', 'Yo nunca he perdido las llaves de Caro.'];
test('preguntas del grupo: salen todas en el juego, sin decir de quién son, y no se repiten', async () => {
  const j = await noche(), [a, b] = j.gente;
  for (const t of ESCRITAS) { const r = await bien(b.llamar('propia', { p_sala: j.sala, p_mazo: 'nunca', p_texto: t })); assert.equal(r.mias[0].texto, t); }
  const r = await bien(a.llamar('propias', { p_sala: j.sala })); assert.deepEqual([r.mias, r.grupo], [[], 3], 'los demás solo ven cuántas van');
  const salen = async () => {
    const vistas = [];
    for (;;) {
      const e = await a.estado(); if (e.sala.estado !== 'jugando') return vistas;
      assert.equal(e.ronda.carta === null, e.ronda.propia !== null, 'o sale carta o sale una del grupo');
      if (e.ronda.propia) { vistas.push(e.ronda.propia); assert.ok(!JSON.stringify(e.ronda).includes('user_id')); }
      for (const p of j.gente) await bien(p.llamar('ronda', { p_sala: j.sala, p_ronda: e.ronda.num, p_fase: 'responder', p_accion: 'responder', p_valor: 'si' }));
      await bien(a.llamar('ronda', { p_sala: j.sala, p_ronda: e.ronda.num, p_fase: 'resultado', p_accion: 'siguiente', p_valor: null }));
    }
  };
  // La primera ronda ya había salido cuando las escribieron: se cambia de juego y se regresa.
  await bien(j.cambia('probable', 'jugando')); await bien(j.cambia('nunca', 'jugando'));
  assert.deepEqual((await salen()).sort(), [...ESCRITAS].sort());
  await bien(j.cambia('nunca')); assert.deepEqual(await salen(), [], 'ya las vieron');
});

test('las escritas con amistades no le salen con su pareja, y solo salen donde está quien las escribió', async () => {
  const j = await noche(), [a, b] = j.gente; await bien(a.llamar('propia', { p_sala: j.sala, p_mazo: 'nunca', p_texto: ESCRITAS[0] }));
  const sale = async (gente, modo) => {
    const { sala, codigo: c } = await bien(gente[0].llamar('crear_sala', { p_nombre: 'Una', p_modo: modo, p_duracion: 'noche', p_tipo: 'nunca' }));
    for (const [i, p] of gente.slice(1).entries()) await bien(p.llamar('unirse', { p_codigo: c, p_nombre: `Otra ${i}` }));
    await bien(gente[0].llamar('empezar', { p_sala: sala })); await db.sql('update public.mdu_rondas set va=15 where sala_id=$1', [sala]);
    await db.sql('select private.mdu_nueva_ronda($1,15,15)', [sala]);
    return (await gente[0].llamar('estado', { p_sala: sala, p_rev: null })).ronda.propia;
  };
  assert.equal(await sale([a, await db.persona()], 'pareja'), null);
  assert.equal(await sale([b, await db.persona()], 'amigos'), null);
  const otra = await db.persona();
  assert.equal(await sale([a, otra], 'amigos'), ESCRITAS[0], 'con gente que no la ha visto, sí sale');
  assert.equal(await sale([otra, a], 'amigos'), null, 'en otra sala tampoco se les repite');
});

test('en Paranoia la pregunta del grupo solo la ve a quien le tocó, y se puede cambiar', async () => {
  const j = await noche('paranoia'), [a] = j.gente, t = '¿Quién de aquí se robaría el perro de Lupe?';
  await bien(a.llamar('propia', { p_sala: j.sala, p_mazo: 'paranoia', p_texto: t }));
  await db.sql('delete from public.mdu_rondas where sala_id=$1', [j.sala]); await db.sql('select private.mdu_nueva_ronda($1,8,8)', [j.sala]);
  const ven = await Promise.all(j.gente.map(async p => [(await p.estado()).ronda, p]));
  for (const [r, p] of ven) assert.equal(r.propia, r.quien === p.jugador ? t : null);
  const quien = ven.find(([r, p]) => r.quien === p.jugador)[1], r = ven[0][0];
  await bien(quien.llamar('ronda', { p_sala: j.sala, p_ronda: r.num, p_fase: 'preparar', p_accion: 'otra', p_valor: null }));
  const otra = (await quien.estado()).ronda; assert.equal(otra.propia, null); assert.ok(otra.carta);
});

test('Pregunta o reto: la del grupo sale sobre la carta y vale lo mismo', async () => {
  const j = await noche('verdad'), [a] = j.gente;
  for (let i = 0; i < 6; i++) await bien(a.llamar('propia', { p_sala: j.sala, p_mazo: 'reto', p_texto: `Baila como Beto durante ${10 + i} segundos.` }));
  const turno = async () => { const e = await a.estado(); return j.gente.find(p => p.jugador === e.sala.turno); };
  let p = await turno(); await bien(p.llamar('turno', { p_sala: j.sala, p_accion: 'pregunta' }));
  let g = (await a.estado()).jugadas.find(x => x.estado === 'aceptada'); assert.equal(g.propia, null, 'de preguntas no han escrito'); await bien(p.llamar('turno', { p_sala: j.sala, p_accion: 'paso' }));
  p = await turno(); await bien(p.llamar('turno', { p_sala: j.sala, p_accion: 'reto' }));
  g = (await a.estado()).jugadas.find(x => x.estado === 'aceptada'); assert.match(g.propia, /^Baila como Beto/); assert.ok(g.carta);
  await bien(p.llamar('turno', { p_sala: j.sala, p_accion: 'listo' })); assert.equal((await p.estado()).yo.puntos, 2);
});

test('preguntas del grupo: qué se acepta, cuántas caben y borrar solo las propias', async () => {
  const j = await noche(), [a, b] = j.gente, pon = (t, mazo = 'nunca', p = a) => p.llamar('propia', { p_sala: j.sala, p_mazo: mazo, p_texto: t });
  await codigo(pon('corta'), 'pregunta_corta'); await codigo(pon('   1234567890   '), 'pregunta_corta'); await codigo(pon(null), 'pregunta_corta');
  await codigo(pon('Algo bien escrito', 'ardientes'), 'datos_invalidos'); await codigo(pon('Algo bien escrito', null), 'datos_invalidos');
  const r = await bien(pon('  Yo nunca\n he   dicho  eso ‮ ' + 'x'.repeat(300))); assert.equal(r.mias[0].texto.length, 140); assert.ok(r.mias[0].texto.startsWith('Yo nunca he dicho eso'));
  await bien(pon(ESCRITAS[0])); await codigo(pon(ESCRITAS[0].toUpperCase()), 'pregunta_repetida'); await bien(pon(ESCRITAS[0], 'nunca', b));
  const id = (await a.llamar('propias', { p_sala: j.sala })).mias[0].id;
  assert.equal((await bien(b.llamar('propia_borrar', { p_sala: j.sala, p_id: id }))).grupo, 3, 'nadie borra las de otra persona');
  assert.equal((await bien(a.llamar('propia_borrar', { p_sala: j.sala, p_id: id }))).grupo, 2);
  await db.sql(`insert into public.mdu_propias(user_id,modo,mazo,texto) select $1,'amigos','nunca','Yo nunca he contado '||x from generate_series(1,79) x`, [a.id]);
  await codigo(pon('Yo nunca he escrito tantas.'), 'muchas_preguntas');
  const p = await noche('nunca', { modo: 'pareja', nombres: ['Lupe', 'Ana'] }); await codigo(p.gente[0].llamar('propia', { p_sala: p.sala, p_mazo: 'probable', p_texto: '¿Quién es más probable que ronque?' }), 'datos_invalidos');
});

test('las preguntas se van con la cuenta al usar el pase', async () => {
  const j = await noche(), [a] = j.gente, nueva = await db.persona(); await bien(a.llamar('propia', { p_sala: j.sala, p_mazo: 'nunca', p_texto: ESCRITAS[0] }));
  const { pase } = await bien(a.llamar('pase_crear')); await bien(nueva.llamar('pase_usar', { p_pase: pase }));
  assert.equal((await bien(nueva.llamar('propias', { p_sala: j.sala }))).mias.length, 1);
});

test('nadie lee ni escribe las tablas nuevas directo', async () => {
  const c = await db.pool.connect();
  try { for (const t of ['mdu_noches', 'mdu_propias']) for (const rol of ['anon', 'authenticated']) { await c.query('begin'); await c.query(`set local role ${rol}`); await assert.rejects(c.query(`select * from public.${t}`), /permission denied/); await c.query('rollback'); } }
  finally { c.release(); }
  await assert.rejects(db.llamarComo('anon', null, 'mdu_propias', { p_sala: null }), /permission denied/);
});

test('alcanzan para muchas partidas seguidas sin repetir', () => {
  const hay = (mazo, modo) => MAZOS.filter(c => c.mazo === mazo && !c.picante && ['todos', modo].includes(c.modo ?? 'todos')).length;
  for (const [mazo, modo, por, partidas] of [['nunca', 'amigos', 15, 8], ['nunca', 'pareja', 15, 7], ['probable', 'amigos', 12, 10], ['paranoia', 'amigos', 8, 12], ['fondo', 'amigos', 12, 8], ['piensen', 'amigos', 8, 11], ['frase', 'amigos', 8, 11], ['tres', 'amigos', 8, 12], ['telepatia', 'pareja', 10, 6], ['basta', 'amigos', 5, 4]])
    assert.ok(hay(mazo, modo) >= por * partidas, `${mazo} con ${modo}: ${hay(mazo, modo)}`);
});
