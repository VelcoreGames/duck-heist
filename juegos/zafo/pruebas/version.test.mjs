import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { revisa, sigue, versionDelApk } from '../herramientas/version.mjs';

const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
test('el juego y la app de Android traen el mismo número de versión', () => assert.deepEqual(revisa(), []));
test('el número se lee del APK, no de su nombre', () => {
  const carpeta = new URL('../publico/descargas/', import.meta.url);
  assert.deepEqual(versionDelApk(readFileSync(new URL(readdirSync(carpeta).find(f => f.endsWith('.apk')), carpeta))), { codigo: app.codigo, nombre: app.nombre });
});
test('la versión lleva tres partes y siempre sube', () => {
  assert.match(app.nombre, /^\d+\.\d+\.\d+$/);
  for (const [nueva, antes] of [['0.2.4', '2.4'], ['0.2.5', '2.4'], ['0.2.5', '0.2.4'], ['0.2.10', '0.2.9'], ['0.3.0', '0.2.9'], ['1.0.0', '0.9.9']]) assert.ok(sigue(nueva, antes), `${antes} → ${nueva}`);
  for (const [nueva, antes] of [['2.5', '2.4'], ['0.2.3', '2.4'], ['0.2.4', '0.2.4'], ['0.2.4', '0.2.5'], ['0.2', '0.2.4'], ['0.2.4.1', '0.2.4'], ['v0.2.5', '0.2.4'], ['', '0.2.4']]) assert.ok(!sigue(nueva, antes), `${antes} → ${nueva}`);
});
