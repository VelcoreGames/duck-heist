// Reglas del juego: números, cartas, peleas. Aquí no hay dibujo ni pantalla,
// por eso se puede probar sola (ver pruebas/).

export function dado(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const elige = (r, l) => l[Math.floor(r() * l.length)];

export const RAREZAS = [
  { nombre: 'Común', color: '#b8ad9c', mult: 1, afijos: 0, peso: 58 },
  { nombre: 'Rara', color: '#4f9fe0', mult: 1.28, afijos: 1, peso: 27 },
  { nombre: 'Épica', color: '#b56cf0', mult: 1.62, afijos: 2, peso: 11 },
  { nombre: 'Legendaria', color: '#ff9a3d', mult: 2.05, afijos: 2, peso: 3.4 },
  { nombre: 'Regia', color: '#ff4b4b', mult: 2.6, afijos: 3, peso: 0.6 },
];

export const RANURAS = ['arma', 'escudo', 'casco', 'peto', 'botas', 'anillo'];
export const NOMBRE_RANURA = { arma: 'Arma', escudo: 'Escudo', casco: 'Yelmo', peto: 'Peto', botas: 'Botas', anillo: 'Anillo' };

// vel: golpes; dano: por golpe; magia: fuerza de las habilidades
export const ARMAS = {
  espada: { bases: ['Espada', 'Sable', 'Mandoble'], dano: 1, vel: 1, magia: 1, nota: 'Equilibrada' },
  hacha: { bases: ['Hacha', 'Segur'], dano: 1.62, vel: 0.66, magia: 1, nota: 'Lenta y brutal' },
  dagas: { bases: ['Daga', 'Colmillo'], dano: 0.62, vel: 1.68, magia: 1, nota: 'Muy rápida' },
  baculo: { bases: ['Báculo', 'Cetro'], dano: 0.86, vel: 1, magia: 1.6, nota: 'Habilidades más fuertes' },
};
const BASES = { escudo: ['Escudo', 'Rodela'], casco: ['Yelmo', 'Capacete'], peto: ['Peto', 'Coraza'], botas: ['Botas', 'Grebas'], anillo: ['Anillo', 'Sello'] };
const APODOS = [
  ['de musgo', 'del leñador', 'de corteza', 'del cuervo'],
  ['de turba', 'de cera', 'de la barquera', 'del ahogado'],
  ['de la torre', 'del carcelero', 'de hierro rojo', 'del heraldo'],
  ['de escarcha', 'del invierno', 'del glaciar', 'de la ventisca'],
  ['de ceniza', 'de brasa', 'del volcán', 'de la hoguera'],
];
const APODOS_JEFE = ['del Rey Ciervo', 'de la Reina Ahogada', 'del Rey sin Cabeza', 'del Rey de Hielo', 'del Rey Quemado'];

export const AFIJOS = {
  ataque: { nombre: 'Ataque', pct: false },
  vida: { nombre: 'Vida', pct: false },
  armadura: { nombre: 'Armadura', pct: false },
  critico: { nombre: 'Crítico', pct: true },
  velocidad: { nombre: 'Velocidad', pct: true },
  robo: { nombre: 'Robo de vida', pct: true },
};

export const DONES = {
  furia: { nombre: 'Furia', texto: '+22% de ataque' },
  prisa: { nombre: 'Prisa', texto: '+18% de velocidad de golpe' },
  ojo: { nombre: 'Ojo de cuervo', texto: '+12% de golpe crítico' },
  verdugo: { nombre: 'Verdugo', texto: 'Los críticos pegan 70% más' },
  sanguijuela: { nombre: 'Sanguijuela', texto: 'Recuperas 5% del daño que haces' },
  espinas: { nombre: 'Espinas', texto: 'Quien te pega recibe tu ataque completo' },
  roble: { nombre: 'Piel de roble', texto: '+25% de vida máxima' },
  doble: { nombre: 'Doble filo', texto: '22% de probabilidad de pegar dos veces' },
  veneno: { nombre: 'Veneno', texto: 'Tus golpes envenenan; se acumula 5 veces' },
  remate: { nombre: 'Remate', texto: 'Acabas a quien tenga menos de 18% de vida' },
  reflejos: { nombre: 'Reflejos', texto: 'El bloqueo perfecto es 60% más fácil' },
  mente: { nombre: 'Mente clara', texto: 'Las habilidades se recargan 30% más rápido' },
  aliento: { nombre: 'Segundo aliento', texto: 'Si caes, te levantas una vez con 40% de vida', unico: true },
};

export const HABILIDADES = [
  { id: 'tajo', nombre: 'Tajo', texto: 'Un golpe enorme', recarga: 7 },
  { id: 'hielo', nombre: 'Helada', texto: 'Congela al enemigo', recarga: 13 },
  { id: 'sangre', nombre: 'Sangre', texto: 'Recupera vida', recarga: 18 },
];

export const MEJORAS = {
  filo: { nombre: 'Ataque', texto: '+10% de ataque', corto: '+10%', base: 30, sube: 1.33 },
  vigor: { nombre: 'Vida', texto: '+10% de vida', corto: '+10%', base: 30, sube: 1.33 },
  hierro: { nombre: 'Armadura', texto: '+6 de armadura', corto: '+6', base: 36, sube: 1.36 },
  ojo: { nombre: 'Crítico', texto: '+2% de crítico', corto: '+2%', base: 50, sube: 1.42, tope: 20 },
  suerte: { nombre: 'Suerte', texto: 'Mejores cartas', corto: '+1', base: 60, sube: 1.5, tope: 15 },
  codicia: { nombre: 'Oro', texto: '+10% de oro', corto: '+10%', base: 45, sube: 1.42, tope: 20 },
};
export const costoMejora = (id, n) => Math.round(MEJORAS[id].base * MEJORAS[id].sube ** n);

export const PASOS = 16;
export const PASOS_ALTAR = [3, 6, 10, 13];
export const PASO_ELITE = 8;

export const BICHOS = {
  hongo: { nombre: 'Hongo podrido', vida: 1.1, dano: 0.85, espera: 1.7, aviso: 1.0 },
  lobo: { nombre: 'Lobo de niebla', vida: 0.8, dano: 1, espera: 1.25, aviso: 0.72 },
  arana: { nombre: 'Araña calavera', vida: 0.9, dano: 0.95, espera: 1.45, aviso: 0.8 },
  sapo: { nombre: 'Sapo devorador', vida: 1.35, dano: 1.05, espera: 2.0, aviso: 1.1 },
  espectro: { nombre: 'Espectro', vida: 0.85, dano: 1.1, espera: 1.5, aviso: 0.85 },
  esqueleto: { nombre: 'Guardia de hueso', vida: 0.95, dano: 1, espera: 1.5, aviso: 0.85 },
  caballero: { nombre: 'Armadura hueca', vida: 1.4, dano: 1.1, espera: 1.9, aviso: 1.0 },
  ojo: { nombre: 'Ojo acechante', vida: 0.7, dano: 0.95, espera: 1.15, aviso: 0.7 },
  golem: { nombre: 'Gólem maldito', vida: 1.6, dano: 1.25, espera: 2.2, aviso: 1.15 },
  diablillo: { nombre: 'Demonio de ceniza', vida: 0.75, dano: 0.95, espera: 1.05, aviso: 0.68 },
  reyciervo: { nombre: 'El Rey Ciervo', vida: 1, dano: 1, espera: 1.5, aviso: 0.9, jefe: true },
  reinaahogada: { nombre: 'La Reina Ahogada', vida: 1, dano: 1, espera: 1.45, aviso: 0.85, jefe: true },
  reysincabeza: { nombre: 'El Rey sin Cabeza', vida: 1.05, dano: 1.05, espera: 1.5, aviso: 0.9, jefe: true },
  reyhielo: { nombre: 'El Rey de Hielo', vida: 1.15, dano: 1.1, espera: 1.65, aviso: 0.95, jefe: true },
  reyquemado: { nombre: 'El Rey Quemado', vida: 1.1, dano: 1.1, espera: 1.3, aviso: 0.78, jefe: true },
};

export const MUNDOS = [
  { nombre: 'Bosque Mudo', lema: 'Aquí ni los pájaros se atreven', bichos: ['hongo', 'lobo', 'arana'], jefe: 'reyciervo', vida: 1, dano: 1, oro: 1 },
  { nombre: 'Ciénaga de Velas', lema: 'Cada vela es alguien que no volvió', bichos: ['sapo', 'espectro', 'arana'], jefe: 'reinaahogada', vida: 2.6, dano: 2.5, oro: 1.8 },
  { nombre: 'Castillo Hundido', lema: 'La guardia sigue en su puesto', bichos: ['esqueleto', 'caballero', 'ojo'], jefe: 'reysincabeza', vida: 4.9, dano: 4.5, oro: 3.1 },
  { nombre: 'Paso de Escarcha', lema: 'El frío también tiene dueño', bichos: ['golem', 'lobo', 'espectro'], jefe: 'reyhielo', vida: 8.2, dano: 7.2, oro: 5.2 },
  { nombre: 'Fosa de Ceniza', lema: 'Al fondo espera el trono', bichos: ['diablillo', 'golem', 'esqueleto'], jefe: 'reyquemado', vida: 12.5, dano: 10.5, oro: 8.6 },
];

export const perfilNuevo = () => ({
  v: 1, oro: 0, abierto: 0, coronas: 0, legado: 0, viajes: 0, jefes: 0, latido: 0,
  mejoras: { filo: 0, vigor: 0, hierro: 0, ojo: 0, suerte: 0, codicia: 0 },
  record: [0, 0, 0, 0, 0], visto: false,
});

// Lo guardado puede venir de otra versión o de otro aparato: se completa y se limpia.
export function leerPerfil(x) {
  const p = perfilNuevo();
  if (!x || typeof x !== 'object') return p;
  const n = (v, d, max = 1e12) => (Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : d);
  for (const k of ['oro', 'coronas', 'legado', 'viajes', 'jefes', 'latido']) p[k] = n(x[k], p[k]);
  p.abierto = n(x.abierto, 0, MUNDOS.length - 1);
  for (const k in p.mejoras) p.mejoras[k] = n(x.mejoras?.[k], 0, MEJORAS[k].tope ?? 999);
  p.record = p.record.map((_, i) => n(x.record?.[i], 0, PASOS));
  p.visto = !!x.visto;
  return p;
}

const potMundo = (m) => 1 + 0.42 * m;

export function sacaRareza(r, suerte, piso = 0) {
  const pesos = RAREZAS.map((q, i) => (i < piso ? 0 : q.peso * (i === 0 ? 1 : 1 + suerte * 0.09 * i)));
  let t = r() * pesos.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pesos.length; i++) if ((t -= pesos[i]) < 0) return i;
  return piso;
}

