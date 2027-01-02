// Levanta un Postgres temporal con las migraciones del sitio y permite actuar como varias personas.
import { execFileSync } from 'node:child_process';
import { chownSync, mkdtempSync, readFileSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const AQUI = dirname(fileURLToPath(import.meta.url));
const MIGRACIONES = join(AQUI, '../../../supabase/migrations');
// El orden real en que se aplicaron las de cuentas; luego las de este juego y las de amigos y marcas de Duck Heist.
export const ORDEN = [
  '20260922_velcore_games_accounts.sql',
  '20260922_harden_account_rpc_boundary.sql',
  '20260922_email_first_auth.sql',
  '20260922_explicit_deny_direct_auth_tables.sql',
  '20260922_remove_legacy_account_backend.sql',
  '20260922_username_login.sql',
  '20261226_me_debes_una.sql',
  '20261227_me_debes_una_borrar.sql',
  '20261227_me_debes_una_nombre_sala.sql',
  '20261228_me_debes_una_modos.sql',
  '20261231_me_debes_una_rondas.sql',
  '20270101_me_debes_una_cartas.sql',
  '20270102_me_debes_una_avisos.sql',
  '20270103_me_debes_una_mas_modos.sql',
  '20270104_me_debes_una_baraja.sql',
  '20270105_me_debes_una_diecisiete.sql',
  '20261231_amigos.sql',
  '20270105_marcas.sql',
  '20270106_me_debes_una_sin_fichas.sql',
  '20270107_me_debes_una_sin_fichas.sql',
  '20270108_me_debes_una_noche.sql',
  '20270109_me_debes_una_gente.sql',
  '20270110_me_debes_una_familia.sql',
  '20270111_me_debes_una_gustos.sql',
  '20270112_me_debes_una_rummy.sql',
  '20270113_me_debes_una_color.sql',
];

function binarios() {
  const raiz = '/usr/lib/postgresql';
  if (!existsSync(raiz)) return '';
  const v = readdirSync(raiz).sort((a, b) => Number(b) - Number(a))[0];
  return join(raiz, v, 'bin') + '/';
}

/** Uno que nadie esté usando, y abajo de los que el sistema reparte solo (desde el 32768). */
async function puertoLibre() {
  for (;;) {
    const p = 20000 + Math.floor(Math.random() * 12000);
    if (await new Promise(listo => { const s = createServer().once('error', () => listo(false)).listen(p, '127.0.0.1', () => s.close(() => listo(true))); })) return p;
  }
}

export async function levantarBase({ puerto = 0 } = {}) {
  const bin = binarios();
  const dir = mkdtempSync(join(process.env.MDU_TMP || tmpdir(), 'mdu-pg-'));
  const esRoot = process.getuid?.() === 0;
  // Postgres no corre como root: ahí se usa la cuenta "postgres" del sistema.
  if (esRoot) {
    const [uid, gid] = ['-u', '-g'].map(f => Number(execFileSync('id', [f, 'postgres']).toString()));
    chownSync(dir, uid, gid);
  }
  const correr = (cmd, args) => esRoot
    ? execFileSync('runuser', ['-u', 'postgres', '--', bin + cmd, ...args], { stdio: 'pipe', cwd: dir })
    : execFileSync(bin + cmd, args, { stdio: 'pipe', cwd: dir });
  const port = puerto || await puertoLibre();
  const datos = join(dir, 'datos');
  correr('initdb', ['-D', datos, '-U', 'raiz', '-A', 'trust', '-E', 'UTF8', '--locale=C.UTF-8']);
  correr('pg_ctl', ['-D', datos, '-w', '-l', join(dir, 'log'), '-o', `-p ${port} -k ${dir} -c listen_addresses=127.0.0.1 -c fsync=off -c max_connections=60 -c statement_timeout=20000`, 'start']);

  const raiz = new pg.Pool({ host: '127.0.0.1', port, user: 'raiz', database: 'postgres', max: 4 });
  const pool = new pg.Pool({ host: '127.0.0.1', port, user: 'dueno', database: 'postgres', max: 20 });
  raiz.on('error', () => {});
  pool.on('error', () => {});
  await raiz.query(readFileSync(join(AQUI, 'supabase-local.sql'), 'utf8'));
  for (const f of ORDEN) {
    try { await pool.query(readFileSync(join(MIGRACIONES, f), 'utf8')); }
    catch (e) { e.message = `${f}: ${e.message}`; await parar(); throw e; }
  }
  // Las pruebas no dependen de la fecha: las cartas de temporada están apagadas, y las prende quien las prueba.
  const { rows: [{ f }] } = await pool.query(`select pg_get_functiondef('private.mdu_temporada_al_dia(text)'::regprocedure) f`), fija = f.replace('DEFAULT private.mdu_temporada()', `DEFAULT ''::text`);
  if (fija === f) throw new Error('mdu_temporada_al_dia cambió: ajusta base.mjs');
  await pool.query(fija); await pool.query('select private.mdu_temporada_al_dia()');

  async function parar() {
    await pool.end().catch(() => {});
    await raiz.end().catch(() => {});
    try { correr('pg_ctl', ['-D', datos, '-m', 'immediate', 'stop']); } catch { /* ya estaba detenido */ }
    rmSync(dir, { recursive: true, force: true });
  }

  /** Igual que PostgREST: abre transacción, se pone el rol y los datos de la sesión, y llama la función. */
  async function llamarComo(rol, userId, fn, args = {}) {
    if (!/^[a-z_]+$/.test(fn)) throw new Error('función inválida');
    const c = await pool.connect();
    try {
      await c.query('begin');
      await c.query(`set local role ${rol}`);
      await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(userId ? { sub: userId, role: rol } : { role: rol })]);
      const claves = Object.keys(args);
      const lista = claves.map((k, i) => `${k.replace(/[^a-z0-9_]/g, '')} => $${i + 1}`).join(', ');
      // Las listas de números van como arreglo de la base; los objetos y las listas de objetos, como jsonb.
      const valores = claves.map(k => (args[k] !== null && typeof args[k] === 'object' && (!Array.isArray(args[k]) || args[k].some(x => x !== null && typeof x === 'object')) ? JSON.stringify(args[k]) : args[k]));
      const r = await c.query(`select public.${fn}(${lista}) as r`, valores);
      await c.query('commit');
      return r.rows[0].r;
    } catch (e) {
      await c.query('rollback').catch(() => {});
      throw e;
    } finally { c.release(); }
  }

  async function nuevaCuenta({ anonima = true, email = null } = {}) {
    const r = await raiz.query('insert into auth.users(is_anonymous,email,email_confirmed_at) values($1,$2,$3) returning id', [anonima, email, email ? new Date() : null]);
    return r.rows[0].id;
  }
  async function persona(opciones) {
    const id = await nuevaCuenta(opciones);
    return { id, llamar: (fn, args) => llamarComo('authenticated', id, 'mdu_' + fn, args) };
  }
  const sql = (texto, valores) => raiz.query(texto, valores).then(r => r.rows);

  return { sql, persona, nuevaCuenta, llamarComo, parar, port, pool };
}

