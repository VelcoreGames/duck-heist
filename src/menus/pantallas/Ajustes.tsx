import type { ReactNode } from 'react';
import { GameState } from '../../game/constants';
import { CONTROL_ROWS } from '../../game/controls';
import { GAME_VERSION_LABEL } from '../../game/version';
import { useCuenta } from '../../cloud/cuenta';
import type { VistaAjustes } from '../acciones';
import { useMenus } from '../contexto';
import { Arte } from '../dibujos';
import { Boton, Cabeza, Interruptor, Pasos, Pestanas } from '../piezas';
import { nombre, tecla } from '../nombres';
import { DIRECCION, plataforma, yaInstalada } from '../../movil/instalar';

const GRUPOS = [['MOVIMIENTO', 'Moverte'], ['DISPARO', 'Disparar'], ['ACCIONES', 'Acciones']] as const;
const ACCION: Record<string, string> = {
  moveUp: 'Arriba', moveDown: 'Abajo', moveLeft: 'Izquierda', moveRight: 'Derecha', shootUp: 'Arriba', shootDown: 'Abajo', shootLeft: 'Izquierda', shootRight: 'Derecha',
  interact: 'Usar', dash: 'Esquivar', active: 'Tu objeto', map: 'Mapa', pause: 'Pausa', recycle: 'Reciclar (sin fin)', weapon1: 'Arma 1', weapon2: 'Arma 2',
};

function Fila({ nombre: n, nota, children }: { nombre: string; nota?: string; children: ReactNode }) {
  return <div className="mn-papel mn-ajuste"><span><b>{n}</b>{nota && <small>{nota}</small>}</span>{children}</div>;
}

