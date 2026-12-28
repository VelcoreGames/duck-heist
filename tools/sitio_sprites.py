"""Genera el arte de píxel de la portada (sitio/media/pixel/) con el arte real del juego.

Uso:  npx vite --port 5199   (en otra terminal)
      python3 tools/sitio_sprites.py [carpeta]   necesita Playwright y Pillow

Si cambia el pollito, un enemigo, un arma o una sala en src/game/, vuelve a correrlo:
la portada queda igual que el juego. No edites a mano los archivos de sitio/media/pixel/.
"""
import base64, io, json, os, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'sitio/media/pixel'  # otra carpeta, para ver antes de cambiar la página
JS = r'''async () => {
  const [duck, en, boss, bossDefs, wp, wpd, art, props, suelo, pared, K] = await Promise.all([
    'kawaiiDuck', 'kawaiiEnemies', 'kawaiiBosses', 'bossExpansion', 'heldWeapons', 'heldWeaponData', 'itemArt', 'kawaiiProps', 'sala/suelo', 'sala/pared', 'constants',
  ].map(m => import(`/src/game/${m}.ts`)));
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  const out = {}, meta = { duck: {}, enemies: {}, weapons: {}, items: {}, props: {}, bosses: 0 };
  const CELL = 36, COLS = 12, cells = [];
  const add = draw => { cells.push(draw); return cells.length - 1; };
  for (const pose of ['right', 'down', 'up', 'down-right', 'up-right']) {
    const walk = [0, 1, 2, 3, 4].map(s => add(x => {
      // frame * .38 / (PI/2): se elige el cuadro exacto de la caminata
      const f = s ? (s - 1 + .5) * (Math.PI / 2) / .38 : 0;
      duck.drawKawaiiDuck(x, 3, 3, f, pose, { moving: s > 0 });
    }));
    meta.duck[pose] = { walk, blink: add(x => duck.drawKawaiiDuck(x, 3, 3, 0, pose, { face: 'blink' })), dizzy: add(x => duck.drawKawaiiDuck(x, 3, 3, 0, pose, { face: 'dizzy' })), hurt: add(x => duck.drawKawaiiDuck(x, 3, 3, 0, pose, { face: 'hurt' })) };
  }
  for (const id of ['policia_pato', 'policia_rapido', 'policia_escopeta', 'policia_antidisturbios', 'policia_capitan', 'security_pigeon', 'ganso_k9', 'guard_goose', 'banker_chicken', 'rolling_bagel', 'evil_croissant', 'toaster_turret', 'dron_policial', 'robot_cajero'])
    meta.enemies[id] = [0, 1, 2, 3].map(s => add(x => en.drawKawaiiEnemy(x, id, 2, 2, 32, (s + .5) / .2 + 20, false, 1, { moving: true })));
  for (const [id, w] of Object.entries(wpd.HELD_WEAPONS))
    meta.weapons[id] = { cell: add(x => { x.translate(8, 18); wp.drawHeldWeapon(x, id); }), muzzle: [w.muzzle[0] - w.grip[0], w.muzzle[1] - w.grip[1]] };
  for (const id of ['crumb', 'golden_crumb', 'pan_dorado', 'baguette', 'croissant', 'torta', 'hp'])
    meta.items[id] = add(x => art.drawItemIcon(x, 6, 6, id, 24));
  for (const id of ['chest_closed', 'chest_open', 'gold_bars', 'money_pile', 'stairs', 'pedestal', 'duck_statue'])
    meta.props[id] = add(x => props.drawKawaiiExtra(x, id, 2, 2));
  const [atlas, ax] = mk(CELL * COLS, CELL * Math.ceil(cells.length / COLS));
  cells.forEach((d, i) => { ax.save(); ax.beginPath(); ax.rect(i % COLS * CELL, (i / COLS | 0) * CELL, CELL, CELL); ax.clip(); ax.translate(i % COLS * CELL, (i / COLS | 0) * CELL); d(ax); ax.restore(); });
  out.atlas = atlas.toDataURL();
  // Un jefe por piso, a 3x (sus proporciones no son enteras).
  const B = 84, [bc, bx] = mk(B * 3 * 2, B * 3 * 6);
  const used = new Set();
  const pick = bossDefs.FLOOR_BOSS_POOL.map(p => { const d = p.map(i => bossDefs.BOSSES[i]), e = d.find(b => !used.has(b.family) && b.role !== 'swarm') || d[0]; used.add(e.family); return e; });
  meta.bosses = pick.map(d => d.name);
  pick.forEach((d, i) => [0, 1].forEach(s => { bx.save(); bx.translate(s * B * 3, i * B * 3); bx.scale(3, 3); boss.drawKawaiiBoss(bx, B / 2 - d.size / 2, 46 - d.size / 2, d, 2, s ? 22 : 2, 0, false, 0, 1); bx.restore(); }));
  out.jefes = bc.toDataURL();
  const W = 48, H = K.ROOM_HEIGHT; // sala más ancha que las del juego: en medio no hay orillas y la franja se repite bien
  const layout = [...Array(H)].map((_, y) => Array(W).fill(y ? 0 : 1));
  // Franja de cada piso: pared y piso sin muros laterales, para repetirla a lo ancho.
  for (let i = 0; i < 6; i++) {
    const [c, x] = mk(W * 32, H * 32), h = i ? 128 : 352, [s, sx] = mk(512, h);
const sala = { layout, piso: i, semilla: 7, tipo: K.RoomType.COMBAT }; suelo.pintaFondo(x, sala); pared.pintaPared(x, sala, 0, false);
    sx.drawImage(c, -512, 0); out['piso-' + (i + 1)] = s.toDataURL();
  }
  meta.cell = CELL; meta.cols = COLS; meta.boss = B * 3;
  return { out, meta };
}'''

with sync_playwright() as p:
    exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    b = p.chromium.launch(executable_path=exe, args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1600, 'height': 900})
    pg.goto('http://127.0.0.1:5199/', wait_until='load')
    r = pg.evaluate(JS)
    b.close()
OUT.mkdir(parents=True, exist_ok=True)
for name, url in r['out'].items():
    im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')
    if name.startswith('piso'):
        im.convert('RGB').save(OUT / f'{name}.webp', lossless=True, method=6)
    else:
        im.save(OUT / f'{name}.webp', lossless=True, method=6)
    print(name, im.size, (OUT / f'{name}.webp').stat().st_size)
(OUT / 'arte.json').write_text(json.dumps(r['meta'], separators=(',', ':'), ensure_ascii=False), encoding='utf8')
