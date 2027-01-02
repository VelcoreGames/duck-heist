/* ============================================================
   MÓDULO 25 · CRÓNICA, PARTE 1: Corrompidos, Juramentados, orbes y misiones
   lado: 'corr' = la controlan sus armas; vencida, cae en sueño eterno.
         'jur'  = sigue a Vhorr por voluntad propia.
   orbe: elemento que entrega. Los jefes con orbe solo usan armas de su elemento.
   G.orbes = orbes reunidos; G.hist = versión de la historia de la partida.
   ============================================================ */
const MUERTA = (style, hair, tunic, cape) => L(PIELES, style, hair, tunic, cape);      // piel apagada y ojos rojos
const SUENOS = ['Duerme. El pecho sube y baja, muy despacio.', 'Aprieta los puños como si todavía sostuviera algo.', 'Murmura un nombre que no alcanzas a oír. No despierta.', 'Le apartas el cabello de la cara. Ni siquiera parpadea.'];
Object.assign(TR, {
  /* Cueva del Vendaval */
  vd1: { lado: 'jur', n: 'Juramentada Sela', look: L(1, 5, 0, 7), n_: 2, party: [['dagas', 'sombra', 7], ['lanza', 'viento', 6]], gold: 260, a: 'A mí nadie me obliga. Vhorr me ofreció un lugar y yo dije que sí. ¿Tú qué ofreces?', b: 'Una menos... no cambia nada.', c: 'No me mires con lástima. Yo elegí. Ella no tuvo esa suerte.' },
  vd2: { lado: 'corr', ella: 0, n: 'Pastor Corrompido', look: MUERTA(0, 1, 2), n_: 1, party: [['guadana', 'viento', 8]], gold: 180, a: '... ... ¿Oyes? Dice que tiene hambre.', b: 'Se... calló...', sueno: 'Trae lana pegada en la ropa. En la Pradera alguien lo estará esperando.' },
  vd3: { lado: 'jur', n: 'Juramentado Cass', look: L(3, 4, 0, 7), n_: 2, party: [['escudo', 'forja', 8], ['hacha', 'tierra', 8]], gold: 300, a: 'La Cazadora entró sola, con su arco y su orgullo. Salió distinta. Bueno: no ha salido.', b: 'Pasa. Igual vas a llegar tarde.', c: 'Cuando la veas, no le hables de la aldea. Lo empeora.' },
  vd4: { lado: 'corr', ella: 1, n: 'Arquera Corrompida', look: MUERTA(3, 3, 2), n_: 2, party: [['arco', 'viento', 9], ['dagas', 'viento', 8]], gold: 240, a: 'Vera dijo... que nadie pasara. Vera ya no dice nada. Ahora dispara.', b: 'Gracias...', sueno: 'Era alumna de Vera. Todavía lleva su pluma gris en la trenza.' },
  garra: { boss: 1, lado: 'jur', n: 'Garra, la Salteadora', look: L(4, 2, 7, 0, 7), n_: 2, k: .95, ai: 2, heals: 1, party: [['guanteletes', 'rayo', 10, { nick: 'Zarpazo', relic: 1 }], ['dagas', 'fuego', 9]], gold: 700, a: 'Le quité esto a un muerto que todavía caminaba. Brilla bonito, ¿verdad? Ven a tocarlo.', b: '¡Ja! Por fin alguien que muerde.', c: 'Vhorr paga bien. Pero empiezo a pensar que no piensa dejar a nadie que cobre.' },
  vera: { boss: 1, lado: 'corr', ella: 1, orbe: 'viento', n: 'Vera, la Corrompida', look: MUERTA(3, 3, 1, 7), n_: 2, k: .92, ai: 2, heals: 1, party: [['dagas', 'viento', 9], ['lanza', 'viento', 9], ['guadana', 'viento', 10], ['arco', 'viento', 10, { nick: 'Céfiro', relic: 1 }]], gold: 1200,
    a: () => [`${G.name}... te dije... que esperaras afuera.`, 'Mi arco me habla. Siempre quise que me hablara. Dice que eres presa.', 'Corre. Por favor. Ya no soy yo quien tensa la cuerda.'], b: 'Qué... silencio... tan bonito...', cae: 'Vera suelta el arco. Cae de lado, como quien se acuesta después de un día muy largo. Respira, pero no despierta.', sueno: 'Vera duerme con una mano abierta, esperando su arco. «Volveré por ti», le dices.' },
  /* Bosque y Raíces Hondas */
  bq1: { lado: 'jur', n: 'Juramentado Odo', look: L(2, 5, 1, 7), n_: 2, party: [['baston', 'sombra', 13], ['escudo', 'tierra', 13]], gold: 460, a: '¿Vienes de dormir a la Cazadora? Aquí hay alguien que te va a costar más trabajo.', b: 'El Bosque ya eligió...', c: 'Silvana es terca. Las tercas tardan más en caer, pero caen más hondo.' },
  bq2: { lado: 'corr', ella: 1, n: 'Herbolaria Corrompida', look: MUERTA(1, 6, 2), n_: 1, party: [['baston', 'natura', 14]], gold: 380, a: 'Planté mi bastón. Echó raíces. En mí.', b: 'Ya puedo... soltarlo...', sueno: 'Tiene hojas secas entre los dedos. Una sigue verde.' },
  rh1: { lado: 'jur', n: 'Juramentada Ruth', look: L(0, 4, 0, 7), n_: 2, party: [['hacha', 'natura', 15], ['guanteletes', 'sombra', 15]], gold: 560, a: 'Abajo de este bosque hay un solo corazón. Vhorr solo le enseñó a latir otra vez.', b: 'Ve. Que te enseñe a ti también.', c: '¿Sabes qué somos sin las armas? Carne con miedo.' },
  rh2: { lado: 'corr', ella: 0, n: 'Leñador Corrompido', look: MUERTA(2, 0, 4), n_: 1, k: .76, party: [['hacha', 'natura', 15]], gold: 420, a: 'Corto. Crece. Corto. Crece. Corto.', b: 'Dejó... de crecer...', sueno: 'Sus manos tienen callos viejos y cortes nuevos.' },
  bruno: { lado: 'corr', ella: 0, n: 'Bruno, el Corrompido', look: MUERTA(2, 1, 0), n_: 2, k: .95, ai: 1, party: [['hacha', 'tierra', 17], ['mazo', 'natura', 16]], gold: 620, a: () => ['¡Mi hacha parte rocas y espadas por igual! ¡Mi hacha parte rocas y... y...!', `No me acuerdo de lo demás, ${G.name}. Ella se acuerda por mí.`], b: 'Ah... eras tú. Qué bueno...', cae: 'Bruno te sonríe como en la Pradera, antes de todo esto. Luego se le cierran los ojos.', sueno: 'Bruno ronca. Es lo único que sigue igual.' },
  rh3: { lado: 'jur', n: 'Juramentado Imre', look: L(4, 1, 0, 7), n_: 2, party: [['guadana', 'sombra', 17], ['lanza', 'natura', 16]], gold: 600, a: 'Ella entró a salvar el Bosque. Nosotros solo cerramos la puerta.', b: 'Ya es tarde. Ya floreció.', c: 'Nadie la empujó. El orbe le preguntó qué estaba dispuesta a dar, y contestó.' },
  segador: { boss: 1, lado: 'corr', ella: 0, n: 'El Segador Mudo', look: MUERTA(5, 0, 7, 7), n_: 1, k: 1.05, ai: 2, heals: 1, party: [['guadana', 'luz', 18, { nick: 'Alba Negra', relic: 1, br: 'umbria' }]], gold: 1100, a: 'No dice nada. Levanta la guadaña: la mitad de la hoja alumbra y la otra mitad se traga la luz.', b: '...', cae: 'El Segador se sienta contra la pared y deja de moverse. Debajo de la capucha hay un muchacho.', sueno: 'Es más joven que tú. Nadie en Zaah sabe cómo se llama.' },
  silvana: { boss: 1, lado: 'corr', ella: 1, orbe: 'natura', n: 'Silvana, la Corrompida', look: MUERTA(1, 6, 2, 3), n_: 2, k: .93, ai: 2, heals: 2, party: [['lanza', 'natura', 17], ['baston', 'natura', 17], ['escudo', 'natura', 17], ['guanteletes', 'natura', 17], ['guadana', 'natura', 18, { nick: 'Segadora', relic: 1 }]], gold: 2200,
    a: () => [`Viniste por el camino largo, ${G.name}. Te enseñé bien.`, 'Quise sostener el Bosque con mis manos. El orbe me preguntó cuánto podía dar. Le dije que todo.', 'No te contengas. Si dudas, te voy a enterrar aquí, y voy a regar tu tumba cada mañana.'], b: 'Elegiste bien... cada golpe...', cae: 'Las raíces la sueltan una por una y la acuestan en el musgo. Silvana duerme. El Bosque, por fin, también.', sueno: 'Alrededor de Silvana han brotado flores blancas. El Bosque la está cuidando.' },
  /* Costa y Puerto Hundido */
  co1: { lado: 'jur', n: 'Juramentado Brandt', look: L(1, 2, 4, 7), n_: 2, party: [['mandoble', 'fuego', 19], ['escudo', 'agua', 18]], gold: 720, a: 'Dos orbes encima y todavía caminas derecho. A Vhorr le va a gustar conocerte.', b: 'Se lo voy a contar...', c: 'Él ya sabe tu nombre. Todos los que dormiste se lo dicen.' },
  co2: { lado: 'corr', ella: 0, n: 'Náufrago Corrompido', look: MUERTA(1, 4, 5), n_: 1, party: [['mazo', 'agua', 20]], gold: 640, a: 'El barco no se hundió. Lo jalaron. Yo lo jalé.', b: 'Tierra... firme...', sueno: 'Por fin tiene los pies secos.' },
  doscaras: { boss: 1, lado: 'jur', vase: 1, n: 'Dos Caras', look: L(0, 4, 4, 0, 1), n_: 1, k: 1, ai: 2, heals: 1, party: [['espada', 'fuego', 22, { fus: 'hielo', nick: 'Ocaso', relic: 1 }]], gold: 1800, a: ['Alto. Mira bien esto antes de morir, que casi nadie lo ha visto.', 'Dos almas en un solo acero. Fuego de un lado, hielo del otro. Vhorr la hizo frente a mí, y las dos gritaron.', 'Se llama Ocaso. Y este puente es suyo.'], b: 'Dos almas... y ninguna me quiso a mí...',
    async luego(W) { await say('Dos Caras salta el barandal. Del agua solo sube vapor.'); await ignarFusion(W); } },
  co3: { lado: 'jur', n: 'Juramentada Vesna', look: L(3, 3, 0, 7), n_: 2, party: [['arco', 'fuego', 21], ['katana', 'sombra', 21]], gold: 820, a: '¿Le ganaste a Dos Caras? Entonces su puesto está libre. Con tu cabeza me lo dan.', b: 'Quédate... con el puesto...', c: 'En el Puerto hay un chico que pregunta por su madre a todo el que pasa. No le mientas. Nosotros ya lo hicimos.' },
  co4: { lado: 'corr', ella: 1, n: 'Marinera Corrompida', look: MUERTA(6, 7, 1), n_: 2, party: [['lanza', 'agua', 21], ['dagas', 'hielo', 21]], gold: 760, a: 'La Capitana dijo: remen. Remamos. Dijo: más hondo. Más hondo.', b: '¿Ya llegamos...?', sueno: 'Mueve los brazos dormida. Sigue remando.' },
  pu1: { lado: 'jur', n: 'Contramaestre Olmo', look: L(2, 2, 1, 7), n_: 2, k: .88, party: [['hacha', 'agua', 22], ['guanteletes', 'tierra', 22]], gold: 900, a: 'La llave es mía. Me la dio la Capitana cuando todavía pestañeaba.', b: 'Tómala. Pesa más de lo que parece.', c: 'Yo la vi bajar. No hice nada. Por eso le juré a Vhorr: para no pensar en eso.' },
  pu2: { lado: 'corr', ella: 0, n: 'Vigía Corrompido', look: MUERTA(0, 2, 5), n_: 2, k: .88, party: [['arco', 'agua', 23], ['lanza', 'viento', 22]], gold: 880, a: 'Veo el fondo desde aquí. Está lleno de gente parada.', b: 'Ya no... veo nada...', sueno: 'La llave de bronce cuelga vacía de su cinturón. Ya la tienes tú.' },
  pu3: { lado: 'jur', n: 'Arponera Dalia', look: L(4, 3, 3, 7), n_: 1, k: .76, party: [['lanza', 'rayo', 22], ['mandoble', 'agua', 22]], gold: 940, a: 'Dos llaves no abren nada. La tercera está en mi cuello. Ven por ella.', b: 'Buen... arpón...', c: 'Si bajas, lleva la vida completa. Allá no hay dónde sentarse.' },
  ta1: { lado: 'corr', ella: 0, n: 'Buzo Corrompido', look: MUERTA(4, 1, 5), n_: 1, party: [['mazo', 'agua', 23]], gold: 820, a: 'Aquí abajo no se oye mi cabeza.', b: '... Silencio otra vez.', sueno: 'Le quitas el casco para que respire mejor.' },
  ta2: { lado: 'jur', n: 'Juramentado Piers', look: L(0, 2, 2, 7), n_: 2, party: [['baston', 'agua', 24], ['escudo', 'hielo', 23]], gold: 900, a: 'Vhorr le prometió al mar que volvería a subir. Tú eres el retraso.', b: 'Un... retraso largo...', c: 'Jala la palanca, anda. Entre más adentro, más difícil salir.' },
  ta3: { lado: 'corr', ella: 1, n: 'Cantora Corrompida', look: MUERTA(1, 2, 3), n_: 2, party: [['baston', 'agua', 24], ['guadana', 'sombra', 23]], gold: 880, a: 'La Capitana tararea. Yo le hago segunda. ¿Te sabes la canción?', b: 'Se me olvidó... la letra...', sueno: 'Tararea dormida. Es una canción de cuna.' },
  ancla: { boss: 1, lado: 'jur', n: 'Ancla', look: L(3, 4, 0, 5, 7), n_: 1, k: 1, ai: 2, heals: 1, party: [['mandoble', 'tierra', 25, { nick: 'Fondo Ciego', relic: 1, br: 'abisal' }]], gold: 2000, a: 'Yo sostengo este templo para que no flote. Imagínate lo que peso. Imagínate lo que pesa esto.', b: 'Ahora... te toca cargar a ti...', c: 'Ganar cansa más que perder. Ya lo vas a notar.' },
  teo: { lado: 'jur', n: 'Teo, el Juramentado', look: L(1, 0, 0, 7), n_: 2, k: .95, ai: 2, party: [['espada', 'sombra', 25], ['escudo', 'forja', 24]], gold: 1000, a: () => [`¡${G.name}! ¿Te acuerdas de mí? «Mi primera espada está viva, mírala pelear». Y me venciste en tres golpes.`, 'Todos me vencían en tres golpes. Vhorr no me corrompió. Le pedí trabajo.', 'Mírala pelear ahora.'], b: 'Cuatro golpes... Ya es algo.', c: 'Cada día practicaba. Cada día. Y nadie me dijo nunca que iba bien.' },
  ta4: { lado: 'corr', ella: 0, n: 'Farero Corrompido', look: MUERTA(5, 4, 5), n_: 2, party: [['escudo', 'agua', 25], ['arco', 'luz', 24]], gold: 920, a: 'Apagué el faro. Ella me lo pidió. Así nadie más llega.', b: 'Préndanlo... por favor...', sueno: 'Huele a aceite de lámpara.' },
  nerea: { boss: 1, lado: 'corr', ella: 1, orbe: 'agua', n: 'Nerea, la Corrompida', look: MUERTA(6, 1, 1, 7), n_: 2, k: .86, ai: 2, heals: 2, party: [['lanza', 'agua', 25], ['escudo', 'agua', 25], ['baston', 'agua', 25], ['katana', 'agua', 25], ['mandoble', 'agua', 26], ['hacha', 'agua', 26, { nick: 'Abisal', relic: 1 }]], gold: 3600,
    a: () => ['Shhh. Lo estoy durmiendo. A todo el puerto.', 'Cuando entró el mar cerré las compuertas, una por una, desde adentro. Me quedé del lado del agua. ¿Y sabes qué? El agua fue amable.', 'Tavi me espera a cenar, ¿verdad? Dile que... No. No le digas nada. Ya baja la marea, y tú bajas con ella.'], b: 'Dile... que apagué... la estufa...', cae: 'Nerea se recuesta en la piedra mojada, con la mejilla sobre las manos. El mar sale de la sala sin hacer ruido.', sueno: 'La cubriste con tu capa. Cuando todo acabe, Tavi vendrá a despertarla.' }
});
Object.assign(TR.p1, { b: 'En tres golpes... Siempre son tres golpes.', c: 'Practico cada día. Un día alguien me va a decir que voy bien.' });

