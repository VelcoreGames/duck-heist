// Teclado y control de consola para los menús. App.tsx le pasa cada tecla o botón y Mando
// decide: mover la selección, aceptar, volver, cambiar de pestaña o un atajo de la pantalla.
import { playUiMove } from '../game/audio';
import { getBuild } from '../game/itemRules';
import type { PadAction } from '../game/gamepad';
import type { GameEngine } from '../game/types';
import type { Acciones } from './acciones';
import { pantallaDe } from './estado';
import { Foco, type Dir } from './foco';

const DIR_TECLA: Record<string, Dir> = {
  arrowup: 'arriba', w: 'arriba', arrowdown: 'abajo', s: 'abajo', arrowleft: 'izquierda', a: 'izquierda', arrowright: 'derecha', d: 'derecha',
};
const DIR_PAD: Partial<Record<PadAction, Dir>> = { up: 'arriba', down: 'abajo', left: 'izquierda', right: 'derecha' };
const EN_COMBATE = new Set(['arma', 'activo', 'taller', 'taller:cambio', 'recompensa', 'mercado']);
/** Lo que tarda en aceptar botones una pantalla que se abre a mitad de un tiroteo. El ticket espera más: sale mientras todavía estás disparando. */
export const GUARDIA_MS = 250, GUARDIA_TICKET_MS = 600;

export class Mando {
  readonly foco: Foco;
  /** Verdadero cuando se está usando teclado o control: solo entonces se dibuja el marco de selección. */
  teclas = false;
  pantalla: string | null = null;
  private listoEn = 0;
  private sonoEn = 0;
  /** El elemento de Menus.tsx; él mismo se registra aquí. */
  raiz: () => HTMLElement | null = () => null;
  constructor(private e: GameEngine, private a: Acciones, private alCambiar: () => void) { this.foco = new Foco(() => this.raiz()); }

  /** Menus lo llama cada vez que cambia la pantalla que se ve. */
  abrir(p: string | null) {
    this.pantalla = p;
    if (!p) { this.foco.olvidarTodo(); return; }
    this.listoEn = EN_COMBATE.has(p) ? performance.now() + GUARDIA_MS : p === 'ticket' ? performance.now() + GUARDIA_TICKET_MS : 0;
    this.foco.abrir(p);
  }
  enGuardia() { return performance.now() < this.listoEn; }
  escribiendo() { return document.activeElement instanceof HTMLInputElement && !!this.foco.actual(); }
  volver() { if (this.pantalla) this.foco.olvidar(this.pantalla); this.a.volver(); }
  modo(teclas: boolean) { if (this.teclas !== teclas) { this.teclas = teclas; this.alCambiar(); } }
  suena() { const t = performance.now(); if (t - this.sonoEn > 40) { this.sonoEn = t; playUiMove(); } }
  mover(d: Dir) { if (this.foco.mover(d)) this.suena(); }

  /** Devuelve true si la tecla era para un menú (y entonces la partida no la recibe). */
  tecla(ev: KeyboardEvent): boolean {
    const e = this.e, a = this.a, p = pantallaDe(e);
    if (!p) return false;
    const k = ev.key.toLowerCase(), dir = DIR_TECLA[k];
    if (this.escribiendo()) {
      // Un campo puede decir qué botón se aprieta con Enter.
      const manda = k === 'enter' ? (document.activeElement as HTMLElement).dataset.enter : undefined;
      if (manda) { ev.preventDefault(); if (!ev.repeat) { this.modo(true); this.foco.ponerId(manda); this.foco.aceptar(); } }
      else if (k === 'enter' || k === 'escape') { ev.preventDefault(); this.modo(true); this.foco.inicial(); }
      else if (k === 'tab') { ev.preventDefault(); this.modo(true); this.foco.siguiente(ev.shiftKey ? -1 : 1); }
      else if (k === 'arrowup' || k === 'arrowdown') { ev.preventDefault(); this.modo(true); this.mover(dir); }
      return true;
    }
    if (/^f\d+$/.test(k)) return true;
    ev.preventDefault();
    if (this.enGuardia() || (ev.repeat && (!dir || EN_COMBATE.has(p)))) return true;
    if (e.controlCapture) { if (k === 'escape') a.cancelarCaptura(); else a.asignar(k); return true; }
    this.modo(true);
    if (k === 'escape') { this.volver(); return true; }
    if (this.pantalla === 'confirmar' || this.pantalla === 'reset') { this.general(k, dir, ev.shiftKey); return true; }

    // Atajos de cada pantalla, antes que las letras de movimiento: E también es "aceptar" en un cambio de arma.
    const b = e.bindings;
    if (p === 'arma' && (k === '1' || k === '2')) { this.foco.ponerId('dejar-' + (Number(k) - 1)); this.suena(); return true; }
    if (p === 'taller' && (k === '1' || k === '2')) { this.foco.ponerId((e.taller?.elige === undefined ? 'mejora-' : 'cambio-') + (Number(k) - 1)); this.suena(); return true; }
    if ((p === 'arma' || p === 'activo' || p === 'taller') && k === b.interact) { this.foco.aceptar(); return true; }
    if (p === 'recompensa' && k === b.recycle) { a.cambiarRecompensa(); return true; }
    if (p === 'ticket' && (k === '1' || k === '2')) { if (k === '1') a.otroAtraco(); else a.terminar(); return true; }
    if (p === 'pausa' && k === b.pause) { a.seguir(); return true; }
    if (p === 'pausa' && k === b.map) { a.mapa(); return true; }
    if (p === 'mapa') {
      if (k === b.map) { a.volver(); return true; }
      const n = ['1', '2', '3'].indexOf(k);
      if (n >= 0) { if (getBuild(e.player).gps) a.irAlAcceso((['shop', 'boss', 'stairs'] as const)[n]); return true; }
    }
    this.general(k, dir, ev.shiftKey);
    return true;
  }
  private general(k: string, dir: Dir | undefined, shift: boolean) {
    if (dir) this.mover(dir);
    else if (k === 'enter' || k === ' ') this.foco.aceptar();
    else if (k === 'tab') { this.foco.siguiente(shift ? -1 : 1); this.suena(); }
    else if (k === 'q' || k === 'e') { if (this.foco.pestana(k === 'q' ? -1 : 1)) this.suena(); }
  }

  control(accion: PadAction) {
    const e = this.e, a = this.a, p = pantallaDe(e), dir = DIR_PAD[accion];
    if (!p || this.enGuardia()) return;
    this.modo(true);
    if (e.controlCapture) { if (accion === 'back') a.cancelarCaptura(); return; }
    if (dir) this.mover(dir);
    else if (accion === 'confirm' || accion === 'interact') { if (!this.escribiendo()) this.foco.aceptar(); }
    else if (accion === 'back' || accion === 'dash') this.volver();
    else if (accion === 'previousTab' || accion === 'nextTab') { if (this.foco.pestana(accion === 'previousTab' ? -1 : 1)) this.suena(); }
    else if (accion === 'pause' && this.pantalla === 'pausa') a.seguir();
    else if (accion === 'map' && this.pantalla === 'pausa') a.mapa();
    else if (accion === 'map' && this.pantalla === 'mapa') a.volver();
  }
}
