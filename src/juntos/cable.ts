// PRUEBA de jugar juntos. Une dos aparatos con un código. Primero se encuentran en un canal del servidor
// (Supabase Realtime, sin guardar nada) y ahí se ponen de acuerdo para hablarse directo. Mientras lo directo
// no jala, o si se cae a media partida, los paquetes viajan por el servidor.
import { loadCloudConfig } from '../cloud/cloudClient';
import type { Paquete } from './red';

export type Papel = 'abre' | 'entra';
export type Via = 'directa' | 'servidor';
export interface Avisos {
  /** Ya están los dos. Sale otra vez si alguno recargó la página. */
  listo(sesion: number): void;
  llega(p: Paquete): void;
  /** La sala ya tiene a sus dos jugadores. */
  llena(): void;
  seFue(): void;
}
/** Para probar aquí mismo una red mala: milisegundos de más, cuánto varían y qué parte se pierde. */
export interface RedMala { retraso: number; varia: number; pierde: number; soloServidor: boolean }

const LETRAS = 'ACDEFGHJKMNPQRTUVWXY34679', LARGO = 5, CALLADO = 700;
export const nuevoCodigo = () => Array.from(crypto.getRandomValues(new Uint32Array(LARGO)), n => LETRAS[n % LETRAS.length]).join('');
/** Lo que escribió la persona, como código. Vacío si no lo es. */
export const limpiaCodigo = (t: string) => { const c = t.toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === LARGO && [...c].every(l => LETRAS.includes(l)) ? c : ''; };

const STUN: RTCIceServer[] = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
interface Recado { de: string; para?: string; q: 'hola' | 'pasa' | 'llena' | 'rtc' | 'p' | 'adios'; s?: number; k?: number; sdp?: RTCSessionDescriptionInit; ice?: RTCIceCandidateInit; p?: Paquete }

export class Cable {
  sesion = 0;
  /** El servidor contestó y estamos en el canal. */
  enCanal = false;
  private yo = Math.random().toString(36).slice(2, 10);
  private amigo = '';
  private ws: WebSocket | null = null; private ref = 0; private espera = 500; private cerrado = false;
  private pc: RTCPeerConnection | null = null; private dc: RTCDataChannel | null = null; private intento = 0; private fallas = 0; private hielo: RTCIceCandidateInit[] = [];
  private oyoDirecto = -1e9; private oyo = -1e9; private meOyeDirecto = false; private relojes: number[] = []; private otro = 0;

  constructor(readonly codigo: string, readonly papel: Papel, private avisos: Avisos, private mala: RedMala) {
    void this.conecta();
    this.relojes.push(window.setInterval(() => this.late(), 1000), window.setInterval(() => this.ws?.readyState === 1 && this.crudo('phoenix', 'heartbeat', {}), 20000));
  }
  /** Lo directo cuenta solo si los dos lados se están oyendo por ahí. */
  get via(): Via { return this.meOyeDirecto && performance.now() - this.oyoDirecto < CALLADO ? 'directa' : 'servidor'; }