/* ---------- Reglas nuevas ---------- */
/* Quien ya trae un arsenal alto de la historia anterior enfrenta rivales a su altura */
const alza = tr => { if (!G.flags.veterano || G.plus) return 0; const l = G.arsenal.map(w => w.lv).sort((a, b) => b - a).slice(0, 3), m = l.reduce((a, b) => a + b, 0) / l.length; return Math.max(0, Math.round(m - (tr.boss ? 0 : 2)) - Math.max(...tr.party.map(p => p[2]))); };
/* Después de perder: qué le pega más fuerte a lo que ese rival lleva primero en las manos */
const consejo = (tr, foe) => { const t = tandas(foe, tr.n_ || 1)[0].filter(Boolean).flatMap(w => w.t), l = TYPE_IDS.filter(a => typeMult(a, t) > 1).map(a => TYPES[a].n); return l.length ? `${tr.n.split(',')[0]} empieza con ${[...new Set(t)].map(a => TYPES[a].n).join(' y ')}. Le pega más fuerte: ${l.join(', ')}. En el Arsenal puedes poner esa arma en primer lugar.` : ''; };
/* Al vencer a un Corrompido o a un Juramentado puedes quedarte con una de sus armas */
async function reclama(tr, foe) {
  const c = await choose('¿Quieres quedarte con una de sus armas?', [...foe.map(w => `${wName(w)} · Nv ${w.lv}`), 'Dejarlas'], { cancel: false }); const w = foe[c]; if (!w) return; repair(w); w.uid = mkWeapon(w.f, w.t[0], 1).uid; seeDex(w, 2); sfx('catch'); const a = giveWeapon(w);
  await say([`${wName(w)} tiembla en tu mano y luego se calma. Ahora es tuya.`, ...(a === 'box' ? ['Tu cinturón está lleno: te espera en el Cofre de cualquier fragua.'] : [])]);
}
const VOCES = {
  viento: ['Una voz sube por el acero, tranquila, como quien habla desde otra habitación:', '«Ese orbe tiene dueño. Lo hice yo. Hice todo lo que corta en este mundo».', '«Quédate con el viento, Portador. A ver cuánto te pesa».'],
  natura: ['El orbe late como un corazón. La voz ya no suena tan lejos:', '«Dos. La Cazadora, la Segadora. ¿Te fijaste? Nunca los obligo. Solo les pregunto qué quieren salvar».', '«¿Y tú, qué quieres salvar?»'],
  agua: ['El agua del orbe refleja una cara que no es la tuya. Es un hombre cansado, con manos de herrero.', '«Tres. Ya no eres un accidente. Mandaré a alguien a esperarte».', '«Me llamo Vhorr. Te lo digo porque el acero ya me dijo cómo te llamas tú».']
};
async function daOrbe(W, tr) { const t = tr.orbe; G.orbes[t] = 1; G.flags['orbe_' + t] = 1; music('evolucion'); sfx('evo'); W.show = { orbe: t, t: Clock.t }; await say([`¡Obtuviste el Orbe de ${TYPES[t].n}!`, `Orbes reunidos: ${emblems()} de 10.`]); W.show = null; if (!OPTS.calm) W.quake = 500; sfx('sombra'); music('abismo'); await cine(sombraVhorr(t), [() => wait(900), 1, VOCES[t]]); worldMusic(); if (PODER[t]) await say(PODER[t]); G.vida = 1; G.arsenal.forEach(repair); }
/* Mejoras de la fragua: +2% a todo por cada una. El tope sube con cada orbe */
const topeMejora = () => Math.min(10, 2 + emblems()), costoMejora = w => { const n = (w.tp || 0) + 1, m = n < 4 ? 'hierro' : n < 7 ? 'acero' : 'mithril'; return { n, m, k: 2 + (n - 1) % 3, oro: 120 * n * n + 80 }; };
async function mejorar() {
  for (; ;) {
    const w = await run(new ParejaScene(todasLasArmas(), 'Elige el arma a mejorar')); if (!w) return; const { n, m, k, oro } = costoMejora(w);
    if (n > topeMejora()) { await say(n > 10 ? 'Esa arma ya no puede mejorar más. Está en su mejor momento.' : `Con ${emblems()} ${emblems() === 1 ? 'orbe' : 'orbes'} el fuego llega hasta +${topeMejora()}. Cada orbe que recuperes lo aviva.`); continue; }
    if (await choose(`${wName(w)} pasará a +${n}: todas sus estadísticas suben. Cuesta ${ITEMS[m].n} ×${k} (tienes ${G.bag[m] || 0}) y ${oro} de oro (tienes ${G.gold}).`, ['Mejorar', 'Ahora no']) !== 0) continue;
    if ((G.bag[m] || 0) < k || G.gold < oro) { sfx('deny'); await say('No te alcanza todavía.'); continue; } G.bag[m] -= k; if (G.bag[m] <= 0) delete G.bag[m]; G.gold -= oro; w.tp = n; for (let i = 0; i < 3; i++) { sfx('anvil'); await wait(200); } sfx('evo'); G.flags.mejoro = Math.max(G.flags.mejoro || 0, n); saveGame(true); await say(`${wName(w)} sale del fuego más firme que antes: +${n}.`);
  }
}
/* Armas salvajes únicas: se retan una vez; si se escapa o pierdes, sigue ahí */
async function fiera(W, e) {
  const [f, t, lv, o] = e.arma; if (await choose(`${o.nick} flota sobre la hierba. Ningún Portador la ha tocado. ¿Te acercas?`, ['Retarla', 'Todavía no']) !== 0) return; const q = G.plus ? nivelDe(lv) : Math.max(lv, lv + alza({ party: [[f, t, lv]] }));
  const r = await W.battle({ n: 2, dark: 1, foe: [mkWeapon(f, t, q, { iv: 22, ...o })] }); if (r !== 'win') return; G.flags[e.id] = 1; W.ents = W.ents.filter(x => x !== e); saveGame(true); await say(G.arsenal.concat(G.box).some(w => w.nick === o.nick) ? `${o.nick} viaja contigo. Avísale a Inara.` : `${o.nick} se apaga y no vuelve a levantarse. Avísale a Inara.`);
}
/* Partidas de la historia anterior: se conservan armas, objetos, cofres y encargos; la historia empieza de nuevo */
function renueva(s) {
  const f = s.flags || {}, v = Math.max(...s.arsenal.map(w => w.lv)) > 12; for (const k in f) if (/^(t_|r_|anvil_(volcan|ruinas|bastion)|puerta_(maestros|bastion)|fin$|brasa$|zaahita$|hielo_bos$)|_guard_/.test(k)) delete f[k];
  s.flags = f; s.hist = 2; s.orbes = {}; delete s.emb; if (v) f.veterano = 1; if (['volcan', 'ruinas', 'bastion', 'sant_ruinas'].includes(s.map)) Object.assign(s, { map: 'herreria', x: 6, y: 6, dir: 'up' }); if (s.last && ['volcan', 'ruinas', 'bastion'].includes(s.last.map)) s.last = { map: 'herreria', x: 5, y: 5 };
  if (s.last && ['pradera', 'bosque'].includes(s.last.map)) s.last = { map: 'fragua_' + s.last.map, x: 4, y: 5 };   // su yunque ahora está dentro de la fragua
}

