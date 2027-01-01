/* ============================================================
   MÓDULO 19 · ENCARGOS E HISTORIA DE KAEL
   Estado en G.flags: q_<id> = 1 aceptado, 2 cumplido.
   t_k1…t_k6 = duelos ganados a Kael; r_<id> = ya te retó una vez.
   ============================================================ */
const enZona = id => () => G.flags['n_' + id] || 0;
const QUESTS = {
  dagas: { n: 'Unas Dagas de cerca', q: 'Mila', z: 'Aldea Yunque', d: 'Lleva unas Dagas en tu cinturón y enséñaselas a Mila.', ok: () => G.arsenal.some(w => w.f === 'dagas'), pago: { sello_b: 4, kit: 2 }, oro: 150,
    pide: '¡Quiero ver unas Dagas! Dicen que atacan dos veces seguidas. Si domas unas, ¿me las enseñas?', espera: '¿Y las Dagas? Viven en la hierba de la Pradera y del Bosque.', listo: ['¡Son dos! ¡Y las dos me están mirando!', 'Te doy mi colección de Sellos. Tú los vas a usar mejor que yo.'] },
  medalla: { n: 'La medalla perdida', q: 'Viejo Tomás', z: 'Pradera del Filo', d: 'Busca la medalla de Tomás en un claro, entre la hierba alta del noroeste.', ok: () => !!G.flags.obj_medalla, pago: { chispa: 1, kit: 3 }, oro: 300,
    pide: 'Hace años perdí mi medalla de Portador en la Pradera, en un claro entre la hierba alta del noroeste. Mis rodillas ya no llegan. ¿La buscarías?', espera: 'Es un claro pequeño, al noroeste de la Pradera. Si algo brilla en el suelo, es ella.', listo: ['Mi medalla... Todavía huele a hierba.', 'Yo también quise ser Gran Portador de Zaah. Me alegra que el camino lo siga alguien como tú.'] },
  nombre: { n: 'Un nombre propio', q: 'Abuela', z: 'Tu casa', d: 'Ponle un nombre a un arma de tu cinturón: Arsenal, elige el arma y «Poner nombre».', ok: () => G.arsenal.some(w => w.nick && !w.relic), pago: { drusa: 1 }, oro: 0,
    pide: 'Tu abuelo le ponía nombre a todas sus armas. Decía que así dejaban de ser hierro y se volvían familia. ¿Le pones nombre a una de las tuyas?', espera: 'Abre tu Arsenal, elige un arma y ponle el nombre que te guste. No hay nombres malos.', listo: () => [`${G.arsenal.find(w => w.nick && !w.relic)?.nick}... Qué bonito nombre. Mira cómo brilla cuando lo digo.`, 'Esta Drusa era de tu abuelo. Le habría gustado que la tuvieras.'] },
  rebano: { n: 'Pradera tranquila', q: 'Pastora Inés', z: 'Pradera del Filo', d: 'Gana 6 combates contra armas salvajes en la Pradera.', ok: () => enZona('pradera')() >= 6, prog: () => `${Math.min(6, enZona('pradera')())}/6`, pago: { sello_t: 4 }, oro: 250,
    pide: 'Las armas salvajes andan inquietas y mis ovejas no quieren salir. ¿Ganarías seis combates en la hierba de la Pradera para calmarlas?', espera: 'Todavía se oye acero en la hierba. ¡Vas muy bien, sigue así!', listo: ['Escucha... Nada. Solo viento. ¡Gracias!', 'Unos Sellos que cambié por lana. A ti te sirven más.'] },
  botica: { n: 'Remedio de Natura', q: 'Boticaria Runa', z: 'Bosque Esmeralda', d: 'Lleva 2 Núcleos de Natura a Runa, en la entrada del Bosque.', toma: { nucleo_natura: 2 }, pago: { piedra_umbria: 1, kit2: 2 }, oro: 0,
    pide: 'Preparo un aceite que cura el óxido, pero me faltan dos Núcleos de Natura. ¿Me los consigues?', espera: 'Los Núcleos de Natura salen de las armas de ese elemento y de algunas vetas del Bosque.', listo: ['¡Justo a tiempo! El aceite ya estaba burbujeando.', 'Esta Piedra Umbría me la dio el bosque. Ahora es tuya.'] },
  veta: { n: 'Acero para la mina', q: 'Capataz Petra', z: 'Paso Volcánico', d: 'Lleva 4 de Acero a Petra, junto a la fragua del Paso Volcánico.', toma: { acero: 4 }, pago: { mithril: 3, aceite: 1 }, oro: 400,
    pide: 'El calor me derritió los picos. Con cuatro lingotes de Acero hago otros. Pago con Mithril, que aquí sobra.', espera: 'Cuatro de Acero. Las vetas grises de por aquí tienen, solo hay que golpear con ganas.', listo: ['¡Buen Acero! Con esto llego hasta el fondo de la montaña.', 'Trato es trato: Mithril del bueno.'] },
  abrigo: { n: 'Una llama en el hielo', q: 'Explorador Nils', z: 'Ruinas Heladas', d: 'Lleva en tu cinturón un arma de Fuego que ya haya evolucionado.', ok: () => G.arsenal.some(w => w.t.includes('fuego') && w.st > 0), pago: { piedra_astral: 1 }, oro: 800,
    pide: 'S-se me apagó la antorcha hace dos días. ¿T-tienes un arma de Fuego? Una ya evolucionada, que dé calor de verdad.', espera: 'F-Fuego... Las del Paso Volcánico servirían. Aquí t-te espero. No me voy a mover, eso seguro.', listo: ['Ahhh... Ya siento los dedos. ¡Todos!', 'Encontré esta Piedra Astral bajo la nieve. Llévatela, me salvaste.'] },
  guardia: { n: 'Las tres guardias', q: 'Veterana Oda', z: 'Bastión de los Maestros', d: 'Vence a las tres guardias del patio del Bastión.', ok: () => ['s1', 's2', 's3'].every(t => G.flags['t_' + t]), prog: () => `${['s1', 's2', 's3'].filter(t => G.flags['t_' + t]).length}/3`, pago: { drusa: 3 }, oro: 1000,
    pide: 'Yo entrené a las tres guardias del patio y ya nadie las hace sudar. Véncelas a las tres y te daré mis últimas Drusas.', espera: 'Mara, Rolf y la Guardia Real. Las tres. Sin atajos.', listo: ['¡Las tres! Hasta aquí escuché el acero.', 'Úsalas bien. Aurelio no se parece a nadie que hayas enfrentado.'] }
};
const tx = v => typeof v === 'function' ? v() : v;
const Misiones = {
  st: id => G.flags['q_' + id] || 0,
  ok(id) { const q = QUESTS[id]; return q.toma ? Object.keys(q.toma).every(k => (G.bag[k] || 0) >= q.toma[k]) : q.ok(); },
  lista() { return Object.keys(QUESTS).filter(id => this.st(id)).map(id => ({ id, ...QUESTS[id], hecha: this.st(id) === 2, lista: this.st(id) === 1 && this.ok(id) })).sort((a, b) => a.hecha - b.hecha || b.lista - a.lista); },
  prog(id) { const q = QUESTS[id]; if (q.prog) return q.prog(); if (q.toma) { const k = Object.keys(q.toma)[0]; return `${Math.min(q.toma[k], G.bag[k] || 0)}/${q.toma[k]}`; } return ''; },
  pago(q) { return Object.keys(q.pago).map(k => `${ITEMS[k].n} ×${q.pago[k]}`).concat(q.oro ? [`${q.oro} oro`] : []).join(', '); },
  /* signo sobre la cabeza de quien da el encargo */
  puede: id => !QUESTS[id].si || QUESTS[id].si(),
  signo(e) { const id = DA[e.talk]; if (!id || !this.puede(id) || e.talk === 'abuela' && !G.flags.abuela) return ''; const s = this.st(id); return s === 0 ? '!' : s === 1 && this.ok(id) ? '?' : ''; },
  gano(z) { if (z === 'pradera' && this.st('rebano') === 1) { G.flags.n_pradera = (G.flags.n_pradera || 0) + 1; if (G.flags.n_pradera === 6) Toast.add('Encargo listo: habla con Inés'); } },
  /* conversa el encargo; devuelve false si ya se cumplió y toca la plática de siempre */
  async habla(id) {
    const q = QUESTS[id], F = G.flags, k = 'q_' + id; if (F[k] === 2) return false;
    if (!F[k]) { if (await choose(q.pide, ['Cuenta conmigo', 'Ahora no'], { who: q.q }) !== 0) return true; F[k] = 1; sfx('ok'); saveGame(true); if (!this.ok(id)) { await say('Anotado en Misiones, dentro del menú.'); return true; } }
    if (!this.ok(id)) { await say(q.espera, q.q); return true; }
    await say(tx(q.listo), q.q); for (const i in q.toma) { G.bag[i] -= q.toma[i]; if (G.bag[i] <= 0) delete G.bag[i]; } for (const i in q.pago) addItem(i, q.pago[i]); G.gold += q.oro; F[k] = 2; sfx('catch'); saveGame(true); await say(`¡Encargo cumplido! Recibiste ${this.pago(q)}.`); return true;
  }
};
/* quién da cada encargo: si no hay nada pendiente, conversa como siempre */
const DA = {}; function encarga(l) { for (const t in l) { DA[t] = l[t]; const antes = TALK[t]; TALK[t] = async (W, e) => { if (!Misiones.puede(l[t]) || t === 'abuela' && !G.flags.abuela) return antes(W, e); if (!await Misiones.habla(l[t])) return antes(W, e); }; } }
const DA1 = { nina: 'dagas', viejo: 'medalla', abuela: 'nombre', pastora: 'rebano', runa: 'botica', petra: 'veta', nils: 'abrigo', oda: 'guardia' };
for (const [t, despues] of [['pastora', 'Mis ovejas ya salen solas. Te mandan saludos, creo.'], ['runa', 'El aceite quedó perfecto. El bosque huele a menta y a hierro.'], ['petra', '¿Oyes eso? Es la montaña quejándose. Buena señal.'], ['nils', 'Con esa llama cerca, hasta las Ruinas se ven bonitas.'], ['oda', 'Escucha a tus armas. Lo demás es ruido.']]) TALK[t] = () => say(despues, QUESTS[DA1[t]].q);
encarga(DA1);

