// Un consejo por jefe, y tiene que ser cierto: es el del primer ataque que hace, y se lee antes de que lo haga.
// src/jefes/revisa.ts lo comprueba con el motor: si cambia un ataque, avisa.
import { fichaDe } from '../jefes/estilos';
import { piezasDe, planDe } from '../jefes/mente';
import { BOSSES, MINIBOSSES, SUBBOSSES } from '../game/bossExpansion';

export const POR_ATAQUE: Record<string, string> = {
  // Pesos pesados
  pisoton: 'Azota la pata y levanta una onda de polvo: crúzala por los huecos.',
  mazazo: 'Levanta el arma y parte el piso derecho hacia ti: hazte a un lado a tiempo.',
  brinco: 'Se te avienta encima. Su sombra te sigue: cuando se quede quieta, quítate.',
  hombro: 'Embiste y no sabe frenar: esquiva de lado. Si choca se marea y le duele más.',
  aventon: 'Avienta todo lo que trae en la mano: camina de lado mientras jala el brazo.',
  grito: 'Grita y le llega ayuda: acaba primero con ella.',
  // Guardia de Acero
  tajo: 'Tira tajos en arco, uno tras otro: aléjate, o date la vuelta hasta su espalda.',
  estocada: 'Se clava derecho hacia ti: hazte a un lado en cuanto junte el arma al cuerpo.',
  muro: 'Cruza la sala con una fila de lanzas: corre al único hueco antes de que llegue.',
  lluvia: 'Hace llover lanzas: muévete de los círculos y no regreses al mismo lugar.',
  guardia: 'De frente no le entra nada. Rodéalo, y cuando baje la guardia tírale con todo.',
  molinete: 'Da vueltas persiguiéndote: corre en círculo. Al final se marea y le duele más.',
  // Máquinas de guerra
  rafaga: 'Barre la sala con su cañón: cruza en contra de la ráfaga, no te vayas con ella.',
  misiles: 'Te manda misiles a donde estás y a donde vas: cambia de rumbo a cada rato.',
  laser: 'Su láser da la vuelta a la sala: corre por delante o esquiva a través de él.',
  garra: 'Dispara la garra en línea recta: hazte a un lado y tírale mientras la recoge.',
  arrolla: 'Te echa la máquina encima y deja aceite ardiendo: esquiva de lado y no lo pises.',
  drones: 'Suelta drones: acaba primero con ellos.',
  // Maldición del Pan
  zarpazo: 'Da zarpazos, uno de cada lado: no te le acerques hasta que termine.',
  grietas: 'Abre el piso en rayos de lava: párate entre dos grietas y espera a que se apaguen.',
  escupe: 'Escupe masa que se queda ardiendo en el piso: no te dejes encerrar.',
  manos: 'Le salen manos al piso, justo donde estás: no dejes de caminar.',
  aparece: 'Se hunde y sale junto a ti: el humo morado dice dónde. Aléjate de ahí.',
  absorbe: 'Te jala hacia su pecho: corre para el otro lado. Mientras jala, le duele más.',
  // Rudos del ring
  reta: 'Posa para su público y suelta estrellas en círculo: pasa por los huecos.',
  plancha: 'Se echa desde las cuerdas: quítate del círculo. Si falla, se queda tirado.',
  rebote: 'Rebota en las cuerdas a toda velocidad: esquiva de lado. Al final se marea.',
  silla: 'Avienta sillas que rebotan en la pared: cuídate de las que van de regreso.',
  relevo: 'Llama a su pareja, que cruza la sala corriendo: sal de la franja roja.',
  // El Cochinito
  rueda: 'Se hace bolita y rueda de pared a pared: esquiva de lado. Mareado, le duele más.',
  chorro: 'Escupe un chorro de monedas que barre la sala: crúzalo, no corras delante de él.',
  sacudida: 'Se sacude y llueven monedas: muévete de las marcas y no regreses al mismo lugar.',
  senton: 'Brinca y se te sienta encima: quítate de su sombra, y luego de las monedas que tira.',
  traga: 'Se quiere tragar todo: corre para el otro lado y tírale, que así le duele más.',
};

const PROPIO: Record<string, string> = {
  el_maletero: 'Rómpele una maleta a su pared y pasa por ahí. La que brilla trae premio.',
  la_inspectora: 'Tu boleto trae una fila: al silbatazo, párate en ella. Perfora todas las demás.',
  chef_campana: 'Fíjate cuál campana echa humo y no la pierdas: esa rómpela. Las otras truenan.',
  el_maquinista: 'Tírale a las palancas. El freno lo estampa si está parado frente a la caldera.',
  bread_banker: 'Primero tienes que romperle la máquina. Luego a él. Y luego a lo que trae adentro.',
};
/** El primer ataque que hace. */
export const primero = (tipo: string) => planDe({ bossType: tipo, bossPhase: 0, bossParts: piezasDe(tipo, 100) })[0];
export const consejoDe = (tipo: string): string => BOSSES[tipo] || SUBBOSSES[tipo] || MINIBOSSES[tipo] ? PROPIO[tipo] ?? POR_ATAQUE[primero(tipo)] ?? '' : '';
/** De qué familia de pelea es, como se dice en la presentación. */
export { NOMBRE_ESTILO } from '../jefes/estilos';
export const estiloDe = (tipo: string) => fichaDe(tipo).estilo;
