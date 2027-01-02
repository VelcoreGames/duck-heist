// Lo que se oye: convierte lo que pasa en el juego en sonidos, pone el aire de la isla y escoge la canción según dónde estás y qué tan peligroso está.
import type { Bioma } from '../motor/biomas.ts';
import { enBruma, viento } from '../motor/carta.ts';
import { C, N } from '../motor/datos.ts';
import type { Motor } from '../motor/motor.ts';
import { ij, lejos } from '../motor/mundo.ts';
import { costaCerca } from '../motor/navega.ts';
import type { Jugador } from '../motor/tipos.ts';
import { gustos, oyeGustos } from '../gustos.ts';
import { prepara } from './cinta.ts';
import { aire, callaAires, huboGesto, suena as toca, type ComoSuena } from './efectos.ts';
import { despierta, importante, modoPrueba, rebota, volumenes } from './mezcla.ts';
import { ponCancion, ponEstado, ponPausa, remata, type Remate } from './musica.ts';
import type { Efecto } from './cinta.ts';
import type { Tema } from './canciones.ts';

const pon = () => { const g = gustos(); volumenes(1, g.musica / 100 * .62, g.efectos / 100); };
/** Con el primer toque despierta el sonido y baja las cintas. */
export function enciende() {
  // Las revisiones automáticas corren calladas.
  modoPrueba(/[?&]callado\b/.test(location.search)); pon(); oyeGustos(pon); const f = () => { huboGesto(); despierta(); void prepara(); }; addEventListener('pointerdown', f, true); addEventListener('keydown', f, true);
}