/* ---------- Kael, el rival ---------- */
const KAEL = L(1, 1, 4, 7, 3), premio = async (it, t) => { for (const k in it) addItem(k, it[k]); sfx('item'); saveGame(true); await say(`Kael te dio ${Object.keys(it).map(k => `${ITEMS[k].n} ×${it[k]}`).join(' y ')}.`); };
Object.assign(TR, {
  k1: { n: 'Kael', look: KAEL, n_: 2, party: [['katana', 'sombra', 7], ['escudo', 'forja', 6]], gold: 200, b: 'Tch... Suerte de principiante.',
    a: () => [`Así que tú eres ${G.name}. Brasa te dio un arma y ya sales a los caminos.`, 'Soy Kael. Hay un hombre detrás de todos esos ojos rojos, y lo voy a vencer yo, antes que nadie. Tú ve calentando mi lugar.'], r: 'Sabía que volverías. Mi katana sigue afilada.',
    async luego() { await say([`¿Le hablas a tu ${wName(G.arsenal[0])}? ¿En serio?`, 'La mía no tiene nombre. Es una herramienta: corta y ya.', 'Ten, a mí me sobran. Nos veremos en el Bosque.'], 'Kael'); await premio({ sello_b: 5 }); } },
  k2: { n: 'Kael', look: KAEL, n_: 2, ai: 1, party: [['escudo', 'forja', 14], ['katana', 'sombra', 15]], gold: 420, b: 'No... ¿Por qué no me responde?',
    a: ['Llegas tarde. Le pedí a Silvana que me enseñara y me mandó a dormir. ¡A dormir!', 'Dice que mi katana está cansada y que yo no la escucho. ¡Las armas no se cansan! Te lo voy a demostrar.'], r: 'Otra vez. Y ahora sin excusas.',
    async luego() { const w = G.arsenal.find(w => w.nick); await say(['Dime algo. ¿Por qué tus armas se levantan cuando ya no pueden más?', w ? `${w.nick}... Hasta nombre le pusiste. Y te mira como si lo entendiera.` : 'Ni siquiera les has puesto nombre y aun así te siguen.', 'Dicen que ya tienes un orbe. Disfrútalo. Cuando yo tenga a Vhorr en el suelo, no te va a servir de nada.'], 'Kael'); await premio({ kit2: 2 }); } },
  k3: { n: 'Kael', look: KAEL, n_: 2, k: .95, ai: 2, party: [['escudo', 'forja', 23], ['katana', 'sombra', 24], ['arco', 'rayo', 23]], gold: 1400, b: '¿Por qué siempre llegas tú primero?',
    a: () => ['Ese templo es mío. Llevo tres días buscando cómo entrar.', `Mi katana ya no corta igual, ${G.name}. La afilo toda la noche y amanece opaca. Debe ser la sal.`, 'Pelea conmigo. Necesito oírla sonar.'], r: 'Otra vez. Hoy sí va a sonar.',
    async luego() { await say(['Sonó. Pero sonó como si llorara.', 'No digas nada. Ya sé qué vas a decir, y no es una persona: es acero.', 'Quédate con el templo. Yo voy directo por Vhorr. Ni orbes, ni capitanas, ni niños llorando. Directo.'], 'Kael'); await premio({ kit2: 3, chispa: 1 }); } },
  k4: { n: 'Kael', look: { ...KAEL, cape: 1 }, n_: 2, k: .9, ai: 2, party: [['arco', 'rayo', 45], ['escudo', 'forja', 45], ['lanza', 'hielo', 46]], gold: 1900, b: 'Esta vez sí las escuché. Poquito. Pero sí.',
    a: ['Antes de que digas nada: ya camino bien. Y Tarek... ya supe. Lo siento.', 'Estas tres armas son prestadas. No me conocen ni yo a ellas. Vhorr me quitó la única que sí.', 'Pelea conmigo. Necesito aprender a escuchar, y contigo sé que nadie se va a morir.'], r: 'Otra vez. El arco me estaba diciendo algo y no le hice caso.',
    async luego() { await say(['Me acuerdo de cómo sonaba. Diez años a mi lado, y nunca le pregunté nada.'], 'Kael'); const c = await choose('¿Qué le dices a Kael?', ['La vamos a recuperar', 'Ponle un nombre'], { cancel: false }); await say([c === 0 ? '«Vamos». No estoy acostumbrado a esa palabra. Suena bien.' : 'Ya lo tengo. Pero se lo voy a decir a ella primero.', 'Voy a la Torre de Tormentas. Dicen que ahí guarda lo que le quita a la gente. Esta vez voy a mirar, no a pelear. Te lo juro.'], 'Kael'); await premio({ kit3: 1, drusa: 1, chispa: 1 }); } },
  k5: { n: 'Kael', look: KAEL, n_: 2, ai: 2, party: [['escudo', 'forja', 27], ['katana', 'sombra', 29, { nick: 'Antares', br: 'umbria' }], ['arco', 'rayo', 27]], gold: 2100, b: '¡Eso fue hermoso! ¿Lo sentiste, Antares?',
    a: () => ['Llegaste. Te estábamos esperando.', 'Se llama Antares, como la estrella que sale cuando Aldebaran se oculta. Siempre frente a frente.', 'Antes de Aurelio, un último duelo. Esta vez sin rabia.'], r: 'Antares quiere otra. Y yo también.',
    async luego() { await say(['Quería llegar al trono antes que nadie. Ahora solo quiero ver cómo lo logras.', `Ve, ${G.name}. Si a alguien en Zaah lo escucha el acero, es a ti.`], 'Kael'); await premio({ kit3: 2, drusa: 2 }); } },
  k6: { n: 'Kael', look: KAEL, n_: 2, ai: 2, boss: 1, party: [['escudo', 'forja', 33], ['katana', 'sombra', 35, { nick: 'Antares', br: 'umbria' }], ['arco', 'rayo', 33], ['lanza', 'hielo', 33]], gold: 3000, b: '¡Otra vez! Antares y yo no nos cansamos de esto.', c: 'Antares amaneció con ganas.',
    a: ['Gran Portador de Zaah. Suena bien, ¿eh?', 'Antares y yo recorremos los caminos, pero siempre volvemos aquí. ¿Un duelo entre amigos?'], async luego() { await say('Cuando quieras la revancha, aquí nos encuentras.', 'Kael'); } }
});

