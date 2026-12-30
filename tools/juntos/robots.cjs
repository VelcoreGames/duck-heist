// Equipo de robots que juega el Atraco. uso: node tools/juntos/robots.cjs <cuantos> <segundos> '{"modo":"todo",...}' [extra] [V]
const fs = require('fs'), { equipo, espera, mira } = require('./equipo.cjs'); const [, , N = '2', SEG = '50', OP = '{}', EXTRA = '', V = '3', DESDE = ''] = process.argv, S = process.env.CAPTURAS || require('os').tmpdir();
(async () => {
  const q = await equipo(+N, { extra: EXTRA, chico: true, entran: false }); const op = JSON.parse(OP);
  for (const p of q.ps) { if (+V > 1) await p.addInitScript(fs.readFileSync(__dirname + '/veloz.js', 'utf8').replace('__V__', V)); }
  await q.ps[0].reload(); await q.ps[0].locator('.vg-account-primary').click(); await q.ps[0].waitForSelector('.jt-sala'); for (let i = 1; i < +N; i++) await q.entra(i);
  await espera(600); await q.empieza(); await espera(700);
  if (DESDE) { await espera(1500); await q.ps[0].evaluate(d => { const P = window.juntos.partida, e = window.juntos.engine; e.floorIntroTimer = 0; e.state = 'PLAYING'; e.map.floorIndex = d - 1; e.contents.get(e.currentKey).stairs = { x: 300, y: 100, unlocked: true, glow: 1 }; P.avisa('va', P.n + 1, 'escalera', '', '', 0); P.vamos('escalera', '', '', 0); }, +DESDE - 1); await espera(1500); } for (const p of q.ps) { await p.addScriptTag({ content: fs.readFileSync(__dirname + '/piloto.js', 'utf8') }); await p.evaluate(([c, o]) => window.piloto(c, o), [p.cel, op]); }
  const t0 = Date.now(); let dicho = '', mal = new Map(), alertas = [], ultimo = Date.now(), clave = '';
  while (Date.now() - t0 < +SEG * 1000) {
    await espera(400); const m = await Promise.all(q.ps.map(mira)), a = m[0], linea = `${a.fase} ${a.fuga ? 'FUGA' : 'piso ' + (a.piso + 1)} ${a.k} ${a.tipo} n${a.n}`; const seg = ((Date.now() - t0) / 1000).toFixed(0);
    if (linea !== dicho) { dicho = linea; console.log(seg.padStart(4), linea, '|', m.map(z => z.hp).join('/'), '| alerta', a.alerta, 'llaves', m.map(z => z.llaves).join('/'), '| ' + a.gente); }
    const ya = JSON.stringify([a.k, a.n, a.g.map(g => g[4])]); if (ya !== clave) { clave = ya; ultimo = Date.now(); }
    for (let i = 1; i < m.length; i++) { const b = m[i], dif = []; if (b.k !== a.k || b.n !== a.n) dif.push(`sala ${b.k} n${b.n} ${b.estado}/${a.estado}`); else if (a.estado === 'PLAYING' && b.estado === 'PLAYING') { if (b.limpia !== a.limpia) dif.push('limpia'); const x = a.g.map(g => g[0]).sort().join(), y = b.g.map(g => g[0]).sort().join(); if (x !== y) dif.push(`guardias ${x} / ${y}`); if (Math.abs(a.alerta - b.alerta) > 8) dif.push(`alerta ${b.alerta}/${a.alerta}`); if (a.llaves !== b.llaves) dif.push(`llaves ${b.llaves}/${a.llaves}`); } if (b.fase !== a.fase) dif.push('fase ' + b.fase);
      const v = mal.get(i) ?? { desde: 0, dicho: false }; if (dif.length) { if (!v.desde) v.desde = Date.now(); if (Date.now() - v.desde > 2500 && !v.dicho) { v.dicho = true; alertas.push(`${seg}s j${i}: ${dif.join('; ')}`); console.log('  DISTINTO', alertas.at(-1)); } } else { if (v.dicho) console.log('  ya igual j' + i); v.desde = 0; v.dicho = false; } mal.set(i, v); }
    if (Date.now() - ultimo > 9000) { ultimo = Date.now(); console.log('  QUIETO', JSON.stringify(m.map(({ g, ...z }) => ({ ...z, g: g.length }))), JSON.stringify(await Promise.all(q.ps.map(p => p.evaluate(() => window.vaPiloto))))); await Promise.all(q.ps.map((p, i) => p.screenshot({ path: `${S}/quieto${process.env.N || ''}${i}.png` }))); }
    if (a.fase === 'fin') { await espera(1200); break; }
  }
  await Promise.all(q.ps.map((p, i) => p.screenshot({ path: `${S}/robots-${process.env.N || ''}${i}.png` }))); for (const p of q.ps) console.log(JSON.stringify(await p.evaluate(() => window.juntos.partida.estado().gente.map(g => [g.nombre, g.cuentas]))));
  console.log('distintos', alertas.length, '| errores', q.mal.length, [...new Set(q.mal)].slice(0, 8).join('\n')); await q.cierra(); })().catch(e => { console.log(e); process.exit(1); });
