// Puro cuento, Sintonía, Palabra prohibida, Mímica, La bomba y Última carta.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levantarBase, partida } from './base.mjs';

const MAZOS = JSON.parse(readFileSync(new URL('../src/mazos.json', import.meta.url), 'utf8'));
const de = Object.fromEntries(MAZOS.map(c => [c.num, c]));
const CARTAS = Object.fromEntries(JSON.parse(readFileSync(new URL('../src/cartas.json', import.meta.url), 'utf8')).map(c => [c.num, c]));
let db;
before(async () => { db = await levantarBase(); });
after(async () => { await db?.parar(); });

const DOS = ['Lupe', 'Ana'], TRES = [...DOS, 'Beto'], CUATRO = [...TRES, 'Caro'];
const codigo = async (promesa, c) => assert.equal((await promesa).code, c);
const bien = async promesa => assert.deepEqual(await promesa, { ok: true });

async function jugar(tipo, { nombres = CUATRO, modo = 'amigos', ...o } = {}) {
  const j = await partida(db, { tipo, nombres, modo, ...o });
  j.r = async () => (await db.sql('select * from public.mdu_rondas where sala_id=$1 order by num desc limit 1', [j.sala]))[0];
  j.ve = async p => (await p.estado()).ronda;
  j.hacer = async (p, accion, valor = null, visto) => { const r = visto ?? await j.r(); return p.llamar('ronda', { p_sala: j.sala, p_ronda: r.num, p_fase: r.fase, p_accion: accion, p_valor: valor }); };
  j.ok = async (...a) => assert.deepEqual(await j.hacer(...a), { ok: true });
  j.siguiente = () => j.ok(j.gente[0], 'siguiente');
  j.pasa = cuanto => db.sql(`update public.mdu_rondas set desde=desde-$2::interval where sala_id=$1`, [j.sala, cuanto]);
  j.quien = async () => { const r = await j.r(); return j.gente.find(p => p.jugador === r.quien); };
  return j;
}

// ---------------------------------------------------------------- rondas

test('los cinco por rondas se juegan desde dos, también en pareja, y cada quien prepara las mismas veces', async () => {
  for (const [tipo, conDos, conTres] of [['cuento', 6, 6], ['sintonia', 8, 9], ['prohibida', 6, 6], ['mimica', 6, 6], ['bomba', 8, 9]]) {
    const p = await jugar(tipo, { modo: 'pareja', nombres: DOS }), t = await jugar(tipo, { nombres: TRES });
    const r = await p.r();
    assert.equal(r.de, conDos, tipo); assert.equal((await t.r()).de, conTres, tipo); assert.equal(r.fase, 'preparar'); assert.equal(r.quien, p.gente[0].jugador);
    assert.equal(de[r.carta].mazo, tipo); assert.equal((await p.gente[0].estado()).mano.length, 0);
    const v = await p.ve(p.gente[1]); assert.deepEqual(v.faltan, [p.gente[0].jugador]);
    await codigo(p.hacer(p.gente[1], 'responder', 'ya'), 'datos_invalidos'); await codigo(p.hacer(p.gente[1], 'responder', 'si'), 'datos_invalidos');
  }
});

test('puro cuento: nadie sabe si es verdad, y suma quien le atina o quien engaña', async () => {
  const j = await jugar('cuento'); const [a, b, c, d] = j.gente;
  await codigo(j.hacer(a, 'responder', 'ya'), 'datos_invalidos');
  await j.ok(a, 'responder', 'no'); // va a ser puro cuento
  let r = await j.r(); assert.equal(r.fase, 'responder');
  const v = await j.ve(b); assert.equal(v.pista, null); assert.deepEqual(v.respuestas, []); assert.deepEqual(new Set(v.faltan), new Set([b.jugador, c.jugador, d.jugador]));
  assert.equal((await j.ve(a)).pista, 'no', 'quien cuenta sí ve lo que escogió');
  await codigo(j.hacer(a, 'responder', 'si'), 'datos_invalidos'); await codigo(j.hacer(b, 'responder', 'quizá'), 'datos_invalidos');
  await j.ok(b, 'responder', 'si'); await j.ok(c, 'responder', 'no'); await j.ok(d, 'responder', 'si');
  r = await j.r(); assert.equal(r.fase, 'resultado'); assert.deepEqual(r.puntos, { [a.jugador]: 2, [c.jugador]: 1 });
  assert.equal((await j.ve(b)).pista, 'no');
  assert.deepEqual(await j.puntos(), { Lupe: 2, Ana: 0, Beto: 1, Caro: 0 });
  await j.siguiente(); assert.equal(await j.quien(), b);
  await j.ok(b, 'responder', 'si'); for (const p of [a, c, d]) await j.ok(p, 'responder', 'si');
  assert.deepEqual(await j.puntos(), { Lupe: 3, Ana: 0, Beto: 2, Caro: 1 }, 'si todos le creen a una verdad, quien contó no gana');
});

