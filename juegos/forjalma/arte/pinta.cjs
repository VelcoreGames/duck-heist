/* Esculpe las piezas de los personajes (modelos.glsl) y deja su relieve en una carpeta: node pinta.cjs <carpeta>
   Cada pieza sale una sola vez, sin color ni luz: material, relieve y huecos. El juego la gira, la ilumina y le pone color (src/35-relieve.js). Después: python3 empaca.py <carpeta> */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), SALE = process.argv[2], M = .0185, K = 2, FI = 9 * Math.PI / 180;
const PASOS = JSON.parse(fs.readFileSync(path.join(__dirname, 'pasos.json'))), T = [], grad = Math.PI / 180;
/* w×h en unidades; (ox, oy) = dónde cae el origen */
const pon = (n, w, h, ox, oy, u, pit = FI) => T.push({ n, W: w * K, H: h * K, ox: ox * K, oy: oy * K, u: { ORT: K / M, PIT: pit, OX: ox * K, OY: (h - oy) * K, VI: [0, 0, 0], TR: 0, ES: 0, OX2: 1, ...u } });
for (const [v, g] of [['f', 33], ['e', 145]]) {
  const YAW = g * grad, gira = ([x, y, z]) => [Math.cos(YAW) * x - Math.sin(YAW) * z, y, Math.sin(YAW) * x + Math.cos(YAW) * z];
  for (let t = 0; t < 3; t++) { pon(`t${t}${v}`, 64, 88, 32, 98, { PZ: 1, TR: t, YAW }); for (const s of [-1, 1]) pon(`h${t}${v}${s < 0 ? 0 : 1}`, 60, 50, 30, 105, { PZ: 6, TR: t, YAW, OX2: s }); }
  for (let f = 0; f < 16; f++) pon(`c${f}${v}`, 150, 100, 92, 92, { PZ: 2, YAW, VI: [(f & 3) * Math.PI / 2, [0, .5, .95, -.3][f >> 2], 0] });
  pon('p' + v, 50, 30, 25, 98, { PZ: 3, YAW }); for (let e = 0; e < 7; e++) pon(`k${e}${v}`, 54, 48, 30, 119, { PZ: 4, ES: e, YAW });
  for (let t = 0; t < 3; t += 2) PASOS.forEach((P, i) => { const J = {}; [['l', -.10], ['c', .10]].forEach(([n, z], j) => [['A', 0], ['K', 1], ['F', 2]].forEach(([k, q]) => { const c = P[n][q]; J[k + j] = gira([c[0] * M * (q ? .9 : .92), Math.max(.085, -c[1] * M - (q === 2 ? .005 : 0)), q === 1 ? z * 1.1 : z]); })); pon(`l${t}${v}${i}`, 112, 68, 56, 62, { PZ: 5, TR: t, YAW, ...J }); });
}
for (let t = 0; t < 3; t++) { pon('a' + t, 30, 14, 7, 7, { PZ: 7, TR: t, YAW: 0 }, 0); pon('b' + t, 30, 16, 8, 8, { PZ: 8, TR: t, YAW: 0 }, 0); pon('m' + t, 14, 14, 7, 7, { PZ: 9, TR: t, YAW: 0 }, 0); }
for (let e = 0; e < 2; e++) for (let f = 0; f < 4; f++) pon(`s${e}${f}`, 92, 124, 46, 119, { PZ: 10, ES: e, YAW: 20 * grad, VI: [f * Math.PI / 2, 0, 0], ORT: K / M / 1.95 });
(async () => {
  fs.mkdirSync(SALE, { recursive: true }); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), solo = process.env.SOLO && new RegExp(process.env.SOLO), L = T.filter(c => !solo || solo.test(c.n)), t0 = Date.now(), N = 3;
  await Promise.all(Array.from({ length: N }, async (_, n) => {
    const p = await b.newPage(), e = await p.evaluate(src => {
      const g = window.g = document.createElement('canvas').getContext('webgl2'), P = window.P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2*4-1,gl_VertexID/2*4-1);gl_Position=vec4(p,0,1);}'], [g.FRAGMENT_SHADER, src]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) return g.getShaderInfoLog(o).slice(0, 1500); g.attachShader(P, o); } g.linkProgram(P); g.useProgram(P);
      window.pinta = c => { const F = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, F); const at = [0, 1].map(i => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, c.W, c.H); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0); return g.COLOR_ATTACHMENT0 + i; }); g.drawBuffers(at); g.viewport(0, 0, c.W, c.H); for (const [n, v] of Object.entries(c.u)) { const l = g.getUniformLocation(P, n); if (['PZ', 'TR', 'ES'].includes(n)) g.uniform1i(l, v); else if (Array.isArray(v)) g.uniform3f(l, ...v); else g.uniform1f(l, v); } g.drawArrays(g.TRIANGLES, 0, 3); const o = at.map(a => { g.readBuffer(a); const d = new Uint8Array(c.W * c.H * 4); g.readPixels(0, 0, c.W, c.H, g.RGBA, g.UNSIGNED_BYTE, d); let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192)); return btoa(s); }); g.deleteFramebuffer(F); return o; };
    }, fs.readFileSync(path.join(__dirname, 'modelos.glsl'), 'utf8')); if (e) { console.log(e); process.exit(1); }
    for (let i = n; i < L.length; i += N) fs.writeFileSync(path.join(SALE, L[i].n + '.raw'), Buffer.concat((await p.evaluate(c => pinta(c), L[i])).map(x => Buffer.from(x, 'base64'))));
  })); fs.writeFileSync(path.join(SALE, 'lista.json'), JSON.stringify(T.map(({ n, W, H, ox, oy }) => [n, W, H, ox, oy]))); console.log(L.length, 'piezas', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); await b.close();
})();
