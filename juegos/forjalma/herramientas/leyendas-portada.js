/* Dibuja las doce armas legendarias en una sola tira para velcoregames.com/juegos/forjalma/ (sitio/media/forj-leyendas-vN.webp), en el orden de LEY.
   node juegos/forjalma/construir.js && NODE_PATH=$(npm root -g) node juegos/forjalma/herramientas/leyendas-portada.js
   Si cambian los dibujos, sube la versión aquí y en sitio/estilo/forjalma.css: el CDN guarda la anterior. */
const { open } = require('../pruebas/navegador.js'), { setup } = require('../pruebas/partida.js'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const { b, p } = await open('pc'); await setup(p);
  const r = await p.evaluate(() => { const A = AF, L = 128, c = document.createElement('canvas'); c.width = L * A.LEY_IDS.length; c.height = L; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; A.LEY_IDS.forEach((k, i) => x.drawImage(A.weaponSprite(A.mkWeapon('', '', 90, { ley: k }), 64), i * L, 0, L, L)); return [c.toDataURL().split(',')[1], A.LEY_IDS.join(), A.weaponSprite(A.mkWeapon('', '', 90, { ley: 'mjolnir' }), 64).width]; });
  execFileSync('python3', ['-c', 'import sys,io,base64;from PIL import Image;Image.open(io.BytesIO(base64.b64decode(sys.stdin.read()))).save(sys.argv[1],lossless=True,quality=100,method=6)', path.join(__dirname, '../../../sitio/media/forj-leyendas-v1.webp')], { input: r[0] }); console.log(r[1], r[2]); await b.close();
})();
