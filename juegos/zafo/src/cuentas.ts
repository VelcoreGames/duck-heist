// Cuántas partidas con un solo celular se empiezan, se acaban y se dejan: así se sabe qué juegos gustan. Sin nombres ni qué contestó nadie; las de las salas las cuenta la base.
import { codigoDe, haySesion, llamar } from './nube';
import type { DeUno } from './celular';
import type { Largo } from './tipos';

interface Cuenta { t: DeUno; l: Largo; q: 'empezo' | 'acabo' | 'dejo'; g: number; /** Por dónde iban cuando la dejaron, de 0 a 99. */ p: number; }
const CLAVE = 'mdu_cuentas', JUNTAS = 60, GUARDA = 240;
const leer = (): Cuenta[] => { try { const l = JSON.parse(localStorage.getItem(CLAVE) ?? '[]') as unknown; return Array.isArray(l) ? (l as Cuenta[]) : []; } catch { return []; } };
const guardar = (l: Cuenta[]) => { try { if (l.length) localStorage.setItem(CLAVE, JSON.stringify(l.slice(-GUARDA))); else localStorage.removeItem(CLAVE); } catch { /* modo privado */ } };

export function anotar(c: Cuenta) { guardar([...leer(), c]); void mandarCuentas(); }

let mandando = false;
/** Las manda cuando hay internet. No crea una cuenta nada más para esto: si nunca ha entrado a una sala, se quedan en el celular. */
export async function mandarCuentas() {
  if (mandando || !haySesion()) return;
  const van = leer().slice(0, JUNTAS);
  if (!van.length) return;
  mandando = true;
  let sirvio = true;
  try { await llamar('contar_cel', { p_lista: van }, { crear: false }); }
  catch (e) { sirvio = codigoDe(e) === 'datos_invalidos'; }
  mandando = false;
  if (!sirvio) return;
  guardar(leer().slice(van.length)); // las nuevas se apuntan al final
  if (leer().length) void mandarCuentas();
}
