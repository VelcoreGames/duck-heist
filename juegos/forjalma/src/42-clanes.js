/* ============================================================
   MÓDULO 42 · CLANES: cada familia de arma tiene su gente.
   G.clanes = { p: cuánto te quiere cada clan (-100 a 100), u: peleas ganadas con cada
   familia, r: las últimas razones de cada clan, m: a cuántos mataste }.
   Nadie muere solo: primero se vence y luego se elige (ver destino).
   ============================================================ */
const CLAN = {
  espada: { n: 'Clan de la Espada', c: ['#e8e0cc', '#a08c64', '#4c3c28'], riv: ['lanza', 'mandoble'], lider: 'Elvira', en: ['pradera', 23, 13], look: { ...L(1, 2, 4, 5, 5), cab: 0, jor: 2, alto: .96 }, lv: 9, t: ['viento', 'luz'], lema: 'LO QUE SE DICE, SE SOSTIENE', mv: ['Palabra Dada', 'fis', 86, 100, 8, { pierce: 1 }] },
  katana: { n: 'Clan de la Katana', c: ['#f0b0a0', '#a83028', '#481018'], riv: ['hacha', 'mandoble'], lider: 'Hana', en: ['bosque', 15, 17], look: { ...L(0, 3, 1, 0, 7), cab: 12, alto: .93 }, lv: 16, t: ['viento', 'hielo'], lema: 'UN SOLO CORTE. EL SEGUNDO ES MIEDO', mv: ['Hoja Quieta', 'fis', 70, 100, 8, { prio: 1, crit: 20 }] },
  dagas: { n: 'Clan de las Dagas', c: ['#c8a8e0', '#684890', '#281838'], riv: ['escudo', 'mazo'], lider: 'Silbo', en: ['costa', 8, 21], look: { ...L(3, 5, 1, 3, 7), cab: 10, cue: 5, jor: 9, alto: .9 }, lv: 23, t: ['sombra', 'viento'], lema: 'AQUÍ NO HAY NADIE', mv: ['Mordida del Callejón', 'fis', 28, 95, 8, { hits: [3, 4] }] },
  guadana: { n: 'Clan de la Guadaña', c: ['#b0b8a8', '#505c50', '#1c2420'], riv: ['baston', 'guanteletes'], lider: 'Doña Paz', en: ['umbria', 9, 16], look: { ...L(2, 6, 4, 7, 7), cue: 6, cab: 9, alto: .97 }, lv: 69, t: ['sombra', 'natura'], lema: 'A TODOS PAREJO', mv: ['Tierra Pareja', 'fis', 80, 95, 8, { drain: .5 }] },
  hacha: { n: 'Clan del Hacha', c: ['#e8c080', '#98582c', '#40200c'], riv: ['katana', 'escudo'], lider: 'Ulf', en: ['bosque', 10, 23], look: { ...L(1, 4, 3, 4, 2), cue: 4, cab: 0, alto: 1 }, lv: 16, t: ['tierra', 'fuego'], lema: 'SI NO SE DOBLA, SE TUMBA', mv: ['Derribo', 'fis', 100, 90, 7, { brk: 1 }] },
  mazo: { n: 'Clan del Mazo', c: ['#c8c4bc', '#706860', '#2c2824'], riv: ['dagas', 'lanza'], lider: 'Macaria', en: ['volcan', 24, 28], look: { ...L(4, 1, 1, 5, 4), cue: 4, cab: 0, alto: .97 }, lv: 33, t: ['fuego', 'tierra'], lema: 'PEGAR DESPACIO, PEGAR UNA VEZ', mv: ['Campana Rota', 'fis', 90, 90, 8, { flinch: 30, brk: 1 }] },
  mandoble: { n: 'Clan del Mandoble', c: ['#98b8d8', '#385c88', '#142438'], riv: ['espada', 'katana'], lider: 'Renzo', en: ['canon', 26, 36], look: { ...L(2, 4, 0, 1, 1), cue: 4, cab: 8, alto: 1 }, lv: 39, t: ['tierra', 'fuego'], lema: 'LAS DOS MANOS O NINGUNA', mv: ['Vuelta Entera', 'fis', 88, 92, 8, { all: 1 }] },
  guanteletes: { n: 'Clan de los Guanteletes', c: ['#f0a878', '#b04c28', '#481808'], riv: ['guadana', 'arco'], lider: 'Nudo', en: ['cumbre', 17, 17], look: { ...L(4, 2, 1, 0, 7), cue: 5, cab: 11, jor: 4, alto: .97 }, lv: 55, t: ['rayo', 'fuego'], lema: 'LAS MANOS NO SE SUELTAN', mv: ['Manos Limpias', 'fis', 30, 100, 8, { hits: [3, 3], brk: 1 }] },
  lanza: { n: 'Clan de la Lanza', c: ['#90d0c8', '#2c7878', '#0c3038'], riv: ['espada', 'mazo'], lider: 'Mareva', en: ['costa', 5, 5], look: { ...L(3, 3, 1, 1, 6), cue: 5, cab: 0, jor: 2, alto: .97 }, lv: 22, t: ['agua', 'rayo'], lema: 'QUE NO SE ACERQUEN', mv: ['Contramarea', 'fis', 84, 95, 8, { dn: { atq: 1 }, dnc: 100 }] },
  escudo: { n: 'Clan del Escudo', c: ['#e0c868', '#8c7020', '#38280c'], riv: ['dagas', 'hacha'], lider: 'Tobías', en: ['ruinas', 24, 12], look: { ...L(1, 4, 4, 4, 5), cue: 4, cab: 8, alto: .99 }, lv: 48, t: ['luz', 'hielo'], lema: 'DETRÁS DE MÍ', mv: ['Puerta Cerrada', 'fis', 80, 95, 8, { useDef: 1, flinch: 25 }] },
  arco: { n: 'Clan del Arco', c: ['#b0d088', '#507838', '#1c3018'], riv: ['guanteletes', 'baston'], lider: 'Yara', en: ['canon', 5, 27], look: { ...L(3, 5, 1, 2, 2), cab: 12, alto: .93 }, lv: 39, t: ['viento', 'rayo'], lema: 'CUANDO ME VEAS YA PASÓ', mv: ['Flecha de Aviso', 'fis', 84, 0, 8, { noLine: 1, far: 1, crit: 20 }] },
  baston: { n: 'Clan del Bastón', c: ['#d8d0f0', '#7868b0', '#2c2050'], riv: ['guadana', 'arco'], lider: 'Madre Sal', en: ['ruinas', 8, 23], look: { ...L(0, 6, 4, 6, 3), cue: 6, cab: 0, alto: .95 }, lv: 48, t: ['hielo', 'luz'], lema: 'ESCUCHA ANTES DE PEGAR', mv: ['Voz del Fondo', 'mag', 88, 95, 8, { drain: .4 }] }
};
for (const f in CLAN) { const [n, c, p, a, pp, fx] = CLAN[f].mv; MOVES['clan_' + f] = { id: 'clan_' + f, lv: 20, n, c, p, a, pp, fx, t: 'forja', src: 'fam' }; }

