import { BASE } from '../casa';
import { Atras } from '../piezas/Renglon';
import { SONIDOS, suena } from '../sonidos';
import type { Sonido } from '../sonidosDe';
import { T } from '../textos';

const CUANDO: Record<Sonido, string> = {
  toque: 'Tocar cualquier cosa', boton: 'Botón grande', atras: 'Regresar', abre: 'Se abre un menú', cierra: 'Se cierra un menú', pestana: 'Cambiar de pestaña',
  prende: 'Prender un interruptor', apaga: 'Apagarlo', error: 'Algo salió mal', copiado: 'Enlace copiado',
  entra: 'Alguien entra a la sala', sale: 'Alguien se va', empieza: 'Empieza el juego', teToca: 'Te toca', leToca: 'Le toca a alguien más',
  carta: 'Te reparten una carta', escoge: 'Escoger una carta', voltea: 'Voltear la carta secreta', saca: 'Sale una carta nueva', lanza: 'Lanzas una carta', llega: 'Te lanzan una carta',
  va: 'Va, la cumplo', verde: 'Responder con una verde', paso: 'Esta no, o paso', cumplida: 'Alguien cumplió', puntos: 'Ganas puntos', vencida: 'Se acabó el tiempo', moneda: 'Volado',
  voto: 'Votar o contestar', revela: 'Se revela la respuesta', bien: 'Le atinaste', mal: 'Fallaste', escapa: 'El impostor se escapó', tic: 'La bomba y los últimos segundos', bum: 'La bomba explota', gana: 'Ganaste la partida', termina: 'Ganó alguien más',
  ficha: 'Apostar una ficha', fichas: 'Ganar o apostar un montón', baraja: 'Se baraja y se reparte', galope: 'Corren los caballos',
};

/** Página aparte (?sonidos) para oír uno por uno y decir cuál cambiar. */
export function OirSonidos() {
  return (
    <main className="pantalla">
      <div className="columna">
        <header className="barra-arriba"><Atras nombre={T.irInicio} alTocar={() => location.assign(BASE)} /><h1 className="titulo">{T.oirSonidos}</h1></header>
        <p className="suave">{T.oirSonidosSub}</p>
        <div className="oir">{SONIDOS.map(s => <button key={s} type="button" className="opcion" data-suena="" onClick={() => suena(s)}>{CUANDO[s]}</button>)}</div>
      </div>
    </main>
  );
}
