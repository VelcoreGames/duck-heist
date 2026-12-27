import { useMenus } from '../contexto';
import { tecla } from '../nombres';
import { Boton, Tecla } from '../piezas';
import { Equipo } from './Llevo';

export default function Pausa() {
  const { e, a, amplio } = useMenus();
  // El atraco principal se guarda solo al salir: ahí no se abandona nada.
  const guarda = e.gameMode === 'heist' && e.heistCheckpointFloor > 0;
  return <div className="mn-capa mn-pausa" data-capa tabIndex={-1}><div className="mn-velo" /><div className="mn-marco">
    <section className="mn-papel mn-hoja-rayada">
      <h1>Atraco en pausa</h1>
      <Boton id="seguir" tipo="primario" principal onClick={() => a.seguir()}>Seguir<Tecla t="Esc" control="Start" /></Boton>
      <nav>
        {e.gameMode !== 'endless' && <Boton id="mapa" onClick={() => a.mapa()}>Mapa del piso<Tecla t={tecla(e.bindings.map)} control="Select" /></Boton>}
        {!amplio && <Boton id="llevo" onClick={() => a.loQueLlevo()}>Lo que llevo</Boton>}
        <Boton id="ajustes" onClick={() => a.ajustesDesdePausa()}>Ajustes</Boton>
        <Boton id="como" onClick={() => a.comoDesdePausa()}>Cómo jugar</Boton>
      </nav>
      <footer>
        <Boton id="reiniciar" tipo="peligro" onClick={() => a.confirmar('restart')}>Empezar de nuevo</Boton>
        <Boton id="salir" tipo={guarda ? 'secundario' : 'peligro'} onClick={() => a.confirmar('quit')}>{guarda ? 'Guardar y salir' : 'Abandonar'}</Boton>
      </footer>
    </section>
    {amplio && <Equipo />}
  </div></div>;
}
