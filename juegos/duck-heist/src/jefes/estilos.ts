// Quién es quién entre los jefes: su estilo, su cabeza, su sombrero, su arma y su cuerpo. Los colores salen de su ficha de siempre.
import { bossDef, MINIBOSSES, SUBBOSSES } from '../game/bossExpansion';
import type { Enemy } from '../game/types';

export type Estilo = 'pesados' | 'acero' | 'maquinas' | 'maldicion' | 'lucha' | 'alcancia';
/** Los cinco que se reparten por el banco. El de la sucursal es de un solo jefe y va aparte. */
export const ESTILOS: Estilo[] = ['pesados', 'acero', 'maquinas', 'maldicion', 'lucha'];
export const NOMBRE_ESTILO: Record<Estilo, string> = { pesados: 'Pesos pesados', acero: 'Guardia de Acero', maquinas: 'Máquinas de guerra', maldicion: 'Maldición del Pan', lucha: 'Rudos del ring', alcancia: 'Alcancía de barro' };
export type Cabeza = 'pato' | 'ganso' | 'gallo' | 'paloma' | 'buho' | 'tostada' | 'bagel' | 'croissant' | 'brioche' | 'baguette' | 'masa' | 'candado' | 'cajero' | 'moneda' | 'dron' | 'horno';
export type Sombrero = 'nada' | 'gorra' | 'militar' | 'copa' | 'chef' | 'corona' | 'birrete' | 'monoculo';
export type Arma = 'nada' | 'mazo' | 'hacha' | 'llave' | 'espada' | 'lanza' | 'rodillo' | 'tolete' | 'portafolio' | 'baston' | 'cadena' | 'guadana' | 'sarten' | 'campana' | 'silla' | 'canon' | 'gatling' | 'misil' | 'laser';
/** Máquinas: cómo anda. Maldición: en qué quedó. */
export type Cuerpo = 'hombre' | 'patas' | 'orugas' | 'aranas' | 'vuela' | 'bestia' | 'espectro' | 'masa' | 'costra';
export type Nivel = 'mini' | 'sub' | 'boss' | 'final';
export interface Ficha { id: string; estilo: Estilo; cabeza: Cabeza; sombrero: Sombrero; arma: Arma; cuerpo: Cuerpo; nivel: Nivel; /** Color del traje, color del detalle. */ a: string; b: string; familia: string; /** Un número suyo, para que dos parecidos no salgan iguales. */ dado: number; /** Qué lugar le toca entre los de su estilo y su nivel. */ orden: number }

