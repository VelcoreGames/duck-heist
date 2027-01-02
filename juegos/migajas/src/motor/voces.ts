// Lo que dice y lo que le gusta a la gente de cada partida. Se arma juntando su oficio, su carácter, lo que le pasó y lo que tiene con sus vecinos.
import { baraja, del, tenido, type Aldea } from './aldeas.ts';
import { Azar } from './azar.ts';
import { carta } from './carta.ts';
import { BIOMA } from './biomas.ts';
import { CUENTA } from './chambas.ts';
import { DICHOS, VOZ, type Charla, type Voz } from './charlas.ts';
import { NOMBRE_COSA, RECETAS, type Cosa, type Isleno, type Receta } from './datos.ts';
import { OFICIO } from './oficios.ts';
import { GENIOS, TEMPLE, type Genio } from './temples.ts';
import { AVISOS, CANTINEROS, FAMILIA, MARCHANTES, MAYORES, PASADOS, TRAMAS, type Trama } from './vidas.ts';
import { GUSTO, type Gusto, type Persona } from './vecinos.ts';

/** Quien busca con quién trae voz y gusto; la gente mayor y los de la cantina, dichos. */
export interface Suyo { voz?: Voz; gusto?: Gusto; dichos?: string[]; genio?: Genio }
export interface Voces { de: Record<string, Suyo>; saludo: Record<Isleno, string[]> }
const hechas = new WeakMap<Aldea, Voces>();
export function voces(A: Aldea): Voces { let r = hechas.get(A); if (!r) hechas.set(A, r = A.gen < 3 ? deAntes(A) : junta(A)); return r; }
const deAntes = (A: Aldea): Voces => ({ de: Object.fromEntries(A.quienes.map(v => [v, v in VOZ ? { voz: VOZ[v], gusto: GUSTO[v] } : { dichos: DICHOS[v] }])), saludo: { chela: A.trato.chela.saludo!, marea: A.trato.marea.saludo!, herrero: A.trato.herrero.saludo! } });

