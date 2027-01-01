// Qué juegos ya se le explicaron a quien usa este celular. La explicación sale sola una vez por juego.
import { ultimos } from './gustos.ts';
import type { Tipo } from './tipos';

const CLAVE = 'mdu_guias_v2', VIEJA = 'mdu_guia_v1'; // la de antes solo explicaba los de favores
const DE_FAVORES: Tipo[] = ['clasico', 'turbo', 'infinito', 'caliente'];
const leer = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const vistas = (): Tipo[] => { try { const l = JSON.parse(leer(CLAVE) ?? '[]') as unknown; return Array.isArray(l) ? (l as Tipo[]) : []; } catch { return []; } };
// Lo que ya había jugado al abrir: eso no hay que explicárselo.
const YA = new Set<Tipo>([...ultimos(), ...(leer(VIEJA) ? DE_FAVORES : [])]);

export const vioGuia = (t: Tipo) => YA.has(t) || vistas().includes(t);
/** No se pudo enseñar: en esta visita ya no estorba, pero queda pendiente para la próxima. */
export const saltarGuia = (t: Tipo) => void YA.add(t);
export function guiaVista(t: Tipo) {
  // Turbo, Infinito y Clásico se juegan igual: con una explicación basta.
  const nuevas = DE_FAVORES.includes(t) && t !== 'caliente' ? DE_FAVORES.filter(x => x !== 'caliente') : [t];
  nuevas.forEach(x => YA.add(x)); // en modo privado no se guarda, pero en esta visita ya no insiste
  try { localStorage.setItem(CLAVE, JSON.stringify([...new Set([...vistas(), ...nuevas])])); } catch { /* modo privado */ }
}
