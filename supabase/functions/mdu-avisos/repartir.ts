import { type Celular, cifrar, crearLlaves, firmar, type Llaves } from "./cifrado.ts";

export interface Aviso { titulo: string; cuerpo: string; sala: string; etiqueta: string; dura: number; celulares: Celular[]; }
type Tomados = { ok: boolean; code?: string; publica: string | null; privada: string; avisos: Aviso[]; mas: boolean };
/** Llama una función "cartero_mdu_…" de la base. */
export type Base = <R>(funcion: string, datos: Record<string, unknown>) => Promise<R>;

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Manda un aviso a un celular. Regresa false si ese celular ya no existe. */
async function mandar(a: Aviso, c: Celular, l: Llaves, pedir: typeof fetch): Promise<boolean> {
  const cuerpo = await cifrar(JSON.stringify({ titulo: a.titulo, cuerpo: a.cuerpo, sala: a.sala, etiqueta: a.etiqueta }), c);
  const Authorization = await firmar(c.direccion, l);
  for (let intento = 1; ; intento++) {
    let estado = 0;
    try {
      const r = await pedir(c.direccion, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(8000), body: cuerpo as BodyInit,
        headers: { Authorization, "Content-Type": "application/octet-stream", "Content-Encoding": "aes128gcm", TTL: String(a.dura), Urgency: "high", Topic: a.etiqueta },
      });
      estado = r.status;
      if (r.ok) { await r.body?.cancel(); return true; }
      if (estado === 404 || estado === 410) { await r.body?.cancel(); return false; }
      if (intento > 1 || (estado < 500 && estado !== 429)) console.error("aviso rechazado", new URL(c.direccion).host, estado, (await r.text()).slice(0, 200));
      else await r.body?.cancel();
    } catch (e) { if (intento > 1) console.error("aviso sin respuesta", new URL(c.direccion).host, String(e)); }
    // Un tropiezo del servicio se intenta otra vez; lo demás no se arregla insistiendo.
    if (intento > 1 || (estado && estado < 500 && estado !== 429)) return true;
    await pausa(1500);
  }
}

/** Toma lo pendiente y lo manda. Regresa cuántos avisos salieron, o null si la clave no es. */
export async function repartir(clave: string, base: Base, pedir: typeof fetch = fetch): Promise<number | null> {
  let n = 0;
  for (let vuelta = 0; vuelta < 10; vuelta++) {
    const t = await base<Tomados>("tomar", { p_clave: clave });
    if (!t.ok) return null;
    if (!t.publica) {
      const l = await crearLlaves();
      await base("llaves", { p_clave: clave, p_publica: l.publica, p_privada: l.privada });
      continue;
    }
    const l = { publica: t.publica, privada: t.privada }, idos: string[] = [];
    await Promise.all(t.avisos.flatMap((a) => a.celulares.map(async (c) => {
      try { if (await mandar(a, c, l, pedir)) n++; else idos.push(c.id); }
      catch (e) { console.error("aviso con error", String(e)); }
    })));
    if (idos.length) await base("borrar", { p_clave: clave, p_celulares: idos });
    if (!t.mas) break;
  }
  return n;
}
