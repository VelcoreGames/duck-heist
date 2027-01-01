// El que piensa: recibe una partida, decide y contesta.
import { juega } from './ia.ts';

self.onmessage = ({ data: { n, id, e, nivel } }: MessageEvent<{ n: number; id: string; e: unknown; nivel: string }>) => {
  try { self.postMessage({ n, r: juega(id, e, nivel) }); } catch (x) { self.postMessage({ n, mal: String(x) }); }
};
