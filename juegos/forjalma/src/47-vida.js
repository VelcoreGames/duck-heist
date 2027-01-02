/* ============================================================
   MÓDULO 47 · VIDA: los aldeanos trabajan, se encierran de noche
   y hablan de lo que hiciste.
   · Un vecino es una persona del mapa con oficio: { oficio, ruta, casa, ronda }.
     De día está en lo suyo; al caer la noche camina a su puerta y se encierra.
   · Quienes dan encargos o mueven la historia se quedan afuera, con un farol:
     la noche nunca te cierra el paso.
   ============================================================ */
/* ---------- Lo que traen en las manos ---------- */
const CABO = ['#b88858', '#7c5434'], FIERRO_V = ['#c8ccd4', '#7c8290'], BORDE_V = '#120e16';
/* una raya de pixel fino con orilla */
function trazo(cx, x0, y0, x1, y1, w, [luz, sombra]) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2)), va = (d, c, g) => { cx.fillStyle = c; for (let i = 0; i <= n; i++) cx.fillRect(par(x0 + (x1 - x0) * i / n - g / 2 + d), par(y0 + (y1 - y0) * i / n - g / 2 + d), g, g); };
  va(0, BORDE_V, w + 1); va(0, sombra, w); va(-.25, luz, Math.max(.5, w - .5));
}
/* cada oficio: cuánto dura una vuelta, cuándo pega y qué se oye */
const OFICIO = {
  martillo: { ms: 1000, pega: .62, suena: 'clavo', c: '#d8b070', mano: 7, cabeza: [2, 4] }, yunque: { ms: 1250, pega: .62, suena: 'martillo1', c: '#ffc060', mano: 7, cabeza: [2.5, 4.5] },
  hacha: { ms: 1700, pega: .7, suena: 'hachazo', c: '#c89058', mano: 10, cabeza: [3, 4], baja: -.05 }, pico: { ms: 1500, pega: .68, suena: 'picazo', c: '#c8b8a0', mano: 10, cabeza: [1.5, 8] }, pala: { ms: 2200, pega: .55, suena: 'palada', c: '#6c5444' },
  escoba: { ms: 1100, pega: .5, suena: 'barrido', c: '#a89c90' }, pesca: { ms: 5200, pega: .9, suena: 'chapuzon' }, red: { ms: 900, pega: .5 }, rezo: { ms: 9000 }, costal: { ms: 1000 }, cubeta: { ms: 1000 }, ronda: { ms: 1000 }
};
Object.assign(SUELTO, {
  clavo: (A, t) => { A.hiss(t, .03, { v: .3, f: 1500, type: 'bandpass' }); A.tone(300, t, .06, { tri: 1, v: .26, slide: 170 }); }, martillo1: (A, t) => { A.tone(1720, t, .36, { w: 0, v: .07 }); A.tone(2490, t, .2, { w: 0, v: .035 }); A.hiss(t, .03, { v: .2, f: 3200 }); },
  hachazo: (A, t) => { A.hiss(t, .05, { v: .4, f: 900, type: 'bandpass' }); A.tone(170, t, .12, { tri: 1, v: .4, slide: 80 }); }, picazo: (A, t) => { A.tone(1300, t, .07, { w: 0, v: .07 }); A.hiss(t, .07, { v: .3, f: 1700, type: 'bandpass' }); },
  palada: (A, t) => { A.hiss(t, .2, { v: .24, f: 1100, type: 'bandpass', slide: 500 }); A.hiss(t + .5, .16, { v: .16, f: 400, type: 'lowpass' }); }, barrido: (A, t) => A.hiss(t, .34, { v: .12, f: 2400, type: 'bandpass', slide: 3800, q: .8 }),
  chapuzon: (A, t) => { A.tone(300, t, .12, { tri: 1, v: .2, slide: 520 }); A.hiss(t, .18, { v: .1, f: 1500, type: 'bandpass' }); }
});
/* la herramienta encima de la persona; f: 0 a 1 dentro de la vuelta */
function faena(cx, e, X, Y, f, T) {
  const o = OFICIO[e.oficio], s = e.dir === 'left' ? -1 : 1, hx = X + 8 + s * 4.5, hy = Y + 4, piel = SKINS[e.look.skin][0], puno = (x, y) => { cx.fillStyle = BORDE_V; cx.fillRect(par(x - 1.5), par(y - 1.5), 3, 3); cx.fillStyle = piel; cx.fillRect(par(x - 1), par(y - 1), 2, 2); };
  if (o.cabeza) {
    const q = o.pega, B = o.baja ?? .35, a = f < q - .12 ? -1.25 - Math.sin(Math.min(1, f / (q - .12)) * 1.57) * .4 : f < q ? -1.65 + (f - q + .12) / .12 * (B + 1.65) : B - Math.max(0, (f - q - .1) / (.9 - q)) * (B + 1.25), ex = hx + s * Math.cos(a) * o.mano, ey = hy + Math.sin(a) * o.mano, [g, l] = o.cabeza, nx = -Math.sin(a) * s, ny = Math.cos(a);
    trazo(cx, hx, hy, ex, ey, 1.5, CABO); if (e.oficio === 'hacha') trazo(cx, ex + nx * .5, ey + ny * .5, ex + nx * l, ey + ny * l, g, FIERRO_V); else trazo(cx, ex - nx * l / 2, ey - ny * l / 2, ex + nx * l / 2, ey + ny * l / 2, g, FIERRO_V); puno(hx, hy);
  } else if (e.oficio === 'escoba') {
    const k = Math.sin(f * 6.283) * 4, bx = X + 8 + s * 6 + k, by = Y + 15; trazo(cx, X + 8 + s * 2, Y - 3, bx, by - 3, 1.5, CABO); cx.fillStyle = BORDE_V; cx.fillRect(par(bx - 3.5), par(by - 3.5), 7, 4.5); cx.fillStyle = '#c8a050'; cx.fillRect(par(bx - 3), par(by - 3), 6, 3.5); cx.fillStyle = '#8c6c30'; for (let i = 0; i < 3; i++) cx.fillRect(par(bx - 2.5 + i * 2), par(by - 2), .5, 2.5); for (const q of [.33, .58]) puno(X + 8 + s * 2 + (bx - X - 8 - s * 2) * q, Y - 3 + 15 * q);
  } else if (e.oficio === 'pala') {
    const q = f < .5 ? f * 2 : 1 - (f - .5) * 2, bx = X + 8 + s * (8 + q * 3), by = Y + 9 + q * 5; trazo(cx, X + 8 + s * 2, Y - 2 + q * 3, bx, by, 1.5, CABO); trazo(cx, bx, by, bx + s * 2, by + 3, 4, FIERRO_V); puno(X + 8 + s * 3.5, Y + 1 + q * 3); puno(X + 8 + s * 6, Y + 5 + q * 4);
  } else if (e.oficio === 'pesca') {
    const jala = f > .9 ? (f - .9) * 10 : 0, px_ = X + 8 + s * 17, py = Y - 8 - jala * 4, wx = X + 8 + s * 20, wy = Y + 14 + (OPTS.calm ? 0 : Math.sin(T / 500)); trazo(cx, hx, hy + 1, px_, py, 1, CABO); cx.fillStyle = 'rgba(230,236,240,.7)'; for (let i = 0; i <= 20; i++) cx.fillRect(par(px_ + (wx - px_) * (i / 20) ** .5), par(py + (wy - py) * i / 20), .5, .5); cx.fillStyle = BORDE_V; cx.fillRect(par(wx - 1.5), par(wy - 1.5), 3, 3); cx.fillStyle = '#d84838'; cx.fillRect(par(wx - 1), par(wy - 1), 2, 1); cx.fillStyle = '#f0ece4'; cx.fillRect(par(wx - 1), par(wy), 2, 1); puno(hx, hy + 1);
  } else if (e.oficio === 'red') { const k = Math.sin(f * 6.283) * 1.5; puno(X + 8 + s * 6, Y + 3 + k); puno(X + 8 + s * 6.5, Y + 7 - k); trazo(cx, X + 8 + s * 6, Y + 3 + k, X + 8 + s * 9, Y + 1 + k, .5, FIERRO_V); }
}
/* lo que se carga al caminar */
function bulto(cx, e, X, Y) {
  const s = e.dir === 'left' ? -1 : 1, b = e.mv && (e.tt * 2 | 0) ? .5 : 0;
  if (e.oficio === 'costal') { const x = X + 8 - (e.dir === 'up' || e.dir === 'down' ? 4 : s * 4), y = Y - 3 - b; for (const [g, c] of [[1, BORDE_V], [0, '#9c8460']]) { cx.fillStyle = c; cx.fillRect(par(x - 5 - g / 2), par(y - 3 - g / 2), 10 + g, 7 + g); cx.fillRect(par(x - 4 - g / 2), par(y - 4 - g / 2), 8 + g, 9 + g); } cx.fillStyle = '#c0a87c'; cx.fillRect(par(x - 4), par(y - 3.5), 6, 1.5); cx.fillStyle = '#6c5840'; cx.fillRect(par(x - 4), par(y + 3), 8, 1.5); cx.fillRect(par(x + 1), par(y - 1), .5, 3); }
  if (e.oficio === 'cubeta') for (const d of e.dir === 'left' || e.dir === 'right' ? [s] : [-1, 1]) { const x = X + 8 + d * 8, y = Y + 9 - b; cx.fillStyle = BORDE_V; cx.fillRect(par(x - 3), par(y - .5), 6, 6); cx.fillRect(par(x - 2.5), par(y - 3.5), .5, 3); cx.fillRect(par(x + 2), par(y - 3.5), .5, 3); cx.fillRect(par(x - 2), par(y - 4), 4, .5); cx.fillStyle = '#8c5c38'; cx.fillRect(par(x - 2.5), par(y + .5), 5, 4.5); cx.fillStyle = '#b88454'; cx.fillRect(par(x - 2.5), par(y + .5), 1.5, 4.5); cx.fillStyle = '#5c6470'; cx.fillRect(par(x - 2.5), par(y + 2), 5, .5); cx.fillStyle = '#78b0c8'; cx.fillRect(par(x - 2), par(y), 4, 1); }
}
const farol = (cx, x, y, T) => { cx.fillStyle = BORDE_V; cx.fillRect(par(x - 2.5), par(y - 4), 5, 7); cx.fillRect(par(x - 1), par(y - 6), 2, 2); cx.fillStyle = '#6c6470'; cx.fillRect(par(x - 2), par(y - 4), 4, 1); cx.fillRect(par(x - 2), par(y + 2), 4, .5); cx.fillStyle = OPTS.calm || T % 700 < 480 ? '#ffd070' : '#ffb850'; cx.fillRect(par(x - 2), par(y - 3), 4, 5); cx.fillStyle = '#fff6c8'; cx.fillRect(par(x - 1), par(y - 1.5), 1.5, 2.5); };

