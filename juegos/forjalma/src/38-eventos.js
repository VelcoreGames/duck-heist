/* ============================================================
   MÓDULO 38 · EVENTOS: lo que pasa al andar por Zaah.
   De lugar: uno por sitio y una sola vez. Lo que decides se guarda en
   G.flags[id] (1 ayudaste, 2 seguiste de largo) y otros lo recuerdan.
   De camino: se repiten, de vez en cuando, en las zonas abiertas.
   ============================================================ */
const Eventos = { on: location.hash !== '#prueba', lista: [], camino: [], ultimo: '' };
/* alguien entra a la escena: aparece a `n` pasos y, si camina, llega junto a ti */
async function llega(W, look, { n = 6, camina = 1, armas = [], dor } = {}) {
  const p = W.p, vis = new Map([[p.x + ',' + p.y, 0]]), q = [[p.x, p.y]]; let m = null;
  for (let i = 0; i < q.length; i++) { const [x, y] = q[i], d = vis.get(x + ',' + y); if (d > n) break; if (d >= 2 && (!m || d >= m[2]) && Math.abs(y - p.y) < 6) m = [x, y, d]; for (const k in DIRS) { const a = x + DIRS[k][0], b = y + DIRS[k][1], z = a + ',' + b; if (vis.has(z) || W.solid(a, b) || W.entAt(a, b)) continue; vis.set(z, d + 1); q.push([a, b]); } }
  if (!m) return null; const e = { k: 'npc', id: 'ev_' + Clock.t, x: m[0], y: m[1], look: dor ? { ...look, dor: 1 } : look, dir: 'down', talk: 'nadie', armas: armas.map(([f, t]) => ({ f, t: [t || 'forja'], st: 0 })), t0: 1e9, tt: 1 }; if (dor) { e.duerme = 1; e.manta = dor; } W.ents.push(e);
  const hacia = (a, b) => Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? b.x > a.x ? 'right' : 'left' : b.y > a.y ? 'down' : 'up';
  if (camina) { const pts = [[p.x, p.y]]; for (const d of W.find(e.x, e.y, true) || []) { const [x, y] = pts[pts.length - 1]; pts.push([x + DIRS[d][0], y + DIRS[d][1]]); } for (const [x, y] of pts.slice(1).reverse()) await W.moveEnt(e, hacia(e, { x, y }), 190); }
  e.dir = hacia(e, p); p.dir = hacia(p, e); await wait(150); return e;
}
TALK.nadie = async () => say('No contesta.');
const seVa = async (W, ...l) => { l = l.filter(Boolean); if (!l.length) return; await tween(220, t => Fade.a = t); W.ents = W.ents.filter(q => !l.includes(q)); await tween(260, t => Fade.a = 1 - t); Fade.a = 0; };
/* nivel de la zona, a la altura de quien ya trae un arsenal alto */
const nivelAqui = (W, mas = 0) => { const z = WILD[W.map.id] || { lv: [3, 4] }, b = z.lv[1] + mas; return Math.min(maxLv(), nivelDe(b) + alza({ party: [['', '', b]] })); };
/* pelea de evento: regresa true si ganas; si pierdes, el lugar queda pendiente */
async function rina(W, tr, mas = 0) { const r = await W.battle({ n: tr.n_, tr: { ai: 1, k: .8, gold: nivelAqui(W) * 22, a: '', b: '...', ...tr }, foe: tr.party.map(([f, t, o]) => mkWeapon(f, t, nivelAqui(W, mas), { iv: 10, ...o })) }); return r === 'win'; }
const celada = async (W, dos = 1) => await W.battle({ n: 2, dark: 1, foe: Array.from({ length: 1 + dos }, () => W.wildWeapon(1)) }) === 'win';
const regala = async (it, quien) => { for (const k in it) addItem(k, it[k]); sfx('item'); saveGame(true); const t = Object.keys(it).map(k => `${ITEMS[k].n} ×${it[k]}`).join(' y '); await say(quien ? `${quien} te dio ${t}.` : `Recibiste ${t}.`); };
const buenas = () => Eventos.lista.filter(e => e.bien && G.flags[e.id] === 1).length;
const tiene = (k, n = 1) => (G.bag[k] || 0) >= n, gasta = (k, n = 1) => { G.bag[k] -= n; if (G.bag[k] <= 0) delete G.bag[k]; };
const curita = () => ['kit', 'kit2', 'kit3'].find(k => tiene(k));
/* run regresa 1 o 2 (lo que se recuerda) o false si hay que volver a vivirlo */
function ev(id, mapa, zona, o) { const E = { id: 'ev_' + id, mapa, zona, ...o }; Eventos.lista.push(E); MAPS[mapa].ents.push({ k: 'escena', x: -9, y: -9, id: E.id, zona, si: () => (E.paz || !G.flags.fin) && (!E.si || E.si()), run: async W => { const r = await E.run(W); if (r === false) delete G.flags[E.id]; else G.flags[E.id] = r || 1; } }); }

