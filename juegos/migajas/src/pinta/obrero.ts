// Pinta en otro hilo lo que tarda: el suelo, para que caminar no dé tirones, y en el mar las islas de lejos y el barco en cada rumbo.
import type { Bioma } from '../motor/biomas.ts';
import { pintaIslita, type Planta } from './islita.ts';
import { pintaSuelo } from './suelo.ts';
import { velero, type Tripulante } from './velero.ts';

export type Encargo = { n: number; que?: undefined; bioma: Bioma; suelo: Uint8Array; cx: number; cy: number } | { n: number; que: 'islita'; planta: Planta } | { n: number; que: 'velero'; k: number; q: Tripulante; changos: number; vela: number };
export interface Entrega { n: number; /** Un cuadro del oleaje; sin él, ya acabó. */ f?: Uint32Array; /** La espuma de una isla. */ e?: Uint32Array; w?: number; h?: number; ax?: number; ay?: number }
const yo = self as unknown as { onmessage: (e: MessageEvent<Encargo>) => void; postMessage: (m: Entrega, t?: Transferable[]) => void };
yo.onmessage = ({ data: d }) => {
  if (d.que === 'islita') { const g = pintaIslita(d.planta); let r = g.next(); while (!r.done) r = g.next(); const { f, espuma: e } = r.value; yo.postMessage({ n: d.n, f, e }, [f.buffer, e.buffer]); return; }
  if (d.que === 'velero') { const l = velero(d.k, d.q, d.changos, d.vela), f = l.d; yo.postMessage({ n: d.n, f, w: l.w, h: l.h, ax: l.ax, ay: l.ay }, [f.buffer]); return; }
  for (const q of pintaSuelo(d.bioma, d.suelo, d.cx, d.cy)) if (q) { const f = q.slice(); yo.postMessage({ n: d.n, f }, [f.buffer]); } yo.postMessage({ n: d.n });
};