const VALOR = {
  ataque: (n, r) => (2.2 + n * 0.62) * (0.88 + r() * 0.24),
  vida: (n, r) => (13 + n * 3.1) * (0.88 + r() * 0.24),
  armadura: (n, r) => (4 + n * 0.95) * (0.88 + r() * 0.24),
  critico: (n, r) => 3 + r() * 5,
  velocidad: (n, r) => 4 + r() * 7,
  robo: (n, r) => 1 + r() * 2,
};
const PRINCIPAL = { arma: ['ataque', 1.75], escudo: ['armadura', 1.4], casco: ['vida', 1], peto: ['vida', 1.55], botas: ['armadura', 0.95], anillo: ['ataque', 0.8] };

export function sacaCarta(r, { mundo, paso, suerte = 0, piso = 0, jefe = false, ranura }) {
  const ra = ranura ?? elige(r, RANURAS);
  const rareza = sacaRareza(r, suerte, piso);
  const q = RAREZAS[rareza];
  const nivel = paso + mundo * 4;
  const esc = potMundo(mundo) * q.mult;
  const st = {};
  const [pk, pm] = PRINCIPAL[ra];
  const tipo = ra === 'arma' ? elige(r, Object.keys(ARMAS)) : ra;
  const arma = ARMAS[tipo];
  st[pk] = VALOR[pk](nivel, r) * pm * esc;
  const libres = Object.keys(AFIJOS).filter((k) => k !== pk);
  for (let i = 0; i < q.afijos; i++) {
    const k = libres.splice(Math.floor(r() * libres.length), 1)[0];
    st[k] = VALOR[k](nivel, r) * (AFIJOS[k].pct ? 0.8 + rareza * 0.16 : 0.5 * esc);
  }
  for (const k in st) st[k] = Math.max(1, Math.round(st[k]));
  const base = elige(r, arma ? arma.bases : BASES[ra]);
  const apodo = jefe || rareza === 4 ? APODOS_JEFE[mundo] : elige(r, APODOS[mundo]);
  const c = { ranura: ra, tipo, rareza, nivel, mundo, st, nombre: `${base} ${apodo}` };
  if (rareza >= 3) c.don = elige(r, Object.keys(DONES).filter((d) => !DONES[d].unico));
  c.precio = Math.round((2 + nivel * 0.5) * potMundo(mundo) ** 1.6 * [1, 1.9, 3.8, 8, 18][rareza]);
  return c;
}

