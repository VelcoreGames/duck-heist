import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sigue } from '../herramientas/version.mjs';

test('la versión lleva tres partes y siempre sube', () => {
  for (const [nueva, antes] of [['0.1.6', '1.5'], ['0.1.7', '0.1.6'], ['0.1.10', '0.1.9'], ['0.2.0', '0.1.9'], ['1.0.0', '0.9.9']]) assert.ok(sigue(nueva, antes), `${antes} → ${nueva}`);
  for (const [nueva, antes] of [['1.6', '1.5'], ['0.1.5', '1.5'], ['0.1.6', '0.1.6'], ['0.1', '0.1.6'], ['v0.1.7', '0.1.6'], ['', '0.1.6']]) assert.ok(!sigue(nueva, antes), `${antes} → ${nueva}`);
});
