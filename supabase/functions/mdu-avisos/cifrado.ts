// Avisos web: se cifran para un solo navegador (RFC 8291 y 8188) y se firman para que el servicio sepa quién los
// manda (RFC 8292). Solo usa WebCrypto, así corre igual en Supabase y en las pruebas.

export interface Celular { id: string; direccion: string; p256dh: string; auth: string; }
export interface Llaves { publica: string; privada: string; }

const texto = (s: string) => new TextEncoder().encode(s);
export const deB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
export const aB64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const juntar = (...partes: Uint8Array[]) => {
  const r = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) { r.set(p, i); i += p.length; }
  return r;
};
const P256 = { namedCurve: "P-256" };
const jwk = (publica: Uint8Array, d?: string): JsonWebKey => ({ kty: "EC", crv: "P-256", x: aB64(publica.slice(1, 33)), y: aB64(publica.slice(33, 65)), ...(d && { d }) });

async function hkdf(sal: Uint8Array, secreto: Uint8Array, info: Uint8Array, bytes: number) {
  const k = await crypto.subtle.importKey("raw", secreto as BufferSource, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal as BufferSource, info: info as BufferSource }, k, bytes * 8));
}

/** Las llaves con que se firma. Se crean una sola vez y se guardan en la base. */
export async function crearLlaves(): Promise<Llaves> {
  const par = await crypto.subtle.generateKey({ name: "ECDSA", ...P256 }, true, ["sign", "verify"]) as CryptoKeyPair;
  return { publica: aB64(await crypto.subtle.exportKey("raw", par.publicKey)), privada: (await crypto.subtle.exportKey("jwk", par.privateKey)).d! };
}

/** `fijo` es solo para comparar con el ejemplo de la norma: normalmente la llave y la sal son nuevas en cada aviso. */
export async function cifrar(mensaje: string, c: Pick<Celular, "p256dh" | "auth">, fijo?: { llaves: Llaves; sal: string }): Promise<Uint8Array> {
  const suya = deB64(c.p256dh);
  const l = fijo?.llaves ?? await crearLlaves();
  const sal = fijo ? deB64(fijo.sal) : crypto.getRandomValues(new Uint8Array(16));
  const mia = deB64(l.publica);
  const ecdh = { name: "ECDH", ...P256 };
  const secreto = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "ECDH", public: await crypto.subtle.importKey("jwk", jwk(suya), ecdh, false, []) },
    await crypto.subtle.importKey("jwk", jwk(mia, l.privada), ecdh, false, ["deriveBits"]), 256));
  const ikm = await hkdf(deB64(c.auth), secreto, juntar(texto("WebPush: info\0"), suya, mia), 32);
  const llave = await crypto.subtle.importKey("raw", await hkdf(sal, ikm, texto("Content-Encoding: aes128gcm\0"), 16) as BufferSource, "AES-GCM", false, ["encrypt"]);
  const iv = await hkdf(sal, ikm, texto("Content-Encoding: nonce\0"), 12);
  const cifrado = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, llave, juntar(texto(mensaje), Uint8Array.of(2)) as BufferSource);
  return juntar(sal, Uint8Array.of(0, 0, 16, 0, mia.length), mia, new Uint8Array(cifrado));
}

/** La firma vale 12 horas y solo para el servicio de esa dirección. */
export async function firmar(direccion: string, l: Llaves, ahora = Date.now()): Promise<string> {
  const parte = (o: object) => aB64(texto(JSON.stringify(o)));
  const cuerpo = `${parte({ typ: "JWT", alg: "ES256" })}.${parte({ aud: new URL(direccion).origin, exp: Math.floor(ahora / 1000) + 43200, sub: "https://velcoregames.com/me-debes-una/" })}`;
  const llave = await crypto.subtle.importKey("jwk", jwk(deB64(l.publica), l.privada), { name: "ECDSA", ...P256 }, false, ["sign"]);
  const firma = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, llave, texto(cuerpo));
  return `vapid t=${cuerpo}.${aB64(firma)}, k=${l.publica}`;
}
