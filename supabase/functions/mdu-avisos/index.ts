// Manda los avisos de Me Debes Una. La base le toca el timbre (sin decirle nada) y aquí se toma lo pendiente.
// Va sin JWT: quien llama se identifica con la clave que la base guarda en private.mdu_buzon.
import { type Base, repartir } from "./repartir.ts";

const responder = (estado: number, cuerpo: object) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const url = Deno.env.get("SUPABASE_URL") ?? "";
const llave = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const base: Base = async (funcion, datos) => {
  const r = await fetch(`${url}/rest/v1/rpc/cartero_mdu_${funcion}`, {
    method: "POST", signal: AbortSignal.timeout(8000), body: JSON.stringify(datos),
    // Las llaves nuevas (sb_secret_…) no son JWT: van solo en "apikey".
    headers: { "Content-Type": "application/json", apikey: llave, ...(llave.startsWith("eyJ") && { Authorization: `Bearer ${llave}` }) },
  });
  if (!r.ok) throw new Error(`${funcion}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  return await r.json();
};

Deno.serve(async (req) => {
  const clave = req.headers.get("x-mdu-clave") ?? "";
  if (req.method !== "POST" || !/^[0-9a-f]{64}$/.test(clave)) return responder(404, { ok: false });
  try {
    const mandados = await repartir(clave, base);
    return mandados === null ? responder(404, { ok: false }) : responder(200, { ok: true, mandados });
  } catch (e) {
    console.error(String(e));
    return responder(500, { ok: false });
  }
});
