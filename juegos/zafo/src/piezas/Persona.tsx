import { colorDe, inicial } from '../utiles';

export function Cara({ nombre, i, grande = false }: { nombre: string; i: number; grande?: boolean }) {
  return <span className={grande ? 'cara grande' : 'cara'} style={{ background: colorDe(i) }} aria-hidden="true">{inicial(nombre)}</span>;
}