/* ---------- Lo que se dice de ti ---------- */
const RUMOR_J = { garra: 1, doscaras: 1, ancla: 1, hollin: 1, pala: 1, invierno: 1, urraca: 1, mediodia: 1, capataz: 1 }, RUMOR_C = { vera: 1, silvana: 1, nerea: 1, ignar: 1, tarek: 1, eira: 1, zenon: 1, aurelio: 1 };
const Fama = {
  /* los últimos primero; las banderas se guardan en el orden en que pasaron */
  de: p => Object.keys(G.flags).filter(k => k.startsWith(p) && G.flags[k]).map(k => k.slice(p.length)).reverse(),
  muertos() { return this.de('muerto_').filter(t => TR[t]); },
  vivos() { return this.de('t_').filter(t => TR[t] && !TR[t].boss && clanDe(t) && !Clanes.muerto(t) && !G.flags['paz_' + t]); },
  /* 0 miedo · 1 recelo · 2 nadie te conoce · 3 te quieren */
  nivel() { const m = G.clanes.m || 0; return m >= 3 ? 0 : m ? 1 : this.vivos().length + emblems() * 2 >= 4 ? 3 : 2; },
  /* todo lo que se puede contar de ti hoy */
  noticias() {
    const F = G.flags, o = []; if (F.fin) return ['Dicen que la Primera Fragua está fría. Fría, fría. Alguien metió la mano.', 'Mi hijo dejó su cuchillo en la mesa y se le olvidó. Se le olvidó. ¿Tú sabes lo que es eso?', 'Quitamos las tablas de las ventanas. Las voy a guardar. Uno nunca sabe.', ...ecos()];
    const M = this.muertos().slice(0, 3).map(t => corto(TR[t].n)), V = this.vivos().slice(0, 3).map(t => corto(TR[t].n)), C = (G.clanes.m || 0);
    if (M[0]) o.push(`Ya supimos lo de ${M[0]}. Aquí no se te va a decir nada. Tampoco se te va a olvidar.`, `¿Es cierto que ${M[0]} ya había bajado las manos?`); if (M[1]) o.push(`Primero ${M[1]}. Luego ${M[0]}. Yo ya no pregunto quién sigue.`); if (C > 4) o.push(`Van ${C}. Alguien las marca con carbón en la pared del pozo. Yo no fui.`);
    if (V[0]) o.push(`Pasó ${V[0]} con el brazo vendado. Dijo que le ganaste y que luego guardaste el arma. No supo qué hacer con eso.`); if (V[1] && !M[0]) o.push(`${V[0]} y ${V[1]} siguen vivos porque tú quisiste. Eso se platica más de lo que crees.`);
    for (const t of this.de('t_')) { if (RUMOR_C[t] && TR[t]) o.push(`Dicen que los ojos de ${corto(TR[t].n).split(',')[0]} ya no están rojos. Que lo primero que pidió fue agua.`); if (RUMOR_J[t] && TR[t]) o.push(`A ${corto(TR[t].n).split(',')[0]} nadie le había ganado. Anoche brindamos. Bajito, pero brindamos.`); if (o.length > 9) break; }
    for (const f of FAM_IDS) { const v = Clanes.nivel(f); if (v === 4) o.push(`Vino gente del ${CLAN[f].n} a componer el techo. No cobraron. Dijeron que era por ti.`); if (!v) o.push(`Gente del ${CLAN[f].n} preguntó por qué camino andas. Traían las armas afuera. Les dije que no sé.`); }
    return o.concat(ecos());
  }
};
const MURMULLO = {
  miedo: ['No mires. Sigue trabajando.', 'Ya viene. Ya viene.', 'Que no me hable. Que no me hable.', 'Esconde al niño.'],
  recelo: ['Dicen que hay una tumba nueva.', '¿Le viste las manos?', 'Habla bajo. Te va a oír.', 'Antes saludaba.'],
  nadie: ['Otra cara nueva. A ver cuánto dura.', 'Trae acero. Mejor.', 'Camina como su abuelo.', 'No se ve tan fuerte.'],
  quiere: ['Anoche dormí seis horas. Seis.', 'Ahí va. Te dije que iba a regresar.', 'Que regreses. Nada más eso.', 'Guárdale pan.'],
  ocaso: ['Ya va a oscurecer. Apúrenle.', 'Adentro. Adentro todos.', 'Cuenten a los niños.', 'Hoy cierro yo.'],
  ventana: ['Apaga eso. Se ve desde afuera.', '¿Tocaron? No abras.', 'Shh. Hay pasos.', 'Uno, dos, tres... Falta uno.'],
  ronda: ['Todo quieto. No me gusta.', 'Once puertas. Once cerradas.', '¿Quién anda? Ah. Tú.'], paz: ['¡Hoy hay pan!', 'Ya ni cierro la puerta.', '¿Te quedas a cenar?', 'Qué raro es el silencio cuando es bueno.']
};
/* a: en guerra; p: en la paz */
const VECINO = {
  fermin: { nom: 'Fermín, carpintero', a: ['Antes hacía mesas. Luego cunas. Este año, puras cajas largas.', 'De noche no clavo. De noche el martillo les dice dónde estamos.'], p: ['Es una cuna. La primera en cuatro años. No le digas a nadie que lloré.'] },
  nieves: { nom: 'Nieves, leñadora', a: ['Esta hacha no me habla. La de mi cuñado sí le hablaba. Hasta que un día le contestó.', 'Corto de más. Si amanece sin que nadie haya salido, sobró leña. Es la mejor noticia que hay.'], p: ['Ahora corto nada más para el frío. Me sobra la tarde. No sé qué se hace con una tarde.'] },
  petronila: { nom: 'Petronila, la de la escoba', a: ['Barro la ceniza. Mañana va a haber otra vez. Barro de todos modos.', 'Encontré un diente ayer. Chiquito. Lo guardé, por si alguien pregunta.'], p: ['¡Polvo! Mira. Polvo de verdad, del bueno, de camino.'] },
  chayo: { nom: 'Chayo, la del agua', a: ['El pozo sigue limpio. Lo pruebo yo primero cada mañana. No tengo hijos, por eso.', 'Siete casas me abren. Antes eran veintidós. Cargo lo mismo, para no perder la costumbre.'], p: ['Volvieron a pedirme agua en la casa azul. Me temblaron las cubetas.'] },
  evaristo: { nom: 'Evaristo', a: ['No son míos. Pero no tenían a nadie que viniera.', 'Les cuento cómo estuvo el día. Ellos no me interrumpen.'], p: ['Ya les conté que se acabó. Me quedé otro rato, por si querían oírlo dos veces.'] },
  ciriaca: { nom: 'Ciriaca, la ronda', a: ['Vete a dormir. Yo cuento las puertas.', 'Si me ves con los ojos rojos no me hables. Corre, y toca la campana tres veces.', 'Mi marido también hacía la ronda. Por eso la hago yo.'], p: ['Ya no hay ronda.'] },
  macario: { nom: 'Macario, pescador', a: ['Ayer saqué una bota. Con las agujetas amarradas. La regresé.', 'Los peces siguen viniendo. No sé qué comen allá abajo. Prefiero no saber.'], p: ['Picó uno. Uno normal. Con su cara de pescado y todo.'] },
  amparo: { nom: 'Amparo, la de las redes', a: ['Coso la red de mi hermano. Cada que la termino le encuentro otro hoyo. Yo creo que los hago yo.', 'Una red es puro hueco amarrado. Como este puerto.'], p: ['Mi hermano se fue a pescar hoy. Con esta red. Ya casi es hora de que vuelva. Va a volver.'] },
  bruno: { nom: 'Bruno, cargador', a: ['Peso lo mismo que este costal. Lo sé porque un día se cayeron los dos.', 'Si es sal, me pagan. Si es gente, no cobro.'], p: ['Hoy cargué naranjas. ¡Naranjas! Me olí las manos todo el día.'] },
  delfina: { nom: 'Delfina, la ronda del muelle', a: ['Si oyes que cantan debajo del muelle, tápate los oídos y cuéntame un chiste.', 'Prendo el farol grande cada noche. Ya no espero a nadie. Pero imagínate que sí.'], p: ['Ya no hay ronda.'] },
  ovidio: { nom: 'Ovidio, herrero de banqueta', a: ['Hago clavos. Nada más clavos. Un clavo no le ha hecho daño a nadie.', 'Cada golpe lo cuento en voz alta. Si dejo de contar, que alguien me quite el martillo.'], p: ['Me pidieron una campana. Nunca he hecho una. Ya llevo tres feas.'] },
  renata: { nom: 'Renata, carbonera', a: ['El horno pide carbón aunque no haya nadie trabajando. Nadie me dijo que parara. Me da miedo preguntar.', 'Veinte costales al día. Las manos ya no me salen blancas.'], p: ['El carbón es para la sopa. Para pura sopa. Qué descanso.'] },
  fidel: { nom: 'Fidel, minero', a: ['Pico aquí arriba. Abajo no bajo. Abajo contestan.', 'Mi papá sacó plata de aquí. Yo saco piedras, y de las piedras saco para comer.'], p: ['Volví a bajar. Grité mi nombre y nada más se oyó mi nombre.'] },
  lupe: { nom: 'Lupe, cargadora', a: ['Llevo mantas a los de la mina. Algunos ya no las piden. Se las dejo igual.', 'Por aquí pasaban carretas. Ahora paso yo.'], p: ['Ya llegan las carretas otra vez. Las saludo a todas. Me ven raro.'] },
  adela: { nom: 'Adela', a: ['Veinte años barriendo este patio. He visto entrar a todos los campeones. Salir, he visto a menos.', 'El polvo no sabe de clanes. Cae parejo.'], p: ['Hoy entraron niños corriendo. Con lodo. Qué hermosura de lodo.'] },
  saturno: { nom: 'Saturno, sepulturero', a: ['Cavo antes de que hagan falta. Así no hago esperar a nadie.', 'Esta es de mi medida. Me gusta saber que ya está.'], p: ['Estoy tapando las que sobraron. En la mía planté calabazas.'] },
  tula: { nom: 'Tula, leñadora', a: ['Aquí arriba el rayo parte los árboles. Yo nada más recojo.', 'Si truena y no ves luz, no fue el cielo.'], p: ['Hace una semana que no truena. Me asomo a ver si sigue ahí la tormenta. La extraño un poco.'] }
};
const TEMOR = ['Tengo dos hijos. Por favor.', 'Aquí no hay nada que te sirva. Te lo juro.', 'Ya sé quién eres. Ya me voy. Ya me voy.', 'Mira. Las manos vacías. Mira.'];
TALK.vecino = async (W, e) => {
  const V = VECINO[e.quien], paz = !EN_GUERRA(), yo = paz ? V.p : V.a; e.dicho = (e.dicho ?? (e.x + e.y)) + 1; if (!paz && Fama.nivel() === 0) return say(pick(TEMOR), V.nom);
  const N = Fama.noticias(), cuenta = N.length && e.dicho % 2; if (!cuenta) return say(yo[(e.dicho >> 1) % yo.length], V.nom); const o = Vida.oido ||= []; let s = N.find(n => !o.includes(n)); if (!s) { Vida.oido = []; s = N[0]; } Vida.oido.push(s); return say(s, V.nom);
};
TALK.durmiendo = async () => say(pick(['Duerme con los zapatos puestos. Todos aquí duermen con los zapatos puestos.', 'Tiene la mano cerrada alrededor de una cuchara. Por si acaso.', 'Dice un nombre entre sueños. No es el suyo.']));

