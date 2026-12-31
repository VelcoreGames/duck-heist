// La barra de secciones: siempre a la izquierda en todo lo que se abre desde la guarida.
import type { Estacion } from './acciones';
import { useMenus } from './contexto';
import { Signo, type NombreIcono } from './iconos';

export type Seccion = 'inicio' | 'banda' | 'armario' | 'mejoras' | 'coleccion' | 'carrera' | 'ajustes';
const SECCIONES: [Seccion, string, NombreIcono][] = [['inicio', 'Inicio', 'inicio'], ['banda', 'Banda', 'banda'], ['armario', 'Armario', 'armario'], ['mejoras', 'Mejoras', 'mejoras'], ['coleccion', 'Colección', 'coleccion'], ['carrera', 'Carrera', 'carrera'], ['ajustes', 'Ajustes', 'ajustes']];

export function Riel({ activa }: { activa: Seccion }) {
  const { a, amplio, mando } = useMenus();
  const va = (id: Seccion) => { if (id === activa) return; if (id === 'inicio') mando.volver(); else a.abrir(id as Estacion); };
  return <nav className="mn-riel" aria-label="Secciones">{SECCIONES.map(([id, nombre, icono]) => <button key={id} type="button" data-id={id} data-seccion={id} aria-current={id === activa ? 'page' : undefined} onClick={() => va(id)}>
    <Signo de={icono} ancho={amplio ? 32 : 22} color={id === activa ? '#1d1026' : '#fff3d8'} /><span>{nombre}</span>
  </button>)}</nav>;
}
