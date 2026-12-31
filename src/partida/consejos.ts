// Un consejo por jefe, y tiene que ser cierto. Los que pelean con lista de ataques reciben el del primer
// ataque que hacen; los 14 clásicos tienen coreografía propia y el suyo está escrito a mano.
// revisaPresentaciones.tsx lo comprueba con el motor: si cambia un ataque, avisa.
import { BOSSES, MINIBOSSES, SUBBOSSES } from '../game/bossExpansion';

const POR_ATAQUE: Record<string, string> = {
  fan: 'Abre su tiro en abanico: rodéalo, no te le pongas de frente.',
  ring: 'Dispara en círculo: pasa por los huecos en vez de correr hacia atrás.',
  spiral: 'Suelta dos anillos que giran al revés: espera el hueco, no corras.',
  crossfire: 'Abre dos abanicos, uno a cada lado de ti: no corras hacia ellos.',
  cage: 'Te rodea de fuego: sal por un hueco y no regreses.',
  mines: 'Marca círculos alrededor de ti: sal antes de que caigan.',
  lanes: 'Bombardea una franja que cruza la sala: aléjate del centro.',
  rush: 'Embiste en línea recta: esquiva de lado, nunca hacia atrás.',
  summon: 'Llama refuerzos: acaba primero con ellos.',
  sniper: 'Tira pocas balas, pero muy rápidas: no camines en línea recta.',
  nova: 'Marca círculos a su alrededor y explotan: pelea de lejos.',
  warp: 'Se esfuma y aparece lejos de ti, ya tirando: búscalo de inmediato.',
};

const PROPIO: Record<string, string> = {
  el_maletero: 'Rómpele una maleta a su pared y pasa por ahí. La que brilla trae premio.',
  la_inspectora: 'Tu boleto trae una fila: al silbatazo, párate en ella. Perfora todas las demás.',
  chef_campana: 'Fíjate cuál campana echa humo y no la pierdas: esa rómpela. Las otras truenan.',
  el_maquinista: 'Tírale a las palancas. El freno lo estampa si está parado frente a la caldera.',
  head_baker: 'Primero explota todo a su alrededor y luego embiste: no te le acerques.',
  el_auditor: 'Marca cuatro círculos a tu alrededor: quédate entre ellos y esquiva sus monedas.',
  ganso_antidisturbios: 'Su escudo detiene tus balas de frente: esquiva la embestida y tírale de lado.',
  cajero_3000: 'Tira a tus dos lados a la vez: no corras hacia ahí. Rómpele los cañones y pierde fuerza.',
  captain_honk: 'Pide refuerzos por radio: rómpele el radio y ya no llegan.',
  comisario_pico_duro: 'Embiste y dispara al mismo tiempo: esquiva de lado, nunca hacia atrás.',
  toaster_9000: 'Explota todo a su alrededor. Rómpele las esferas de los lados y pierde fuerza.',
  general_ganso: 'Embiste y luego abre su tiro en abanico: esquiva de lado y no te pongas de frente.',
  don_levadura: 'Explota todo a su alrededor y luego llama refuerzos: pelea de lejos.',
  director_seguridad: 'Manda drones y cámaras: rómpele la cámara de arriba y ya no llegan.',
  tax_collector: 'Embiste, avienta portafolios y marca el piso frente a ti: muévete de lado.',
  sargento_migajas: 'Tira escopetazos o embiste: muévete de lado y acaba pronto con sus refuerzos.',
  dron_centinela: 'Dispara en círculo o en ráfaga, y llama drones: no dejes de moverte.',
  panadero_loco: 'Embiste o hace explotar todo a su alrededor: pelea de lejos y esquiva de lado.',
};

export function consejoDe(tipo: string): string {
  const def = BOSSES[tipo] ?? SUBBOSSES[tipo] ?? MINIBOSSES[tipo];
  // Los que no se mueven nunca embisten: en ese turno se quedan plantados y tiran en abanico.
  const ataque = def?.pattern?.sequence[0] ?? '', hace = ataque === 'rush' && def?.stationary ? 'fan' : ataque;
  return PROPIO[tipo] ?? POR_ATAQUE[hace] ?? '';
}
