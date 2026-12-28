// Dibujos de los menús. Las escenas son imágenes propias (src/menus/arte); el pollito, los
// objetos y los guardias se pintan con las mismas funciones que usa la partida, así que si su
// arte cambia, aquí cambia solo.
import { memo, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { drawItemIcon } from '../game/itemArt';
import { drawKawaiiDuck, type KawaiiDuckPose } from '../game/kawaiiDuck';
import { pintarFicha } from '../game/collectionUI';
import type { CatalogEntry } from '../game/catalog';
import guarida from './arte/guarida.png';
import horno from './arte/horno.png';
import armario from './arte/armario.png';
import espejo from './arte/espejo.png';
import corcho from './arte/corcho.png';
import bocina from './arte/bocina.png';
import tabla from './arte/tabla.png';
import logo from './arte/logo.png';
import sirena from './arte/sirena.png';
import sirenaApagada from './arte/sirena-apagada.png';
import candado from './arte/candado.png';
import chinche from './arte/chinche.png';

export const ARTE = { guarida, horno, armario, espejo, corcho, bocina, tabla, logo, sirena, 'sirena-apagada': sirenaApagada, candado, chinche };
export type NombreArte = keyof typeof ARTE;

/** Carga las demás escenas cuando la guarida ya se ve, para que abrirlas no parpadee. */
export function precargar() {
  const cargar = () => { for (const n of ['horno', 'armario', 'espejo', 'corcho', 'bocina'] as const) new Image().src = ARTE[n]; };
  const w = window as Window & { requestIdleCallback?: (f: () => void) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(cargar); else window.setTimeout(cargar, 800);
}

/** Escena de fondo, centrada en la ventana. Si no carga, queda el color de fondo de la pantalla. */
export function Escena({ de, escala, dy = 0, children }: { de: 'guarida' | 'horno' | 'armario'; escala: number; dy?: number; children?: ReactNode }) {
  return <div className={`mn-escena de-${de}`} aria-hidden="true" style={{ ['--img' as string]: `url(${ARTE[de]})`, ['--ex' as string]: escala, ['--dy' as string]: `${dy}px` }}>
    <i /><i /><i />{children}
  </div>;
}

/** Imagen de píxeles agrandada sin suavizar. */
export function Arte({ de, ancho, alto, className, style, texto }: { de: NombreArte; ancho: number; alto: number; className?: string; style?: CSSProperties; texto?: string }) {
  return <img src={ARTE[de]} alt={texto ?? ''} aria-hidden={texto ? undefined : true} draggable={false} width={ancho} height={alto} className={`mn-px ${className ?? ''}`} style={{ width: ancho, height: alto, ...style }} />;
}

type Pinta = (c: CanvasRenderingContext2D, cuadro: number) => void;
/** Lienzo de w×w píxeles mostrado a `ancho`. Con `cada` se vuelve a pintar solo, sin pasar por React. */
export function Lienzo({ w, h = w, ancho, pinta, clave, cada = 0, className, style }: {
  w: number; h?: number; ancho: number; pinta: Pinta; clave: string; cada?: number; className?: string; style?: CSSProperties;
}) {
  const ref = useRef<HTMLCanvasElement>(null), pintaRef = useRef(pinta);
  pintaRef.current = pinta;
  useEffect(() => {
    const ctx = ref.current?.getContext('2d'); if (!ctx) return;
    let cuadro = 0;
    const va = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h); ctx.imageSmoothingEnabled = false;
      try { pintaRef.current(ctx, cuadro); } catch { /* un dibujo que falla no debe tirar el menú */ }
      cuadro++;
    };
    va();
    if (!cada) return;
    const t = window.setInterval(() => { if (!document.hidden) va(); }, cada);
    return () => window.clearInterval(t);
  }, [clave, cada, w, h]);
  return <canvas ref={ref} width={w} height={h} aria-hidden="true" className={`mn-px ${className ?? ''}`} style={{ width: ancho, height: ancho * h / w, ...style }} />;
}

/** Objeto, arma, comida o moneda. */
export const Icono = memo(function Icono({ id, ancho, className, silueta = false }: { id: string; ancho: number; className?: string; silueta?: boolean }) {
  const w = ancho > 96 ? 144 : 96;
  return <Lienzo w={w} ancho={ancho} clave={`${id}|${w}|${silueta}`} className={className} pinta={c => drawItemIcon(c, 0, 0, id, w, undefined, silueta)} />;
});
export const Moneda = ({ ancho }: { ancho: number }) => <Icono id="golden_crumb" ancho={ancho} />;

/** Lo que se asoma el sombrero más alto por encima de la celda. */
const SOMBRERO = 8;
const VUELTA: KawaiiDuckPose[] = ['down', 'down-right', 'right', 'up-right', 'up', 'up-left', 'left', 'down-left'];
/**
 * El pollito con un aspecto puesto. Ocupa una celda de 36×36 (el pollito mide 30); el sombrero se asoma
 * por arriba sin mover nada de lo que está alrededor.
 * `vida`: parpadea y respira. `gira`: da la vuelta como en un espejo.
 */
export const Pollito = memo(function Pollito({ aspecto, ancho, cara = 'open', vida = false, gira = false, className, style }: {
  aspecto: string; ancho: number; cara?: 'open' | 'dizzy'; vida?: boolean; gira?: boolean; className?: string; style?: CSSProperties;
}) {
  return <Lienzo w={144} h={(36 + SOMBRERO) * 4} ancho={ancho} clave={`${aspecto}|${cara}|${vida}|${gira}`} cada={vida || gira ? 140 : 0} className={className} style={{ marginTop: -ancho * SOMBRERO / 36, ...style }} pinta={(c, n) => {
    const pestanea = vida && n % 30 > 27, pose = gira ? (n % 64 < 34 ? 'down' : VUELTA[Math.floor((n % 64 - 34) / 30 * 8) % 8]) : 'down';
    c.setTransform(4, 0, 0, 4, 0, 0);
    if (vida && n % 12 > 5) { c.translate(0, .5); }
    drawKawaiiDuck(c, 3, 3 + SOMBRERO, 0, pose, { face: pestanea ? 'blink' : cara, aspecto });
  }} />;
});

/** Pieza de la Colección. Lo que falta por descubrir sale como silueta. */
export const Ficha = memo(function Ficha({ de, ancho, oculta = false, className }: { de: CatalogEntry; ancho: number; oculta?: boolean; className?: string }) {
  const w = ancho > 96 ? 288 : 144;
  return <Lienzo w={w} ancho={ancho} clave={`${de.category}/${de.id}|${w}|${oculta}`} className={className} pinta={c => pintarFicha(c, de, 0, 0, w, 0, oculta)} />;
});

export const Sirenas = ({ cuantas, ancho = 30 }: { cuantas: number; ancho?: number }) => <span className="mn-sirenas" role="img" aria-label={`Vigilancia ${cuantas} de 4`}>
  {[0, 1, 2, 3].map(i => <Arte key={i} de={i < cuantas ? 'sirena' : 'sirena-apagada'} ancho={ancho} alto={ancho * .8} />)}
</span>;
