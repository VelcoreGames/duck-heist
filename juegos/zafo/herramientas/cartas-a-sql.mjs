// Escribe el catálogo de cartas (src/cartas.json y src/mazos.json) en su propia migración, que se puede repetir sin tocar reglas ni partidas.
// Uso: node juegos/zafo/herramientas/cartas-a-sql.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ruta = u => fileURLToPath(new URL(u, import.meta.url));
const archivo = ruta('../../../supabase/migrations/20270101_me_debes_una_cartas.sql');
const leer = u => JSON.parse(readFileSync(ruta(u), 'utf8'));
const t = v => (v === null ? 'null' : typeof v === 'string' ? `'${v.replaceAll("'", "''")}'` : String(v));
// Las de temporada entran apagadas: las prende y las apaga la base según la fecha (private.mdu_temporada_al_dia).
const bloque = (tabla, columnas, filas) => [
  `insert into public.${tabla}(${columnas.join(',')}) values`,
  filas.map(f => `  (${columnas.map(c => t(f[c])).join(',')})`).join(',\n'),
  `on conflict (num) do update set ${columnas.slice(1).map(c => `${c}=excluded.${c}`).join(',')},activa=excluded.temporada is null;`,
  `update public.${tabla} set activa=false where temporada is not null or num not in (${filas.map(f => f.num).join(',')});`,
].join('\n');

const cartas = leer('../src/cartas.json').map(c => ({ nivel: 1, temporada: null, grandes: false, ...c }));
const mazos = leer('../src/mazos.json').map(c => ({ modo: 'todos', picante: false, nivel: 1, grupo: null, temporada: null, grandes: false, ...c }));
writeFileSync(archivo, `-- Me Debes Una: todas las cartas. Lo escribe juegos/zafo/herramientas/cartas-a-sql.mjs; no se edita a mano.
-- Va después de 20261231_me_debes_una_rondas.sql. Se puede aplicar cuantas veces haga falta: no toca reglas ni partidas.
begin;

-- Qué tan subida de tono es: 1 coqueta, 2 caliente, 3 sin censura.
alter table public.mdu_cartas add column if not exists nivel smallint not null default 1 check (nivel between 1 and 3);
alter table public.mdu_tarjetas add column if not exists nivel smallint not null default 1 check (nivel between 1 and 3);
-- La que solo sale en sus fechas: anonuevo, amor, patrias, muertos o posadas. Las fechas están en private.mdu_temporada.
alter table public.mdu_cartas add column if not exists temporada text;
alter table public.mdu_tarjetas add column if not exists temporada text;
-- La que no sale en modo familiar: habla de alcohol, de ligue o es incómoda frente a niños y abuelos.
alter table public.mdu_cartas add column if not exists grandes boolean not null default false;
alter table public.mdu_tarjetas add column if not exists grandes boolean not null default false;

${bloque('mdu_cartas', ['num', 'familia', 'modo', 'picante', 'nivel', 'noche', 'nombre', 'mazo', 'temporada', 'grandes'], cartas)}

alter table public.mdu_tarjetas drop constraint if exists mdu_tarjetas_mazo_check, add constraint mdu_tarjetas_mazo_check
  check (mazo in (${[...new Set(mazos.map(c => c.mazo))].map(t).join(',')}));

${bloque('mdu_tarjetas', ['num', 'mazo', 'modo', 'picante', 'nivel', 'grupo', 'nombre', 'temporada', 'grandes'], mazos)}

commit;
`);
console.log(`${cartas.length} cartas y ${mazos.length} tarjetas en ${archivo}`);
