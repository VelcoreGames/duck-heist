// Los ajustes. Cada lugar enseña solo los suyos: en la computadora, los de teclado y ratón; en el celular, los del dedo.
import { useState, useSyncExternalStore } from 'react';
import { gustos, oyeGustos, ponGusto, vibra } from '../gustos.ts';
import { enPc, lugar, plataforma } from '../lugar.ts';
import { deLado } from '../piezas/Gira.tsx';
import { Hoja, Interruptor, Nivel, Opciones, Riel, Tecla } from '../piezas/Piezas.tsx';
import { yaInstalada } from '../instalar.ts';
import { VERSION } from '../version.ts';

export const useGustos = () => useSyncExternalStore(oyeGustos, gustos);
export const completa = () => { if (!document.fullscreenElement && !enPc) return void deLado(); try { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); } catch { /* no se puede aquí */ } };
const TECLAS: [string[], string][] = [[['W', 'A', 'S', 'D'], 'Caminar y navegar, igual que las flechas'], [['E', 'Clic'], 'Hacer lo que toca. Déjalo picado para seguir'], [['F'], 'Comer'], [['I'], 'Mochila'], [['B'], 'Construir'], [['X'], 'Quitar lo construido'], [['R'], 'Órdenes a tus changos'], [['M'], 'Mapa y carta'], [['Esc'], 'Pausa, o cerrar una ventana']];
type Parte = 'sonido' | 'pantalla' | 'controles'; let quedo: Parte = 'sonido';
/** La pantalla completa también se quita con Esc o con el gesto de atrás: se pregunta al navegador, no se recuerda. */
const oyeTodo = (f: () => void) => { document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, estaTodo = () => !!document.fullscreenElement;
export function Ajustes({ alCerrar }: { alCerrar: () => void }) {
  const g = useGustos(), todo = useSyncExternalStore(oyeTodo, estaTodo), [va, setVa] = useState(quedo), ve = (k: Parte) => { quedo = k; setVa(k); };
  return <Hoja titulo="Ajustes" icono="signo:ajustes" clase="ajustes" alCerrar={alCerrar} riel={<Riel nombre="Ajustes" va={va} pon={ve} lista={[['sonido', 'Sonido', 'signo:sonido'], ['pantalla', 'Pantalla', 'signo:ver'], ['controles', enPc ? 'Teclado' : 'Controles', enPc ? 'signo:teclado' : 'signo:control']]} pie={<small className="version">Versión {VERSION}</small>} />}>
    {va === 'sonido' && <><Nivel titulo="Música" va={g.musica} pon={v => ponGusto('musica', v)} /><Nivel titulo="Efectos" va={g.efectos} pon={v => ponGusto('efectos', v)} /></>}
    {va === 'pantalla' && <><Opciones titulo="Qué tan cerca se ve" lista={[[-1, 'Lejos'], [0, 'Normal'], [1, 'Cerca']]} va={g.acerca} pon={v => ponGusto('acerca', v)} />
      {lugar !== 'app' && plataforma !== 'iphone' && !(lugar === 'cel' && yaInstalada()) && <Interruptor titulo="Pantalla completa" va={todo} pon={completa} />}
      <Interruptor titulo="Qué sigue" dice="Te enseña la siguiente meta" va={g.metas} pon={v => ponGusto('metas', v)} />
      <Interruptor titulo="Nombres de tus amigos" dice="Encima de cada quien" va={g.nombres} pon={v => ponGusto('nombres', v)} />
      <Interruptor titulo="Menos movimiento" dice="Sin sacudidas ni destellos" va={g.quieto} pon={v => ponGusto('quieto', v)} /></>}
    {va === 'controles' && (enPc ? <><Interruptor titulo="Apuntar con el ratón" dice="Haces las cosas donde está la flecha" va={g.raton} pon={v => ponGusto('raton', v)} /><dl className="teclas">{TECLAS.map(([k, t]) => <div key={t}><dt>{k.map(q => <Tecla key={q}>{q}</Tecla>)}</dt><dd>{t}</dd></div>)}</dl></>
      : <><Opciones titulo="Tamaño de los botones" lista={[[.85, 'Chicos'], [1, 'Normal'], [1.2, 'Grandes']]} va={g.botones} pon={v => ponGusto('botones', v)} /><Interruptor titulo="Soy zurdo" dice="Los botones van a la izquierda" va={g.zurdo} pon={v => ponGusto('zurdo', v)} />{plataforma !== 'iphone' && <Interruptor titulo="Vibrar" dice="Al picar y cuando te pegan" va={g.vibra} pon={v => { ponGusto('vibra', v); if (v) vibra(30); }} />}</>)}
  </Hoja>;
}
