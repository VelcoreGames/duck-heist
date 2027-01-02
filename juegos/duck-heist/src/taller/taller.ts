// El taller: la mesa de la entrada de cada piso, donde las armas suben de nivel con migajas. El nivel va con el arma, no contigo:
// si la dejas en el suelo, ahí se queda como estaba. Al nivel 4 se le escoge uno de dos cambios, y eso ya no se deshace.
// Un arma mejorada es una copia de su ficha con otros números (`armaDe`); lo que no cabe en la ficha va en `hace` y lo cumple el motor.
import { CANVAS_WIDTH } from '../game/constants';
import { WEAPONS, type WeaponDef } from '../game/data';
import type { GameEngine, RoomContent } from '../game/types';
import { recargo } from '../sebusca/sebusca';
import { equivale } from '../tren/tren';

/** Lo que hace un arma cambiada y no es un número de su ficha. */
export interface Hace {
  /** Cada gatillazo suelta otro igual, estos cuadros después. */ repite?: number;
  /** A cuántos guardias atraviesa antes de detenerse. */ atraviesa?: number;
  /** Con cuánta fuerza sigue después de atravesar a cada uno. */ cansa?: number;
  /** Lo que tocan se prende. */ quema?: boolean;
  /** Cuánto más viven sus balas. */ vida?: number;
  /** Cuánto más grandes son. */ talla?: number;
  /** Nunca se calienta. */ frio?: boolean;
  /** Cada cuántos tiros grazna la pistola; ese pega el doble. */ graznido?: number;
  /** Al rebotar se va contra el guardia más cercano, y rebota también en los guardias. */ rumbo?: boolean;
  /** Del guardia que toca se refleja hacia otro. */ refleja?: boolean;
  /** Al rebotar vuelve a contar a los que ya atravesó. */ otraVez?: boolean;
  /** Explota con este radio, al tocar a alguien o donde se acaba. */ truena?: number;
  /** Cuánto pega esa explosión contra lo que pega la bala. */ trueno?: number;
  /** Su explosión avienta otros tantos panes que también explotan. */ racimo?: number;
  /** Al pegar se parte en dos que buscan a alguien más. */ parte?: boolean;
  /** El radio de su charco. */ charco?: number;
  /** Deja lumbre por donde pasa. */ estela?: boolean;
  /** Deja lumbre donde se acaba. */ lumbre?: boolean;
  /** Cuántas palomitas de más. */ familiar?: number;
  /** Las palomitas se pegan: qué tan lentos los deja y cuántos cuadros. */ pega?: [number, number];
  /** Hasta dónde brinca su chispazo. */ brinca?: number;
  /** Marea a quien le pega, estos cuadros, y no otra vez hasta que descanse. */ marea?: number;
  /** Al guardia que está entero le pega el triple. */ entero?: boolean;
  /** Cada golpe avienta su propio corte. */ vuela?: boolean;
  /** Cada golpe avienta un cuchillo. */ cuchillo?: boolean;
  /** La vuelta entera avienta migajas. */ migajas?: number;
  /** El guardia que sale volando tumba a los demás. */ bolos?: boolean;
  /** Hasta cuántas veces seguidas sube el golpe de los cuchillos. */ picadas?: number;
  /** En vez de empujar, jala. */ jala?: boolean;
  /** Mientras tritura, avienta masa que los hace lentos. */ salpica?: boolean;
}
export interface Cambio { nombre: string; dice: string; da?: (w: WeaponDef) => Partial<WeaponDef>; hace?: Hace }

export const NIVELES = 4;
/** Cuánto pega en cada nivel, contra lo que pegaba de fábrica. */
export const PEGA = [0, 1, 1.15, 1.3, 1.45];
/** Lo que cuesta llegar a cada nivel. */
export const PRECIO = [0, 0, 140, 320, 600];

const golpe = (k: number) => (w: WeaponDef) => ({ damage: w.damage * k });
const abanico = (n: number, k: number, spread: number) => (w: WeaponDef) => ({ projectileCount: n, damage: w.damage * k, spread });
const brazo = (k: Partial<NonNullable<WeaponDef['cerca']>>, mas: Partial<WeaponDef> = {}) => (w: WeaponDef) => ({ cerca: { ...w.cerca!, ...k }, ...mas });