test('sintonía: el número es secreto, la pista la ven todos y más cerca vale más', async () => {
  const j = await jugar('sintonia'); const [a, b, c, d] = j.gente;
  await db.sql('update public.mdu_rondas set dato=60 where sala_id=$1', [j.sala]);
  assert.equal((await j.ve(a)).dato, 60); assert.equal((await j.ve(b)).dato, null);
  await codigo(j.hacer(a, 'responder', '   '), 'datos_invalidos'); await codigo(j.hacer(a, 'responder', null), 'datos_invalidos');
  await j.ok(a, 'responder', `  café \n de   ayer ${'x'.repeat(60)}`);
  let v = await j.ve(b); assert.equal(v.fase, 'responder'); assert.match(v.pista, /^café de ayer x+$/); assert.equal(v.pista.length, 40); assert.equal(v.dato, null);
  for (const mal of ['-1', '101', '5.5', '07', '', null, 'si']) await codigo(j.hacer(b, 'responder', mal), 'datos_invalidos');
  await codigo(j.hacer(a, 'responder', '60'), 'datos_invalidos');
  await j.ok(b, 'responder', '72'); await j.ok(c, 'responder', '40'); await j.ok(d, 'responder', '100');
  v = await j.ve(d); assert.equal(v.fase, 'resultado'); assert.equal(v.dato, 60); assert.equal(v.respuestas.filter(x => x.fase === 'responder').length, 3);
  assert.deepEqual(v.puntos, { [a.jugador]: 2, [b.jugador]: 2, [c.jugador]: 1 });
  await j.siguiente(); await db.sql('update public.mdu_rondas set dato=60 where sala_id=$1', [j.sala]);
  await j.ok(b, 'responder', 'ñ'); await j.ok(a, 'responder', '65'); await j.ok(c, 'responder', '0'); await j.ok(d, 'responder', '20');
  assert.deepEqual((await j.r()).puntos, { [a.jugador]: 3, [b.jugador]: 3 });
  await j.siguiente(); await db.sql('update public.mdu_rondas set dato=5 where sala_id=$1', [j.sala]);
  await j.ok(c, 'responder', 'nada'); for (const p of [a, b, d]) await j.ok(p, 'responder', '90');
  assert.deepEqual((await j.r()).puntos, {}, 'si nadie se acerca no hay puntos');
  for (let i = 0; i < 40; i++) { const [{ n }] = await db.sql(`select private.mdu_dato('sintonia') as n`); assert.ok(n >= 4 && n <= 96); }
});

test('otra: quien prepara puede cambiar de tema, nadie más, y nunca a media ronda', async () => {
  const j = await jugar('cuento', { nombres: TRES }); const [a, b] = j.gente;
  const r = await j.r(); await codigo(j.hacer(b, 'otra'), 'datos_invalidos'); await j.ok(a, 'otra');
  const s = await j.r(); assert.notEqual(s.carta, r.carta); assert.equal(s.num, r.num); assert.equal(de[s.carta].mazo, 'cuento');
  await j.ok(a, 'responder', 'si'); await codigo(j.hacer(a, 'otra'), 'datos_invalidos');
  const p = await jugar('prohibida', { nombres: TRES }); await codigo(p.hacer(p.gente[0], 'otra'), 'datos_invalidos');
});

