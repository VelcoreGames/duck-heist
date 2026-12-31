// Hace de navegador suscrito a los avisos: da su dirección y sus llaves, y abre lo que le llega.
import { createDecipheriv, createECDH, hkdfSync, randomBytes, randomUUID } from 'node:crypto';

/** Abre un aviso cifrado con aes128gcm, como lo haría el navegador (con el código de Node, no con el nuestro). */
export function descifrar(cuerpo, ecdh, auth) {
  const b = Buffer.from(cuerpo), sal = b.subarray(0, 16), largo = b[20], suya = b.subarray(21, 21 + largo), datos = b.subarray(21 + largo);
  const ikm = hkdfSync('sha256', ecdh.computeSecret(suya), Buffer.from(auth, 'base64url'), Buffer.concat([Buffer.from('WebPush: info\0'), ecdh.getPublicKey(), suya]), 32);
  const llave = hkdfSync('sha256', ikm, sal, 'Content-Encoding: aes128gcm\0', 16), iv = hkdfSync('sha256', ikm, sal, 'Content-Encoding: nonce\0', 12);
  const d = createDecipheriv('aes-128-gcm', Buffer.from(llave), Buffer.from(iv));
  d.setAuthTag(datos.subarray(-16));
  const claro = Buffer.concat([d.update(datos.subarray(0, -16)), d.final()]);
  return claro.subarray(0, claro.lastIndexOf(2)).toString();
}

export function suscribir(servicio = 'https://fcm.googleapis.com/fcm/send/') {
  const ecdh = createECDH('prime256v1'); ecdh.generateKeys();
  const s = { direccion: servicio + randomUUID(), p256dh: ecdh.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') };
  return { ...s, datos: { p_direccion: s.direccion, p_p256dh: s.p256dh, p_auth: s.auth }, abrir: cuerpo => JSON.parse(descifrar(cuerpo, ecdh, s.auth)) };
}
