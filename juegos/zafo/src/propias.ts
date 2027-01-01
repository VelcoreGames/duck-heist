import type { MazoPropio, Modo, Propia, Tipo } from './tipos';

/** Con qué preguntas del grupo se juega cada juego. */
const DE: Partial<Record<Tipo, MazoPropio[]>> = { nunca: ['nunca'], probable: ['probable'], paranoia: ['paranoia'], fondo: ['fondo'], verdad: ['pregunta', 'reto'] };
/** Los mazos que se pueden escribir en esta sala, con el del juego que están jugando primero. */
export function mazosDe(tipo: Tipo, modo: Modo): MazoPropio[] {
  const todos: MazoPropio[] = modo === 'pareja' ? ['nunca', 'pregunta', 'reto', 'fondo'] : ['nunca', 'probable', 'pregunta', 'reto', 'paranoia', 'fondo'], suyos = (DE[tipo] ?? []).filter(m => todos.includes(m));
  return [...suyos, ...todos.filter(m => !suyos.includes(m))];
}
export const usaPropias = (tipo: Tipo) => tipo in DE;

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Arma la frase completa con lo que escribió la persona, aunque haya repetido el principio o los signos. */
export function componer(mazo: MazoPropio, escrito: string): string {
  const t = escrito.trim().replace(/\s+/g, ' ');
  if (mazo === 'nunca') { const r = t.replace(/^yo nunca(?: |$)/i, '').replace(/[.…]+$/, '').trim(); return r && `Yo nunca ${r.charAt(0).toLowerCase() + r.slice(1)}.`; }
  if (mazo === 'probable') { const r = t.replace(/^¿?\s*qui[eé]n es m[aá]s probable que(?: |$)/i, '').replace(/^[¿…\s]+|[?.…\s]+$/g, ''); return r && `¿Quién es más probable que ${r.charAt(0).toLowerCase() + r.slice(1)}?`; }
  if (!t || mazo === 'reto') return mayuscula(t);
  const r = t.replace(/^[¿\s]+|[?\s]+$/g, '');
  return r && (t.includes('?') || t.includes('¿') || !/[.!]$/.test(r) ? `¿${mayuscula(r)}?` : mayuscula(r));
}

// Se guardan también en el celular, para jugar con ellas cuando hay uno solo.
const CLAVE = 'mdu_propias';
export const guardarPropias = (l: Propia[]) => { try { localStorage.setItem(CLAVE, JSON.stringify(l.map(({ mazo, texto }) => ({ mazo, texto })))); } catch { /* modo privado */ } };
export function propiasGuardadas(mazo: MazoPropio): string[] {
  try { const l = JSON.parse(localStorage.getItem(CLAVE) ?? '[]') as Pick<Propia, 'mazo' | 'texto'>[]; return Array.isArray(l) ? l.filter(p => p.mazo === mazo && typeof p.texto === 'string').map(p => p.texto) : []; } catch { return []; }
}
