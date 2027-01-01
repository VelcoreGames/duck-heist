// De la partitura a las notas. Las canciones se escriben cortas (acordes, golpes y melodías en texto) y aquí se convierten en eventos.
import type { Golpe, Tono } from './cinta.ts';

/** Una melodía escrita a mano: cada palabra es un octavo, `-` la alarga, `.` es silencio, `a4/b4` parte el octavo y `a4'` la deja cortita. */
export interface Linea { toca: Tono; notas: string; vol?: number; pan?: number; desde?: number; hasta?: number; /** En qué vueltas suena, de cuántas. */ en?: [number, number] }
export interface Parte { ac: string; lineas?: Linea[] }
/** Lo que acompaña: bajo, acordes, arpegios o golpes. `pat` va por dieciseisavos, con `|` entre compases. */
export interface Base {
  toca: Golpe | Tono; que?: 'bajo' | 'camina' | 'acordes' | 'arpegio' | 'colchon'; pat?: string; vol?: number; pan?: number;
  /** Desde qué tensión se oye (0 a 1) y hasta cuál. */ desde?: number; hasta?: number;
  /** En qué partes toca. Sin esto, en todas. */ en?: string; /** Por dónde anda la mano, en nota MIDI. */ reg?: number;
}
export interface Cancion {
  nombre: string; bpm: number; /** Tiempos por compás. */ compas?: 3 | 4; /** Cuánto se columpia: 0 derecho, 1 atresillado. */ swing?: number; /** Si se columpian los dieciseisavos en vez de los octavos. */ fino?: boolean;
  partes: Record<string, Parte>; forma: string; base: Base[]; /** Sin redobles ni platillo entre partes. */ sinRelleno?: boolean;
  /** Medidos con herramientas/sonidos: cuánto sube la tonada sobre lo demás, y la canción entera para que todas suenen parejas. */ canta?: number; vol?: number;
}
export interface Evento { pista: number; paso: number; largo: number; notas: number[]; fuerza: number; /** Mueve la nota adentro del paso, en pasos. */ corre?: number; azar?: boolean; en?: [number, number] }
export interface Pista { toca: Golpe | Tono; vol: number; pan: number; desde: number; hasta: number; golpe: boolean }
export interface Acorde { raiz: number; bajo: number; tonos: number[] }
export interface Obra { pasos: number; porCompas: number; pistas: Pista[]; eventos: Evento[][]; acordes: Acorde[]; inicios: number[] }

