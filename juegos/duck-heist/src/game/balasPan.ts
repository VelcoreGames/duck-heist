// Las balas del pollito: pan, plumas, huevos y patitos, en pixeles y apuntando a la derecha.
// El contorno de tinta se lo pone balas.ts, así se leen sobre cualquier piso.
type Ctx = CanvasRenderingContext2D;
type Dibujo = [filas: string[], colores: Record<string, string>];

const BALAS: Record<string, Dibujo> = {
  migaja: [['.aa.', 'abba', 'abca', '.ca.'], { a: '#c97f3c', b: '#ffe2a8', c: '#f2b765' }],
  pluma: [['.......ww', '..wwwwww.', 'wwwbbwww.', '..wwwww..', '.....w...'], { w: '#ffffff', b: '#8fc3ff' }],
  bumeran: [['..aaa.....', '.abbca....', '.abbbca...', '..abbbca..', '...abbbca.', '...abbbca.', '..abbbca..', '.abbbca...', '.abbca....', '..aaa.....'], { a: '#a85f2a', b: '#ffd894', c: '#f2b765' }],
  patito: [['....yyyy...', '...yhyyyy..', '...yykyyooo', '...yyyyyoo.', 'yy..yyyy...', 'yyyyyyyyy..', 'yyyhhyyyyy.', '.yyyyyyyy..', '..mmmmmm...'], { y: '#ffd84d', h: '#fff3a8', k: '#20172b', o: '#ff8a3d', m: '#f0a030' }],
  baguette: [['..aaaaaaaaaaaa..', '.abbcbbcbbcbbba.', 'abbbbcbbcbbcbbba', 'abbbcbbcbbcbbbba', '.accccccccccca..', '..aaaaaaaaaaa...'], { a: '#a85f2a', b: '#ffd894', c: '#e39a4c' }],
  huevo_oro: [['..aaa..', '.abhba.', 'abhbbba', 'abbbbca', '.abbca.', '..aaa..'], { a: '#b8691c', b: '#ffd45e', h: '#fffbe0', c: '#f0a030' }],
  tostada: [['.aaaaaa.', 'abbbbbba', 'abhbbhba', 'abbbbbba', 'abbhbbba', 'abbbbbba', '.aaaaaa.'], { a: '#b06a30', b: '#ffd894', h: '#fff3d8' }],
  huevo: [['...aaa..', '.aahwwa.', 'awhwwwwa', 'awwwwwca', '.aawwca.', '...aaa..'], { a: '#a88f6a', w: '#fff6e4', h: '#ffffff', c: '#e6cfa6' }],
  larga: [['....aaaaaaaaaaaaaaaaaa..', 'aaabbbbcbbbbcbbbbcbbbbba', 'aaabbbcbbbbcbbbbcbbbbbba', '....aaaaaaaaaaaaaaaaaa..'], { a: '#a85f2a', b: '#ffe2a8', c: '#e39a4c' }],
  plasma: [['....rrrr....', '..rroooorr..', '.rooyyyyoor.', '.roywwwwyor.', 'royywwwwyyor', 'royywwwwyyor', '.roywwwwyor.', '.rooyyyyoor.', '..rroooorr..', '....rrrr....'], { r: '#f0602c', o: '#ffab3d', y: '#ffe27a', w: '#fffbe6' }],
  alada: [['.ww.....', 'wwww....', '.wwaaaa.', '..abbbba', '..abbbba', '.wwaaaa.', 'wwww....', '.ww.....'], { a: '#c97f3c', b: '#ffe2a8', w: '#ffffff' }],
  cuac: [['..yyyy.', '.yyyyhy', 'yyyyyhy', '.yyyyyy', '..yyyy.'], { y: '#ffcf4d', h: '#fffbea' }],
  // Las de las armas nuevas: palillo, llama, la olla, palomita, chispazo y la bala que regresó la katana.
  palillo: [['f.............', 'ffbbbbbbbbbbb.', 'rrbwbbwbbwbbbb', 'ffbbbbbbbbbbb.', 'f.............'], { b: '#f2d9a0', w: '#fff6df', f: '#f2566d', r: '#b42f4d' }],
  llama: [['...rrrr...', '..rooorrr.', '.rooyyoorr', 'rroywwyoor', 'rroywwwyor', 'rroywwyoor', '.rooyyoorr', '..rooorrr.', '...rrrr...'], { r: '#f0602c', o: '#ffab3d', y: '#ffe27a', w: '#fffbe6' }],
  olla: [['..wwywww..', '.wywwwwyw.', 'rcrcrcrcrc', 'rcrcrcrcrc', 'rcrcrcrcrc', 'rcrcrcrcrc', '.rcrcrcrc.', '.rrrrrrrr.'], { r: '#e0475c', c: '#fffaf0', w: '#fff1c9', y: '#ffd45e' }],
  palomita: [['..ww...', '.wwwww.', 'wwywwww', '.wwwyw.', 'wwwwww.', '..ww...'], { w: '#fff6df', y: '#f2b765' }],
  chispazo: [['.....cc.....', '...ccwwc....', 'cccwwwwwccc.', '.cwwccwwwwwc', 'cccc.ccwwcc.', '.......cc...'], { c: '#3fe0c0', w: '#f4fffb' }],
  regresada: [['.....bbb..', '...bbwwwb.', '.bbwwwwwwb', 'bwwwwwwwwb', '.bbwwwwwwb', '...bbwwwb.', '.....bbb..'], { b: '#5f93d9', w: '#f4fbff' }],
  // Las del taller: el corte que vuela, el cuchillo, la bola de masa y el bolillo de la explosión.
  corte: [['.ww........', '..cwww.....', '...cwww....', '...ccwww...', '....ccwww..', '....ccbwww.', '....ccbwww.', '....ccbwww.', '....ccbbwww', '....ccbbwww', '....ccbbwww', '....ccbbwww', '....ccbbwww', '....ccbbwww', '....ccbwww.', '....ccbwww.', '....ccbwww.', '....ccwww..', '...ccwww...', '...cwww....', '..cwww.....', '.ww........'], { c: '#5f93d9', b: '#a9d2ff', w: '#f4fbff' }],
  cuchillo: [['....wwwwwww.', 'rrrwbbbbbbbw', 'rrrbbbbbbbb.', '...ccccccc..'], { r: '#b4563c', w: '#ffffff', b: '#dbe6ee', c: '#9fb2c2' }],
  masa: [['..aaaa..', '.abbbba.', 'abwwbbba', 'abwbbbba', 'abbbbbca', '.abbcca.', '..aaaa..'], { a: '#c9a26a', b: '#fbe9c4', w: '#ffffff', c: '#e8cf9c' }],
  bolillo: [['..aaaaa..', '.abbcbba.', 'abbcbbcba', 'abcbbcbba', '.cccccca.', '..aaaaa..'], { a: '#a85f2a', b: '#ffd894', c: '#e39a4c' }],
  // Tres ondas que se abren hacia donde van.
  graznido: [['.........oo..', '.....yy...oo.', '.hh...yy...oo', '..hh...yy..oo', '..hh...yy..oo', '..hh...yy..oo', '..hh...yy..oo', '.hh...yy...oo', '.....yy...oo.', '.........oo..'], { h: '#fffbea', y: '#ffe27a', o: '#ffb52e' }],
};
/** Cómo vuela: `derecha` mira a donde va, `gira` da vueltas, `parada` nunca queda de cabeza. */
const VUELO: Record<string, 'derecha' | 'gira' | 'parada'> = { pluma: 'derecha', larga: 'derecha', baguette: 'derecha', cuac: 'derecha', graznido: 'derecha', alada: 'derecha', huevo: 'derecha', huevo_oro: 'derecha', bumeran: 'gira', tostada: 'gira', patito: 'parada', migaja: 'gira', plasma: 'derecha', palillo: 'derecha', llama: 'derecha', olla: 'gira', palomita: 'gira', chispazo: 'derecha', regresada: 'derecha', corte: 'derecha', cuchillo: 'derecha', masa: 'gira', bolillo: 'gira' };
export const TIPOS_PAN = Object.keys(BALAS);
export const esPan = (tipo: string) => tipo in BALAS;

