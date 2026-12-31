import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { revisa, versionDelApk } from '../herramientas/version.mjs';

const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
test('el juego y la app de Android traen el mismo número de versión', () => assert.deepEqual(revisa(), []));
test('el número se lee del APK, no de su nombre', () => {
  const carpeta = new URL('../publico/descargas/', import.meta.url);
  assert.deepEqual(versionDelApk(readFileSync(new URL(readdirSync(carpeta).find(f => f.endsWith('.apk')), carpeta))), { codigo: app.codigo, nombre: app.nombre });
});
