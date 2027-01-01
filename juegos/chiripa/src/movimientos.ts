// Las cuentas de lo que se mueve, sin tocar la pantalla. Quien dibuja es efectos.ts.

/** Un lugar de la pantalla y a qué tamaño se ve ahí lo que viaja. */
export interface Parada { x: number; y: number; e: number; }
const suave = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
/** El camino de algo que se avienta de un lugar a otro: sube `alto` a la mitad y llega frenando. */
export function curva(de: Parada, a: Parada, alto: number, pasos: number): Parada[] {
  return Array.from({ length: pasos + 1 }, (_, i) => {
    if (i === pasos) return { ...a };
    const t = suave(i / pasos), lleva = (p: number, q: number) => p + (q - p) * t;
    return { x: lleva(de.x, a.x), y: lleva(de.y, a.y) - alto * 4 * t * (1 - t), e: lleva(de.e, a.e) };
  });
}

/** Un número que se cuenta solo: rápido al principio y frena al llegar. `t` va de 0 a 1. */
export const subiendo = (de: number, a: number, t: number) => Math.round(de + (a - de) * (1 - (1 - Math.min(1, t)) ** 3));

export type Forma = 'papel' | 'naipe' | 'chispa' | 'humo' | 'aro' | 'corazon' | 'luna' | 'hoja' | 'sol' | 'abre' | 'cierra';
/** Un pedacito de algo que salió volando. Lo que mide tiempo va en segundos y lo demás en pixeles. */
export interface Grano {
  x: number; y: number; vx: number; vy: number;
  /** Cuánto lo jala el suelo y cuánto lo frena el aire. */
  g: number; roce: number;
  giro: number; vgiro: number;
  /** Los papelitos también dan vueltas de canto. */
  vuelta: number; vvuelta: number;
  tam: number; crece: number; color: string; forma: Forma;
  /** Con edad negativa todavía no sale. */
  edad: number; dura: number;
}

/** Lo mueve un instante. Dice si sigue vivo. */
export function moverGrano(p: Grano, dt: number): boolean {
  p.edad += dt;
  if (p.edad <= 0) return true;
  const freno = Math.exp(-p.roce * dt);
  p.vy += p.g * dt; p.vx *= freno; p.vy *= freno;
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.giro += p.vgiro * dt; p.vuelta += p.vvuelta * dt;
  return p.edad < p.dura;
}
