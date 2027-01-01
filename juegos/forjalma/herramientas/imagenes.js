/* Hace los iconos y la imagen que sale al compartir el enlace, con el arte del propio juego.
   node juegos/forjalma/construir.js && NODE_PATH=$(npm root -g) node juegos/forjalma/herramientas/imagenes.js */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), src = path.join(__dirname, '../src'), sale = path.join(__dirname, '../publico');
const V = 'v2', VE = 'v3', modulos = fs.readdirSync(src).filter(f => f.endsWith('.js') && !f.startsWith('99')).sort().map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
  await p.setContent('<body></body>');
  /* n: tamaño final; lado: cuadros de pixel art por lado; redondo: esquinas */
  await p.addScriptTag({ content: `window.icono = (() => { const ICO_IMG = '';
${modulos}
    window.piezas = { weaponSprite, bigText };
    return (n, redondo, arma) => { const L = 64, a = mk(L, L), c = a.getContext('2d'), tonos = ['#3c1840', '#6c2448', '#a83c40', '#e06838', '#f8a850'];
      for (let y = 0; y < L; y++) { const t = y / L * (tonos.length - 1), i = Math.floor(t), f = t - i; for (let x = 0; x < L; x++) { c.fillStyle = tonos[Math.min(tonos.length - 1, i + (f > ([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(x & 3) + (y & 3) * 4] + .5) / 16 ? 1 : 0))]; c.fillRect(x, y, 1, 1); } }
      const s = weaponSprite({ f: 'espada', t: ['fuego'], st: 2 }, arma); c.drawImage(s, (L - arma) / 2, (L - arma) / 2);
      const o = document.createElement('canvas'); o.width = o.height = n; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; if (redondo) { x.beginPath(); x.roundRect(0, 0, n, n, n * .2); x.clip(); } x.drawImage(a, 0, 0, n, n); return o.toDataURL('image/png'); }; })();` });
  /* con --iconos rehace también los iconos; quien ya instaló el juego conserva los suyos */
  if (process.argv.includes('--iconos')) for (const [nombre, n, redondo, arma] of [['192', 192, true, 60], ['512', 512, true, 60], ['completo-512', 512, false, 46], ['iphone', 192, false, 56]])
    fs.writeFileSync(path.join(sale, `icono-${V}-${nombre}.png`), Buffer.from((await p.evaluate(a => window.icono(...a), [n, redondo, arma])).split(',')[1], 'base64'));
  /* con --app hace los de la app de Android: icono, sus dos capas y la portada con que abre */
  if (process.argv.includes('--app')) {
    const res = path.join(__dirname, '../android/app/src/main/res'), pon = (f, d) => { fs.mkdirSync(path.dirname(path.join(res, f)), { recursive: true }); fs.writeFileSync(path.join(res, f), Buffer.from(d.split(',')[1], 'base64')); };
    const capas = await p.evaluate(() => { const { weaponSprite, bigText } = window.piezas, lienzo = (n, h = n) => { const o = document.createElement('canvas'); o.width = n; o.height = h; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; return [o, x]; }, s = q => weaponSprite({ f: 'espada', t: ['fuego'], st: 2 }, q);
      const T = ['#3c1840', '#6c2448', '#a83c40', '#e06838', '#f8a850'], B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], fondo = (x, L, k) => { for (let y = 0; y < L; y++) { const t = y / L * 4, i = Math.floor(t); for (let u = 0; u < L; u++) { x.fillStyle = T[Math.min(4, i + (t - i > (B[(u & 3) + (y & 3) * 4] + .5) / 16 ? 1 : 0))]; x.fillRect(u * k, y * k, k, k); } } };
      const [f, fx] = lienzo(432); fondo(fx, 54, 8); const [d, dx] = lienzo(432); dx.drawImage(s(36), 72, 72, 288, 288);
      const [i, ix] = lienzo(192); ix.beginPath(); ix.roundRect(0, 0, 192, 192, 38); ix.clip(); fondo(ix, 48, 4); ix.drawImage(s(40), 16, 16, 160, 160);
      const [o, ox] = lienzo(640), n = bigText('FORJALMA', 4, ['#ffffff', '#fff4c0', '#ffd860', '#f8a030', '#e06028', '#b83830']), e = n.hd ? 1 : 2, w = Math.min(560, n.width * e * (n.width * e * 2 <= 560 ? 2 : 1)); ox.drawImage(s(64), 128, 40, 384, 384); ox.drawImage(n, Math.round(320 - w / 2), 450, w, Math.round(w * n.height / n.width));
      return [f, d, i, o].map(c => c.toDataURL('image/png')); });
    pon('drawable-xxxhdpi/icono_fondo.png', capas[0]); pon('drawable-xxxhdpi/icono_frente.png', capas[1]); pon('mipmap-xxxhdpi/icono.png', capas[2]); pon('drawable-xxxhdpi/portada.png', capas[3]); await b.close(); return;
  }
  const q = await b.newPage({ viewport: { width: 1200, height: 630 } }); await q.goto('file://' + path.join(__dirname, '../../../dist/forjalma/index.html') + '#prueba');
  await q.addStyleTag({ content: 'body{display:block!important;padding:0!important}#marca,#mute,#teclas{display:none!important}#stage{width:1200px;height:630px;border-radius:0!important;box-shadow:none!important}#game{width:1200px!important;height:630px!important;object-fit:cover}' });
  await q.waitForFunction(() => window.AF && AF.top?.constructor.name === 'TitleScene'); await q.evaluate(() => { AF.top.limpia = 1; AF.top.list.draw = () => { }; }); await q.waitForTimeout(1500);
  await q.screenshot({ path: path.join(sale, `enlace-${VE}.jpg`), type: 'jpeg', quality: 88 }); await b.close();
})();
