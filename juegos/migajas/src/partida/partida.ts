// Una partida abierta: junta el motor, el dibujo, los mandos, el sonido, el guardado y a los amigos. La pantalla (Partida.tsx) solo lee de aquí y pide cosas.
import { blanco, bocado, type Blanco } from '../motor/acciones.ts';
import { lazoDe } from '../motor/amores.ts';
import { BIOMA, climaDe } from '../motor/biomas.ts';
import { enBruma } from '../motor/carta.ts';
import { BITACORA, C, COMIDA, DETALLES, EFECTOS, ENCARGO, N, NOMBRE_COSA, NOMBRE_PLANO, PASO, RECETAS, S, type Cosa, type Detalle, type Efecto, type Encargo, type Isla, type Pieza, type Plano, type Receta } from '../motor/datos.ts';
import { meta, type Meta } from '../motor/meta.ts';
import { abreMapa, guardaPanadero, Motor } from '../motor/motor.ts';
import { dentro, ij, lejos, px, py } from '../motor/mundo.ts';
import { costaCerca, timon } from '../motor/navega.ts';
import { enPueblo } from '../motor/pueblo.ts';
import type { Criatura, Jugador, Orden, Panadero, Suceso } from '../motor/tipos.ts';
import type { Quien } from '../motor/vecinos.ts';
import { gustos, oyeGustos, vibra } from '../gustos.ts';
import { enPc } from '../lugar.ts';
import { borraMapa, leeMapa, ponAjeno, ponMapa, ponPanadero, ponUltimo, usando } from '../nube/caja.ts';
import { sincroniza } from '../nube/cuenta.ts';
import { Vista } from '../pinta/vista.ts';
import { Cable } from '../red/cable.ts';
import { medida } from '../piezas/medida.ts';
import { Anfitrion, Invitado, type Tiende, type Va } from '../red/juntos.ts';
import { ambiente, suena } from '../sonido/sonido.ts';
import { Mandos, type Tecla } from './mandos.ts';

export type Cual = 'mochila' | 'construir' | 'horno' | 'cofre' | 'trueque' | 'hoja' | 'reto' | 'platica' | 'pausa' | 'mapa' | 'ajustes' | 'amigos' | 'fin' | 'final' | 'red' | 'vecino' | 'boda' | 'aspecto' | 'ordenes';
export interface Cuadro { q: Cual; i?: number; /** En el mapa, 1 es la carta del mar. */ n?: number; texto?: string; /** Con quién se habla. */ v?: Quien }
/** Cómo tomó alguien lo último que le dijiste. */
export interface Reaccion { id: number; q: string; v: Quien; n: number }
export interface Aviso { id: number; texto: string; malo: boolean; hasta: number; icono?: string }
export interface Letrero { id: number; titulo: string; sub: string; hasta: number; icono?: string }
/** Quién soy para el cable: se queda igual aunque se recargue la página. */
const miCable = () => { try { let a = sessionStorage.getItem('mg_cable'); if (!a) sessionStorage.setItem('mg_cable', a = Math.random().toString(36).slice(2, 12)); return a; } catch { return Math.random().toString(36).slice(2, 12); } };
const tiende: Tiende = (c, p, y, a) => new Cable(c, p, y, a);