  private async conecta() {
    const c = await loadCloudConfig().catch(() => null); if (this.cerrado) return;
    if (!c) { this.otro = window.setTimeout(() => void this.conecta(), 3000); return; }
    const ws = this.ws = new WebSocket(`${c.supabaseUrl.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(c.anonKey)}&vsn=1.0.0`);
    ws.onopen = () => this.crudo(this.canal, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false } });
    ws.onmessage = ev => {
      let m: { topic: string; event: string; payload: { status?: string; payload?: Recado } }; try { m = JSON.parse(String(ev.data)); } catch { return; }
      if (m.topic !== this.canal) return;
      if (m.event === 'phx_reply' && m.payload.status === 'ok' && !this.enCanal) { this.enCanal = true; this.espera = 500; this.late(); }
      else if (m.event === 'phx_error' || m.event === 'phx_close') ws.close();
      else if (m.event === 'broadcast' && m.payload.payload) this.recado(m.payload.payload);
    };
    ws.onclose = () => { if (this.ws !== ws) return; this.enCanal = false; this.ws = null; if (!this.cerrado) { this.otro = window.setTimeout(() => void this.conecta(), this.espera); this.espera = Math.min(5000, this.espera * 2); } };
  }
  private get canal() { return `realtime:juntos-${this.codigo}`; }
  private crudo(topic: string, event: string, payload: unknown) { this.ws?.send(JSON.stringify({ topic, event, payload, ref: String(++this.ref), join_ref: topic === 'phoenix' ? undefined : '1' })); }
  private dice(r: Omit<Recado, 'de'>) { if (this.enCanal && this.ws?.readyState === 1) this.crudo(this.canal, 'broadcast', { type: 'broadcast', event: 'j', payload: { de: this.yo, ...r } }); }

  /** Cada segundo: quien entra toca la puerta mientras no le contesten o si ya no oye nada. */
  private late() {
    const callado = performance.now() - this.oyo > 2500;
    if (this.papel === 'entra' && callado) this.dice({ q: 'hola' });
    // Se cayó lo directo: quien abrió la sala vuelve a proponerlo, cada vez con más calma.
    if (this.papel === 'abre' && this.sesion && !callado && this.via !== 'directa' && !this.mala.soloServidor && performance.now() > this.proxima) void this.propone();
  }
  private proxima = 0;

  private recado(r: Recado) {
    if (r.para && r.para !== this.yo) return;
    if (r.q === 'hola' && this.papel === 'abre') {
      if (this.amigo && this.amigo !== r.de && performance.now() - this.oyo < 6000) { this.dice({ q: 'llena', para: r.de }); return; }
      if (this.amigo !== r.de) { this.amigo = r.de; this.sesion = 1 + Math.floor(Math.random() * 1e9); this.oyo = performance.now(); this.cuelga(); this.fallas = 0; this.proxima = 0; this.avisos.listo(this.sesion); }
      this.dice({ q: 'pasa', para: r.de, s: this.sesion }); return;
    }
    if (r.q === 'pasa' && this.papel === 'entra' && r.para === this.yo) {
      if (r.s !== this.sesion) { this.amigo = r.de; this.sesion = r.s ?? 0; this.oyo = performance.now(); this.cuelga(); this.avisos.listo(this.sesion); }
      return;
    }
    if (r.q === 'llena' && this.papel === 'entra') { this.avisos.llena(); return; }
    if (r.de !== this.amigo) return;
    if (r.q === 'p' && r.p) this.recibe(r.p, false);
    else if (r.q === 'rtc') void this.trato(r).catch(() => this.cuelga());
    else if (r.q === 'adios') { this.amigo = ''; this.sesion = 0; this.oyo = -1e9; this.cuelga(); this.avisos.seFue(); }
  }

  // ---- lo directo
  private abrePc() {
    this.cuelga(); const pc = this.pc = new RTCPeerConnection({ iceServers: STUN }), k = this.intento; this.hielo = [];
    pc.onicecandidate = ev => { if (ev.candidate) this.dice({ q: 'rtc', para: this.amigo, k, ice: ev.candidate.toJSON() }); };
    return pc;
  }
  private usa(dc: RTCDataChannel) { this.dc = dc; dc.onclose = () => { if (this.dc === dc) this.oyoDirecto = -1e9; }; dc.onmessage = ev => { try { this.recibe(JSON.parse(String(ev.data)), true); } catch { /* paquete roto */ } }; }
  private async propone() {
    this.proxima = performance.now() + [6000, 9000, 15000, 40000][Math.min(3, this.fallas++)]; this.intento++;
    try {
      const pc = this.abrePc(), k = this.intento; this.usa(pc.createDataChannel('j', { ordered: false, maxRetransmits: 0 }));
      await pc.setLocalDescription(await pc.createOffer()); this.dice({ q: 'rtc', para: this.amigo, k, sdp: pc.localDescription!.toJSON() });
    } catch { this.cuelga(); }
  }
  private async trato(r: Recado) {
    if (this.mala.soloServidor) return;
    if (r.sdp?.type === 'offer') {
      this.intento = r.k ?? 0; const pc = this.abrePc(); pc.ondatachannel = ev => this.usa(ev.channel);
      await pc.setRemoteDescription(r.sdp); await pc.setLocalDescription(await pc.createAnswer()); this.dice({ q: 'rtc', para: this.amigo, k: this.intento, sdp: pc.localDescription!.toJSON() }); await this.sueltaHielo(pc);
    } else if (r.k !== this.intento || !this.pc) return;
    else if (r.sdp) { const pc = this.pc; await pc.setRemoteDescription(r.sdp); await this.sueltaHielo(pc); }
    else if (r.ice) { if (this.pc.remoteDescription) await this.pc.addIceCandidate(r.ice).catch(() => {}); else this.hielo.push(r.ice); }
  }
  private async sueltaHielo(pc: RTCPeerConnection) { for (const c of this.hielo.splice(0)) await pc.addIceCandidate(c).catch(() => {}); }
  private cuelga() { this.dc?.close(); this.pc?.close(); this.dc = this.pc = null; this.oyoDirecto = -1e9; this.meOyeDirecto = false; }

  // ---- paquetes
  private recibe(p: Paquete, directo: boolean) {
    const m = this.mala; if (m.pierde && directo && Math.random() < m.pierde) return;
    const ya = () => {
      if (p.s !== this.sesion || this.cerrado) return; const t = performance.now();
      this.oyo = t; if (directo) this.oyoDirecto = t; if (directo) this.fallas = 0; this.meOyeDirecto = p.d; this.avisos.llega(p);
    };
    if (m.retraso || m.varia) window.setTimeout(ya, m.retraso + Math.random() * m.varia); else ya();
  }
  manda(p: Paquete) {
    p.d = performance.now() - this.oyoDirecto < CALLADO;
    if (this.dc?.readyState === 'open' && this.dc.bufferedAmount < 65536) try { this.dc.send(JSON.stringify(p)); } catch { /* se cerró justo ahora */ }
    if (this.via !== 'directa') this.dice({ q: 'p', para: this.amigo, p });
  }
  cierra() { if (this.amigo) this.dice({ q: 'adios', para: this.amigo }); this.cerrado = true; this.relojes.forEach(clearInterval); clearTimeout(this.otro); this.cuelga(); const ws = this.ws; this.ws = null; window.setTimeout(() => ws?.close(), 200); }
}