/* ---------- Gente ---------- */
const dice = (l, n) => say(l, n), cuantos = (...l) => l.filter(k => G.flags[k]).length, da = async (it, n) => { for (const k in it) addItem(k, it[k]); sfx('item'); saveGame(true); await say(`${n} te dio ${Object.keys(it).map(k => `${ITEMS[k].n} ×${it[k]}`).join(' y ')}.`); };
async function ignarFusion(W) {
  await say(['¡Lo vi todo desde la orilla! ¡Ja! ¡Qué manera de partirle la cara! Las dos.', 'Eso que traía es un arma de Dos Almas. Yo creí que era cuento de fragua: dos armas del mismo tipo, de distinto elemento, hechas una sola.', 'Se hace con esto, Zaahita. Llevo veinte años cargándola sin saber para qué servía. Ya sé: era para ti.'], 'Ignar');
  G.flags.fusion = 1; addItem('zaahita'); W.show = { id: 'zaahita', t: Clock.t }; sfx('item'); await say('Recibiste Zaahita ×1. Ahora puedes fusionar armas en cualquier fragua.'); W.show = null;
  await say(['Necesitas dos del mismo tipo, en su forma final. La que nace se empuña sola y las otras dos no vuelven, así que piénsalo bien.', 'Yo me regreso a mi volcán. Huele raro últimamente. Si te digo la verdad, no quiero ir solo... pero voy a ir. ¡Nos vemos, Portador!'], 'Ignar');
}
Object.assign(TALK, {
  async brasa() {
    const F = G.flags, B = 'Brasa';
    if (!F.brasa) {
      F.brasa = 1; if (F.veterano) await say([`${G.name}. Siéntate. Lo que lograste cuenta, y tus armas siguen contigo, pero algo despertó mientras dormías.`], B); else { await say([`¡Mírala! ${wName(G.arsenal[0])} ya se siente a gusto en tu mano.`, 'Toma estos Sellos de Ánima y Kits. Debilita al Errante y lánzale un Sello a una de sus armas para domarla.'], B); }
      await say(['Escúchame bien. Hay gente que sale a los caminos y vuelve con los ojos rojos. Ya no manejan sus armas: sus armas los manejan a ellos. Les decimos Corrompidos.', 'Mi amiga Vera, la mejor cazadora de Zaah, está en la Pradera buscando de dónde sale todo esto. Ve con ella. Es gruñona, pero enseña bien.', 'Y usa las fraguas. Hay una en cada zona: ahí reparas, mejoras y forjas, y las armas que no quepan en tu cinturón de cinco van solas a su Cofre.'], B); return saveGame(true);
    }
    if (G.arsenal.length + G.box.length < 2) { await segundaArma(); return saveGame(true); }
    if (F.orbe_viento && !F.brasa2) {
      F.brasa2 = 1; await say(['¿Y Vera?', '...', 'Dormida. Entonces está viva. Con eso me basta por hoy.', 'Ese orbe lo conozco por los libros de mi maestro. Hay diez, uno por elemento. Con ellos el Primer Herrero, Vhorr, les dio alma a las armas hace mil años.', 'Si alguien los repartió entre los Corrompidos más fuertes, es que alguien los está dando. Y solo uno sabría cómo.', 'Ve al Bosque Esmeralda y busca a Silvana, la Segadora. Si el Bosque está enfermo, ella ya lo sabe.'], B); await da({ acero: 3, kit2: 2 }, B); return;
    }
    if (F.orbe_agua && !F.parte1) return finParte1();
    if (F.orbe_hielo && !F.parte2) return finParte2();
    if (!F.regalo && G.count.caught > 0) { F.regalo = 1; addItem('hierro', 3); addItem('nucleo_viento'); sfx('item'); return say(['¡Ya domaste tu primera arma! Te ganaste esto: Hierro ×3 y un Núcleo de Viento.', 'Examina el Yunque y elige «Forjar un arma». Tú decides el chasis.'], B); }
    return say(F.parte2 ? 'Duerme un rato. Yo cuido los orbes. ... No me mires así, estoy bien. Es el humo.' : F.orbe_tierra ? 'Las Ruinas Heladas están al norte del Bosque. Lleva abrigo, y lleva fuego.' : F.orbe_fuego ? 'Ignar duerme... Seguro ronca más fuerte que el volcán. Sigue al sur, al Cañón Roto. Yo le guardo su martillo.' : F.parte1 ? 'Sube al Paso Volcánico, al este de la Pradera. Ignar no contesta mis cartas y la montaña amaneció callada. Eso nunca es bueno.' : F.orbe_natura ? 'Silvana también... Sigue hacia la Costa, por el sur del Bosque. En el Puerto hay una capitana, Nerea. Es de las buenas.' : F.brasa2 ? 'Silvana está en su claro, al oeste del Bosque. Dile que vas de mi parte.' : 'Las armas evolucionan al nivel 10 y al 22. Con una Piedra también pueden cambiar de rama y ganar un segundo tipo.', B);
  },
  async vera(W, e) {
    const F = G.flags, V = 'Vera';
    if (!F.vera1) { F.vera1 = 1; await say(['No pises ahí. Gracias.', `¿Tú eres ${G.name}? Brasa escribió que venías. También escribió que no escuchas, así que lo diré una vez.`, 'Un arma sola es un palo con filo. Trae tres en el cinturón y hablamos. Baja la vida del Errante, lánzale el Sello y no tiembles.'], V); await da({ sello_b: 6 }, V); return; }
    if (!F.vera2) {
      if (G.arsenal.length < 3) return say(`Llevas ${G.arsenal.length}. Te pedí tres. La hierba alta está ahí, no muerde. Bueno, sí muerde.`, V);
      F.vera2 = 1; await say(['Tres. Y todavía tienes los dedos. Bien.', 'Mira esto: esquirlas negras. Aparecen donde un arma se quedó con alguien. Hay tres más en la Pradera, las huelo, pero si dejo este rastro lo pierdo.', 'Tráemelas. Y si ves a alguien con los ojos rojos, no le hables. Ya no está ahí.'], V); await da({ kit: 4, sello_b: 4 }, V); W.load('pradera', W.p.x, W.p.y, W.p.dir); return;
    }
    const n = cuantos('esq1', 'esq2', 'esq3'); if (n < 3) return say(`Llevas ${n} de tres esquirlas. Busca lo que brilla sin sol: una junto al río, una en la hierba del suroeste y otra cerca del Santuario.`, V);
    await say(['Están tibias. Y las tres apuntan al mismo lado: la cueva del norte.', 'Voy a entrar yo primero. Tú esperas a que pase el viento fuerte y luego me sigues. No antes.', `Oye, ${G.name}. Lo hiciste bien. No se lo cuentes a Brasa.`], V); F.abre_vendaval = 1; await da({ kit: 4, chispa: 1 }, V); await W.vanish(e);
  },
  async silvana(W, e) {
    const F = G.flags, S = 'Silvana';
    if (!F.brasa2) return say(['Eres Portador. Se te nota en los hombros.', F.orbe_viento ? 'Ese orbe que cargas... Habla primero con quien te mandó. Brasa debe saberlo antes que yo.' : 'El Bosque está inquieto y yo con él. Vuelve cuando sepas qué estás buscando.'], S);
    if (!F.silv1) { F.silv1 = 1; await say(['¿Vera? La conocí cuando no alcanzaba el arco de su padre.', 'Escucha el suelo. Algo bebe de las raíces, por debajo. Cada noche hay un árbol menos.', 'Puedo frenarlo un tiempo, con Savia Clara. Quedan cuatro gotas en todo el Bosque y yo no me puedo mover de aquí: si me voy, entra.', '¿Me ayudas? No te lo pediría si tuviera a alguien más.'], S); await da({ sello_t: 4, kit2: 2 }, S); W.load('bosque', W.p.x, W.p.y, W.p.dir); return; }
    const n = cuantos('sav1', 'sav2', 'sav3', 'sav4'); if (n < 4) return say(`Llevas ${n} de cuatro gotas de Savia Clara. Brillan donde el Bosque es más viejo. Ten cuidado: no eres quien más las quiere.`, S);
    if (!F.silv2) { if (!ganados('bq1', 'bq2')()) return say('Las cuatro. Pero hay dos sombras rondando el Bosque: un Juramentado al este y alguien de ojos rojos junto al camino del sur. Mientras sigan ahí no puedo abrir la raíz.', S); F.silv2 = 1; }
    await say(['Las cuatro... Gracias. Mira: la entrada se abre.', 'Abajo está el orbe de este Bosque. Lo he cuidado treinta años sin tocarlo. Si alguien lo está despertando, tengo que llegar antes.', 'Si al amanecer no he vuelto, no bajes a buscarme. Baja a detenerme.'], S); F.abre_raices = 1; await da({ kit2: 3, chispa: 1, aceite: 1 }, S); await W.vanish(e);
  },
  async ignar() { const F = G.flags, I = 'Ignar'; if (!F.ignar1) { F.ignar1 = 1; await say(['¡JA! ¡Un Portador! Ya era hora de ver a alguien que no quisiera morderme.', 'Ignar, del Paso Volcánico. Vine al Puerto por carbón y me encontré el puente tomado: un tipo de casco, con una espada que quema de un lado y congela del otro.', 'Le pegué con todo y ni se despeinó. Te ofrezco un trato: tú lo cansas y yo te echo porras.'], I); return da({ kit2: 3, aceite: 1 }, I); } return say('Su espada no se decide entre fuego y hielo. Piensa qué resiste las dos cosas. Y sube tus armas, que ese no perdona.', I); },
  async ignar2() { return say('Un ratito más y me voy. Quería ver el mar. En mi volcán todo lo que se mueve quema.', 'Ignar'); },
  async tavi() {
    const F = G.flags, T = 'Tavi'; if (F.orbe_agua) { if (!F.tavi2) { F.tavi2 = 1; await say(['¿La viste? ¿Está...?', 'Dormida. Está dormida nada más.', 'Entonces voy a prender la lámpara todas las noches, para que sepa dónde queda la casa.'], T); await da({ piedra_astral: 1 }, T); return; } return say('Ya aprendí a prender el faro. Anselmo dice que lo hago mejor que él, pero miente.', T); }
    if (!F.tavi1) { F.tavi1 = 1; return say(['¡Espera! ¿Vienes de la costa? ¿Viste a mi mamá? Es alta, trae una cinta roja y grita mucho.', 'Cuando entró el mar cerró las compuertas del templo y nos salvó a todos. Pero se quedó adentro. Eso fue hace un mes.', 'Su tripulación tiene las tres llaves y nadie me deja pasar. Dicen que ella está bien. Pero no me miran cuando lo dicen.'], T); }
    return say(`Las llaves las tienen el Contramaestre, en el muelle del oeste; el Vigía, en el del este, y Dalia, junto a las rocas. Llevas ${['pu1', 'pu2', 'pu3'].filter(t => F['t_' + t]).length} de tres.`, T);
  },
  async anselmo() { const ok = ganados('pu1', 'pu2', 'pu3')(); if (ok && !G.flags.abre_templo) { G.flags.abre_templo = 1; sfx('door'); await say(['Las tres llaves... Yo construí esa cerradura, ¿sabes? Trae acá.', 'Listo. Está abierto. Nerea aprendió a nadar colgada de mi bote.', 'Si ya no es ella, no la dejes sufrir. Y si todavía queda algo, tráemela.'], 'Anselmo'); return saveGame(true); } return say(G.flags.orbe_agua ? 'El mar bajó un palmo anoche. Hacía un mes que no lo hacía.' : ok ? 'El templo está abierto, al final del muelle largo.' : 'Cuando juntes las tres llaves, tráemelas. La cerradura la hice yo y tiene su maña.', 'Anselmo'); },
  async vecina() { return say(G.flags.orbe_agua ? 'Hoy el agua amaneció quieta. No sé qué hiciste allá abajo, pero gracias.' : pick(['De noche se oye a alguien tararear debajo del muelle. Dormimos con cera en los oídos.', 'La Capitana nunca dejó a nadie atrás. Por eso nos da tanto miedo que no suba.', 'En la fragua, Moira te mejora las armas. Le pone corazón, y cobra por él.']), 'Vecina'); },
  async abuela_mar() { return say(G.flags.orbe_agua ? 'Una madre sabe cuándo su hija está dormida y cuándo no. Está dormida.' : 'Mi hija no está muerta. El agua me lo diría.', 'Madre de Nerea'); },
  async guardia() { return say(G.flags.parte2 ? 'Seis. Mi hija te dibujó en la pared de la casa. Con seis bolas en la cabeza, pero se entiende.' : G.flags.parte1 ? 'Tres orbes. Ayer alguien abrió una ventana. Un rato nada más, pero la abrió.' : pick(['Al norte está la Pradera del Filo. Si te hieren, llega a una fragua como puedas. Ahí curan gratis y cierran la puerta.', 'De noche se paran del otro lado. No golpean. Nada más dicen nuestros nombres.', 'Rosa hace el turno de noche. Salió a buscar a los que faltan. Le guardo el puesto.']), 'Guardia'); },
  async guardia_volcan(W, e, ok) { return say(ok && G.flags[e.id] ? 'Si ves a Ignar, dile que nos debe una ronda. Dile que... que venga a pagarla.' : ok ? ['Ignar pasó corriendo y mandó cerrar. «Nadie entra», gritó, «hasta que yo salga». Desde entonces el volcán no suelta ni humo.', 'Brasa mandó decir que a ti sí te deje. Yo también quiero saber. Pasa.'] : 'Alto. El Paso Volcánico está cerrado. Ignar se llevó la llave y dijo que volvería con carbón.', 'Guardia del Paso'); },
  async guardia_ruinas(W, e, ok) { return say(ok && G.flags[e.id] ? 'Arriba hay una doctora, Eira. Mi hermano subió a que lo curara. Si lo ves, dile que mamá ya no está enojada.' : ok ? ['Cinco orbes... Entonces no eres de los que suben a morirse.', 'Hace un mes la gente subía con sus dormidos en brazos, a buscar a la doctora Eira. Bajaban sin ellos. Ahora ya ni bajan. Ten cuidado.'] : 'Las Ruinas Heladas están cerradas. Los que subieron la semana pasada no han bajado, y a los que bajaron no los dejé entrar.', 'Guardia del Norte'); },
  async ruy() { return say('La fragua no cierra. Si cierro, los que vienen heridos se quedan afuera. Usa el Yunque para reparar y mejorar, y el Cofre para lo que no quepa en tu cinturón.', 'Herrero Ruy'); },
  async tilda() { return say('No dejes la puerta abierta. Del Bosque ya no sale nada bueno. El Yunque y el Cofre son tuyos mientras los necesites.', 'Herrera Tilda'); },
  async moira() { return say('La sal se come el acero. Por eso lo templo dos veces. Yunque y Cofre, donde siempre.', 'Herrera Moira'); },
  async inara3() { return say('En esta costa el acero flota. No me preguntes cómo.', 'Inara'); },
  async inara() { return say('Yo no cazo Corrompidos. Cazo lo que nadie ha podido tocar.', 'Inara'); },
  async caravana() { return say('Ya casi vuelvo al camino. Con escolta como la tuya, a lo mejor llegamos todos.', 'Caravanera Zoe'); },
  async inara2() { return say('El Bosque de noche tiene dos lunas. Una no es luna.', 'Inara'); }
});
async function finParte1() {
  const B = 'Brasa', A = 'Aurelio'; G.flags.parte1 = 1;
  await say(['Tres orbes. Ponlos aquí, sobre el yunque. No los toques mucho rato.', 'Ya no hay duda: es Vhorr. Mil años después volvió por lo que hizo.'], B); await fadeOut(300); await wait(300); await fadeIn(300); sfx('door');
  await say(['Perdonen que entre sin llamar. Aurelio, del Bastión. Vine a pie, así que esto es serio.', 'El Primer Herrero levantó otra vez su fragua, más allá de las montañas. La cierran diez cerrojos, y cada orbe es una llave. Por eso se los dio a los más fuertes: para que nadie los junte.', `Tú ya tienes tres, ${G.name}. Nadie llegó tan lejos desde que existe el Bastión.`, 'El que sigue es el de Fuego. Y el hombre que lo cuidaba dejó de contestar mis cartas.'], A);
  await say(['Ignar...', `Descansa esta noche, ${G.name}. Mañana sube la montaña.`], B); await fadeOut(700); G.arsenal.forEach(repair); G.vida = 1; saveGame(true); await run(new CapituloScene()); worldMusic(); await fadeIn(400);
  await say('El Paso Volcánico está al este de la Pradera. Antes de subir, repara tus armas y mejora lo que puedas.'); saveGame(true);
}
class CapituloScene {
  constructor(n = 'PRIMERA') { this.t = 0; this.n = n; } enter() { music('abismo'); fadeIn(700); }
  update(dt) { this.t += dt; Parts.update(dt); } sal() { if (this.t < 1500 || this.f) return; this.f = 1; fadeOut(600).then(() => this.done()); } key() { this.sal(); } tap() { this.sal(); }
  draw(cx) { const W = View.W, H = View.H, t = this.t; forgeSky(cx, W, H, Math.round(H * .8)); cx.globalAlpha = .55; box(0, 0, W, H, '#0c0814'); cx.globalAlpha = 1; textC(`FIN DE LA ${this.n} PARTE`, W / 2, H * .18, GOLD, '#28101c'); TYPE_IDS.forEach((q, i) => { const a = i / 10 * 6.283 - 1.57, on = !!G.orbes[q]; cx.drawImage(orbeIcon(q, on), Math.round(W / 2 + Math.cos(a) * Math.min(W * .3, 110) - 12), Math.round(H * .52 + Math.sin(a) * H * .2 - 12 + (on ? Math.sin(t / 500 + i) * 2 : 0))); }); textC(`${emblems()} de 10 orbes`, W / 2, H * .52 - 6, '#ffffff', '#28101c'); textC(`${G.name} · ${fmtTime(G.time)} · ${G.count.won} combates ganados`, W / 2, H * .82, '#ffe0b0', '#28101c'); if (t > 1500 && t % 1100 < 700) textC(View.touch ? 'Toca para seguir' : `Pulsa ${teclaOk()} para seguir`, W / 2, H - 16, '#e0a890', '#28101c'); }
}

