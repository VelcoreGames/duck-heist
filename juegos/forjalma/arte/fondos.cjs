/* Esculpe los fondos de duelo (fondos.glsl, fondos.json): node fondos.cjs <carpeta> [zona...]   Después: python3 fondos.py <carpeta> */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), vm = require('vm'), [, , SALE, ...Z] = process.argv, C = JSON.parse(fs.readFileSync(path.join(__dirname, 'fondos.json'))), W = 800;
/* los colores de cada zona salen del propio juego */
{ const s = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), a = s('01-core.js'), b = s('08-tiles.js'), i = b.indexOf('const PAL = {'), j = b.indexOf('\n', b.indexOf('for (const z in PAL)')), q = a.match(/^const (clamp|lerp|rgb|hex|mix|_rgb).*$/gm).join('\n'), x = { Math, Map }; try { vm.runInNewContext(q + '\n' + b.slice(i, j) + '\nglobalThis.R = JSON.stringify(PAL);', x); } catch (e) { console.log(e.message, q.slice(0, 600)); process.exit(1); } fs.mkdirSync(SALE, { recursive: true }); fs.writeFileSync(path.join(SALE, 'colores.json'), x.R); }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(), src = fs.readFileSync(path.join(__dirname, 'fondos.glsl'), 'utf8');
  for (const z of Z.length ? Z : Object.keys(C)) {
    const c = C[z], H = c.h || 308, t0 = Date.now(), r = await p.evaluate(async ([src, c, W, H]) => {
      const g = document.createElement('canvas').getContext('webgl2'), P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2*4-1,gl_VertexID/2*4-1);gl_Position=vec4(p,0,1);}'], [g.FRAGMENT_SHADER, src.replace('#version 300 es\n', '#version 300 es\n#define ESC ' + c.e + '\n')]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) return [g.getShaderInfoLog(o).slice(0, 900)]; g.attachShader(P, o); } g.linkProgram(P); g.useProgram(P);
      g.bindFramebuffer(g.FRAMEBUFFER, g.createFramebuffer()); const at = [0, 1, 2].map(i => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, W, H); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0); return g.COLOR_ATTACHMENT0 + i; }); g.drawBuffers(at); g.viewport(0, 0, W, H);
      const u = (n, v) => g.uniform3f(g.getUniformLocation(P, n), ...v), l = Math.hypot(...c.LM); g.uniform2f(g.getUniformLocation(P, 'R_'), W, H); u('L1', c.L1); u('L2', c.L2); u('LM', c.LM.map(v => v / l)); u('K', c.K); u('LW', [...(c.LW || [.25, .25]), c.amb]);
      g.enable(g.SCISSOR_TEST); for (let y = 0; y < H; y += 44) { g.scissor(0, y, W, 44); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); await new Promise(r => setTimeout(r)); }
      return [0, ...at.map(a => { g.readBuffer(a); const d = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, d); let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192)); return btoa(s); })];
    }, [src, c, W, H]); if (r[0]) { console.log(z, r[0]); continue; }
    fs.writeFileSync(path.join(SALE, z + '.raw'), Buffer.concat(r.slice(1).map(x => Buffer.from(x, 'base64')))); console.log(z, ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  } await b.close();
})();
