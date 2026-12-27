import { CANVAS_WIDTH, CANVAS_HEIGHT, UI_BASE_WIDTH } from './constants';
// Shared drawing and hit-test geometry. Every visible mouse control uses these exact rectangles.
export type Rect={x:number;y:number;w:number;h:number};
export const inside = (x:number,y:number,r:Rect) => x>=r.x && y>=r.y && x<=r.x+r.w && y<=r.y+r.h;

/**
 * Área lógica realmente visible cuando fullscreen usa CSS "cover".
 * El mundo puede recortarse unos píxeles para llenar el monitor, pero todos
 * los controles y textos importantes deben vivir dentro de este rectángulo.
 */
export function coverVisibleCanvasRect(vw:number,vh:number,padding=0):Rect {
  const width=Math.max(1,vw),height=Math.max(1,vh);
  const scale=Math.max(width/CANVAS_WIDTH,height/CANVAS_HEIGHT);
  const visibleW=Math.min(CANVAS_WIDTH,width/scale);
  const visibleH=Math.min(CANVAS_HEIGHT,height/scale);
  const cropX=(CANVAS_WIDTH-visibleW)/2;
  const cropY=(CANVAS_HEIGHT-visibleH)/2;
  const x=cropX+padding,y=cropY+padding;
  return {x,y,w:Math.max(1,visibleW-padding*2),h:Math.max(1,visibleH-padding*2)};
}

export function visibleCanvasRect(padding=0):Rect {
  // El canvas actual se muestra completo tanto en ventana como en fullscreen.
  // coverVisibleCanvasRect se conserva como utilidad de auditoría/regresión,
  // pero ya no debe desplazar la UI durante el juego.
  return {x:padding,y:padding,w:Math.max(1,CANVAS_WIDTH-padding*2),h:Math.max(1,CANVAS_HEIGHT-padding*2)};
}

/**
 * Transformación compartida para las pantallas históricas diseñadas en 480x352.
 * En formatos estrechos las reduce lo mínimo necesario para que ninguna tarjeta,
 * botón o encabezado quede fuera del viewport visible.
 */
export function legacyUiTransform():{x:number;y:number;scale:number} {
  const safe=visibleCanvasRect(0);
  const scale=Math.max(.2,Math.min(1,safe.w/UI_BASE_WIDTH,safe.h/CANVAS_HEIGHT));
  const w=UI_BASE_WIDTH*scale,h=CANVAS_HEIGHT*scale;
  return {
    x:safe.x+(safe.w-w)/2,
    y:safe.y+(safe.h-h)/2,
    scale,
  };
}
export const SWAP_CANCEL:Rect={x:176,y:309,w:128,h:24};
export const ACTIVE_SWAP={x:95,y:78,w:290,h:196,confirm:{x:118,y:228,w:110,h:28},cancel:{x:252,y:228,w:110,h:28}};

export const WARDROBE={x:203,y:70,w:252,h:228,cols:3,cellW:76,cellH:94,gap:6};
