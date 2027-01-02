import { useMenus } from '../contexto';
import { Signo, type NombreIcono } from '../iconos';
import { tecla } from '../nombres';
import { Boton, Tecla } from '../piezas';
import { enPuros } from '../../puros/dichos';
import { Equipo } from './Llevo';

/** El juego sigue atrás, detenido: a la izquierda qué hacer y a la derecha cómo vas. */
export default function Pausa() {
  const { e, a, amplio } = useMenus(), juntos = !!e.juntos;
  // El atraco principal se guarda solo al salir: ahí no se abandona nada.
  const guarda = e.gameMode === 'heist' && e.heistCheckpointFloor > 0;
  const fila = (id: string, icono: NombreIcono, texto: string, va: () => void, t?: string, control?: string) =>
    <Boton id={id} tipo="limpio" className="mn-fila mn-opcion" onClick={va}><Signo de={icono} ancho={amplio ? 32 : 22} color="#cbb8cf" /><b>{texto}</b>{t && <Tecla t={t} control={control} />}</Boton>;
  return <div className="mn-capa mn-pausa" data-capa tabIndex={-1} style={{ ['--acento' as string]: '#ffc23a' }}><div className="mn-velo" />
    <section className="mn-losa"><div>
      <header className="mn-cabeza"><div className="mn-titulo"><h1>{juntos ? 'Tu atraco' : 'Pausa'}</h1>{juntos && <p>Con amigos no hay pausa: todo sigue.</p>}</div></header>
      <Boton id="seguir" tipo="primario" principal icono="seguir" onClick={() => a.seguir()}>Seguir<Tecla t="Esc" control="Start" /></Boton>
      <nav className="mn-opciones">
        {e.gameMode !== 'endless' && fila('mapa', 'mapa', 'Mapa del piso', () => a.mapa(), tecla(e.bindings.map), 'Select')}
        {!amplio && fila('llevo', 'llevo', 'Lo que llevo', () => a.loQueLlevo())}
        {fila('ajustes', 'ajustes', 'Ajustes', () => a.ajustesDesdePausa())}
        {fila('como', 'ayuda', 'Cómo jugar', () => a.comoDesdePausa())}
      </nav>
      {juntos ? <footer className="es-uno"><Boton id="salir" tipo="peligro" icono={amplio ? 'salir' : undefined} onClick={() => a.confirmar('quit')}>Dejar el atraco</Boton></footer> : <footer>
        <Boton id="reiniciar" tipo="peligro" icono={amplio ? 'denuevo' : undefined} onClick={() => a.confirmar('restart')}>Empezar de nuevo</Boton>
        <Boton id="salir" tipo={guarda ? 'secundario' : 'peligro'} icono={amplio ? 'salir' : undefined} onClick={() => a.confirmar('quit')}>{guarda ? 'Guardar y salir' : enPuros(e) ? 'Dejar la pelea' : 'Abandonar'}</Boton>
      </footer>}
    </div></section>
    <Equipo />
  </div>;
}
