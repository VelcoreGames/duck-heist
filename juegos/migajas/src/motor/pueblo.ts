// Los pueblos. Cada isla con historia tiene uno: aquí se le busca lugar, se asienta en el terreno y se le abre camino hasta la playa.
// Cómo es cada pueblo lo dice su plano: los de antes vienen dibujados aquí, letra por letra; los nuevos salen de la semilla (trazos.ts).
import { Azar, fijo } from './azar.ts';
import { C, esAgua, N, PIEZA_DE, pisable, S, type Isla } from './datos.ts';
import { camina, dentro, ij, lejos, libre, px, py, techa, VECINOS, type Tierra } from './mundo.ts';
import { deLetras, type Plano } from './trazos.ts';

/** Dónde quedó el pueblo y en qué casilla cae cada lugar. En los de antes: casas (1 a 5), trueque (0), plaza (6 a 9), trabajos (u, x, y, z) y cantina (q, p, o, j).
 *  En los nuevos: trueque (0), barra (m), cantina (k0 a k4 y canta), plaza (z0 a z5) y, de cada quien, su cama (b:v0), su mesa (h:v0) y su trabajo (t:v0). */
export interface Pueblo { x: number; y: number; w: number; h: number; sitio: Record<string, number>; /** Hacia dónde se voltea en cada lugar, si importa. */ mira: Record<string, number>; puerta: number; arco: number }
const LETRAS: Partial<Record<Isla, { nombre: string; dice: string; m: string[] }>> = {
  naufragio: { nombre: 'Caleta Vieja', dice: 'Pueblo de pescadores', m: [
    '....,,,,,,,,,,,,,,,,,,,,,,,,,,....',
    '.,,#########,###########,########.',
    '.,,#b1_ehmm#,#eeeee_kh_#,#b2_eh_#.',
    '.,,#_______#,#__0______#,#______#.',
    '.,,#__tt___#,#BBBBB__s_#,#__tt__#.',
    '.,,#__tt_sm#,#_q_p__smj#,#ms____#.',
    '.,,#_______#,#____o____#,#______#.',
    '.,,####+####,#####+#####,###+####.',
    '.,M----------M=========M-----L-M,.',
    '.,,-----f====================f--,.',
    '.,,,,---=====7===nn===8======--,,.',
    '..,,,,--==========O========A=-,,,.',
    '.#######-====9=========6====-,,,..',
    '.#b3_eh#-=====nn====nn=====--cccc.',
    '.#_____#-f=================f-cl,c.',
    '.#_tt_m#-----=======---------cT,c.',
    '.#_____#,,,,--===--,,,,,,,,,,cl,c.',
    '.###+###,,,,,-===-,,r,r,,k,,,cccc.',
    '.,,-----------===------x-----,,,..',
    '..,,w-u--,,,,-===-,,,r,,kk,,,,....',
    '...,k,,,,,,,f-===-f,,,,,,,,,......',
    '......,,,,...-===-....,,..........',
    '.............-===-................',
    '.............-===-................'] },
  cobre: { nombre: 'Santa Veta', dice: 'Pueblo de mineros', m: [
    '....,,,,,,,,,,,,,,,,,,,,,,,,,,,,....',
    '.,########,#############,#########,.',
    '.,#b1_ee_#,#eeeee_kk_h_#,#b2_h_b_#,.',
    '.,#______#,#__4________#,#_______#,.',
    '.,#_tt_mw#,#BBBBBB__tt_#,#_tt_ems#,.',
    '.,#_tt___#,#_q_p___tjt_#,#_tt____#,.',
    '.,#______#,#___o_sm____#,#_______#,.',
    '.,###+####,######+######,####+####,.',
    '.,M-------M---=======---M-------L,,.',
    '..,------f==================f----,,.',
    '..,,C----======7======8======---,,..',
    '.,,----======nn===P======nn===--,,..',
    '.,,---=======O=====0===========-,,..',
    '.########-====9==========6===A=-,,..',
    '.#b3_eh_#-f=================f=-,,,..',
    '.#______#-----=========------cccccc.',
    '.#_tt_sm#,,,,--===--,,,,,C,,-cl,l,c.',
    '.#______#,,,,,-===-,,y---,,,-c,l,lc.',
    '.###+####,,,,,-===-,,,C,,k,,,cccccc.',
    '.,,------------===---------,,,,,....',
    '..,vvx-vv,,,,f-===-f,,,,,,,,........',
    '..............-===-.................',
    '..............-===-.................'] },
  hierro: { nombre: 'El Yunque', dice: 'Pueblo de herreros', m: [
    '......,,,,,,,,,,,,,,,,,,,,,,,,,.....',
    '..########,,###########,,########,,.',
    '..#b1_ew_#,,#eeeee_kh_#,,#b2_eh_#,,.',
    '..#______#,,#__4______#,,#______#,,.',
    '..#_tt_kk#,,#BBBBB__s_#,,#_tt___#,,.',
    '..#_tt___#,,#_q_p__smj#,,#_tt_sm#,,.',
    '..#______#,,#____o____#,,#______#,,.',
    '..###+####,,#####+#####,,###+####,,.',
    '.,M------M--M=========M--M------L,,.',
    '.,,----f====================f---,,..',
    '.,,---====nn=====7====8=====nn=--,,.',
    '.,,---======Y=k========O====A==--,,.',
    '.,,---====x==0=====9=======6===--,,.',
    '.#######-f================f-cccc,,..',
    '.#b3_eh#-----=======--------cl,c,,..',
    '.#_____#,,,,--===--,,,,,,,,-c,lc,,..',
    '.#_tt_m#,,,,,-===-,,########cccc,F..',
    '.#_____#,,,,,-===-,,#b5_eh_#,,-z-,..',
    '.###+###,,k,,-===-,,#______#,,-,,...',
    '.,,-----------===-,,#_tt_sm#,,-,....',
    '..,,u-k,,,,,,-===-,,#______#,,-,....',
    '..,,,,,,,,,,f-===-f,###+####,,-,....',
    '.............-===--------------,....',
    '.............-===-..................',
    '.............-===-..................'] },
};
let deAntes: Partial<Record<Isla, Plano>> | null = null;
/** Los tres pueblos de siempre, para los mapas que empezaron antes de la 3.3. */
export const DE_ANTES = () => deAntes ??= Object.fromEntries(Object.entries(LETRAS).map(([k, q]) => [k, deLetras(q.nombre, q.dice, q.m)]));

