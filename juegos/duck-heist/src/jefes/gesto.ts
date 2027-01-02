// Las poses. Cada una es una función pura de qué hace y qué tanto lleva, para que con amigos todos vean lo mismo.
// Todos miran a la izquierda: un giro positivo sube el brazo de enfrente, y el ángulo del arma se cuenta desde parada (0) hacia enfrente (negativo).
import type { Estilo, Ficha } from './estilos';

/** [dx, dy, giro, ancho, alto] en puntos de la sala. */
export type Mov = [number, number, number, number, number];
export interface Pose { raiz: Mov; torso: Mov; cabeza: Mov; brazoA: Mov; brazoB: Mov; canon: Mov; pieA: Mov; pieB: Mov; atras: Mov; /** Giro del arma, visto desde el torso. */ arma: number; /** Qué tanto se ve. */ hay: number; /** Le arde el pecho, del 0 al 1. */ pecho: number; /** Estrellitas de mareo. */ mareo: boolean }
const S = Math.sin, pinza = (v: number) => Math.max(0, Math.min(1, v)), suave = (k: number) => k * k * (3 - 2 * k), sale = (k: number) => 1 - (1 - k) ** 3, entra = (k: number) => k * k * k;
const mez = (a: number, b: number, k: number) => a + (b - a) * k;
export const quieta = (): Pose => ({ raiz: [0, 0, 0, 1, 1], torso: [0, 0, 0, 1, 1], cabeza: [0, 0, 0, 1, 1], brazoA: [0, 0, 0, 1, 1], brazoB: [0, 0, 0, 1, 1], canon: [0, 0, 0, 1, 1], pieA: [0, 0, 0, 1, 1], pieB: [0, 0, 0, 1, 1], atras: [0, 0, 0, 1, 1], arma: 0, hay: 1, pecho: 0, mareo: false });
/** Qué tan rápido respira y camina cada estilo. */
const RITMO: Record<Estilo, number> = { pesados: 2, acero: 1.9, maquinas: 2.4, maldicion: 1.6, lucha: 3, alcancia: 1.8 };

