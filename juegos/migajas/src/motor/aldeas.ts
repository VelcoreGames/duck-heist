// La gente de cada partida: quiénes viven en cada pueblo, en qué trabajan, con quién viven y cómo se ven. Sale de la semilla y no se guarda: se vuelve a sacar igual.
// Los mapas de antes de la 3.3 (gen 1 y 2) conservan a su gente y sus pueblos de siempre.
import { NOMBRE_PELO, TENIDO, type Entero } from './aspecto.ts';
import { Azar } from './azar.ts';
import { GEN } from './carta.ts';
import { ISLENO, type Isla, type Isleno, type Trato } from './datos.ts';
import { APELLIDOS, APODOS, CANTINAS, DICEN, ELLAS, ELLOS, LUGARES, PUEBLOS, SANTOS, SENAS, VIEJAS, VIEJOS } from './nombres.ts';
import { CHAMBAS, OFICIO, type Chamba } from './oficios.ts';
import { DE_ANTES } from './pueblo.ts';
import { traza, type Inquilino, type Plano } from './trazos.ts';
import type { Trama } from './vidas.ts';
import { PERSONA, type Persona, type Senas } from './vecinos.ts';

export interface Marchante { o: Isleno; isla: Isla; nombre: string; mujer: boolean; aspecto: Entero; senas: Senas; puesto: 'barra' | 'puesto' | 'yunque'; tratos: Trato[]; saludo?: string[] }
export interface Aldea {
  semilla: number; gen: number; /** Siempre en el mismo orden: por la red viajan con su número. */ quienes: string[]; de: Record<string, Persona>; trato: Record<Isleno, Marchante>; plano: Partial<Record<Isla, Plano>>; /** Cómo se llama la cantina de cada pueblo. */ cantina: Partial<Record<Isla, string>>;
}
export const CON_PUEBLO = ['naufragio', 'cobre', 'hierro'] as const;
const QUIEN_TRATA: Isleno[] = ['chela', 'marea', 'herrero'];

const sacadas = new Map<string, Aldea>();
export function aldea(semilla: number, gen = GEN): Aldea { if (gen < 3) return deSiempre(semilla); const k = `${semilla}|${gen}`; let r = sacadas.get(k); if (!r) { if (sacadas.size > 3) sacadas.clear(); sacadas.set(k, r = puebla(semilla, gen)); } return r; }

// ---- la de antes
const MANDIL = { chela: { edad: 52, aretes: true }, marea: { edad: 60, aretes: true }, herrero: { edad: 57, parche: true, cuero: true } } as const;
const ASPECTO: Record<Isleno, Entero> = {
  chela: { sexo: 1, cuerpo: 2, piel: 2, pelo: 1, ropa: 2, peinado: 8, ojos: 0, barba: 0, estilo: 0, mandil: 1, gorro: 0 }, marea: { sexo: 1, cuerpo: 1, piel: 1, pelo: 3, ropa: 4, peinado: 10, ojos: 1, barba: 0, estilo: 3, mandil: 0, gorro: 2 }, herrero: { sexo: 0, cuerpo: 2, piel: 3, pelo: 3, ropa: 6, peinado: 11, ojos: 0, barba: 5, estilo: 1, mandil: 0, gorro: 0 },
};
let siempre: Aldea | null = null;
function deSiempre(semilla: number): Aldea {
  siempre ??= { semilla, gen: 2, quienes: Object.keys(PERSONA), de: PERSONA, plano: DE_ANTES(), cantina: {}, trato: Object.fromEntries(QUIEN_TRATA.map(o => [o, { o, isla: ISLENO[o].isla, nombre: ISLENO[o].nombre, mujer: o !== 'herrero', aspecto: ASPECTO[o], senas: MANDIL[o], puesto: o === 'chela' ? 'barra' : o === 'marea' ? 'puesto' : 'yunque', tratos: ISLENO[o].tratos, saludo: ISLENO[o].saludo } satisfies Marchante])) as unknown as Aldea['trato'] };
  return siempre;
}

