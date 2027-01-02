import type { GameEngine } from '../../game/types';
import { guardadoDe } from '../../game/engine';
import { enPuros } from '../../puros/dichos';
import { donde } from '../../tren/tren';
import type { Novedad } from '../../movil/novedades';
import { useMenus } from '../contexto';
import { Ventana } from '../piezas';

/** "el piso 3", "el tramo 2 del tren" o "el piso 1 de la sucursal". */
const dicho = (piso: number) => { const d = donde(piso); return `el ${d.palabra.toLowerCase()} ${d.n}${d.tren ? ' del tren' : d.lugar === 'sucursal' ? ' de la sucursal' : ''}`; };
/** Qué se pierde y qué se queda, según lo que se está confirmando. */
export function textoConfirmar(e: GameEngine): { titulo: string; parrafos: string[]; aceptar: string; cancelar: string; borra: boolean } {
  const quedan = 'Tus monedas, mejoras y aspectos se quedan contigo.';
  if (e.juntos) return {
    titulo: '¿Dejar el atraco?', borra: true, aceptar: 'Dejar el atraco', cancelar: 'Seguir jugando',
    parrafos: [e.juntos.lugar === 0 ? 'La sala la abriste tú: si te vas, el atraco se acaba para todos.' : 'Tus amigos siguen sin ti. Puedes volver con el mismo código mientras no terminen.', 'Las monedas que ganaste se quedan contigo.'],
  };
  switch (e.confirmKind) {
    case 'restart': return {
      titulo: '¿Empezar de nuevo?', borra: true, aceptar: 'Empezar de nuevo', cancelar: 'Seguir jugando',
      parrafos: [e.gameMode === 'daily' ? 'Esta partida se cierra con los puntos que llevas y empiezas otra.' : 'Pierdes las armas, los objetos y las migajas que llevas.', quedan],
    };
    case 'new_heist': return {
      titulo: '¿Empezar otro atraco?', borra: true, aceptar: 'Borrar y empezar otro', cancelar: 'Dejarlo guardado',
      parrafos: [e.heistCheckpointFuga ? `Se borra el atraco que tienes guardado, con ${donde(e.heistCheckpointFloor - 1).tren ? 'la Masa Madre' : 'el Pan Dorado'} ya en la espalda.` : `Se borra el atraco que tienes guardado en ${dicho(e.heistCheckpointFloor - 1)}.`, quedan],
    };
    case 'new_endless': if (e.soloJefes) return {
      titulo: '¿Empezar otra vez?', borra: true, aceptar: 'Borrar y empezar otra', cancelar: 'Dejarla guardada',
      parrafos: [`Se borra lo que tienes guardado en la pelea ${guardadoDe(e, true)?.ronda ?? 1}.`, 'Tus récords y tus monedas se quedan contigo.'],
    }; return {
      titulo: '¿Empezar otro sin fin?', borra: true, aceptar: 'Borrar y empezar otro', cancelar: 'Dejarlo guardado',
      parrafos: [`Se borra el atraco sin fin que tienes guardado en la ronda ${e.endlessCheckpointRound}.`, 'Tus récords y tus monedas se quedan contigo.'],
    };
    default:
      if (e.gameMode === 'heist' && e.heistCheckpointFloor > 0) return {
        titulo: '¿Salir a la guarida?', borra: false, aceptar: 'Guardar y salir', cancelar: 'Seguir jugando',
        parrafos: [`Tu atraco se guarda tal como está, ${e.fuga ? e.run.lugar ? 'a media salida' : 'a media fuga' : `en ${dicho(e.map.floorIndex)}`}.`, 'Lo sigues cuando quieras desde la guarida.'],
      };
      const g = e.gameMode === 'endless' ? guardadoDe(e, e.endless.jefes) : null;
      if (g) return {
        titulo: enPuros(e) ? '¿Dejar la pelea?' : '¿Abandonar el atraco?', borra: true, aceptar: enPuros(e) ? 'Dejar la pelea' : 'Abandonar el atraco', cancelar: 'Seguir jugando',
        parrafos: [`Tu guardado se queda en la ${enPuros(e) ? 'pelea' : 'ronda'} ${g.ronda}. Lo que hiciste después se pierde.`, 'Tu récord y tus monedas se quedan contigo.'],
      };
      return {
        titulo: enPuros(e) ? '¿Dejar la pelea?' : '¿Abandonar el atraco?', borra: true, aceptar: enPuros(e) ? 'Dejar la pelea' : 'Abandonar el atraco', cancelar: 'Seguir jugando',
        parrafos: [e.gameMode === 'daily' ? 'Esta partida cuenta con los puntos que llevas.' : 'Pierdes las armas, los objetos y las migajas que llevas.', quedan],
      };
  }
}
/** Ya salió otra versión. Aquí lo primero es actualizar. */
const textoVersion = (n: Novedad) => n.tipo === 'app'
  ? { titulo: 'Actualiza la app', aceptar: `Descargar la ${n.version}`, parrafos: [`Ya salió la ${n.version}. Se descarga un archivo: ábrelo cuando termine y toca Actualizar.`, 'Tu partida sigue igual.'] }
  : { titulo: 'Hay una versión nueva', aceptar: 'Actualizar', parrafos: [`Es la ${n.version}. Tarda un segundo y tu partida sigue igual.`] };
export default function Confirmar() {
  const { e, a } = useMenus(), n = e.confirmKind === 'version' ? a.novedad.es : null, t = n ? { ...textoVersion(n), cancelar: 'Más tarde', borra: false } : textoConfirmar(e);
  return <Ventana titulo={t.titulo} cancelar={t.cancelar} aceptar={t.aceptar} borra={t.borra} primeroAceptar={!!n} alCancelar={() => a.cancelar()} alAceptar={() => a.aceptarConfirmacion()}>
    {t.parrafos.map(p => <p key={p}>{p}</p>)}
  </Ventana>;
}
