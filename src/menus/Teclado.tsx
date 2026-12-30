import { useEffect, useState } from 'react';
import type { KeyBindings } from '../game/types';
import { useMenus } from './contexto';

/** Cómo se dice cada acción en Ajustes y en Cómo jugar. */
export const ACCION: Record<keyof KeyBindings, string> = {
  moveUp: 'Moverte arriba', moveDown: 'Moverte abajo', moveLeft: 'Moverte a la izquierda', moveRight: 'Moverte a la derecha',
  shootUp: 'Disparar arriba', shootDown: 'Disparar abajo', shootLeft: 'Disparar a la izquierda', shootRight: 'Disparar a la derecha',
  interact: 'Usar, abrir y comprar', dash: 'Esquivar', active: 'Tu objeto', map: 'Mapa', pause: 'Pausa', recycle: 'Reciclar en el atraco sin fin', weapon1: 'Arma 1', weapon2: 'Arma 2',
};
type T = [string, string, number];
const FILAS: T[][] = [
  [['escape', 'Esc', 3], ...'1234567890'.split('').map((k): T => [k, k, 2])],
  [['tab', 'Tab', 3], ...'qwertyuiop'.split('').map((k): T => [k, k.toUpperCase(), 2])],
  [['capslock', 'Mayús', 4], ...'asdfghjkl'.split('').map((k): T => [k, k.toUpperCase(), 2]), ['ñ', 'Ñ', 1]],
  [['shift', 'Shift', 5], ...'zxcvbnm'.split('').map((k): T => [k, k.toUpperCase(), 2]), ['arrowup', '↑', 2], ['', '', 2]],
  [['control', 'Ctrl', 4], ['alt', 'Alt', 2], [' ', 'Espacio', 11], ['arrowleft', '←', 2], ['arrowdown', '↓', 2], ['arrowright', '→', 2]],
];

/** El teclado dibujado: las teclas que usas van en color y la que presionas se hunde. `marca`: las de la acción que estás viendo. */
export function Teclado({ marca = [] }: { marca?: string[] }) {
  const { e } = useMenus(), [baja, setBaja] = useState<string[]>([]), usa = new Set(Object.values(e.bindings));
  useEffect(() => {
    const abajo = (ev: KeyboardEvent) => { const k = ev.key.toLowerCase(); setBaja(b => b.includes(k) ? b : [...b, k]); }, arriba = (ev: KeyboardEvent) => { const k = ev.key.toLowerCase(); setBaja(b => b.filter(x => x !== k)); }, nada = () => setBaja([]);
    window.addEventListener('keydown', abajo, true); window.addEventListener('keyup', arriba, true); window.addEventListener('blur', nada);
    return () => { window.removeEventListener('keydown', abajo, true); window.removeEventListener('keyup', arriba, true); window.removeEventListener('blur', nada); };
  }, []);
  return <div className="mn-tablero" aria-hidden="true">{FILAS.map((f, i) => <div key={i}>{f.map(([k, n, a], j) => k ? <kbd key={j} data-tecla={k} style={{ flexGrow: a }} data-usa={usa.has(k) || undefined} data-marca={marca.includes(k) || undefined} data-baja={baja.includes(k) || undefined}>{n}</kbd> : <i key={j} style={{ flexGrow: a }} />)}</div>)}</div>;
}