export class Partida {
  motor!: Motor; yo!: Jugador; vista: Vista; mandos: Mandos; anfitrion: Anfitrion | null = null; invitado: Invitado | null = null;
  cuadro: Cuadro | null = null; /** La pieza que se está poniendo. */ pone: Pieza | 'quitar' | null = null; fantasma = -1; blanco: Blanco | null = null; meta: Meta | null = null;
  avisos: Aviso[] = []; letrero: Letrero | null = null; /** Tapa negra al viajar o dormir: 0 nada, 1 todo. */ tapa = 1; listo = false; vez = 0; codigo = ''; amor: Reaccion | null = null; private enPueblo = false; /** Lo que se dice cuando se quite el letrero. */ private luego: { texto: string; icono: string; en: number } | null = null;
  private oyen = new Set<() => void>(); private raf = 0; private antes = 0; private junta = 0; private sucio = 0; private guardado = 0; private id = 1; private cerrada = false; /** Con quién se entró. */ panadero: Panadero; private fuera: (() => void)[] = []; private obrero: Worker | null = null; private pasosT = 0; private destapa = 0; private yaPuso = -1; private dichoSin = false; private avisado = { vida: false, hambre: false };
  /** Lo primero que se le enseña a alguien nuevo, y lo primero que se le enseña a bordo. */ consejo: 'camina' | 'junta' | 'navega' | null = null; private andado = 0;
  /** La isla que se marcó en la carta: a donde apunta la brújula. */ rumbo: Isla | null = null; /** La isla a la que el barco va solo. */ piloto: Isla | null = null; private timon: [number, number] = [0, 0]; private timonT = 0; private atora = 0; /** La isla que se acaba de pisar por primera vez. */ private nueva: Isla | null = null; /** Recetas que ya se descubrieron: para avisar cuando salga otra. */ private sabe = new Set<string>(); private nublo = false;
  constructor(zona: HTMLElement, mundo: HTMLCanvasElement, letras: HTMLCanvasElement, panadero: Panadero, donde: { mapa: string } | { codigo: string }) {
    this.panadero = panadero; this.vista = new Vista(mundo, letras); this.mandos = new Mandos(zona, t => this.tecla(t), () => !this.cuadro && this.listo);
    const mide = () => this.vista.mide(zona.clientWidth, zona.clientHeight, gustos().acerca); mide(); const ro = new ResizeObserver(mide); ro.observe(zona); this.fuera.push(() => ro.disconnect(), oyeGustos(mide));
    const oculta = () => { if (document.hidden) { this.mandos.suelta(); this.guarda(); if (this.solo && this.listo && !this.cuadro) this.abre({ q: 'pausa' }); } this.pulso(); }, sale = () => { this.guarda(); this.invitado?.cierra(true); this.anfitrion?.cierra(true); };
    const gira = () => { if (this.dePie) this.mandos.suelta(); };
    document.addEventListener('visibilitychange', oculta); addEventListener('pagehide', sale); addEventListener('resize', gira); this.fuera.push(() => { document.removeEventListener('visibilitychange', oculta); removeEventListener('pagehide', sale); removeEventListener('resize', gira); });
    if ('mapa' in donde) {
      const g = leeMapa(donde.mapa); if (!g) throw new Error('sin mapa'); usando(donde.mapa); this.motor = new Motor(abreMapa(g)); this.yo = this.motor.entra(panadero); ponUltimo({ panadero: panadero.id, mapa: g.id }); if (g.abierto) this.abreMapa(); if (!g.pistas && g.t < 5) this.consejo = 'camina'; this.presenta();
    } else { this.codigo = donde.codigo; this.cuadro = { q: 'red' }; this.invitado = new Invitado(panadero, donde.codigo, tiende, miCable(), v => this.cambiaRed(v)); ponUltimo({ panadero: panadero.id, codigo: donde.codigo }); }
    this.raf = requestAnimationFrame(t => this.late(t));
  }
  /** El clima del lugar donde se está parado. */ private get aqui() { return this.motor.sitio(this.yo.isla).bioma; }
  /** Las recetas que salen en el horno: las de siempre y las que ya se descubrieron. */
  recetas(): { l: Receta[]; faltan: number } { const h = this.motor.mapa.hitos, todas = Object.keys(RECETAS) as Receta[], l = todas.filter(r => { const c = RECETAS[r].lleva; return !c || !!h[`da:${c}`] || (this.yo.bolsa[c] ?? 0) > 0 || (this.yo.bolsa[r] ?? 0) > 0; }); return { l, faltan: todas.length - l.length }; }
  /** Mis changos que andan en esta isla: a ellos se les puede mandar. */
  changos(): Criatura[] { const j = this.yo; return j.isla === 'mar' ? [] : this.motor.animales.filter(a => a.tipo === 'chango' && a.dueno === j.id && a.isla === j.isla).sort((a, b) => a.id - b.id); }
  /** Lo que traen encargado, si todos traen lo mismo. */
  encargo(l = this.changos()): Encargo | null { const e = l[0]?.orden ?? 'sigue'; return l.length && l.every(a => (a.orden ?? 'sigue') === e) ? e : null; }
  oye = (f: () => void) => { this.oyen.add(f); return () => { this.oyen.delete(f); }; }; cuenta = () => this.vez;
  cambia() { this.vez++; this.sucio = 0; for (const f of this.oyen) f(); }