/** Dos por arma: cambian cómo se juega con ella, no solo cuánto pega. */
export const CAMBIOS: Record<string, [Cambio, Cambio]> = {
  quack_blaster: [
    { nombre: 'Doble pico', dice: 'Dispara dos balas juntas.', da: w => ({ paralelo: 2, damage: w.damage * .62 }) },
    { nombre: 'Graznido seguido', dice: 'Cada tercer tiro empuja y pega el doble.', hace: { graznido: 3 } }],
  breadcrumb_shotgun: [
    { nombre: 'Pan que rebota', dice: 'Las migajas llegan más lejos y rebotan dos veces en las paredes.', da: () => ({ bounces: 2 }), hace: { vida: 1.7 } },
    { nombre: 'Dos cañones', dice: 'Cada gatillazo suelta dos disparos seguidos.', da: golpe(.66), hace: { repite: 6 } }],
  feather_gun: [
    { nombre: 'Plumas con filo', dice: 'Cada pluma atraviesa a dos guardias antes de detenerse.', da: golpe(1.1), hace: { atraviesa: 2 } },
    { nombre: 'Tres plumas', dice: 'Dispara tres plumas a la vez, en abanico.', da: abanico(3, .48, .15) }],
  bread_boomerang: [
    { nombre: 'Uno más al aire', dice: 'Puedes tener tres volando a la vez.', da: w => ({ enElAire: 3, damage: w.damage * .92 }) },
    { nombre: 'Tamaño familiar', dice: 'El doble de grande: pega más, empuja y es difícil fallar.', da: w => ({ damage: w.damage * 1.2, knockback: 3 }), hace: { talla: 2 } }],
  rubber_duck_cannon: [
    { nombre: 'Patitos con rumbo', dice: 'Rebotan también en los guardias y siempre van contra el más cercano.', hace: { rumbo: true } },
    { nombre: 'Patitos rellenos', dice: 'Explotan al tocar a alguien o donde se acaban.', hace: { truena: 44, trueno: .3 } }],
  baguette_launcher: [
    { nombre: 'Pan de racimo', dice: 'La explosión avienta cinco bolillos que también explotan.', hace: { racimo: 5 } },
    { nombre: 'Doble ración', dice: 'Dispara dos baguettes a la vez.', da: abanico(2, .68, .24) }],
  quack_laser: [
    { nombre: 'Espejo', dice: 'El rayo rebota en las paredes y del guardia que toca salta a otro.', da: w => ({ bounces: 1, damage: w.damage * 1.08 }), hace: { vida: 1.7, refleja: true } },
    { nombre: 'Rayo largo', dice: 'Atraviesa a todos los de la fila.', da: w => ({ piercing: true, damage: w.damage * 1.08 }) }],
  golden_egg_revolver: [
    { nombre: 'Tambor listo', dice: 'Pega con todo sin que sostengas el tiro.', da: w => ({ carga: undefined, fireRate: 24, damage: w.damage * .9 }) },
    { nombre: 'Doble yema', dice: 'Al pegar se parte en dos que buscan a otros guardias.', hace: { parte: true } }],
  tactical_toaster: [
    { nombre: 'Cuatro ranuras', dice: 'Cuatro panes a la vez, uno junto al otro.', da: w => ({ paralelo: 4, damage: w.damage * .64 }) },
    { nombre: 'Pan quemado', dice: 'A quien le da, se prende.', da: golpe(1.15), hace: { quema: true } }],
  egg_cannon: [
    { nombre: 'Huevos revueltos', dice: 'Deja un charco del doble de ancho.', da: golpe(1.15), hace: { charco: 50 } },
    { nombre: 'Media docena', dice: 'Dispara tres huevos en abanico.', da: abanico(3, .5, .19) }],
  baguette_sniper: [
    { nombre: 'Carambola', dice: 'Rebota dos veces y vuelve a pegar en cada vuelta.', da: () => ({ bounces: 2 }), hace: { otraVez: true, vida: 1.6 } },
    { nombre: 'Pulso firme', dice: 'Apunta en menos de la mitad del tiempo.', da: w => ({ carga: 12, damage: w.damage * .9 }) }],
  plasma_baker: [
    { nombre: 'Camino de lumbre', dice: 'La bola deja lumbre por todo su camino.', da: golpe(1.1), hace: { estela: true } },
    { nombre: 'Horno que truena', dice: 'Explota al tocar al primer guardia, sin detenerse.', hace: { truena: 70 } }],
  homing_crumbs: [
    { nombre: 'Bandada', dice: 'Salen de tres en tres.', da: abanico(3, .46, .5) },
    { nombre: 'No se rinden', dice: 'Atraviesan al guardia y buscan al que sigue, hasta tres.', da: golpe(1.05), hace: { atraviesa: 2, cansa: .45, vida: 1.4 } }],
  bread_sword: [
    { nombre: 'Barra larga', dice: 'Llega mucho más lejos y abre más el tajo.', da: w => brazo({ alcance: 50, arco: 2.8 }, { damage: w.damage * 1.05 })(w) },
    { nombre: 'Suelta migajas', dice: 'La vuelta entera avienta migajas para todos lados.', hace: { migajas: 12 } }],
  quack_katana: [
    { nombre: 'El corte vuela', dice: 'Cada tajo lanza su corte, que cruza la sala y parte las balas.', hace: { vuela: true } },
    { nombre: 'Doble filo', dice: 'Cada tajo trae otro de regreso.', da: golpe(.66), hace: { repite: 6 } }],
  dough_hammer: [
    { nombre: 'Temblor', dice: 'Sacude todo a tu alrededor, no solo lo de enfrente.', da: w => brazo({ alcance: 64, arco: Math.PI * 2 }, { damage: w.damage * 1.05 })(w) },
    { nombre: 'Brazo fuerte', dice: 'Pega mucho más seguido.', da: w => brazo({ tarda: 8 }, { fireRate: 30, damage: w.damage * .86 })(w) }],
  rolling_bat: [
    { nombre: 'Bolos', dice: 'El guardia que mandas a volar tumba a los que encuentra.', da: golpe(1.1), hace: { bolos: true } },
    { nombre: 'De home run', dice: 'Las balas que bateas se van contra los guardias, y abre más el golpe.', da: w => brazo({ balas: 'regresa', arco: 2.6 }, { damage: w.damage * 1.15 })(w) }],
  butter_knives: [
    { nombre: 'Cuchillos al aire', dice: 'Cada golpe avienta también un cuchillo.', hace: { cuchillo: true } },
    { nombre: 'Sin soltarlo', dice: 'El golpe seguido al mismo guardia sube hasta el triple.', hace: { picadas: 20 } }],
  giant_fork: [
    { nombre: 'Tridente', dice: 'También le pega a los que están a los lados.', da: w => brazo({ arco: 1.3 }, { damage: w.damage * 1.08 })(w) },
    { nombre: 'Lo enreda', dice: 'Jala hacia ti al que ensarta y lo deja mareado.', da: golpe(1.12), hace: { jala: true, marea: 40 } }],
  mixer_saw: [
    { nombre: 'Motor frío', dice: 'Ya no se calienta nunca.', hace: { frio: true } },
    { nombre: 'Salpica masa', dice: 'Mientras tritura, avienta masa que hace lentos a los guardias.', hace: { salpica: true } }],
  toothpick_crossbow: [
    { nombre: 'Tres palillos', dice: 'Dispara tres en abanico.', da: abanico(3, .5, .14) },
    { nombre: 'Primer piquete', dice: 'Al guardia que está entero también le pega el triple.', da: golpe(1.06), hace: { entero: true } }],
  brulee_torch: [
    { nombre: 'Llama larga', dice: 'El fuego llega mucho más lejos.', da: w => ({ projectileSpeed: w.projectileSpeed * 1.45, damage: w.damage * 1.12 }), hace: { vida: 1.25 } },
    { nombre: 'Deja lumbre', dice: 'El piso se queda ardiendo donde llega la llama.', da: golpe(1.1), hace: { lumbre: true } }],
  popcorn_pot: [
    { nombre: 'Bolsa familiar', dice: 'La olla avienta casi el doble de palomitas.', hace: { familiar: 7 } },
    { nombre: 'Con caramelo', dice: 'Las palomitas se pegan y hacen lentos a los guardias.', da: golpe(1.12), hace: { pega: [.5, 100] } }],
  zap_microwave: [
    { nombre: 'Extensión', dice: 'El chispazo brinca más lejos, hasta ocho guardias, y no pierde fuerza.', da: w => ({ salta: 7, damage: w.damage * 1.08 }), hace: { brinca: 190 } },
    { nombre: 'Toque', dice: 'El chispazo deja mareado un momento a quien toca.', da: golpe(1.1), hace: { marea: 30 } }],
};

