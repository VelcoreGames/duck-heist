// Quién cuida cada lugar y con qué facha. Cada piso del banco y cada tramo del tren trae uno de los cinco estilos;
// los guardias comunes lo visten completo y los que solo salen en un lugar conservan siempre el suyo.
import { ASALTO } from './asalto';
import { CUERDA } from './cuerda';
import { JAURIA } from './jauria';
import { NUEVA } from './nueva';
import { PAN } from './pan';
import type { Cuadro, Dibujo } from './taller';

export const ESTILOS = ['nueva', 'asalto', 'jauria', 'pan', 'cuerda'] as const;
export type EstiloGuardia = (typeof ESTILOS)[number];
export const DIBUJOS: Record<EstiloGuardia, Cuadro> = { nueva: NUEVA, asalto: ASALTO, jauria: JAURIA, pan: PAN, cuerda: CUERDA };
export const NOMBRE_GUARDIA: Record<EstiloGuardia, string> = { nueva: 'Nueva guardia', asalto: 'Grupo de asalto', jauria: 'La jauría', pan: 'Pan dulce armado', cuerda: 'Juguetes de cuerda' };
/** Pisos del banco del 0 al 5; tramos del tren del 10 al 13; la sucursal del 20 al 22. */
const LUGAR: Record<number, EstiloGuardia> = { 0: 'nueva', 1: 'asalto', 2: 'jauria', 3: 'pan', 4: 'cuerda', 5: 'nueva', 10: 'cuerda', 11: 'jauria', 12: 'pan', 13: 'asalto', 20: 'pan', 21: 'nueva', 22: 'cuerda' };
export const estiloDePiso = (piso: number): EstiloGuardia => LUGAR[piso] ?? ESTILOS[Math.abs(Math.floor(piso)) % 5];
/** En el Atraco sin fin la guardia cambia cada cinco rondas. */
export const estiloDeRonda = (ronda: number): EstiloGuardia => ESTILOS[Math.floor((Math.max(1, ronda) - 1) / 5) % 5];

/** Los que salen en cualquier lugar: van dibujados en los cinco estilos. */
export const COMUNES = ['policia_pato', 'policia_rapido', 'policia_porra', 'security_pigeon', 'guard_goose', 'policia_escopeta', 'policia_antidisturbios', 'ganso_k9', 'policia_francotirador', 'policia_granadero', 'evil_croissant', 'dron_policial', 'policia_capitan', 'banker_chicken', 'camara_movil', 'security_camera'];
/** Dónde vive cada uno: su estilo cuando el del lugar no lo trae, y el que enseñan la Colección y los menús. */
const CASA: Record<string, EstiloGuardia> = {
  guardia_real: 'nueva', cisne_gala: 'nueva', carbonero: 'asalto', guardagujas: 'asalto', revisor: 'jauria', dormilon: 'jauria', policia_medico: 'pan', toaster_turret: 'pan', mesero: 'pan', gallo_sarten: 'pan', rolling_bagel: 'pan',
  caja_fuerte: 'cuerda', gemelo_laser: 'cuerda', robot_cajero: 'cuerda', torreta_banco: 'cuerda', cargador: 'cuerda', cartera: 'cuerda', policia_antidisturbios: 'asalto', dron_policial: 'asalto', policia_francotirador: 'asalto', camara_movil: 'asalto', security_camera: 'asalto', evil_croissant: 'pan', policia_granadero: 'pan', ganso_k9: 'jauria', policia_escopeta: 'jauria',
};
export const casaDe = (tipo: string): EstiloGuardia => CASA[tipo] ?? 'nueva';
/** En qué estilos existe. */
export const fachasDe = (tipo: string): EstiloGuardia[] => ESTILOS.filter(e => DIBUJOS[e][tipo]);
/** El estilo con el que sí tiene dibujo. */
export const visteDe = (tipo: string, estilo?: string): EstiloGuardia => { const e = estilo as EstiloGuardia; return e && DIBUJOS[e]?.[tipo] ? e : casaDe(tipo); };
export const dibujoDe = (tipo: string, estilo?: string): Dibujo | undefined => DIBUJOS[visteDe(tipo, estilo)][tipo];

/** Cómo se llama en cada estilo. Su oficio y su ficha son los mismos. */
export const APODO: Record<EstiloGuardia, Record<string, string>> = {
  nueva: {}, asalto: { evil_croissant: 'Cuernito blindado', dron_policial: 'Dron de alas', camara_movil: 'Cámara araña' },
  jauria: { policia_pato: 'Bulldog', policia_rapido: 'Liebre', policia_porra: 'Gorila', security_pigeon: 'Cuervo', guard_goose: 'Avestruz', policia_escopeta: 'Jabalí', policia_antidisturbios: 'Rinoceronte', ganso_k9: 'Lobo', policia_francotirador: 'Halcón', policia_granadero: 'Zorrillo', evil_croissant: 'Armadillo', rolling_bagel: 'Erizo', dron_policial: 'Murciélago', policia_capitan: 'León', banker_chicken: 'Mapache', camara_movil: 'Suricata', security_camera: 'Suricata vigía' },
  pan: { policia_pato: 'Bolillo', policia_rapido: 'Polvorón', policia_porra: 'Rol de canela', security_pigeon: 'Garibaldi', guard_goose: 'Pan de muerto', policia_escopeta: 'Mantecada', policia_antidisturbios: 'Concha', ganso_k9: 'Marranito', policia_francotirador: 'Churro', policia_granadero: 'Dona', evil_croissant: 'Cuernito', dron_policial: 'Oreja', policia_capitan: 'Pastel', banker_chicken: 'Pan de caja', camara_movil: 'Ojo de buey', security_camera: 'Ojo de buey vigía' },
  cuerda: { policia_pato: 'Pato de cuerda', policia_rapido: 'Ratón de cuerda', policia_porra: 'Cascanueces', security_pigeon: 'Pajarito de lata', guard_goose: 'Dinosaurio de lata', policia_escopeta: 'Vaquero de lata', policia_antidisturbios: 'Robot', ganso_k9: 'Perro de resorte', policia_francotirador: 'Soldadito', policia_granadero: 'Caja sorpresa', evil_croissant: 'Cuernito con ruedas', rolling_bagel: 'Trompo', dron_policial: 'Helicóptero', policia_capitan: 'General de lata', banker_chicken: 'Alcancía', camara_movil: 'Cámara de cuerda', security_camera: 'Cámara de tripié' },
};
/** Los otros momentos que ya tenían nombre propio: de quién son y qué tan abiertos van. */
export const MOMENTO: Record<string, [string, number]> = { caja_abierta: ['caja_fuerte', 1], cargador_solo: ['cargador', 1], dormilon_dormido: ['dormilon', 1], mesero_panza: ['mesero', 1], gallo_alto: ['gallo_sarten', 0], guardagujas_rojo: ['guardagujas', 1] };