// ---- la de cada semilla
/** El primero de un oficio manda en el pueblo: sin pescadores no hay caleta. */
const MANDA: Chamba[][] = [['pescador', 'pescador', 'buzo'], ['minero', 'minero', 'geologo'], ['herrero']];
const RETIRO = [['[Pescador|Pescadora] de toda la vida', '[Marinero|Marinera] en retiro', 'Remendaba velas', '[Cocinero|Cocinera] de barco, antes'], ['[Minero|Minera] en retiro', 'Cuarenta años en la mina', 'Repartía el agua en la mina', '[Partero|Partera] en retiro'], ['[Herrero|Herrera] en retiro', 'Hacía campanas', '[Arriero|Arriera], cuando había mulas', '[Carbonero|Carbonera] en retiro']];
const CUANTOS = [[3, 3, 3], [3, 3, 2], [2, 3, 3], [3, 2, 3], [4, 3, 3], [3, 4, 3], [3, 3, 4], [4, 3, 2], [2, 4, 3], [4, 2, 3]];
export const del = (t: string, mujer: boolean) => t.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => mujer ? f : m);
export const baraja = <T>(q: readonly T[], a: Azar) => { const r = [...q]; for (let k = r.length - 1; k > 0; k--) { const j = a.entero(0, k); [r[k], r[j]] = [r[j], r[k]]; } return r; };

