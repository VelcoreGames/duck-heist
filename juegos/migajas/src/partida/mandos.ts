// Lo que hacen las manos: teclado y ratón en la computadora, dedos en el celular. Aquí solo se apunta; la partida decide qué significa.
import { enPc } from '../lugar.ts';

export type Tecla = 'mochila' | 'construir' | 'comer' | 'pausa' | 'mapa' | 'quitar' | 'ordenes';
const MUEVE: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const HACE: Record<string, Tecla> = { Tab: 'mochila', KeyI: 'mochila', KeyB: 'construir', KeyC: 'construir', KeyF: 'comer', KeyQ: 'comer', Escape: 'pausa', KeyP: 'pausa', KeyM: 'mapa', KeyX: 'quitar', KeyR: 'ordenes' };

export class Mandos {
  /** Palanca del celular, de -1 a 1. */ palanca: [number, number] = [0, 0];
  /** El botón de acción: si está picado y si acaba de picarse. */ abajo = false; recien = false;
  /** Dónde está el ratón en la ventana. Nulo si se está usando el teclado o el dedo. */ raton: [number, number] | null = null; /** Cuándo se movió. Si se camina con teclas y lleva rato quieto, cuenta lo que se tiene enfrente. */ private movio = 0;
  /** Un toque al mundo, en la ventana. */ toque: [number, number] | null = null; derecho = false;
  private teclas = new Set<string>(); private raya = false; private fuera: (() => void)[] = []; private alPicar: (t: Tecla) => void; private activo: () => boolean;
  constructor(zona: HTMLElement, alPicar: (t: Tecla) => void, activo: () => boolean) {
    this.alPicar = alPicar; this.activo = activo; const pon = <K extends keyof WindowEventMap>(e: K, f: (ev: WindowEventMap[K]) => void, en: EventTarget = window) => { en.addEventListener(e, f as EventListener, { passive: false }); this.fuera.push(() => en.removeEventListener(e, f as EventListener)); };
    pon('blur', () => this.suelta()); if (!enPc) { this.dedos(zona, pon); return; }
    pon('keydown', ev => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || (ev.target as HTMLElement | null)?.closest?.('input,textarea')) return; const h = HACE[ev.code]; if (h) { ev.preventDefault(); if (!ev.repeat) this.alPicar(h); return; } if (!this.activo()) return;
      if (MUEVE[ev.code]) { ev.preventDefault(); this.teclas.add(ev.code); if (performance.now() - this.movio > 1500) this.raton = null; } else if (ev.code === 'KeyE' || ev.code === 'Space' || ev.code === 'Enter') { ev.preventDefault(); if (!ev.repeat) { this.raton = null; this.abajo = this.recien = true; this.raya = false; } }
    });
    pon('keyup', ev => { this.teclas.delete(ev.code); if ((ev.code === 'KeyE' || ev.code === 'Space' || ev.code === 'Enter') && !this.raya) this.abajo = false; });
    pon('pointermove', ev => { if (ev.pointerType !== 'mouse' || !this.activo() || Math.abs(ev.movementX) + Math.abs(ev.movementY) < 1) return; this.raton = [ev.clientX, ev.clientY]; this.movio = performance.now(); });
    pon('pointerdown', ev => { if (ev.target !== zona) return; ev.preventDefault(); (document.activeElement as HTMLElement | null)?.blur?.(); if (ev.button === 2) { this.derecho = true; return; } if (ev.button) return; this.raton = [ev.clientX, ev.clientY]; this.abajo = this.recien = this.raya = true; }, zona);
    pon('pointerup', ev => { if (!ev.button && this.raya) this.abajo = this.raya = false; }); pon('contextmenu', ev => ev.preventDefault(), zona);
  }
  // ---- el celular: arrastrar en cualquier parte camina; un toque corto pica lo que se toca
  private dedo = -1; private ancla: [number, number] = [0, 0]; private jala = false; private desde = 0;
  /** Le avisa a la pantalla dónde va la palanca: el centro y la perilla. Nulo al soltar. */ alPalanca: ((en: { x: number; y: number; dx: number; dy: number } | null) => void) | null = null; /** Hasta dónde llega la perilla, en píxeles. */ radio = 52;
  private dedos(zona: HTMLElement, pon: <K extends keyof WindowEventMap>(e: K, f: (ev: WindowEventMap[K]) => void, en?: EventTarget) => void) {
    pon('pointerdown', ev => { if (ev.target !== zona) return; if (this.dedo >= 0) { this.toque = [ev.clientX, ev.clientY]; return; } this.dedo = ev.pointerId; this.ancla = [ev.clientX, ev.clientY]; this.jala = false; this.desde = performance.now(); try { zona.setPointerCapture(ev.pointerId); } catch { /* ya se soltó */ } }, zona);
    pon('pointermove', ev => {
      if (ev.pointerId !== this.dedo) return; let dx = ev.clientX - this.ancla[0], dy = ev.clientY - this.ancla[1]; const d = Math.hypot(dx, dy), R = this.radio; if (!this.jala && d < 9) return; this.jala = true;
      if (d > R * 1.25) { const k = (d - R * 1.25) / d; this.ancla[0] += dx * k; this.ancla[1] += dy * k; dx = ev.clientX - this.ancla[0]; dy = ev.clientY - this.ancla[1]; } const e = Math.hypot(dx, dy), v = Math.min(1, e / R), f = v < .16 ? 0 : Math.max(.45, v) / (e || 1); this.palanca = this.activo() ? [dx * f, dy * f] : [0, 0]; const t = Math.min(1, R / (e || 1)); this.alPalanca?.({ x: this.ancla[0], y: this.ancla[1], dx: dx * t, dy: dy * t });
    });
    const alza = (ev: PointerEvent, corto: boolean) => { if (ev.pointerId !== this.dedo) return; if (corto && !this.jala && performance.now() - this.desde < 380) this.toque = [ev.clientX, ev.clientY]; this.sueltaPalanca(); }; pon('pointerup', ev => alza(ev, true)); pon('pointercancel', ev => alza(ev, false));
  }
  private sueltaPalanca() { this.dedo = -1; this.jala = false; this.palanca = [0, 0]; this.alPalanca?.(null); }
  mueve(): [number, number] { let [x, y] = this.palanca; for (const t of this.teclas) { const m = MUEVE[t]; if (m) { x += m[0]; y += m[1]; } } return [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))]; }
  /** Todo suelto: al abrir un cuadro o cambiar de ventana no se queda nada picado. */
  suelta() { this.teclas.clear(); this.sueltaPalanca(); this.abajo = this.recien = this.derecho = this.raya = false; this.toque = this.raton = null; }
  quita() { for (const f of this.fuera) f(); this.fuera = []; }
}