const LALO = L(1, 2, 1, 2), MARTA = L(2, 1, 3, 3), BANDIDO = { ...L(3, 2, 1, 7), cab: 12, cue: 5, jor: 6, alto: .94 }, FANATICO = { ...L(0, 5, 0, 7), cab: 10, cue: 6, alto: .96 };

/* ---------- Pradera ---------- */
ev('lalo', 'pradera', [22, 26, 2, 2], { bien: 1, async run(W) {
  const e = await llega(W, LALO, { n: 2, camina: 0 }), N = 'Niño'; await say('Hay un niño sentado a media vereda. Cuenta en voz baja, con los ojos cerrados.');
  await say(['...ochocientos doce, ochocientos trece...', 'No me distraiga. Mi papá dijo: «Cuenta hasta mil y vuelvo». Ya conté cuatro veces.'], N);
  const c = await choose('Está oscureciendo. Por donde se fue el papá hay marcas de un hacha arrastrada.', ['Llevarlo a la aldea', 'Dejarlo contar'], { cancel: false });
  if (c) { await say('Sigues caminando. Atrás, la vocecita llega a novecientos. Después ya no alcanzas a oírla.'); await seVa(W, e); return 2; }
  await say(['¿Y si vuelve y no me encuentra?', 'Bueno. Le dejo mi gorra, para que sepa.', 'Me llamo Lalo. Mi papá se llama Ezequiel. Si lo ve, dígale que llegué a mil. Que llegué muchas veces.'], N); await fadeOut(400); W.ents = W.ents.filter(q => q !== e); await wait(500); await fadeIn(400); await say('Lo acompañas hasta el portón. El guardia le ve los ojos, le ve las manos y lo deja pasar. Lalo no te suelta hasta el último paso.'); return 1;
} });
ev('capa', 'pradera', [27, 17, 4, 2], { bien: 1, async run(W) {
  await say(['Los cuervos rodean una capa tirada en el camino. Debajo hay alguien. Ya no respira.', 'Trae una bolsa al cinto y un anillo sencillo, de los que se dan los que se casan.']); sfx('cuervo');
  const c = await choose('Nadie está mirando.', ['Cubrirlo con piedras', 'Revisar la bolsa'], { cancel: false });
  if (!c) { await say(['Te toma un buen rato. Las piedras de la pradera son chicas.', 'Le dejas el anillo puesto. Cuando terminas, los cuervos ya se fueron.']); G.vida = 1; return 1; }
  await say('Las monedas suenan. Y algo, en la hierba, también. Su arma seguía esperándolo.'); if (!await celada(W, 0)) return false; G.gold += 400; sfx('coin'); await say('Te quedas con 400 de oro. El anillo lo dejas. Tampoco hay que exagerar.'); return 2;
} });
/* ---------- Bosque ---------- */
ev('voz', 'bosque', [20, 6, 2, 3], { async run(W) {
  await say('Entre los árboles alguien te llama. Conoces esa voz.'); await say(`${G.name}. Ven tantito. Se me olvidó decirte algo.`, 'Brasa'); await say('Brasa está en la aldea. La dejaste ahí, con el fuego prendido.');
  const c = await choose(`«${G.name}. Aquí. Ven.»`, ['Seguir el camino', 'Contestarle'], { cancel: false }); if (!c) { await say(['Caminas sin voltear. La voz te sigue un rato.', 'Primero es Brasa. Después es tu abuela. Después eres tú.']); await regala({ humo: 1 }); return 1; }
  await say('La voz se ríe con tu risa. Dos hojas salen de entre las ramas.'); sfx('sombra'); if (!await celada(W)) return false; await say('Una de ellas, antes de apagarse, todavía dice tu nombre.'); await regala({ nucleo_sombra: 1 }); return 2;
} });
ev('hoguera', 'bosque', [19, 30, 5, 2], { bien: 1, async run(W) {
  const a = await llega(W, L(3, 2, 1, 4), { n: 3, camina: 0, armas: [['hacha']] }), b = await llega(W, MARTA, { n: 3, camina: 0, dor: 1 }), N = 'Leñador armado'; await say('Dos hombres apilan leña. En medio, sobre la hierba, duerme una mujer.');
  await say(['Siga su camino, Portador. Esto no es bonito de ver.', 'El que se duerme, despierta con los ojos rojos. Aquí lo arreglamos antes de que despierte.', '¿Que nunca ha pasado? No ha pasado porque lo arreglamos.'], N);
  const c = await choose('La mujer respira. Trae una flor en el pelo, todavía fresca.', ['«Aléjense de ella»', 'Ofrecerles 800 de oro', 'Seguir de largo'], { cancel: false });
  if (c === 2) { await say('Al rato hueles el humo. Caminas más rápido.'); await seVa(W, a, b); return 2; }
  if (c === 1 && G.gold >= 800) { G.gold -= 800; sfx('coin'); await say('Ochocientos. Hm. Por ochocientos, hoy no vimos a nadie.', N); } else { if (c === 1) await say('Con eso no me alcanza ni para olvidar.', N); if (!await rina(W, { n: 'Leñadores armados', look: { ...L(3, 2, 1, 4), cue: 4, alto: .98 }, n_: 2, party: [['hacha', 'forja'], ['mazo', 'tierra']], b: 'Está bien. Está bien. Llévesela.' })) return false; await say('Yo tenía una hermana. También se durmió. Yo prendí el fuego. Necesito que haya servido de algo.', N); }
  await seVa(W, a); await say('Cargas a la mujer hasta la cabaña más cercana. Una anciana abre, la mira y abre más la puerta.'); await seVa(W, b); return 1;
} });
/* ---------- Costa ---------- */
ev('ezequiel', 'costa', [12, 16, 6, 2], { bien: 1, si: () => !!G.flags.ev_lalo, async run(W) {
  const look = { ...MUERTA(1, 2, 2), cue: 5, cab: 11, jor: 12, alto: .94 }, e = await llega(W, look, { armas: [['hacha']] }), N = 'Ezequiel'; await say(['Un hombre arrastra un hacha por la arena. Trae una gorra de niño apretada en la otra mano.', 'Cuenta.']); await say(['Novecientos noventa y siete. Novecientos noventa y ocho.', 'Novecientos noventa y siete.'], N);
  if (!await rina(W, { n: 'Ezequiel, el que cuenta', look, n_: 1, lado: 'corr', ella: 0, party: [['hacha', 'agua'], ['mazo', 'sombra']], b: 'Novecientos... noventa y nueve...' })) return false;
  const v = G.flags.ev_lalo === 1; await say(v ? 'Te agachas junto a él. «Mil», le dices. «Llegó a mil. Está en la aldea». El hombre suelta el hacha y se duerme con la gorra en el pecho.' : 'Cae dormido. No suelta la gorra. Tú sabes de quién es, y sabes en dónde lo dejaste.'); await seVa(W, e); if (v) await regala({ drusa: 1 }); return v ? 1 : 2;
} });
ev('carreta', 'costa', [35, 16, 3, 2], { bien: 1, async run(W) {
  const a = await llega(W, L(4, 1, 1, 6)), N = 'Mujer de la carreta'; await say(['Somos once. Éramos diecinueve.', 'Traemos un niño con fiebre. No son ojos rojos, se lo juro, es fiebre de la buena, de la que se quita.', '¿No trae algo que le sirva?'], N); const k = curita();
  const c = await choose(k ? `Te queda ${ITEMS[k].n}.` : 'No te queda ningún kit.', k ? ['Dárselo', '«No puedo»'] : ['«Perdón. No traigo nada»'], { cancel: false });
  if (!k || c) { await say('Gracias por detenerse. Casi nadie se detiene.', N); await seVa(W, a); return 2; }
  gasta(k); await say(['...', 'Once. Vamos a llegar once.', 'Vamos a la Ciudad Forja. Dicen que ahí siempre hay trabajo. Si pasa, pregunte por Ramona.'], N); await seVa(W, a); return 1;
} });
/* ---------- Puerto ---------- */
ev('lagrima', 'puerto', [20, 19, 2, 3], { async run(W) {
  const a = await llega(W, L(3, 6, 4, 1)), N = 'Marinero viejo'; await say(['Psst. Portador. Tengo una lágrima del mar. De las de verdad, de antes.', 'Quinientas monedas. Mi abuela la lloró, así que no me regatee.'], N); const c = G.gold >= 500 ? await choose('En la palma trae una piedrita azul. Podría ser vidrio de botella.', ['Comprarla (500)', '«Es vidrio»'], { cancel: false }) : 1;
  if (c) { await say(G.gold < 500 ? 'Uy. Usted anda peor que yo. Tenga, para un pan.' : 'Claro que es vidrio. Pero qué bonito vidrio, ¿no?', N); if (G.gold < 500) { G.gold += 50; sfx('coin'); } await seVa(W, a); return 2; }
  G.gold -= 500; sfx('coin'); await seVa(W, a); await say(['Era vidrio de botella.', 'Pero cuando lo levantas contra la luz, adentro hay algo que se mueve.']); await regala({ nucleo_agua: 2, piedra_abisal: 1 }); return 1;
} });
ev('marta', 'puerto', [26, 16, 6, 2], { si: () => G.flags.ev_hoguera === 1, async run(W) {
  const a = await llega(W, MARTA), N = 'Marta'; await say(['Es usted. La anciana me lo describió: «Trae más armas que ropa».', 'Desperté. ¿Entiende? Desperté y mis ojos son cafés. Me los he visto en cada charco.', 'Duermen, pero no están perdidos. Dígaselo a todo el que traiga leña.'], N); await regala({ piedra_astral: 1, kit3: 1 }, N); await seVa(W, a); return 1;
} });
/* ---------- Volcán ---------- */
ev('ceniza', 'volcan', [25, 16, 4, 2], { async run(W) {
  if (!OPTS.calm) W.quake = 400; sfx('lejos'); await say(['Empieza a llover ceniza. Cae despacio, como nieve vieja.', 'Sobre el camino, la ceniza se junta y deja huecos con forma de gente. Van en fila. Todos miran al este.', 'El último hueco es de alguien bajito, con una guardia demasiado baja. Se detiene. Te deja pasar primero.']); await say('El viento se los lleva. En el suelo, donde estuvo el último, queda una chispa encendida.'); await regala({ chispa: 1 }); return 1;
} });
ev('desertor', 'volcan', [25, 20, 2, 3], { bien: 1, async run(W) {
  const look = { ...L(1, 0, 2, 7), cue: 5, alto: .9 }, a = await llega(W, look, { armas: [['espada', 'sombra']] }), N = 'Juramentado joven'; await say(['¡No se mueva! ...Por favor.', 'Tengo que matarlo. Me toca. Si no, me toca a mí.', 'Tengo diecisiete. Me dijeron que iba a cargar costales.'], N);
  const c = await choose('La espada le tiembla. No es el arma: es él.', ['«Vete a tu casa»', '«Deja el arma y vete»', 'Desenvainar'], { cancel: false });
  if (c === 2) { if (!await rina(W, { n: 'Juramentado joven', look, n_: 1, party: [['espada', 'sombra']], b: 'Mamá...' })) return false; await say('Se va cojeando, sin mirar atrás. Tú te quedas con un triunfo que no vas a contarle a nadie.'); await seVa(W, a); return 2; }
  if (c === 1) { await say(['¿Y si me agarra otra? Uno sin arma no llega ni a la curva.', '...Tenga.'], N); await seVa(W, a); const w = mkWeapon('espada', 'sombra', nivelAqui(W, -2), { iv: 12 }); seeDex(w, 2); giveWeapon(w); sfx('catch'); await say(`${wName(w)} ahora es tuya. Ojalá él haya llegado.`); return 2; }
  await say(['¿Nada más así?', 'Mi casa es la del techo azul, en el Cañón. Si pasa, mi mamá hace un caldo que levanta muertos. Bueno. Usted me entiende.'], N); await seVa(W, a); return 1;
} });
/* ---------- Cañón ---------- */
ev('peaje', 'canon', [24, 14, 2, 3], { async run(W) {
  const a = await llega(W, BANDIDO, { armas: [['guadana']] }), m = clamp(Math.round(G.gold * .1), 300, 3000), N = 'Bandido'; await say(['Buenas. Aquí se cobra por pasar.', 'No me vea así. Antes era maestro de escuela. Ya no hay escuela.'], N);
  const c = await choose(`Pide ${m} de oro.`, [`Pagar ${m}`, '«Cóbreme, a ver»'], { cancel: false }); if (!c && G.gold >= m) { G.gold -= m; sfx('coin'); await say(['Le doy recibo. «Recibí de un Portador». ¿Ve? Todavía tengo buena letra.', 'Le doy un consejo también: en este cañón las bandas de hierro no son para la gente.'], N); await seVa(W, a); return 1; }
  if (!c) await say('No le alcanza. Entonces va a tener que ser por las malas.', N); if (!await rina(W, { n: 'El maestro de escuela', look: BANDIDO, n_: 2, k: .9, party: [['guadana', 'viento'], ['dagas', 'sombra']], gold: m * 2, b: 'Diez. Le pongo diez.' })) return false; await seVa(W, a); return 2;
} });
ev('caldo', 'canon', [20, 26, 5, 2], { si: () => G.flags.ev_desertor === 1, async run(W) {
  const a = await llega(W, L(1, 1, 4, 0)), N = 'Señora del techo azul'; await say(['¿Usted es el de las armas? Mi hijo dijo: «Es uno que te ve feo y te deja vivir».', 'Siéntese. No, aquí, en la sombra. Coma.'], N); await fadeOut(400); descansa(); sfx('heal'); await wait(600); await fadeIn(400); await say('El caldo levanta muertos. Recuperaste toda tu vida y tus armas están como nuevas.'); await regala({ aceite: 2, kit3: 1 }, N); await seVa(W, a); return 1;
} });
/* ---------- Ruinas ---------- */
ev('hielo', 'ruinas', [10, 25, 4, 3], { bien: 1, async run(W) {
  await say(['Hay gente de pie a los lados del camino. Están dentro del hielo, con la cara de quien iba a decir algo.', 'Una de ellas parpadea.']); const w = G.arsenal.find(q => q.t.includes('fuego')), o = G.orbes.fuego;
  const c = await choose(w || o ? `${w ? wName(w) : 'El Orbe de Fuego'} se calienta en tu mano.` : 'No traes nada que dé calor.', w || o ? ['Derretir el hielo', 'Seguir caminando'] : ['Seguir caminando'], { cancel: false }); if (!(w || o) || c) { await say('Le dices que vas a volver. El hielo no deja oír, pero ella mueve los labios: «Está bien».'); return 2; }
  sfx('fuego'); Parts.burst('fuego', W.p.x * 16 + 8, W.p.y * 16, 30, 1.6); await wait(500); const a = await llega(W, L(5, 1, 4, 6), { n: 2, camina: 0 }); await say(['...iba a decir que no salieran sin abrigo.', '¿Qué año es? No. No me diga.', 'Yo copiaba libros en el Archivo. Este lo traía bajo la ropa. Ya lo leí bastantes veces.'], 'Copista'); await regala({ drusa: 1, nucleo_hielo: 2 }, 'La copista'); await seVa(W, a); return 1;
} });
ev('fila', 'ruinas', [25, 18, 5, 2], { async run(W) {
  const l = []; for (const q of [MUERTA(0, 1, 6), MUERTA(2, 3, 5)]) l.push(await llega(W, q, { n: 4, camina: 0 })); await say('De la nevada sale una fila de Corrompidos. Son más de treinta. Caminan descalzos, sin prisa, hacia la montaña.');
  const c = await choose('El primero está a diez pasos.', ['Quedarte quieto', 'Atacar'], { cancel: false }); if (!c) { await say(['Pasan a tu lado. Uno trae un bebé de trapo. Otro, una llave.', 'El último se detiene y te acomoda el cuello de la capa, como se le hace a alguien que va a salir al frío. Luego sigue.']); await seVa(W, ...l); G.vida = 1; return 1; }
  await seVa(W, ...l); if (!await celada(W)) return false; await say('Los demás no voltean. Ni siquiera cambian el paso.'); await regala({ mithril: 2 }); return 2;
} });
/* ---------- Cumbre ---------- */
ev('carta', 'cumbre', [7, 32, 5, 2], { async run(W) {
  const a = await llega(W, { ...L(4, 3, 1, 1), cab: 12 }), N = 'Mensajera'; await say([`¿${G.name}? Firme aquí. Cuatro zonas lo vengo siguiendo.`, 'Dos veces me asaltaron y las dos les dije: «Es una carta de una abuela». Me dejaron pasar las dos.'], N); await say(['«Mijo: aquí todo bien. El gato regresó.', 'No te pregunto si comes porque ya sé que no. Te mando lo que cupo.', 'Cuando te canses, acuérdate de que nadie te está esperando con prisa. Nada más te estamos esperando.»'], 'La carta'); await regala({ kit3: 2 }); await seVa(W, a); return 1;
} });
ev('rayo', 'cumbre', [22, 24, 2, 4], { async run(W) {
  await say('Se te eriza el pelo de los brazos. El aire sabe a moneda.'); const c = await choose('Va a caer uno. Aquí.', ['Clavar un arma y correr', 'Tirarte al suelo'], { cancel: false }); W.glow = 1; sfx('rayo'); if (!OPTS.calm) W.quake = 500; await tween(500, t => W.glow = 1 - t); W.glow = 0;
  if (c) { await say('El rayo cae a tres pasos. Te quedan zumbando los oídos y las ganas de vivir.'); return 2; } const w = G.arsenal[0]; G.vida = Math.max(.2, G.vida * .6); await say(`El rayo baja por ${wName(w)} y se queda ahí un momento, mirando. Después se va a la tierra. Te arden las manos.`); await regala({ nucleo_rayo: 2, piedra_tormenta: 1 }); return 1;
} });
/* ---------- Bastión ---------- */
ev('sentencia', 'bastion', [16, 34, 2, 3], { bien: 1, async run(W) {
  const g = await llega(W, { ...L(2, 4, 0, 0), cue: 4 }, { n: 3, camina: 0, armas: [['mandoble']] }), a = await llega(W, L(0, 3, 2, 6), { n: 3, camina: 0 }), N = 'Verdugo del Bastión'; await say('Una muchacha está de rodillas. Le amarraron las manos con cuidado, como si eso ayudara.'); await say(['Ojos rojos. La encontraron así. La ley es la ley.'], N); await say('¡Es de llorar! ¡Están rojos de llorar! ¡Mírenme bien!', 'Muchacha');
  const c = await choose('Te mira. Son cafés. Cualquiera que se acerque lo ve.', ['«Acércate y mírala»', 'Ponerte en medio', 'No meterte'], { cancel: false }); if (c === 2) { await say('Cruzas la plaza. Hay ruidos que se oyen aunque uno no voltee.'); await seVa(W, g, a); return 2; }
  if (!c) await say(['No me acerco a los Corrompidos. Así sigo vivo.', 'Y usted ya se acercó demasiado.'], N); if (!await rina(W, { n: 'Verdugo del Bastión', look: { ...L(2, 4, 0, 0), cue: 4, cab: 10, alto: 1 }, n_: 1, k: .95, party: [['mandoble', 'forja'], ['hacha', 'luz']], b: 'Cafés... Son cafés...' })) return false;
  await say(['¿Cuántas?', '¿Cuántas eran cafés?'], N); await say('Nadie le contesta. La muchacha te besa la mano y corre.'); await seVa(W, g, a); await regala({ chispa: 1, mithril: 2 }); return 1;
} });
ev('retrato', 'bastion', [6, 30, 5, 2], { async run(W) {
  const a = await llega(W, L(3, 1, 4, 3)), N = 'Pintor'; await say(['No se mueva. Así. Con la luz de ese lado.', 'Pinto a los que se van, antes de que se vayan. Así alguien se acuerda de cómo eran sus ojos.', '¿Cómo quiere salir?'], N); const c = await choose('', ['Serio', 'Como si fuera a volver'], { cancel: false }); await say(c ? ['Ah. Esos son los difíciles.', 'Listo. Este no se lo vendo. Este lo cuelgo en la entrada.'] : ['Todos piden serio. Tengo una pared entera de serios.', 'Listo. Aquí se queda hasta que venga por él.'], N); G.flags.retrato = c ? 'vuelve' : 'serio'; await regala({ aceite: 2 }, N); await seVa(W, a); return 1;
} });
/* ---------- Umbría ---------- */
ev('fosa', 'umbria', [20, 7, 2, 4], { async run(W) {
  await say(['Hay una fosa abierta junto al camino. La tierra está fresca.', `La lápida ya está puesta. Dice: «${G.name}». Abajo no hay fecha. Hay un espacio.`]); const c = await choose('La pala sigue clavada en el montón.', ['Taparla', 'Sentarte en la orilla'], { cancel: false }); if (!c) { await say(['Echas la tierra de vuelta, palada por palada. Cuesta más de lo que creías.', 'Cuando volteas, la lápida está en blanco.']); G.vida = 1; await regala({ drusa: 1 }); return 1; }
  await say(['Te sientas. Adentro hace menos frío que afuera. Es lo peor de todo.', 'Te levantas antes de que empiece a gustarte.']); await regala({ piedra_umbria: 1 }); return 2;
} });
ev('vela', 'umbria', [12, 31, 6, 2], { bien: 1, async run(W) {
  const a = await llega(W, L(4, 1, 4, 7)), N = 'Anciana'; await say(['¿Me ayuda a leer? Ya no veo. Vengo desde la Cumbre y no sé en cuál quedó.', 'Se llamaba Aurora. Era mi nieta.'], N); const c = await choose('Son cientos de tumbas.', ['Buscar con ella', '«Tengo que seguir»'], { cancel: false }); if (c) { await say('Claro. Claro. Ya la encontraré. Tengo tiempo.', N); await seVa(W, a); return 2; }
  await fadeOut(500); await wait(900); await fadeIn(500); await say(['Cuarta hilera, junto a la barda. «Aurora. Cantaba».', 'La anciana pone la mano en la piedra y se queda así, mucho rato.']); await say(['Está calientita. ¿Siente?', 'Tenga. Era para su boda. A usted le hace más falta.'], N); await regala({ zaahita: 1 }, N); await seVa(W, a); return 1;
} });
/* ---------- Ciudad ---------- */
ev('turno', 'ciudad', [10, 18, 6, 2], { bien: 1, async run(W) {
  const a = await llega(W, L(2, 4, 1, 4)), N = 'Obrero'; await say(['¿Me cambia el turno? Nada más una hora. Llevo tres días sin sentarme.', 'Si me siento, suena la campana. Si suena la campana, bajan.'], N); const c = await choose('Es jalar una cadena. Nada más que no se acaba.', ['Jalar por él', '«No puedo quedarme»'], { cancel: false }); if (c) { await say('Ya sabía. Pero a alguien hay que preguntarle.', N); await seVa(W, a); return 2; }
  await fadeOut(600); for (let i = 0; i < 4; i++) { sfx('forja'); await wait(330); } await fadeIn(500); await say(['Una hora. Tus manos ya no se acuerdan de otra cosa.', 'El obrero duerme sentado contra la pared, con la boca abierta. Cuando despierta, no dice nada. Te da todo lo que trae.']); await regala({ mithril: 3, kit3: 1 }, N); await seVa(W, a); return 1;
} });
ev('todos', 'ciudad', [30, 18, 4, 2], { async run(W) {
  const n = buenas(), N = 'Ramona', r = G.flags.ev_carreta === 1, a = await llega(W, r ? L(4, 1, 1, 6) : L(2, 1, 4, 5)); if (r) await say(['¡Usted! Once. Llegamos once.', 'El niño de la fiebre ya corre. Ya rompió una ventana, mírelo qué bueno.'], N); else await say('Usted es el que anda quitando orbes. Aquí las noticias llegan antes que la gente.', 'Mujer');
  if (n < 3) { await say(n ? 'Hay quien habla bien de usted. Poquitos. Pero hablan.' : 'Nadie de por aquí lo conoce. Dicen que pasa y no voltea.', r ? N : 'Mujer'); await seVa(W, a); return 2; }
  const q = [['ev_lalo', 'Un niño que sabe contar hasta mil.'], ['ev_hoguera', 'Una que iban a quemar y que tiene los ojos cafés.'], ['ev_desertor', 'Un muchacho con su mamá, los dos del techo azul.'], ['ev_hielo', 'Una copista que pregunta en qué año estamos.'], ['ev_sentencia', 'Una muchacha del Bastión que ya no llora.'], ['ev_vela', 'Una señora ciega que canta.']].filter(([f]) => G.flags[f] === 1).map(x => x[1]);
  await say(['Venga. Lo están esperando.', ...q, 'No traen armas. Trajeron comida, mantas, lo que tenían. Juntaron esto entre todos.'], r ? N : 'Mujer'); await regala(n > 7 ? { zaahita: 2, drusa: 3, chispa: 2 } : n > 5 ? { zaahita: 1, drusa: 2, chispa: 1 } : { drusa: 2, kit3: 2 }); await say('«Para que no vaya solo», dice el papelito. Está firmado por mucha gente. Algunos firmaron con una cruz.'); await seVa(W, a); return 1;
} });
/* quien llevaste a la aldea se queda en ella */
MAPS.aldea.E('npc', 14, 20, { look: LALO, dir: 'down', wander: 1, talk: 'lalo', when: () => G.flags.ev_lalo === 1 });
TALK.lalo = async () => say(G.flags.fin && G.flags.ev_ezequiel ? 'Mi papá ya despertó. Me preguntó hasta cuánto llegué. Le dije que perdí la cuenta. No es cierto.' : G.flags.ev_ezequiel === 1 ? '¿Está dormido? ¿Nada más dormido? Entonces sí cuenta como que volvió.' : pick(['Mila me enseñó a hacer pan. Me queda chueco.', 'Ya no cuento hasta mil. Ahora cuento personas. Hoy somos más que ayer.', 'Desde el portón se ve la vereda. El guardia me deja asomarme tantito.']), 'Lalo');