  // ---- con quién
  get espejo() { return !!this.invitado; }
  /** Nadie más está aquí: los cuadros pausan el juego. */
  get solo() { return !this.invitado && !this.anfitrion?.adentro; }
  /** Un celular de pie: el aviso de girarlo tapa el juego. */
  get dePie() { return !enPc && !medida().acostado; }
  get parado() { return (!!this.cuadro || this.dePie) && this.solo || !!this.motor?.fin; }
  abreMapa() { if (this.anfitrion || this.invitado) return; const m = this.motor.mapa; m.abierto = true; this.codigo = m.codigo!; this.anfitrion = new Anfitrion(this.motor, this.codigo, tiende, miCable(), () => this.yo.nombre, () => this.cambia()); this.cambia(); }
  cierraMapa() { this.motor.mapa.abierto = false; this.anfitrion?.cierra(); this.anfitrion = null; this.cambia(); }
  get va(): Va | null { return this.invitado?.va ?? null; }
  private cambiaRed(v: Va) {
    const i = this.invitado!; if (v === 'dentro') { if (this.motor !== i.motor) { this.motor = i.motor!; this.yo = i.yo!; this.listo = false; ponAjeno({ codigo: this.codigo, nombre: this.motor.mapa.nombre, de: i.de, cuando: Date.now() }); } if (this.cuadro?.q === 'red') this.cuadro = null; }
    else if (v === 'cerrado' || v === 'llena' || v === 'version' || v === 'repetido' || v === 'perdido') { this.guarda(); this.mandos.suelta(); this.pone = null; this.cuadro = { q: 'red' }; } this.cambia();
  }