/* ---------- Misiones principales, en orden ---------- */
const PRINCIPAL = [
  { n: 'El acero llama', ok: F_('brasa'), d: 'Habla con Brasa, la herrera.' },
  { n: 'La cazadora', ok: F_('vera1'), d: 'Sal de la aldea por el norte y busca a Vera, junto a la entrada de la Pradera del Filo.' },
  { n: 'Manos con filo', ok: F_('vera2'), d: () => `Doma armas en la hierba alta hasta llevar tres en el cinturón (${Math.min(3, G.arsenal.length)}/3) y vuelve con Vera.` },
  { n: 'Esquirlas negras', ok: F_('abre_vendaval'), d: () => `Junta tres esquirlas negras en la Pradera (${cuantos('esq1', 'esq2', 'esq3')}/3) y llévaselas a Vera.` },
  { n: 'Lo que silba en la cueva', ok: ganados('vd1', 'vd2', 'vd3', 'vd4'), d: () => `Entra a la Cueva del Vendaval, al norte de la Pradera, y vence a sus cuatro guardianes (${['vd1', 'vd2', 'vd3', 'vd4'].filter(t => G.flags['t_' + t]).length}/4).` },
  { n: 'El orbe del Viento', ok: F_('orbe_viento'), d: 'Cruza la reja, al fondo de la Cueva del Vendaval. Repara antes en la fragua.' },
  { n: 'Malas noticias', ok: F_('brasa2'), d: 'Vuelve con Brasa, en Aldea Yunque, y cuéntale lo de Vera.' },
  { n: 'La Segadora', ok: F_('silv1'), d: 'Ve al oeste, al Bosque Esmeralda, y habla con Silvana en su claro.' },
  { n: 'Savia Clara', ok: () => cuantos('sav1', 'sav2', 'sav3', 'sav4') === 4, d: () => `Junta cuatro gotas de Savia Clara en el Bosque Esmeralda (${cuantos('sav1', 'sav2', 'sav3', 'sav4')}/4).` },
  { n: 'Sombras entre los árboles', ok: ganados('bq1', 'bq2'), d: 'Vence al Juramentado del este del Bosque y a la mujer de ojos rojos del camino del sur.' },
  { n: 'La raíz se abre', ok: F_('abre_raices'), d: 'Vuelve con Silvana, en su claro.' },
  { n: 'Raíces Hondas', ok: ganados('rh1', 'rh2', 'rh3', 'bruno'), d: () => `Baja a las Raíces Hondas, en el claro de Silvana, y vence a los cuatro que cuidan el nudo (${['rh1', 'rh2', 'rh3', 'bruno'].filter(t => G.flags['t_' + t]).length}/4).` },
  { n: 'El orbe de Natura', ok: F_('orbe_natura'), d: 'Detén a Silvana, al fondo de las Raíces Hondas.' },
  { n: 'Camino al mar', ok: F_('ignar1'), d: 'Las raíces negras del sur del Bosque se secaron. Baja por ahí a la Costa del Naufragio.' },
  { n: 'El puente de Dos Caras', ok: F_('t_doscaras'), d: 'Un hombre con una espada de dos almas cuida el puente de la Costa. Véncelo.' },
  { n: 'El chico del puerto', ok: F_('tavi1'), d: 'Sigue al este hasta Puerto Hundido y habla con la gente.' },
  { n: 'Tres llaves de marea', ok: ganados('pu1', 'pu2', 'pu3'), d: () => `Quítale las llaves del templo a la tripulación de la Capitana (${['pu1', 'pu2', 'pu3'].filter(t => G.flags['t_' + t]).length}/3): muelle oeste, muelle este y rocas del este.` },
  { n: 'La cerradura de Anselmo', ok: F_('abre_templo'), d: 'Lleva las tres llaves a Anselmo, el viejo del muelle.' },
  { n: 'Agua hasta el techo', ok: F_('pal_templo3'), d: () => `Mueve las tres palancas del Templo Anegado (${cuantos('pal_templo1', 'pal_templo2', 'pal_templo3')}/3).` },
  { n: 'El orbe del Agua', ok: F_('orbe_agua'), d: 'Encuentra a la Capitana Nerea, al norte del Templo Anegado.' },
  { n: 'Tres orbes sobre el yunque', ok: F_('parte1'), d: 'Lleva los tres orbes a Brasa, en Aldea Yunque.' }
];
const paso = () => PRINCIPAL.findIndex(p => !p.ok());
function objective() { const p = PRINCIPAL[paso()]; return p ? tx(p.d) : FINAL(); }