export default function Ajustes() {
  const { e, a, movil, amplio } = useMenus(), s = e.settings, cuenta = useCuenta();
  const vista: VistaAjustes = e.state === GameState.CONTROLS ? 'controles' : a.vista.ajustes === 'controles' ? 'sonido' : a.vista.ajustes;
  const lista: { id: VistaAjustes; nombre: string }[] = [{ id: 'sonido', nombre: 'Sonido' }, { id: 'pantalla', nombre: 'Pantalla' }, { id: 'comodidad', nombre: 'Comodidad' },
    ...(movil ? [] : [{ id: 'controles' as const, nombre: 'Controles' }]), ...(cuenta && !a.desdePausa() ? [{ id: 'cuenta' as const, nombre: 'Cuenta' }] : [])];
  const volumen = (clave: 'master' | 'music' | 'sfx', n: string) => { const v = Math.round(s[clave] * 10);
    return <Fila nombre={n}><Pasos id={clave} nombre={n} n={v} de={10} texto={`${v * 10}%`} alCambiar={d => a.ajustar(clave, d)} /></Fila>; };
  let dentro: ReactNode;
  if (vista === 'sonido') dentro = <>
    <Fila nombre="Sonido del juego"><Interruptor id="muted" nombre="Sonido del juego" on={!s.muted} alCambiar={() => a.ajustar('muted', 1)} principal /></Fila>
    {volumen('master', 'Volumen general')}{volumen('music', 'Música')}{volumen('sfx', 'Efectos')}</>;
  else if (vista === 'pantalla') { const b = Math.round((s.brightness - .6) * 10), t = Math.round(s.shake * 2); dentro = <>
    {movil && plataforma !== 'otra' && !yaInstalada && !a.desdePausa() && <Fila nombre="Instalar en mi celular" nota="Queda con su icono, como cualquier app."><Boton id="instalar" onClick={() => location.assign(`${DIRECCION}?instalar`)}>Instalar</Boton></Fila>}
    {document.fullscreenEnabled && !yaInstalada && <Fila nombre="Pantalla completa" nota={movil ? undefined : 'También con la tecla F.'}><Interruptor id="fullscreen" nombre="Pantalla completa" on={!!document.fullscreenElement} alCambiar={() => a.ajustar('fullscreen', 1)} /></Fila>}
    <Fila nombre="Brillo"><Pasos id="brightness" nombre="Brillo" n={b} de={8} texto={`${Math.round(s.brightness * 100)}%`} alCambiar={d => a.ajustar('brightness', d)} /></Fila>
    <Fila nombre="Temblor de cámara"><Pasos id="shake" nombre="Temblor de cámara" n={t} de={4} texto={`${t} de 4`} alCambiar={d => a.ajustar('shake', d)} /></Fila>
    <Fila nombre="Números de daño"><Interruptor id="damageNumbers" nombre="Números de daño" on={s.damageNumbers} alCambiar={() => a.ajustar('damageNumbers', 1)} /></Fila></>;
  } else if (vista === 'comodidad') dentro = <>
    <Fila nombre="Menos movimiento" nota="Quita las animaciones de adorno."><Interruptor id="reduceMotion" nombre="Menos movimiento" on={s.reduceMotion} alCambiar={() => a.ajustar('reduceMotion', 1)} /></Fila>
    <Fila nombre="Más contraste" nota="Todo se lee más marcado."><Interruptor id="highContrast" nombre="Más contraste" on={s.highContrast} alCambiar={() => a.ajustar('highContrast', 1)} /></Fila>
    <Fila nombre="Poner todo lo cómodo" nota="Las dos de arriba, sin temblor y con más brillo."><Boton id="accessPreset" onClick={() => { a.ajustar('accessPreset', 1); a.avisar('Listo. Puedes cambiar cada cosa cuando quieras.'); }}>Ponerlo</Boton></Fila></>;
  else if (vista === 'controles') dentro = <div className="mn-teclado">
    {GRUPOS.map(([g, titulo]) => <section key={g} className={`mn-papel es-${g.toLowerCase()}`}><h2>{titulo}</h2>
      <ul>{CONTROL_ROWS.map((f, i) => f.group !== g ? null : <li key={f.id}><span>{ACCION[f.id]}</span>
        <button type="button" data-id={'tecla-' + f.id} className="mn-cambia-tecla" data-esperando={(e.controlCapture && e.controlIndex === i) || undefined}
          aria-label={`${nombre(f.label)}: ${tecla(e.bindings[f.id])}. Cambiar`} onClick={() => e.controlCapture && e.controlIndex === i ? a.cancelarCaptura() : a.capturar(i)}>
          {e.controlCapture && e.controlIndex === i ? 'Presiona…' : tecla(e.bindings[f.id])}</button></li>)}</ul></section>)}
    <footer><p role="status">{e.controlCapture ? 'Presiona la tecla nueva. Esc cancela.' : 'Elige una para cambiarla. El ratón siempre sirve para apuntar, disparar y esquivar.'}</p>
      <Boton id="de-siempre" onClick={() => a.pedirControlesDeSiempre()}>Volver a los de siempre</Boton></footer>
  </div>;
  else if (cuenta) dentro = <>
    <Fila nombre={cuenta.nombre} nota={cuenta.estado === 'cuenta' ? cuenta.correo : cuenta.estado === 'invitado' ? 'Lo que ganas se queda en este equipo.' : 'Sin conexión: lo que ganas se queda en este equipo.'}>
      {cuenta.estado !== 'invitado' ? <Boton id="sincronizar" apagado={cuenta.ocupado} onClick={cuenta.sincronizar}>{cuenta.ocupado ? 'Guardando…' : 'Guardar ahora'}</Boton> : null}</Fila>
    <p className="mn-papel mn-nube" role="status">{cuenta.mensaje || (cuenta.estado === 'cuenta' ? 'Tu partida está guardada en la nube.' : 'Con una cuenta sigues tu partida en cualquier equipo.')}</p>
    <div className="mn-cuenta-botones">{cuenta.estado !== 'invitado' ? <Boton id="salir" tipo="peligro" apagado={cuenta.ocupado || cuenta.estado === 'sin-conexion'} onClick={cuenta.cerrarSesion}>Cerrar sesión</Boton>
      : <><Boton id="crear" className="es-oro" principal onClick={cuenta.crearCuenta}>Crear cuenta</Boton><Boton id="entrar" onClick={cuenta.entrar}>Ya tengo cuenta</Boton></>}
      <span>Duck Heist {GAME_VERSION_LABEL}</span></div></>;
  return <div className={`mn-capa mn-radio${vista === 'controles' ? ' es-controles' : ''}`} data-capa tabIndex={-1}><div className="mn-marco">
    <Cabeza titulo="Ajustes" medio={<Pestanas nombre="Ajustes" lista={lista} activa={vista} alCambiar={v => a.verAjustes(v)} />} />
    <div className="mn-radio-dentro">
      {vista !== 'controles' && <Arte de="bocina" ancho={82 * (amplio ? 3 : 2)} alto={82 * (amplio ? 3 : 2)} className="mn-bocina" />}
      <div className="mn-ajustes mn-desliza" data-desliza>{dentro}</div>
    </div>
  </div></div>;
}
