// La sucursal con amigos, en navegadores de verdad. Lo usa prueba.cjs:
//   sucursales sucfin sucvuelve suctarde. "sucursales" acepta N=2..4
module.exports = ({ equipo, espera, ok, hasta, ev, foto, cae, junto, sinMenu, EXTRA, U }) => {
  const los = (q, f, a) => Promise.all(q.ps.map(p => ev(p, f, a))), T = {};
  /** Lo que importa de la sala, visto en cada aparato. */
  const ve = p => ev(p, () => { const j = window.juntos, e = j.engine, P = j.partida, c = e.contents?.get(e.currentKey), r = e.map?.rooms.get(e.currentKey); if (!c || !r) return { fase: P.fase, estado: e.state };
    return { fase: P.fase, estado: e.state, lugar: e.run.lugar ?? 'banco', piso: e.map.floorIndex, k: e.currentKey, tipo: r.type, limpia: r.cleared, n: P.n, quietos: P.quietos, va: e.transition.active, mapa: [...e.map.rooms].map(([k, r]) => [k, r.type, r.template ?? '', r.doors.join('')].join()).join('|'), plano: r.layout.map(f => f.join()).join('/'), hp: e.player.hp, objetos: e.player.items.length, armas: e.player.weapons.filter(Boolean).length,
      jefe: (g => g && { tipo: g.bossType, hp: Math.round(g.hp), fase: g.bossPhase })(c.enemies.find(g => g.isBoss)), pan: !!c.pan, fuga: !!e.fuga, fuera: !!e.fuga?.fuera }; });
  const todos = q => Promise.all(q.ps.map(ve)), cuando = async (q, f, ms = 9000) => { let l; const si = await hasta(async () => { l = await todos(q); return f(l); }, ms); l.mal = !si; return l; };
  const iguales = (l, ...k) => l.every(z => k.every(c => JSON.stringify(z[c]) === JSON.stringify(l[0][c]))), breve = l => l.map(z => [z.lugar, z.piso, z.k, z.estado, z.fase, z.n, z.quietos ? 'quietos' : '']), listos = z => z.fase === 'juega' && z.estado === 'PLAYING' && !z.quietos && !z.va;
  const aguanta = q => los(q, () => { clearInterval(window.__vive); window.__vive = setInterval(() => { const p = window.juntos.engine.player; p.maxHp = p.hp = 900; }, 30); });
  const entran = async q => { await q.ps[0].locator('[data-id=modo-sucursal]').click(); await q.empieza(); return cuando(q, l => l.every(listos), 14000); };
  const va = async (q, k, d = 'N') => { await ev(q.ps[0], ([k, d]) => { const P = window.juntos.partida; P.avisa('va', P.n + 1, 'puerta', d, k, 0); P.vamos('puerta', d, k, 0); }, [k, d]); return cuando(q, l => l.every(z => z.k === k && listos(z)), 14000); };
  const vacia = q => ev(q.ps[0], () => { const e = window.juntos.engine; e.contents.get(e.currentKey).enemies = []; });
  const alPiso = async (q, piso) => { await ev(q.ps[0], d => { const P = window.juntos.partida, e = window.juntos.engine; e.map.floorIndex = d - 1; e.contents.get(e.currentKey).stairs = { x: 300, y: 100, unlocked: true, glow: 1 }; P.avisa('va', P.n + 1, 'escalera', '', '', 0); P.vamos('escalera', '', '', 0); }, piso); return cuando(q, l => l.every(z => z.piso === piso && listos(z)), 16000); };
  const usa = async p => { if (!p.cel) { await p.keyboard.down('e'); await espera(90); await p.keyboard.up('e'); return; } const b = await p.locator('.pt-usar').first().boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
  const final = q => Promise.all(q.ps.map(p => p.textContent('.jt-final').catch(() => '')));

  T.sucursales = async () => { // Escogerla, que los demás lo vean y que empiecen en la misma.
    const q = await equipo(+process.env.N || 2, { extra: EXTRA }), [a, b] = q.ps; await a.locator('[data-id=modo-sucursal]').click(); ok('el invitado ve que van a la sucursal', await hasta(async () => /La sucursal.*Atraco corto/.test(await b.textContent('.jt-arranca')), 3000), await b.textContent('.jt-arranca')); await espera(300); await foto(a, 'sala-pc'); await foto(b, 'sala-cel');
    let l = await entran(q); ok('empiezan en el primer piso', !l.mal && l.every(z => z.lugar === 'sucursal' && z.piso === 20), breve(l)); ok('en la misma sucursal', iguales(l, 'mapa', 'plano')); await foto(a, 'empieza-pc'); await foto(b, 'empieza-cel');
    l = await alPiso(q, 21); ok('bajan juntos al segundo', !l.mal && iguales(l, 'mapa', 'plano') && l[0].piso === 21, breve(l));
    for (const p of q.ps) await cae(p); ok('si caen todos dice en qué piso', await hasta(async () => (await final(q)).every(t => /piso 2, oficinas/i.test(t)), 9000), await final(q)); await foto(a, 'caen-pc'); return q;
  };
  T.sucfin = async () => { // El Cochinito entre dos y los ahorros: al tomarlos ya ganaron, sin fuga.
    const q = await equipo(2, { extra: EXTRA }), [a, b] = q.ps; await entran(q); await aguanta(q); let l = await alPiso(q, 22); ok('bajan juntos al último', !l.mal && iguales(l, 'mapa'), breve(l)); const k = await ev(a, () => window.juntos.engine.map.bossKey);
    l = await va(q, k); ok('los dos ven al Cochinito', !l.mal && l.every(z => z.jefe?.tipo === 'el_cochinito'), l.map(z => z.jefe)); await espera(2500); await foto(a, 'pelea-pc'); await foto(b, 'pelea-cel'); await vacia(q); l = await cuando(q, l => l.every(z => z.limpia && z.pan), 12000); ok('al caer salen los ahorros en los dos', !l.mal, l.map(z => [z.limpia, z.pan])); await espera(1800);
    const m = await ev(a, () => { const e = window.juntos.engine; return e.contents.get(e.currentKey).pan; }); await junto(a, m.x + 60, m.y + 50); await junto(b, m.x - 40, m.y + 20); await espera(500); const t = await b.locator('[data-pieza=tarjeta]').first().textContent().catch(() => ''); ok('la tarjeta dice qué son', /Los Ahorros/.test(t) && !/Pan Dorado/.test(t), t); await foto(b, 'ahorros-cel'); await usa(b); await espera(500); ok('se avisa quién se los lleva', /llevarse los ahorros/.test(await a.locator('.jt').first().textContent().catch(() => '') || (await a.textContent('body'))), ''); await foto(a, 'avisa-pc');
    l = await cuando(q, l => l.every(z => z.fuera || z.fase === 'fin'), 9000); ok('salen a la calle los dos, sin fuga', !l.mal, breve(l)); await espera(1500); await foto(a, 'calle-pc'); await foto(b, 'calle-cel'); await espera(600); for (const p of q.ps) if (p.cel) await p.touchscreen.tap(420, 200); else await p.keyboard.press('Enter');
    ok('la cuenta final es de la sucursal', await hasta(async () => (await final(q)).every(t => /¡Se llevaron los ahorros!/.test(t) && /Los sacaron entre/.test(t) && !/Pan Dorado|Masa Madre/.test(t)), 12000), await final(q)); await espera(600); await foto(a, 'fin-pc'); await foto(b, 'fin-cel'); return q;
  };
  T.sucvuelve = async () => { // Recargar a medio Cochinito: el invitado y luego quien abrió.
    const q = await equipo(2, { extra: EXTRA }), [a, b] = q.ps; await entran(q); await aguanta(q); await alPiso(q, 22); await va(q, await ev(a, () => window.juntos.engine.map.bossKey)); const antes = (await todos(q))[0];
    const vuelve = async (p, dice) => { await p.reload(); await p.getByRole('button', { name: /Volver a la sala/ }).click(); const l = await cuando(q, l => l.every(listos) && iguales(l, 'k', 'n'), 20000); await aguanta(q); ok(dice, !l.mal && iguales(l, 'lugar', 'piso', 'mapa', 'plano') && l[0].lugar === 'sucursal' && l[0].k === antes.k && l.every(z => z.jefe?.tipo === 'el_cochinito'), breve(l)); await sinMenu(p); };
    await vuelve(b, 'el invitado regresa con El Cochinito'); await vuelve(a, 'quien abrió regresa y siguen ahí'); return q;
  };
  T.suctarde = async () => { // Llega un tercero cuando ya van en el segundo piso.
    const q = await equipo(3, { extra: EXTRA, entran: false }), dos = { ps: q.ps.slice(0, 2) }; await q.entra(1); await q.ps[0].locator('[data-id=modo-sucursal]').click(); await q.ps[0].locator('[data-id=empezar]').click(); let l = await cuando(dos, l => l.every(listos), 14000); ok('empiezan dos', !l.mal, breve(l)); await aguanta(dos); l = await alPiso(dos, 21); ok('bajan al segundo', !l.mal, breve(l));
    await q.ps[2].goto(`${U}/duck-heist?juntos=${q.codigo}${EXTRA}`); await q.ps[2].locator('.vg-account-primary').click(); l = await cuando(q, l => l.every(z => listos(z) && z.piso === 21), 20000); ok('el tercero cae en su mismo piso', !l.mal && iguales(l, 'lugar', 'mapa', 'k'), breve(l)); ok('y trae con qué pelear', l[2]?.armas > 1 && l[2].objetos > 0, [l[2]?.armas, l[2]?.objetos]); return q;
  };
  return T;
};
