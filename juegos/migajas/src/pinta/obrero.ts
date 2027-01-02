// Pinta el suelo en otro hilo, para que caminar no dé tirones mientras aparece lo que sigue.
import type { Isla } from '../motor/datos.ts';
import { pintaSuelo } from './suelo.ts';

export interface Encargo { n: number; isla: Isla; suelo: Uint8Array; cx: number; cy: number }
export interface Entrega { n: number; /** Un cuadro del oleaje; sin él, ya acabó. */ f?: Uint32Array }
const yo = self as unknown as { onmessage: (e: MessageEvent<Encargo>) => void; postMessage: (m: Entrega, t?: Transferable[]) => void };
yo.onmessage = e => { const { n, isla, suelo, cx, cy } = e.data; for (const q of pintaSuelo(isla, suelo, cx, cy)) if (q) { const f = q.slice(); yo.postMessage({ n, f }, [f.buffer]); } yo.postMessage({ n }); };
