// La cuenta de Velcore Games: el avance viaja a tus otros aparatos. El juego nunca espera a la nube ni pisa una partida sin preguntar.
// Cómo funciona la cuenta: README del repositorio, "La cuenta". Su código es /cuenta.js.
const JUEGO = 'trono-vacio', MARCA = 'trono-vacio:nube';
let C = null, op = null, reloj = 0, fila = Promise.resolve();
const marca = (v) => { try { if (v) localStorage.setItem(MARCA, JSON.stringify(v)); else return JSON.parse(localStorage.getItem(MARCA)); } catch { /* sin espacio */ } return null; };
const uid = () => C?.sesion()?.userId, mia = () => { const m = marca(); return m?.u === uid() ? m : null; };
const pon = (r, l) => marca({ u: uid(), r, l });
const DICE = { sin_internet: 'Sin conexión: se guarda aquí y sube después.', sin_sesion: 'Tu sesión venció. Entra otra vez.' };

export const nube = {
  estado: '', choque: null,
  /** { lee(): { perfil, viaje }, vacia(): bool, pon(datos): bool, avisa() } */
  async conecta(o) {
    op = o; C = globalThis.VelcoreCuenta ?? await new Promise((ok) => { const s = document.createElement('script'); s.src = '/cuenta.js'; s.onload = () => ok(globalThis.VelcoreCuenta ?? null); s.onerror = () => ok(null); document.head.append(s); });
    if (C && uid()) await this.revisa();
  },
  get quien() { return C?.sesion() ?? null; },
  get logo() { return C?.LOGO ?? ''; },
  /** ¿Se puede ofrecer la cuenta? */
  puede: async () => !!C && await C.google(),
  toca: async () => !!C && await C.toca(JUEGO),
  ahoraNo: () => C?.ahoraNo(JUEGO),
  entra: () => C.entrar(),
  async sale() { await this.sube(); await C.salir(); C.ahoraNo(JUEGO); this.estado = ''; this.choque = null; },

  /** Una cosa a la vez con la nube. Lo que falle se intenta otra vez en el siguiente guardado. */
  haz(f) { return (fila = fila.then(f).catch((e) => { this.estado = DICE[e.codigo] ?? 'No se pudo guardar en tu cuenta. Se intenta otra vez después.'; })); },
  revisa() {
    return this.haz(async () => {
      const m = mia(), n = await C.cargar(JUEGO), l = op.lee().perfil.latido, otra = marca() && !m;
      if (!n) { if (otra && !op.vacia()) { this.choque = { revision: 0, datos: null }; return op.avisa(); } return op.vacia() ? null : this.manda(0); }
      if (m?.r === n.revision) { this.estado = 'bien'; return l === m.l ? null : this.manda(m.r); }
      if ((op.vacia() || m?.l === l) && op.pon(n.datos)) { pon(n.revision, op.lee().perfil.latido); this.estado = 'bien'; return null; }
      this.choque = n; return op.avisa();
    });
  },
  async manda(revision) {
    const d = op.lee(), r = await C.guardar(JUEGO, d, revision); if (r.choque) { this.choque = r.choque; return op.avisa(); }
    pon(r.revision, d.perfil.latido); this.estado = 'bien'; return null;
  },
  sube() { clearTimeout(reloj); return this.haz(async () => { const m = mia(); if (uid() && !this.choque && op.lee().perfil.latido !== m?.l) await this.manda(m?.r ?? 0); }); },
  luego() { if (!C || !uid()) return; clearTimeout(reloj); reloj = setTimeout(() => this.sube(), 4000); },
  /** Con cuál partida se sigue cuando hay dos: la de la cuenta o la de este aparato. */
  decide(cuenta) { const c = this.choque; this.choque = null; if (!c) return null; if (cuenta) { op.pon(c.datos); pon(c.revision, op.lee().perfil.latido); this.estado = 'bien'; return null; } return this.haz(() => this.manda(c.revision)); },
};