// id: estilo, cabeza, sombrero, arma, cuerpo. En cada piso van dos de cada estilo por nivel.
const TABLA = `
tax_collector pesados ganso copa portafolio
sargento_migajas acero pato nada hacha
dron_centinela maquinas dron nada laser vuela
panadero_loco lucha brioche chef rodillo
cobrador_nocturno pesados paloma copa cadena
teniente_tostada acero tostada nada lanza
sabueso_de_caja maldicion candado nada nada bestia
cajero_fantasma maldicion cajero nada guadana espectro
inspectora_miga lucha paloma nada silla
granadero_mantequilla maquinas brioche militar misil orugas
chef_de_guardia pesados gallo chef sarten
dron_avispa maquinas dron nada gatling vuela
cabo_candado acero candado nada llave
corredor_de_valores lucha moneda nada nada
ganso_de_cobranza lucha ganso nada silla
tostador_tactico maquinas tostada nada canon patas
contador_rojo pesados gallo copa portafolio
hornero_fugitivo maldicion horno nada nada costra
centinela_boveda acero buho nada lanza
patrullero_brioche maldicion brioche gorra nada bestia
alguacil_bagel acero bagel nada mazo
robot_cobrador maquinas cajero nada gatling patas
inspector_glaseado maldicion masa copa nada masa
guardia_moneda acero moneda nada espada
agente_croissant pesados croissant gorra tolete
liquidador_de_pan pesados ganso copa hacha
dron_buitre maquinas dron nada misil vuela
sargento_horno lucha horno nada nada
cerrajero_negro maldicion candado nada guadana espectro
interventor_manteca lucha pato nada silla
ganso_cerrojo acero ganso nada mazo
repostero_balistico maquinas gallo chef misil orugas
visor_de_boveda maquinas buho nada laser aranas
cobrador_dorado pesados moneda copa cadena
caporal_centeno lucha baguette nada nada
dron_cerbero maldicion dron nada guadana espectro
alguacil_deposito pesados paloma militar tolete
fiscal_del_pan acero gallo nada mazo
guardia_fortuna lucha pato nada campana
vigilante_levadura maldicion masa nada nada masa
verdugo_del_ticket maldicion paloma nada guadana espectro
centinela_termico maquinas horno nada canon orugas
brigadier_baguette acero baguette nada lanza
cazador_de_claves pesados buho copa llave
ganso_de_reserva lucha ganso nada nada
operador_central maquinas pato gorra laser patas
pastelero_de_choque pesados brioche chef rodillo
corredor_platino lucha moneda nada silla
head_baker maldicion brioche chef nada costra
el_auditor pesados gallo monoculo mazo
ganso_antidisturbios acero ganso nada mazo
cajero_3000 maquinas cajero nada canon patas
interventor_general pesados ganso militar portafolio
mariscal_tostada acero tostada nada espada
custodio_boveda maquinas buho nada laser aranas
maestra_horno lucha horno chef nada
comandante_caja lucha pato nada silla
auditor_espectral maldicion gallo corona guadana espectro
coloso_antidisturbios lucha ganso nada campana
terminal_omega maquinas cajero nada laser orugas
prefecto_migajas pesados paloma militar tolete
chef_incendiario maldicion horno chef nada costra
inspector_de_oro acero moneda nada mazo
guardian_cerbero maldicion candado nada nada bestia
coronel_centeno acero baguette nada lanza
notario_negro pesados buho copa mazo
dron_arconte maquinas dron nada misil vuela
hornero_de_hierro lucha horno nada campana
alguacil_capital acero ganso nada hacha
cobrador_supremo pesados ganso copa cadena
muralla_ganso lucha ganso nada nada
protocolo_sigma maquinas dron nada gatling aranas
tesorero_roto maldicion moneda corona nada bestia
verdugo_brioche acero brioche nada hacha
maestro_candado pesados candado copa llave
interventora_escarlata lucha paloma nada silla
bastion_caja maquinas cajero nada canon orugas
ingeniero_horno maldicion masa nada nada masa
canciller_miga pesados paloma copa baston
auditor_cero maldicion gallo nada guadana espectro
leviatan_deposito maquinas candado nada canon orugas
general_bagel acero bagel nada espada
oraculo_cajero maquinas cajero nada laser patas
jefe_de_turno lucha pato nada silla
comisaria_glaseado pesados brioche gorra rodillo
ariete_boveda acero candado nada mazo
fiscal_mayor lucha gallo nada campana
custodio_umbra maldicion buho nada guadana espectro
magistrado_del_pan pesados gallo birrete mazo
arquitecta_de_boveda maquinas buho nada laser aranas
mariscal_de_harina acero baguette nada espada
nucleo_cajero maquinas cajero nada gatling vuela
prefecta_antidisturbios acero pato nada mazo
tesorera_real lucha moneda corona nada
maestro_de_turno_negro lucha gallo nada silla
abadesa_levadura maldicion masa corona nada masa
captain_honk pesados ganso militar tolete
comisario_pico_duro acero pato nada hacha
toaster_9000 maquinas tostada nada canon vuela
general_ganso acero ganso nada espada
don_levadura maldicion masa copa nada masa
director_seguridad maquinas dron nada laser aranas
mariscal_boveda lucha candado nada campana
reina_caja_fuerte lucha moneda corona nada
almirante_migaja pesados paloma militar cadena
gobernador_tostado maldicion tostada copa nada bestia
baron_del_cobro pesados ganso copa portafolio
arquitecto_horno maquinas horno nada canon orugas
comandante_omega maquinas dron nada misil patas
dama_del_candado acero candado nada llave
patriarca_brioche lucha brioche corona silla
general_deposito pesados pato militar mazo
duque_moneda maldicion moneda copa nada bestia
maestre_antidisturbios acero ganso nada mazo
oraculo_boveda maldicion buho nada guadana espectro
forjador_de_pan lucha horno nada campana
canciller_honk pesados ganso copa baston
emperador_cajero maquinas cajero corona gatling patas
reina_levadura maldicion masa corona nada masa
titan_del_sello pesados gallo birrete mazo
director_omega maquinas dron nada laser orugas
mariscal_dorado acero moneda nada espada
profeta_del_horno maldicion horno nada guadana espectro
leviatan_financiero lucha gallo nada nada
duquesa_cerrojo acero candado nada lanza
regente_bagel lucha bagel corona silla
general_caja_negra maquinas candado nada misil orugas
arconte_del_pan maldicion croissant corona nada costra
gran_auditor pesados gallo monoculo mazo
soberano_tostada maquinas tostada corona laser aranas
monarca_boveda lucha buho corona campana
comandante_absoluto pesados pato militar tolete
tesorero_inmortal maldicion moneda corona guadana espectro
guardian_del_nucleo acero candado nada lanza
ministro_de_hierro acero ganso nada mazo
rey_de_las_migajas lucha paloma corona silla
gran_mariscal_honk pesados ganso militar hacha
madre_de_la_boveda maldicion candado corona nada costra
zar_del_capital lucha moneda corona campana
rector_del_horno maquinas horno copa canon patas
primer_auditor acero gallo nada mazo
centurion_omega maquinas dron nada gatling aranas
gran_comisaria lucha ganso gorra silla
bastion_imperial acero pato nada mazo
bread_banker maquinas pato copa canon patas
el_maletero lucha pato gorra nada
la_inspectora acero paloma gorra baston
chef_campana maldicion gallo chef nada costra
el_maquinista maquinas ganso gorra canon patas
el_cochinito alcancia moneda nada nada`;
const RAZA = new Map(TABLA.trim().split('\n').map(l => { const [id, estilo, cabeza, sombrero, arma, cuerpo] = l.trim().split(' '); return [id, { estilo, cabeza, sombrero, arma, cuerpo: cuerpo ?? 'hombre' }] as const; }));
export const TODOS = [...RAZA.keys()];
/** Color de la ropa y del detalle. Cada familia tiene los suyos y a cada quien le toca uno, para que dos del mismo piso no salgan iguales. */
const TONOS: Record<string, [string, string][]> = {
  finance: [['#2f8f78', '#ffd45e'], ['#8a2f4a', '#ffd45e'], ['#4a55a8', '#ff8a5a'], ['#6a4a8f', '#7de0c0']], war: [['#6f8060', '#e8705a'], ['#8a6a48', '#ffc648'], ['#4f6b7f', '#ff9a4a'], ['#7a4448', '#ffd45e']], tech: [['#4a7bd0', '#5ae0ff'], ['#7f8cb0', '#ff5a7a'], ['#2f9a9a', '#ffd45e'], ['#8a5ad0', '#7dffb0']], bakery: [['#d9483c', '#ffd45e'], ['#2f7fd0', '#ffd45e'], ['#3f9a5f', '#ffb04a'], ['#b0529a', '#ffe08a']],
  command: [['#3a62c8', '#ffd45e'], ['#b03448', '#ffd45e'], ['#2b7f8a', '#ffb04a'], ['#5a4ab0', '#ff8ac0']], riot: [['#4a5f9a', '#ffb04a'], ['#c0442f', '#ffd45e'], ['#3f8f6a', '#ffe08a'], ['#7a4a9a', '#5ae0ff']], wealth: [['#7a2f8f', '#ffd45e'], ['#a02f4a', '#ffd45e'], ['#2f6f5a', '#ffd45e'], ['#2f4f9f', '#ffd45e']], vault: [['#4f6a9a', '#ffc648'], ['#9a5a2f', '#ffe08a'], ['#8a2f5f', '#ffc648'], ['#3f8a8a', '#ffc648']],
};
const guardadas = new Map<string, Ficha>(), turno = new Map<string, number>(); { const van = new Map<string, number>(); for (const id of TODOS) { const k = fam(id); turno.set(id, van.get(k) ?? 0); van.set(k, (van.get(k) ?? 0) + 1); } }
const ordenes = new Map<string, number>(); const nivelDe = (id: string): Nivel => id === 'bread_banker' ? 'final' : MINIBOSSES[id] ? 'mini' : SUBBOSSES[id] ? 'sub' : 'boss';
function fam(id: string) { return bossDef(id)?.family ?? 'command'; }
const suma = (s: string) => [...s].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);
/** La ficha de ese jefe. Uno que no esté en la lista sale de peso pesado, para que siempre haya a quién pelear. */
export function fichaDe(id: string, nivel?: Nivel): Ficha {
  const k = id + (nivel ?? ''); let f = guardadas.get(k); if (f) return f; const z = RAZA.get(id) ?? { estilo: 'pesados', cabeza: 'pato', sombrero: 'gorra', arma: 'tolete', cuerpo: 'hombre' };
  if (!ordenes.size) { const van = new Map<string, number>(); for (const i of TODOS) { const q = RAZA.get(i)!.estilo + nivelDe(i); ordenes.set(i, van.get(q) ?? 0); van.set(q, (van.get(q) ?? 0) + 1); } }
  const tonos = TONOS[fam(id)] ?? TONOS.command, [a, b] = tonos[(turno.get(id) ?? 0) % tonos.length];
  guardadas.set(k, f = { id, ...z, nivel: nivel ?? nivelDe(id), a, b, familia: fam(id), dado: suma(id), orden: ordenes.get(id) ?? 0 } as Ficha); return f;
}
/** Alto a la vista, lo que pisa y lo ancho que se ve. */
export const MEDIDA: Record<Nivel, { alto: number; pisa: number; ancho: number }> = { mini: { alto: 88, pisa: 30, ancho: 46 }, sub: { alto: 112, pisa: 38, ancho: 60 }, boss: { alto: 150, pisa: 48, ancho: 84 }, final: { alto: 168, pisa: 54, ancho: 98 } };
/** En qué anda ese jefe en esa fase. Las máquinas grandes revientan al final y sale a pie quien iba adentro; el Gran Jefe del Banco cambia dos veces. `fase` es la que lleva ya en esa forma. */
export function formaDe(id: string, fase = 0, nivel?: Nivel): { f: Ficha; fase: number; cual: number } {
  const f = fichaDe(id, nivel); if (f.nivel === 'final') return fase < 1 ? { f: otra(f, 'boveda', { estilo: 'maquinas', cuerpo: 'patas', arma: 'canon' }), fase: 0, cual: 0 } : fase < 2 ? { f: otra(f, 'gala', { estilo: 'pesados', cuerpo: 'hombre', arma: 'baston' }), fase: 0, cual: 1 } : { f: otra(f, 'pannegro', { estilo: 'maldicion', cuerpo: 'bestia', arma: 'nada' }), fase: 2, cual: 2 };
  return f.estilo === 'maquinas' && f.nivel === 'boss' && fase > 1 ? { f: otra(f, 'pie', { estilo: 'pesados', cuerpo: 'hombre', arma: f.dado % 2 ? 'nada' : 'mazo', nivel: 'sub' }), fase: 1, cual: 1 } : { f, fase, cual: 0 };
}
function otra(f: Ficha, como: string, con: Partial<Ficha>) { const k = `${f.id}:${como}`; let g = guardadas.get(k); if (!g) guardadas.set(k, g = { ...f, ...con }); return g; }
/** La alcancía es más ancha que los demás: se le tira al cuerpo entero. */
const GORDA = { alto: 150, pisa: 56, ancho: 106 };
export const medidaDe = (id: string, fase = 0) => { const { f } = formaDe(id, fase); return f.estilo === 'alcancia' ? GORDA : MEDIDA[f.nivel]; };
/** Medio ancho del chasis de una máquina y qué tan grande es su cañón, en medidas del dibujo. */
export const CHASIS: Record<Nivel, { an: number; e: number }> = { mini: { an: 33, e: .86 }, sub: { an: 39, e: 1 }, boss: { an: 50, e: 1.16 }, final: { an: 50, e: 1.16 } };
/** El eje del cañón de una máquina en la sala, y cuánto hay de ahí a la punta. */
export function codoDe(q: Pick<Enemy, 'x' | 'y' | 'size' | 'bossType' | 'bossPhase' | 'voltea'>) { const { f } = formaDe(q.bossType, q.bossPhase), { an, e } = CHASIS[f.nivel], z = MEDIDA[f.nivel].alto / 170, vuela = f.cuerpo === 'vuela'; return { x: q.x + q.size / 2 - (q.voltea ? -1 : 1) * (vuela ? 0 : an + 18) * z, y: q.y + q.size * .8 - (vuela ? 51 : 70) * z, l: 52 * e * z }; }
/** El cuerpo entero, para los tiros: los pies quedan en el centro de su caja y lo demás va hacia arriba. */
export function cuerpoDe(q: Pick<Enemy, 'x' | 'y' | 'size' | 'bossType' | 'alto' | 'bossPhase'>) { const m = medidaDe(q.bossType, q.bossPhase), x = q.x + q.size / 2, pies = q.y + q.size * .8 - (q.alto ?? 0), vuela = formaDe(q.bossType, q.bossPhase).f.cuerpo === 'vuela' ? m.alto * .26 : 0, alto = m.alto * .9 - vuela; /* El que vuela no tiene patas: debajo de él no hay nada. */ return { x, y: pies - vuela - alto / 2, rx: m.ancho / 2, ry: alto / 2 }; }
/** Lo más arriba que puede pararse su caja: la cabeza, con todo y sombrero, queda a la vista y debajo de su barra de vida. */
export function techoDe(q: Pick<Enemy, 'size' | 'bossType' | 'bossPhase'>) { const m = medidaDe(q.bossType, q.bossPhase); return m.alto * 1.04 + 8 - q.size * .8; }
