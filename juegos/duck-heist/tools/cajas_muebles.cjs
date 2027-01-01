// Mide cada mueble tal como se dibuja y escribe su cuerpo en src/game/cajasMuebles.ts: con eso chocan el pollito, los guardias y las balas.
//   NODE_PATH=$(npm root -g) node tools/cajas_muebles.cjs http://127.0.0.1:5199
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const U = process.argv[2] || 'http://127.0.0.1:5199', SALE = path.join(__dirname, '../src/game/cajasMuebles.ts');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(U + '/?auditoria=1', { waitUntil: 'domcontentloaded' });
  const cajas = await p.evaluate(async () => {
    const M = await import('/src/game/sala/muebles.ts'), sale = {};
    for (let k = 0; k < 220; k++) {
      const n = M.variantes(Math.floor(k / 20), k % 20); if (!n) continue; const lleno = new Uint8Array(1024), cada = [];
      for (let v = 0; v < n; v++) { const d = M.mueble(Math.floor(k / 20), k % 20, v).getContext('2d').getImageData(0, 0, 32, 32).data; const uno = new Uint8Array(1024); cada.push(uno); for (let i = 0; i < 1024; i++) if (d[i * 4 + 3] > 200) lleno[i] = uno[i] = 1; }
      // Una fila o columna cuenta si el mueble llega de un lado a otro en casi la mitad: una cereza o un asa no hacen pared.
      const largo = lee => { let a = -1, z = -1; for (let i = 0; i < 32; i++) if (lleno[lee(i)]) { if (a < 0) a = i; z = i; } return a < 0 ? 0 : z - a + 1; };
      const filas = Array.from({ length: 32 }, (_, y) => largo(x => y * 32 + x)), cols = Array.from({ length: 32 }, (_, x) => largo(y => y * 32 + x)), orilla = (l, que) => { const m = Math.max(...l) * que, a = l.findIndex(q => q >= m), z = l.length - 1 - [...l].reverse().findIndex(q => q >= m); return [a, z - a + 1]; };
      // A un montón en punta se le recorta hasta que sus cuatro quintos sean mueble de verdad.
      for (let que = .45; que < .9; que += .05) {
        const [x, w] = orilla(cols, que), [y, h] = orilla(filas, que); sale[k] = [x, y, w, h];
        const cubre = q => { let n = 0; for (let j = y; j < y + h; j++) { let a = -1, z = -1; for (let i = 0; i < 32; i++) if (q[j * 32 + i]) { if (a < 0) a = i; z = i; } if (a >= 0) n += Math.max(0, Math.min(z, x + w - 1) - Math.max(a, x) + 1); } return n / w / h; };
        if (cada.every(q => cubre(q) >= .8)) break;
      }
    }
    return sale;
  });
  await b.close();
  const filas = Object.entries(cajas).reduce((l, [k, q]) => { const t = Math.floor(k / 20); (l[t] ??= []).push(`${k}:[${q}]`); return l; }, []).filter(Boolean);
  fs.writeFileSync(SALE, `// Lo escribe tools/cajas_muebles.cjs midiendo el dibujo de cada mueble: no se edita a mano.\n/** El cuerpo de cada mueble dentro de su baldosa de 32×32: [x, y, ancho, alto]. */\nexport const CAJAS_MUEBLES:Record<number,readonly [number,number,number,number]>={\n${filas.map(f => '  ' + f.join(',') + ',').join('\n')}\n};\n`);
  console.log(Object.keys(cajas).length, 'muebles');
})();