/** Un pueblo puesto en un lugar, sin tocar el terreno. */
export function ubica(q: Plano, x: number, y: number): Pueblo { const en = (i: number) => (y + Math.floor(i / q.w)) * N + x + i % q.w; return { x, y, w: q.w, h: q.h, sitio: Object.fromEntries(Object.entries(q.sitio).map(([k, i]) => [k, en(i)])), mira: q.mira, puerta: en(q.puerta), arco: en(q.arco) }; }
/** Marca con 1 lo que es del pueblo: ahí no se construye, no se tala y no entran jabalíes. */
export function zona(q: Plano, p: Pueblo): Uint8Array { const z = new Uint8Array(N * N); for (let b = 0; b < q.h; b++) z.set(q.zona.subarray(b * q.w, (b + 1) * q.w), (p.y + b) * N + p.x); return z; }
function asienta(t: Tierra, q: Plano, p: Pueblo) {
  for (let b = 0; b < q.h; b++) for (let a = 0; a < q.w; a++) { const k = b * q.w + a, i = (p.y + b) * N + p.x + a; if (!q.zona[k]) { if (t.suelo[i] === S.hondo) t.suelo[i] = S.agua; continue; } t.dano.delete(i); t.crece.delete(i); t.suelo[i] = q.suelo[k]; t.piso[i] = q.piso[k]; t.cosa[i] = q.cosa[k]; }
  // Donde el pueblo topa con el agua queda una orilla de arena
  for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) { const i = y * N + x; if (t.suelo[i] === S.pasto && !t.cosa[i] && VECINOS.some(([a, b]) => esAgua(t.suelo[i + a + b * N]))) t.suelo[i] = S.arena; }
}
const construido = (t: Tierra, i: number) => t.piso[i] === 1 || !!PIEZA_DE[t.cosa[i]] || t.cofres.has(i);

