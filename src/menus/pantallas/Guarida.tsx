import type { CSSProperties } from 'react';
import { libre, type Quien } from '../../banda/banda';
import { DIFFICULTIES } from '../../game/engine';
import { dailyKey } from '../../game/dailyChallenge';
import { useCuenta } from '../../cloud/cuenta';
import type { Estacion } from '../acciones';
import { useMenus } from '../contexto';
import { Arte, ARTE, Escena, Pollito } from '../dibujos';
import { Boton, Monedas, Tecla } from '../piezas';
import { nombre } from '../nombres';

// Dónde está cada objeto en la escena (píxeles del dibujo) y el centro de su placa medido
// desde el centro de la ventana, en amplio y en compacto.
interface Lugar { abre: Estacion; nombre: string; corto?: string; caja: [number, number, number, number]; pc: [number, number]; movil: [number, number]; corte?: string }
const LUGARES: Lugar[] = [
  { abre: 'como', nombre: 'Cómo jugar', caja: [8, 118, 64, 58], pc: [-522, 204], movil: [-346, 103], corte: 'polygon(20% 2%,70% 2%,72% 40%,98% 42%,98% 98%,45% 98%,42% 92%,2% 92%,2% 32%,20% 30%)' },
  { abre: 'mejoras', nombre: 'Mejoras', caja: [80, 64, 78, 105], pc: [-282, 186], movil: [-188, 103], corte: 'polygon(0 22%,10% 7%,26% 0,74% 0,90% 7%,100% 22%,100% 100%,0 100%)' },
  { abre: 'diario', nombre: 'Desafío diario', corto: 'Diario', caja: [168, 74, 22, 28], pc: [-103, -190], movil: [-68, -125] },
  { abre: 'carrera', nombre: 'Carrera', caja: [196, 44, 85, 59], pc: [76, -84], movil: [50, -60] },
  { abre: 'ajustes', nombre: 'Ajustes', caja: [308, 60, 34, 18], pc: [335, -212], movil: [218, -143] },
  { abre: 'coleccion', nombre: 'Colección', caja: [298, 78, 57, 84], pc: [339, 158], movil: [226, 91] },
  { abre: 'armario', nombre: 'Armario', caja: [364, 60, 56, 104], pc: [538, 168], movil: [359, 89], corte: 'polygon(14% 12%,60% 12%,62% 2%,98% 0,100% 16%,100% 100%,0 100%,0 19%,14% 18%)' },
  { abre: 'sinfin', nombre: 'Atraco sin fin', corto: 'Sin fin', caja: [314, 184, 76, 31], pc: [416, 316], movil: [278, 163], corte: 'polygon(10% 4%,72% 4%,100% 26%,96% 36%,78% 26%,86% 96%,0 96%)' },
  { abre: 'banda', nombre: 'La banda', caja: [160, 104, 134, 70], pc: [60, 110], movil: [48, 74], corte: 'polygon(17% 49%,97% 49%,100% 88%,100% 99%,14% 99%,14% 88%)' },
];
/** Dónde se para cada quien detrás de la mesa. El pollito siempre está; los demás, cuando ya los liberaste. */
const DETRAS: [Quien, number][] = [['radio', 189], ['bolillo', 161], ['pollito', 214], ['tupper', 239], ['ganzua', 265]];

export default function Guarida() {
  const { e, a, amplio } = useMenus(), cuenta = useCuenta();
  const ex = amplio ? 3 : 2, cy = amplio ? 120 : 117.5;
  const punto = (x: number, y: number) => ({ ['--x' as string]: Math.round((x - 213.33) * ex), ['--y' as string]: Math.round((y - cy) * ex) }) as CSSProperties;
  const guardado = e.heistCheckpointFloor > 0, dif = e.heistCheckpointDifficulty;
  const jugadoHoy = e.dailyProfile.current.key === dailyKey() && e.dailyProfile.current.attempts > 0;
  return <div className="mn-capa mn-guarida" data-capa tabIndex={-1}>
    <Escena de="guarida" escala={ex} dy={(120 - cy) * ex} />
    <div className="mn-punto mn-fuego" style={{ ...punto(95, 91), width: 48 * ex, height: 51 * ex }} />
    {amplio
      ? <h1 className="mn-punto mn-letrero" style={punto(109.33, 0)}><Arte de="tabla" ancho={624} alto={123} /><Arte de="logo" ancho={564} alto={84} className="es-logo" texto="Duck Heist" /></h1>
      : <h1 className="mn-logo-suelto"><Arte de="logo" ancho={282} alto={42} texto="Duck Heist" /></h1>}
    {LUGARES.map(l => {
      const [x, y, w, h] = l.caja, [px, py] = amplio ? l.pc : l.movil, p = punto(x, y) as Record<string, number>;
      return <Boton key={l.abre} id={l.abre} tipo="limpio" className="mn-punto mn-estacion" onClick={() => a.abrir(l.abre)}
        aria-label={l.nombre + (l.abre === 'diario' && !jugadoHoy ? ', no lo has jugado hoy' : '')}
        style={{
          ...p, width: w * ex, height: h * ex, ['--img' as string]: `url(${ARTE.guarida})`, ['--ex' as string]: ex,
          ['--bx' as string]: `${-(x + 107) * ex}px`, ['--by' as string]: `${-(y + 40) * ex}px`, ['--corte' as string]: l.corte,
          ['--px' as string]: px - p['--x'] - w * ex / 2, ['--py' as string]: py - p['--y'] - h * ex / 2,
        }}>
        <span className="mn-placa">{amplio ? l.nombre : l.corto ?? l.nombre}{l.abre === 'diario' && !jugadoHoy && <i className="mn-punto-rojo" />}</span>
      </Boton>;
    })}
    {DETRAS.map(([id, x]) => libre(e, id) && <Pollito key={id} aspecto={id === 'pollito' ? e.equippedSkin : id} ancho={36 * ex} vida className="mn-punto mn-compi" style={{ ...punto(x, 108), pointerEvents: 'none' }} />)}
    <Boton id="atraco" tipo="primario" principal className="mn-punto mn-planear" onClick={() => a.abrir('atraco')}
      style={{ ['--x' as string]: amplio ? 76 : 55, ['--y' as string]: amplio ? 288 : 151 }}>
      <span>{guardado ? 'Seguir el atraco' : 'Planear el atraco'}<Tecla t="Enter" control="A" /></span>
      {guardado && <small>{e.heistCheckpointFuga ? 'En la fuga' : `Piso ${e.heistCheckpointFloor}`}{dif ? ` · ${nombre(DIFFICULTIES[dif].label)}` : ''}</small>}
    </Boton>
    <div className="mn-esquina">
      <Monedas n={e.totalGoldenCrumbs} />
      {cuenta && (amplio
        ? <Boton id="cuenta" tipo="limpio" className="mn-quien" aria-label={`Tu cuenta: ${cuenta.nombre}`} onClick={() => { a.abrir('ajustes'); a.verAjustes('cuenta'); }}><span>{cuenta.nombre}</span></Boton>
        : <span className="mn-quien"><span>{cuenta.nombre}</span></span>)}
    </div>
  </div>;
}