/* ---------- Quién vive dónde ---------- */
{
  const pone = (mapa, quien, x, y, dir, oficio, look, casa, o = {}) => MAPS[mapa].E('npc', x, y, { look, dir, talk: 'vecino', vecino: 1, quien, oficio, casa, ...o }), deja = (mapa, x, y, dib, text) => MAPS[mapa].E('sign', x, y, { dib, text });
  pone('aldea', 'fermin', 28, 8, 'right', 'martillo', L(2, 4, 4, 4), [24, 10]); deja('aldea', 29, 8, 'caballete', 'Tablas cortadas a la medida de una persona.');
  pone('aldea', 'nieves', 4, 23, 'right', 'hacha', L(1, 3, 3, 2), [24, 22]); deja('aldea', 5, 23, 'tocon', 'Leña recién cortada. Huele a resina.');
  pone('aldea', 'petronila', 24, 13, 'right', 'escoba', L(0, 1, 4, 3), [24, 22], { ruta: [[24, 13], [27, 13]] });
  pone('aldea', 'chayo', 15, 14, 'right', 'cubeta', L(3, 1, 1, 6), [24, 10], { ruta: [[15, 14], [6, 13], [15, 14], [27, 14]] });
  pone('aldea', 'evaristo', 29, 24, 'right', 'rezo', L(1, 0, 4, 7), [24, 22]);
  pone('aldea', 'ciriaca', 14, 11, 'down', 'ronda', L(2, 3, 1, 5), [24, 10], { noche: 1, ruta: [[14, 11], [19, 11], [19, 16], [14, 16]], armas: [{ f: 'lanza', t: ['forja'], st: 0 }] });
  pone('puerto', 'macario', 20, 24, 'left', 'pesca', L(2, 5, 4, 1), [22, 13]);
  pone('puerto', 'amparo', 12, 19, 'right', 'red', L(3, 1, 1, 0), [11, 13]); deja('puerto', 13, 19, 'redes', 'Una red colgada. Los remiendos ya son más que la red.');
  pone('puerto', 'bruno', 36, 15, 'left', 'costal', L(4, 4, 1, 2), [35, 13], { ruta: [[36, 15], [18, 17]] });
  pone('puerto', 'delfina', 10, 16, 'down', 'ronda', L(1, 3, 2, 1), [22, 13], { noche: 1, ruta: [[10, 16], [37, 16]], armas: [{ f: 'lanza', t: ['forja'], st: 0 }] });
  pone('ciudad', 'ovidio', 27, 10, 'right', 'yunque', L(3, 4, 1, 7), [7, 13]); deja('ciudad', 28, 10, 'yunquito', 'Un yunque chico, amarrado con cadena a la banqueta. Alrededor, clavos. Cientos de clavos.');
  pone('ciudad', 'renata', 24, 9, 'down', 'costal', L(2, 3, 1, 7), [7, 13], { ruta: [[24, 9], [9, 14]] });
  pone('canon', 'fidel', 8, 25, 'right', 'pico', L(1, 4, 0, 4), [18, 23]); deja('canon', 9, 25, 'escombro', 'Piedra partida a golpes. Ninguna brilla.');
  pone('canon', 'lupe', 20, 26, 'right', 'costal', L(3, 6, 1, 3), [18, 23], { ruta: [[20, 26], [31, 25]] });
  pone('bastion', 'adela', 13, 28, 'right', 'escoba', L(0, 1, 4, 5), [27, 30], { ruta: [[13, 28], [18, 28]] });
  pone('umbria', 'saturno', 28, 18, 'right', 'pala', L(1, 5, 4, 7), [32, 10]); deja('umbria', 29, 18, 'fosa', 'Una fosa recién hecha. Cabe alguien alto.');
  pone('cumbre', 'tula', 13, 28, 'right', 'hacha', L(4, 3, 1, 4), [8, 31]); deja('cumbre', 14, 28, 'tocon', 'Un tronco partido por un rayo. Adentro todavía está negro.');
  /* de noche, los que no tienen casa duermen en el piso del cronista */
  for (const [x, y, l, m] of [[1, 5, L(1, 3, 3, 2), 1], [1, 6, L(0, 1, 4, 3), 2], [5, 6, L(1, 0, 4, 7), 1]]) MAPS.casa_a.E('npc', x, y, { look: { ...l, dor: 1 }, duerme: 1, manta: m, talk: 'durmiendo', when: () => EN_GUERRA() && Hora.noche() });
}
Object.assign(DIBUJO.ent, {
  caballete: () => Tiles.fino('caballete', 24, 40, P => { for (const x of [8, 34]) { P.line(x, 60, x - 4, 78, TINTA, 4); P.line(x + 2, 60, x + 6, 78, TINTA, 4); P.line(x, 60, x - 4, 77, MADERA[2], 2); P.line(x + 2, 60, x + 6, 77, MADERA[3], 2); } P.rect(0, 50, 48, 11, TINTA); tablas(P, 1, 51, 46, 4, MADERA, 5); tablas(P, 1, 56, 46, 4, MADERA, 5); for (const x of [6, 22, 40]) P.rect(x, 52, 2, 2, '#c8ccd4'); }),
  tocon: () => Tiles.fino('tocon', 24, 40, P => { P.bola(24, 68, 15, 11, MADERA, { tex: .4, cel: 4 }); P.area(10, 56, 29, 13, (x, y) => { const d = Math.hypot((x - 24) / 14, (y - 62) / 6); return d > 1 ? 0 : d > .86 ? TINTA : d * 5 % 1 < .3 ? MADERA[2] : MADERA[0]; }); for (const [x, y] of [[2, 70], [32, 71], [8, 74]]) { P.rect(x, y, 15, 7, TINTA); P.rect(x + 1, y + 1, 13, 5, MADERA[1]); P.rect(x + 1, y + 1, 4, 5, '#e8c088'); P.rect(x + 5, y + 4, 9, 2, MADERA[3]); } }),
  redes: () => Tiles.fino('redes', 24, 40, P => { for (const x of [3, 41]) { P.rect(x - 1, 36, 6, 43, TINTA); P.rect(x, 37, 4, 41, MADERA[2]); P.rect(x, 37, 1, 41, MADERA[0]); } P.area(6, 40, 36, 32, (x, y) => { const h = Math.sin((x - 6) / 36 * 3.14) * 8; if (y < 40 + h * .5 || y > 62 + h) return 0; const u = x + y, v = x - y + 200; return u % 6 === 0 || v % 6 === 0 ? '#a8a08c' : u % 6 === 1 || v % 6 === 1 ? '#4c4840' : 0; }); P.rect(6, 41, 36, 2, '#c8b890'); }),
  yunquito: () => Tiles.fino('yunquito', 24, 40, P => { P.bola(24, 72, 11, 7, MADERA, { cel: 4 }); P.area(8, 52, 34, 16, (x, y) => { const t = y - 52, w = t < 6 ? 16 : t < 10 ? 7 : 10, d = Math.abs(x - 24); if (t < 6 && x < 12 && x < 12 - (5 - t)) return 0; return d > w ? 0 : d > w - 1 || t === 15 ? TINTA : t < 1 ? '#e0e4ec' : t < 3 ? FIERRO_V[0] : t < 6 ? FIERRO_V[1] : x < 24 ? '#5c6070' : '#3c404c'; }); P.rect(20, 50, 8, 3, '#ff9840'); P.rect(21, 50, 5, 1, '#ffe0a0'); }),
  escombro: () => Tiles.fino('escombro', 24, 40, P => { for (const [x, y, r, s] of [[15, 64, 11, 1], [32, 66, 11, 2], [23, 58, 10, 3], [10, 73, 6, 4], [38, 74, 6, 5], [24, 73, 8, 6]]) P.bola(x, y, r, r * .8, PAL.canon.rock, { tex: .5, cel: 3, lob: 4, s }); }),
  fosa: () => Tiles.fino('fosa', 24, 40, P => { P.area(2, 52, 44, 27, (x, y) => { const d = Math.max(Math.abs(x - 24) / 19, Math.abs(y - 65) / 11) + vn(x / 4, y / 4) * .12; return d > 1.1 ? 0 : d > .98 ? '#6c5444' : d > .88 ? '#463630' : y < 60 ? '#241a1c' : '#0c080c'; }); P.bola(40, 55, 8, 6, ['#8c6c54', '#6c5444', '#503c34', '#382a28', '#201818'], { cel: 3 }); P.bola(33, 53, 6, 4, ['#8c6c54', '#6c5444', '#503c34', '#382a28', '#201818'], { cel: 3, s: 2 }); })
});