export const nivelDe = (w: Pick<WeaponDef, 'nivel'> | null | undefined) => w?.nivel ?? 1;
/** El cambio que ya trae, si trae. */
export const cambioDe = (w: Pick<WeaponDef, 'id' | 'cambio'> | null | undefined): Cambio | undefined => w && w.cambio !== undefined ? CAMBIOS[w.id]?.[w.cambio] : undefined;

/** Un arma con ese nivel y ese cambio. Lo que no cuadre se corrige: viene de partidas guardadas y de otros aparatos. */
export function armaDe(id: string, nivel: unknown = 1, cambio?: unknown): WeaponDef {
  const w = WEAPONS[id], n = Math.max(1, Math.min(NIVELES, Math.floor(Number(nivel)) || 1)); if (n === 1) return { ...w };
  const con = { ...w, damage: w.damage * PEGA[n], nivel: n }; if (n < NIVELES) return con;
  const k = cambio === 1 ? 1 : 0, c = CAMBIOS[id][k]; return { ...con, ...c.da?.(con), cambio: k, ...(c.hace ? { hace: c.hace } : null) };
}
/** Las que encuentras más adelante ya vienen mejoradas: cambiar de arma no es empezar de cero. */
export const nivelDeHallazgo = (piso: number) => { const n = equivale(piso); return n >= 4 ? 3 : n >= 2 ? 2 : 1; };
/** La que trae ese hallazgo. Una que alguien dejó en el suelo conserva lo suyo. */
export const hallada = (e: GameEngine, id: string, q?: object | null): WeaponDef => e.gameMode === 'endless' ? armaDe(id) : armaDe(id, (q as { nivel?: number })?.nivel ?? nivelDeHallazgo(e.map.floorIndex), (q as { cambio?: number })?.cambio);

