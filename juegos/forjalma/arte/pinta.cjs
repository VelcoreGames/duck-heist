/* Esculpe las piezas de los personajes (modelos.glsl) y deja su relieve en una carpeta: node pinta.cjs <carpeta>
   Cada pieza sale una sola vez, sin color ni luz: material, relieve y huecos. El juego la gira, la ilumina y le pone color (src/35-relieve.js). Después: python3 empaca.py <carpeta> */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), SALE = process.argv[2], M = .0185, K = 2, FI = 9 * Math.PI / 180;
const PASOS = JSON.parse(fs.readFileSync(path.join(__dirname, 'pasos.json'))), T = [], grad = Math.PI / 180;
/* w×h en unidades; (ox, oy) = dónde cae el origen */
const pon = (n, w, h, ox, oy, u, pit = FI) => T.push({ n, W: w * K, H: h * K, ox: ox * K, oy: oy * K, u: { ORT: K / M, PIT: pit, OX: ox * K, OY: (h - oy) * K, VI: [0, 0, 0], TR: 0, ES: 0, OX2: 1, ...u } });
for (const [v, g] of [['f', 33], ['e', 145]]) {
  const YAW = g * grad, gira = ([x, y, z]) => [Math.cos(YAW) * x - Math.sin(YAW) * z, y, Math.sin(YAW) * x + Math.cos(YAW) * z];
  for (const t of [0, 1, 2, 4, 5, 6]) { pon(`t${t}${v}`, t === 6 ? 84 : 64, t === 6 ? 98 : 88, t === 6 ? 42 : 32, 98, { PZ: 1, TR: t, YAW }); for (const s of [-1, 1]) pon(`h${t}${v}${s < 0 ? 0 : 1}`, 60, 50, 30, 105, { PZ: 6, TR: t, YAW, OX2: s }); }
  for (let f = 0; f < 16; f++) pon(`c${f}${v}`, 150, 100, 92, 92, { PZ: 2, YAW, VI: [(f & 3) * Math.PI / 2, [0, .5, .95, -.3][f >> 2], 0] });
  pon('p' + v, 50, 30, 25, 98, { PZ: 3, YAW }); for (let e = 0; e < 13; e++) pon(`k${e}${v}`, 54, 48, 30, 119, { PZ: 4, ES: e, YAW });
  for (let t = 0; t < 3; t += 2) PASOS.forEach((P, i) => { const J = {}; [['l', -.10], ['c', .10]].forEach(([n, z], j) => [['A', 0], ['K', 1], ['F', 2]].forEach(([k, q]) => { const c = P[n][q]; J[k + j] = gira([c[0] * M * (q ? .9 : .92), Math.max(.085, -c[1] * M - (q === 2 ? .005 : 0)), q === 1 ? z * 1.1 : z]); })); pon(`l${t}${v}${i}`, 112, 68, 56, 62, { PZ: 5, TR: t, YAW, ...J }); });
}
for (const t of [0, 1, 2, 4, 5, 6]) { pon('a' + t, 30, 16, 8, 8, { PZ: 7, TR: t, YAW: 0 }, 0); pon('b' + t, 31, 18, 9, 9, { PZ: 8, TR: t, YAW: 0 }, 0); ['d', 'p', 's'].forEach((v, e) => pon('m' + v + t, 18, 18, 9, 9, { PZ: 13, ES: e, TR: t, YAW: 0 }, 0)); }
for (let e = 0; e < 4; e++) for (let f = 0; f < 4; f++) pon(`s${e}${f}`, e > 1 ? 116 : 92, e > 1 ? 134 : 124, e > 1 ? 58 : 46, e > 1 ? 129 : 119, { PZ: 10, ES: e, YAW: 20 * grad, VI: [f * Math.PI / 2, 0, 0], ORT: K / M / 1.95 });
/* gente del mapa: de frente (d), de lado (l) y de espaldas (u); quieta y dos pasos. Traje 3 = sin armas */
for (const [v, g] of [['d', 0], ['l', -90], ['u', 180]]) for (let t = 0; t < 7; t++) {
  const YAW = g * grad, W = { ORT: 50, YAW, PIT: 16 * grad }, m = .5 * K; if (t < 1) for (let e = 0; e < 13; e++) pon(`q${e}${v}`, 52, 40, 26, 66, { PZ: 12, ES: e, ...W, OX: 52, OY: (40 - 66) * 2 }, W.PIT);
  for (let f = 0; f < 3; f++) { const s = f === 1 ? 1 : f === 2 ? -1 : 0, nor = (a, d, L) => { const n = Math.hypot(...d); return a.map((x, i) => x + d[i] / n * L); }, J = {}; [-1, 1].forEach((q, j) => { const a = s * q, c = Math.max(0, a); J['A' + j] = [q * .10, .93, 0]; J['F' + j] = [q * .125, .085 + (s && a < 0 ? .10 : 0), .30 * a]; J['K' + j] = [q * .125, .50 + (s && a < 0 ? .05 : 0), .10 + .17 * a + (a < 0 ? .10 : 0)]; J['E' + j] = nor([q * .235, 1.40, 0], [q * .42, -.9, -.10 - .40 * a], .315); J['P' + j] = nor(J['E' + j], [q * .10, -.80, .42 - .30 * a], .305); });
    pon(`g${t}${v}${f}`, 56, 60, 28, 56, { PZ: 11, TR: t === 3 ? 2 : t, ES: t === 3 ? 0 : 1, ...W, OX: 56, OY: (60 - 56) * 2, ...J, VI: [s * 1.5, v === 'l' ? (s ? 0 : -.1) : s ? .35 : .05, 0] }, W.PIT); }
}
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
