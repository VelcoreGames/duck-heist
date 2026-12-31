import { createContext, useContext } from 'react';
import type { GameEngine } from '../game/types';
import type { Acciones } from './acciones';
import type { Mando } from './mando';

export type Entrada = 'teclado' | 'control' | 'dedos';
export interface CtxMenus {
  e: GameEngine; a: Acciones; mando: Mando;
  movil: boolean; amplio: boolean;
  entrada: Entrada; teclas: boolean; quieto: boolean;
  /** Tamaño de la ventana en píxeles de diseño (los mismos de menus.css). */
  ancho: number; alto: number;
  /** Lo que mide en pantalla un píxel de diseño. */
  u: number;
}
export const Ctx = createContext<CtxMenus | null>(null);
export function useMenus(): CtxMenus { const c = useContext(Ctx); if (!c) throw new Error('Falta Menus alrededor'); return c; }