test('palabra prohibida y mímica: las palabras solo le llegan a quien le toca, y cada una vale para los dos', async () => {
  for (const tipo of ['prohibida', 'mimica']) {
    const j = await jugar(tipo); const [a, b, c, d] = j.gente;
    const antes = await j.r(); assert.equal(antes.cartas.length, 30); assert.equal(new Set(antes.cartas).size, 30); assert.ok(antes.cartas.every(n => de[n].mazo === tipo));
    for (const p of j.gente) { const v = await j.ve(p); assert.equal(v.cartas, null); assert.equal(v.carta, null); assert.equal(v.grupo, null); }
    await codigo(j.hacer(a, 'responder', 'si'), 'datos_invalidos'); await j.ok(a, 'responder', 'ya');
    let r = await j.r(); assert.equal(r.fase, 'jugar');
    assert.deepEqual((await j.ve(a)).cartas, r.cartas); const v = await j.ve(b); assert.equal(v.cartas, null); assert.equal(v.carta, null); assert.ok(v.desde);
    for (const mal of [a.jugador, 'ana', `${b.jugador},nadie`, Array(31).fill('').join(','), null, 'ya']) await codigo(j.hacer(a, 'responder', mal), 'datos_invalidos');
    await codigo(j.hacer(b, 'responder', b.jugador), 'datos_invalidos');
    await j.ok(a, 'responder', [b.jugador, '', c.jugador, b.jugador, ''].join(','));
    r = await j.r(); assert.equal(r.fase, 'resultado'); assert.deepEqual(r.puntos, { [a.jugador]: 3, [b.jugador]: 2, [c.jugador]: 1 });
    assert.deepEqual(r.cartas, antes.cartas.slice(0, 5), 'quedan solo las que se vieron'); assert.deepEqual((await j.ve(d)).cartas, r.cartas);
    await j.siguiente(); assert.equal(await j.quien(), b); await j.ok(b, 'responder', 'ya'); await j.ok(b, 'responder', '');
    r = await j.r(); assert.equal(r.fase, 'resultado'); assert.deepEqual(r.puntos, {}); assert.equal(r.cartas.length, 1);
    // Lo que ya se vio no vuelve a salir mientras quede algo nuevo.
    await j.siguiente(); const vistas = [...antes.cartas.slice(0, 5), ...r.cartas]; assert.ok((await j.r()).cartas.every(n => !vistas.includes(n)));
  }
});

test('la bomba: solo su celular sabe cuánto dura y todos ganan menos a quien le explotó', async () => {
  const j = await jugar('bomba'); const [a, b, c, d] = j.gente;
  let r = await j.r(); assert.ok(r.dato >= 20 && r.dato <= 50); assert.equal((await j.ve(a)).dato, r.dato); assert.equal((await j.ve(b)).dato, null); assert.equal((await j.ve(b)).carta, r.carta);
  await j.ok(a, 'responder', 'ya'); assert.equal((await j.ve(b)).fase, 'jugar'); assert.equal((await j.ve(b)).dato, null);
  await codigo(j.hacer(a, 'responder', 'ya'), 'datos_invalidos'); await codigo(j.hacer(b, 'responder', a.jugador), 'datos_invalidos');
  await j.ok(a, 'responder', c.jugador); r = await j.r();
  assert.deepEqual(r.puntos, { [a.jugador]: 1, [b.jugador]: 1, [d.jugador]: 1 });
  await j.siguiente(); await j.ok(b, 'responder', 'ya'); await j.ok(b, 'responder', b.jugador);
  assert.deepEqual(await j.puntos(), { Lupe: 2, Ana: 1, Beto: 1, Caro: 2 });
});

test('si quien prepara se tarda o se va, los demás siguen con otra persona', async () => {
  for (const tipo of ['cuento', 'sintonia', 'prohibida', 'mimica', 'bomba']) {
    const j = await jugar(tipo); const [, b, c, d] = j.gente;
    await codigo(j.hacer(b, 'seguir'), 'aun_no'); await j.pasa('91 seconds');
    await j.ok(b, 'seguir'); assert.equal(await j.quien(), b, tipo); assert.equal((await j.r()).va, 1); assert.equal((await j.r()).fase, 'preparar');
    if (tipo !== 'cuento' && tipo !== 'sintonia') {
      await j.ok(b, 'responder', 'ya'); await j.pasa('60 seconds'); await codigo(j.hacer(c, 'seguir'), 'aun_no'); await j.pasa('31 seconds');
      const visto = await j.r(); await j.ok(c, 'seguir'); assert.equal(await j.quien(), c, tipo);
      await codigo(j.hacer(b, 'responder', '', visto), 'ronda_cerrada');
    } else {
      await j.ok(b, 'responder', tipo === 'cuento' ? 'si' : 'algo'); await j.ok(d, 'responder', tipo === 'cuento' ? 'si' : '50');
      await c.llamar('salir', { p_sala: j.sala }); assert.equal((await j.r()).fase, 'resultado', 'ya no se espera a quien se fue');
    }
    if ((await j.r()).fase === 'resultado') await j.ok(b, 'siguiente');
    // Se va justo quien tenía que preparar: le toca a alguien más.
    const w = await j.quien(); await w.llamar('salir', { p_sala: j.sala }); const r = await j.r(); assert.equal(r.fase, 'preparar'); assert.notEqual(r.quien, w.jugador); assert.ok(!r.van.includes(w.jugador));
  }
});