/** Sala lista para jugar con n personas. Regresa a cada una con su nombre, su id de jugador y atajos. */
export async function partida(db, { modo = 'pareja', duracion = 'semana', nombres = ['Lupe', 'Ana'], picantes = false, tipo = 'clasico' } = {}) {
  const gente = [];
  let sala = null, codigo = null;
  for (const nombre of nombres) {
    const p = await db.persona();
    const r = gente.length
      ? await p.llamar('unirse', { p_codigo: codigo, p_nombre: nombre })
      : await p.llamar('crear_sala', { p_nombre: nombre, p_modo: modo, p_duracion: duracion, ...(tipo && { p_tipo: tipo }) });
    if (!r.ok) throw new Error(`${nombre}: ${r.code}`);
    sala = r.sala; codigo = r.codigo;
    p.nombre = nombre;
    p.estado = (rev = null) => p.llamar('estado', { p_sala: sala, p_rev: rev });
    gente.push(p);
  }
  if (picantes) for (const p of gente) await p.llamar('picantes', { p_sala: sala, p_acepto: true });
  const r = await gente[0].llamar('empezar', { p_sala: sala });
  if (!r.ok) throw new Error(`empezar: ${r.code}`);
  for (const p of gente) p.jugador = (await p.estado()).yo.id;
  /** Pone en la mano de alguien una carta concreta y regresa su id. */
  const dar = async (p, carta) => (await db.sql('insert into public.mdu_manos(sala_id,jugador_id,carta) values($1,$2,$3) returning id', [sala, p.jugador, carta]))[0].id;
  const lanzar = async (de, para, carta = 1, nota = '') => {
    const r = await de.llamar('lanzar', { p_sala: sala, p_mano: await dar(de, carta), p_para: para.jugador, p_nota: nota });
    if (!r.ok) throw new Error(`lanzar: ${r.code}`);
    return r.jugada;
  };
  const verde = async (p, jugada, carta, datos = {}) => p.llamar('responder', { p_jugada: jugada, p_accion: 'verde', p_mano: await dar(p, carta), p_datos: datos });
  const responder = (p, jugada, accion) => p.llamar('responder', { p_jugada: jugada, p_accion: accion, p_mano: null, p_datos: {} });
  const puntos = async () => Object.fromEntries((await db.sql('select nombre,puntos from public.mdu_jugadores where sala_id=$1 order by unido_en', [sala])).map(x => [x.nombre, x.puntos]));
  const jugada = async id => (await db.sql('select * from public.mdu_jugadas where id=$1', [id]))[0];
  const mano = async p => (await db.sql('select carta,solo_para from public.mdu_manos where jugador_id=$1 order by recibida_en,id', [p.jugador]));
  return { sala, codigo, gente, dar, lanzar, verde, responder, puntos, jugada, mano };
}
