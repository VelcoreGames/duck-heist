// Las acciones de los menús sobre un motor de prueba.
import { crearAcciones } from '../menus/acciones';
import type { GameEngine } from '../game/engine';

export const crearAccionesDePrueba = (e: GameEngine) => crearAcciones(e, { refrescar() {}, pantallaCompleta() {} });
