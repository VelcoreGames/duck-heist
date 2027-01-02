// Las pantallas del juego. Cada una se baja cuando se usa; la entrada es la única que viene desde el principio.
import { createContext } from 'react';
import { Abanico } from './piezas/Abanico';
import { perezosa } from './perezosa';
import type { Tipo } from './tipos';
import { saltarGuia } from './vistas';

export const Crear = perezosa(() => import('./pantallas/Crear').then(m => m.Crear));
export const Espera = perezosa(() => import('./pantallas/Espera').then(m => m.Espera));
export const Mesa = perezosa(() => import('./pantallas/Mesa').then(m => m.Mesa));
export const Turnos = perezosa(() => import('./pantallas/Turnos').then(m => m.Turnos));
export const Rondas = perezosa(() => import('./pantallas/Rondas').then(m => m.Rondas));
export const Ultima = perezosa(() => import('./pantallas/Ultima').then(m => m.Ultima));
export const Baraja = perezosa(() => import('./pantallas/Baraja').then(m => m.Baraja));
export const Final = perezosa(() => import('./pantallas/Final').then(m => m.Final));
export const Historial = perezosa(() => import('./pantallas/Historial').then(m => m.Historial));
export const UnCelular = perezosa(() => import('./pantallas/UnCelular').then(m => m.UnCelular));
export const OirSonidos = perezosa(() => import('./pantallas/OirSonidos').then(m => m.OirSonidos));
export const Portada = perezosa(() => import('./piezas/Portada').then(m => m.Portada), <Abanico />, () => {});
// Estas salen encima de otra pantalla: si no llegan, no estorban.
export const Guia = perezosa(() => import('./pantallas/Guias').then(m => m.Guia), null, p => { saltarGuia(p.tipo); p.alTerminar(); });
export const HojaGuias = perezosa(() => import('./pantallas/HojaGuias').then(m => m.HojaGuias), null, p => p.alCerrar());

/** Cómo va Zafo: solo la abre quien hizo el juego. */
export const ComoVa = perezosa(() => import('./pantallas/ComoVa').then(m => m.ComoVa), null, p => p.alCerrar());
export const HojaHistorial = perezosa(() => import('./pantallas/Historial').then(m => m.HojaHistorial), null, p => p.alCerrar());

export const CON_BARAJA: Tipo[] = ['veintiuna', 'siete', 'mayor', 'poker', 'caballos', 'mentirosa', 'burro', 'loteria', 'rey', 'piramide', 'autobus', 'pirinola', 'presidente', 'dudo', 'conquian', 'memorama', 'papelitos', 'rummy'];
/** Dónde se juega cada uno, para irla bajando mientras esperan. */
export const pantallaDe = (t: Tipo) => (t === 'verdad' ? Turnos : t === 'ultima' || t === 'piedad' ? Ultima : CON_BARAJA.includes(t) ? Baraja : ['clasico', 'turbo', 'infinito', 'caliente'].includes(t) ? Mesa : Rondas);

/** Si en este momento se está explicando el juego: lo demás que sale solo espera su turno. */
export const Explicando = createContext(false);
