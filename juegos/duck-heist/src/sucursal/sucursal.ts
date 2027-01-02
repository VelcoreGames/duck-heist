// La sucursal: el atraco corto. Tres pisos, sin fuga: al romper al Cochinito se agarran sus ahorros y ya ganaste.
import type { RoomContent } from '../game/types';
import { lugarPan } from '../atraco/fuga';

/** Monedas que paga. El banco da cien y el tren sesenta: esto dura la tercera parte y no tiene fuga. */
export const AHORROS = 20;
/** Dónde queda la bolsa, sin tapar el premio del jefe. */
export const lugarAhorros = (c: RoomContent) => lugarPan(c);
export const TARJETA_AHORROS = 'Lo que guardó toda la cuadra. Te lo llevas y sales por la puerta de enfrente.';