const RANGO = ['Enemigo', 'Mal visto', 'Neutral', 'Amigo', 'Aliado'], RANGO_C = ['#e05840', '#d09048', '#a8a098', '#78c080', '#ffd870'], CORTE = [-40, -12, 20, 60];
const Clanes = {
  p: f => G.clanes.p[f] || 0, muerto: t => !!G.flags['muerto_' + t],
  nivel(f) { const p = this.p(f); return p <= CORTE[0] ? 0 : p <= CORTE[1] ? 1 : p < CORTE[2] ? 2 : p < CORTE[3] ? 3 : 4; },
  /* suma o resta; lo que acerca a un clan molesta a sus dos rivales */
  mueve(f, n, por, solo) {
    const C = G.clanes, a = this.nivel(f); let v = clamp(this.p(f) + n, -100, 100); if (this.muerto('lid_' + f)) v = Math.min(v, -50); C.p[f] = v; if (por) C.r[f] = [[n, por], ...(C.r[f] || [])].slice(0, 3);
    const b = this.nivel(f); if (a !== b) Toast.add([`${CLAN[f].n}: ahora te buscan`, `${CLAN[f].n}: ya no te ven bien`, `${CLAN[f].n}: ni a favor ni en contra`, `${CLAN[f].n}: ya eres de confianza`, `${CLAN[f].n}: ya son tus aliados`][b]);
    if (solo || Math.abs(n) < 4) return; for (const r of CLAN[f].riv) { const q = n > 0 ? -Math.ceil(n / 2) : Math.round(-n / 4); this.mueve(r, q, n > 0 ? `Te acercaste al ${CLAN[f].n}` : `Le hiciste daño al ${CLAN[f].n}`, 1); if (b === 4 && this.p(r) >= CORTE[2]) this.mueve(r, CORTE[2] - 1 - this.p(r), '', 1); }
  },
  /* pelear con su arma acerca un poco, y solo hasta que te tienen confianza */
  usa() { for (const f of new Set(empunadas(G.arsenal, G.manos).filter(Boolean).map(w => w.f))) { const u = G.clanes.u[f] = (G.clanes.u[f] || 0) + 1; if (u % 2 === 0 && this.p(f) < 30) this.mueve(f, 1, u % 10 ? '' : `Ya ganaste ${u} peleas con su arma`, 1); } },
  lleva: f => empunadas(G.arsenal, G.manos).some(w => w?.f === f)
};
{ const antes = WorldScene.prototype.battle; WorldScene.prototype.battle = async function (o) { const r = await antes.call(this, o); if (r === 'win') Clanes.usa(); return r; }; }

/* ---------- Quién es de qué clan y quién no puede morir ---------- */
/* la historia los necesita, son un grupo entero, o no son más que alguien muy joven con un arma prestada */
const INTOCABLE = new Set(['p1', 'p3', 'teo', 's1', 's2', 's3', 'b2', 'v3', 'r3', 'r4', 'ca4', 'mi4', 'doscaras']);
const clanDe = t => { const T = TR[t]; return T && /^(?:[pbvrs]\d|lid_.+)$/.test(t) || T?.lado === 'jur' ? T.party[0][0] : null; };
const corto = n => n.replace(/^(?:Juramentad[oa]|Sworn) /, '').split(',')[0];
/* quién quería a quién: si falta uno, el otro no te perdona */
const QUERIA = {
  pastora: [['p2'], 'Iván me cuidaba el rebaño de lejos. Nunca me cobró. No tengo nada que decirte.'],
  runa: [['b1'], 'Lía y yo aprendimos juntas a curar. Tú ya sabes qué hiciste. Vete.'],
  tilda: [['b3'], 'Osmar pasaba por aquí a tomar té. Su taza sigue ahí. No la toques.'],
  caravana: [['b4'], 'Nim me marcaba los caminos seguros. Ahora camino a ciegas, por ti.'],
  petra: [['v1', 'v2'], 'En esta mina nos conocemos todos. Éramos uno más antes de que llegaras.'],
  lumbre2: [['vo3'], 'Bastián me enseñó a agarrar las pinzas. Mi papá lo iba a perdonar. Ya no va a poder.'],
  nils: [['r1', 'r2'], 'Encontré la tumba en la nieve. Encontré tus huellas junto a la tumba.'],
  greta: [['ru1', 'ru3'], 'Subían los dos a pedirme mantas para los dormidos. Hoy sobran mantas.'],
  celso: [['cu3', 'cu5'], 'Me dijeron quién fue. No te voy a correr. Nada más no me hables.'],
  jacinta: [['cp1', 'cp2'], 'Rezábamos en la misma banca. Ahora me siento en medio, para que no se note.'],
  crispin: [['um1', 'um2'], 'Aquí entierro a todos sin preguntar quién los trajo. Contigo sí pregunté.'],
  chabela: [['ci2', 'ci3', 'ci5'], 'Crecieron en esta calle. Yo los barría de la puerta cuando eran así de chiquitos.']
};
const QUIEN = { pastora: 'Pastora Inés', runa: 'Boticaria Runa', tilda: 'Herrera Tilda', caravana: 'Caravanera Zoe', petra: 'Capataz Petra', lumbre2: 'Lumbre', nils: 'Explorador Nils', greta: 'Herrera Greta', celso: 'Herrero Celso', jacinta: 'Herrera Jacinta', crispin: 'Herrero Crispín', chabela: 'Herrera Chabela' };
const odia = k => !!QUERIA[k]?.[0].some(t => Clanes.muerto(t));
for (const k in QUERIA) { const antes = TALK[k]; TALK[k] = (W, e) => odia(k) ? say(QUERIA[k][1], QUIEN[k]) : antes(W, e); }
/* sin la persona no hay encargo */
const DE_Q = {}; for (const k in DA) DE_Q[DA[k]] = k;
const sinDueno = id => { const k = DE_Q[id]; return !!k && (odia(k) || Clanes.muerto(k)); };
{ const p = Misiones.puede, l = Misiones.lista; Misiones.puede = id => !sinDueno(id) && p(id); Misiones.lista = function () { return l.call(this).filter(m => m.hecha || !sinDueno(m.id)); }; }

