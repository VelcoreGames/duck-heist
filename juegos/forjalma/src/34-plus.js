/* ============================================================
   MÓDULO 34 · PARTIDA PLUS Y LA SEGUNDA FORMA DE VHORR
   Al terminar, la historia se puede empezar otra vez con todo lo
   ganado: los rivales suben contigo y el tope pasa del 100 al 300.
   ============================================================ */
const mejorNivel = () => Math.max(1, ...todasLasArmas().map(w => w.lv));
/* Nivel de la historia visto desde la partida: en la plus, el primer bandido ya pelea a tu altura y Vhorr llega al 300 */
const nivelDe = lv => G?.plus ? clamp(Math.round(G.base + (lv - 4) * (300 - G.base) / 86), 1, 300) : lv;
const forjaPlus = k => G?.plus ? clamp(Math.round(mejorNivel() * k), 1, 300) : 0;
const curaK = () => G?.plus ? Math.max(1, mejorNivel() / 80) : 1;
const sinLey = k => !tengoLey(k);
function avisoLeyes() { const k = LEY_IDS.find(k => sinLey(k) && k !== 'mjolnir') || (sinLey('mjolnir') ? 'mjolnir' : ''); return k ? `Duermen en pedestales, lejos de los caminos, y solo se dejan llevar por quien les gana. ${pistaLey(k)} Mira el resto en el Códice, página Leyendas.` : 'Las doce viajan contigo. Nadie en Zaah había juntado tantos cuentos.'; }

/* ---------- Empezar de nuevo sin soltar nada ---------- */
function preparaPlus() {
  const F = G.flags, queda = {}; for (const k in F) if (k === 'fusion' || k === 'mejoro' || k === 'hola' || ['nicanor', 'torre_entra', 'torre_brota'].includes(k)) queda[k] = F[k];
  G.plus = (G.plus || 0) + 1; G.base = clamp(mejorNivel(), 85, G.plus > 1 ? 285 : 100);
  Object.assign(G, { flags: { ...queda, hola: 1, veterano: 1, fusion: 1 }, orbes: {}, vein: {}, repel: 0, clanes: { p: {}, u: {}, r: {}, m: 0, g: {}, q: {}, d: {}, f: G.clanes.f || [] }, map: 'herreria', x: 6, y: 6, dir: 'up', last: { map: 'herreria', x: 5, y: 5 } }); descansa(); addItem('zaahita');
}
const PLUS_DI = () => [`La historia empieza otra vez${G.plus ? ', más dura que la anterior' : ''}, y conservas tus armas, tu Cofre, tus objetos, tu oro, el Códice y las Hazañas.`, `Los rivales arrancan a tu altura y suben hasta el nivel 300. Tus armas también.`, 'Y solo ahí puedes hacer la doble fusión: dos armas ya fusionadas del mismo tipo se vuelven una de hasta cuatro elementos.'];
async function ofrecePlus(W) {
  await say(PLUS_DI()); if (await choose('Los orbes, las misiones y los encargos se reinician. Guardamos una copia de tu partida de ahora en Opciones. ¿Empezar la Partida Plus?', ['Todavía no', 'Empezar'], { cancel: true }) !== 1) return false;
  saveGame(true); Copias.add(packSave(), true); sfx('evo'); await fadeOut(900, '#ffffff'); preparaPlus(); W.load(G.map, G.x, G.y, G.dir); saveGame(true); music('ruinas'); const T = new TelonFin(); run(T); await fadeIn(900);
  await say(['Dicen que las historias se gastan de tanto contarlas.', 'Esta no. Esta, cada vez que alguien la cuenta, pega más fuerte.', `En la primera vez, ${G.name} llegó a la Aldea Yunque con las manos vacías.`, 'En esta no.']); await fadeOut(600); T.done(); worldMusic(); await fadeIn(600); await say([`PARTIDA PLUS${G.plus > 1 ? ' ' + G.plus : ''}. Nivel máximo: 300.`, 'Recibiste Zaahita ×1. Habla con Brasa para empezar.']); return true;
}

