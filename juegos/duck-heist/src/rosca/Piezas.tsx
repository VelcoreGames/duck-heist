// Los dibujos chicos de la Rosca que van en la pantalla de juego y en los menús.
import { Lienzo } from '../menus/dibujos';
import { muneco, pintaOlla, rebanada, rosca } from './pinta';
import { HIERVE } from './rosca';

const entero = (img: () => HTMLCanvasElement, clave: string) => function Dibujo({ ancho }: { ancho: number }) { const q = img(); return <Lienzo w={q.width} h={q.height} ancho={ancho} clave={clave} pinta={c => c.drawImage(q, 0, 0)} />; };
export const Rosquita = entero(() => rosca(9, 8).img, 'rosca');
export const Trozo = entero(() => rebanada(20, 1), 'rebanada');
export const Muneco = entero(muneco, 'muneco');
/** La olla cerrada, sin sombra de piso ni vapor. */
export const Ollita = ({ ancho }: { ancho: number }) => <Lienzo w={46} h={44} ancho={ancho} clave="olla" pinta={c => { c.save(); c.beginPath(); c.rect(0, 0, 46, 43); c.clip(); pintaOlla(c, 23, 42, 0, -1); c.restore(); }} />;
/** Cuántas peleas lleva la olla de las cuatro que necesita. */
export const Calor = ({ n }: { n: number }) => <i className="pt-calor">{Array.from({ length: HIERVE }, (_, k) => <u key={k} data-llena={k < n ? '' : undefined} />)}</i>;