/* ---------- Antes de pelear: hablar ---------- */
const PAZ = ['Pasa. Yo no vi a nadie.', 'Sigue. Aquí no hubo pleito.', 'Tu mano y la mía ya se conocen. Anda, pasa.'], RENCOR = ['Tú. Ya sé lo que les hiciste a los míos.', 'En mi clan tu nombre se dice escupiendo.', 'No gastes saliva. De ti ya me contaron todo.'];
const rencor = e => { const f = !G.flags['t_' + e.t] && clanDe(e.t); return f ? Math.max(0, 2 - Clanes.nivel(f)) : 0; };
async function holaClanes() { if (G.flags.clan_hola) return; G.flags.clan_hola = 1; await say(['Antes de Vhorr, cada arma tenía su clan: gente que la aprendía de chica y se moría con ella. Todavía quedan doce.', 'Cada pelea y cada decisión tuya llega a sus oídos. Quién te quiere y quién te busca está en Clanes, dentro del menú.']); }
/* regresa false si hoy no se pelea */
async function trato(W, e, tr) {
  const f = clanDe(e.t); if (!f || tr.boss || tr.luego || tr.antes || tr.orbe || INTOCABLE.has(e.t) || G.flags['r_' + e.t]) return true; await holaClanes();
  const C = CLAN[f], n = corto(tr.n), lv = Clanes.nivel(f); if (lv < 2) { await say(pick(RENCOR), n); return true; }
  const paga = Math.max(40, Math.round(tr.gold * .5 / 10) * 10), O = [['Pelear', 'pelea']]; if (lv > 2) O.push(['Pasar en paz', 'paz']); else { if (Clanes.lleva(f)) O.push([`Mostrar tu ${FAM[f].n}`, 'arma']); if (G.gold >= paga) O.push([`Pagar ${paga} de oro`, 'oro']); } if (lv === 4) O.reverse(); if (O.length < 2) return true;
  const c = O[await choose(lv > 2 ? `${n} baja la guardia. En el ${C.n} se habla bien de ti.` : `${n} es gente del ${C.n}. Todavía no sabe qué eres tú para ellos.`, O.map(o => o[0]), { cancel: false })]?.[1]; if (!c || c === 'pelea') return true;
  if (c === 'oro') { G.gold -= paga; sfx('coin'); } else sfx('luz'); await say(c === 'oro' ? 'Cuenta las monedas dos veces. Se hace a un lado sin mirarte.' : c === 'arma' ? 'Te mira las manos un rato largo. Se hace a un lado. Nadie agarra así un arma que no quiere.' : 'Te pone la mano en el hombro. Pesa. Se hace a un lado.');
  G.flags['t_' + e.t] = G.flags['paz_' + e.t] = 1; if (c !== 'oro') Clanes.mueve(f, 2, `${n} te dejó pasar en paz`); W.map.entra?.(); W.ents = W.ents.filter(q => !(q.k === 'gate' && W.gateOpen(q)));
  if (e.casa) { await tween(200, t => Fade.a = t); [e.x, e.y] = e.casa; e.casa = null; await tween(220, t => Fade.a = 1 - t); Fade.a = 0; } saveGame(true); return false;
}

/* ---------- Después de vencer: tú decides ---------- */
const SILENCIO = ['No dice nada. Te mira hasta que deja de mirarte.', 'Pide que alguien cierre la puerta de su casa. No hay nadie a quien avisarle.', 'Se acomoda la ropa primero. Como quien va a salir.', 'Pregunta si va a doler. Le dices que no. Es lo último que oye.'];
const enTumba = (e, t, f) => { Object.assign(e, { k: 'cruz', look: null, armas: null, talk: null, sight: 0, zona: null, mv: false, wander: 0, duerme: 0, f, nom: corto(TR[t].n) }); return e; };
async function mata(W, e, t, { f = clanDe(t), n = corto(TR[t].n), foe = [], anonimo } = {}) {
  const jur = TR[t]?.lado === 'jur', lid = /^lid_/.test(t); AudioSys.song && music(''); sfx('hit'); await fadeOut(500); G.clanes.m = (G.clanes.m || 0) + 1; if (!anonimo) { G.flags['muerto_' + t] = 1; enTumba(e, t, f); } else W.ents = W.ents.filter(q => q !== e); await wait(900); await fadeIn(900);
  await say([pick(SILENCIO), anonimo ? 'Cubres el cuerpo con piedras. Nadie va a saber qué nombre ponerle.' : `Cavas con las manos hasta que alcanza. Dejas su arma encima. ${n} se queda aquí.`]);
  Clanes.mueve(f, lid ? -100 : anonimo ? -15 : jur ? -28 : -45, `Mataste a ${n}`); Gente.todos(LUTO, `Mataste a ${n}`); for (const k in QUERIA) if (QUERIA[k][0].includes(t)) await say(`En Zaah las noticias caminan solas. ${QUIEN[k]} quería a ${n}. Ya lo sabe.`);
  saveGame(true); worldMusic(); if (foe.length) await reclama(TR[t], foe);
}
async function destino(W, e, tr, foe) {
  const t = e.t, f = clanDe(t); if (!f) return tr.lado && reclama(tr, foe); const jur = tr.lado === 'jur', n = corto(tr.n), M = !INTOCABLE.has(t), O = jur ? [[tr.perdon ? `Perdonar a ${n}` : 'Dejarle sus armas', 'deja'], ['Quitarle un arma', 'quita']] : [['Darle la mano', 'mano'], ['Irte sin decir nada', 'nada']]; if (M) O.push([`Matar a ${n}`, 'mata']);
  for (;;) {
    const c = O[await choose(jur ? `${n} baja las manos. Lo que pase ahora lo decides tú.` : `${n} respira hondo y guarda sus armas. ¿Y tú?`, O.map(o => o[0]), { cancel: false })]?.[1];
    if (c === 'mata') { if (await choose(`${n} ya no puede defenderse. Si lo haces no hay vuelta atrás.`, ['No', 'Hacerlo'], { cancel: false }) !== 1) continue; return mata(W, e, t, { foe }); }
    if (c === 'quita') { Clanes.mueve(f, -3, `Desarmaste a ${n}`); return reclama(tr, foe); } if (c === 'mano') { sfx('ok'); return Clanes.mueve(f, 5, `Le diste la mano a ${n}`); } if (c === 'deja') { Clanes.mueve(f, tr.perdon ? 10 : 6, tr.perdon ? `Perdonaste a ${n}` : `Dejaste ir a ${n} con sus armas`); if (tr.perdon) { Gente.todos(ALIVIO, `Perdonaste a ${n}`); return perdona(W, e, tr); } } return;
  }
}