/* ---------- Segunda forma: una sola arma, y no es suya ---------- */
const TRUENO = [{ ...L(PIELES, 2, 4, 7, 7), err: 'agua', tinte: .42 }, { ...L(PIELES, 2, 4, 7, 7), err: 'hielo', tinte: .62 }];
TR.vhorr2 = {
  boss: 1, ley: 'mjolnir', n: 'Vhorr, la Última Tormenta', look: TRUENO[0], halo: ['#58b8ff', '#d8f4ff'], gran: .94, tormenta: 1, n_: 1, get k() { return aUna() ? .82 : .9; }, f: .68, ai: 2, musica: 'trueno', gold: 40000, heals: 1,
  party: [['mazo', 'mito', 92, { ley: 'mjolnir', iv: 31 }]],
  a: ['«Esta no la hice yo».', '«Cayó del cielo la noche que se murió mi hijo. Hizo un hoyo en el taller. La levanté, y con ella encendí el primer fuego».', '«Todo lo demás lo hice con ella. Todo. Hasta a él».', '«Una vez más, Portador. Con esta no sé detenerme».'],
  r: ['«Otra vez tú. Otra vez truena».', '«Ven. Ya casi se acaba. Ya casi».'],
  b: 'Ya no... truena...', c: 'Huele a lluvia que no llegó a caer.', otra: 'El hoyo en la piedra todavía echa chispas.',
  evol: [null, { look: TRUENO[1], t: 'rayo', gran: .98, halo: ['#a8ecff', '#ffffff'], sube: { atq: 1 }, antes: ['El martillo truena solo. La armadura ya no lo carga: cuelga de él.', '«¡SUÉLTAME! ¡YA SUÉLTAME!»'], di: ['No te lo dice a ti.', 'Mjölnir se prende entero. Lo que queda de Vhorr va detrás, como capa.'] }],
  async luego(W) {
    const ya = tengoLey('mjolnir'); await say(['El martillo cae. Hace un hoyo en la piedra, del tamaño exacto del que ya tenía.', 'Vhorr intenta levantarlo. No puede. Nunca pudo: siempre fue el martillo el que lo levantaba a él.', ya ? 'Tú traes otro igual en el cinturón. Los dos zumban, se reconocen, y este se deshace en luz.' : 'Lo agarras tú. Pesa lo que pesa un martillo.']);
    if (ya) { addItem('zaahita', 2); sfx('item'); await say('Recibiste Zaahita ×2.'); } else await daLeyenda(W, 'mjolnir', Math.max(nivelDe(92), Math.min(maxLv(), mejorNivel())));
    saveGame(true); if (!G.flags.fin) await ending(W);
  }
};
async function segundaForma(W, e) {
  const otra = !!G.flags.fin; music('abismo'); sfx('sombra'); if (!OPTS.calm) W.quake = 900; await say(otra ? ['La armadura se arrodilla... y el techo truena.'] : ['La armadura se arrodilla. Suena a campana rota.', 'Se acabó. Bajas la guardia.', 'Y entonces truena. Adentro. Bajo techo.']); if (!OPTS.calm) W.quake = 700; sfx('rayo');
  await say(otra ? 'El martillo regresa a su mano, aunque tú traigas el tuyo. Así son los recuerdos.' : ['El yunque más viejo del mundo se parte en dos. Estaba hueco. Dentro, envuelto en un trapo de cocina, había un martillo de mango corto.', 'Vhorr no lo agarra. El martillo lo agarra a él.']); descansa(); G.vida = 1; sfx('heal'); if (!otra) await say('Diez orbes se encienden a tu espalda. Tu vida y tus armas vuelven a estar completas.'); saveGame(true);
  delete G.flags.t_vhorr2; await W.duel(e.t === 'vhorr2' ? e : { ...e, t: 'vhorr2' });
}
TR.vhorr.luego = async (W, e) => segundaForma(W, e); TR.vhorr.dos = segundaForma;
SONGS.trueno = { bpm: 172, ch: 'Em Em C D Em Em C B Am Am Em Em C D B B', bass: 'pulso', arp: 'campana', drums: 'furia', duty: 1, mel: 'e5.4 e5.2 g5.2 b5.4 a5.4 g5.4 f#5.4 e5.8 c5.4 e5.4 g5.4 e5.4 d5.4 f#5.4 a5.8 e5.4 e5.2 g5.2 b5.4 e6.4 d6.4 b5.4 g5.8 c6.6 b5.2 a5.4 g5.4 f#5.8 b5.8 a5.4 c6.4 e6.8 a5.4 c6.4 b5.8 g5.4 b5.4 e6.8 d6.4 b5.4 g5.8 c6.4 g5.4 e5.8 d5.4 a5.4 f#5.8 b5.8 d#6.8 f#6.16' };
{
  const M = MAPS.primera, esc = M.ents.find(e => e.id === 'esc_fin'); esc.si = () => !!G.flags.t_vhorr2 && !G.flags.fin;
  M.E('trainer', 14, 7, { t: 'vhorr2', id: 'primera_vhorr2', dir: 'down', sight: 0, when: () => !!G.flags.t_vhorr && !G.flags.t_vhorr2 && !G.flags.fin });
  /* quien ya había terminado antes de esta versión puede buscar el martillo sin repetir el final */
  M.E('leyenda', 17, 8, { ley: 'mjolnir', when: () => !!G.flags.fin && sinLey('mjolnir') });
}
/* cada leyenda en su pedestal, hasta que alguien se la gana */
for (const k in LEY_SITIO) { const [m, x, y] = LEY_SITIO[k]; if (x) MAPS[m].E('leyenda', x, y, { ley: k, when: () => sinLey(k) }); }