test('en pareja salen cartas de pareja, y las picantes solo si los dos aceptan', async () => {
  for (const tipo of ['bomba', 'cuento', 'sintonia']) {
    const ver = async o => { const j = await jugar(tipo, o), v = []; for (let i = 0; i < (o.picantes ? 210 : 70); i++) { v.push(de[(await j.r()).carta]); await db.sql('select private.mdu_nueva_ronda($1,1)', [j.sala]); } return v; };
    const amigos = await ver({ nombres: TRES }), pareja = await ver({ nombres: DOS, modo: 'pareja' }), picante = await ver({ nombres: DOS, modo: 'pareja', picantes: true });
    assert.ok(!amigos.some(c => c.modo === 'pareja' || c.picante)); assert.ok(pareja.some(c => c.modo === 'pareja')); assert.ok(!pareja.some(c => c.picante)); assert.ok(picante.some(c => c.picante));
  }
});

test('se cambia entre los modos nuevos y los de antes sin perder los puntos', async () => {
  const j = await jugar('bomba', { nombres: TRES }); const [a, b] = j.gente;
  await j.ok(a, 'responder', 'ya'); await j.ok(a, 'responder', b.jugador);
  for (const tipo of ['ultima', 'nunca', 'mimica', 'ultima', 'verdad', 'cuento']) {
    await bien(b.llamar('cambiar', { p_sala: j.sala, p_tipo: tipo, p_estado: 'jugando' }));
    const e = await a.estado(); assert.equal(e.sala.tipo, tipo); assert.equal(e.ronda?.juego ?? null, ['ultima', 'verdad'].includes(tipo) ? null : tipo); assert.equal(!!e.ultima, tipo === 'ultima');
    assert.equal((await db.sql('select count(*)::int as n from public.mdu_naipes where jugador_id=$1', [a.jugador]))[0].n, tipo === 'ultima' ? 1 : 0);
  }
  assert.deepEqual(await j.puntos(), { Lupe: 1, Ana: 0, Beto: 1 });
});

// ---------------------------------------------------------------- Última carta

const color = n => (n < 96 ? Math.floor(n / 24) : null), valor = n => (n < 96 ? Math.floor((n % 24) / 2) + 1 : n < 100 ? 13 : 14);
const naipe = (c, v, copia = 0) => c * 24 + (v - 1) * 2 + copia;
/** Partida con las manos puestas a modo: `pon({ manos, arriba })`. */
async function ultima(o = {}) {
  const j = await jugar('ultima', o);
  j.u = async () => (await db.sql('select * from public.mdu_ultimas where sala_id=$1', [j.sala]))[0];
  j.cartas = async p => (await db.sql('select cartas from public.mdu_naipes where jugador_id=$1', [p.jugador]))[0]?.cartas;
  j.ve = async p => (await p.estado()).ultima;
  j.haz = async (p, accion, m = {}) => p.llamar('ultima', { p_sala: j.sala, p_paso: m.paso ?? (await j.u()).paso, p_accion: accion, p_naipe: m.naipe ?? null, p_color: m.color ?? null, p_para: m.para?.jugador ?? null });
  j.bien = async (...a) => assert.deepEqual(await j.haz(...a), { ok: true });
  j.pon = async ({ manos, arriba, turno = 0, monton }) => {
    const usadas = new Set([arriba, ...manos.flat()]), resto = [...Array(104).keys()].filter(n => !usadas.has(n));
    for (const [i, m] of manos.entries()) await db.sql('update public.mdu_naipes set cartas=$2 where jugador_id=$1', [j.gente[i].jugador, m]);
    await db.sql('update public.mdu_ultimas set monton=$2,mesa=$3,color=$4,turno=$5,sentido=1,robada=null,callado=null where sala_id=$1', [j.sala, monton ?? resto, [arriba], color(arriba), j.gente[turno].jugador]);
  };
  j.toca = async () => { const u = await j.u(); return j.gente.find(p => p.jugador === u.turno); };
  j.espera = cuanto => db.sql('update public.mdu_ultimas set desde=desde-$2::interval where sala_id=$1', [j.sala, cuanto]);
  return j;
}