/** Con los dos huecos llenos, la que se queda en el piso si tomas esta: la que traes en la mano. Y en qué se nota el cambio, con su nivel ya contado. */
export function seQueda(e: GameEngine, nueva: WeaponDef) {
  const p = e.player, w = p.weapons.every(Boolean) ? p.weapons[p.activeWeapon] : null; if (!w) return null;
  const pega = nueva.bars.dmg * PEGA[nivelDe(nueva)] - w.bars.dmg * PEGA[nivelDe(w)], corre = nueva.bars.rate - w.bars.rate, llega = nueva.bars.range - w.bars.range;
  const l = [Math.abs(pega) >= .5 && `pega ${pega > 0 ? 'más' : 'menos'}`, corre && `es más ${corre > 0 ? 'rápida' : 'lenta'}`, llega && `llega ${llega > 0 ? 'más' : 'menos'} lejos`].filter(Boolean);
  return { id: w.id, nivel: nivelDe(w), dice: l.length ? `La nueva ${l.slice(0, -1).join(', ')}${l.length > 1 ? ' y ' : ''}${l[l.length - 1]}.` : 'La nueva es parecida.' };
}

/** Hay una tarjeta que espera respuesta: un objeto por cambiar o la mesa del taller. */
export const enTarjeta = (e: GameEngine) => !!(e.activeSwap || e.taller);

// ---- La mesa
/** Pegada a la pared, a la izquierda del elevador. */
export const MESA = { x: Math.round(CANVAS_WIDTH * .31), y: 30 };
export const ALCANCE_MESA = 36;
export const puntoMesa = (m: { x: number; y: number }) => ({ x: m.x, y: m.y + 20 });
export const juntoALaMesa = (e: GameEngine, c: RoomContent) => { const m = c.taller && puntoMesa(c.taller); return !!m && Math.hypot(e.player.x + 7 - m.x, e.player.y + 8 - m.y) < ALCANCE_MESA; };
/** Lo que cuesta subirla un nivel. Nada, si ya no sube. */
export const precioTaller = (e: GameEngine, w: WeaponDef) => nivelDe(w) >= NIVELES ? 0 : Math.ceil(PRECIO[nivelDe(w) + 1] * recargo(e));
/** Algo que puedas pagar ahora mismo en la mesa. */
export const alcanza = (e: GameEngine) => e.player.weapons.some(w => w && nivelDe(w) < NIVELES && e.player.crumbs >= precioTaller(e, w));

/** Paga y sube un nivel. Para el último hay que decir cuál de los dos cambios. */
export function mejora(e: GameEngine, hueco: number, cambio?: number): boolean {
  const p = e.player, w = p.weapons[hueco]; if (!e.taller || !w) return false;
  const n = nivelDe(w) + 1, cuesta = precioTaller(e, w); if (n > NIVELES || p.crumbs < cuesta || n === NIVELES && cambio !== 0 && cambio !== 1) return false;
  p.crumbs -= cuesta; p.weapons[hueco] = armaDe(w.id, n, cambio); p.heat = 0; p.overheat = 0; return true;
}
