// Une a quien abrió la sala con hasta tres invitados. Se encuentran con un código en un canal del servidor (Supabase
// Realtime, sin guardar nada) y ahí se ponen de acuerdo para hablarse directo. Mientras lo directo no jala, o si se
// cae a media partida, los paquetes viajan por el servidor. Cada invitado tiene su propio hilo con quien abrió.
import { loadCloudConfig } from '../cloud/cloudClient';
import type { Paquete } from './red';

export type Papel = 'abre' | 'entra';
export type Via = 'directa' | 'servidor';
export interface Avisos {
  /** Alguien quedó unido, o recargó y volvió a unirse. Quien entra solo oye hablar de quien abrió. */
  entra(id: string, sesion: number): void;
  llega(id: string, p: Paquete): void;
  /** No se pudo entrar: ya no caben, o el otro aparato trae otra versión del juego. */
  noEntra(porque: 'llena' | 'version'): void;
  seFue(id: string): void;
}
/** Para probar aquí mismo una red mala: milisegundos de más, cuánto varían y qué parte se pierde. */
export interface RedMala { retraso: number; varia: number; pierde: number; soloServidor: boolean }

export const CABEN = 4;
/** Sube cuando cambia lo que se mandan: dos versiones distintas no se entienden. */
const VERSION = 2, LETRAS = 'ACDEFGHJKMNPQRTUVWXY34679', LARGO = 5, CALLADO = 700, SE_OLVIDA = 60000;
export const nuevoCodigo = () => Array.from(crypto.getRandomValues(new Uint32Array(LARGO)), n => LETRAS[n % LETRAS.length]).join('');
/** Lo que escribió la persona, como código. Vacío si no lo es. */
export const limpiaCodigo = (t: string) => { const c = t.toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === LARGO && [...c].every(l => LETRAS.includes(l)) ? c : ''; };

const STUN: RTCIceServer[] = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
/** `v` es la versión y `m` la marca de esta carga de la página: si cambia, el otro lado empieza de cero. */
interface Recado { de: string; para?: string; q: 'hola' | 'pasa' | 'llena' | 'version' | 'rtc' | 'p' | 'adios'; v?: number; m?: string; s?: number; k?: number; sdp?: RTCSessionDescriptionInit; ice?: RTCIceCandidateInit; p?: Paquete }
const azar = () => Math.random().toString(36).slice(2, 10);

/** La conversación con uno solo. */
class Hilo {
  sesion = 0; marca = ''; oyo = -1e9; meOyeDirecto = false; oyoDirecto = -1e9; proxima = 0; fallas = 0; intento = 0;
  pc: RTCPeerConnection | null = null; dc: RTCDataChannel | null = null; hielo: RTCIceCandidateInit[] = [];
  constructor(readonly id: string, readonly canal: string) {}
  /** Lo directo cuenta solo si los dos lados se están oyendo por ahí. */
  get via(): Via { return this.meOyeDirecto && performance.now() - this.oyoDirecto < CALLADO ? 'directa' : 'servidor'; }
  cuelga() { this.dc?.close(); this.pc?.close(); this.dc = this.pc = null; this.oyoDirecto = -1e9; this.meOyeDirecto = false; }
  empieza(marca: string, sesion: number) { this.cuelga(); this.marca = marca; this.sesion = sesion; this.oyo = performance.now(); this.fallas = 0; this.proxima = 0; }
}

export class Cable {
  /** Con quién se habla: quien abrió tiene uno por invitado; quien entra, uno solo. */
  readonly hilos = new Map<string, Hilo>();
  private ws: WebSocket | null = null; private ref = 0; private espera = 500; private cerrado = false;
  private canales = new Map<string, { junta: string; listo: boolean }>();
  private marca = azar(); private relojes: number[] = []; private otro = 0;

  /** `yo` se queda igual aunque se recargue la página: así cada quien vuelve a su lugar. */
  constructor(readonly codigo: string, readonly papel: Papel, readonly yo: string, private avisos: Avisos, private mala: RedMala) {
    this.canales.set(this.patio, { junta: '', listo: false }); if (papel === 'entra') this.canales.set(this.canalDe(yo), { junta: '', listo: false });
    void this.conecta();
    this.relojes.push(window.setInterval(() => this.late(), 1000), window.setInterval(() => this.ws?.readyState === 1 && this.crudo('phoenix', 'heartbeat', {}), 20000));
  }
  /** Donde se tocan la puerta. Después, cada invitado habla en el suyo para no gastarles mensajes a los demás. No lleva la versión: si no, dos distintas ni se verían y nadie podría avisarles. */
  private get patio() { return `realtime:juntos2-${this.codigo}`; }
  private canalDe(id: string) { return `${this.patio}-${id}`; }
  get enCanal() { return !!this.canales.get(this.patio)?.listo; }
  via(id: string): Via { return this.hilos.get(id)?.via ?? 'servidor'; }
  /** Cuántos de sus hilos van por el servidor: entre más, más espaciados, para no pasarse de lo que da gratis. */
  get porServidor() { let n = 0; for (const h of this.hilos.values()) if (h.sesion && h.via === 'servidor') n++; return n; }