test('última carta: siete a cada quien, las cartas de otros no se ven y las cuentas dan 104', async () => {
  for (const n of [2, 4, 10]) {
    const nombres = [...Array(n)].map((_, i) => `Jugador ${i}`), j = await ultima({ nombres }), u = await j.u();
    const manos = []; for (const p of j.gente) manos.push(await j.cartas(p));
    assert.ok(manos.every(m => m.length === 7)); assert.ok(valor(u.mesa[0]) <= 9); assert.equal(u.color, color(u.mesa[0]));
    assert.deepEqual([...u.monton, ...u.mesa, ...manos.flat()].sort((a, b) => a - b), [...Array(104).keys()]);
    const v = await j.ve(j.gente[0]); assert.deepEqual(v.mias, manos[0]); assert.equal(v.monton, 104 - 1 - 7 * n); assert.deepEqual(v.cuantas, Object.fromEntries(j.gente.map(p => [p.jugador, 7])));
    assert.ok(!('manos' in v)); assert.equal(v.mano, 1); assert.equal(v.de, 3);
  }
});

test('última carta: se juega del mismo color o número, y solo en tu turno', async () => {
  const j = await ultima({ nombres: TRES }); const [a, b, c] = j.gente;
  await j.pon({ arriba: naipe(0, 5), manos: [[naipe(1, 5), naipe(0, 7), naipe(2, 8), naipe(3, 1)], [naipe(1, 2), naipe(2, 2), naipe(2, 3)], [naipe(2, 9), naipe(3, 9)]] });
  await codigo(j.haz(b, 'jugar', { naipe: naipe(1, 2) }), 'no_es_tu_turno'); await codigo(j.haz(a, 'jugar', { naipe: naipe(2, 8) }), 'no_se_puede');
  await codigo(j.haz(a, 'jugar', { naipe: naipe(2, 2) }), 'carta_no_es_tuya'); await codigo(j.haz(a, 'jugar', { naipe: 90000 }), 'carta_no_es_tuya'); await codigo(j.haz(a, 'jugar'), 'carta_no_es_tuya'); await codigo(j.haz(a, 'pasar'), 'toma_primero'); await codigo(j.haz(a, 'volar'), 'datos_invalidos');
  await j.bien(a, 'jugar', { naipe: naipe(1, 5) }); let u = await j.u(); assert.equal(u.color, 1); assert.equal(u.turno, b.jugador); assert.equal((await j.cartas(a)).length, 3);
  assert.deepEqual(u.ultimo, { quien: a.jugador, que: 'jugo', naipe: naipe(1, 5), color: 1, a: null, n: 0 });
  await j.bien(b, 'jugar', { naipe: naipe(1, 2) }); assert.equal(await j.toca(), c);
  await codigo(j.haz(c, 'jugar', { naipe: naipe(2, 9) }), 'no_se_puede');
});

test('última carta: salta, reversa y toma dos, con tres y con dos personas', async () => {
  const j = await ultima({ nombres: TRES }); const [a, b, c] = j.gente, extra = [naipe(3, 1), naipe(3, 2), naipe(3, 3)];
  const arma = m => j.pon({ arriba: naipe(0, 5), manos: [[m, ...extra], [naipe(0, 1), naipe(2, 2), naipe(2, 3)], [naipe(0, 2), naipe(2, 4), naipe(2, 5)]] });
  await arma(naipe(0, 10)); await j.bien(a, 'jugar', { naipe: naipe(0, 10) }); assert.equal(await j.toca(), c); assert.equal((await j.u()).ultimo.a, b.jugador);
  await arma(naipe(0, 11)); await j.bien(a, 'jugar', { naipe: naipe(0, 11) }); assert.equal(await j.toca(), c); await j.bien(c, 'jugar', { naipe: naipe(0, 2) }); assert.equal(await j.toca(), b, 'sigue al revés');
  await arma(naipe(0, 12)); await j.bien(a, 'jugar', { naipe: naipe(0, 12) }); assert.equal(await j.toca(), c); assert.equal((await j.cartas(b)).length, 5); assert.deepEqual((await j.u()).ultimo, { quien: a.jugador, que: 'jugo', naipe: naipe(0, 12), color: 0, a: b.jugador, n: 2 });
  const p = await ultima({ nombres: DOS, modo: 'pareja' }); const [x, y] = p.gente;
  for (const v of [10, 11, 12]) { await p.pon({ arriba: naipe(0, 5), manos: [[naipe(0, v), ...extra], [naipe(1, 1), naipe(1, 2)]] }); await p.bien(x, 'jugar', { naipe: naipe(0, v) }); assert.equal(await p.toca(), x, `con dos, el ${v} te regresa el turno`); assert.equal((await p.cartas(y)).length, v === 12 ? 4 : 2); }
});

