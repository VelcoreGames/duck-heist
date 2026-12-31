// Revisión del Atraco: armas, combinaciones, alerta, guardias, fuga, ropa, camino al jefe, salas, banda y Se busca, jugadas con el motor de verdad.
// Solo se carga con ?auditoria=1&atraco=1; no viaja con el juego normal. &parte=armas revisa solo esa.
import type { Informe, Prueba } from './pruebas';
import { revisaAlerta } from './revisaAlerta';
import { revisaArmas } from './revisaArmas';
import { revisaCombos } from './revisaCombos';
import { revisaFuga } from './revisaFuga';
import { revisaGuardias } from './revisaGuardias';
import { revisaMapa } from './revisaMapa';
import { revisaRopa } from './revisaRopa';
import { revisaSalas, revisaVagones } from '../salas/revisaSalas';
import { revisaBanda } from '../banda/revisaBanda';
import { revisaSeBusca } from '../sebusca/revisaSeBusca';
import { revisaGente } from '../tren/revisaGente';
import { revisaJefes } from '../tren/revisaJefes';
import { revisaSalida } from '../tren/revisaSalida';
import { revisaSucesos } from '../tren/revisaSucesos';
import { revisaTecho } from '../tren/revisaTecho';
import { revisaTren } from '../tren/revisaTren';

const PARTES: Record<string, (p: Prueba) => void | Promise<void>> = { armas: revisaArmas, combos: revisaCombos, alerta: revisaAlerta, guardias: revisaGuardias, fuga: revisaFuga, salida: revisaSalida, ropa: revisaRopa, mapa: revisaMapa, salas: revisaSalas, banda: revisaBanda, sebusca: revisaSeBusca, tren: revisaTren, vagones: revisaVagones, sucesos: revisaSucesos, techo: revisaTecho, gente: revisaGente, jefes: revisaJefes };
async function revisar(): Promise<Informe> {
  const inf: Informe = { passed: 0, failures: [] }, parte = new URLSearchParams(location.search).get('parte');
  const prueba: Prueba = (nombre, f) => {
    let mal: string[]; try { const r = f(); mal = !r ? [] : Array.isArray(r) ? r : [r]; } catch (x) { mal = [String((x as Error).message)]; }
    if (mal.length) inf.failures.push(`${nombre}: ${[...new Set(mal)].slice(0, 6).join('; ')}`); else inf.passed++;
  };
  for (const [n, f] of Object.entries(PARTES)) if (!parte || parte === n) await f(prueba);
  return inf;
}
let corrida: Promise<Informe> | null = null;
export const revisarAtraco = () => corrida ??= revisar();