/* ---------- De camino ---------- */
const JURADOS = [['Juramentada sin nombre', { ...L(0, 3, 0, 7), cue: 6, cab: 9, alto: .96 }], ['Juramentado de la carretera', { ...L(2, 4, 1, 7), cue: 4, cab: 8, alto: .99 }], ['Cazadora de Portadores', { ...L(4, 3, 3, 7), cue: 5, cab: 12, jor: 5, alto: .95 }], ['Penitente', { ...L(1, 5, 4, 7), cue: 6, cab: 10, alto: .95 }], ['Recolector de ánimas', { ...L(3, 2, 2, 7), cue: 6, cab: 7, alto: .97 }], ['Corrompido de la vereda', { ...MUERTA(2, 1, 4), cue: 5, cab: 11, jor: 13, alto: .92 }]];
Eventos.camino = [
  { id: 'patrulla', p: 26, async run(W) { const [n, look] = pick(JURADOS), f = wpick(WILD[W.map.id].f), f2 = wpick(WILD[W.map.id].f), t = wpick(WILD[W.map.id].t), e = await llega(W, look, { armas: [[f, t]] }); await say(look.skin === PIELES ? pick(['¿Vienes... a relevarme?', 'Dice que te conoce. Dice que tienes buenas manos.']) : pick(['Un Portador solo, a esta hora. Vhorr paga por cada uno.', 'Llevo tres días siguiendo tus pisadas. Pisas muy fuerte.', 'No es nada contra ti. Es que eres tú o soy yo.']), n); if (await rina(W, { n, look, n_: 2, party: [[f, t], [f2, wpick(WILD[W.map.id].t)]] }, 1)) { await say(look.skin === PIELES ? 'Cae dormido a media palabra. Lo jalas a la orilla del camino, donde no lo pisen.' : pick(['Suelta todo y corre. No lo sigues.', '«Dile que no me encontraste», pide. Ya no sabes a quién se lo pide.'])); await seVa(W, e); await regala({ [pick(['acero', 'kit2', 'sello_t'])]: 1 }); } } },
  { id: 'buhonero', p: 20, async run(W) { const e = await llega(W, L(3, 6, 4, 4)), lv = nivelAqui(W), k = pick(lv < 20 ? ['kit2', 'sello_t', 'acero', 'aceite'] : ['kit3', 'sello_m', 'mithril', 'chispa']), n = k === 'sello_m' || k === 'chispa' ? 1 : 2, p = Math.round(ITEMS[k].price * n * .6 / 10) * 10; if (await choose(`Lo cargo desde hace dos zonas y ya me pesa. ${ITEMS[k].n} ×${n} por ${p}. Tienes ${G.gold}.`, [`Comprar (${p})`, 'Otro día'], { who: 'Buhonero' }) === 0) { if (G.gold < p) { sfx('deny'); await say('Con eso no me alcanza para el camino de regreso.', 'Buhonero'); } else { G.gold -= p; sfx('coin'); await regala({ [k]: n }, 'El buhonero'); } } await seVa(W, e); } },
  { id: 'herido', p: 16, async run(W) { const e = await llega(W, L(pick([0, 1, 2, 3, 4]), pick([0, 1, 3]), pick([1, 3, 4]), pick([1, 2, 5])), { n: 3, camina: 0 }), k = curita(), N = 'Persona herida'; await say(pick(['No se asuste. La sangre es mía.', 'Me alcanzó en el hombro. Corrí con ella clavada. Ya se fue.']), N); if (!k) { await say('No traes con qué ayudar. Le prestas el hombro hasta la sombra.'); return seVa(W, e); } if (await choose(`¿Darle ${ITEMS[k].n}?`, ['Sí', 'No']) === 0) { gasta(k); await say(pick(['Tengo un hermano en la aldea. Le voy a decir que aquí afuera todavía hay gente.', 'Esto lo guardaba para pagarle a alguien que me cuidara. Pues ya.']), N); await regala({ [pick(['drusa', 'acero', 'aceite', 'sello_t'])]: 1 }, 'La persona herida'); } await seVa(W, e); } },
  { id: 'celada', p: 14, async run(W) { await say(pick(['Los cuervos se callan todos al mismo tiempo.', 'Pisas algo que suena a metal. No es metal quieto.', 'Tus armas se ponen tensas en el cinturón antes de que tú oigas nada.'])); if (await celada(W)) await regala({ [pick(['hierro', 'acero', 'nucleo_' + pick(TYPE_IDS.slice(1))])]: 1 }); } },
  { id: 'rastro', p: 12, async run(W) { if (await choose(pick(['Hay un rastro de monedas que sale del camino.', 'Entre las piedras asoma la esquina de un morral.']), ['Seguirlo', 'No desviarte']) !== 0) return; if (chance(35)) { await say('Al final del rastro hay una mano de hierro. Estaba esperando a alguien como tú.'); await celada(W, 0); } else { const g = nivelAqui(W) * ri(14, 30); G.gold += g; sfx('coin'); await say(`Alguien lo soltó para correr más rápido. Encuentras ${g} de oro.`); } } },
  { id: 'susurro', p: 12, async run() { const w = pick(G.arsenal); await say(`${wName(w)} se calienta en tu mano. ${pick(['Por un momento sueñas con los ojos abiertos: una forja, un niño dormido, alguien que tararea.', 'Oyes, muy bajito, tu propio nombre dicho con cariño.', 'Tiembla. Tiene miedo. Le acomodas el mango y se calma.'])}`); repair(w); sfx('luz'); G.vida = Math.min(1, G.vida + .35); } }
];
{
  const antes = WorldScene.prototype.arrive;
  WorldScene.prototype.arrive = function () {
    if (antes.call(this)) return true; const m = this.map; if (!Eventos.on || this.busy || !WILD[m.id] || m.safe || m.indoor || !AFUERA.has(m.biome) || G.flags.fin || !G.flags.brasa) return false; G.evp = (G.evp || 0) + 1; if (G.evp < 130 || !chance(2.2) || this.ents.some(e => (e.k === 'warp' || e.k === 'trainer') && Math.abs(e.x - this.p.x) + Math.abs(e.y - this.p.y) < 5)) return false;
    G.evp = 0; const l = Eventos.camino.filter(e => e.id !== Eventos.ultimo); let r = Math.random() * l.reduce((a, e) => a + e.p, 0); const E = l.find(e => (r -= e.p) < 0) || l[0]; Eventos.ultimo = E.id; this.event(async () => { await E.run(this); G.count.evs = (G.count.evs || 0) + 1; saveGame(true); }); return true;
  };
}
HAZANAS.push({ id: 'camino', n: 'Gente del camino', d: 'sucesos vividos al andar', v: () => Eventos.lista.filter(e => G.flags[e.id]).length + (G.count.evs || 0), m: [4, 14, 30], p: ['kit2', 'chispa', 'zaahita'] });