/** En qué parte de la zancada va, hacia dónde (1 de frente, -1 de reversa, 0 para arriba o para abajo) y qué tanto se menea. */
export interface Paso { fase: number; rumbo: number; brio: number }
/** `t` en segundos, `anda` qué tanto se está moviendo (0 a 1), `m` el tamaño de la figura en medidas del dibujo. */
export function pose(f: Ficha, gesto: string | undefined, k: number, t: number, anda: number, mira = 0, va?: Paso): Pose {
  const p = quieta(), r = RITMO[f.estilo], flota = f.cuerpo === 'vuela' || f.cuerpo === 'espectro', masa = f.cuerpo === 'masa', u = f.nivel === 'mini' ? .62 : f.nivel === 'sub' ? .78 : 1; k = pinza(k);
  // De base: respira; y si anda, camina.
  const b = S(t * r), { fase: w, rumbo, brio } = va ?? { fase: t * (6 + r * 1.5) * 1.1, rumbo: 1, brio: 1 }, pasea = anda > .05 && !gesto;
  p.torso[1] = b * 1.3 * u; p.cabeza[1] = S(t * r - .7) * 1.2 * u; p.brazoA[2] = S(t * r * .8 + .4) * .03; p.brazoB[2] = -S(t * r * .8) * .03; p.atras[2] = S(t * 1.5) * .025; p.atras[4] = 1 + b * .012;
  if (flota) p.raiz[1] = -7 + S(t * 2.2) * 3; if (masa) { p.raiz[3] = 1 + S(t * 3) * .02; p.raiz[4] = 1 - S(t * 3) * .025; }
  // Camina: una pata adelante y otra atrás, el cuerpo cae sobre la que pisa y los brazos van al revés. De frente levanta más las rodillas.
  if (anda > .05 && !flota && !masa) {
    const a = S(w), l = Math.abs(rumbo), va4 = f.cuerpo === 'aranas' || f.estilo === 'alcancia', orugas = f.cuerpo === 'orugas', g = anda * brio, abre = f.estilo === 'alcancia' ? .17 : va4 ? .1 : f.cuerpo === 'patas' ? .34 : .6, junta = f.cuerpo === 'patas' ? 5 : 7.5, cae = va4 || orugas ? 0 : 36 * (1 - Math.cos(abre * Math.abs(a) * (.25 + .75 * l)));
    for (const [e, s] of [[p.pieA, 1], [p.pieB, -1]] as const) { const k = a * s, sube = Math.max(0, Math.cos(w) * s), queda = Math.max(0, -k * rumbo); e[0] = ((va4 ? -k * 6 * l : (s * (pasea ? junta : 2) - k * 3) * l)) * u * anda; e[1] = (cae - sube * (va4 ? 6 + 5 * (1 - l) : 4 + 6 * (1 - l)) - queda * abre * 4) * u * anda; e[2] = k * abre * (.25 + .75 * l) * anda; e[4] = 1 - sube * (va4 ? .06 : .14 + .12 * (1 - l)) * anda; }
    if (orugas) { p.torso[1] += S(w * 2) * 1.1 * u * g; p.torso[2] = a * .02 * g - rumbo * .03 * g; p.raiz[1] = Math.round(S(w * 3) * .7) * g; }
    else { p.torso[1] += (cae * .8 - 1.6) * u * anda; p.torso[0] += a * (1.4 + 1.6 * (1 - l)) * u * g; p.torso[2] = (a * (.055 + .03 * (1 - l)) - rumbo * .05) * g; p.cabeza[2] = -a * .07 * g; p.cabeza[0] = -S(w * 2 + .7) * 1.6 * u * g; p.cabeza[1] += Math.cos(w * 2 - .5) * 1.5 * u * g; }
    const br = (orugas ? .1 : f.arma === 'canon' || f.estilo === 'maquinas' ? .16 : .36) * anda * (.5 + .5 * brio); p.brazoA[2] -= a * br; p.brazoB[2] += a * br * 1.15; p.brazoA[1] = p.brazoB[1] = -Math.abs(a) * 1.2 * u * g; p.atras[2] += (.05 - a * .05) * anda; p.atras[3] = 1 + Math.abs(a) * .03 * g;
  }
  // La masa se estira y se junta, como oruga. El que flota se ladea hacia donde va.
  if (anda > .05 && masa) { const a = S(w), g = anda * (.5 + .5 * brio); p.raiz[3] = 1 + a * .1 * g; p.raiz[4] = 1 - a * .12 * g; p.raiz[1] = -Math.max(0, -a) * 4 * u * g; p.torso[2] = (S(w - .8) * .06 - rumbo * .05) * g; p.brazoA[2] -= a * .3 * g; p.brazoB[2] += a * .3 * g; p.cabeza[1] += S(w - 1) * 2 * u * g; }
  if (anda > .05 && flota) { const a = S(w), g = anda * (.4 + .6 * brio); p.raiz[2] = (-.15 * rumbo + S(t * 2.6) * .025) * g; p.raiz[1] -= (1 + S(w * 2)) * 2 * u * g; p.atras[2] += (.12 * rumbo + a * .05) * g; p.torso[2] = a * .05 * g; p.cabeza[2] = -a * .07 * g; p.cabeza[0] = -Math.abs(a) * 2 * rumbo * u * g; p.brazoA[2] -= (.1 + a * .17) * g; p.brazoB[2] += (.14 - a * .22) * g; p.brazoB[1] = a * 2 * u * g; }
  const brazos = (a: number, b2: number) => { p.brazoA[2] = a; p.brazoB[2] = b2; }, echa = (g: number, x = 0) => { p.torso[2] = g; p.torso[0] += x; }, cuelga = f.arma === 'portafolio' || f.arma === 'cadena', base = cuelga ? 0 : -.24, agarra = (v: number) => { p.arma = base * Math.max(0, 1 - Math.abs(v) * 1.5) + v; }; p.arma = base + S(t * r * .8) * .02;
  switch (gesto) {
    // Levanta el arma por arriba de la cabeza y la deja caer.
    case 'alza': { const q = sale(k), m = S(k * 60) * .02 * k; brazos(mez(0, 2.25, q) + m, mez(0, -.35, q)); agarra(mez(0, .55, q)); echa(mez(0, .13, q), 2 * q); p.cabeza[2] = mez(0, -.1, q); p.pieA[0] = -3 * q; p.raiz[4] = 1 + .03 * q; break; }
    case 'pega': { const q = pinza(k / .28), g = entra(q), v = k > .7 ? suave((k - .7) / .3) : 0; brazos(mez(mez(2.25, .55, g), 0, v), mez(mez(-.35, .3, g), 0, v)); agarra(mez(mez(.55, -1.75, g), 0, v)); echa(mez(mez(.13, -.24, g), 0, v), mez(-7 * g, 0, v)); p.torso[1] += mez(5 * g, 0, v); p.cabeza[2] = mez(.12 * g, 0, v); p.pieA[0] = mez(-7 * g, 0, v); p.raiz[4] = 1 - .05 * g * (1 - v); break; }
    // Echa el arma para atrás y barre de lado.
    case 'lado': { const q = sale(k); brazos(mez(0, -.55, q), mez(0, .3, q)); agarra(mez(0, 1.35, q)); echa(mez(0, .16, q), 5 * q); p.cabeza[2] = -.08 * q; p.raiz[3] = 1 - .05 * q; break; }
    case 'barre': { const q = pinza(k / .35), g = sale(q), v = k > .7 ? suave((k - .7) / .3) : 0; brazos(mez(mez(-.55, 1.45, g), 0, v), mez(mez(.3, -.5, g), 0, v)); agarra(mez(mez(1.35, -1.65, g), 0, v)); echa(mez(mez(.16, -.2, g), 0, v), mez(mez(5, -8, g), 0, v)); p.raiz[3] = 1 + .05 * S(q * 3.14); p.pieA[0] = mez(-6 * g, 0, v); break; }
    // Estocada: junta el arma al cuerpo y la clava de frente.
    case 'junta': { const q = sale(k); brazos(mez(0, -.35, q), mez(0, .25, q)); agarra(mez(0, -1.35, q)); echa(.12 * q, 7 * q); p.raiz[4] = 1 - .05 * q; p.raiz[3] = 1 + .03 * q; break; }
    case 'clava': { const q = sale(pinza(k / .2)), v = k > .75 ? suave((k - .75) / .25) : 0; brazos(mez(mez(-.35, 1.15, q), 0, v), mez(-.6 * q, 0, v)); agarra(mez(mez(-1.35, -1.57, q), 0, v)); echa(mez(mez(.12, -.3, q), 0, v), mez(-10 * q, 0, v)); p.pieA[0] = mez(-10 * q, 0, v); p.pieB[0] = mez(7 * q, 0, v); break; }
    // Salto: se encoge, vuela y aplasta.
    case 'agacha': { const q = sale(k); p.raiz[4] = 1 - .17 * q; p.raiz[3] = 1 + .1 * q; brazos(.5 * q, -.5 * q); agarra(.2 * q); p.torso[1] += 6 * q; p.cabeza[1] += 3 * q; break; }
    case 'vuela': { const e = S(k * 3.14); p.raiz[4] = 1 + .07 * (1 - e); p.raiz[3] = 1 - .05 * (1 - e); brazos(1.5 + S(t * 20) * .05, -1.5); agarra(.8); p.pieA[1] = -7 * u; p.pieB[1] = -3 * u; p.pieA[2] = .2; p.atras[4] = 1.15; p.atras[2] = -.1; p.torso[2] = mez(.1, -.1, k); break; }
    case 'cae': { const q = 1 - sale(k); p.raiz[4] = 1 - .2 * q; p.raiz[3] = 1 + .14 * q; brazos(.6 * q, -.6 * q); agarra(-.6 * q); p.torso[1] += 6 * q; break; }
    // Pisotón: sube la pata y azota.
    case 'pata': { const q = sale(k); p.pieA[1] = -17 * u * q; p.pieA[0] = -5 * q; p.pieA[2] = .25 * q; echa(.14 * q, 3 * q); brazos(1 * q, -.9 * q); agarra(.35 * q); break; }
    case 'pisa': { const q = 1 - sale(k); p.raiz[4] = 1 - .1 * q; p.raiz[3] = 1 + .06 * q; echa(-.1 * q, -4 * q); brazos(.35 * q, -.35 * q); break; }
    // Embestida.
    case 'rasca': { const q = sale(k), a = S(t * 26); p.pieB[0] = (4 + a * 4) * q; p.pieB[1] = -Math.max(0, a) * 3; echa(-.2 * q, -3 * q); brazos(-.3 * q, .5 * q); agarra(.5 * q); p.cabeza[2] = .12 * q; break; }
    case 'corre': { const a = S(t * 24); p.pieA[0] = a * 10 * u; p.pieB[0] = -a * 10 * u; p.pieA[1] = -Math.max(0, S(t * 24 + 1.2)) * 7 * u; p.pieB[1] = -Math.max(0, -S(t * 24 + 1.2)) * 7 * u; echa(-.3, -8); p.torso[1] += Math.abs(a) * 2.4; brazos(-.55, .7); agarra(.9); p.cabeza[2] = .2; p.atras[2] = -.24; p.atras[4] = 1.06; break; }
    // Avienta lo que trae.
    case 'atrasa': { const q = sale(k); brazos(2.5 * q, -.5 * q); agarra(.9 * q); echa(.2 * q, 4 * q); p.pieA[1] = -4 * u * q; break; }
    case 'suelta': { const q = sale(pinza(k / .3)), v = k > .65 ? suave((k - .65) / .35) : 0; brazos(mez(mez(2.5, .75, q), 0, v), mez(mez(-.5, .4, q), 0, v)); agarra(mez(mez(.9, -1.2, q), 0, v)); echa(mez(mez(.2, -.2, q), 0, v), mez(-6 * q, 0, v)); break; }
    // Grito, orden o reto.
    case 'grita': { const q = k < .2 ? sale(k / .2) : k > .8 ? 1 - suave((k - .8) / .2) : 1, v = S(t * 42) * .7 * q; echa(.1 * q, v); p.cabeza[0] = v * 1.4; p.cabeza[2] = -.12 * q; p.cabeza[3] = p.cabeza[4] = 1 + .08 * q; brazos(1.25 * q, -1.25 * q); agarra(.5 * q); p.raiz[4] = 1 + .04 * q; break; }
    case 'pose': { const q = k < .2 ? sale(k / .2) : k > .88 ? 1 - suave((k - .88) / .12) : 1, v = S(t * 9) * .09 * q; brazos(2.35 * q + v, -2.35 * q - v); agarra(.4 * q); echa(0); p.torso[3] = 1 + .05 * q; p.raiz[4] = 1 + .03 * q; p.cabeza[2] = S(t * 4.5) * .1 * q; p.atras[4] = 1 + .05 * q; break; }
    // Molinete: da vueltas con el arma estirada.
    case 'gira': { const a = t * 15, c = Math.cos(a); p.raiz[3] = Math.abs(c) < .25 ? .25 * (c < 0 ? -1 : 1) : c; brazos(1.35, -1.35); agarra(-1.5); p.atras[3] = 1.2; p.torso[1] += S(a * 2) * 1.2; break; }
    case 'cubre': { const q = sale(Math.min(1, k * 3)); brazos(.35 * q, .2 * q); agarra(-.5 * q); echa(-.06 * q, -2 * q); p.raiz[4] = 1 - .04 * q; p.cabeza[1] += 3 * q; break; }
    // Le faltó el aire: aquí se le pega de más.
    case 'mareo': { const q = k > .88 ? 1 - suave((k - .88) / .12) : 1; echa(S(t * 4) * .09 * q - .05 * q, S(t * 4) * 3 * q); p.cabeza[2] = (S(t * 4 + 1) * .2 + .1) * q; p.cabeza[1] += 5 * q; brazos(-.12 * q + S(t * 4) * .1, .12 * q + S(t * 4) * .1); agarra(-.5 * q); p.raiz[4] = 1 - .06 * q; p.mareo = q > .5; break; }
    // Máquinas.
    case 'apunta': { const q = sale(k); brazos(0, -.06 * q); p.canon[2] = mira * q + S(k * 50) * .03 * k; agarra(0); p.pecho = q; break; }
    case 'dispara': { const a = Math.max(0, S(t * 46)); brazos(0, -.05 - a * .04); p.canon[2] = mira; p.canon[0] = Math.cos(mira) * a * 4; p.canon[1] = S(mira) * a * 4; p.brazoB[0] = -a * 2; p.pecho = .6 + a * .4; break; }
    case 'carga': { const q = k; p.torso[0] += S(t * 70) * 1.4 * q; p.torso[1] += 3 * q; p.pecho = q; brazos(.3 * q, -.3 * q); p.raiz[4] = 1 - .05 * q; break; }
    // Maldición.
    case 'jala': { const q = k < .12 ? k / .12 : k > .9 ? 1 - (k - .9) / .1 : 1; brazos(1.7 * q + S(t * 11) * .06, -1.7 * q); agarra(.3 * q); echa(.12 * q); p.cabeza[2] = -.16 * q; p.pecho = q; p.torso[3] = 1 + S(t * 13) * .025 * q; p.raiz[1] -= 4 * q; break; }
    case 'hunde': { const q = suave(k); p.raiz[4] = 1 - .55 * q; p.raiz[3] = 1 + .25 * q; p.hay = 1 - q; brazos(1.6 * q, -1.6 * q); break; }
    case 'sale': { const q = sale(k); p.raiz[4] = .4 + .6 * q + S(k * 3.14) * .1; p.raiz[3] = 1.3 - .3 * q; p.hay = Math.min(1, k * 3); brazos(1.9 * (1 - q), -1.9 * (1 - q)); break; }
    // Alcancía: se hace bolita y rueda, se sacude, se llena el buche y escupe.
    case 'rueda': { const a = -t * 11, h = 17; p.raiz[2] = a; p.raiz[0] = -S(a) * h; p.raiz[1] = Math.cos(a) * h - h + 15; for (const e of [p.pieA, p.pieB]) { e[1] = -6; e[3] = e[4] = .55; } p.cabeza[0] = 7; p.cabeza[1] = 5; p.cabeza[3] = p.cabeza[4] = .9; p.atras[3] = p.atras[4] = .5; break; }
    case 'sacude': { const q = k < .1 ? k / .1 : k > .9 ? (1 - k) / .1 : 1, v = S(t * 26), b = Math.abs(S(t * 13)); p.raiz[1] = -b * 9 * q; p.raiz[4] = 1 + (b - .5) * .09 * q; p.torso[2] = v * .09 * q; p.cabeza[2] = -v * .1 * q; p.pieA[1] = v * 2 * q; p.pieB[1] = -v * 2 * q; p.pecho = q; break; }
    case 'llena': { const q = sale(k); echa(.13 * q, 5 * q); p.cabeza[0] = 5 * q; p.cabeza[2] = .16 * q; p.cabeza[3] = p.cabeza[4] = 1 + .1 * q; p.torso[3] = 1 + .05 * q; p.raiz[0] = S(k * 60) * k; break; }
    case 'escupe': { const v = S(t * 40); echa(-.06, -3 + v); p.cabeza[0] = -4 + v * 1.4; p.cabeza[2] = -.06 + v * .02; p.cabeza[3] = 1.06; p.cabeza[4] = .96; break; }
    case 'roto': { p.hay = k > .8 ? 1 - (k - .8) / .2 : 1; break; }
    // De fase: tiembla, se infla y suelta.
    case 'cambia': { const q = S(k * 3.14), v = S(t * 60) * 2 * q; p.raiz[0] = v; echa(.14 * q); p.cabeza[2] = -.2 * q; brazos(1.8 * q, -1.8 * q); agarra(.6 * q); p.raiz[3] = 1 + .07 * q; p.raiz[4] = 1 + .05 * q; p.pecho = q; break; }
    // Tirado en la lona.
    case 'tirado': { const q = k < .1 ? k / .1 : k > .8 ? 1 - suave((k - .8) / .2) : 1; p.raiz[2] = 1.35 * q; p.raiz[1] = -8 * q; brazos(1.2 * q, -1.2 * q); agarra(.5 * q); p.pieA[2] = S(t * 8) * .12 * q; p.mareo = q > .6; break; }
    case 'clavado': { p.raiz[2] = -1.1; p.raiz[1] = -14 * u; brazos(2.4, -2.4); agarra(.2); p.pieA[2] = -.2; p.atras[2] = .2; break; }
    case 'muere': { const q = sale(pinza(k * 1.6)), v = S(t * 50) * (1 - k) * 2; p.raiz[0] = v; p.raiz[2] = 1.25 * entra(pinza(k * 1.25)); p.raiz[4] = 1 - .1 * q; p.cabeza[2] = -.3 * q; brazos(1.5 * q, -1.4 * q); agarra(1.2 * q); p.hay = k > .7 ? 1 - (k - .7) / .3 : 1; break; }
  }
  return p;
}