function puebla(semilla: number, gen: number): Aldea {
  const a = new Azar((semilla ^ 0x3c6ef372) >>> 0), ellos = baraja(ELLOS, a), ellas = baraja(ELLAS, a), viejos = baraja(VIEJOS, a), viejas = baraja(VIEJAS, a), apellidos = baraja(APELLIDOS, a), bares = baraja(CANTINAS, a), apodos = baraja(APODOS, a), libres = new Set(CHAMBAS);
  const r: Aldea = { semilla, gen, quienes: [], de: {}, trato: {} as Aldea['trato'], plano: {}, cantina: {} }, cuantos = a.de(CUANTOS); let n = 0;
  const nombre = (mujer: boolean, mayor = false) => (mayor ? mujer ? viejas : viejos : mujer ? ellas : ellos).pop()!;
  /** Una cara. Los hermanos y los hijos se parecen: comparten piel, pelo y ojos. El pelo sale siempre de color natural; los pocos que se lo pintan, en `pinta`. */
  const cara = (mujer: boolean, edad: number, o: typeof OFICIO[Chamba] | null, como?: Entero): Entero => {
    const mayor = edad > 56, pelo = mayor ? a.de([3, 7, 7, 3]) : como && como.pelo !== 3 && como.pelo !== 7 ? como.pelo : edad > 44 && a.si(.45) ? 3 : a.de([0, 0, 0, 1, 1, 5, 5, 2, 4, 6, 6, 1]);
    const peinado = mujer ? a.de(mayor ? [8, 8, 10, 4] : [2, 4, 5, 6, 7, 8, 9, 10]) : mayor && a.si(.45) ? 11 : a.de([0, 0, 1, 2, 3, 4, 4, 9, 6]), gorro = o ? a.de(o.gorro as (number | string)[]) : mayor && a.si(.4) ? 2 : 0;
    return { sexo: mujer ? 1 : 0, piel: como ? como.piel : a.entero(0, 5), pelo, peinado, ojos: como && a.si(.7) ? como.ojos : a.de([0, 0, 0, 1, 1, 2, 3, 4, 5]), barba: mujer ? 0 : a.de(mayor ? [5, 5, 2, 4, 0] : [0, 0, 1, 1, 2, 3, 4, 4, 5]), estilo: o ? a.de(o.estilo[mujer ? 1 : 0]) : a.de(mujer ? [4, 3, 2] : [0, 1, 2, 3]), ropa: o ? a.de(o.ropa) : a.entero(0, 9), cuerpo: a.de([0, 0, 1, 1, 1, 2, 2]), gorro: typeof gorro === 'number' ? gorro : 0, mandil: o && a.si(o.mandil) ? 1 : 0 };
  };
  const senas = (q: { mujer: boolean; edad: number; ropa: number }, o: typeof OFICIO[Chamba] | null, gorro = 0): Senas => {
    const s: Senas = { alto: Math.round(a.entre(-5.4, 6.4)) }; for (const [k, p] of Object.entries((o as { trae?: Record<string, number> } | null)?.trae ?? {})) if (a.si(p)) { if (k === 'bufanda') s.bufanda = a.entero(0, 9); else s[k as 'lentes'] = true; }
    if (q.mujer && a.si(.5)) s.aretes = true; if (q.edad < 45 && a.si(.2)) s.pecas = true; if (q.edad > 45) s.edad = q.edad; if (q.edad > 56 && a.si(.35)) s.lentes = true; if (a.si(.4)) s.pantalon = 1; if (s.parche) delete s.lentes; if (gorro === 0 && o && !s.flor) { const g = o.gorro.filter(x => typeof x === 'string') as ('marino' | 'visera')[]; if (g.length && a.si(.45)) s.gorro = a.de(g); } return s;
  };
  const alta = (isla: Isla, q: Omit<Persona, 'isla' | 'agenda' | 'casa'>): string => { const v = `v${n++}`; r.quienes.push(v); r.de[v] = { ...q, isla, agenda: [], casa: `b:${v}` }; return v; };

  CON_PUEBLO.forEach((isla, k) => {
    const puesto: Marchante['puesto'] = k === 0 ? a.si(.6) ? 'barra' : 'puesto' : k === 1 ? a.si(.6) ? 'puesto' : 'barra' : a.si(.6) ? 'yunque' : a.si(.5) ? 'puesto' : 'barra', bar = r.cantina[isla] = bares.pop()!, pueblo = a.si(.3) ? a.de(PUEBLOS[k]) : a.si(.2) ? `${a.de(SANTOS)} ${a.de(SENAS[k])}` : `${a.de(LUGARES[k])} ${a.de(SENAS[k])}`, casas: Inquilino[][] = [];
    // Quién atiende el trueque
    {
      const mote = a.si(.55) ? apodos.pop()! : null, mujer = mote && !mote.ella ? false : mote && !mote.el ? true : a.si(.5), edad = a.entero(36, 66), c = cara(mujer, edad, null), t = mote?.trae, s = senas({ mujer, edad, ropa: c.ropa }, null);
      if (t === 'rubio') c.pelo = 2; if (t === 'pelirrojo') c.pelo = 4; if (t === 'calvo') { c.peinado = 11; c.gorro = 0; } if (t === 'cano') c.pelo = 7; if (t === 'flaco') c.cuerpo = 0; if (t === 'gordo') c.cuerpo = 2; if (t === 'paja') c.gorro = 2; else if (t) c.gorro = 0; if (t && c.peinado === 11 && t !== 'calvo') c.peinado = mujer ? 8 : 0; if (t === 'alto') s.alto = 7; if (t === 'chaparro') s.alto = -7; if (t === 'parche') { s.parche = true; delete s.lentes; } if (t === 'cicatriz') s.cicatriz = true; if (t === 'pecas') s.pecas = true;
      if (puesto === 'yunque') { s.cuero = true; c.estilo = a.de([0, 1]); } else if (puesto === 'barra' || a.si(.3)) c.mandil = 1; const corto = nombre(mujer, edad > 50), solo = mote ? mujer ? mote.ella! : mote.el! : '';
      r.trato[QUIEN_TRATA[k]] = { o: QUIEN_TRATA[k], isla, puesto, mujer, aspecto: c, senas: s, nombre: mote ? `${corto} ${solo}` : `${mujer ? 'Doña' : 'Don'} ${corto}`, tratos: tratos(k, puesto, a) };
    }
    const suyos: string[] = []; if (puesto !== 'barra') { const mujer = a.si(.5), edad = a.entero(36, 62), c = cara(mujer, edad, null); c.gorro = 0; c.mandil = 1; const de = nombre(mujer, edad > 48), corto = edad > 48 ? `${mujer ? 'Doña' : 'Don'} ${de}` : de, v = alta(isla, { nombre: `${corto} ${apellidos.pop()!}`, corto, edad, oficio: `${mujer ? 'Dueña' : 'Dueño'} de la cantina ${bar}`, mujer, aspecto: c, senas: senas({ mujer, edad, ropa: c.ropa }, null), papel: 'cantina', lazos: [] }); r.de[v].agenda = [[0, 'm']]; r.de[v].casa = ''; }
    // Los que buscan con quién: hombres y mujeres en cada pueblo, cada uno con un oficio que no se repite en el mapa
    const cabe = (q: Chamba) => libres.has(q), da = (l: Chamba[]) => { const q = a.de(l); libres.delete(q); return q; }, hay = cuantos[k], sexos = baraja([true, false, ...Array.from({ length: hay - 2 }, () => a.si(.5))], a), jefe = a.entero(0, hay - 1), chambas: Chamba[] = []; chambas[jefe] = da(MANDA[k].filter(cabe).length ? MANDA[k].filter(cabe) : CHAMBAS.filter(cabe));
    for (let q = 0; q < hay; q++) if (q !== jefe) chambas[q] = da(CHAMBAS.filter(c => cabe(c) && !(k < 2 && c === 'herrero')).flatMap(c => OFICIO[c].en.filter(e => e === k).map(() => c)));
    const mayor = puesto === 'barra' || a.si(.62), hijo = mayor && a.si(.55) ? a.entero(0, hay - 1) : -1, par = hay > 2 && a.si(.45) ? baraja(Array.from({ length: hay }, (_, q) => q).filter(q => q !== hijo), a).slice(0, 2) : [], juntos = par.length > 1 && a.si(.5), apeHijo = apellidos.pop()!; let viejo = '', caraVieja: Entero | undefined;
    if (mayor) { const mujer = a.si(.5), edad = a.entero(63, 79), c = cara(mujer, edad, null), de = nombre(mujer, true), corto = `${mujer ? 'Doña' : 'Don'} ${de}`; viejo = alta(isla, { nombre: `${corto} ${hijo >= 0 ? apeHijo : apellidos.pop()!}`, corto, edad, oficio: del(a.de(RETIRO[k]), mujer), mujer, aspecto: c, senas: senas({ mujer, edad, ropa: c.ropa }, null, c.gorro), papel: 'mayor', lazos: [] }); caraVieja = c; }
    const apeHermanos = apellidos.pop()!; let primera: Entero | undefined; for (let q = 0; q < hay; q++) {
      const mujer = sexos[q], o = OFICIO[chambas[q]], edad = a.entero(25, 41), hermano = par.includes(q), c = cara(mujer, edad, o, q === hijo ? caraVieja : hermano ? primera : undefined); if (hermano) primera ??= c; const corto = nombre(mujer), s = senas({ mujer, edad, ropa: c.ropa }, o, c.gorro);
      suyos.push(alta(isla, { nombre: `${corto} ${q === hijo ? apeHijo : hermano ? apeHermanos : apellidos.pop()!}`, corto, edad, oficio: del(o.nombre, mujer).replace('{cantina}', bar), mujer, aspecto: c, senas: s, papel: 'liga', chamba: chambas[q], lazos: [] }));
    }
    const ata = (v: string, w: string, que: Trama) => { r.de[v].lazos!.push({ v: w, que }); }, otros = (v: string) => suyos.filter(w => w !== v);
    if (hijo >= 0) ata(suyos[hijo], viejo, 'padre'); if (par.length > 1) { ata(suyos[par[0]], suyos[par[1]], 'hermano'); ata(suyos[par[1]], suyos[par[0]], 'hermano'); }
    // Lo demás que se traen entre ellos. Lo que fue de dos, lo cuentan los dos.
    if (a.si(.5)) { const v = a.de(suyos), w = otros(v).filter(q => !r.de[v].lazos!.some(l => l.v === q)); if (w.length) { const o = a.de(w), que = a.de(['rival', 'ex'] as const); ata(v, o, que); ata(o, v, que); } }
    for (const v of suyos) if (!r.de[v].lazos!.length || a.si(.3)) { const w = [...otros(v), ...(viejo ? [viejo] : [])].filter(q => !r.de[v].lazos!.some(l => l.v === q)); if (w.length) { const o = a.de(w); ata(v, o, r.de[o].papel === 'mayor' ? a.de(['amistad', 'deuda'] as const) : a.de(['amistad', 'amistad', 'deuda', 'celestino'] as const)); } }
    // Cada quien a su casa
    suyos.forEach((v, q) => { if (juntos && q === par[1]) return; const c: Inquilino[] = [{ id: v, chamba: chambas[q] }]; if (q === hijo) c.push({ id: viejo }); if (juntos && q === par[0]) c.push({ id: suyos[par[1]], chamba: chambas[par[1]] }); casas.push(c); }); if (viejo && hijo < 0) casas.push([{ id: viejo }]);
    // A qué hora anda dónde. Cada quien tiene su propio lugar, para que nadie se encime.
    const plazas = baraja([0, 1, 2, 3, 4, 5], a), sillas = baraja([0, 1, 2, 3, 4], a), e = (x: number, y: number) => a.entero(x, y);
    if (viejo) r.de[viejo].agenda = [[e(8, 22), `z${plazas.pop()}`], [e(64, 84), a.si(.4) ? `h:${viejo}` : `z${plazas.pop()}`], [e(124, 142), `k${sillas.pop()}`], [e(162, 174), `b:${viejo}`]];
    for (const v of suyos) {
      const P = r.de[v], l = OFICIO[P.chamba!].lugar, medio = plazas.length && a.si(.85) ? `z${plazas.pop()}` : `h:${v}`, noche = sillas.length && a.si(.85) ? `k${sillas.pop()}` : `h:${v}`;
      P.agenda = l === 'cantina' ? [[e(28, 40), `h:${v}`], [e(70, 84), medio], [e(106, 118), 'canta'], [e(194, 206), `b:${v}`]] : l === 'faro' ? [[e(36, 46), medio === `h:${v}` ? `z${plazas.pop() ?? 5}` : medio], [e(76, 90), `h:${v}`], [e(112, 122), `t:${v}`], [e(194, 206), `b:${v}`]]
        : l === 'guardia' ? [[e(20, 30), `t:${v}`], [e(84, 96), medio], [e(112, 120), `t:${v}`], [e(150, 164), noche], [e(194, 202), `b:${v}`]] : [[e(3, 30), `t:${v}`], [e(78, 98), medio], [e(110, 130), noche], [e(168, 196), `b:${v}`]];
    }
    r.plano[isla] = traza({ nombre: pueblo, dice: a.de(DICEN[k]), tipo: k, casas: baraja(casas, a), trueque: puesto }, (semilla ^ Math.imul(k + 1, 0x1b873593)) >>> 0);
  });
  if (gen > 3) pinta(r); return r;
}
/** Muy de vez en cuando, alguien joven trae el pelo de un color que no es de nacimiento: más o menos uno por cada tres partidas. Sale de su propia cuenta, para no mover a nadie más, y solo en los mapas que empiezan desde la 0.3.5: a la gente que ya se conoce no le cambia el pelo. */
const RARO = .04;
function pinta(r: Aldea) {
  const a = new Azar((r.semilla ^ 0x5851f42d) >>> 0); for (const v of r.quienes) {
    const P = r.de[v], toca = a.si(RARO), color = a.entero(TENIDO, NOMBRE_PELO.length - 1); if (P.papel !== 'liga' || !toca) continue;
    // Que se note: sin gorro, sin barba pintada y con pelo suficiente
    P.aspecto = { ...P.aspecto, pelo: color, gorro: 0, barba: 0, peinado: P.aspecto.peinado === 1 ? 2 : P.aspecto.peinado }; delete P.senas.gorro;
  }
}
/** Si trae el pelo pintado. */
export const tenido = (P: Persona) => P.aspecto.pelo >= TENIDO;
/** Qué da y qué pide cada quien. Lo que hace falta para avanzar está siempre en su isla; lo demás cambia. */
function tratos(k: number, puesto: Marchante['puesto'], a: Azar): Trato[] {
  const vino: Trato = { da: { pan: 1 }, recibe: { vino: 1 } }; if (k === 0) { const l = baraja<Trato>([{ da: { pan: 1 }, recibe: { flor: 3 } }, { da: { pan: 2 }, recibe: { madera: 10 } }, { da: { pan: 1 }, recibe: { fibra: 6 } }, { da: { pescado: 2 }, recibe: { trigo: 4 } }, { da: { pan: 2 }, recibe: { piedra: 8 } }], a); return [vino, l[0], l[1], { da: a.de([{ pan: 5 }, { pan_bayas: 3 }, { empanada: 2, pan: 2 }]), recibe: { perla: 1 } }]; }
  if (k === 1) { const l = baraja<Trato>([{ da: { pescado: 3 }, recibe: { cobre: 2 } }, { da: { flor: 4 }, recibe: { cobre: 2 } }, { da: { empanada: 1 }, recibe: { cobre: 3 } }, { da: { pan: 1 }, recibe: { piedra: 5 } }, ...(puesto === 'barra' ? [] : [vino])], a); return [{ da: { pan: 2 }, recibe: { cobre: 3 } }, l[0], puesto === 'barra' ? vino : l[1], { da: a.de([{ pan: 3 }, { pan_platano: 2 }, { empanada: 2 }]), plano: 'trampa' }]; }
  const l = baraja<Trato>([{ da: { empanada: 1 }, recibe: { hierro: 3 } }, { da: { vino: 1 }, recibe: { hierro: 2 } }, { da: { cobre: 4 }, recibe: { hierro: 2 } }, { da: { pescado: 3 }, recibe: { hierro: 2 } }, { da: { pan_platano: 1 }, recibe: { hierro: 2 } }], a); return [{ da: { pan: 2 }, recibe: { hierro: 2 } }, l[0], puesto === 'barra' ? vino : l[1], { da: a.de([{ pan_bayas: 2 }, { pan: 4 }, { empanada: 2 }]), plano: 'platanar' }];
}