  // ---- el reloj
  private late(t: number) { if (this.cerrada) return; this.raf = requestAnimationFrame(q => this.late(q)); this.avanza(t, true); }
  /** Con la ventana escondida no hay cuadros: si hay amigos adentro, un reloj aparte mantiene vivo el mapa. */
  private pulso() {
    const quiere = document.hidden && !!this.anfitrion?.adentro; if (quiere && !this.obrero) { const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' })); this.obrero = new Worker(u); URL.revokeObjectURL(u); this.obrero.onmessage = () => this.avanza(performance.now(), false); } else if (!quiere && this.obrero) { this.obrero.terminate(); this.obrero = null; }
  }
  private avanza(ms: number, dibuja: boolean) {
    const dt = this.antes ? Math.min(.1, (ms - this.antes) / 1000) : 1 / 60; this.antes = ms; const m = this.motor;
    if (this.invitado) { this.invitado.late(dt); const no = this.invitado.queja(); if (no) this.dice(no, true); } if (!m || !this.yo) return;
    if (!this.listo && dibuja) { if (!this.vista.prepara(m, this.yo)) return; this.listo = true; if (!this.sabe.size) for (const r of this.recetas().l) this.sabe.add(r); this.cambia(); }
    if (!this.parado) { this.junta = Math.min(this.junta + dt, .12); while (this.junta >= PASO) { this.junta -= PASO; this.paso(); } this.manos(); }
    const l = m.sucesos; m.sucesos = []; if (l.length) { this.anfitrion?.reparte(l); for (const s of l) this.pasa(s, dibuja); } this.anfitrion?.late();
    if (this.tapa > 0 && this.listo) { if (this.destapa > 0) this.destapa -= dt; else this.tapa = Math.max(0, this.tapa - dt * 2.6); }
    if (dibuja) {
      const g = gustos(); this.vista.pinta(m, this.yo, dt, { blanco: this.cuadro ? null : this.blanco, fantasma: this.pone && this.fantasma >= 0 && !this.cuadro ? { pieza: this.pone, i: this.fantasma, no: this.noPone() } : null, quieto: g.quieto, letra: Math.max(13, Math.min(22, this.vista.casilla * .27)), nombres: g.nombres, pies: this.pies() }); if (this.vista.trueno) suena('trueno');
      ambiente(m, this.yo, this.parado);
    }
    this.sucio += dt; if (this.sucio > .12) { const a = performance.now(); this.avisos = this.avisos.filter(v => v.hasta > a); if (this.luego && this.luego.en < a) { const q = this.luego; this.luego = null; this.dice(q.texto, false, q.icono); } if (this.letrero && this.letrero.hasta < a) this.letrero = null; this.meta = meta(m, this.yo); this.cuida(); this.llegaAlPueblo(); this.cambia(); }
    this.guardado += dt; if (this.guardado > 12) this.guarda();
  }
  private paso() {
    const m = this.motor, j = this.yo, [x, y] = this.cuadro ? [0, 0] : this.mandos.mueve();
    if (j.duerme >= 0) { if (Math.hypot(x, y) > .3 && j.duermeT > .5) { this.ordena({ q: 'levanta' }); j.duerme = -1; } } else if (j.isla === 'mar') this.navega(x, y); else m.camina(j, x, y); if (this.consejo === 'camina' && j.anda && (this.andado += PASO) > 1) this.consejo = 'junta';
    if (this.espejo) for (const q of m.gente.values()) { if (q === j) m.manos(q); } else m.paso();
    if (j.anda && !j.caido && j.isla !== 'mar') { this.pasosT += PASO; if (this.pasosT > (j.efectos.veloz ? .26 : .33)) { this.pasosT = 0; const t = m.tierra(j.isla), i = ij(j.x, j.y); const s = t.suelo[i], nieve = m.sitio(j.isla).bioma === 'nevado'; suena(t.piso[i] ? 'paso_piso' : s === S.lodo ? 'paso_lodo' : nieve && (s === S.pasto || s === S.bosque || s === S.arena) ? 'paso_nieve' : s === S.arena ? 'paso_arena' : s > 5 ? 'paso_piedra' : 'paso_pasto'); } } else this.pasosT = .25;
  }
  /** A bordo: el timón en la mano, o el barco solo hacia donde se marcó. Con mover tantito se vuelve a tomar. */
  private navega(x: number, y: number) {
    const m = this.motor, j = this.yo; if (this.piloto && Math.hypot(x, y) > .3) { this.piloto = null; suena('timon'); this.dice('Tomaste el timón', false, 'signo:timon'); }
    if (this.piloto) {
      if (costaCerca(m, j.x, j.y, 1.7)?.isla === this.piloto) { this.dice(`Llegaste a ${m.sitio(this.piloto).nombre}. Ya puedes desembarcar`, false, 'signo:ancla'); this.piloto = null; } else {
        this.timonT -= PASO; if (this.timonT <= 0) { this.timonT = .1; this.timon = timon(m, j, this.piloto); } [x, y] = this.timon; this.atora = Math.hypot(j.vx ?? 0, j.vy ?? 0) < .5 ? this.atora + PASO : 0; if (this.atora > 6) { this.atora = 0; this.piloto = null; [x, y] = [0, 0]; this.dice('El barco se atoró. Toma el timón', true); }
      }
    }
    m.camina(j, x, y); if (this.espejo && j.choque) { const f = j.choque; j.choque = undefined; this.ordena({ q: 'choca', f }); }
    if (this.consejo === 'navega' && j.anda && (this.andado += PASO) > 1.2) this.consejo = null; const b = enBruma(j.x, j.y) > .12; if (b !== this.nublo) { this.nublo = b; if (b) this.dice('La bruma se cierra. De aquí no pasa ningún barco', true, 'signo:niebla'); }
  }
  /** Marca una isla en la carta: la brújula apunta para allá. */
  marca(a: Isla | null) { this.rumbo = a; this.piloto = null; if (a) this.dice(`La brújula apunta a ${this.motor.vista(a) ? this.motor.sitio(a).nombre : 'donde marcaste'}`, false, 'signo:brujula'); this.cambia(); }
  /** Deja que el barco vaya solo. Si todavía está amarrado, primero zarpa. */
  pilotea(a: Isla) { this.abre(null); this.rumbo = a; if (this.yo.isla !== 'mar' && !this.ordena({ q: 'zarpa' })) return; this.piloto = a; this.timonT = this.atora = 0; this.cambia(); }

  /** Avisa una vez cuando se está poniendo feo. */
  private cuida() {
    const j = this.yo, a = this.avisado; if (j.caido) return; if (j.hambre < 20 && !a.hambre) { a.hambre = true; this.dice('Te está dando hambre. Come algo o perderás vida', true, 'signo:hambre'); } else if (j.hambre > 45) a.hambre = false;
    if (j.vida < 35 && !a.vida) { a.vida = true; this.dice(this.solo && !this.motor.cofreDe(j) ? 'Te queda poca vida y no tienes cofre: si mueres, aquí se acaba este mapa' : 'Te queda poca vida. Come pan', true, 'signo:vida'); } else if (j.vida > 60) a.vida = false;
  }

  /** Al entrar a un pueblo sale su nombre. */
  private llegaAlPueblo() {
    const j = this.yo, t = this.motor.tierra(j.isla), si = !!t.pueblo && enPueblo(t, j.x, j.y); if (si === this.enPueblo) return; this.enPueblo = si; const p = this.motor.aldea.plano[j.isla]; if (si && p && this.listo && this.motor.mapa.t > 3) this.cartel(p.nombre, this.motor.deNoche ? 'Aquí no entran los jabalíes' : p.dice, 'signo:pueblo');
  }

  // ---- lo que hacen las manos
  private mira(): [number, number] | null { const r = gustos().raton ? this.mandos.raton : null; return r && this.vista.alMapa(r[0], r[1]); }
  private manos() {
    const M = this.mandos, j = this.yo, m = this.motor; if (this.cuadro || j.caido) { this.blanco = null; M.recien = false; M.toque = null; return; }
    if (this.pone) return this.ponePieza(); let punto = enPc ? this.mira() : null, toco = false;
    if (M.toque) { punto = this.vista.alMapa(...M.toque); M.toque = null; const b = blanco(m, j, punto); if (b) { this.blanco = b; this.haz(b, true); } toco = true; }
    if (!toco) this.blanco = blanco(m, j, punto); const b = this.blanco;
    if (M.recien && b?.sigue && !b.no && !b.abre && j.cansa > 0) return; // picó antes de tiempo: se guarda hasta que pueda
    if (M.recien || M.abajo && j.cansa <= 0) { if (b) { if (M.recien || b.sigue && !b.no) this.haz(b, M.recien); } else if (M.recien || j.cansa <= 0 && (j.niv.espada || j.niv.lanza)) { const d = punto ? Math.atan2(punto[1] - j.y, punto[0] - j.x) : j.dir; if (j.cansa <= 0) this.ordena({ q: 'ataca', d }); } } M.recien = false;
  }
  private haz(b: Blanco, recien: boolean) {
    if (b.no) { if (recien) this.dice(b.no, true); return; } if (b.abre) { if (recien) { if (b.quien) this.habla(b.quien); else this.abre({ q: b.abre, i: b.i }); } return; } if (b.orden && (this.yo.cansa <= 0 || !b.sigue)) { if (b.orden.q === 'pesca' && this.yo.pesca) return; this.ordena(b.orden); }
  }
  /** Se acerca a alguien del pueblo. `n` es 1 la primera vez que se hablan. */
  /** Con la plática abierta, la cámara sube a los dos por encima del cuadro, si es que caben. */
  private pies() { if (this.cuadro?.q !== 'vecino') return undefined; const t = document.querySelector('.hoja.vecino')?.getBoundingClientRect().top ?? 0; return t > this.vista.casilla * 2.1 ? t - 12 : undefined; }
  private habla(v: Quien) { const nueva = !lazoDe(this.motor, this.yo.id, v); this.amor = null; if (this.ordena({ q: 'saluda', v })) this.abre({ q: 'vecino', v, n: nueva ? 1 : 0 }); }
  /** Dónde iría la pieza: bajo el ratón, o enfrente de quien la pone. */
  private ponePieza() {
    const M = this.mandos, j = this.yo, m = this.motor, p = this.pone!; if (M.derecho) { M.derecho = false; this.pone = null; this.cambia(); return; } this.blanco = null; let i = -1, toco = false; const r = M.toque ?? (enPc ? M.raton : null);
    if (r) { const [x, y] = this.vista.alMapa(r[0], r[1]); if (dentro(x, y)) i = ij(x, y); toco = !!M.toque; M.toque = null; } else i = this.enfrente();
    this.fantasma = i; if (!toco && !(M.recien || M.abajo && i !== this.yaPuso)) { if (!M.abajo) this.yaPuso = -1; M.recien = false; return; } const recien = M.recien || toco; M.recien = false; this.yaPuso = i; if (i < 0) return;
    const no = p === 'quitar' ? null : m.noCabe(j, p, i); if (no) { if (recien) this.dice(no, true); return; } this.ordena(p === 'quitar' ? { q: 'quita', i } : { q: 'construye', p, i }, !recien);
    if (p === 'barco' || p === 'banco' || p === 'fragua' || p === 'horno' || p === 'cama') { this.pone = null; this.cambia(); }
  }
  private enfrente(): number {
    const j = this.yo, m = this.motor, p = this.pone!, t = m.tierra(j.isla), vale = (i: number) => i >= 0 && i < N * N && (p === 'quitar' ? !!t.piso[i] || t.cosa[i] >= C.pared && t.cosa[i] < C.muro : !m.noCabe(j, p, i)); let primero = -1;
    for (const d of [1, 1.45, 1.9]) { const x = j.x + Math.cos(j.dir) * d, y = j.y + Math.sin(j.dir) * d; if (!dentro(x, y)) continue; const i = ij(x, y); if (primero < 0) primero = i; if (vale(i)) return i; }
    if (p !== 'barco') return primero; let mejor = primero, n = 1e9; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const x = Math.floor(j.x) + a, y = Math.floor(j.y) + b; if (!dentro(x, y)) continue; const i = y * N + x, v = lejos(px(i), py(i), j.x + Math.cos(j.dir), j.y + Math.sin(j.dir)); if (v < n && vale(i)) { n = v; mejor = i; } } return mejor;
  }
  private noPone() { const p = this.pone!; if (p !== 'quitar') return this.motor.noCabe(this.yo, p, this.fantasma); const t = this.motor.tierra(this.yo.isla), i = this.fantasma; return lejos(px(i), py(i), this.yo.x, this.yo.y) > 4.6 ? 'Queda muy lejos' : t.piso[i] || t.cosa[i] >= C.pared && t.cosa[i] < C.muro ? null : 'Aquí no hay nada tuyo'; }
  /** Hace algo en el mapa. Regresa si aquí se pudo; en el mapa de un amigo, su aparato dice la última palabra. */
  ordena(o: Orden, callado = false): boolean {
    const j = this.yo; if (this.invitado) { this.invitado.manda(o); if (o.q === 'pica' || o.q === 'ataca') { const con = o.q === 'pica' ? this.blanco : null; j.cansa = .4; if (o.q === 'ataca') { j.pose = j.niv.espada ? 'espada' : j.niv.lanza ? 'lanza' : 'puno'; j.dir = o.d; } else { const v = con?.verbo ?? ''; j.pose = v === 'Talar' && j.niv.hacha ? 'hacha' : v === 'Picar' && j.niv.pico ? 'pico' : 'mano'; j.dir = Math.atan2(py(o.i) - j.y, px(o.i) - j.x); if (j.pose === 'mano') j.cansa = .26; } j.poseT = 0; } return true; }
    const no = this.motor.ordena(j.id, o); if (no && !callado) this.dice(no, true); return !no;
  }
  comer(c: Cosa | null = bocado(this.yo)) { if (!c) return this.dice('No traes comida. Junta bayas o plátanos', true); if (this.yo.hambre > 98 && this.yo.vida > 99 && !COMIDA[c]?.efecto) return this.dice('Ya no te cabe más'); this.ordena({ q: 'come', c }); }