/* ---------- Los doce líderes ---------- */
const LIDER = {
  espada: { hola: ['Elvira. Cuido el camino desde antes de que le pusieran nombre.', 'Los de la Lanza dicen que soltamos la costa. Es cierto: soltamos la costa para no soltar esto. Los del Mandoble dicen que nos falta una mano. También es cierto. La perdí yo.', 'Aquí la palabra se da una vez. Si tú la das, la sostienes.'], q: { n: 'La palabra empeñada', d: 'Gana 5 peleas con una Espada en las manos.', uso: 5, pide: 'Dices que sabes. Todos dicen. Gana cinco peleas con una Espada en la mano, y luego hablamos.', espera: 'Cinco. Yo no cuento por ti.', listo: 'No presumiste. Eso me gustó más que las cinco.', pago: { sello_t: 2, acero: 2 }, oro: 600 }, fin: 'Dile a la costa... que sí me acordaba.' },
  katana: { hola: ['Hana. Habla bajo. Las hojas están secándose.', 'Cuando Ulf y su gente cayeron sobre nosotros, limpiamos doce hojas esa noche. Ninguna tenía ya dueño. Él dice que nosotros cortamos primero.', 'No te voy a pedir que me creas. Te voy a pedir que mires.'], q: { n: 'Doce hojas sin dueño', d: 'Lleva 4 de Aceite de Éter a Hana, en el claro del Bosque.', toma: { aceite: 4 }, pide: 'Hay doce hojas que nadie va a usar. Igual hay que aceitarlas. Me faltan cuatro frascos.', espera: 'Se empiezan a picar por la punta. Como los dientes.', listo: 'Esta era de mi hermano. Ponle tú el aceite. Despacio. Así.', pago: { sello_t: 3, nucleo_viento: 1 }, oro: 900 }, fin: 'Era... el segundo corte. ¿Ves? Era miedo.' },
  hacha: { hola: ['¡Ulf! Siéntate en lo que encuentres. No, en eso no, eso era de mi hijo.', 'Del otro lado del claro está Hana, limpiando fierros. Pregúntale de quién era la sangre que limpió. Los del Escudo vieron todo desde su muro y no abrieron.', 'Yo no olvido. Me pesa, pero no olvido.'], q: { n: 'Leña para el duelo', d: 'Gana 6 peleas con un Hacha en las manos.', uso: 6, pide: 'Mi muchacho no alcanzó a estrenar su hacha. Gana seis peleas con una en la mano. Que alguien la haga sonar.', espera: 'Seis. Él contaba siete, pero siempre se saltaba el cuatro.', listo: 'Se oyó hasta acá. Por un ratito pensé que era él.', pago: { kit2: 3, acero: 3 }, oro: 900 }, fin: 'Ya... voy. Dile que ya voy.' },
  lanza: { hola: ['Hasta ahí. Así está bien. Mareva.', 'La gente de la Espada se fue de aquí de noche, sin avisar. Amanecimos nosotros y el mar. Los del Mazo nos vendieron un muro hueco.', 'Desde entonces nadie se acerca más de lo que mide mi asta.'], q: { n: 'Lo que dejó la marea', d: 'Lleva 3 Kits Avanzados a Mareva, en la entrada de la Costa.', toma: { kit2: 3 }, pide: 'Tengo tres en la tienda de atrás que no van a pasar la noche sin curar. Tráeme tres Kits Avanzados. De los buenos.', espera: 'Ya son dos y medio. No preguntes.', listo: 'Pasaron la noche. Los tres. Acércate un poco más, anda.', pago: { sello_m: 1, nucleo_agua: 2 }, oro: 1400 }, fin: 'Dejé... que te acercaras.' },
  dagas: { hola: ['No me busques en la cara. Búscame en las manos. Silbo.', 'El Escudo nos cerró la puerta un invierno entero. Éramos cuarenta. El Mazo tiró el techo donde nos metimos. Éramos once.', 'Uno aprende a no estar.'], q: { n: 'Nadie estuvo aquí', d: 'Lleva 3 de Humo de Forja a Silbo, en la playa de la Costa.', toma: { humo: 3 }, pide: 'Mañana pasa una patrulla de Vhorr. Con tres Humos de Forja mis once no existen. ¿Me los consigues?', espera: 'Once. Shh. Once.', listo: 'Pasaron a dos pasos. Mi sobrina aguantó la respiración hasta que se puso azul. Aquí están los once.', pago: { chispa: 1, drusa: 1 }, oro: 1500 }, fin: 'Mira... por fin me viste la cara.' },
  mazo: { hola: ['Macaria. No oigo de este lado. Háblame del otro.', 'Dicen que vendimos un muro hueco a la Lanza. El muro era bueno. Las Dagas le sacaron las piedras de adentro, una por noche, para venderlas.', 'Yo nada más sé pegar. Los que saben hablar siempre nos ganan.'], q: { n: 'Un muro de verdad', d: 'Lleva 6 de Acero a Macaria, en el Paso Volcánico.', toma: { acero: 6 }, pide: 'Voy a levantar otro muro en la costa, gratis, para que se callen. Me falta acero. Seis.', espera: 'Sin acero es otra vez un muro hueco.', listo: 'Este no se cae. Y si se cae, me va a caer a mí primero, porque ahí voy a dormir.', pago: { mithril: 2, sello_m: 1 }, oro: 2200 }, fin: 'Qué... silencio. De los dos lados.' },
  mandoble: { hola: ['Renzo. Te doy la mano cuando pueda soltar esto.', 'Elvira era de los nuestros. La mejor. Perdió un brazo y en vez de quedarse se inventó un clan de una sola mano. La Katana le enseñó a irse.', 'Yo la hubiera cargado. Nunca me preguntó.'], q: { n: 'Las dos manos', d: 'Gana 6 peleas con un Mandoble en las manos.', uso: 6, pide: 'Agarra un Mandoble. Gana seis. Vas a querer soltarlo. Cuando quieras soltarlo es cuando empieza.', espera: 'Te tiemblan los brazos. Bien.', listo: 'No lo soltaste. Ella tampoco lo soltó. Se lo quitaron. A veces se me olvida.', pago: { kit3: 2, mithril: 2 }, oro: 2600 }, fin: 'Ya... la solté. Mira. Ya la solté.' },
  arco: { hola: ['Te vi venir desde la mañana. Yara. Traes la agujeta suelta.', 'Los del Guantelete dicen que matar de lejos es de cobardes. Los del Bastón, que es de sordos. Ellos entierran a los suyos. Yo no: yo no los dejo llegar.', 'Siéntate de este lado, que el viento sopla para allá.'], q: { n: 'De muy lejos', d: 'Gana 6 peleas con un Arco en las manos.', uso: 6, pide: 'Gana seis peleas con un Arco. Y en todas, fíjate en la cara del otro. Desde lejos también se ve.', espera: 'Todavía apuntas al pecho. Apunta a lo que va a hacer.', listo: '¿Les viste la cara? Entonces ya no vas a tirar por tirar.', pago: { sello_m: 2, nucleo_viento: 2 }, oro: 2600 }, fin: 'No te vi venir. Qué... tonta. De cerca no veo nada.' },
  escudo: { hola: ['Alto. Nombre. ... Está bien. Tobías. Este muro es mío hasta que alguien me releve, y nadie viene.', 'Hace un invierno tocaron a la puerta. Eran Dagas. Éramos pocos y había órdenes. No abrí. Tampoco le abrí al Hacha cuando gritó.', 'Oigo que tocan todas las noches. Abro. No hay nadie.'], q: { n: 'Abrir la puerta', d: 'Lleva 4 Kits Avanzados a Tobías, en las Ruinas Heladas.', toma: { kit2: 4 }, pide: 'Voy a dejar la puerta abierta de noche. Necesito con qué curar al que entre. Cuatro Kits Avanzados.', espera: 'Sigue cerrada. Todavía no tengo qué darles.', listo: 'Anoche entró una. Se comió todo y se robó la cuchara. No sabes lo contento que estoy.', pago: { kit3: 3, nucleo_luz: 1 }, oro: 3000 }, fin: 'Abre... que están tocando.' },
  baston: { hola: ['Llegaste. Qué bueno. Ya te iba a servir. Madre Sal.', 'Los de la Guadaña dicen que alargamos lo que ya se acabó. Los del Arco, que les rezamos a los que ellos tumban. Sí. Hacemos las dos cosas.', 'Aquí se sienta cualquiera. Los problemas se quedan parados afuera.'], q: { n: 'Agua que no se derrite', d: 'Lleva 2 Núcleos de Hielo a Madre Sal, en las Ruinas Heladas.', toma: { nucleo_hielo: 2 }, pide: 'Hay una fiebre en el campamento de abajo. Con dos Núcleos de Hielo la bajo. Con rezos nada más la acompaño.', espera: 'Le estoy cantando mientras. No le gusta cómo canto.', listo: 'Ya pidió de comer. Dijo que canto feo. Está perfecta.', pago: { kit3: 2, piedra_astral: 1 }, oro: 3000 }, fin: 'Siéntate... no te quedes ahí parado. Hace frío.' },
  guanteletes: { hola: ['Nudo. Me dicen así. El otro nombre se lo quedó Vhorr.', 'Nosotros jalamos gente de los derrumbes. Con las manos. La Guadaña llega después y pregunta a quién. El Arco ni llega.', 'Enséñame las palmas. ... Mjm. Has soltado a alguien. Todos hemos soltado a alguien.'], q: { n: 'No soltar', d: 'Gana 8 peleas con Guanteletes en las manos.', uso: 8, pide: 'Ocho peleas con Guanteletes. Sin nada entre tú y el otro. Vas a entender por qué no usamos otra cosa.', espera: 'Te faltan. Ponte trapo en los nudillos.', listo: 'Ya te salió callo. Ese no se quita. Bienvenido a los que no sueltan.', pago: { kit3: 3, drusa: 2 }, oro: 3600 }, fin: 'No... me sueltes todavía.' },
  guadana: { hola: ['Pásale, pásale. No muerdo. Eso lo hacen otros. Doña Paz.', 'Somos los que llegan al final. Alguien tiene que cerrar los ojos de la gente. El Bastón no quiere que lleguemos. El Guantelete nos la quita de las manos.', 'A Vhorr le ofrecí cerrar los de su hijo. Me sacó a golpes. Ahí empezó todo, si me preguntas.'], q: { n: 'Monedas para los ojos', d: 'Lleva 3 Drusas a Doña Paz, en el Cementerio.', toma: { drusa: 3 }, pide: 'Se me acabaron las piedras para los párpados. Tres Drusas. Son bonitas, pero es para que no se abran.', espera: 'Están esperando. No tienen prisa, pero están esperando.', listo: 'Mira qué serios se ven. Parecen gente importante.', pago: { sello_m: 3, nucleo_sombra: 2 }, oro: 4800 }, fin: 'Ay. Qué curioso. Y a mí... ¿quién me los cierra?' }
};
for (const f in LIDER) {
  const C = CLAN[f], X = LIDER[f], t = 'lid_' + f, id = 'clan_' + f, Q = X.q, [m, x, y] = C.en; QUESTS[id] = { z: MAPS[m].name, q: C.lider, ...Q };
  if (Q.uso) { const van = () => (G.clanes.u[f] || 0) - (G.flags['n_' + id] ??= G.clanes.u[f] || 0); QUESTS[id].ok = () => van() >= Q.uso; QUESTS[id].prog = () => `${Math.min(Q.uso, van())}/${Q.uso}`; }
  TR[t] = { n: C.lider, look: C.look, n_: 2, k: .9, ai: 2, heals: 1, party: [[f, C.t[0], C.lv], [f, C.t[1], C.lv + 1]], gold: C.lv * 60, a: '', b: '...' }; DA[t] = id; DE_Q[id] = t; TALK[t] = (W, e) => conLider(W, e, f);
  MAPS[m].E('npc', x, y, { look: C.look, dir: 'down', talk: t, lid: t, armas: [{ f, t: [C.t[0]], st: 1 }] }).E('estandarte', x - 1, y, { f });
}
{ const p = Misiones.signo; Misiones.signo = function (e) { return e.lid && !Clanes.nivel(e.lid.slice(4)) ? '' : p.call(this, e); }; }
const SALUDO = [null, ['Di lo que quieras y vete.', 'Mi gente pregunta por qué te dejo entrar.'], ['¿Qué se te ofrece?', 'Aquí sigues. Bueno.'], ['Mira quién volvió.', 'Pasa. Ya te conocen los perros.'], ['Esta también es tu casa.', 'Si alguien te toca un pelo, me avisas.']];
async function retaLider(W, e, f) {
  const t = 'lid_' + f, tr = TR[t], odio = Clanes.nivel(f) === 0, n = tr.n, foe = tr.party.map(([a, b, lv]) => mkWeapon(a, b, Math.min(maxLv(), nivelDe(lv) + alza({ party: [['', '', lv]] }) + (odio ? 2 : 0)), { iv: 16 })); const r = await W.battle({ n: 2, tr: { ...tr, gold: G.flags['t_' + t] ? Math.round(tr.gold * .3) : tr.gold }, foe, e }); if (r !== 'win') return;
  const ya = G.flags['t_' + t]; G.flags['t_' + t] = 1; for (;;) {
    const c = await choose(odio ? `${n} queda de rodillas. Su gente no se mueve. Espera a ver qué haces.` : `${n} clava su arma en el suelo y se ríe sin ganas.`, [odio ? 'Ofrecer tregua' : 'Darle la mano', `Matar a ${n}`], { cancel: false });
    if (c === 1) { if (await choose(`${n} ya no puede defenderse. Si lo haces, el ${CLAN[f].n} nunca te va a perdonar.`, ['No', 'Hacerlo'], { cancel: false }) !== 1) continue; await say(LIDER[f].fin, n); return mata(W, e, t, { f }); }
    if (odio) { Clanes.mueve(f, -15 - Clanes.p(f), `Le diste tregua a ${n}`, 1); await say('Tregua, pues. No es perdón. Que no se te olvide la diferencia.', n); } else { if (!ya) Clanes.mueve(f, 12, `Le ganaste a ${n} y le diste la mano`); await say(ya ? 'Otra vez en el suelo. Ya conozco cada piedra.' : 'Hacía mucho que nadie me tumbaba. Me dio gusto. No se lo digas a nadie.', n); } return saveGame(true);
  }
}
async function aprende(W, f) {
  const id = 'clan_' + f, l = G.arsenal.filter(w => w.f === f), n = CLAN[f].lider, M = MOVES[id]; if (!l.length) return say('Ven con una de las nuestras en el cinturón. No le enseño a manos vacías.', n); const w = l[l.length > 1 ? Math.max(0, await choose('¿Cuál de las tuyas?', l.map(w => `${wName(w)} · Nv ${w.lv}`), { cancel: false })) : 0];
  if (w.mv.some(m => m.id === id)) return say('Esa ya se lo sabe. Mírala. Se le nota.', n); if (w.lv < M.lv) return say(`Todavía está verde. Que llegue al nivel ${M.lv}.`, n); await say('Esto no sale del clan. Mírame las manos, no la cara.', n);
  if (!teach(w, id)) { const i = await run(new LearnScene(w, id)); if (i < 0) return say('Otro día, entonces.', n); w.mv[i] = { id, pp: M.pp }; } sfx('learn'); await say(`¡${wName(w)} aprendió ${M.n}!`); saveGame(true);
}
async function conLider(W, e, f) {
  const C = CLAN[f], X = LIDER[f], n = C.lider, id = 'clan_' + f, k = 'con_' + f; await holaClanes(); let lv = Clanes.nivel(f);
  if (!lv) { await say('Tienes valor para venir hasta aquí. O no tienes a dónde ir.', n); if (await choose(`La gente del ${C.n} cierra el círculo.`, ['Pelear', 'Irte despacio']) === 0) await retaLider(W, e, f); return; }
  if (!G.flags[k]) { G.flags[k] = 1; await say(X.hola, n); } else if (G.flags['q_' + id] !== 1) await say(pick(SALUDO[lv]), n);
  lv = Clanes.nivel(f); const O = []; if (lv && Misiones.st(id) < 2) O.push([Misiones.st(id) ? 'El encargo' : '¿Necesitas algo?', 'q']); if (lv > 1) O.push(['Comprar', 'tienda']); if (lv === 4) O.push(['Enséñame algo', 'mv']); O.push(['Un duelo', 'duelo'], ['Nada, ya me voy', 'no']);
  const c = O[await choose(`${C.n}. Te ven como: ${RANGO[lv]}.`, O.map(o => o[0]), { who: n })]?.[1]; if (!c || c === 'no') return;
  if (c === 'q') { await Misiones.habla(id); if (Misiones.st(id) === 2) Clanes.mueve(f, 30, `Cumpliste el encargo de ${n}`); } if (c === 'tienda') { const s = new ShopScene(shopStock()); s.reb = lv === 4 ? .7 : lv === 3 ? .85 : 1.1; s.mk(); await run(s); saveGame(true); } if (c === 'mv') await aprende(W, f); if (c === 'duelo') return retaLider(W, e, f);
}
/* el precio depende de quién vende y qué piensa de ti */
{ const p = ShopScene.prototype.price; ShopScene.prototype.price = function (id) { const v = p.call(this, id); return this.reb && !this.sell ? Math.max(1, Math.round(v * this.reb)) : v; }; }

