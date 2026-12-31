import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, createPublicKey, verify } from 'node:crypto';
import { aB64, cifrar, crearLlaves, deB64, firmar } from '../../../supabase/functions/mdu-avisos/cifrado.ts';
import { descifrar } from './navegador-falso.mjs';

test('cifra igual que el ejemplo de la norma (RFC 8291, apéndice A)', async () => {
  const r = await cifrar('When I grow up, I want to be a watermelon',
    { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' },
    { llaves: { publica: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', privada: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, sal: 'DGv6ra1nlYgDCS1FRnbzlw' });
  assert.equal(aB64(r), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

test('cada aviso sale distinto y solo lo abre su celular', async () => {
  const celular = createECDH('prime256v1'); celular.generateKeys();
  const suscrito = { p256dh: celular.getPublicKey('base64url'), auth: 'BTBZMqHH6r4Tts7J_aSIgg' };
  const uno = await cifrar('Ana te lanzó una carta', suscrito), dos = await cifrar('Ana te lanzó una carta', suscrito);
  assert.notDeepEqual(uno, dos);
  assert.equal(descifrar(uno, celular, suscrito.auth), 'Ana te lanzó una carta');
  const otro = createECDH('prime256v1'); otro.generateKeys();
  assert.throws(() => descifrar(uno, otro, suscrito.auth));
});

test('la firma dice para quién es, cuándo vence y se comprueba con la llave pública', async () => {
  const l = await crearLlaves(), ahora = Date.UTC(2027, 0, 2);
  assert.match(l.publica, /^B[\w-]{86}$/); assert.match(l.privada, /^[\w-]{43}$/);
  const [, t, k] = /^vapid t=([\w-]+\.[\w-]+\.[\w-]+), k=([\w-]+)$/.exec(await firmar('https://web.push.apple.com/abc?d=1', l, ahora));
  assert.equal(k, l.publica);
  const [cabeza, cuerpo, firma] = t.split('.'), leer = x => JSON.parse(Buffer.from(x, 'base64url'));
  assert.deepEqual(leer(cabeza), { typ: 'JWT', alg: 'ES256' });
  assert.deepEqual(leer(cuerpo), { aud: 'https://web.push.apple.com', exp: ahora / 1000 + 43200, sub: 'https://velcoregames.com/me-debes-una/' });
  const b = Buffer.from(deB64(k)), publica = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b.subarray(1, 33).toString('base64url'), y: b.subarray(33).toString('base64url') } });
  assert.ok(verify('sha256', Buffer.from(`${cabeza}.${cuerpo}`), { key: publica, dsaEncoding: 'ieee-p1363' }, Buffer.from(firma, 'base64url')));
});