  // ---- cuadros
  abre(c: Cuadro | null) { if (!this.motor && c?.q !== 'red') return; this.mandos.suelta(); this.cuadro = c; if (c) { this.pone = null; suena('abre'); } else suena('cierra'); this.cambia(); }
  empiezaA(p: Pieza | 'quitar') { this.cuadro = null; this.mandos.suelta(); this.pone = p; this.yaPuso = -1; this.cambia(); }
  dejaDePoner() { this.pone = null; this.cambia(); }
  tecla(t: Tecla) {
    if (!this.listo || this.cuadro?.q === 'fin' || this.cuadro?.q === 'final' || this.cuadro?.q === 'red' || this.cuadro?.q === 'boda') return; const c = this.cuadro?.q;
    if (t === 'pausa') { if (this.pone) return this.dejaDePoner(); return this.abre(c ? (c === 'ajustes' || c === 'amigos' || c === 'aspecto' ? { q: 'pausa' } : null) : { q: 'pausa' }); } if (c === 'pausa' || c === 'ajustes' || c === 'amigos' || c === 'aspecto' || c === 'vecino') return;
    if (this.yo.isla === 'mar' && !c && (t === 'construir' || t === 'quitar')) return this.dice('A bordo no se puede construir', true);
    if (t === 'ordenes' && !c && !this.changos().length) return this.dice(this.yo.isla === 'mar' ? 'A bordo los changos descansan' : 'Aquí no tienes changos. Dale 3 plátanos a uno y será tu amigo', true);
    if (t === 'comer') { if (!c) this.comer(); return; } if (t === 'quitar') { if (!c) { if (this.pone === 'quitar') this.dejaDePoner(); else this.empiezaA('quitar'); } return; } this.abre(c === t ? null : { q: t });
  }
  dice(texto: string, malo = false, icono?: string) { const a = performance.now(), ya = this.avisos.find(v => v.texto === texto); if (ya) ya.hasta = a + 2600; else { this.avisos = [...this.avisos.slice(-2), { id: this.id++, texto, malo, hasta: a + Math.max(2800, texto.length * 62), icono }]; } if (malo) suena('no'); this.cambia(); }
  cartel(titulo: string, sub = '', icono?: string) { this.letrero = { id: this.id++, titulo, sub, icono, hasta: performance.now() + 3200 }; this.cambia(); }
  private presenta() {
    const m = this.motor, s = m.sitio(this.yo.isla), B = BIOMA[s.bioma], nueva = this.nueva === s.isla; this.nueva = null; this.avisos = []; this.luego = null; if (s.isla === 'mar') return this.cartel('Mar abierto', `Día ${m.dia}`, 'signo:timon');
    this.cartel(s.nombre, nueva ? `${B.nombre}. ${B.dice}` : `Día ${m.dia}`, nueva ? 'signo:isla' : 'signo:mapa'); if (nueva && B.ojo) this.luego = { texto: B.ojo, icono: B.clima?.lluvia?.[0] ?? 'signo:catalejo', en: performance.now() + 3400 };
  }