/* ---------- En el camino ---------- */
const GENTE = f => ({ ...L(pick([0, 1, 2, 3, 4]), pick([1, 2, 3, 4, 5]), pick([0, 1, 3, 4]), CLAN[f].look.tunic, CLAN[f].look.cape), cab: pick([0, 10, 12]), cue: CLAN[f].look.cue, alto: .95 });
Eventos.camino.push({ id: 'clan', p: 36, async run(W) {
  const l = FAM_IDS.map(f => [f, Clanes.nivel(f)]), malos = l.filter(q => !q[1]), buenos = l.filter(q => q[1] > 2), [f, lv] = malos.length && chance(55) ? pick(malos) : buenos.length && chance(50) ? pick(buenos) : pick(l), C = CLAN[f], N = C.n; await holaClanes(); const e = await llega(W, GENTE(f), { armas: [[f]] }); if (!e) return;
  if (lv > 2) { await say(lv === 4 ? pick([`Me mandó ${C.lider}. Que no andes sin comer, dice.`, 'Vengo siguiéndote desde hace rato. Por si te seguía alguien más.']) : pick(['Te reconocí por cómo traes el arma. Toma, a mí me sobra.', 'En el clan dicen que no eres mala persona. Yo digo que ya veremos.']), N); G.arsenal.forEach(repair); G.vida = 1; sfx('heal'); await say('Se queda un momento. Te afila las armas sin que se lo pidas.'); await regala({ [pick(lv === 4 ? ['kit3', 'sello_m', 'chispa', 'mithril'] : ['kit2', 'aceite', 'acero'])]: 1 }, N); return seVa(W, e); }
  const am = C.riv.find(r => Clanes.nivel(r) === 4), dos = !lv && !am; if (lv < 2) { await say(pick(RENCOR), N); if (!lv) await say(am ? `Venían dos. Uno ve salir de entre las sombras a tu gente del ${CLAN[am].n} y se echa a correr.` : 'Sale otro por detrás. Te estaban esperando.'); }
  else { const O = [['Aceptar el duelo', 1]]; if (Clanes.lleva(f)) O.push([`Mostrar tu ${FAM[f].n}`, 2]); O.push(['No quiero pelear', 3]); const c = O[await choose(`Una persona del ${N} te corta el paso. Quiere saber cuánto vales.`, O.map(o => o[0]), { cancel: false })]?.[1]; if (c === 2) { await say('Mira cómo la agarras. Asiente. Se va sin decir su nombre.'); Clanes.mueve(f, 3, 'Te vieron llevar su arma con respeto'); return seVa(W, e); } if (c === 3) { await say('Escupe al suelo, cerca de tus pies. No te toca.'); Clanes.mueve(f, -2, 'No aceptaste un duelo'); return seVa(W, e); } }
  const z = WILD[W.map.id], party = [[f, wpick(z.t)], ...(dos ? [[f, wpick(z.t)]] : [])]; if (!await rina(W, { n: N, look: e.look, n_: dos ? 2 : 1, party }, dos ? 1 : 0)) return;
  for (;;) { const c = await choose('Ya no puede levantar el arma. Espera a ver qué haces.', ['Dejar que se vaya', 'Matar'], { cancel: false }); if (c === 1) { if (await choose('No hay nadie mirando. Igual no hay vuelta atrás.', ['No', 'Hacerlo'], { cancel: false }) !== 1) continue; return mata(W, e, e.id, { f, n: 'alguien en el camino', anonimo: 1 }); } Clanes.mueve(f, lv ? 4 : 6, 'Ganaste y dejaste ir a uno de los suyos'); await say(pick(['Recoge su arma. Camina tres pasos. Se voltea. No dice gracias, pero se voltea.', '«Les voy a decir que eras más alto», dice, y se va cojeando.'])); await seVa(W, e); return regala({ [pick(['acero', 'kit2', 'aceite'])]: 1 }); }
} });