export function viajeNuevo(perfil, mundo) {
  const v = { mundo, paso: 1, equipo: {}, dones: [], cd: [3, 6, 0], oro: 0, vida: 0, revivio: false, matados: 0, perfectos: 0 };
  v.equipo.arma = { ranura: 'arma', tipo: 'espada', rareza: 0, nivel: 0, mundo, st: { ataque: Math.round(3 * potMundo(mundo)) }, nombre: 'Espada mellada', precio: 1 };
  v.equipo.escudo = { ranura: 'escudo', tipo: 'escudo', rareza: 0, nivel: 0, mundo, st: { armadura: 3 + mundo * 2 }, nombre: 'Escudo de tablas', precio: 1 };
  v.vida = calcula(v, perfil).vida;
  return v;
}

const cuenta = (v, d) => v.dones.filter((x) => x === d).length + RANURAS.filter((s) => v.equipo[s]?.don === d).length;

export function calcula(v, perfil) {
  const s = { ataque: 0, vida: 0, armadura: 0, critico: 0, velocidad: 0, robo: 0 };
  for (const k of RANURAS) for (const a in v.equipo[k]?.st ?? {}) s[a] += v.equipo[k].st[a];
  const m = perfil.mejoras, L = 1 + perfil.legado * 0.5, c = (d) => cuenta(v, d);
  const arma = ARMAS[v.equipo.arma?.tipo] ?? ARMAS.espada;
  const base = potMundo(v.mundo);
  return {
    ataque: (8 * base + s.ataque) * (1 + m.filo * 0.1) * (1 + c('furia') * 0.22) * L,
    vida: Math.round((90 * base + s.vida) * (1 + m.vigor * 0.1) * (1 + c('roble') * 0.25) * L),
    armadura: s.armadura + m.hierro * 6,
    critico: Math.min(80, 5 + s.critico + m.ojo * 2 + c('ojo') * 12),
    critMult: 1.8 + c('verdugo') * 0.7,
    golpes: 0.95 * arma.vel * (1 + s.velocidad / 100) * (1 + c('prisa') * 0.18),
    porGolpe: arma.dano, magia: arma.magia,
    robo: s.robo + c('sanguijuela') * 5,
    doble: Math.min(0.66, c('doble') * 0.22), veneno: c('veneno'), espinas: c('espinas'),
    remate: c('remate') ? 0.18 : 0, perfecto: 0.22 * (1 + c('reflejos') * 0.6),
    recarga: 1 / (1 + c('mente') * 0.3), aliento: v.dones.includes('aliento') && !v.revivio,
    suerte: m.suerte, oro: 1 + m.codicia * 0.1,
  };
}