test('última carta: los comodines piden color, y Me debes una le da tres a quien escojas', async () => {
  const j = await ultima({ nombres: TRES }); const [a, b, c] = j.gente;
  await j.pon({ arriba: naipe(0, 5), manos: [[96, 100, naipe(3, 1), naipe(3, 2)], [naipe(2, 1), naipe(2, 2), naipe(2, 3)], [naipe(1, 1), naipe(1, 2)]] });
  await codigo(j.haz(a, 'jugar', { naipe: 96 }), 'falta_color'); await codigo(j.haz(a, 'jugar', { naipe: 96, color: 4 }), 'falta_color');
  await j.bien(a, 'jugar', { naipe: 96, color: 2 }); assert.equal((await j.u()).color, 2); await j.bien(b, 'jugar', { naipe: naipe(2, 1) }); await j.bien(c, 'jugar', { naipe: naipe(1, 1) });
  await codigo(j.haz(a, 'jugar', { naipe: 100, color: 1 }), 'persona_invalida'); await codigo(j.haz(a, 'jugar', { naipe: 100, color: 1, para: a }), 'persona_invalida');
  await j.bien(a, 'jugar', { naipe: 100, color: 3, para: c }); assert.equal((await j.cartas(c)).length, 4); assert.equal(await j.toca(), b, 'no quita el turno');
});

test('última carta: tomar da una; si sirve se decide, si no pasa solo', async () => {
  const j = await ultima({ nombres: TRES }); const [a, b, c] = j.gente, base = { arriba: naipe(0, 5), manos: [[naipe(1, 1), naipe(1, 2)], [naipe(1, 3), naipe(1, 4)], [naipe(2, 3), naipe(2, 4)]] };
  await j.pon({ ...base, monton: [naipe(2, 7), naipe(0, 9), naipe(3, 3)] });
  await j.bien(a, 'tomar'); assert.equal(await j.toca(), b); assert.equal((await j.cartas(a)).length, 3); assert.equal((await j.u()).ultimo.que, 'paso');
  await j.bien(b, 'tomar'); assert.equal(await j.toca(), b); let v = await j.ve(b); assert.equal(v.robada, naipe(0, 9)); assert.equal(v.tomo, true); v = await j.ve(a); assert.equal(v.robada, null); assert.equal(v.tomo, true);
  await codigo(j.haz(b, 'tomar'), 'ya_tomaste'); await codigo(j.haz(b, 'jugar', { naipe: naipe(1, 3) }), 'carta_no_es_tuya');
  await j.bien(b, 'jugar', { naipe: naipe(0, 9) }); assert.equal(await j.toca(), c);
  await j.pon({ ...base, monton: [naipe(0, 9)] }); await j.bien(a, 'tomar'); await j.bien(a, 'pasar'); assert.equal(await j.toca(), b); assert.equal((await j.cartas(a)).length, 3);
  // Montón vacío: se baraja lo jugado; y si de plano no hay, nada más pasa.
  await db.sql('update public.mdu_ultimas set mesa=$2 where sala_id=$1', [j.sala, [naipe(3, 8), naipe(3, 9), naipe(0, 5)]]); await j.bien(b, 'tomar'); assert.equal((await j.cartas(b)).length, 3); let u = await j.u(); assert.deepEqual(u.mesa, [naipe(0, 5)]); assert.equal(u.monton.length, 1);
  await db.sql(`update public.mdu_ultimas set monton='{}' where sala_id=$1`, [j.sala]); await j.bien(c, 'tomar'); assert.equal((await j.cartas(c)).length, 2); assert.equal(await j.toca(), a);
});

test('última carta: hay que cantarla; si te cachan tomas dos', async () => {
  const j = await ultima({ nombres: TRES }); const [a, b, c] = j.gente;
  const arma = () => j.pon({ arriba: naipe(0, 5), manos: [[naipe(0, 1), naipe(1, 1)], [naipe(0, 3), naipe(1, 4), naipe(1, 6)], [naipe(0, 4), naipe(2, 4)]] });
  await arma(); await j.bien(a, 'jugar', { naipe: naipe(0, 1) }); assert.equal((await j.ve(b)).callado, a.jugador);
  await codigo(j.haz(c, 'cachar'), 'aun_no'); await j.bien(b, 'cantar'); assert.equal((await j.u()).callado, a.jugador, 'nadie canta por otra persona');
  await j.bien(a, 'cantar'); assert.equal((await j.u()).callado, null); await j.espera('4 seconds'); await j.bien(c, 'cachar'); assert.equal((await j.cartas(a)).length, 1, 'ya la había cantado');
  await arma(); await j.bien(a, 'jugar', { naipe: naipe(0, 1) }); await j.espera('4 seconds'); const { paso } = await j.u();
  await Promise.all([j.haz(b, 'cachar', { paso }), j.haz(c, 'cachar', { paso })]); assert.equal((await j.cartas(a)).length, 3, 'solo cuenta una vez'); assert.equal((await j.u()).ultimo.que, 'cacho'); assert.equal(await j.toca(), b);
  await arma(); await j.bien(a, 'jugar', { naipe: naipe(0, 1) }); await j.bien(b, 'jugar', { naipe: naipe(0, 3) }); assert.equal((await j.u()).callado, null, 'si el siguiente ya jugó, se salvó');
});