/* ---------- Encargos nuevos ---------- */
Object.assign(QUESTS, {
  caza1: { n: 'Cacería: Relámpago', q: 'Inara', z: 'Pradera del Filo', d: 'Reta a Relámpago, unas dagas salvajes detrás de las rocas del este de la Pradera.', ok: F_('fi_rayo'), pago: { piedra_tormenta: 1, sello_t: 2 }, oro: 400,
    pide: 'Soy Inara. Cazo armas que nadie ha podido tocar. Hay unas dagas de Rayo al este, detrás de las rocas agrietadas. Yo ya no soy tan rápida. ¿Las retas por mí?', espera: 'Al este, pasando las rocas. Necesitas algo pesado para abrirte camino.', listo: ['¿Sigues con cejas? Entonces fue un buen combate.', 'Hay más como esa. Búscame en el Bosque.'] },
  hierro: { n: 'Fuego para Ruy', q: 'Herrero Ruy', z: 'Fragua de la Pradera', d: 'Lleva 6 de Hierro a Ruy, en la fragua de la Pradera.', toma: { hierro: 6 }, pago: { acero: 4, kit2: 1 }, oro: 200,
    pide: 'Todos quieren mejorar sus armas y nadie trae hierro. Con seis lingotes abro otra semana. ¿Me ayudas?', espera: 'Seis de Hierro. Las vetas de la Pradera y de la cueva tienen de sobra.', listo: ['¡Eso es hierro del bueno!', 'Ten, acero. Para cuando tus armas pidan algo más serio.'] },
  setas: { n: 'Setas de luna', q: 'Herrera Tilda', z: 'Fragua del Bosque', d: 'Recoge 4 setas de luna en el Bosque Esmeralda.', ok: () => cuantos('set1', 'set2', 'set3', 'set4') === 4, prog: () => `${cuantos('set1', 'set2', 'set3', 'set4')}/4`, pago: { aceite: 2, chispa: 1 }, oro: 350,
    pide: 'El aceite de mi fragua lleva setas de luna y ya no me atrevo a salir por ellas. Son cuatro, brillan poquito. ¿Irías?', espera: 'Crecen lejos del camino, donde la hierba está más oscura.', listo: ['Huelen a tierra mojada y a susto. Perfectas.'] },
  calma: { n: 'Bosque en calma', q: 'Médico Ferrán', z: 'Bosque Esmeralda', zona: 'bosque', meta: 8, d: 'Gana 8 combates contra armas salvajes en el Bosque Esmeralda.', pago: { kit2: 4, sello_t: 2 }, oro: 500,
    pide: 'Cada noche traigo heridos de este bosque. Si alguien calmara a ocho Errantes, yo dormiría una vez. ¿Serías tú?', espera: 'Todavía llegan con cortes. Sigue.', listo: ['Anoche no tocó nadie a mi puerta. No sabes lo que es eso.'] },
  caza2: { n: 'Cacería: Luna Hueca', q: 'Inara', z: 'Bosque Esmeralda', d: 'Reta a Luna Hueca, un arco de Sombra escondido tras la maleza del suroeste del Bosque.', ok: F_('fi_luna'), pago: { piedra_umbria: 1, kit2: 2 }, oro: 700,
    pide: 'Este es un arco de Sombra. Se esconde detrás de la maleza espinosa, al suroeste. Le tiré tres Sellos y me los devolvió. ¿Vas?', espera: 'Suroeste, detrás de la maleza. Un arma de filo te abre paso.', listo: ['Te salió sombra en la voz. Se quita en un par de días.', 'Falta una. La más grande. Nos vemos en la Costa.'] },
  caravana: { n: 'Carga perdida', q: 'Caravanera Zoe', z: 'Costa del Naufragio', d: 'Encuentra los 3 cajones que la caravana perdió en la Costa.', ok: () => cuantos('caja1', 'caja2', 'caja3') === 3, prog: () => `${cuantos('caja1', 'caja2', 'caja3')}/3`, pago: { mithril: 2, sello_t: 3 }, oro: 900,
    pide: 'Nos asaltaron antes de llegar al puente y perdí tres cajones. Si regreso sin ellos, mejor no regreso. ¿Me echas una mano?', espera: 'Tres cajones, con sello azul. Uno cayó cerca del agua, eso lo vi.', listo: ['¡Los tres! ¡Y cerrados!', 'Abre este. Sí, ese. Quédatelo.'] },
  marea: { n: 'Playa segura', q: 'Herrera Moira', z: 'Fragua del Puerto', zona: 'costa', meta: 10, d: 'Gana 10 combates contra armas salvajes en la Costa del Naufragio.', pago: { piedra_solar: 1, kit2: 3 }, oro: 1000,
    pide: 'Los pescadores no salen porque la playa está llena de Errantes. Diez menos y vuelven al agua. ¿Te animas?', espera: 'Todavía no sale ni una barca. Sigue limpiando.', listo: ['Hoy salieron cuatro barcas. Volvieron las cuatro.'] },
  caza3: { n: 'Cacería: Marejada', q: 'Inara', z: 'Costa del Naufragio', d: 'Reta a Marejada, un hacha de Agua en la playa del este de la Costa.', ok: F_('fi_marea'), pago: { drusa: 2, sello_m: 1 }, oro: 1400,
    pide: 'Marejada. Un hacha que partió un barco en dos, ese de allá. Si la vences, me retiro. Si te vence, también. ¿Trato?', espera: 'En la playa del este, pasando el barco. Ve con la vida completa.', listo: ['...', 'Entonces ya está. Toda la vida cazando y la última la cazaste tú. Qué alivio.'] },
  temple: { n: 'Acero con carácter', q: 'Guardia', z: 'Aldea Yunque', d: 'Mejora un arma hasta +3 en cualquier fragua y enséñasela al Guardia de la aldea.', ok: () => todasLasArmas().some(w => w.tp >= 3), pago: { acero: 4, mithril: 1 }, oro: 600,
    pide: 'Dicen que en las fraguas ya pueden subir un arma hasta +3. Yo quiero ver una antes de creerlo. ¿Me la enseñas cuando la tengas?', espera: 'Un arma +3. En el Yunque, «Mejorar un arma».', listo: ['Se ve igual... hasta que te acercas. Ya entendí.'] }
});
for (const k in QUESTS) { const q = QUESTS[k]; if (q.meta) { q.ok = () => (G.flags['n_' + k] || 0) >= q.meta; q.prog = () => `${Math.min(q.meta, G.flags['n_' + k] || 0)}/${q.meta}`; } }
{ const antes = Misiones.gano.bind(Misiones); Misiones.gano = z => { antes(z); for (const k in QUESTS) { const q = QUESTS[k]; if (q.zona !== z || Misiones.st(k) !== 1) continue; const n = G.flags['n_' + k] = (G.flags['n_' + k] || 0) + 1; if (n === q.meta) Toast.add(`Encargo listo: habla con ${q.q}`); } }; }
TALK.ferran = () => say('Silencio. Qué medicina tan barata.', 'Médico Ferrán');
encarga({ inara: 'caza1', ruy: 'hierro', tilda: 'setas', ferran: 'calma', inara2: 'caza2', caravana: 'caravana', moira: 'marea', inara3: 'caza3', guardia: 'temple' });