/* ---------- Brasa se da cuenta ---------- */
{ const antes = TALK.brasa; if (antes) TALK.brasa = async (W, e) => { if (G.clanes.m && !G.flags.brasa_sabe) { G.flags.brasa_sabe = 1; await say(['Enséñame las manos. ... Te las lavaste. Muchas veces.', 'No me digas quién. Nada más dime que no fue fácil.', '... Está bien. Siéntate. Hoy no hay lección.'], 'Brasa'); return; } return antes(W, e); }; }

/* ---------- Dibujos ---------- */
const ICO_CLAN = (s, c = CLAN.katana.c) => Tiles.fino('icoclan' + s + c[1], s, s, P => { const W = P.w, u = W / 48; P.area(0, 0, W, W, (i, j) => { const x = i / u, y = j / u; if (x >= 8 && x < 12 && y > 2) return x < 9 ? '#c89860' : x < 11 ? '#8c5c34' : '#4c2c18'; if (Math.hypot(x - 10, y - 3) < 3.4) return y < 3 ? '#ffe0a0' : '#c08838'; if (x >= 12 && x < 43 && y > 6) { const b = 36 - Math.abs(x - 27.5) * .55 + Math.sin(x / 4) * 1.2; if (y > b) return 0; if (y > b - 2 || x > 41 || y < 8) return c[2]; const q = Math.sin(x / 4.6) * .5 + .5; if (Math.abs(x - 27) + Math.abs(y - 20) < 9) return Math.abs(x - 27) + Math.abs(y - 20) > 6 ? c[2] : '#ffe8b0'; return q > .62 ? c[0] : q > .22 ? c[1] : mix(c[1], c[2], .5); } return 0; }); });
Object.assign(DIBUJO.ent, {
  estandarte: e => Tiles.get('estand' + e.f, 24, 40, c => { const K = CLAN[e.f].c; c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(5, 37, 14, 2); c.fillStyle = '#3c2414'; c.fillRect(4, 3, 3, 36); c.fillStyle = '#8c6038'; c.fillRect(4, 3, 1, 36); c.fillStyle = '#e0b060'; c.fillRect(3, 1, 5, 3); c.fillStyle = '#3c2414'; c.fillRect(4, 5, 18, 2); for (let x = 0; x < 15; x++) { const h = 23 - Math.abs(x - 7) * .8 + (x % 3) * .6; c.fillStyle = K[2]; c.fillRect(7 + x, 7, 1, h + 1); c.fillStyle = (x % 6) < 2 ? K[0] : (x % 6) < 4 ? K[1] : mix(K[1], K[2], .45); if (x > 0 && x < 14) c.fillRect(7 + x, 7, 1, h); } const s = weaponSprite({ f: e.f, t: ['forja'], st: 1 }, 24); c.drawImage(silhouette(s, K[2]), 6, 9, 17, 17); c.drawImage(s, 6.5, 8.5, 16, 16); }),
  cruz: e => Tiles.get('cruz' + e.f, 24, 40, c => { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(2, 35, 20, 4); for (let i = 0; i < 26; i++) { const a = hash2(i, 3) * 18, b = hash2(i, 9) * 5; c.fillStyle = ['#6c6058', '#544a46', '#3c3434'][i % 3]; c.fillRect(3 + a, 32 + b, 3, 2); } const s = weaponSprite({ f: e.f, t: ['forja'], st: 1 }, 32); c.save(); c.translate(12, 21); c.rotate(Math.PI * .75); c.drawImage(silhouette(s, '#0c0a10'), -14.5, -13.5, 28, 28); c.drawImage(s, -14, -14, 28, 28); c.restore(); for (let i = 0; i < 9; i++) { c.fillStyle = ['#7c7068', '#5c504c'][i % 2]; c.fillRect(5 + i * 1.6, 34 + (i % 3), 3, 2); } })
});
LUCES.estandarte = [26, '#ffe0b0']; LUCES.cruz = [18, '#b8a8a8'];
USOS.estandarte = async (W, e) => say(`${CLAN[e.f].n}: «${CLAN[e.f].lema}».`);
USOS.cruz = async (W, e) => say([`Aquí está ${e.nom}. Su arma sigue clavada donde la dejaste.`, 'Nadie ha traído flores. O alguien las trajo y se las llevó.']);