test('última carta: gana quien se queda sin cartas, y quien tiene más le debe un favor de los rápidos', async () => {
  const j = await ultima(); const [a, b, c, d] = j.gente;
  await j.pon({ arriba: naipe(0, 5), manos: [[naipe(0, 12)], [naipe(1, 1), naipe(1, 2)], [naipe(2, 1), naipe(2, 2), naipe(2, 3)], [...Array(6)].map((_, i) => naipe(3, i + 1))] });
  await j.bien(a, 'jugar', { naipe: naipe(0, 12) }); const u = await j.u();
  assert.equal(u.fase, 'resultado'); assert.equal(u.gano, a.jugador); assert.equal(u.debe, d.jugador); assert.equal(u.turno, null); assert.equal(u.callado, null);
  assert.deepEqual(u.quedan, { [a.jugador]: 0, [b.jugador]: 4, [c.jugador]: 3, [d.jugador]: 6 }, 'el toma dos sí cuenta'); assert.deepEqual(await j.puntos(), { Lupe: 3, Ana: 0, Beto: 1, Caro: 0 });
  const k = CARTAS[u.prenda]; assert.equal(k.mazo, 'rapida'); assert.notEqual(k.modo, 'pareja'); assert.ok(!k.picante); assert.notEqual(k.familia, 'verde'); assert.notEqual(k.familia, 'juntos');
  await codigo(j.haz(b, 'tomar'), 'mano_cerrada'); await codigo(j.haz(b, 'jugar', { naipe: naipe(1, 1) }), 'mano_cerrada');
  await Promise.all([j.haz(b, 'siguiente', { paso: u.paso }), j.haz(c, 'siguiente', { paso: u.paso })]); let v = await j.u(); assert.equal(v.mano, 2); assert.equal(v.turno, d.jugador, 'empieza quien debe'); assert.equal(v.prenda, null);
  for (const mano of [2, 3]) { await j.pon({ arriba: naipe(0, 5), manos: [[naipe(0, 1)], [naipe(1, 1)], [naipe(2, 1)], [naipe(3, 1)]] }); await j.bien(a, 'jugar', { naipe: naipe(0, 1) }); v = await j.u(); assert.equal(v.mano, mano); assert.equal(new Set(v.prendas).size, mano); await j.bien(b, 'siguiente'); }
  const e = await a.estado(); assert.equal(e.sala.estado, 'terminada'); assert.equal(e.ultima, null); assert.equal(e.yo.puntos, 9);
  await bien(a.llamar('cambiar', { p_sala: j.sala, p_tipo: 'ultima', p_estado: 'terminada' })); assert.equal((await j.u()).mano, 1); assert.deepEqual(await j.puntos(), { Lupe: 0, Ana: 0, Beto: 0, Caro: 0 });
  const p = await ultima({ nombres: DOS, modo: 'pareja' }); await p.pon({ arriba: naipe(0, 5), manos: [[naipe(0, 1)], [naipe(1, 1)]] }); await p.bien(p.gente[0], 'jugar', { naipe: naipe(0, 1) }); assert.deepEqual(await p.puntos(), { Lupe: 3, Ana: 0 }, 'entre dos no hay segundo lugar');
});

