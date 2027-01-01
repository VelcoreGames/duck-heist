// La voz del celular: canta la Lotería y, si la prenden, lee las preguntas. Es la que trae el teléfono: no usa internet ni manda nada.
const VOZ = 'mdu_voz';
export const hayVoz = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
if (hayVoz) speechSynthesis.getVoices(); // la primera vez contesta vacío: con pedirla desde aquí, ya está lista cuando toque leer

export const vozPrendida = () => { try { return hayVoz && localStorage.getItem(VOZ) === 'si'; } catch { return false; } };
const oyen = new Set<() => void>();
/** Avisa cuando la prenden o la apagan, para que la bocina salga o se quite en ese momento. */
export const alCambiarVoz = (f: () => void) => { oyen.add(f); return () => { oyen.delete(f); }; };
export function ponerVoz(si: boolean) { try { localStorage.setItem(VOZ, si ? 'si' : 'no'); } catch { /* modo privado */ } if (!si) calla(); oyen.forEach(f => f()); }

export const calla = () => { if (hayVoz) speechSynthesis.cancel(); };
/** Lo dice en voz alta, en español de México si el celular lo trae. Lo que estuviera diciendo se corta. */
export function di(texto: string) {
  if (!hayVoz || !texto) return;
  const x = new SpeechSynthesisUtterance(texto), voces = speechSynthesis.getVoices().filter(v => v.lang.startsWith('es')), de = (l: string) => voces.find(v => v.lang.replace('_', '-') === l);
  x.lang = 'es-MX'; x.voice = de('es-MX') ?? de('es-US') ?? voces[0] ?? null; x.rate = 0.95;
  speechSynthesis.cancel(); speechSynthesis.speak(x);
}