interface Dato { /** Qué se golpeó, qué se puso. */ c?: string; n?: number; /** De 0 a 1. */ lejos?: number; x?: number; mio?: boolean }
type Linea = [Efecto, ComoSuena?];
const PIEDRA = new Set(['horno', 'fragua', 'fogata', 'trampa']);
/** Cada cosa que pasa y cómo suena. Lo que no está aquí no suena. */
const SUENA: Record<string, (d: Dato) => Linea | null> = {
  toque: d => d.n === C.veta_cobre || d.n === C.veta_hierro ? ['mineral', { cada: 60, tono: d.n === C.veta_hierro ? .84 : 1 }] : d.c === 'hacha' ? ['talar', { cada: 60 }] : d.c === 'pico' ? ['picar', { cada: 60 }] : ['recoge', { cada: 60, db: -3 }],
  rompe: d => d.n === C.arbol || d.n === C.palmera_sola ? ['cae_arbol'] : d.c === 'pico' ? ['rompe_piedra'] : d.n === C.palmera || d.n === C.platanar || d.n === C.arbusto ? ['fruta'] : d.n === C.trigo || d.n === C.trigal ? ['cosecha'] : ['recoge'],
  tajo: d => d.c === 'espada' ? ['tajo_metal'] : ['tajo'], pega: () => ['pega', { cada: 40 }], golpe: d => ['herido', d.mio ? {} : { db: -5 }], topa: () => ['topa'], trampa: () => ['trampa'], muere: () => ['jabali_muere'], carga: () => ['jabali_carga', { cada: 200 }], jabali: () => ['jabali', { db: -3, cada: 500 }], se_va: () => ['migas', { db: -4 }],
  chango_pega: () => ['chango_pega', { cada: 120 }], amigo: () => ['chango_amigo'], manda: d => d.mio ? ['chango_amigo', { db: -6, tono: 1.14, cada: 200 }] : null, charola: () => ['charola', { cada: 120 }], pala: () => ['pala'], avienta: () => ['avienta'], migas: () => ['migas', { juntos: 3 }], rancio_furia: () => ['furia'], reta: () => ['furia', { tono: 1.15, db: -4 }],
  pone: d => d.c === 'trigal' || d.c === 'platanar' ? ['cosecha'] : d.c === 'barco' ? ['barco'] : PIEDRA.has(d.c ?? '') ? ['pone_piedra'] : ['pone'], quita: () => ['quita'], hornea: () => ['hornea'], util: d => (d.n ?? 0) > 1 ? ['forja'] : ['hace_util'], come: () => ['come'], guarda: () => ['pasa_cosa'], saca: () => ['pasa_cosa', { tono: 1.12 }], trueque: () => ['trueque'],
  hoja: () => ['pagina'], plano: () => ['plano'], lanza_cana: () => ['lanza_cana'], da: d => d.c === 'pescado' && d.mio ? ['pesca'] : null, viaja: () => ['barco'], zarpa: () => ['barco', { tono: .9 }], avista: d => d.mio === false ? null : ['plano', { tono: .8, db: -2 }], resto: d => d.c === 'cofre' ? ['forja', { db: -3 }] : ['pesca'], encalla: () => ['rompe_piedra', { tono: .7 }], baul: () => ['abre', { tono: .7 }], timon: () => ['puerta', { tono: .8, db: -4 }], se_acuesta: () => ['cierra', { tono: .7 }], anochece: () => ['anochece'], amanece: () => ['amanece', { cada: 3000 }], avisa_tormenta: () => ['trueno', { db: -12, tono: .8 }],
  se_pasa: d => d.mio ? ['se_pasa'] : null, cae: () => ['cae'], despierta: () => ['despierta'], llego: () => ['bien'], trueno: () => ['trueno', { varia: .12 }], puerta: () => ['puerta', { cada: 200 }],
  paso_arena: () => ['paso_arena'], paso_pasto: () => ['paso_pasto'], paso_piso: () => ['paso_piso'], paso_piedra: () => ['paso_piedra'], paso_nieve: () => ['paso_arena', { tono: .78, db: 2 }], paso_lodo: () => ['paso_agua', { tono: .74, db: -2 }],
  amor: d => { const k = d.c?.split(':')[0]; return k === 'besa' || k === 'pareja' || k === 'prometidos' ? ['plano', { tono: 1.12 }] : k === 'boda' ? ['bien'] : k === 'truena' || k === 'termina' || k === 'enojo' ? ['se_pasa', { tono: .8 }] : k === 'ramo_no' || k === 'anillo_no' ? ['se_pasa'] : (d.n ?? 0) < 0 ? ['no', { db: -4 }] : (d.n ?? 0) >= 4 ? ['bien', { tono: 1.1, db: -3 }] : ['toca']; }, perla: () => ['plano', { tono: 1.25 }], detalle: d => d.c === 'anillo' ? ['forja'] : ['cosecha'], celos: () => ['se_pasa', { tono: .85 }],
  abre: () => ['abre'], cierra: () => ['cierra'], toca: () => ['toca'], no: () => ['no', { cada: 250 }], bien: () => ['bien'],
};
const REMATE: Record<string, Remate> = { hoja: 'hoja', amigo: 'amigo', viaja: 'isla', baul: 'amigo', gana: 'gana', fin: 'pierde' }, DE_AMOR: Record<string, Remate> = { boda: 'gana', prometidos: 'amigo', pareja: 'amigo' };
export function suena(q: string, d: Dato = {}) {
  const r = REMATE[q] ?? (q === 'amor' ? DE_AMOR[d.c?.split(':')[0] ?? ''] : undefined); if (r && (d.mio !== false || q === 'gana')) { importante(q === 'gana' ? 2600 : 900); window.setTimeout(() => remata(r), q === 'hoja' || q === 'viaja' ? 320 : 60); }
  const l = SUENA[q]?.(d); if (l) toca(l[0], { ...l[1], db: (l[1]?.db ?? 0) - (d.lejos ?? 0) * 20, x: d.x });
}