// Un solo número para comparar cartas: junta lo que pegas con lo que aguantas.
export function poder(s) {
  const pega = s.ataque * s.porGolpe * s.golpes * (1 + (s.critico / 100) * (s.critMult - 1)) * (1 + s.doble)
    * (1 + s.veneno * 0.25) * (1 + s.espinas * 0.1) * (1 + (s.magia - 1) * 0.35) * (s.remate ? 1.12 : 1) * (1 + (1 / s.recarga - 1) * 0.3);
  const aguanta = s.vida * (1 + s.armadura / 100) * (1 + s.robo * 0.03) * (1 + (s.perfecto / 0.22 - 1) * 0.15);
  return Math.round(Math.sqrt(pega * aguanta) * 10);
}
export function poderCon(v, perfil, carta) {
  return poder(calcula({ ...v, equipo: { ...v.equipo, [carta.ranura]: carta } }, perfil));
}

export function enemigoDe(r, mundo, paso, legado = 0) {
  const M = MUNDOS[mundo], jefe = paso === PASOS, elite = paso === PASO_ELITE;
  const id = jefe ? M.jefe : elige(r, M.bichos);
  const b = BICHOS[id], L = 1 + legado * 0.55;
  const vida = 76 * M.vida * (1.19 + 0.02 * mundo) ** (paso - 1) * b.vida * (jefe ? 3 : elite ? 1.8 : 1) * L;
  return {
    id, jefe, elite, nombre: elite ? `${b.nombre} mayor` : b.nombre, vida, max: vida,
    dano: 21.5 * M.dano * (1.155 + 0.018 * mundo) ** (paso - 1) * b.dano * (jefe ? 1.2 : elite ? 1.2 : 1) * L,
    espera: b.espera, aviso: b.aviso * (elite ? 0.92 : 1),
    oro: Math.round((3 + paso * 0.7) * M.oro * (jefe ? 9 : elite ? 3 : 1)),
  };
}