/* ---------- Página de Clanes, en el menú: clanes, gente y lo que decidiste ---------- */
const PAG_CLAN = ['Clanes', 'Gente', 'Actos'];
class ClanesScene {
  constructor() { this.pag = 0; this.mk(); }
  mk() {
    const por = View.portrait; this.por = por; const medidor = (p, lv, x, y, w, h) => { const bw = w < 130 ? 30 : 46, X = x + w - bw - 6, Y = Math.round(y + h / 2); box(X, Y - 3, bw, 6, '#07060a'); box(X + 1, Y - 2, bw - 2, 4, '#2a2630'); const m = X + bw / 2, q = Math.round(Math.abs(p) / 100 * (bw / 2 - 1)); if (q) box(p < 0 ? m - q : m, Y - 2, q, 4, RANGO_C[lv]); box(m - .5, Y - 4, 1, 8, '#c8b898'); return bw; };
    const items = [() => FAM_IDS.map(f => ({ f })), () => Object.keys(GENTE_Z).map(k => ({ k })), () => DECISIONES.filter(D => G.flags[D.id]).map(D => ({ D }))][this.pag]();
    this.list = new List({ items, cols: this.pag ? 1 : 2, cur: 0, onPick: () => this.sigue(), onBack: () => this.done(), render: (it, x, y, w, h, sel) => {
      if (sel) fila(x, y, w, h); if (it.D) { box(x + 7, Math.round(y + h / 2) - 2, 5, 5, '#d0a050'); return text(fit(it.D.n, w - 26), x + 19, y + (h - 11) / 2, INK, SH_D); }
      if (it.k) { const Z = GENTE_Z[it.k], lv = Gente.nivel(it.k); box(x + 5, Math.round(y + h / 2) - 4, 8, 8, '#07060a'); box(x + 6, Math.round(y + h / 2) - 3, 6, 6, Z.c); const bw = medidor(Gente.p(it.k), lv, x, y, w, h); return text(fit(Z.n, w - bw - 34), x + 21, y + (h - 11) / 2, INK, SH_D); }
      const C = CLAN[it.f], i = h < 17 ? 13 : 16; View.cx.drawImage(ICO_CLAN(i, C.c), Math.round(x + 3), Math.round(y + (h - i) / 2)); const bw = medidor(Clanes.p(it.f), Clanes.nivel(it.f), x, y, w, h); text(fit(FAM[it.f].n, w - bw - 34), x + 23, y + (h - 11) / 2, Clanes.muerto('lid_' + it.f) ? '#8c8480' : INK, SH_D);
    } });
  }
  sigue() { this.pag = (this.pag + 1) % 3; this.mk(); sfx('move'); }
  key(a) { if (this.pag && (a === 'left' || a === 'right')) return this.sigue(); this.list.key(a); }
  motivos(R, x, y, W, H, vacio) { if (!R.length) return text(fit(vacio, W - 22), x + 11, y, '#8c8480', SH_D); R.slice(0, Math.max(1, Math.floor(H / 12))).forEach(([n, s], i) => { text((n > 0 ? '+' : '') + n, x + 11, y + i * 12, n > 0 ? '#78c080' : '#e07858', SH_D); text(fit(s, W - 46), x + 36, y + i * 12, INK, SH_D); }); }
  draw() {
    if (this.por !== View.portrait) { const k = this.list.cur; this.mk(); this.list.cur = k; } menuBg(PAG_CLAN[this.pag], '#a04030', 'clanes'); backBtn(this); button(View.W - 101, 1, 48, 13, PAG_CLAN[(this.pag + 1) % 3], false, { c: '#3c6c8c' }); zone(View.W - 103, 0, 52, 18, () => this.sigue());
    const W = Math.min(View.W - 10, 350), x = (View.W - W) / 2, ph = 84, rh = clamp(Math.floor((View.H - 24 - ph - 16) / 6), 14, 24), h = rh * 6 + 12; win(x, 20, W, h); this.list.rh = rh; this.list.draw(x + 6, 26, W - 12, rh * 6);
    const y = 20 + h + 3, H = Math.min(View.H - y - 3, 120), it = this.list.items[this.list.cur]; win(x, y, W, H); const cabeza = (n, r, c) => { text(fit(n, W - 28 - textW(r)), x + 11, y + 4, '#fff0d0', SH_D); textR(r, x + W - 11, y + 4, c, SH_D); raya(x + 9, y + 16, W - 18); };
    if (this.pag === 2) { if (!it) return wrap('Todavía no decides nada grande. Ya te va a tocar.', W - 22).forEach((l, i) => text(l, x + 11, y + 6 + i * 12, '#8c8480', SH_D)); const D = it.D, r = D.op[G.flags[D.id] - 1][1]; cabeza(D.n, MAPS[D.mapa].name.split(' ')[0], '#b8a890'); return wrap(`${r.res}.`, W - 22).slice(0, Math.floor((H - 20) / 12)).forEach((l, i) => text(l, x + 11, y + 20 + i * 12, INK, SH_D)); }
    if (this.pag === 1) { const lv = Gente.nivel(it.k); cabeza(GENTE_Z[it.k].n, AFECTO[lv], RANGO_C[lv]); return this.motivos(G.clanes.q?.[it.k] || [], x, y + 20, W, H - 24, 'Todavía no ha pasado nada entre ustedes.'); }
    const f = it.f, C = CLAN[f], lv = Clanes.nivel(f), mu = Clanes.muerto('lid_' + f); cabeza(C.n, mu ? 'Te odian' : RANGO[lv], RANGO_C[lv]);
    text(fit(mu ? `${C.lider} murió. Fuiste tú.` : `${G.flags['con_' + f] ? C.lider : 'Alguien'} · ${MAPS[C.en[0]].name}`, W - 22), x + 11, y + 18, '#b8a890', SH_D); text(fit(`Rivales: ${C.riv.map(q => FAM[q].n).join(' y ')}`, W - 22), x + 11, y + 29, '#d09068', SH_D); this.motivos(G.clanes.r[f] || [], x, y + 41, W, H - 45, 'Todavía no saben quién eres.');
  }
}
HAZANAS.push({ id: 'clanes', n: 'Mano tendida', d: 'clanes que confían en ti', v: () => FAM_IDS.filter(f => Clanes.nivel(f) > 2).length, m: [1, 3, 6], p: ['sello_t', 'sello_m', 'zaahita'] });