/** Cómo se dice al recomendarlo: "llévale una perla", "llévale bayas". */
const UNO: Partial<Record<Cosa, string>> = { perla: 'una perla', vino: 'una botella de vino', empanada: 'una empanada', flor: 'flores', baya: 'bayas', platano: 'plátanos', petalo: 'pétalos de cerezo', calabaza: 'una calabaza', tuna: 'tunas', hongo: 'hongos', pinon: 'piñones', chile: 'chiles', pan_cerezo: 'un bollo de cerezo' };
const dicho = (c: Cosa) => UNO[c] ?? NOMBRE_COSA[c][0], mayus = (t: string) => t.replace(/^[¿¡"]*./, q => q.toUpperCase());
/** Lo que dice al saludar quien trae el pelo pintado: todo el pueblo ya se lo preguntó. */
const DEL_PELO = ['Sí, es teñido. No, no te voy a decir con qué. Ya perdí dos peines averiguándolo.', 'Si vas a preguntar por el pelo, pregunta. Todos lo hacen antes del buenos días.', 'El color me lo vendió un marinero. Dijo que se quitaba con agua. Llevo tres años bañándome.', 'Mi madre dejó de hablarme una semana por este pelo. La semana más tranquila de mi vida.', 'En este pueblo todo es café. El suelo, el pan, la gente. Alguien tenía que hacer algo.'];
/** Lo que no le queda a quien tiene a su gente en el pueblo. */
const FAMILIAR = /\b[Mm]i (familia|papá|padre|madre|mamá|hermana|hermano)\b|\bviv\w+ \[?sol/;

function junta(A: Aldea): Voces {
  const a = new Azar((A.semilla ^ 0x6a09e667) >>> 0), genios = baraja(GENIOS, a), pasados = baraja(PASADOS, a), usadas: Partial<Record<Trama, number>> = {}, r: Voces = { de: {}, saludo: {} as Voces['saludo'] };
  const islas = carta(A.semilla, A.gen).l, raros = islas.flatMap(q => { const f = BIOMA[q.bioma].fruto?.cosa; return f ? [f, (Object.keys(RECETAS) as Receta[]).find(k => RECETAS[k].lleva === f) as Cosa] : []; }).filter(c => c);
  const pone = (t: string, P: Persona | null, o: { otro?: Persona; ella?: boolean; c?: Cosa; mala?: Cosa; donde?: string } = {}) => {
    const s = P ? del(t, P.mujer) : t, e = o.otro ? o.otro.mujer : !!o.ella, isla = (P ?? o.otro)?.isla, q = s.replace(/<([^|>]*)\|([^>]*)>/g, (_, m, f) => e ? f : m).replaceAll('{yo}', P?.corto ?? '').replaceAll('{todo}', P?.nombre ?? '').replaceAll('{otro}', o.otro?.corto ?? '').replaceAll('{pueblo}', isla ? A.plano[isla]!.nombre : '').replaceAll('{cantina}', isla ? A.cantina[isla]! : '');
    return o.c || o.donde ? q.replaceAll('{cosa}', o.c ? dicho(o.c) : '').replaceAll('{Cosa}', o.c ? mayus(dicho(o.c)) : '').replaceAll('{mala}', o.mala ? dicho(o.mala) : '').replaceAll('{donde}', o.donde ?? '') : q;
  };
  const platica = (c: Charla, P: Persona, o: Parameters<typeof pone>[2] = {}): Charla => ({ dice: pone(c.dice, P, o), r: c.r.map(([t, n, q]) => [pone(t, P, o), n, pone(q, P, o)]) });
  const ligan = A.quienes.filter(v => A.de[v].papel === 'liga');
  for (const v of ligan) {
    const P = A.de[v], genio = genios.pop()!, T = TEMPLE[genio], O = OFICIO[P.chamba!], H = CUENTA[P.chamba!], suyos = P.lazos ?? [], conFamilia = suyos.some(l => l.que === 'padre' || l.que === 'hermano'), va = (t: string) => !conFamilia || !FAMILIAR.test(t), sirven = (l: readonly string[]) => { const q = l.filter(va); return q.length ? q : [...l]; };
    const di = (t: string) => pone(t, P), uno = (l: readonly string[]) => di(a.de(sirven(l))), todos = (l: readonly string[], n = 9) => baraja(sirven(l), a).slice(0, n).map(di), deTema = (l: readonly Charla[], n: number) => baraja(l.filter(c => va(c.dice + c.r.flat().join(' '))), a).slice(0, n).map(c => platica(c, P));
    const [o1, o2] = deTema(H.charlas, 2), [t1, t2] = deTema(T.charlas, 2), orden: Trama[] = ['padre', 'hermano', 'ex', 'rival', 'celestino', 'deuda', 'amistad'], tramas = [...suyos].sort((p, q) => orden.indexOf(p.que) - orden.indexOf(q.que)).slice(0, 2).map(l => { const n = usadas[l.que] = (usadas[l.que] ?? -1) + 1, t = TRAMAS[l.que]; return platica(t[n % t.length], P, { otro: A.de[l.v] }); });
    const vida: Charla[] = []; for (let k = a.entero(1, 2); k > 0; k--) { const n = pasados.findIndex(c => !(conFamilia && c.solo)); if (n >= 0) vida.push(platica(pasados.splice(n, 1)[0], P, { ella: a.si(.5) })); }
    const charlas = [o1, t1, tramas[0], vida[0], t2, o2, tramas[1], vida[1]].filter((c): c is Charla => !!c);
    // Lo que le gusta: lo de su oficio y, a veces, algo que solo se da en otra isla de este mapa
    const amores = baraja(O.ama, a), raro = raros.length && a.si(.6) ? a.de(raros) : null, ama = [amores[0], raro ?? amores[1]] as Cosa[], odia: Cosa[] = [a.de(O.odia)], gusta = baraja([...new Set<Cosa>([...O.gusta, ...O.ama, 'pan', 'vino'])].filter(c => !ama.includes(c) && !odia.includes(c)), a).slice(0, 4), pan = (Object.keys(RECETAS) as Cosa[]).filter(c => !ama.includes(c) && !gusta.includes(c)); if (gusta.length < 4 || !gusta.some(c => c in RECETAS) && !ama.some(c => c in RECETAS)) gusta[3] = a.de(pan.filter(c => !odia.includes(c)));
    odia.push(a.de((['piedra', 'fibra', 'pescado', 'flor', 'hierro', 'cobre', 'baya', 'platano', 'madera', ...raros.filter(c => !(c in RECETAS))] as Cosa[]).filter(c => !ama.includes(c) && !gusta.includes(c) && !odia.includes(c))));
    r.de[v] = { genio, gusto: { si: T.si, no: T.no, ama, gusta, odia, ayuda: O.da }, voz: {
      primera: uno(H.primera), hola: [[...todos(T.hola[0], 2), di(H.hola[0])], [...todos(T.hola[1], 2), di(H.hola[1])], todos(T.hola[2]), todos(T.hola[3])], charlas, liga: T.liga.map(l => baraja(l, a).map(([t, c]) => [di(t), di(c)])), regalo: { ama: uno(T.regalo.ama), gusta: uno(T.regalo.gusta), tibio: uno(T.regalo.tibio), odia: uno(T.regalo.odia) },
      ramoSi: uno(T.ramoSi), ramoNo: uno(T.ramoNo), anilloSi: uno(T.anilloSi), anilloNo: uno(T.anilloNo), votos: uno(T.votos), ayuda: di(H.ayuda), beso: todos(T.beso), celos: uno(T.celos), perdona: uno(T.perdona), noPerdona: uno(T.noPerdona), adios: uno(T.adios), ya: uno(T.ya),
    } };
  }
  const pintados = new Azar((A.semilla ^ 0x2545f491) >>> 0); for (const v of ligan) if (tenido(A.de[v])) { const l = baraja(DEL_PELO, pintados), h = r.de[v].voz!.hola; h[0] = [l[0], ...h[0]]; h[1] = [...h[1], l[1]]; }
  // Los que no buscan a nadie saben de todos: lo que avisan es cierto
  const mayores = baraja(MAYORES, a), cantineros = baraja(CANTINEROS, a); for (const v of A.quienes) {
    const P = A.de[v]; if (P.papel === 'liga') continue; const hijos = ligan.filter(w => A.de[w].lazos?.some(l => l.que === 'padre' && l.v === v)), vecinos = baraja(ligan.filter(w => A.de[w].isla === P.isla), a), avisa: string[] = [], dichas = new Map<readonly string[], string[]>(), otra = (l: readonly string[]) => { const q = dichas.get(l); if (q?.length) return q.pop()!; const n = baraja(l, a); dichas.set(l, n); return n.pop()!; }, sale = (l: readonly string[], w: string) => { const g = r.de[w].gusto!; avisa.push(pone(otra(l), P, { otro: A.de[w], c: a.de(g.ama), mala: a.de(g.odia), donde: OFICIO[A.de[w].chamba!].donde })); };
    for (const w of hijos) for (let k = 0; k < 3; k++) sale(FAMILIA, w); for (const w of vecinos) { const q = baraja([AVISOS.ama, AVISOS.odia, AVISOS.modo[r.de[w].gusto!.si], AVISOS.donde], a); sale(AVISOS.ama === q[0] || a.si(.5) ? AVISOS.ama : q[0], w); if (a.si(.6)) sale(q.find(l => l !== AVISOS.ama)!, w); }
    const suyas = (P.papel === 'mayor' ? mayores : cantineros).splice(0, 5).map(t => pone(t, P, { ella: !P.mujer })), dichos: string[] = []; while (suyas.length || avisa.length) { if (suyas.length) dichos.push(suyas.shift()!); if (avisa.length) dichos.push(avisa.shift()!); } r.de[v] = { dichos: [...new Set(dichos)] };
  }
  const todos = baraja(MARCHANTES.todos, a), barra = baraja(MARCHANTES.barra, a); for (const o of ['chela', 'marea', 'herrero'] as const) { const M = A.trato[o], l = [...todos.splice(0, 2), ...baraja(MARCHANTES[o], a).slice(0, 1), ...(M.puesto === 'barra' ? barra.splice(0, 2) : todos.splice(0, 1))]; r.saludo[o] = baraja(l, a).map(t => pone(t, null, { ella: !M.mujer })); } return r;
}
