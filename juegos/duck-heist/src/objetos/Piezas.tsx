// El aviso de qué combina: el mismo lazo en la partida, en las cajas de Sin fin, al cambiar de arma y en lo que llevas.
import { Lienzo } from '../menus/dibujos';
import { nombre } from '../menus/nombres';
import type { Pareja } from './objetos';

/** Dos eslabones, para que se vea de lejos que esto va con algo tuyo. */
export const Lazo = ({ ancho }: { ancho: number }) => <Lienzo w={15} h={9} ancho={ancho} clave="lazo" className="lazo" pinta={c => {
  const r = (x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const aro = (x: number, f: string, luz: string) => { r(x + 1, 0, 7, 9, '#3a1d1a'); r(x, 1, 9, 7, '#3a1d1a'); r(x + 2, 1, 5, 7, f); r(x + 1, 2, 7, 5, f); r(x + 2, 1, 5, 1, luz); r(x + 3, 3, 3, 3, '#3a1d1a'); };
  aro(0, '#ffc23a', '#ffe08a'); aro(6, '#57c7a3', '#a5ecd2'); r(7, 3, 2, 3, '#ffc23a');
}} />;

/** Con qué se junta y qué pasa cuando se juntan. Con `ya`, es algo que ya tienes armado; `corto`, donde no cabe qué hace. */
export function Combina({ l, ancho, ya = false, corto = false, clase = 'mn-combina' }: { l: Pareja[]; ancho: number; ya?: boolean; corto?: boolean; clase?: string }) {
  const q = l[0]; if (!q) return null;
  return <p className={clase}><Lazo ancho={ancho} /> <b>{ya ? 'Va' : 'Combina'} con {nombre(q.con)}{l.length > 1 && ` y ${l.length - 1} más`}.</b>{!corto && ` ${q.hace}`}</p>;
}