// ---- el aire y la música, según dónde estás
let luego = 0, pajaro = 4, tension = 0; const DE_BIOMA: Record<Bioma, Tema> = { bosque: 'naufragio', tropical: 'naufragio', sabana: 'cobre', sierra: 'hierro', sakura: 'sakura', otono: 'inicio', desierto: 'desierto', pantano: 'pantano', nevado: 'hierro', volcan: 'pantano', ceniza: 'puerto', mar: 'mar' }, SIN_HOJAS = new Set<Bioma>(['desierto', 'nevado', 'volcan']);
/** A bordo, qué tan cerca queda la tierra: de 0 a 1. */
const cercaDeCosta = (m: Motor, j: Jugador) => { const s = costaCerca(m, j.x, j.y, 2.1); if (s) return 1; let d = 99; for (const q of m.carta.l) d = Math.min(d, lejos(q.x, q.y, j.x, j.y)); return Math.max(0, 1 - Math.max(0, d - 9) / 14); };
/** Cuánta agua hay cerca: de 0 a 1. */
function orilla(m: Motor, j: Jugador) { if (j.isla === 'mar') return 1; const t = m.tierra(j.isla); let n = 0; for (const r of [3, 6, 9]) for (let k = 0; k < 8; k++) { const x = j.x + Math.cos(k * .785) * r, y = j.y + Math.sin(k * .785) * r; if (x < 0 || y < 0 || x >= N || y >= N || t.suelo[ij(x, y)] < 2) n += r === 3 ? 2 : 1; } return Math.min(1, n / 14); }
/** Se llama en cada cuadro; por dentro trabaja unas cuantas veces por segundo. Sin motor, todo se calla. */
export function ambiente(m: Motor | null, j: Jugador | null, parado: boolean) {
  const t = performance.now(); if (m && j && t - luego < 180) return; luego = t; if (!m || !j) { callaAires(); tension = 0; rebota(0); ponPausa(false); return; }
  const noche = m.deNoche, techo = j.techado ? .38 : 1, clima = m.mapa.clima.que, mar = j.isla === 'mar', b = m.sitio(j.isla).bioma, br = mar ? enBruma(j.x, j.y) : 0, sordo = 1 - Math.min(.9, br * 1.5), w = viento(m.mapa.semilla, m.mapa.t, clima === 'tormenta').f, costa = mar ? cercaDeCosta(m, j) : 0;
  // La arena, la nieve y la ceniza no suenan a agua: ahí manda el viento. En la bruma todo se apaga menos el aire.
  const seco = b === 'desierto' || b === 'nevado' || b === 'volcan'; aire('aire_mar', (.12 + .88 * orilla(m, j)) * techo * (mar ? .8 : 1) * sordo); aire('aire_hojas', (mar ? costa * .5 : SIN_HOJAS.has(b) ? .12 : noche ? .25 : .7) * techo); aire('aire_noche', noche && clima !== 'tormenta' ? (mar ? costa * .5 : seco ? .35 : .9) * techo : b === 'pantano' ? .4 * techo : 0);
  aire('aire_lluvia', clima === 'despejado' || seco ? 0 : (clima === 'tormenta' ? 1 : .7) * (j.techado ? .5 : 1) * sordo); aire('aire_viento', Math.max(clima === 'tormenta' ? 1 : 0, seco && clima !== 'despejado' ? .8 : 0, mar ? .12 + w * .3 : b === 'nevado' || b === 'desierto' ? .22 : 0, br * .8) * techo);
  const u = m.tierra(j.isla); let fuego = 99; const X = Math.floor(j.x), Y = Math.floor(j.y); if (!mar) for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const x = X + a, y = Y + b; if (x < 0 || y < 0 || x >= N || y >= N) continue; const c = u.cosa[y * N + x]; if (c === C.fogata || c === C.horno || c === C.fragua) fuego = Math.min(fuego, lejos(x + .5, y + .5, j.x, j.y) + (c === C.fogata ? 0 : 2)); } aire('aire_fuego', fuego < 7 ? (1 - fuego / 7) ** 1.3 : 0); rebota(j.techado ? 1 : 0);
  pajaro -= .18; if (pajaro < 0 && !parado) { pajaro = 5 + Math.random() * 11; if (clima === 'despejado' && !(mar && (noche || costa < .2)) && b !== 'volcan' && !(seco && Math.random() < .6)) toca(mar ? 'gaviota' : noche ? 'buho' : orilla(m, j) > .45 && Math.random() < .5 ? 'gaviota' : 'pajaro', { x: Math.random() * 2 - 1, db: -Math.random() * 6 - (j.techado ? 8 : 0), varia: .1 }); }
  let malo = 99, jefe = 0; for (const a of m.animales) { if (a.isla !== j.isla || a.tipo === 'chango' || a.est === 'huye' || a.est === 'hoyo') continue; if (a.tipo === 'rancio') { if (a.est !== 'espera' && a.est !== 'vencido') jefe = a.furia ? 1 : .6; } else malo = Math.min(malo, lejos(a.x, a.y, j.x, j.y)); }
  const quiere = jefe || (malo < 5 ? .65 : malo < 9 ? .5 : .2); tension = quiere > tension ? quiere : Math.max(quiere, tension - .03); ponEstado({ tension, prisa: jefe === 1 ? 1.05 : 1 }); ponPausa(parado); ponCancion(jefe ? 'rancio' : m.mapa.vencio && j.isla === 'puerto' ? 'final' : noche && j.isla !== 'puerto' && !mar ? 'noche' : DE_BIOMA[b]);
}
export const cancion = (t: Tema | null, desdeCero = false) => { ponPausa(false); ponEstado({ tension: .2, prisa: 1, sube: 0 }); ponCancion(t, desdeCero); };
