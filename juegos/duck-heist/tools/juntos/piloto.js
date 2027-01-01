// Juega solo todo el Atraco, con las mismas teclas, ratón o dedos que una persona. Corre dentro de la página.
window.piloto = async (movil, o = {}) => {
  const G = await import('/src/game/engine.ts'), C = await import('/src/game/constants.ts'), M = await import('/src/game/mapgen.ts'), K = await import('/src/game/keyAccess.ts'), { equivale } = await import('/src/tren/tren.ts'), T = movil ? (await import(performance.getEntriesByType('resource').map(q => q.name).find(q => q.includes('/game/touchInput.ts')) ?? '/src/game/touchInput.ts')).touchState : null;
  const j = window.juntos, e = j.engine, cam = j.cam, P = j.partida, W = 672, H = 352, abajo = {}; let clic = false, giro = Math.random() < .5 ? 1 : -1, n = 0, camino = [], pena = 0, antesXY = [0, 0], quieto = 0, probe = new Map(); window.vaPiloto = {};
  const manda = (t, k) => window.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true })), tecla = (k, v) => { if (!!abajo[k] === v) return; abajo[k] = v; manda(v ? 'keydown' : 'keyup', k); };
  const usa = () => { if (movil) T.queue.push('interact'); else { manda('keydown', e.bindings.interact); manda('keyup', e.bindings.interact); e.keys[e.bindings.interact] = true; } };
  const caja = document.querySelector('.duck-responsive-stage'), sala = () => e.map.rooms.get(e.currentKey), DX = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  const ruta = (x0, y0, x1, y1) => { // por puntos cada 16 px
    const r = sala(), L = 16, w = 42, h = 22, id = (a, b) => b * w + a, a0 = Math.round((x0 - 7) / L), b0 = Math.round((y0 - 8) / L), a1 = Math.max(0, Math.min(w - 1, Math.round((x1 - 7) / L))), b1 = Math.max(0, Math.min(h - 1, Math.round((y1 - 8) / L))), de = new Int32Array(w * h).fill(-1), cola = [id(a0, b0)]; de[cola[0]] = cola[0]; let mejor = cola[0], md = 1e9;
    for (let i = 0; i < cola.length; i++) { const c = cola[i], a = c % w, b = (c / w) | 0, d = Math.hypot(a - a1, b - b1); if (d < md) { md = d; mejor = c; } if (d < .5) break; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const A = a + x, B = b + y; if (A < 0 || B < 0 || A >= w || B >= h || de[id(A, B)] >= 0 || G.boxBlocked(r, A * L, B * L, 14, 16) || x && y && (G.boxBlocked(r, A * L, b * L, 14, 16) || G.boxBlocked(r, a * L, B * L, 14, 16))) continue; de[id(A, B)] = c; cola.push(id(A, B)); } }
    const l = []; for (let c = mejor; c !== de[c]; c = de[c]) l.push([(c % w) * L + 7, ((c / w) | 0) * L + 8]); l.reverse(); if (md < 1.5) l.push([x1, y1]); return l;
  };
  const vecina = d => { const r = sala(), k = M.key(r.gx + DX[d][0], r.gy + DX[d][1]), t = e.map.rooms.get(k); return t && !K.specialRoomLocked(t) ? [k, t] : null; };
  const haciaDonde = () => { // la primera puerta del camino más corto a una sala que falta
    const ini = e.currentKey, de = new Map([[ini, null]]), cola = [ini], falta = [...e.map.rooms.values()].filter(r => !r.visited).length; let jefe = null;
    for (const k of cola) { const r = e.map.rooms.get(k); if (k !== ini && (o.modo === 'todo' ? !r.visited && r.type !== 'BOSS' : r.type === 'BOSS')) { jefe = k; break; } for (const d of r.doors) { const q = M.key(r.gx + DX[d][0], r.gy + DX[d][1]), t = e.map.rooms.get(q); if (t && !de.has(q) && !K.specialRoomLocked(t)) { de.set(q, [k, d]); cola.push(q); } } }
    if (!jefe && o.modo === 'todo') jefe = cola.find(k => e.map.rooms.get(k).type === 'BOSS'); if (!jefe || jefe === ini) return null; let k = jefe, d = null; while (de.get(k)) { [k, d] = de.get(k); } return d;
  };
  const meta = () => {
    const c = e.contents.get(e.currentKey), r = sala(), x = e.player.x + 7, y = e.player.y + 8, yo = P.lugar, va = window.vaPiloto;
    const caido = P.gente.find(g => g?.aqui && g.p.hp <= 0); if (caido) return ['levanta', caido.p.x + 7, caido.p.y + 8, 10];
    if (!r.cleared || e.gameMode === 'endless') return null; const prueba = (k, m) => { const v = probe.get(k) ?? 0; probe.set(k, v + 1); return v < m; };
    if (!e.fuga && !o.derecho) {
      const lk = c.pickups.find(q => q.type === 'bank_key'); if (lk && prueba('l' + e.currentKey, 600)) return ['llave', lk.x + 6, lk.y + 6, 4];
      if (c.choices && !c.choiceTaken) { const q = c.choices[yo % c.choices.length]; if (prueba('c' + e.map.floorIndex + e.currentKey, 900)) return ['escoge', q.x + 12, q.y + 44, 14, true]; }
      if (c.pedestal && !c.pedestal.taken && prueba('p' + e.map.floorIndex + e.currentKey, 700)) return ['pedestal', c.pedestal.x + 16, c.pedestal.y + 52, 16, true];
    }
    if (c.pan && !e.fuga) return ['pan', c.pan.x, c.pan.y + 26, 16, true];
    if (c.stairs?.unlocked) return ['escalera', c.stairs.x + 16, c.stairs.y + 16, 18, true];
    if (P.panEn) return ['pan tirado', P.panEn.x, P.panEn.y, 6];
    let d = null; if (e.fuga) { const ab = r.doors.find(q => { const v = vecina(q); return v && v[1].piso < r.piso; }); d = ab ?? 'E'; } else d = haciaDonde(); if (!d) return null;
    const t = C.DOOR_TILE[d]; return ['puerta ' + d, t.x * 32 + 16 + DX[d][0] * 14, t.y * 32 + 16 + DX[d][1] * 14, 2];
  };
  const id = setInterval(() => {
    n++; Object.assign(o, window.pilotoOpciones ?? {}); const p = e.player; if (P.fase !== 'juega') return; if (o.fuerza) p.damageMultiplier = o.fuerza; if (o.crece) p.damageMultiplier = (e.gameMode === 'endless' ? 1 + e.endless.round * .05 : 1 + equivale(e.map.floorIndex) * .22) * (['MINIBOSS', 'SUBBOSS', 'BOSS'].includes(sala()?.type) ? 2 : 1); if (o.dura && p.hp > 0 && p.hp < p.maxHp) p.hp = p.maxHp;
    if (e.swap || e.activeSwap) { if (n % 20 === 0) manda('keydown', n % 40 ? 'Escape' : 'Enter'); return; } if (e.state === 'ENDLESS_REWARD') { if (n % 45 === 0) document.querySelector(`[data-id=${e.endless.marketOpen ? 'todo' : 'caja-' + Math.floor(Math.random() * 3)}]`)?.click(); return; }
    if (['HEIST_INTRO', 'FLOOR_INTRO', 'FLOOR_CLEAR', 'BOSS_INTRO'].includes(e.state)) { if (n % 15 === 0) { if (movil) caja.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); else manda('keydown', 'Enter'); } return; }
    const x = p.x + 7, y = p.y + 8, c = e.contents.get(e.currentKey), gs = o.pacifico ? [] : c.enemies.filter(g => g.hp > 0 && !g.spawnAnim && !(g.hp > 1e6 /* el que no cuenta, de seguido.cjs */)).map(q => ({ q, x: q.x + q.size / 2, y: q.y + q.size / 2, d: Math.hypot(q.x + q.size / 2 - x, q.y + q.size / 2 - y) })).sort((a, b) => a.d - b.d), t = gs[0]; let mx = 0, my = 0, tiro = false;
    const m = o.quieto ? null : meta(); window.vaPiloto = { meta: m?.[0] ?? null, quieto };
    if (m) { const [, X, Y, cerca, usar] = m; if (Math.hypot(X - x, Y - y) <= cerca + 6 && usar && n % 12 === 0) usa(); if (Math.hypot(X - x, Y - y) > cerca) { if (n % 8 === 0 || !camino.length) camino = ruta(x, y, X, Y); while (camino.length && Math.hypot(camino[0][0] - x, camino[0][1] - y) < 7) camino.shift(); const q = camino[0] ?? [X, Y]; mx = q[0] - x; my = q[1] - y; } }
    else if (t && !o.quieto) { const rx = (t.x - x) / (t.d || 1), ry = (t.y - y) / (t.d || 1), ar = p.weapons[p.activeWeapon], pega = !!ar?.cerca, lejos = Math.max(-1, Math.min(1, (t.d - (pega ? 22 : 130) - t.q.size / 2) / (pega ? 14 : 45))); /* con un arma de cerca se arrima a pegar */ if (n % 140 === 139) giro = -giro; mx = -ry * giro + rx * lejos * 1.2; my = rx * giro + ry * lejos * 1.2; for (const g of gs) if (g.d < (pega ? 12 : 60) + g.q.size / 2) { mx -= (g.x - x) / 24; my -= (g.y - y) / 24; } if (!o.torpe) for (const b of e.projectiles) if (!b.friendly) { const d = Math.hypot(b.x - x, b.y - y); if (d < 70) { mx += -b.vy * .7; my += b.vx * .7; } } mx += x < 60 ? 1 : x > W - 60 ? -1 : 0; my += y < 60 ? 1 : y > H - 60 ? -1 : 0; }
    // Atorado: un empujón a un lado.
    if (Math.hypot(mx, my) > .3 && Math.hypot(x - antesXY[0], y - antesXY[1]) < .4) { if (++quieto > 40) { pena = 18; quieto = 0; } } else quieto = 0; antesXY = [x, y]; if (pena > 0) { pena--; const a = n * .37; mx = Math.cos(a); my = Math.sin(a); }
    const l = Math.hypot(mx, my); if (l < .2) mx = my = 0; else { mx /= l; my /= l; } tiro = !!t && !o.sinTiro;
    if (movil) { T.move.x = mx; T.move.y = my; T.fire.down = tiro; if (t && t.d < 44 && n % 30 === 0) T.queue.push('dash'); }
    else { tecla('d', mx > .35); tecla('a', mx < -.35); tecla('s', my > .35); tecla('w', my < -.35); if (t) { const r = caja.getBoundingClientRect(), X = r.left + (t.x - cam.x) * cam.z, Y = r.top + (t.y - cam.y) * cam.z; window.dispatchEvent(new MouseEvent('mousemove', { clientX: X, clientY: Y, movementX: 5, movementY: 0 })); }
      if (tiro !== clic) { clic = tiro; (tiro ? caja : window).dispatchEvent(new MouseEvent(tiro ? 'mousedown' : 'mouseup', { button: 0, bubbles: true, clientX: 640, clientY: 360 })); } if (t && t.d < 44 && n % 30 === 0) manda('keydown', e.bindings.dash); }
  }, 16); window.sueltaPiloto = () => { clearInterval(id); for (const k of Object.keys(abajo)) tecla(k, false); if (movil) { T.move.x = T.move.y = 0; T.fire.down = false; } };
};
