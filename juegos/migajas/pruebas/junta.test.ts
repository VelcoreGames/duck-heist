// Dos aparatos con la misma cuenta: nada se pierde y gana lo más nuevo.
import assert from 'node:assert/strict';
import test from 'node:test';
const cajones = new Map<string, string>();
Object.assign(globalThis, { localStorage: { getItem: (k: string) => cajones.get(k) ?? null, setItem: (k: string, v: string) => void cajones.set(k, v), removeItem: (k: string) => void cajones.delete(k) } });
const caja = await import('../src/nube/caja.ts'), { revisaPanadero } = await import('../src/nube/junta.ts');
const aparato = (d: Map<string, string>) => { cajones.clear(); for (const [k, v] of d) cajones.set(k, v); }, copia = () => new Map(cajones);

test('lo del celular aparece en la computadora, y lo borrado se borra en los dos', async () => {
  cajones.clear(); const p = caja.creaPanadero('Lola', { piel: 1, pelo: 2, ropa: 3 }), id = caja.creaMapa('La costa', 5), cel = copia(), nube = await caja.empacaTodo(null); caja.yaJuntos('u', nube);
  aparato(new Map()); assert.equal(await caja.trae(nube, 'u'), true); assert.equal(caja.panaderos()[0].nombre, 'Lola'); assert.equal(caja.mapas()[0].nombre, 'La costa'); assert.deepEqual(caja.leeMapa(id)!.islas.naufragio, JSON.parse(cel.get(`mg_mapa_${id}`) ?? '{}').islas.naufragio);
  await new Promise(r => setTimeout(r, 5)); caja.borraMapa(id); const sin = await caja.empacaTodo(nube); aparato(cel); await caja.trae(sin, 'u'); assert.equal(caja.mapas().length, 0); assert.equal(caja.leeMapa(id), null); assert.equal(caja.panaderos()[0].id, p.id);
});
test('un mapa que avanzó en los dos lados sin internet se queda en los dos: uno como copia', async () => {
  cajones.clear(); const id = caja.creaMapa('Mi isla', 9), nube = await caja.empacaTodo(null); caja.yaJuntos('u', nube); const base = copia();
  const g = caja.leeMapa(id)!; caja.ponMapa({ ...g, t: 500, cuando: g.cuando + 50 }); const a = copia(); aparato(base); caja.ponMapa({ ...g, t: 900, cuando: g.cuando + 90 }); const deB = await caja.empacaTodo(nube); aparato(a);
  await caja.trae(deB, 'u'); const l = caja.mapas(); assert.equal(l.length, 2); assert.equal(caja.leeMapa(id)!.t, 900); const c = l.find(x => x.id !== id)!; assert.match(c.nombre, /copia/); assert.equal(caja.leeMapa(c.id)!.t, 500);
});
test('el mapa que se está jugando no se cambia por debajo', async () => { cajones.clear(); const id = caja.creaMapa('Mi isla', 9), g = caja.leeMapa(id)!; const base = copia(); caja.ponMapa({ ...g, t: 700, cuando: g.cuando + 70 }); const d = await caja.empacaTodo(null); aparato(base); caja.usando(id); await caja.trae(d, 'u'); assert.equal(caja.leeMapa(id)!.t, 0); caja.usando(''); await caja.trae(d, 'u'); assert.equal(caja.leeMapa(id)!.t, 700); });
test('un panadero que llega de fuera se revisa', () => { assert.equal(revisaPanadero({ id: 'x' }), null); const p = revisaPanadero({ id: 'abcde', nombre: '<b>Pepe</b> largo largo', bolsa: { madera: 1e9, pan: -3, oro: 5 }, niv: { pico: 9 }, vida: NaN })!; assert.equal(p.nombre, 'bPepeb largo l'); assert.deepEqual(p.bolsa, { madera: 99999 }); assert.equal(p.niv.pico, 3); assert.equal(p.vida, 100); });