/* ---------- Dónde está cada quien ---------- */
MAPS.pradera.E('npc', 8, 19, { look: L(2, 3, 0, 6), dir: 'down', talk: 'pastora' }).E('brillo', 10, 8, { id: 'obj_medalla', when: () => Misiones.st('medalla') === 1 && !G.flags.obj_medalla, text: '¡Una medalla vieja! Tiene grabado el nombre de Tomás.' })
  .E('trainer', 22, 20, { t: 'k1', dir: 'down', when: () => G.flags.vera1 && !G.flags.t_k1 && !G.flags.orbe_viento, zona: [18, 22, 7, 2] });
MAPS.bosque.E('npc', 36, 22, { look: L(3, 1, 6, 3), dir: 'left', talk: 'runa' }).E('trainer', 14, 21, { t: 'k2', dir: 'right', when: () => G.flags.brasa2 && !G.flags.t_k2 && !G.flags.orbe_natura, zona: [16, 21, 3, 2] });
MAPS.volcan.E('npc', 12, 16, { look: L(3, 3, 1, 4), dir: 'down', talk: 'petra' });
MAPS.ruinas.E('npc', 18, 35, { look: L(0, 5, 0, 1), dir: 'right', talk: 'nils' }).E('trainer', 20, 26, { t: 'k4', dir: 'down', when: () => !G.flags.t_k4, zona: [18, 30, 5, 2] });
MAPS.bastion.E('npc', 22, 30, { look: L(2, 3, 4, 0), dir: 'left', talk: 'oda' }).E('trainer', 16, 27, { t: 'k5', dir: 'down', when: () => !G.flags.t_k5, zona: [13, 29, 8, 3] });
MAPS.aldea.E('trainer', 13, 18, { t: 'k6', dir: 'right', sight: 0, when: () => !!G.flags.fin });