/** Abre una vereda de tierra desde la entrada del pueblo hasta la playa. Dice si se pudo. */
function vereda(t: Tierra, p: Pueblo, z: Uint8Array): boolean {
  const cuesta = (i: number) => { if (!pisable(t.suelo[i]) || construido(t, i)) return 0; if (z[i]) return libre(t, i) ? 1 : 0; const c = t.cosa[i]; return c === C.pena || c === C.veta_cobre || c === C.veta_hierro ? 7 : libre(t, i) ? 1.6 : 2.6; };
  const d = new Float32Array(N * N).fill(1e9), de = new Int32Array(N * N).fill(-1), filas: number[][] = [[p.puerta]]; d[p.puerta] = 0;
  for (let k = 0; k < filas.length; k++) for (const i of filas[k] ?? []) { if (d[i] < k - .999 || d[i] >= k + 1) { if (Math.floor(d[i]) !== k) continue; } for (const [a, b] of VECINOS) { const X = i % N + a, Y = Math.floor(i / N) + b; if (!dentro(X, Y)) continue; const j = Y * N + X, c = cuesta(j); if (!c) continue; const v = d[i] + c + fijo(X, Y, 5) * .9; if (v < d[j] - 1e-4) { d[j] = v; de[j] = i; (filas[Math.floor(v)] ??= []).push(j); } } }
  let i = t.llegada; if (d[i] > 1e8) return false; const paso: number[] = []; while (i >= 0) { paso.push(i); i = de[i]; }
  for (const q of paso) for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) { const j = q + a + b * N; if (z[j] || !pisable(t.suelo[j]) || construido(t, j) || j === t.gente || a + b > 0 && (t.cosa[j] === C.botella || t.suelo[j] === S.arena)) continue; if (t.cosa[j] === C.botella) continue; t.cosa[j] = 0; t.crece.delete(j); t.dano.delete(j); if (t.suelo[j] !== S.arena) t.suelo[j] = S.tierra; }
  // Un letrero donde empieza la vereda
  const k = paso.findIndex(q => t.suelo[q] === S.tierra && !z[q]); if (k >= 0) for (const a of [-1, 2, -N, N * 2]) { const j = paso[k] + a; if (!z[j] && pisable(t.suelo[j]) && !construido(t, j) && t.cosa[j] !== C.botella && !paso.includes(j) && j !== t.llegada) { t.cosa[j] = C.letrero; t.crece.delete(j); break; } }
  return true;
}

