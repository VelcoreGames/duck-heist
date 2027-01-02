// Los ajustes. Cada lugar enseña solo los suyos: en la computadora, los de teclado y ratón; en el celular, los del dedo.
import { useState, useSyncExternalStore } from 'react';
import { gustos, oyeGustos, ponGusto, vibra } from '../gustos.ts';
import { enPc, lugar, plataforma } from '../lugar.ts';
import { deLado } from '../piezas/Gira.tsx';
import { Interruptor, Nivel, Opciones, Tecla } from '../piezas/Piezas.tsx';
import { yaInstalada } from '../instalar.ts';
import { VERSION } from '../version.ts';

export const useGustos = () => useSyncExternalStore(oyeGustos, gustos);
export const completa = () => { if (!document.fullscreenElement && !enPc) return void deLado(); try { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); } catch { /* no se puede aquí */ } };
const TECLAS: [string[], string][] = [[['W', 'A', 'S', 'D'], 'Caminar y llevar el timón (o las flechas)'], [['E', 'Clic'], 'Hacer lo que toca; déjalo picado para seguir'], [['F'], 'Comer'], [['I'], 'Mochila'], [['B'], 'Construir'], [['X'], 'Quitar lo construido'], [['M'], 'Mapa y carta de navegación'], [['Esc'], 'Pausa']];
export function Ajustes() {
  const g = useGustos(), [todo, setTodo] = useState(!!document.fullscreenElement);
  return <div className="ajustes">
    <section><h3>Sonido</h3><Nivel titulo="Música" va={g.musica} pon={v => ponGusto('musica', v)} /><Nivel titulo="Efectos" va={g.efectos} pon={v => ponGusto('efectos', v)} /></section>
    <section><h3>Pantalla</h3>
      <Opciones titulo="Qué tan cerca se ve" lista={[[-1, 'Lejos'], [0, 'Normal'], [1, 'Cerca']]} va={g.acerca} pon={v => ponGusto('acerca', v)} />
      {lugar !== 'app' && plataforma !== 'iphone' && !(lugar === 'cel' && yaInstalada()) && <Interruptor titulo="Pantalla completa" va={todo} pon={v => { completa(); setTodo(v); }} />}
      <Interruptor titulo="Qué sigue" dice="Te enseña la siguiente meta" va={g.metas} pon={v => ponGusto('metas', v)} />
      <Interruptor titulo="Nombres de tus amigos" va={g.nombres} pon={v => ponGusto('nombres', v)} />
      <Interruptor titulo="Menos movimiento" dice="Sin sacudidas ni destellos" va={g.quieto} pon={v => ponGusto('quieto', v)} /></section>
    {enPc ? <section><h3>Teclado y ratón</h3><Interruptor titulo="Apuntar con el ratón" dice="Haces las cosas donde está la flecha" va={g.raton} pon={v => ponGusto('raton', v)} /><dl className="teclas">{TECLAS.map(([k, t]) => <div key={t}><dt>{k.map(q => <Tecla key={q}>{q}</Tecla>)}</dt><dd>{t}</dd></div>)}</dl></section>
      : <section><h3>Controles</h3><Opciones titulo="Tamaño de los botones" lista={[[.85, 'Chicos'], [1, 'Normal'], [1.2, 'Grandes']]} va={g.botones} pon={v => ponGusto('botones', v)} /><Interruptor titulo="Soy zurdo" dice="Los botones van a la izquierda" va={g.zurdo} pon={v => ponGusto('zurdo', v)} />{plataforma !== 'iphone' && <Interruptor titulo="Vibrar" va={g.vibra} pon={v => { ponGusto('vibra', v); if (v) vibra(30); }} />}</section>}
    <p className="nota version">Migajas {VERSION}</p>
  </div>;
}
