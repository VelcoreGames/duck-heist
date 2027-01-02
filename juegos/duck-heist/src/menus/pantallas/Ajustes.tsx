import { useEffect, useState, type ReactNode } from 'react';
import { compa, escogido } from '../../banda/banda';
import { useCuenta } from '../../cloud/cuenta';
import { nivelAudio, playQuack } from '../../game/audio';
import { GameState } from '../../game/constants';
import { CONTROL_ROWS } from '../../game/controls';
import { calmaDelAparato, enCalma } from '../../game/movimiento';
import { GAME_VERSION_LABEL } from '../../game/version';
import { DIRECCION, plataforma, yaInstalada, type DatosApp } from '../../movil/instalar';
import { appNueva } from '../../movil/novedades';
import type { Ajuste, VistaAjustes } from '../acciones';
import { useMenus } from '../contexto';
import { Pollito } from '../dibujos';
import { Escenario, Foro, Telon } from '../escenario';
import { pintaBocina, pintaPrueba } from '../escenas/prueba';
import { pintaTelon } from '../escenas/telon';
import type { NombreIcono } from '../iconos';
import { Boton, Interruptor, Pantalla, Pasos, Pestanas } from '../piezas';
import { nombre, tecla } from '../nombres';
import { ACCION, Teclado } from '../Teclado';

const GRUPOS = [['MOVIMIENTO', 'Moverte'], ['DISPARO', 'Disparar'], ['ACCIONES', 'Acciones']] as const;
const CORTA: Record<string, string> = {
  moveUp: 'Arriba', moveDown: 'Abajo', moveLeft: 'Izquierda', moveRight: 'Derecha', shootUp: 'Arriba', shootDown: 'Abajo', shootLeft: 'Izquierda', shootRight: 'Derecha',
  interact: 'Usar', dash: 'Esquivar', active: 'Tu objeto', map: 'Mapa', pause: 'Pausa', recycle: 'Reciclar', weapon1: 'Arma 1', weapon2: 'Arma 2',
};
/** El mismo filtro que lleva la sala en la partida. */
const filtro = (brillo: number, contraste: boolean) => `brightness(${brillo}) contrast(${contraste ? 1.08 : 1})`;

function Fila({ nombre: n, nota, children }: { nombre: string; nota?: ReactNode; children: ReactNode }) {
  return <div className="mn-fila mn-ajuste"><span><b>{n}</b>{nota && <small>{nota}</small>}</span>{children}</div>;
}
/** El número de versión, el mismo en la PC, el celular y la app. Si la app se quedó atrás, aquí mismo se actualiza. */
function Version() {
  const { a } = useMenus(), [app, setApp] = useState<DatosApp | null>(null);
  useEffect(() => { let vivo = true; void appNueva().then(x => { if (vivo) setApp(x); }); return () => { vivo = false; }; }, []);
  return app ? <div className="mn-cuenta-botones"><Boton id="actualizar-app" tipo="oro" icono="instalar" onClick={() => a.bajarApp(app)}>Actualiza la app a la {app.nombre}</Boton></div> : <p className="mn-version">{GAME_VERSION_LABEL}</p>;
}
/** Lo que haces con una tecla, dicho en cuanto la presionas. */
function Oye() {
  const { e } = useMenus(), [k, setK] = useState('');
  useEffect(() => { const va = (ev: KeyboardEvent) => setK(ev.key.toLowerCase()); window.addEventListener('keydown', va, true); return () => window.removeEventListener('keydown', va, true); }, []);
  const que = (Object.keys(ACCION) as (keyof typeof ACCION)[]).find(a => e.bindings[a] === k);
  return <div className="mn-letrero" role="status"><b>{e.controlCapture ? 'Presiona la tecla nueva' : k ? tecla(k) : 'Pruébalas aquí'}</b>
    <p>{e.controlCapture ? `Para ${ACCION[CONTROL_ROWS[e.controlIndex].id].toLowerCase()}. Esc cancela.` : k ? que ? `${ACCION[que]}.` : 'No la usas en la partida.' : 'Presiona una tecla y te digo qué hace.'}</p></div>;
}