export function tresDones(r, v) {
  const l = Object.keys(DONES).filter((d) => !(DONES[d].unico && v.dones.includes(d)) && !(d === 'remate' && cuenta(v, d)));
  const s = [];
  while (s.length < 3) s.push(l.splice(Math.floor(r() * l.length), 1)[0]);
  return s;
}

export class Pelea {
  constructor(viaje, perfil, enemigo, r) {
    Object.assign(this, { v: viaje, perfil, e: enemigo, r });
    this.s = calcula(viaje, perfil);
    this.fase = 'espera'; this.t = enemigo.espera * 0.7; this.seguido = 0;
    this.golpe = 0.35; this.hielo = 0; this.aturdido = 0; this.ven = 0; this.venT = 0;
    this.guardia = -1; // segundos desde que se levantó el escudo; -1: abajo
    this.fin = null; this.ev = [];
  }
  avisa(tipo, d = {}) { this.ev.push({ tipo, ...d }); }

  defiende() {
    if (this.fin || this.guardia >= 0) return false;
    this.guardia = 0; this.avisa('guardia'); return true;
  }

  hiere(n, d = {}) {
    if (this.fin) return;
    if (this.hielo > 0) n *= 1.3;
    this.e.vida -= n;
    if (!d.ven && this.s.robo) this.cura(n * this.s.robo / 100, true);
    this.avisa('pega', { n: Math.max(1, Math.round(n)), ...d });
    if (this.e.vida > 0 && this.s.remate && !this.e.jefe && this.e.vida < this.e.max * this.s.remate) { this.avisa('remate'); this.e.vida = 0; }
    if (this.e.vida <= 0) { this.e.vida = 0; this.fin = 'gana'; this.avisa('gana'); }
  }
  cura(n, callada) {
    const antes = this.v.vida;
    this.v.vida = Math.min(this.s.vida, this.v.vida + n);
    if (!callada) this.avisa('cura', { n: Math.round(this.v.vida - antes) });
  }
  espada(mult = 1, d = {}) {
    const crit = d.critico || this.r() * 100 < this.s.critico;
    this.hiere(this.s.ataque * this.s.porGolpe * mult * (0.9 + this.r() * 0.2) * (crit ? this.s.critMult : 1), { crit, ...d });
    if (this.s.veneno && !this.fin) this.ven = Math.min(5, this.ven + 1);
  }