  private async conecta() {
    const c = await loadCloudConfig().catch(() => null); if (this.cerrado) return;
    if (!c) { this.otro = window.setTimeout(() => void this.conecta(), 3000); return; }
    const ws = this.ws = new WebSocket(`${c.supabaseUrl.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(c.anonKey)}&vsn=1.0.0`);
    ws.onopen = () => { for (const t of this.canales.keys()) this.une(t); };
    ws.onmessage = ev => {
      let m: { topic: string; event: string; ref?: string; payload: { status?: string; payload?: Recado } }; try { m = JSON.parse(String(ev.data)); } catch { return; }
      const q = this.canales.get(m.topic); if (!q) return;
      if (m.event === 'phx_reply' && m.ref === q.junta && !q.listo) { if (m.payload.status === 'ok') { q.listo = true; this.espera = 500; if (m.topic === this.patio) this.late(); } else ws.close(); }
      else if (m.event === 'phx_error' || m.event === 'phx_close') { if (m.ref === undefined || m.ref === null || m.ref === q.junta) ws.close(); }
      else if (m.event === 'broadcast' && m.payload.payload) this.recado(m.payload.payload);
    };
    ws.onclose = () => { if (this.ws !== ws) return; for (const q of this.canales.values()) q.listo = false; this.ws = null; if (!this.cerrado) { this.otro = window.setTimeout(() => void this.conecta(), this.espera); this.espera = Math.min(5000, this.espera * 2); } };
  }
  private une(topic: string) { const q = this.canales.get(topic)!; q.listo = false; q.junta = this.crudo(topic, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false } }); }
  private crudo(topic: string, event: string, payload: unknown) { const ref = String(++this.ref); this.ws?.send(JSON.stringify({ topic, event, payload, ref, join_ref: topic === 'phoenix' ? undefined : event === 'phx_join' ? ref : this.canales.get(topic)?.junta })); return ref; }
  private dice(topic: string, r: Omit<Recado, 'de'>) { if (this.ws?.readyState === 1 && this.canales.get(topic)?.listo) this.crudo(topic, 'broadcast', { type: 'broadcast', event: 'j', payload: { de: this.yo, ...r } }); }
  private al(h: Hilo, r: Omit<Recado, 'de' | 'para'>) { this.dice(h.canal, { para: h.id, ...r }); }

  /** Cada segundo: quien entra toca la puerta mientras no le contesten o si ya no oye nada. */
  private late() {
    const t = performance.now();
    if (this.papel === 'entra') { const h = this.casa; if (!h || t - h.oyo > 2500) this.dice(this.patio, { q: 'hola', v: VERSION, m: this.marca }); return; }
    // Se cayó lo directo con alguien: quien abrió la sala vuelve a proponerlo, cada vez con más calma.
    for (const h of this.hilos.values()) if (h.sesion && t - h.oyo < 2500 && h.via !== 'directa' && !this.mala.soloServidor && t > h.proxima) void this.propone(h);
  }
  private get casa(): Hilo | undefined { return this.hilos.values().next().value; }

  private recado(r: Recado) {
    if (r.para && r.para !== this.yo) return;
    if (this.papel === 'abre') {
      if (r.q === 'hola') return this.tocan(r);
    } else {
      if (r.q === 'pasa' && r.para === this.yo) {
        let h = this.hilos.get(r.de); if (!h) { this.hilos.clear(); this.hilos.set(r.de, h = new Hilo(r.de, this.canalDe(this.yo))); }
        if (r.s !== h.sesion) { h.empieza(r.m ?? '', r.s ?? 0); this.avisos.entra(r.de, h.sesion); }
        return;
      }
      if (r.para === this.yo && (r.q === 'llena' || r.q === 'version')) return this.avisos.noEntra(r.q);
    }
    const h = this.hilos.get(r.de); if (!h) return;
    if (r.q === 'p' && r.p) this.recibe(h, r.p, false);
    else if (r.q === 'rtc') void this.trato(h, r).catch(() => h.cuelga());
    else if (r.q === 'adios') this.fuera(h);
  }
  private tocan(r: Recado) {
    if (r.v !== VERSION) return this.dice(this.patio, { q: 'version', para: r.de });
    let h = this.hilos.get(r.de); const t = performance.now();
    if (!h) {
      if (this.hilos.size >= CABEN - 1) {
        const viejo = [...this.hilos.values()].filter(q => t - q.oyo > SE_OLVIDA).sort((a, b) => a.oyo - b.oyo)[0];
        if (!viejo) return this.dice(this.patio, { q: 'llena', para: r.de }); this.fuera(viejo);
      }
      this.hilos.set(r.de, h = new Hilo(r.de, this.canalDe(r.de))); this.canales.set(h.canal, { junta: '', listo: false }); if (this.ws?.readyState === 1) this.une(h.canal);
    }
    const nueva = h.marca !== r.m; if (nueva) h.empieza(r.m ?? '', 1 + Math.floor(Math.random() * 1e9));
    this.dice(this.patio, { q: 'pasa', para: r.de, s: h.sesion, m: this.marca }); if (nueva) this.avisos.entra(h.id, h.sesion);
  }
  private fuera(h: Hilo) {
    h.cuelga(); this.hilos.delete(h.id);
    if (this.papel === 'abre') { if (this.canales.get(h.canal)?.listo) this.crudo(h.canal, 'phx_leave', {}); this.canales.delete(h.canal); }
    this.avisos.seFue(h.id);
  }

  // ---- lo directo
  private abrePc(h: Hilo) {
    h.cuelga(); const pc = h.pc = new RTCPeerConnection({ iceServers: STUN }), k = h.intento; h.hielo = [];
    pc.onicecandidate = ev => { if (ev.candidate) this.al(h, { q: 'rtc', k, ice: ev.candidate.toJSON() }); };
    return pc;
  }
  private usa(h: Hilo, dc: RTCDataChannel) { h.dc = dc; dc.onclose = () => { if (h.dc === dc) h.oyoDirecto = -1e9; }; dc.onmessage = ev => { try { this.recibe(h, JSON.parse(String(ev.data)), true); } catch (er) { if (!(er instanceof SyntaxError)) throw er; } }; }
  private async propone(h: Hilo) {
    h.proxima = performance.now() + [6000, 9000, 15000, 40000][Math.min(3, h.fallas++)]; h.intento++;
    try {
      const pc = this.abrePc(h), k = h.intento; this.usa(h, pc.createDataChannel('j', { ordered: false, maxRetransmits: 0 }));
      await pc.setLocalDescription(await pc.createOffer()); this.al(h, { q: 'rtc', k, sdp: pc.localDescription!.toJSON() });
    } catch { h.cuelga(); }
  }
  private async trato(h: Hilo, r: Recado) {
    if (this.mala.soloServidor) return;
    if (r.sdp?.type === 'offer') {
      h.intento = r.k ?? 0; const pc = this.abrePc(h); pc.ondatachannel = ev => this.usa(h, ev.channel);
      await pc.setRemoteDescription(r.sdp); await pc.setLocalDescription(await pc.createAnswer()); this.al(h, { q: 'rtc', k: h.intento, sdp: pc.localDescription!.toJSON() }); await this.sueltaHielo(h, pc);
    } else if (r.k !== h.intento || !h.pc) return;
    else if (r.sdp) { const pc = h.pc; await pc.setRemoteDescription(r.sdp); await this.sueltaHielo(h, pc); }
    else if (r.ice) { if (h.pc.remoteDescription) await h.pc.addIceCandidate(r.ice).catch(() => {}); else h.hielo.push(r.ice); }
  }
  private async sueltaHielo(h: Hilo, pc: RTCPeerConnection) { for (const c of h.hielo.splice(0)) await pc.addIceCandidate(c).catch(() => {}); }

  // ---- paquetes
  private recibe(h: Hilo, p: Paquete, directo: boolean) {
    const m = this.mala; if (m.pierde && directo && Math.random() < m.pierde) return;
    const ya = () => {
      if (p.s !== h.sesion || this.cerrado) return; const t = performance.now();
      h.oyo = t; if (directo) { h.oyoDirecto = t; h.fallas = 0; } h.meOyeDirecto = p.d; this.avisos.llega(h.id, p);
    };
    if (m.retraso || m.varia) window.setTimeout(ya, m.retraso + Math.random() * m.varia); else ya();
  }
  manda(id: string, p: Paquete) {
    const h = this.hilos.get(id); if (!h) return;
    p.d = performance.now() - h.oyoDirecto < CALLADO;
    if (h.dc?.readyState === 'open' && h.dc.bufferedAmount < 65536) try { h.dc.send(JSON.stringify(p)); } catch { /* se cerró justo ahora */ }
    if (h.via !== 'directa') this.al(h, { q: 'p', p });
  }
  /** `callado`: la página se va, pero puede ser que solo se esté recargando; no se despide de nadie. */
  cierra(callado = false) {
    if (this.cerrado) return; if (!callado) for (const h of this.hilos.values()) this.al(h, { q: 'adios' });
    this.cerrado = true; this.relojes.forEach(clearInterval); clearTimeout(this.otro); for (const h of this.hilos.values()) h.cuelga(); const ws = this.ws; this.ws = null; window.setTimeout(() => ws?.close(), 200);
  }
}