/** Busca dónde cabe el pueblo y lo levanta. En mapas ya empezados respeta todo lo que se haya construido. Dice si cupo. */
export function funda(t: Tierra, semilla: number, q: Plano | undefined): boolean {
  if (!q || t.pueblo) return false; const { w, h } = q, a = new Azar(semilla ^ 0x51ed270b), lx = px(t.llegada), ly = py(t.llegada);
  // Sumas corridas: agua, construido, peñas
  const S3 = [0, 1, 2].map(() => new Int32Array((N + 1) * (N + 1))); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, v = [Number(!pisable(t.suelo[i])), Number(construido(t, i)), Number(t.cosa[i] === C.pena || t.cosa[i] === C.veta_cobre || t.cosa[i] === C.veta_hierro)]; for (let k = 0; k < 3; k++) S3[k][(y + 1) * (N + 1) + x + 1] = v[k] + S3[k][y * (N + 1) + x + 1] + S3[k][(y + 1) * (N + 1) + x] - S3[k][y * (N + 1) + x]; }
  const suma = (k: number, x: number, y: number, W: number, H: number) => { const X0 = Math.max(0, x), Y0 = Math.max(0, y), X1 = Math.min(N, x + W), Y1 = Math.min(N, y + H), s = S3[k]; return s[Y1 * (N + 1) + X1] - s[Y0 * (N + 1) + X1] - s[Y1 * (N + 1) + X0] + s[Y0 * (N + 1) + X0]; };
  const bot = t.cosa.indexOf(C.botella), en = (i: number, x: number, y: number, m: number) => i % N >= x - m && i % N < x + w + m && Math.floor(i / N) >= y - m && Math.floor(i / N) < y + h + m, l: [number, number, number][] = [];
  for (let y = 4; y <= N - h - 4; y++) for (let x = 4; x <= N - w - 4; x++) {
    if (suma(1, x - 3, y - 3, w + 6, h + 6) || en(t.llegada, x, y, 5) || en(t.orilla, x, y, 4) || bot >= 0 && en(bot, x, y, 1)) continue; const mar = suma(0, x, y, w, h) / (w * h); if (mar > .16) continue;
    const r = lejos(px((y + h - 1) * N + x + q.sale), py((y + h - 1) * N + x + q.sale), lx, ly); if (r < 9) continue; l.push([mar * 260 + Math.abs(r - 20) * .9 + suma(2, x, y, w, h) * .05 + t.monte.filter(i => en(i, x, y, 1)).length * 9 + a.n() * 6, x, y]);
  }
  l.sort((p, r) => p[0] - r[0]); const copia = () => ({ suelo: t.suelo.slice(), cosa: t.cosa.slice(), piso: t.piso.slice(), crece: new Map(t.crece), dano: new Map(t.dano), gente: t.gente });
  for (const [, x, y] of l.filter((_, k) => k % 9 === 0).slice(0, 14)) {
    const antes = copia(), p = ubica(q, x, y), z = zona(q, p); quitaPuesto(t); asienta(t, q, p); const si = vereda(t, p, z), d = si ? camina(t, t.llegada, i => libre(t, i)) : null;
    if (d && Object.values(p.sitio).every(i => d[i] >= 0) && (bot < 0 || d[bot] >= 0)) {
      t.pueblo = p; t.zona = z; if (p.sitio['0']) t.gente = p.sitio['0']; t.monte = t.monte.map(i => z[i] ? [...d.keys()].filter(k => d[k] >= 0 && !z[k] && t.suelo[k] === S.bosque && !t.cosa[k])[a.entero(0, 20)] ?? i : i); techa(t); if (q.despejado) despeja(t, z, p); t.ver++; return true;
    }
    Object.assign(t, antes);
  }
  return false;
}
/** Los árboles del monte no tapan las fachadas ni a la gente: fuera los que quedan justo enfrente de una casa o de donde alguien se para. Solo en los pueblos de la 3.3. */
function despeja(t: Tierra, z: Uint8Array, p: Pueblo) {
  const tapan = new Set<number>([C.arbol, C.palmera, C.palmera_sola, C.pena, C.fruto, C.fruto_solo]), fuera = (j: number) => { if (!z[j] && tapan.has(t.cosa[j])) { t.cosa[j] = 0; t.crece.delete(j); t.dano.delete(j); } };
  for (let i = 0; i < N * (N - 4); i++) if (z[i] && (t.cosa[i] === C.muro_p || t.cosa[i] === C.puerta_p) && t.cosa[i + N] !== C.muro_p && !t.piso[i + N]) for (const k of [1, 2, 3]) fuera(i + N * k);
  for (const i of Object.values(p.sitio)) if (!t.piso[i]) for (const k of [1, 2, 3]) for (const a of [-1, 0, 1]) if (i + N * k < N * N) fuera(i + N * k + a);
}
/** El puesto del trueque de las islas de antes se muda al pueblo. */
function quitaPuesto(t: Tierra) { if (!t.gente) return; for (const d of [-N - 1, -N + 1, 2]) { const i = t.gente + d; if (t.cosa[i] === C.puesto || t.cosa[i] === C.barril || t.cosa[i] === C.farol) t.cosa[i] = 0; } }
export const enPueblo = (t: Tierra, x: number, y: number) => dentro(x, y) && t.zona[ij(x, y)] === 1;

// ---- por dónde camina la gente
export interface Ruta { p: [number, number][]; /** Distancia recorrida al llegar a cada punto. */ d: number[] }
/** Camino de una casilla a otra, también en diagonal. */
export function ruta(t: Tierra, de: number, a: number, tope = 1e9): Ruta | null {
  const d = camina(t, a, i => libre(t, i), tope); if (d[de] < 0) return null; const p: [number, number][] = [[px(de), py(de)]], r = [0]; let i = de;
  while (i !== a && p.length < 400) { let m = -1, n = d[i] - .01; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const j = i + x + y * N; if (d[j] < 0) continue; if (x && y && (d[i + x] < 0 || d[i + y * N] < 0)) continue; const v = d[j] + (x && y ? .4 : 0); if (v < n) { n = v; m = j; } } if (m < 0) return null; r.push(r[r.length - 1] + lejos(px(i), py(i), px(m), py(m))); p.push([px(m), py(m)]); i = m; }
  return { p, d: r };
}
/** Dónde va alguien que ya caminó `n` casillas por una ruta. */
export function enRuta(r: Ruta, n: number): { x: number; y: number; dir: number } { let k = 1; while (k < r.p.length - 1 && r.d[k] < n) k++; if (r.p.length < 2) return { x: r.p[0][0], y: r.p[0][1], dir: Math.PI / 2 }; const [ax, ay] = r.p[k - 1], [bx, by] = r.p[k], q = Math.max(0, Math.min(1, (n - r.d[k - 1]) / (r.d[k] - r.d[k - 1] || 1))); return { x: ax + (bx - ax) * q, y: ay + (by - ay) * q, dir: Math.atan2(by - ay, bx - ax) }; }
