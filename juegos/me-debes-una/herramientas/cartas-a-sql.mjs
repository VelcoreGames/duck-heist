// Copia el catálogo de src/cartas.json al bloque de cartas de la migración.
// Uso: node juegos/me-debes-una/herramientas/cartas-a-sql.mjs [archivo.sql]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ruta = u => fileURLToPath(new URL(u, import.meta.url));
const archivo = process.argv[2] || ruta('../../../supabase/migrations/20261228_me_debes_una_modos.sql');
const cartas = JSON.parse(readFileSync(ruta('../src/cartas.json'), 'utf8'));
const t = v => `'${String(v).replaceAll("'", "''")}'`;
const bloque = [
  '-- cartas:inicio',
  'insert into public.mdu_cartas(num,familia,modo,picante,noche,nombre,mazo) values',
  cartas.map(c => `  (${c.num},${t(c.familia)},${t(c.modo)},${c.picante},${c.noche},${t(c.nombre)},${t(c.mazo)})`).join(',\n'),
  'on conflict (num) do update set familia=excluded.familia,modo=excluded.modo,picante=excluded.picante,noche=excluded.noche,nombre=excluded.nombre,mazo=excluded.mazo,activa=true;',
  `update public.mdu_cartas set activa=false where num not in (${cartas.map(c => c.num).join(',')});`,
  '-- cartas:fin',
].join('\n');
const sql = readFileSync(archivo, 'utf8');
const nuevo = sql.replace(/--CARTAS--|-- cartas:inicio[\s\S]*?-- cartas:fin/, () => bloque);
if (!nuevo.includes('-- cartas:inicio')) throw new Error('No encontré el bloque de cartas en ' + archivo);
writeFileSync(archivo, nuevo);
console.log(`${cartas.length} cartas en ${archivo}`);
