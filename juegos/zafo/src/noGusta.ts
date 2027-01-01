// "Esta no me gustó": las preguntas que alguien ya no quiere ver. Se guardan en el celular, para jugar sin internet, y en la cuenta de quien la tocó, para que no salgan en sus salas.
import { codigoDe, haySesion, llamar } from './nube';

type De = 'tarjeta' | 'carta';
interface Guardado { tarjeta: number[]; carta: number[]; /** Lo que falta mandar, con lo último que dijo de cada una. */ falta: { de: De; num: number; si: boolean }[]; }
const CLAVE = 'mdu_no_gusta', nums = (l: unknown) => (Array.isArray(l) ? l.filter((n): n is number => Number.isInteger(n)) : []);
function leer(): Guardado {
  try { const g = JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<Guardado>; return { tarjeta: nums(g.tarjeta), carta: nums(g.carta), falta: Array.isArray(g.falta) ? g.falta : [] }; }
  catch { return { tarjeta: [], carta: [], falta: [] }; }
}
const guardar = (g: Guardado) => { try { localStorage.setItem(CLAVE, JSON.stringify(g)); } catch { /* modo privado */ } };

export const noGusta = (de: De, num: number) => leer()[de].includes(num);
export const lasQueNo = (de: De): ReadonlySet<number> => new Set(leer()[de]);
/** La apunta o la perdona. Si hay internet se manda luego luego; si no, cuando vuelva. */
export function apuntar(de: De, num: number, si: boolean) {
  const g = leer();
  guardar({ ...g, [de]: si ? [...new Set([...g[de], num])] : g[de].filter(n => n !== num), falta: [...g.falta.filter(f => f.de !== de || f.num !== num), { de, num, si }] });
  void mandarPendientes();
}

let mandando = false;
/** Manda lo que se haya quedado en el celular. No crea una cuenta nada más para esto. */
export async function mandarPendientes() {
  const van = leer().falta;
  if (mandando || !van.length || !haySesion()) return;
  mandando = true;
  let sirvio = true;
  try {
    for (const si of [true, false]) {
      const l = van.filter(f => f.si === si).slice(0, 300), de = (d: De) => l.filter(f => f.de === d).map(f => f.num);
      if (l.length) await llamar('no_me_gusta', { p_tarjetas: de('tarjeta'), p_cartas: de('carta'), p_si: si }, { crear: false });
    }
  } catch (e) { sirvio = codigoDe(e) === 'datos_invalidos'; }
  mandando = false;
  if (!sirvio) return;
  const g = leer(), ya = (f: Guardado['falta'][number]) => van.some(v => v.de === f.de && v.num === f.num && v.si === f.si);
  guardar({ ...g, falta: g.falta.filter(f => !ya(f)) });
  if (leer().falta.length) void mandarPendientes();
}
