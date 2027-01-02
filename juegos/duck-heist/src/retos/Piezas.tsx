// Las piezas de los retos que usan la partida, las presentaciones y los menús.
import { memo } from 'react';
import { Lienzo } from '../menus/dibujos';
import type { Reto } from './retos';

const LISTON = ['.rr...bb.', '.rrr.bbb.', '..rr.bb..', '..ooooo..', '.oyyyyyo.', 'oyyygyyyo', 'oyygggyyo', 'oyyygyyyo', '.oyyyyyo.', '..ooooo..'];
const COLORES = { va: { r: '#e8455a', b: '#4d6bc4', y: '#ffd45e', g: '#e09a2e' }, ya: { r: '#e8455a', b: '#4d6bc4', y: '#fff3a8', g: '#ffffff' }, no: { r: '#8d88b3', b: '#666089', y: '#a79bc4', g: '#666089' } } as const;
/** La medallita del reto: dorada mientras va, encendida al cumplirlo y gris si se perdió. */
export const Medallita = memo(function Medallita({ ancho, estado = 'va' }: { ancho: number; estado?: Reto['estado'] }) {
  return <Lienzo w={9} h={10} ancho={ancho} clave={'reto' + estado} pinta={c => { const q: Record<string, string> = { o: '#2b1d2e', ...COLORES[estado] }; LISTON.forEach((f, y) => [...f].forEach((k, x) => { if (q[k]) { c.fillStyle = q[k]; c.fillRect(x, y, 1, 1); } })); }} />;
});
