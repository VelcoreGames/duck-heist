// Escribe el catálogo de cartas (src/cartas.json y src/mazos.json) en su propia migración, que se puede repetir sin tocar reglas ni partidas.
// Uso: node juegos/me-debes-una/herramientas/cartas-a-sql.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ruta = u => fileURLToPath(new URL(u, import.meta.url));
const archivo = ruta('../../../supabase/migrations/20270101_me_debes_una_cartas.sql');
const leer = u => JSON.parse(readFileSync(ruta(u), 'utf8'));
const t = v => (v === null ? 'null' : typeof v === 'string' ? `'${v.replaceAll("'", "''")}'` : String(v));
const bloque = (tabla, columnas, filas) => [
  `insert into public.${tabla}(${columnas.join(',')}) values`,
  filas.map(f => `  (${columnas.map(c => t(f[c])).join(',')})`).join(',\n'),
  `on conflict (num) do update set ${columnas.slice(1).map(c => `${c}=excluded.${c}`).join(',')},activa=true;`,
  `update public.${tabla} set activa=false where num not in (${filas.map(f => f.num).join(',')});`,
].join('\n');

const cartas = leer('../src/cartas.json');
const mazos = leer('../src/mazos.json').map(c => ({ modo: 'todos', picante: false, grupo: null, ...c }));
writeFileSync(archivo, `-- Me Debes Una: todas las cartas. Lo escribe juegos/me-debes-una/herramientas/cartas-a-sql.mjs; no se edita a mano.
-- Va después de 20261231_me_debes_una_rondas.sql. Se puede aplicar cuantas veces haga falta: no toca reglas ni partidas.
begin;

${bloque('mdu_cartas', ['num', 'familia', 'modo', 'picante', 'noche', 'nombre', 'mazo'], cartas)}

alter table public.mdu_tarjetas drop constraint if exists mdu_tarjetas_mazo_check, add constraint mdu_tarjetas_mazo_check
  check (mazo in (${[...new Set(mazos.map(c => c.mazo))].map(t).join(',')}));

${bloque('mdu_tarjetas', ['num', 'mazo', 'modo', 'picante', 'grupo', 'nombre'], mazos)}

commit;
`);
console.log(`${cartas.length} cartas y ${mazos.length} tarjetas en ${archivo}`);
