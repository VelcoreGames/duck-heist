/* Saca del juego lo que enseña la portada de velcoregames.com: las armas, el yunque, el nombre, el cartel y la constante FORJA de sitio/codigo/forjalma.js.
   NODE_PATH=$(npm root -g) node juegos/forjalma/herramientas/portada.js   Si cambian los dibujos, sube V aquí: el CDN guarda los anteriores. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const V = 'v4', LADO = 88, ICONO = 48, src = path.join(__dirname, '../src'), SITIO = path.join(__dirname, '../../../sitio');
const EN = { espada: 'sword', katana: 'katana', dagas: 'daggers', guadana: 'scythe', hacha: 'axe', mazo: 'hammer', mandoble: 'greatsword', guanteletes: 'gauntlets', lanza: 'spear', escudo: 'shield', arco: 'bow', baston: 'staff', forja: 'Forge', fuego: 'Fire', agua: 'Water', natura: 'Nature', rayo: 'Bolt', hielo: 'Ice', tierra: 'Earth', viento: 'Wind', luz: 'Light', sombra: 'Shadow' };
const modulos = fs.readdirSync(src).filter(f => f.endsWith('.js') && !f.startsWith('99')).sort().map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
exports.genera = async nav => {
  const YUNQUE = `const ritualAnvil = () => Tiles.hd('ritual', 64, 34, c => { const R = new RasterF(64, 34); R.grp(32, 33, 90, 1); R.strip(0, 6, 0, 17, 17, (u, d) => u > 4 ? '#7c5868' : d < -8 ? '#5c3c50' : '#442c40'); R.strip(6, 14, 0, u => 10 - (u - 6) * .3, u => 10 - (u - 6) * .3, (u, d) => d < -4 ? '#8c6878' : '#58384c'); R.strip(14, 24, 0, u => 15 + (u - 14) * .7, 17, (u, d) => u > 22 ? '#ffe0b0' : u > 20 ? '#c890a0' : d < -6 ? '#9c7488' : '#684458'); R.poly([[23.6, -20], [19, -30], [15, -16]], '#c890a0'); R.strip(9, 11, 0, 3, 3, '#ffb040'); R.outline('#1c0c18'); c.drawImage(R.canvas(), 0, 0); });`;
  const p = await nav.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); await p.setContent('<body></body>');
  await p.addScriptTag({ content: `window.portada = (() => { const ICO_IMG = '';
${modulos}
${YUNQUE}
    return (L, I, EN) => { const d = {}, hoja = (w, h, f) => { const c = mk(w, h); f(c.getContext('2d')); return c.toDataURL('image/png').split(',')[1]; };
      /* Una hoja por elemento: 12 familias a lo ancho; a lo alto, cada etapa con el ojo abierto y cerrado, y al final los iconos */
      for (const t of TYPE_IDS) d[t] = hoja(L * 12, L * 6 + I, x => FAM_IDS.forEach((f, i) => { for (let e = 0; e < 6; e++) x.drawImage(weaponSprite({ f, t: [t], st: e >> 1 }, L, !!(e & 1)), i * L, e * L); x.drawImage(weaponSprite({ f, t: [t], st: 1 }, I), i * I, L * 6); }));
      const nombre = k => bigText('FORJALMA', k, ['#ffffff', '#fff4c0', '#ffd860', '#f8a030', '#e06028', '#b83830']), y = ritualAnvil(), n = nombre(5);
      d.yunque = hoja(y.width, y.height, x => x.drawImage(y, 0, 0)); d.nombre = hoja(n.width, n.height, x => x.drawImage(n, 0, 0));
      d.cartel = hoja(110, 160, x => { forgeSky(x, 110, 160, 118); const s = weaponSprite({ f: 'mandoble', t: ['fuego'], st: 2 }, 88); for (let i = 0; i < 9; i++) { const a = i * .698 + .2; x.globalAlpha = .1; x.fillStyle = i & 1 ? '#f5792a' : '#ffc23c'; for (const q of [60, 110, 260]) { x.beginPath(); x.moveTo(55, 74); x.lineTo(55 + Math.cos(a) * q, 74 + Math.sin(a) * q); x.lineTo(55 + Math.cos(a + .32) * q, 74 + Math.sin(a + .32) * q); x.fill(); } } x.globalAlpha = 1; x.drawImage(s, 11, 30); const l = nombre(2); x.drawImage(l, Math.round((110 - l.width) / 2), 8); });
      return { d, datos: { lado: L, icono: I, niveles: [1, ...EVO_LV], elementos: TYPE_IDS.map(id => ({ id, es: TYPES[id].n, en: EN[id], r: TYPES[id].r })), familias: FAM_IDS.map(id => ({ id, es: FAM[id].n, en: EN[id], st: FAM[id].st })) } }; }; })();` });
  const r = await p.evaluate(a => window.portada(...a), [LADO, ICONO, EN]); await p.close(); if (err.length) throw Error(err[0]); return { ...r, datos: { v: V, ...r.datos } };
};
if (require.main === module) (async () => {
  const nav = await chromium.launch(), { d, datos } = await exports.genera(nav); await nav.close();
  for (const [n, b] of Object.entries(d)) { const f = path.join(SITIO, 'media', `forj-${n}-${V}.webp`); execFileSync('python3', ['-c', 'import sys,io;from PIL import Image;i=Image.open(io.BytesIO(sys.stdin.buffer.read()));i=i.resize((i.width*6,i.height*6),0).convert("RGB") if sys.argv[2]=="cartel" else i;i.save(sys.argv[1],lossless=True,quality=100,method=6)', f, n], { input: Buffer.from(b, 'base64') }); console.log(path.basename(f), (fs.statSync(f).size / 1024).toFixed(1) + ' KB'); }
  const pag = path.join(SITIO, 'codigo/forjalma.js'), h = fs.readFileSync(pag, 'utf8'), marca = /\/\* FORJA:inicio \*\/[\s\S]*?\/\* FORJA:fin \*\//; if (!marca.test(h)) return console.log('La página no tiene las marcas FORJA:inicio y FORJA:fin');
  fs.writeFileSync(pag, h.replace(marca, () => `/* FORJA:inicio */ const FORJA = ${JSON.stringify(datos)}; /* FORJA:fin */`));
})();