  /** Lo que acaba de pasar, hecho sonido, dibujo y palabras. */
  private pasa(s: Suceso, dibuja: boolean) {
    const mio = s.j === this.yo.id; if (dibuja) this.vista.suceso(s, this.yo); if (!s.isla || s.isla === this.yo.isla) { const d = s.x === undefined ? 0 : lejos(s.x, s.y!, this.yo.x, this.yo.y); if (d < 14) suena(s.q, { c: s.c, n: s.n, lejos: d / 14, mio }); }
    switch (s.q) {
      case 'anochece': this.cartel('Ya anocheció', this.enPueblo ? 'En el pueblo no entran los jabalíes' : 'Cuidado: salen los jabalíes', 'signo:luna'); break; case 'amanece': this.cartel(`Día ${s.n}`, 'Salió el sol', 'signo:sol'); break; case 'avisa_tormenta': { const [icono, n] = climaDe(this.aqui, 'tormenta')!; this.dice(this.yo.isla === 'mar' ? 'Viene una tormenta. Busca una costa' : `Viene una ${n.toLowerCase()}. Busca techo o una fogata`, false, icono); break; }
      case 'clima': { const q = climaDe(this.aqui, s.c as 'lluvia'); if (!q) break; if (s.c === 'tormenta') this.dice(this.yo.isla === 'mar' ? 'Empezó la tormenta. El mar está bravo' : `Empezó la ${q[1].toLowerCase()}. Cúbrete`, true, q[0]); else this.dice(({ desierto: 'El viento con arena tapa el sol', nevado: 'Empezó a nevar. Busca calor', volcan: 'Está cayendo ceniza del volcán' } as Record<string, string>)[this.aqui] ?? 'Está lloviendo: pescas el doble', false, q[0]); break; }
      case 'golpe': if (mio) vibra(40); break; case 'se_pasa': if (mio) this.dice(`Se te pasó el efecto ${EFECTOS[s.c as Efecto].nombre}`); break; case 'hoja': if (mio) this.abre({ q: 'hoja', n: s.n }); else this.dice(`Encontraron la ${BITACORA[s.n!][0].toLowerCase()}`, false, 'signo:hoja'); break;
      case 'amigo': if (mio) this.cartel(`${s.c} es tu amigo`, enPc ? 'Te sigue y te defiende. Con R le das órdenes' : 'Te sigue y te defiende. Con su botón le das órdenes', 'signo:chango'); break;
      case 'manda': if (mio && this.cuadro?.q !== 'ordenes') { const e = ENCARGO[s.c as Encargo], a = this.motor.animales.find(q => q.id === s.i); this.dice(s.n === 1 ? `${a?.nombre ?? 'Tu chango'} ${e.uno}` : `Tus changos ${e.varios}`, false, e.icono); } break; case 'util': if (mio) this.dice(`Ya tienes ${s.c!.toLowerCase()}`, false, 'signo:bien'); break; case 'plano': this.cartel(NOMBRE_PLANO[s.c as Plano], 'Ya está en Construir', 'signo:construir'); break;
      case 'come': if (mio) { const e = COMIDA[s.c as Cosa]?.efecto; if (e) this.dice(`${EFECTOS[e].nombre}: ${EFECTOS[e].dice.toLowerCase()}`, false, `signo:${e}`); } break;
      case 'durmieron': this.tapa = 1; this.destapa = .5; break; case 'viaja': if (mio) { this.cuadro = null; this.piloto = null; if (this.rumbo === s.c) this.rumbo = null; if (this.consejo === 'navega') this.consejo = null; } break;
      case 'zarpa': if (mio) { if (s.n) this.dice(s.n === 1 ? 'Un chango se quedó cuidando la isla' : `${s.n} changos se quedaron cuidando la isla`, false, 'signo:chango'); this.cuadro = null; this.pone = null; this.nublo = false; if (this.motor.carta.l.filter(q => this.motor.pisada(q.isla)).length < 2) { this.consejo = 'navega'; this.andado = 0; } } break; case 'pisa': if (mio) this.nueva = s.c as Isla; break;
      case 'avista': if (mio && this.motor.mapa.t > 3) { vibra([20, 50, 20]); this.dice(`¡Tierra a la vista! ${this.motor.sitio(s.c as Isla).nombre}`, false, 'signo:isla'); } break;
      case 'resto': if (mio) this.dice(({ caja: 'Subiste una caja que flotaba', barril: 'Subiste un barril a la deriva', red: 'Subiste una red perdida', cofre: '¡Un cofre a la deriva!' } as Record<string, string>)[s.c!], false, s.c === 'cofre' ? 'pieza:cofre' : 'signo:mano'); break;
      case 'encalla': if (mio) { vibra([50, 40, 90]); this.dice('Chocaste con un arrecife', true); } break; case 'baul': if (mio) this.cartel('Un baúl escondido', 'Alguien lo enterró y nunca volvió', 'signo:bien'); break;
      case 'mudanza': if (mio && (this.listo || this.espejo)) { this.tapa = 1; this.destapa = .25; this.vista.centra(); this.listo = false; this.pone = null; this.presenta(); } break;
      case 'cae': if (mio) { vibra([60, 40, 120]); this.pone = null; this.cuadro = null; } else { const q = this.motor.gente.get(s.j!); if (q) this.dice(`${q.nombre} se cayó`, true); } break;
      case 'despierta': if (mio) this.dice(s.c === 'cofre' ? 'Despertaste junto a tu cofre. Perdiste lo que traías' : 'Despertaste en la playa. Perdiste lo que traías', true); break;
      case 'fin': this.termina(); break; case 'gana': this.guarda(); setTimeout(() => { if (!this.cerrada) this.abre({ q: 'final' }); }, 1600); break; case 'rancio_gana': this.dice('Don Rancio volvió a su lugar', true); break; case 'rancio_furia': this.dice('¡Don Rancio se enojó y llamó a sus jabalíes!', true); break;
      case 'llego': this.dice(s.j === this.yo.id ? `Entraste al mapa de ${this.invitado?.de ?? 'tu amigo'}` : this.invitado ? `${s.c} llegó` : `${s.c} llegó a tu mapa`, false, 'signo:amigos'); break; case 'se_fue': this.dice(`${s.c} se fue`, false, 'signo:amigos'); break;
      case 'da': { if (!mio) break; if (this.consejo === 'junta') this.consejo = null; const r = (Object.keys(RECETAS) as Receta[]).find(q => RECETAS[q].lleva === s.c); if (r && !this.sabe.has(r)) { this.sabe.add(r); this.cartel(`Receta nueva: ${RECETAS[r].nombre.toLowerCase()}`, `Se hornea con ${NOMBRE_COSA[s.c as Cosa][1]}`, `cosa:${r}`); } break; }
      case 'perla': if (mio) this.cartel('¡Una perla!', 'Con ella se forja un anillo de bodas', 'cosa:perla'); break; case 'detalle': if (mio) this.dice(`Ya tienes un ${DETALLES[s.c as Detalle].nombre.toLowerCase()}`, false, `cosa:${s.c}`); break;
      case 'celos': if (mio) this.dice(`Alguien le fue con el chisme a ${this.motor.persona(s.c as Quien)?.corto}`, true, 'signo:roto'); break;
      case 'amor': {
        const [q, v] = s.c!.split(':') as [string, Quien]; if (!mio) { const o = this.motor.gente.get(s.j!); if (o && q === 'boda') this.dice(`${o.nombre} se casó con ${this.motor.persona(v)?.corto}`, false, 'signo:arco'); break; }
        this.amor = { id: this.id++, q, v, n: s.n ?? 0 }; if (q === 'besa' || q === 'pareja' || q === 'prometidos') vibra([20, 60, 20]); if (q === 'boda') { this.tapa = 1; this.destapa = .3; this.abre({ q: 'boda', v }); } break;
      }
    }
    if (['hoja', 'viaja', 'zarpa', 'gana', 'durmieron', 'util', 'plano', 'amigo', 'manda', 'amor', 'aspecto', 'detalle'].includes(s.q) || s.q === 'pone' && s.c === 'cofre') this.guardado = 11.5;
  }
  /** Murió sin cofre: se acaba este mapa. El panadero sigue, sin lo que traía. */
  private termina() { const m = this.motor; ponPanadero(guardaPanadero({ ...this.yo, vida: 100, hambre: 100, bolsa: {} })); const q = { q: 'fin' as const, texto: m.fin!.causa, n: m.dia }; this.tirado = true; borraMapa(m.mapa.id); setTimeout(() => { if (!this.cerrada) { this.abre(q); } }, 1500); }
  /** Este mapa ya terminó: no se vuelve a guardar. */ tirado = false;

  // ---- guardar y salir
  guarda() {
    this.guardado = 0; if (!this.yo || this.tirado) return; if (this.invitado) { const p = this.invitado.saca(); if (p) ponPanadero(p); return; } const g = this.motor.guarda(), si = ponMapa(g); ponPanadero(guardaPanadero(this.yo)); if (!si && !this.dichoSin) { this.dichoSin = true; this.dice('Este aparato no deja guardar: libera espacio o sal del modo privado', true); }
  }
  cierra() { if (this.cerrada) return; this.guarda(); this.cerrada = true; cancelAnimationFrame(this.raf); this.obrero?.terminate(); this.invitado?.cierra(); this.anfitrion?.cierra(); this.mandos.quita(); this.vista.cierra(); for (const f of this.fuera) f(); usando(''); ambiente(null, null, true); void sincroniza(); }
}