/* ---------- El día de cada quien ---------- */
const Vida = {
  globos: [], cae: 0,
  toca(e) { return e.noche ? EN_GUERRA() && Hora.noche() : !(EN_GUERRA() && Hora.noche()); },
  entra(W) { W.dentro = W.ents.filter(e => e.vecino && (!this.toca(e) || e.x === W.p.x && e.y === W.p.y)); W.ents = W.ents.filter(e => !W.dentro.includes(e)); for (const e of W.ents) if (e.vecino) { e.base = e.dir; e.f = Math.random() * 1000; e.paso = 0; e.pausa = 1500; } this.globos = []; this.calla = 2500; this.noche = Hora.noche(); },
  /* camino más corto que no pisa puertas ni gente */
  camino(W, x, y, tx, ty) {
    const de = new Map([[x + ',' + y, null]]), q = [[x, y]]; for (let i = 0; i < q.length && i < 1600; i++) { const [a, b] = q[i]; if (a === tx && b === ty) { const o = []; let k = a + ',' + b; while (de.get(k)) { const f = de.get(k); o.unshift(f[1]); k = f[0]; } return o; } for (const d in DIRS) { const X = a + DIRS[d][0], Y = b + DIRS[d][1], k = X + ',' + Y; if (de.has(k) || W.solid(X, Y) || W.entAt(X, Y)?.k === 'warp') continue; de.set(k, [a + ',' + b, d]); q.push([X, Y]); } } return null;
  },
  /* un paso hacia (tx, ty): 1 llegó, 0 va, -1 no puede */
  anda(W, e, [tx, ty], dt) {
    if (e.x === tx && e.y === ty) { e.plan = null; e.atora = 0; return 1; } if (!e.plan?.length || e.hacia !== tx + ',' + ty) { e.plan = this.camino(W, e.x, e.y, tx, ty); e.hacia = tx + ',' + ty; }
    if (e.plan?.length) { const d = e.plan[0], x = e.x + DIRS[d][0], y = e.y + DIRS[d][1]; e.dir = d; if (W.free(x, y) && W.entAt(x, y)?.k !== 'warp') { e.plan.shift(); e.atora = 0; Object.assign(e, { ox: e.x, oy: e.y, x, y, mv: true, tt: 0 }); return 0; } e.plan = null; }
    e.atora = (e.atora || 0) + dt; return -1;
  },
  update(W, dt) {
    const p = W.p; if (!W.dentro) this.entra(W); for (const g of this.globos) g.t += dt; this.globos = this.globos.filter(g => g.t < g.d); if (W.busy) return; this.calla -= dt;
    const n = Hora.noche(); if (n !== this.noche) { this.noche = n; if (n && W.map.safe && !W.map.indoor && EN_GUERRA()) { Paisaje.toca('campana', .9); Toast.add('La campana. Cierran las puertas.'); } }
    for (const e of [...W.ents]) {
      if (!e.vecino) continue; if (!e.mv) { const o = OFICIO[e.oficio], f0 = e.f % o.ms / o.ms; e.f += dt; const f1 = e.f % o.ms / o.ms; if (!e.yendo && !e.quieto && o.pega && !e.ruta_ && f0 < o.pega && f1 >= o.pega) this.golpe(W, e, o); } if (e.mv) continue;
      const cerca = Math.abs(e.x - p.x) + Math.abs(e.y - p.y); if (!this.toca(e)) { e.yendo = 1; const r = this.anda(W, e, e.casa, dt); if (r === 1 || e.atora > 5000) this.guarda(W, e); continue; }
      /* si te paras junto, deja lo que hace y te mira; si te teme, se encoge */
      e.quieto = cerca === 1 && !p.mv || Fama.nivel() === 0 && cerca <= 3 && EN_GUERRA(); if (e.quieto) { if (cerca === 1) e.dir = Object.keys(DIRS).find(d => e.x + DIRS[d][0] === p.x && e.y + DIRS[d][1] === p.y) || e.dir; continue; }
      if (e.ruta) { if ((e.pausa -= dt) > 0) { e.ruta_ = 0; continue; } e.ruta_ = 1; const r = this.anda(W, e, e.ruta[e.paso % e.ruta.length], dt); if (r === 1) { e.paso++; e.ruta_ = 0; e.pausa = e.noche ? 1200 : 2600 + Math.random() * 1800; if (e.oficio === 'cubeta') Paisaje.desde(W, e.x, e.y, 'chapuzon', .5); } else if (e.atora > 3000) { e.paso++; e.atora = 0; } }
      else if (e.x !== e.hx0 || e.y !== e.hy0) this.anda(W, e, [e.hx0, e.hy0], dt); else { e.dir = e.base; e.yendo = 0; }
    }
    for (const e of [...W.dentro]) if (this.toca(e)) { const [x, y] = e.casa; if (!W.free(x, y)) continue; W.dentro.splice(W.dentro.indexOf(e), 1); Object.assign(e, { x, y, ox: x, oy: y, mv: false, dir: 'down', yendo: 1, base: e.base || e.dir, f: e.f || 0, paso: e.paso || 0, pausa: 300 }); W.ents.push(e); Paisaje.desde(W, x, y, 'postigo', .8); break; }
    if (this.calla <= 0) this.habla(W);
  },
  guarda(W, e) { W.ents = W.ents.filter(q => q !== e); W.dentro.push(e); Paisaje.desde(W, e.x, e.y, 'postigo', .9); },
  golpe(W, e, o) {
    const s = e.dir === 'left' ? -1 : 1; if (o.suena) Paisaje.desde(W, e.x, e.y, o.suena, .8); if (o.c && !OPTS.calm && Math.abs(e.x - W.p.x) < 13) for (let i = 0; i < (e.oficio === 'escoba' ? 3 : 4); i++) Parts.add({ x: e.x * 16 + 8 + s * (e.oficio === 'escoba' ? 8 : 12), y: e.y * 16 + (e.oficio === 'escoba' || e.oficio === 'pala' ? 14 : 7), vx: s * (Math.random() * 22 - 6), vy: -12 - Math.random() * 22, g: 70, d: 380 + Math.random() * 260, s: 1, c: o.c, sw: 0 });
  },
  /* frases sueltas de quien está cerca, o de atrás de una puerta cerrada */
  habla(W) {
    const p = W.p, paz = !EN_GUERRA(), n = Fama.nivel(), di = (x, y, e, l) => { const o = l.filter(s => s !== this.ult), s = o[Math.random() * o.length | 0]; this.ult = s; this.globos.push({ e, x, y, s, l: wrap(s, 108), t: 0, d: 1500 + s.length * 55 }); this.calla = 9000 + Math.random() * 6000; };
    const A = W.ents.filter(e => e.vecino && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 4 && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) > 1); if (A.length) { const e = A[Math.random() * A.length | 0]; return di(0, 0, e, paz ? MURMULLO.paz : e.noche ? MURMULLO.ronda : e.yendo && Hora.noche() || Hora.ocaso() ? MURMULLO.ocaso : MURMULLO[['miedo', 'recelo', 'nadie', 'quiere'][n]]); }
    if (!paz && Hora.noche()) for (const e of W.dentro) if (!e.noche && Math.abs(e.casa[0] - p.x) + Math.abs(e.casa[1] - p.y) <= 3) { const M = Fama.muertos()[0]; return di(e.casa[0], e.casa[1] - 2, null, M ? [...MURMULLO.ventana.slice(0, 2), `Es quien mató a ${corto(TR[M].n)}. No respires.`] : MURMULLO.ventana); } this.calla = 700;
  },
  luces(W, luz) {
    const k = Hora.oscuro(), m = W.map; if (k < .35 || !AFUERA.has(m.biome)) return; for (const e of W.ents) if (e.k === 'npc' && e.look && !e.duerme) { const [X, Y] = W.at(e); luz(X + 8, Y + 6, e.noche ? 54 : 40, '#ffd8a0'); }
    for (const q of m.props) if (q.kind === 'house') for (const x of [q.x * 16 + 14, (q.x + q.w) * 16 - 14]) luz(x, (q.y + q.h) * 16 - 16, 24, '#ffc080');
  },
  /* rendijas encendidas: hay alguien adentro */
  rendijas(W, cx, T) {
    const k = Hora.oscuro(), m = W.map; if (k < .35 || !AFUERA.has(m.biome)) return; for (const q of m.props) if (q.kind === 'house') for (const [x, i] of [[q.x * 16 + 7, 0], [(q.x + q.w) * 16 - 16, 1]]) { const Y = (q.y + q.h) * 16 - 27, h = hash2(q.x * 3 + i, q.y, 9); if (h < .25) continue; const pasa = !OPTS.calm && (T + h * 9e4) % 11000 < 700; for (let j = 0; j < 3; j++) { cx.globalAlpha = k * (pasa && j === 1 ? .15 : .85); cx.fillStyle = j & 1 ? '#ffb050' : '#ffd888'; cx.fillRect(par(x + (j & 1)), par(Y + j * 3.5), 7 + (j * 3 & 1), .5); } } cx.globalAlpha = 1;
  },
  dibujaGlobos(W, cx) {
    if (W.busy) return; for (const g of this.globos) { const [X, Y] = g.e ? W.at(g.e) : [g.x * 16, g.y * 16 + 8], w = Math.max(...g.l.map(textW)) + 12, h = g.l.length * 11 + 7, a = Math.min(1, g.t / 180, (g.d - g.t) / 260); if (g.e && !W.ents.includes(g.e)) continue; const x = Math.round(clamp(X + 8 - w / 2 - W.cam.x, 3 + View.sl, View.W - w - 3 - View.sl)), y = Math.round(Math.max(3, Y - 17 - h - W.cam.y)), px0 = Math.round(clamp(X + 7 - W.cam.x, x + 4, x + w - 7)); cx.globalAlpha = a;
      box(x + 1, y, w - 2, h, '#07060a'); box(x, y + 1, w, h - 2, '#07060a'); box(x + 1, y + 1, w - 2, h - 2, '#8c7454'); box(x + 2, y + 2, w - 4, h - 4, '#1a161e'); box(px0, y + h - 1, 4, 2, '#07060a'); box(px0 + 1, y + h - 2, 2, 2, '#1a161e'); box(px0 + 1, y + h + 1, 2, 1, '#07060a'); g.l.forEach((s, i) => text(s, x + 6, y + 3 + i * 11, '#e8dcc0', '#07060a')); cx.globalAlpha = 1; }
  }
};
{
  const P = WorldScene.prototype, load = P.load, up = P.update, per = P.person, hud = P.hud, noche = P.noche;
  P.load = function (...a) { load.apply(this, a); Vida.entra(this); };
  P.update = function (dt) { up.call(this, dt); if (worldScene === this) Vida.update(this, dt); };
  P.hud = function (cx, ...a) { Vida.dibujaGlobos(this, cx); hud.call(this, cx, ...a); };
  P.noche = function (cx, m, ...a) { noche.call(this, cx, m, ...a); Vida.rendijas(this, cx, Clock.t); };
  P.person = function (cx, o) {
    const afuera = Hora.oscuro() > .35 && o.k === 'npc' && !o.duerme && AFUERA.has(this.map.biome); if (!o.vecino) { per.call(this, cx, o); if (afuera) { const [X, Y] = this.at(o); farol(cx, X + (o.armas?.length ? -1 : 16), Y + 12, Clock.t); } return; }
    const [X, Y] = this.at(o), T = Clock.t, S = OFICIO[o.oficio], f = S ? (o.f || 0) % S.ms / S.ms : 0, obra = !o.mv && !o.yendo && !o.quieto && S;
    if (obra && o.oficio === 'rezo') { shadow(cx, X + 8, Y + 14, 6, 2); const im = charSprite(o.look, o.dir, 0), b = OPTS.calm ? 0 : Math.sin(T / 1300) * .5; cx.drawImage(im, 0, 0, 40, 44, par(X) - 2, par(Y - 5.5 + b), 20, 22); return; }
    if (obra && !o.armas && (o.dir === 'left' || o.dir === 'right') && !(o.ruta && o.oficio !== 'escoba')) { const fr = S.pega && f > S.pega - .08 && f < S.pega + .2 ? 1 : 0; shadow(cx, X + 8, Y + 14, 6, 2); cx.drawImage(charSprite(o.look, o.dir, fr, false), par(X) - 2, par(Y) - 11.5); faena(cx, o, X, Y, OPTS.calm ? f * .5 : f, T); }
    else { const tr = o.oficio === 'costal' && o.dir !== 'up'; if (tr) bulto(cx, o, X, Y); per.call(this, cx, o); if (!tr) bulto(cx, o, X, Y); }
    if (o.noche) farol(cx, X + 1, Y + 9, T); else if (afuera) farol(cx, X + 15, Y + 10, T);
  };
}