/** El dibujo solo, con su centro en (x, y). */
export function dibujaPan(c: Ctx, x: number, y: number, tipo: string) {
  const [filas, color] = BALAS[tipo], w = filas[0].length, h = filas.length; c.globalAlpha = 1;
  filas.forEach((l, j) => [...l].forEach((k, i) => { if (color[k]) { c.fillStyle = color[k]; c.fillRect(Math.round(x - w / 2) + i, Math.round(y - h / 2) + j, 1, 1); } }));
}
/** Acomoda el lienzo para que la bala mire hacia donde vuela. Se llama con el origen ya en la bala. */
export function acomodaPan(c: Ctx, tipo: string, vx: number, vy: number, f: number, radio: number, talla = 1) {
  const a = Math.atan2(vy, vx), v = VUELO[tipo]; if (talla > 1) c.scale(talla, talla);
  if (v === 'gira') c.rotate(f * (tipo === 'bumeran' ? .42 : tipo === 'tostada' ? .1 : .22)); else if (v === 'derecha') c.rotate(a);
  else { if (vx < 0) c.scale(-1, 1); c.rotate(Math.sin(f * .3) * .18); }
  if (tipo === 'llama') { const s = radio / 5 * (1 + .1 * Math.sin(f * .9)); c.scale(s, s); c.globalAlpha *= Math.max(.25, 1.25 - radio / 11); }
  if (tipo === 'plasma') { const s = radio / 5 * (1 + .06 * Math.sin(f * .5)); c.scale(s, s); }
}

/** El rayo del Láser Cuac: orilla oscura, menta y centro blanco, con chispas que corren. */
export function pintaRayo(c: Ctx, puntos: number[][], vida: number, f: number, x0: number, y0: number) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; const k = Math.min(1, vida / 3);
  for (const p of puntos) {
    const traza = (ancho: number, color: string, alfa: number) => { c.globalAlpha = alfa * k; c.strokeStyle = color; c.lineWidth = ancho; c.beginPath(); c.moveTo(x0, y0); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
    traza(8, '#8ff0d6', .22); traza(5.5, '#1c4a50', .75); traza(4, '#3fe0c0', 1); traza(1.6 + .5 * Math.sin(f * .8), '#f4fffb', 1);
    const x = p[p.length - 2], y = p[p.length - 1], largo = Math.hypot(p[2] - x0, p[3] - y0) || 1;
    c.globalAlpha = k; c.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { const t = ((f * 5 + i * largo / 4) % largo) / largo; c.fillRect(Math.round(x0 + (p[2] - x0) * t) - 1, Math.round(y0 + (p[3] - y0) * t) - 1, 2, 2); }
    c.fillStyle = '#8ff0d6'; for (let i = 0; i < 6; i++) { const a = i * 1.05 + f * .3, r = 4 + (f + i * 2) % 5; c.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r) - 1, 2, 2); }
    c.fillStyle = '#f4fffb'; c.beginPath(); c.arc(x, y, 3 + Math.sin(f * .9), 0, Math.PI * 2); c.fill();
  }
  c.restore();
}