/* ---------- Dónde está cada quien ---------- */
{
  const P = MAPS.pradera, B = MAPS.bosque, brilla = (m, id, x, y, si, text) => m.E('brillo', x, y, { id, when: () => !G.flags[id] && si(), text }).O(' ', x, y);
  P.E('npc', 20, 30, { look: L(2, 3, 3, 1, 2), dir: 'right', talk: 'vera', when: aun('abre_vendaval') }).O(' ', 20, 30, 2, 1).E('npc', 37, 20, { look: L(1, 3, 1, 5), dir: 'up', talk: 'inara' });
  const e = 'Una esquirla negra, tibia. Cuando la levantas, todas tus armas guardan silencio.'; brilla(P, 'esq1', 31, 12, F_('vera2'), e); brilla(P, 'esq2', 6, 29, F_('vera2'), e); brilla(P, 'esq3', 26, 6, F_('vera2'), e);
  for (const t of ['p1', 'p3']) P.ents.find(q => q.t === t).when = aun('orbe_viento');
  B.E('npc', 9, 17, { look: L(0, 1, 6, 2, 3), dir: 'down', talk: 'silvana', when: aun('abre_raices') }).E('npc', 20, 33, { look: L(1, 3, 1, 5), dir: 'up', talk: 'inara2' }).E('npc', 33, 29, { look: L(4, 0, 4, 6), dir: 'left', talk: 'ferran' }).O(' ', 32, 29, 2, 2);
  const s = 'Savia Clara. Una sola gota, redonda y tibia, que late.'; brilla(B, 'sav1', 35, 25, F_('silv1'), s); brilla(B, 'sav2', 26, 13, F_('silv1'), s); brilla(B, 'sav3', 21, 35, F_('silv1'), s); brilla(B, 'sav4', 35, 5, F_('silv1'), s);
  const h = 'Una seta de luna. Alumbra apenas lo suficiente para encontrar la siguiente.', q = () => Misiones.st('setas') === 1; brilla(B, 'set1', 38, 22, q, h); brilla(B, 'set2', 25, 16, q, h); brilla(B, 'set3', 6, 22, q, h); brilla(B, 'set4', 25, 26, q, h);
  B.E('trainer', 35, 20, { t: 'bq1', dir: 'left', sight: 0, when: F_('silv1') }).E('trainer', 25, 36, { t: 'bq2', dir: 'up', sight: 0, when: F_('silv1') }).O(' ', 34, 20, 3, 2).O(' ', 24, 36, 3, 2);
}
