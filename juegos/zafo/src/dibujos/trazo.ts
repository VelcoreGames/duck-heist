// Un lenguaje corto para dibujar las cartas en un cuadro de 100 × 100.
// Cada capa es un texto: el tono, el grosor si es línea, y sus formas separadas por ";". Ejemplo: "c o50 50 30;r10 10 20 8 4@15".
//   Tonos: h hondo · n negro (oscuro) · c claro · f el fondo de la carta (sirve para calar huecos).
//   Formas: o centro y radio(s) · r esquina, ancho, alto y redondeo · p polígono · l línea quebrada · s estrella (centro, radio, picos, hondura)
//           a corazón (centro y mitad del ancho) · g gota (centro y radio) · M… un trazo de SVG tal cual. "@15" gira la forma 15 grados sobre su centro.
export type Capa = string;
/** Un grupo de capas puesto en x, y con su escala y su giro; adentro, el centro es 0, 0. */
export interface Grupo { x: number; y: number; e: number; g: number; n: Dibujo; }
export type Dibujo = (Capa | Grupo)[];
export const en = (x: number, y: number, e: number, g: number, ...n: Dibujo): Grupo => ({ x, y, e, g, n });

export interface Trazo { tono: string; grosor: number; d: string; }

const n2 = (v: number) => Math.round(v * 100) / 100;
function forma(texto: string): string {
  if (/^[Mm]/.test(texto)) return texto;
  const [cuerpo, giro = '0'] = texto.slice(1).split('@'), v = cuerpo.trim().split(/[ ,]+/).map(Number), g = Number(giro), a = (g * Math.PI) / 180;
  const [x, y, z = 0, w = 0, q = 0] = v;
  const puntos = (lista: number[], cx: number, cy: number) => {
    const s: string[] = [];
    for (let i = 0; i < lista.length; i += 2) {
      const dx = lista[i] - cx, dy = lista[i + 1] - cy;
      s.push(`${n2(cx + dx * Math.cos(a) - dy * Math.sin(a))} ${n2(cy + dx * Math.sin(a) + dy * Math.cos(a))}`);
    }
    return s;
  };
  switch (texto[0]) {
    case 'o': {
      const ry = w || z, [i, f] = puntos([x - z, y, x + z, y], x, y);
      return `M${i}A${z} ${ry} ${g} 1 0 ${f}A${z} ${ry} ${g} 1 0 ${i}Z`;
    }
    case 'r': {
      const r = Math.min(q, z / 2, w / 2), p = puntos([x + r, y, x + z - r, y, x + z, y + r, x + z, y + w - r, x + z - r, y + w, x + r, y + w, x, y + w - r, x, y + r], x + z / 2, y + w / 2), A = `A${r} ${r} 0 0 1 `;
      return `M${p[0]}L${p[1]}${A}${p[2]}L${p[3]}${A}${p[4]}L${p[5]}${A}${p[6]}L${p[7]}${A}${p[0]}Z`;
    }
    case 'p': case 'l': {
      const m = v.length / 2, p = puntos(v, v.reduce((s, k, i) => (i % 2 ? s : s + k), 0) / m, v.reduce((s, k, i) => (i % 2 ? s + k : s), 0) / m);
      return `M${p.join('L')}${texto[0] === 'p' ? 'Z' : ''}`;
    }
    case 's': {
      const picos = w || 5, hondo = q || 0.45, l: number[] = [];
      for (let i = 0; i < picos * 2; i++) { const t = (i * Math.PI) / picos - Math.PI / 2, r = i % 2 ? z * hondo : z; l.push(x + r * Math.cos(t), y + r * Math.sin(t)); }
      return `M${puntos(l, x, y).join('L')}Z`;
    }
    case 'a': {
      const k = z / 42, p = puntos([0, 34, -30, 12, -42, -4, -42, -19, 0, -26, 42, -19, 42, -4, 30, 12].map((c, i) => (i % 2 ? y + c * k : x + c * k)), x, y), R = `${n2(21 * k)} ${n2(21 * k)} ${g} 0 1 `;
      return `M${p[0]}C${p[1]} ${p[2]} ${p[3]}A${R}${p[4]}A${R}${p[5]}C${p[6]} ${p[7]} ${p[0]}Z`;
    }
    case 'g': {
      const p = puntos([x, y - z * 1.9, x + z * 0.35, y - z * 1.2, x + z, y - z * 0.7, x + z, y, x - z, y, x - z, y - z * 0.7, x - z * 0.35, y - z * 1.2], x, y);
      return `M${p[0]}C${p[1]} ${p[2]} ${p[3]}A${z} ${z} 0 0 1 ${p[4]}C${p[5]} ${p[6]} ${p[0]}Z`;
    }
    default: throw new Error(`forma desconocida: ${texto}`);
  }
}

/** Las formas de una capa, sin su tono: las usan también las caras, que traen sus propios colores (ver caras.ts). */
export const formas = (resto: string) => resto.split(';').map(f => forma(f.trim())).join('');

export function trazo(capa: Capa): Trazo {
  const [, tono, grosor, resto] = /^([hncf])([\d.]*)\s+([\s\S]+)$/.exec(capa) ?? [];
  if (!tono) throw new Error(`capa mal escrita: ${capa}`);
  return { tono, grosor: Number(grosor || 0), d: formas(resto) };
}
