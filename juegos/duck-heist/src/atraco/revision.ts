// Revisión del Atraco: armas, combinaciones, alerta, guardias, fuga, ropa, camino al jefe, salas, banda y Se busca, jugadas con el motor de verdad.
// Solo se carga con ?auditoria=1&atraco=1; no viaja con el juego normal. &parte=armas revisa solo esa y &cual=texto, solo las pruebas que lo digan en su nombre.
import { revisaEstilos } from '../guardias/revisa';
import type { Informe, Prueba } from './pruebas';
import { revisaAlerta } from './revisaAlerta';
import { revisaArmas } from './revisaArmas';
import { revisaCerca } from './revisaCerca';
import { revisaCombos } from './revisaCombos';
import { revisaEquilibrio } from './revisaEquilibrio';
import { revisaFuga } from './revisaFuga';
import { revisaGuardias } from './revisaGuardias';
import { revisaMapa } from './revisaMapa';
import { revisaObjetos } from '../objetos/revisaObjetos';
import { revisaRetos } from '../retos/revisaRetos';
import { revisaLogros } from '../logros/revisaLogros';
import { revisaRopa } from './revisaRopa';
import { revisaSalas, revisaVagones } from '../salas/revisaSalas';
import { revisaChoques } from '../salas/revisaChoques';
import { revisaPelea } from '../jefes/revisa';
import { revisaBanda } from '../banda/revisaBanda';
import { revisaMarcas } from '../marcas/revisaMarcas';
import { revisaRosca, revisaRoscaMil } from '../rosca/revisaRosca';
import { revisaSeBusca } from '../sebusca/revisaSeBusca';
import { revisaSucursal } from '../sucursal/revisaSucursal';
import { revisaPuros } from '../puros/revisaPuros';
import { revisaTaller } from '../taller/revisaTaller';
import { revisaGente } from '../tren/revisaGente';
import { revisaJefes } from '../tren/revisaJefes';
import { revisaSalida } from '../tren/revisaSalida';
import { revisaSucesos } from '../tren/revisaSucesos';
import { revisaTecho } from '../tren/revisaTecho';
import { revisaTren } from '../tren/revisaTren';

const PARTES: Record<string, (p: Prueba) => void | Promise<void>> = { armas: revisaArmas, sucursal: revisaSucursal, puros: revisaPuros, cerca: revisaCerca, combos: revisaCombos, objetos: revisaObjetos, retos: revisaRetos, logros: revisaLogros, equilibrio: revisaEquilibrio, taller: revisaTaller, alerta: revisaAlerta, guardias: revisaGuardias, estilos: revisaEstilos, fuga: revisaFuga, salida: revisaSalida, ropa: revisaRopa, mapa: revisaMapa, salas: revisaSalas, choques: revisaChoques, banda: revisaBanda, sebusca: revisaSeBusca, tren: revisaTren, vagones: revisaVagones, sucesos: revisaSucesos, techo: revisaTecho, gente: revisaGente, jefes: revisaJefes, pelea: revisaPelea, rosca: revisaRosca, roscamil: revisaRoscaMil, marcas: revisaMarcas };
async function revisar(): Promise<Informe> {
  const inf: Informe = { passed: 0, failures: [] }, quiere = new URLSearchParams(location.search), parte = quiere.get('parte'), cual = quiere.get('cual');
  const prueba: Prueba = (nombre, f) => {
    if (cual && !nombre.includes(cual)) return;
    let mal: string[]; try { const r = f(); mal = !r ? [] : Array.isArray(r) ? r : [r]; } catch (x) { mal = [String((x as Error).message)]; }
    if (mal.length) inf.failures.push(`${nombre}: ${[...new Set(mal)].slice(0, 6).join('; ')}`); else inf.passed++;
  };
  for (const [n, f] of Object.entries(PARTES)) if (!parte || parte === n) await f(prueba);
  return inf;
}
let corrida: Promise<Informe> | null = null;
export const revisarAtraco = () => corrida ??= revisar();