/* ---------- Pantalla de misiones ---------- */
class QuestScene {
  constructor() { this.list = new List({ items: [{ historia: 1, n: PRINCIPAL[paso()] ? `Principal ${paso() + 1}/${PRINCIPAL.length}: ${PRINCIPAL[paso()].n}` : `Principal: parte ${G.flags.parte2 ? 2 : 1} terminada`, d: objective() }, ...Misiones.lista()], onPick: () => { }, onBack: () => this.done(), render: (m, x, y, w, h, sel) => { if (sel) { box(x, y, w, h, '#24303a'); cursor(x + 3, y + (h - 11) / 2); } const ty = y + (h - 11) / 2, r = m.historia ? '' : m.hecha ? 'Hecha' : m.lista ? '¡Lista!' : Misiones.prog(m.id); text(fit(m.n, w - 26 - textW(r)), x + 13, ty, m.hecha ? '#909098' : m.historia ? '#d06030' : INK, SH_D); textR(r, x + w - 6, ty, m.hecha ? '#909098' : m.lista ? '#30884c' : '#a05020', SH_D); } }); }
  key(a) { this.list.key(a); }
  draw() {
    menuBg('Misiones', '#4c7888'); backBtn(this); const w = Math.min(View.W - 10, 330), x = (View.W - w) / 2, m = this.list.items[this.list.cur], ph = 76, rh = View.touch ? 21 : 17, vis = Math.floor((View.H - 24 - ph - 18) / rh); win(x, 21, w, vis * rh + 14); this.list.rh = rh; this.list.draw(x + 7, 28, w - 14, vis * rh); if (this.list.items.length === 1 && vis > 3) wrap('Quien tiene un «!» sobre la cabeza necesita ayuda.', w - 40).forEach((l, i) => textC(l, View.W / 2, 28 + rh * 2 + i * 12, '#909098', SH_D));
    const y = View.H - ph - 3; win(x, y, w, ph); wrap(m.d, w - 22).slice(0, 3).forEach((l, i) => text(l, x + 11, y + 6 + i * 12)); if (!m.historia) { text(fit(`${m.q} · ${m.z}`, w - 22), x + 11, y + 45, '#5080a0', SH_D); text(fit(`Premio: ${Misiones.pago(m)}`, w - 22), x + 11, y + 58, '#a05020', SH_D); }
  }
}
