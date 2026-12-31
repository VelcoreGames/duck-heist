// Los dibujos chicos de la Rosca que van en la pantalla de juego y en los menús.
import { Lienzo } from '../menus/dibujos';
import { rebanada, rosca } from './pinta';

const entero = (img: () => HTMLCanvasElement, clave: string) => function Dibujo({ ancho }: { ancho: number }) { const q = img(); return <Lienzo w={q.width} h={q.height} ancho={ancho} clave={clave} pinta={c => c.drawImage(q, 0, 0)} />; };
export const Rosquita = entero(() => rosca(9, 8).img, 'rosca');
export const Trozo = entero(() => rebanada(20, 1), 'rebanada');