  usa(i) {
    if (this.fin || this.v.cd[i] > 0) return false;
    const s = this.s, id = HABILIDADES[i].id;
    this.v.cd[i] = HABILIDADES[i].recarga * s.recarga;
    this.avisa('habilidad', { id });
    if (id === 'tajo') this.hiere(s.ataque * 3.2 * s.magia * (0.95 + this.r() * 0.1), { tajo: true, crit: true });
    if (id === 'hielo') {
      this.hielo = 2.4 * (this.e.jefe ? 0.75 : 1);
      if (this.fase === 'aviso') { this.fase = 'espera'; this.t = this.e.espera * 0.5; this.avisa('corta'); }
      this.hiere(s.ataque * 1.2 * s.magia, { hielo: true });
    }
    if (id === 'sangre') this.cura(s.vida * 0.3 * (1 + (s.magia - 1) * 0.4));
    return true;
  }

  recibe() {
    const s = this.s, g = this.guardia;
    let n = this.e.dano * (0.92 + this.r() * 0.16) * (100 / (100 + s.armadura));
    if (g >= 0 && g <= s.perfecto) {
      this.v.perfectos++; this.guardia = -1;
      this.avisa('perfecto'); this.aturdido = 0.7;
      this.espada(1.6, { contra: true });
      return true;
    }
    const bloqueo = g >= 0 && g <= 0.5;
    if (bloqueo) n *= 0.35;
    this.v.vida -= n;
    this.avisa('recibe', { n: Math.max(1, Math.round(n)), bloqueo });
    if (this.v.vida <= 0) {
      if (s.aliento) {
        this.v.revivio = true; s.aliento = false; this.v.vida = s.vida * 0.4; this.avisa('aliento');
      } else { this.v.vida = 0; this.fin = 'pierde'; this.avisa('pierde'); return false; }
    }
    if (s.espinas) this.hiere(s.ataque * s.espinas, { espina: true });
    return false;
  }

  tick(dt) {
    if (!this.fin) {
      for (let i = 0; i < 3; i++) this.v.cd[i] = Math.max(0, this.v.cd[i] - dt);
      if (this.ven) {
        this.venT += dt;
        if (this.venT >= 0.5) { this.venT -= 0.5; this.hiere(this.s.ataque * 0.07 * this.ven * this.s.veneno, { ven: true }); }
      }
      if ((this.golpe -= dt) <= 0 && !this.fin) {
        this.golpe += 1 / this.s.golpes;
        this.avisa('blande'); this.espada();
        if (!this.fin && this.r() < this.s.doble) this.espada(0.8, { doble: true });
      }
      const quieto = this.hielo > 0 || this.aturdido > 0;
      this.hielo = Math.max(0, this.hielo - dt); this.aturdido = Math.max(0, this.aturdido - dt);
      if (!this.fin && !quieto && (this.t -= dt) <= 0) {
        if (this.fase === 'espera') {
          this.fase = 'aviso';
          this.largo = this.t = this.e.aviso * (this.seguido ? 0.72 : 1);
          this.avisa('aviso', { largo: this.largo });
        } else {
          this.avisa('ataca'); const perfecto = this.recibe();
          this.fase = 'espera';
          const otra = (this.e.jefe || this.e.elite) && !this.seguido && !perfecto && this.r() < (this.e.jefe ? 0.5 : 0.3);
          this.seguido = otra ? 1 : 0;
          this.t = otra ? 0.22 : this.e.espera * (0.85 + this.r() * 0.3);
        }
      }
      if (this.guardia >= 0 && (this.guardia += dt) > 0.85) this.guardia = -1;
    }
    const ev = this.ev; this.ev = []; return ev;
  }
}