test('última carta: a quien se tarda se le salta, y quien llega tarde entra en la siguiente mano', async () => {
  const j = await ultima({ nombres: TRES }); const [a, b, c] = j.gente;
  await j.pon({ arriba: naipe(0, 5), manos: [[naipe(1, 1), naipe(1, 2)], [naipe(1, 3), naipe(1, 4)], [naipe(2, 3), naipe(2, 4)]] });
  await codigo(j.haz(b, 'saltar'), 'aun_no'); await j.espera('46 seconds'); await codigo(j.haz(a, 'saltar'), 'aun_no');
  const { paso } = await j.u(); await Promise.all([j.haz(b, 'saltar', { paso }), j.haz(c, 'saltar', { paso })]); assert.equal(await j.toca(), b); assert.equal((await j.cartas(a)).length, 3);
  assert.equal((await db.sql('select ausente from public.mdu_jugadores where id=$1', [a.jugador]))[0].ausente, true);
  await db.sql('update public.mdu_ultimas set turno=$2,desde=now()-interval \'11 seconds\' where sala_id=$1', [j.sala, a.jugador]); await j.bien(b, 'saltar'); assert.equal(await j.toca(), b, 'a quien ya se le saltó se le espera menos');
  await a.estado(); assert.equal((await db.sql('select ausente from public.mdu_jugadores where id=$1', [a.jugador]))[0].ausente, false);
  const d = await db.persona(); await d.llamar('unirse', { p_codigo: j.codigo, p_nombre: 'Tarde' }); const v = (await d.llamar('estado', { p_sala: j.sala, p_rev: null })).ultima;
  assert.equal(v.voy, false); assert.deepEqual(v.mias, []); await codigo(j.haz(d, 'tomar'), 'entras_luego');
  await j.pon({ arriba: naipe(0, 5), manos: [[naipe(0, 1)], [naipe(1, 3)], [naipe(2, 3)]] }); await j.bien(a, 'jugar', { naipe: naipe(0, 1) }); await j.bien(d, 'siguiente'); assert.equal((await j.u()).orden.length, 4);
});

test('última carta: si alguien se va, sus cartas regresan al montón y el turno sigue', async () => {
  const j = await ultima(); const [a, b, c, d] = j.gente, total = async () => { const u = await j.u(); let n = u.monton.length + u.mesa.length; for (const p of j.gente) n += (await j.cartas(p))?.length ?? 0; return n; };
  await db.sql('update public.mdu_ultimas set turno=$2,sentido=-1 where sala_id=$1', [j.sala, a.jugador]);
  await a.llamar('salir', { p_sala: j.sala }); assert.equal(await j.toca(), d); assert.equal(await total(), 104); assert.equal((await j.u()).orden.length, 3);
  await b.llamar('salir', { p_sala: j.sala }); assert.equal(await j.toca(), d); assert.equal(await total(), 104);
  await d.llamar('salir', { p_sala: j.sala }); assert.equal((await c.estado()).sala.estado, 'terminada');
});

test('última carta: mil jugadas al azar sin perder cartas ni trabarse', async () => {
  for (const nombres of [DOS, CUATRO, [...Array(10)].map((_, i) => `Jugador ${i}`)]) {
    const j = await ultima({ nombres }); let manos = 0;
    for (let i = 0; i < 330; i++) {
      const u = await j.u(); if (u.fase === 'resultado') { manos++; if (u.mano === 3) break; await j.bien(j.gente[0], 'siguiente'); continue; }
      const p = await j.toca(), v = await j.ve(p), arriba = v.mesa.at(-1), buenas = (v.robada !== null ? [v.robada] : v.mias).filter(n => n >= 96 || color(n) === v.color || valor(n) === valor(arriba));
      const n = buenas[Math.floor(Math.random() * buenas.length)];
      if (n === undefined) await j.bien(p, 'tomar'); else await j.bien(p, 'jugar', { naipe: n, color: Math.floor(Math.random() * 4), para: j.gente.find(x => x !== p) });
      if (i % 40 === 0) { const w = await j.u(); let t = w.monton.length + w.mesa.length; for (const x of j.gente) t += (await j.cartas(x)).length; assert.equal(t, 104); }
    }
    assert.ok(manos >= 1, `${nombres.length} personas: ${manos} manos`);
  }
});

test('las tablas nuevas están cerradas y la acción pide sesión', async () => {
  for (const t of ['mdu_ultimas', 'mdu_naipes']) {
    const [x] = await db.sql(`select relrowsecurity as r,has_table_privilege('authenticated','public.${t}','select') as a,has_table_privilege('anon','public.${t}','select') as b from pg_class where oid='public.${t}'::regclass`);
    assert.deepEqual(x, { r: true, a: false, b: false });
  }
  await assert.rejects(db.llamarComo('anon', null, 'mdu_ultima', { p_sala: '00000000-0000-0000-0000-000000000000', p_paso: 1, p_accion: 'tomar' }), /permission denied/);
  const j = await ultima({ nombres: DOS }); await codigo((await db.persona()).llamar('ultima', { p_sala: j.sala, p_paso: 1, p_accion: 'tomar' }), 'no_estas');
  await assert.rejects(j.gente[0].llamar('naipe_color', { p_naipe: 1 }), /does not exist/);
});