const LETRA: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const CLASES: Record<string, number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], mM7: [0, 3, 7, 11], o: [0, 3, 6, 10], o7: [0, 3, 6, 9], sus: [0, 5, 7, 10],
  9: [0, 4, 7, 10, 14], m9: [0, 3, 7, 10, 14], M9: [0, 4, 7, 11, 14], 13: [0, 4, 9, 10, 14], '7b9': [0, 4, 7, 10, 13], '7#9': [0, 4, 7, 10, 15], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], lid: [0, 4, 6, 7, 11],
};
export function nota(s: string) {
  const m = /^([a-g])([#b]?)(\d)$/.exec(s); if (!m) throw new Error(`nota rara: ${s}`);
  return LETRA[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
}
export function acorde(s: string): Acorde {
  const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(s), t = m && CLASES[m[3]]; if (!m || !t) throw new Error(`acorde raro: ${s}`);
  const alza = (l: string, a: string) => (LETRA[l.toLowerCase()] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12) % 12, raiz = alza(m[1], m[2]);
  return { raiz, bajo: m[4] ? alza(m[4], m[5]) : raiz, tonos: t };
}
const cerca = (pc: number, de: number) => { let n = pc + 12 * Math.round((de - pc) / 12); if (n - de > 6) n -= 12; return n; };
const compases = (s: string) => s.split('|').map(c => c.trim());
const dado = (n: number) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

/** Acomoda el acorde cerca de como venía la mano, para que las voces caminen en vez de brincar. */
function mano(a: Acorde, antes: number[] | null, reg: number) {
  // Con más de tres notas la raíz la pone el bajo.
  const pcs = (a.tonos.length > 3 ? a.tonos.slice(1) : a.tonos).map(t => (a.raiz + t) % 12), orden = [...new Set(pcs)].sort((x, y) => x - y);
  let mejor: number[] = [], costo = 1e9;
  for (let i = 0; i < orden.length; i++) for (const baja of [-12, 0]) {
    const v: number[] = []; let n = cerca(orden[i], reg - 5) + baja;
    for (let k = 0; k < orden.length; k++) { const pc = orden[(i + k) % orden.length]; while (((n % 12) + 12) % 12 !== pc) n++; v.push(n); n++; }
    const centro = v.reduce((s, x) => s + x, 0) / v.length, q = Math.abs(centro - reg) * 1.3 + (antes ? v.reduce((s, x, k) => s + Math.abs(x - (antes[k] ?? antes[antes.length - 1])), 0) : 0);
    if (q < costo) { costo = q; mejor = v; }
  }
  return mejor;
}

/** Convierte la canción entera en eventos por paso. Siempre da lo mismo con la misma partitura. */
export function compone(c: Cancion): Obra {
  const t = c.compas ?? 4, pc = t * 4, forma = [...c.forma], pistas: Pista[] = [], eventos: Evento[][] = [], acordes: Acorde[] = [], inicios: number[] = [];
  const partes = new Map(Object.entries(c.partes).map(([k, p]) => [k, compases(p.ac).map(b => b.split(/\s+/).map(acorde))]));
  let pasos = 0;
  for (const k of forma) {
    const p = partes.get(k); if (!p) throw new Error(`${c.nombre}: falta la parte ${k}`);
    inicios.push(pasos);
    for (const b of p) for (let s = 0; s < pc; s++) { acordes.push(b[Math.floor(s * b.length / pc)]); eventos.push([]); pasos++; }
  }
  const pista = (b: Partial<Base> & { toca: Golpe | Tono }, golpe: boolean) => pistas.push({ toca: b.toca, vol: b.vol ?? 0, pan: b.pan ?? 0, desde: b.desde ?? 0, hasta: b.hasta ?? 2, golpe }) - 1;
  const pon = (e: Evento) => { if (e.paso < pasos) eventos[e.paso].push(e); };
  const largo = (s: string, i: number) => { let n = 1; while (s[i + n] === '-') n++; return n; };
  const raizDe = (a: Acorde, reg: number, antes?: number) => { let n = cerca(a.bajo, antes ?? reg); while (n < reg - 6) n += 12; while (n > reg + 6) n -= 12; return n; };

  for (const b of c.base) {
    const golpe = !b.que, id = pista(b, golpe), pats = b.pat ? compases(b.pat).map(x => x.replace(/\s/g, '')) : [];
    for (const p of pats) if (p.length !== pc) throw new Error(`${c.nombre}: ${b.toca} trae ${p.length} pasos en vez de ${pc}: ${p}`);
    let voces: number[] | null = null, previo = -1, compas = 0; const reg = b.reg ?? (b.que === 'bajo' || b.que === 'camina' ? 36 : 62);
    for (const [i, k] of forma.entries()) {
      const cuantos = partes.get(k)!.length;
      for (let n = 0; n < cuantos; n++, compas++) {
        const en = inicios[i] + n * pc; if (b.en && !b.en.includes(k)) continue;
        const p = pats.length ? pats[n % pats.length] : '', de = (s: number) => acordes[en + s], luego = acordes[(en + pc) % pasos];
        if (golpe) { for (let s = 0; s < pc; s++) { const q = p[s]; if (q !== '.' && q !== '-') pon({ pista: id, paso: en + s, largo: 1, notas: [], fuerza: q === 'X' ? 1 : q === 'o' ? .45 : .74, azar: q === '?' }); } continue; }
        if (b.que === 'camina') {
          const r = raizDe(de(0), reg, previo >= 0 ? previo : undefined), medio = de(pc / 2), nr = raizDe(luego, reg, r), d = dado(compas * 7 + 3), tono = (a: Acorde, j: number, cer: number) => cerca((a.raiz + a.tonos[j % a.tonos.length]) % 12, cer);
          const otro = medio !== de(0), ns = t === 3 ? [r, tono(de(0), 1, r + 3), tono(de(0), 2, r + 4)] : [r, otro ? tono(de(0), 2, r) : d < .5 ? tono(de(0), 1, r + 4) : tono(de(0), 2, r + 5), otro ? raizDe(medio, reg, r) : d < .5 ? tono(de(0), 2, r + 6) : tono(de(0), 1, r + 4), 0];
          // El último tiempo se recarga en la siguiente raíz, medio tono arriba o abajo.
          ns[t - 1] = nr + (d < .25 ? 2 : d < .62 ? -1 : 1);
          ns.forEach((x, s) => { while (x > reg + 12) x -= 12; while (x < reg - 8) x += 12; pon({ pista: id, paso: en + s * 4, largo: 4, notas: [x], fuerza: s % 2 ? .82 : .92 }); });
          // De vez en cuando, un brinquito antes del siguiente compás.
          if (t === 4 && dado(compas * 13) < .28) pon({ pista: id, paso: en + 14, largo: 2, notas: [ns[3] - 12 < 28 ? ns[3] : ns[3] - 12], fuerza: .5 });
          previo = ns[0]; continue;
        }
        if (b.que === 'colchon') {
          for (let s = 0; s < pc; s++) if (s === 0 || de(s) !== de(s - 1)) { let l = 1; while (s + l < pc && de(s + l) === de(s)) l++; voces = mano(de(s), voces, reg); pon({ pista: id, paso: en + s, largo: l, notas: voces, fuerza: .8 }); } continue;
        }
        for (let s = 0; s < pc; s++) {
          const q = p[s]; if (q === '.' || q === '-' || q === undefined) continue; const a = de(s), l = largo(p, s);
          if (b.que === 'bajo') {
            const r = raizDe(a, reg), ns: Record<string, number> = { 1: r, 8: r + 12, 0: r - 12, 3: r + (a.tonos[1] === 7 ? 3 : a.tonos[1]), 5: r + (a.tonos.find(x => x >= 6 && x <= 8) ?? 7), l: r - 5, 6: r + 9, 7: r + 10, 2: r + 2, 4: r + 5 };
            const ns2 = s + l >= pc || acordes[(en + s + l) % pasos] !== a ? acordes[(en + s + l) % pasos] : luego, x = q === 'a' ? raizDe(ns2, reg, r) - 1 : q === 'A' ? raizDe(ns2, reg, r) + 1 : ns[q];
            if (x === undefined) throw new Error(`${c.nombre}: bajo «${q}»`);
            pon({ pista: id, paso: en + s, largo: l, notas: [x], fuerza: s % 4 ? .8 : .95 });
          } else {
            voces = mano(a, voces, reg);
            if (b.que === 'acordes') pon({ pista: id, paso: en + s, largo: l > 1 ? l : .9, notas: voces, fuerza: q === 'X' ? 1 : q === 'o' ? .5 : .76 });
            else { const j = Number(q) - 1; if (!(j >= 0)) throw new Error(`${c.nombre}: arpegio «${q}»`); pon({ pista: id, paso: en + s, largo: l > 1 ? l : 1.6, notas: [voces[j % voces.length] + 12 * Math.floor(j / voces.length)], fuerza: s % 4 ? .7 : .88 }); }
          }
        }
      }
    }
  }
  for (const [k, p] of Object.entries(c.partes)) for (const l of p.lineas ?? []) {
    const bs = compases(l.notas), id = pista({ toca: l.toca, vol: (l.vol ?? 0) + (c.canta ?? 0), pan: l.pan, desde: l.desde, hasta: l.hasta }, false), hay = partes.get(k)!.length; if (bs.length !== hay) throw new Error(`${c.nombre} ${k}: ${l.toca} trae ${bs.length} compases en vez de ${hay}`);
    const fichas = bs.flatMap((b, i) => { const f = b.split(/\s+/); if (f.length !== t * 2) throw new Error(`${c.nombre} ${k}: ${l.toca}, compás ${i + 1}, trae ${f.length} octavos: ${b}`); return f; });
    for (const [i, kk] of forma.entries()) if (kk === k) fichas.forEach((f, j) => {
      if (f === '.' || f === '-') return; let n = 1; while (fichas[j + n] === '-') n++;
      const trozos = f.split('/'); trozos.forEach((x, q) => {
        if (x === '.') return; const corta = x.endsWith("'"), u = 2 / trozos.length;
        pon({ pista: id, paso: inicios[i] + j * 2, corre: q * u, largo: corta ? .8 : q === trozos.length - 1 ? u + (n - 1) * 2 : u, notas: [nota(corta ? x.slice(0, -1) : x)], fuerza: j % 2 ? .82 : .94, en: l.en });
      });
    });
  }
  // Entre parte y parte: platillo al entrar y un redoble antes de la siguiente, solo cuando hay pelea.
  if (!c.sinRelleno) {
    const g = (toca: Golpe, vol: number, desde: number, pan = 0) => pista({ toca, vol, desde, pan }, true), pl = g('platillo', -15, .5), ta = g('tarola', -12, .42), t1 = g('tom1', -11, .42, -.25), t2 = g('tom2', -11, .42), t3 = g('tom3', -10, .42, .25);
    inicios.forEach((en, i) => {
      pon({ pista: pl, paso: en, largo: 1, notas: [], fuerza: .9 });
      const fin = (inicios[i + 1] ?? pasos) - pc, d = Math.floor(dado(i * 31 + c.nombre.length) * 3);
      const r: [number, number][] = [[[ta, 8], [ta, 10], [t1, 11], [t1, 12], [t2, 13], [t3, 14], [t3, 15]], [[t1, 8], [t1, 9], [t2, 10], [t2, 11], [t3, 12], [ta, 14], [ta, 15]], [[ta, 10], [ta, 12], [ta, 13], [t2, 14], [t3, 15]]][d] as [number, number][];
      for (const [q, s] of r) if (s < pc) pon({ pista: q, paso: fin + s, largo: 1, notas: [], fuerza: .55 + s / pc * .4 });
    });
  }
  return { pasos, porCompas: pc, pistas, eventos, acordes, inicios };
}

/** En qué momento cae un paso con su columpio, en pasos. */
export function columpio(c: Pick<Cancion, 'swing' | 'fino'>, paso: number, corre = 0) {
  const u = c.fino ? 2 : 4, x = paso + corre, base = Math.floor(x / u) * u, p = (x - base) / u, r = .5 + (c.swing ?? 0) / 6;
  return base + u * (p <= .5 ? p * r * 2 : r + (p - .5) * (1 - r) * 2);
}