/** Ajustes: a un lado lo que mueves, al otro cómo se oye y cómo se ve con lo que acabas de mover. */
export default function Ajustes() {
  const { e, a, movil, amplio } = useMenus(), s = e.settings, cuenta = useCuenta(), pausa = a.desdePausa(), quien = compa(escogido(e)), aspecto = quien.id === 'pollito' ? e.equippedSkin : quien.id;
  const vista: VistaAjustes = e.state === GameState.CONTROLS ? 'controles' : a.vista.ajustes === 'controles' ? 'sonido' : a.vista.ajustes;
  const lista: { id: VistaAjustes; nombre: string; icono: NombreIcono }[] = [{ id: 'sonido', nombre: 'Sonido', icono: 'sonido' }, { id: 'pantalla', nombre: 'Pantalla', icono: 'pantalla' }, { id: 'comodidad', nombre: 'Comodidad', icono: 'comodidad' },
    ...(movil ? [] : [{ id: 'controles' as const, nombre: 'Controles', icono: 'controles' as const }]), ...(cuenta && !pausa ? [{ id: 'cuenta' as const, nombre: 'Cuenta', icono: 'cuenta' as const }] : [])];
  const pasos = (clave: 'master' | 'music' | 'sfx' | 'shake' | 'brightness', n: string, v: number, de: number, texto: string) =>
    <Fila nombre={n}><Pasos id={clave} nombre={n} n={v} de={de} texto={texto} alCambiar={d => a.ajustar(clave, d)} alFijar={k => a.fijar(clave, k)} /></Fila>;
  const volumen = (clave: 'master' | 'music' | 'sfx', n: string) => { const v = Math.round(s[clave] * 10); return pasos(clave, n, v, 10, `${v * 10}%`); };
  const si = (clave: Ajuste, n: string, on: boolean, nota?: string, principal = false) => <Fila nombre={n} nota={nota}><Interruptor id={clave} nombre={n} on={on} alCambiar={() => a.ajustar(clave, 1)} principal={principal} /></Fila>;
  let dentro: ReactNode, escenario: ReactNode;
  if (vista === 'sonido') {
    dentro = <>{si('muted', 'Sonido', !s.muted, undefined, true)}{volumen('master', 'Volumen general')}{volumen('music', 'Música')}{volumen('sfx', 'Efectos')}</>;
    escenario = <Escenario fondo={<Telon siempre clave={`${s.muted}`} pinta={(c, w, h, t) => { const y = Math.round(h * .6); pintaTelon(c, w, h, t, 'ajustes', w / 2 + 4, y); pintaBocina(c, Math.round(w / 2 + 4), y + 6, nivelAudio('music'), nivelAudio('sfx'), s.muted); }} />}>
      <div className="mn-letrero"><b>{s.muted ? 'Está callado' : s.master === 0 ? 'Volumen en cero' : 'Así suena'}</b><p>{s.muted ? 'Prende el sonido para oír el juego.' : 'La barra dorada es la música y la verde, los efectos.'}</p></div>
      <Boton id="probar" icono="sonido" className="es-grande" apagado={s.muted || !s.master || !s.sfx} porque="Sube el volumen general y los efectos para oírlo." onClick={() => playQuack(1)}>Probar un cuac</Boton></Escenario>;
  } else if (vista === 'pantalla' || vista === 'comodidad') {
    const b = Math.round((s.brightness - .6) * 10), t4 = Math.round(s.shake * 2);
    dentro = vista === 'pantalla' ? <>
      {movil && plataforma !== 'otra' && !yaInstalada && !pausa && <Fila nombre="Instalar en mi celular"><Boton id="instalar" icono="instalar" onClick={() => location.assign(`${DIRECCION}?instalar`)}>Instalar</Boton></Fila>}
      {document.fullscreenEnabled && !yaInstalada && si('fullscreen', 'Pantalla completa', !!document.fullscreenElement, movil ? undefined : 'También con la tecla F.')}
      {pasos('brightness', 'Brillo', b, 8, `${Math.round(s.brightness * 100)}%`)}{pasos('shake', 'Temblor de cámara', t4, 4, `${t4} de 4`)}{si('damageNumbers', 'Números de daño', s.damageNumbers)}</>
      : <>{si('reduceMotion', 'Menos movimiento', enCalma(s), calmaDelAparato(s) ? `Lo pide tu ${movil ? 'celular' : 'compu'}. Apágalo y todo se mueve.` : 'Quita las animaciones de adorno.', true)}{si('highContrast', 'Más contraste', s.highContrast, 'Todo se lee más marcado.')}
        <Fila nombre="Poner todo lo cómodo" nota="Las dos de arriba, sin temblor y con más brillo."><Boton id="accessPreset" onClick={() => { a.ajustar('accessPreset', 1); a.avisar('Listo: menos movimiento, más contraste, sin temblor y más brillo.'); }}>Ponerlo</Boton></Fila></>;
    const dice: Partial<Record<Ajuste, string>> = { brightness: `Brillo al ${Math.round(s.brightness * 100)}%.`, shake: t4 ? `La cámara tiembla ${t4} de 4 con cada explosión.` : 'La cámara ya no tiembla.', damageNumbers: s.damageNumbers ? 'Cada golpe dice cuánto quitó.' : 'Los golpes ya no dicen cuánto quitan.',
      reduceMotion: s.reduceMotion ? 'Los adornos se quedan quietos.' : 'Todo se mueve como siempre.', highContrast: s.highContrast ? 'Fondos más oscuros y orillas marcadas.' : 'Los colores de siempre.', accessPreset: 'Quedó lo más cómodo.' };
    const de = a.ultimoAjuste.clave, suyo = vista === 'pantalla' ? ['brightness', 'shake', 'damageNumbers'] : ['reduceMotion', 'highContrast', 'accessPreset'];
    escenario = <Escenario fondo={<Telon siempre clave={`${s.shake}|${s.damageNumbers}|${s.reduceMotion}`} style={{ filter: filtro(s.brightness, s.highContrast) }} pinta={(c, w, h, t) => pintaPrueba(c, w, h, t, s, aspecto)} />}>
      <div className="mn-letrero" role="status"><b>Así se ve tu partida</b><p>{(de && suyo.includes(de) && dice[de]) || 'Mueve algo y mira cómo cambia.'}</p></div></Escenario>;
  } else if (vista === 'controles') {
    dentro = <div className="mn-teclas-tuyas">{GRUPOS.map(([g, titulo]) => <section key={g} className={`es-${g.toLowerCase()}`}><h2>{titulo}</h2>
      <ul>{CONTROL_ROWS.map((f, i) => { const espera = e.controlCapture && e.controlIndex === i; return f.group !== g ? null : <li key={f.id}><button type="button" data-id={'tecla-' + f.id} className="mn-fila mn-cambia-tecla" data-esperando={espera || undefined}
        aria-label={`${nombre(f.label)}: ${tecla(e.bindings[f.id])}. Cambiar`} onClick={() => espera ? a.cancelarCaptura() : a.capturar(i)}><span>{CORTA[f.id]}</span><kbd className="mn-tecla">{espera ? 'Presiona…' : tecla(e.bindings[f.id])}</kbd></button></li>; })}</ul></section>)}</div>;
    escenario = <Escenario fondo={<Telon clave="teclas" pinta={(c, w, h, t) => pintaTelon(c, w, h, t, 'ajustes', w / 2 + 4, Math.round(h * .74))} />}>
      <Teclado marca={e.controlCapture ? [e.bindings[CONTROL_ROWS[e.controlIndex].id]] : []} /><Oye />
      <Boton id="de-siempre" icono="denuevo" onClick={() => a.pedirControlesDeSiempre()}>Volver a los de siempre</Boton></Escenario>;
  } else if (cuenta) {
    const invitado = cuenta.estado === 'invitado', nube = cuenta.estado === 'cuenta';
    dentro = <>
      <Fila nombre={cuenta.nombre} nota={nube ? <>{cuenta.correo}<br /><b className="mn-con-sesion">Sesión iniciada</b></> : invitado ? 'Sin sesión: juegas sin cuenta.' : 'Sin conexión por ahora. Tu sesión sigue iniciada.'}>{!invitado && <Boton id="sincronizar" apagado={cuenta.ocupado} onClick={cuenta.sincronizar}>{cuenta.ocupado ? 'Guardando…' : 'Guardar ahora'}</Boton>}</Fila>
      <p className="mn-nube" role="status">{cuenta.mensaje || (nube ? 'Tu partida está guardada en la nube.' : invitado ? 'Con una cuenta sigues tu partida en cualquier equipo.' : 'Lo que ganas se queda en este equipo.')}</p>
      <div className="mn-cuenta-botones">{!invitado ? <Boton id="salir" tipo="peligro" icono="salir" apagado={cuenta.ocupado || cuenta.estado === 'sin-conexion'} porque="Espera un momento y vuelve a intentar." onClick={cuenta.cerrarSesion}>Cerrar sesión</Boton>
        : cuenta.google ? <><Boton id="google" tipo="oro" principal onClick={cuenta.google}>Entrar con Google</Boton><Boton id="entrar" onClick={cuenta.entrar}>Con usuario y contraseña</Boton></>
        : <><Boton id="crear" tipo="oro" principal onClick={cuenta.crearCuenta}>Crear cuenta</Boton><Boton id="entrar" onClick={cuenta.entrar}>Ya tengo cuenta</Boton></>}</div>
      <Version /></>;
    escenario = <Escenario fondo={<Foro tono="ajustes" color="#9df07a"><Pollito aspecto={aspecto} ancho={amplio ? 240 : 132} vida style={{ marginBottom: amplio ? -20 : -11 }} /></Foro>}>
      <div className="mn-letrero"><b>{cuenta.nombre}</b><p>{nube ? 'Tu avance va contigo a cualquier equipo.' : 'Tu avance vive en este equipo.'}</p></div></Escenario>;
  }
  return <Pantalla clase="ajustes" acento="#9df07a" riel={pausa ? undefined : 'ajustes'} titulo="Ajustes" escenario={escenario}>
    {/* Con las cinco pestañas no caben los dibujos: van solo con su nombre. */}
    <Pestanas nombre="Ajustes" lista={lista.length > 4 ? lista.map(({ id, nombre }) => ({ id, nombre })) : lista} activa={vista} alCambiar={v => a.verAjustes(v)} />
    <div className="mn-lista-ajustes mn-desliza" data-desliza key={vista}>{dentro}</div>
  </Pantalla>;
}
