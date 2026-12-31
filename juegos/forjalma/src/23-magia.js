/* ============================================================
   MÓDULO 23 · MAGIA: cada elemento ataca con su propia forma.
   Todo se pinta a pixel fino, cuadro por cuadro, y se guarda.
   El dibujo nace del suelo: (0,0) es el piso bajo el blanco y
   la y crece hacia arriba. t va de 0 a 1.
   ============================================================ */
const CUADROS_M = 15, _mag = new Map();
/* de dónde llega: los del suelo corren por el piso, los del cielo caen y los demás vuelan */
const DEL_SUELO = ['fuego', 'hielo', 'tierra', 'natura', 'agua'], DEL_CIELO = ['rayo', 'luz', 'forja'];
/* n: alto en unidades; g: 1 = técnica fuerte */
function magiaFx(tipo, n, g, q) {
  n = Math.max(24, Math.round(n / 12) * 12); const id = tipo + n + '/' + g + '/' + q; let c = _mag.get(id); if (c) return c; if (_mag.size > 95) _mag.delete(_mag.keys().next().value);
  const w = Math.ceil(n * (g ? 3.7 : 3)) + 8 & ~1, h = Math.ceil(n * (DEL_CIELO.includes(tipo) ? 4.8 : g ? 2.9 : 2.4)) + 24 & ~1, P = new Pin(w, h), X0 = w >> 1, Y0 = h - 16, R = TYPES[tipo].r.map(u32), L = u32(TYPES[tipo].o);
  const o = { n: n * 2, w, alto: Y0, g, R, L, q, blanco: u32('#ffffff'), pon: (x, y, c) => P.set(Math.round(X0 + x), Math.round(Y0 - y), c), lado: X0 };
  MAGIA[tipo](o, q / (CUADROS_M - 1)); c = P.canvas(); c.hd = 1; c.px = X0; c.py = Y0; _mag.set(id, c); return c;
}
/* sube rápido, se queda y se va */
const brota = (t, a = .24, b = .68) => t < a ? 1 - (1 - t / a) ** 3 : t > b ? 1 - ((t - b) / (1 - b)) ** 2 : 1;
/* pico facetado que nace en (x, y) y apunta al ángulo a (0 = arriba) */
function pico({ pon, R, L, blanco }, x, y, a, largo, an, roca, sem) {
  const s = Math.sin(a), c = Math.cos(a), A = Math.ceil(largo) + 2, B = Math.ceil(an) + 3; if (largo < 3) return;
  for (let v = -2; v < A; v++) for (let u = -B; u <= B; u++) {
    const f = clamp(v / largo, 0, 1), mella = roca ? (rn(v / 13 | 0, sem + (u < 0 ? 50 : 0)) - .5) * an * .55 : 0, borde = an * (roca ? (f < .5 ? 1.12 - f * .7 : (1 - f) * 1.54) : f < .3 ? .72 + f * .93 : (1 - f) / .7) + mella; if (Math.abs(u) > borde + 1 || v > largo) continue;
    let k; const e = u / (borde || 1); if (Math.abs(u) > borde) k = L; else if (roca) k = e < -.55 ? R[1] : e < -.1 ? R[2] : e < .45 ? R[3] : R[4]; else k = e < -.62 ? R[1] : e < -.12 ? R[0] : e < .1 ? blanco : e < .55 ? R[2] : R[3];
    if (roca && k !== L && rn(u + 40 + sem, v >> 1) > .86) k = R[4]; if (!roca && f > .15 && Math.abs(e + .12 - Math.sin(v * .12 + sem) * .05) < .05) k = R[2]; pon(x + u * c + v * s, y + v * c - u * s, k); pon(x + u * c + v * s + .5, y + v * c - u * s + .5, k);
  }
}
const MAGIA = {
  /* columna de fuego que se retuerce */
  fuego({ n, g, R, L, q, blanco, pon }, t) {
    const K = Math.max(.06, brota(t, .3, .6)), H = n * (g ? 1.12 : .86) * K, B = n * (g ? .3 : .2);
    for (let y = -4; y < H; y++) { const f = Math.max(0, y / H), onda = Math.sin(y * .05 - q * 1.3) * B * .28 * f, W = B * ((1 - f) ** .55 * (.72 + .5 * Math.exp(-f * 7)) + .04) * (.8 + vn(y * .07 - q * 2.1, 3) * .5);
      for (let x = -W; x <= W; x++) { const d = Math.abs(x) / W, z = vn(x * .11 + 9, y * .055 - q * 1.7), v = d * .8 + f * .42 + (z - .5) * .95 + (t > .5 ? (t - .5) * 1.5 : 0); if (v > 1.04) continue; pon(x + onda, y, v > .96 ? L : v > .82 ? R[4] : v > .66 ? R[3] : v > .46 ? R[2] : v > .27 ? R[1] : v > .12 ? R[0] : blanco); } }
    for (let i = 0; i < 26; i++) { const v = (rn(i, 5) + t * 1.6) % 1, x = (rn(i, 6) - .5) * B * 3.4 * (1 - v * .4), y = v * n * 1.15 * K; for (let k = 0; k < 3; k++) { pon(x, y + k, R[v > .6 ? 2 : 1]); pon(x + 1, y + k, R[2]); } }
  },
  /* ola que rompe sobre el blanco y deja espuma */
  agua({ n, g, w, R, L, q, blanco, pon }, t) {
    const M = w / 2 - 4, cx = -M * 1.1 + t * M * 1.75, A = n * (g ? 1 : .74) * Math.sin(Math.min(1, t * 1.25 + .12) * 3.05) ** .7, S = n * (g ? .44 : .34);
    for (let x = -M; x <= M; x++) { const d = x - cx, H = A * (d > 0 ? Math.exp(-((d / (S * .62)) ** 2)) : Math.exp(-((d / (S * 1.25)) ** 2))) * (.95 + Math.sin(x * .16 + q) * .05); if (H < 3) continue;
      for (let y = -3; y < H; y++) { const f = y / H, u = H - y, cae = d > 0 ? 0 : f * f * S * .5, hilo = vn(x * .07 - q * .8, y * .1 + q * .5); if (t > .72 && rn(x + q, y) < (t - .72) * 3.4) continue; pon(x + cae, y, u < 2 ? L : u < 5 + hilo * 7 ? blanco : u < 11 + hilo * 12 ? R[0] : hilo > .66 ? R[1] : f > .5 ? R[2] : hilo > .5 ? R[2] : R[3]); } }
    const bx = cx + S * .55, by = A * .96; for (let i = 0; i < 40; i++) { const a = rn(i, 2) * 3.6 - .5, r = rn(i, 3) * S * (.5 + t * .9), x = bx + Math.cos(a) * r, y = by * (.55 + rn(i, 7) * .55) + Math.sin(a) * r * .6 - t * 14; if (y < 0) continue; const s = 1 + rn(i, 8) * 3; for (let j = 0; j < s; j++) for (let k = 0; k < s; k++) pon(x + j, y + k, i & 1 ? blanco : R[1]); }
  },
  /* raíces con espinas que salen del suelo y aprietan */
  natura({ n, g, R, L, pon }, t) {
    const K = brota(t, .42, .74), N = g ? 7 : 5;
    for (let i = 0; i < N; i++) { const lado = i & 1 ? 1 : -1, x0 = lado * n * (.2 + (i >> 1) * .15 + rn(i, 1) * .06), T = n * (1.02 - (i >> 1) * .13) * (g ? 1.12 : .92) * K, gr = n * .058 * (1.25 - (i >> 1) * .15); let x = x0, y = -4, a = lado * .25;
      for (let v = 0; v < T; v++) { const f = v / T; a += (-lado * (.5 + f * 1.15) * Math.sin(v * .043 + i) - a) * .05 - (x / n) * .012; x += Math.sin(a); y += Math.cos(a); const r = gr * (1 - f * .78) + .8;
        for (let u = -r - 1.4; u <= r + 1.4; u += .7) { const X = x + u * Math.cos(a), Y = y - u * Math.sin(a), e = u / r; pon(X, Y, Math.abs(u) > r ? L : e < -.6 ? R[1] : e < -.25 ? R[2] : e < .35 ? R[3] : R[4]); }
        if (v % 17 === 8 && f < .9) { const z = v % 34 < 17 ? 1 : -1; for (let k = 0; k < 9; k++) for (let j = -(8 - k) / 3; j <= (8 - k) / 3; j++) { const X = x + z * (r + k) * Math.cos(a) + j * Math.sin(a), Y = y - z * (r + k) * Math.sin(a) + j * Math.cos(a) + k * .5; pon(X, Y, k > 6 ? R[0] : k > 3 ? R[2] : R[3]); } }
        if (v % 44 === 30 && f > .3) { const z = v % 52 < 26 ? -1 : 1; for (let k = 0; k < 13; k++) { const m = Math.sin(k / 12 * 3.1) * 4.4; for (let j = -m; j <= m; j++) pon(x + z * (r + k), y + j + k * .4, Math.abs(j) > m - 1 ? R[4] : j > 0 ? R[1] : R[2]); } } } }
  },
  /* rayo que baja del cielo con ramas; cada tres cuadros cae otro */
  rayo({ n, g, alto, R, q, blanco, pon }, t) {
    const v = OPTS.calm ? 1 : q / 3 | 0, vivo = OPTS.calm || q % 3 < 2, apaga = t > .8; const traza = (x, y, a, fin, r, s, rama) => { let k = 0; while (y > fin && k++ < 90) { const L = 7 + rn(k, s) * 13, d = a + (rn(k + 40, s) - .5) * 1.9, X = rama ? x + Math.sin(d) * L : lerp(x + Math.sin(d) * L, 0, .13 + (1 - y / alto) * .12), Y = y - Math.max(3, Math.cos(d) * L); for (let z = 0; z <= L * 1.4; z++) { const e = z / (L * 1.4), px = lerp(x, X, e), py = lerp(y, Y, e), G = r * (apaga ? .5 : 1); for (let u = -G - 3; u <= G + 3; u++) { const m = Math.abs(u); if (m > G + 1 && (Math.round(px + u) + Math.round(py) & 1)) continue; pon(px + u, py, m > G + 1 ? R[3] : m > G ? R[2] : m > G * .55 ? R[1] : blanco); } } if (!rama && k % 4 === 2 && y > alto * .16) traza(X, Y, (rn(k, s + 9) > .5 ? 1 : -1) * 1.1, Y - n * .26 * (.6 + rn(k, s)), r * .36, s + k, 1); x = X; y = Y; } };
    if (vivo) for (let i = 0; i < (g ? 3 : 1); i++) traza((rn(v, i + 3) - .5) * n * (i ? 1.5 : .5), alto, 0, 0, (g ? 4.4 : 3) * (i ? .5 : 1), 11 + v * 7 + i * 31);
    const r = n * (.16 + t * .3); for (let i = 0; i < 150; i++) { const a = i * .0419, z = r * (.86 + rn(i, q) * .3); pon(Math.cos(a) * z, 3 + Math.sin(a) * z * .25, i % 3 ? R[1] : blanco); pon(Math.cos(a) * z, 4 + Math.sin(a) * z * .25, R[2]); }
    for (let i = 0; i < 9; i++) { const a = rn(i, v + 60) * 3.14, z = n * (.1 + rn(i, v + 61) * .34); let x = Math.cos(a) * z, y = Math.sin(a) * z * .8 + 6; for (let k = 0; k < 13; k++) { x += (rn(k, i + v) - .5) * 5; y += (rn(k + 20, i + v) - .3) * 3; pon(x, y, blanco); pon(x + 1, y, R[1]); } }
  },
  /* abanico de cristales; al final se quiebran */
  hielo(o, t) {
    const { n, g, pon, R, blanco } = o, C = g ? [[-1.02, .62, .11], [1.02, .6, .11], [-.7, .84, .13], [.72, .86, .13], [-.36, 1.06, .15], [.4, 1.02, .15], [0, 1.24, .18]] : [[-.8, .56, .1], [.8, .54, .1], [-.38, .8, .13], [.44, .76, .13], [.02, .98, .15]], roto = clamp((t - .64) / .36, 0, 1);
    if (roto < .5) C.forEach(([a, l, w], i) => { const k = brota(clamp(t * 2.2 - i * .06, 0, .6), .3, 2); pico(o, Math.sin(a) * n * .13, -5, a * .82, n * l * k * (1 - roto * .5), n * w * .62 * (.5 + k * .5), 0, i + 2); });
    if (roto > 0) for (let i = 0; i < 46; i++) { const a = rn(i, 21) * 3.4 - .13, v = n * (.25 + rn(i, 22) * .75), x = Math.cos(a) * v * (.45 + roto * .6), y = Math.sin(a) * v * (.6 + roto * .25) - roto * roto * n * .4; if (y < 0) continue; const s = (2 + rn(i, 23) * 6) * (1 - roto * .5); for (let k = -s; k <= s; k++) for (let j = -(s - Math.abs(k)) * .5; j <= (s - Math.abs(k)) * .5; j++) pon(x + j, y + k, j < 0 ? blanco : k > 0 ? R[1] : R[2]); }
    for (let i = 0; i < 50; i++) { const a = rn(i, 31) * 6.28, z = n * (.3 + rn(i, 32) * .3) * Math.min(1, t * 4); if (t < .85) { pon(Math.cos(a) * z, 2 + Math.sin(a) * z * .2, i & 1 ? R[0] : R[1]); pon(Math.cos(a) * z + 1, 2 + Math.sin(a) * z * .2, R[1]); } }
  },
  /* columnas de roca que revientan el piso; en las fuertes también llueven peñas */
  tierra(o, t) {
    const { n, g, pon, R, L, alto } = o, C = g ? [[-.62, .5, .16], [.64, .54, .16], [-.36, .78, .18], [.34, .72, .19], [0, 1, .22]] : [[-.5, .4, .14], [.46, .46, .15], [-.05, .76, .19]];
    C.forEach(([x, l, w], i) => { const k = brota(clamp(t * 1.15 - i * .05, 0, 1), .2, .74); pico(o, x * n * .62, -6, x * .5, n * l * k, n * w * .62, 1, i * 7 + 3); });
    const N = g ? 16 : 9; for (let i = 0; i < N; i++) { const T = clamp(t * 1.3 - rn(i, 41) * .2, 0, 1), lluvia = g && i < 7, x = (rn(i, 42) - .5) * n * (lluvia ? 1.3 : .7 + T * 1.5), y = lluvia ? alto * (1 - T * 1.5) : Math.sin(T * 3.14) * n * (.4 + rn(i, 43) * .7), r = (lluvia ? 8 : 3) + rn(i, 44) * (lluvia ? 9 : 5); if (y < 0 || T <= 0 || T >= 1) continue; for (let v = -r - 1; v <= r + 1; v++) for (let u = -r - 1; u <= r + 1; u++) { const d = Math.hypot(u, v * 1.1) + (rn(Math.atan2(v, u) * 3 + 9 | 0, i) - .5) * r * .4; if (d > r + 1) continue; pon(x + u, y + v, d > r ? L : u * .7 - v < -r * .55 ? R[1] : u * .7 - v < 0 ? R[2] : u - v < r * .8 ? R[3] : R[4]); } }
  },
  /* remolino */
  viento({ n, g, R, L, q, blanco, pon }, t) {
    const K = brota(t, .3, .7), H = n * (g ? 1.25 : .98) * K; for (let y = 0; y < H; y++) { const f = y / H, W = n * (g ? .44 : .33) * (.13 + f ** 1.25 * .87), cx = Math.sin(y * .035 - q * .9) * n * .06 * (1 - f * .5); for (let x = -W; x <= W; x++) { const e = x / W, prof = Math.sqrt(1 - e * e), giro = Math.sin(y * .17 + prof * 2.6 + e * 1.3 + q * 2.2) + (vn(x * .06 + q, y * .13) - .5) * 1.1; if (Math.abs(e) > .96 && giro > -.2) { pon(cx + x, y, L); continue; } if (giro < -.55 + (t > .7 ? (t - .7) * 4 : 0)) continue; pon(cx + x, y, giro > 1.02 ? blanco : giro > .74 ? R[1] : giro > .35 ? R[2] : giro > -.05 ? R[3] : (Math.round(x) + y & 1) ? R[4] : 0) } }
    for (let i = 0; i < 22; i++) { const a = rn(i, 51) * 6.28 + q * .9, f = rn(i, 52), z = n * (.22 + f * .42), x = Math.cos(a) * z, y = f * H * 1.02 + Math.sin(a) * z * .22; if (y > 0) for (let k = 0; k < 9; k++) pon(x + k, y + (k > 4 ? 1 : 0), i & 1 ? blanco : R[1]); }
  },
  /* columna de luz con estrellas que caen */
  luz({ n, g, alto, R, q, blanco, pon }, t) {
    const A = n * (g ? .3 : .19) * (t < .16 ? t / .16 * .2 : t < .3 ? .2 + (t - .16) / .14 * .95 : t < .62 ? 1.1 : Math.max(0, 1.1 * (1 - (t - .62) / .38) ** 1.4)), pie = t < .2 ? alto * (1 - t * 5) : 0;
    for (let y = pie | 0; y < alto; y++) { const W = A * (1 + .1 * Math.sin(y * .02 + q)) + (y < 14 ? (14 - y) * .9 * Math.min(1, A / 10) : 0); for (let x = -W * 1.5; x <= W * 1.5; x++) { const d = Math.abs(x) / (W || 1), z = vn(x * .16, y * .012 + q * .5); if (d > 1) { if ((Math.round(x) + y) & 1 || d > 1.16) continue; pon(x, y, R[2]); continue; } const v = d + (z - .5) * .5; pon(x, y, v < .5 ? blanco : v < .72 ? R[1] : v < .9 ? R[2] : (x + y & 1) ? R[3] : R[2]); } }
    const E = g ? 12 : 7; for (let i = 0; i < E; i++) { const T = (t * 1.5 + rn(i, 61)) % 1, x = (rn(i, 62) - .5) * n * 1.15, y = alto * .9 * (1 - T), r = 4 + rn(i, 63) * 7; for (let k = -r; k <= r; k++) { const m = Math.abs(k) < r * .3 ? 1 : 0; for (let j = -m; j <= m; j++) { pon(x + k, y + j, blanco); pon(x + j, y + k * 1.6, blanco); } } for (let k = r; k < r + 26; k++) if (k & 1) pon(x, y + k * 1.4, R[2]); }
    const r = n * .42 * Math.min(1, t * 4) * (t > .7 ? 1 - (t - .7) : 1); for (let i = 0; i < 200; i++) { const a = i * .0314 + t * 2; pon(Math.cos(a) * r, 3 + Math.sin(a) * r * .24, i % 5 ? R[2] : blanco); if (i % 25 < 2) for (let k = 0; k < 9; k++) pon(Math.cos(a) * r, 3 + Math.sin(a) * r * .24 + k, k < 4 ? blanco : R[1]); }
  },
  /* esfera negra que jala todo y tres garras que la abren */
  sombra({ n, g, R, L, q, blanco, pon }, t) {
    const y0 = n * .5, r = n * (g ? .4 : .27) * (t < .5 ? 1 - (1 - t * 2) ** 2 : Math.max(0, 1 - ((t - .5) * 2) ** 3)), negro = u32('#07040e');
    for (let y = -r * 1.5; y <= r * 1.5; y++) for (let x = -r * 1.5; x <= r * 1.5; x++) { const d = Math.hypot(x, y) / (r || 1), a = Math.atan2(y, x), z = vn(a * 3.2 + 12 + q * .35, d * 2.2 - q * .5), b = d + (z - .5) * .5; if (b > 1.22) continue; pon(x, y0 + y, b < .74 ? negro : b < .84 ? L : b < .93 ? R[3] : b < 1.02 ? R[2] : b < 1.08 ? R[0] : (x + y & 1) ? R[3] : 0); }
    for (let i = 0; i < (g ? 16 : 10); i++) { const a = i * 6.283 / (g ? 16 : 10) + q * .16, F = clamp(1.35 - t * 1.5, 0, 1), z0 = r + n * .5 * F; for (let k = 0; k < 24; k++) { const z = z0 + k * 1.2, A = a + k * .018, m = 1.6 * (1 - k / 24); for (let j = -m; j <= m; j++) pon(Math.cos(A) * z, y0 + Math.sin(A) * z + j, k < 6 ? R[1] : R[3]); } }
    if (t > .3 && t < .9) for (let i = -1; i <= 1; i++) { const G = n * (g ? .72 : .52), a = clamp((t - .3 - i * .03) * 5, 0, 1), b = clamp((t - .56) * 3.4, 0, 1); for (let k = b * G * 2; k < a * G * 2; k++) { const f = k / (G * 2), m = Math.sin(f * 3.14) * (g ? 6.5 : 4.6), x = G * .8 - k * .8 + i * n * .17, y = y0 + G - k + Math.sin(f * 3.14) * n * .1; for (let j = -m - 1; j <= m + 1; j++) pon(x + j, y + j * .5, Math.abs(j) > m ? R[4] : Math.abs(j) > m * .55 ? R[2] : j < 0 ? blanco : R[0]); } }
  },
  /* espadas de ánima que caen y se clavan alrededor */
  forja(o, t) {
    const { n, g, alto, R, L, blanco, pon } = o, N = g ? 7 : 4;
    for (let i = 0; i < N; i++) { const T = clamp(t * 2.7 - i * .15, 0, 1), sale = clamp((t - .78) / .22, 0, 1), x0 = (i - (N - 1) / 2) * n * (g ? .21 : .27), a = -x0 / n * .6, H = n * (.62 + (i & 1) * .14), y0 = lerp(alto + H * .2, -H * .12, T * T); if (T <= 0) continue; const s = Math.sin(a), c = Math.cos(a), xx = x0 - s * (y0 + 9) * .8;
      for (let v = 0; v < H; v++) { const f = v / H, hoja = f < .74, W = hoja ? (f < .16 ? f / .16 : 1) * n * .05 : f < .79 ? n * .11 : f < .95 ? n * .02 : n * .04; for (let u = -W - 1; u <= W + 1; u++) { const X = xx + u * c + v * s, Y = y0 + v * c - u * s; if (Y < -4 || sale && rn(u + 30 | 0, v + i) < sale * 1.2) continue; const e = u / W, k = Math.abs(u) > W ? L : hoja ? (e < -.3 ? blanco : e < .15 ? R[1] : e < .3 ? R[4] : R[2]) : e < 0 ? R[2] : R[3]; pon(X, Y, k); } }
      if (T < 1) for (let k = 0; k < 46; k++) if (k & 1) { pon(xx + s * (H + k), y0 + c * (H + k), k < 14 ? blanco : R[1]); pon(xx + s * (H + k) + 3, y0 + c * (H + k) + 5, R[2]); } else if (t < .75) for (let k = 0; k < 8; k++) pon(xx + (rn(k, i) - .5) * 22, 1 + rn(k + 9, i) * 6, R[1]); }
  }
};
