// Revisión de las marcas entre amigos: en qué lugar vas, qué dice cada pantalla, a quién le mandas tus puntos y de qué día son.
// Solo la usa la revisión (?auditoria=1&atraco=1&parte=marcas). La base se prueba en tools/marcas.
import { conGuardado, type Prueba } from '../atraco/pruebas';
import { enFecha } from '../banda/revisaBanda';
import { finalizeDaily } from '../game/dailyChallenge';
import { createEngine, GameState, restartCurrentMode, startDailyChallenge, startGame, type GameEngine } from '../game/engine';
import { marcas } from './marcas';
import { alTerminar, aSeguir, compara, encabezado, enInicio, faltanDe, junta, lugar, marcador, PRIMERO, tabla, type Fila, type Sabido } from './tabla';

const DIA = '2027-02-10', AYER = '2027-02-09';
const motor = () => { const l = document.createElement('canvas'); return createEngine(l, l.getContext('2d')!); };
const q = (u: string, puntos?: number, mas: Partial<Fila> = {}): Fila => ({ u, aspecto: 'robber', puntos, piso: puntos === undefined ? undefined : 3, ...mas });
const con = (gente: Fila[], ayer = ''): Sabido => ({ dia: DIA, ayer, gente });
const jugo = (e: GameEngine, puntos: number, key = DIA) => { Object.assign(e.dailyProfile.current, { key, attempts: 1, bestScore: puntos, bestFloor: 4 }); };
const igual = (que: string, a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b) ? '' : `${que}: ${JSON.stringify(a)} y debía ser ${JSON.stringify(b)}`;
const orden = (e: GameEngine, s: Sabido) => { const t = tabla(e, s, DIA); return t.filas.map(x => x.yo ? 'yo' : x.u).join(' ') + ` ${t.lugar}`; };

const PRUEBAS: Record<string, () => (string | false)[]> = {
  'tu renglón se acomoda aunque la base no sepa lo último': () => conGuardado(() => enFecha(DIA, () => {
    const e = motor(), s = con([q('Ana', 9000), q('yo', 5000, { yo: true }), q('Beto', 4000), q('Caro')]), nada = con([q('yo', undefined, { yo: true }), q('Caro')]);
    const mal = [igual('sin jugar aquí', orden(e, s), 'Ana yo Beto 2'), igual('nadie', orden(e, nada), ' 0')];
    jugo(e, 9000); mal.push(igual('empate nuevo', orden(e, s), 'Ana yo Beto 2')); jugo(e, 9001); mal.push(igual('pasa', orden(e, s), 'yo Ana Beto 1')); jugo(e, 100); mal.push(igual('peor que en el otro aparato', orden(e, s), 'Ana yo Beto 2'));
    jugo(e, 100); mal.push(igual('al final', orden(e, con([q('Ana', 9000), q('yo', undefined, { yo: true })])), 'Ana yo 2'), igual('sin cuenta', orden(e, { dia: '', ayer: '', gente: [] }), 'yo 1'));
    jugo(e, 7000, AYER); mal.push(igual('lo de ayer no cuenta hoy', orden(e, nada), ' 0')); jugo(e, 0); mal.push(igual('con cero también sales', orden(e, nada), 'yo 1'));
    const viejo = tabla(e, { ...s, dia: AYER }, DIA); mal.push(viejo.filas.some(x => !x.yo) ? 'enseña los puntos de otro día' : '', viejo.amigos !== 3 ? 'olvida que tienes amigos' : ''); return mal;
  })),
  'la tabla dice en qué lugar vas': () => conGuardado(() => enFecha(DIA, () => {
    const e = motor(), di = (s: Sabido) => { const h = encabezado(tabla(e, s, DIA)); return `${h.titulo} | ${h.nota}`; }, yo = (n?: number) => q('yo', n, { yo: true });
    return [igual('nadie', di(con([yo(), q('Ana')])), 'Nadie ha jugado hoy | Te toca abrir.'), igual('solo tú', di(con([yo(10), q('Ana')])), 'Hoy solo estás tú | '), igual('sin jugar', di(con([q('Ana', 5), yo()])), 'Hoy no has jugado | Ana va en primer lugar'),
      igual('segundo', di(con([q('Ana', 17420), yo(13580), q('Beto', 3)])), 'Vas en segundo lugar | A 3,840 puntos de Ana'), igual('primero', di(con([yo(11), q('Ana', 10)])), 'Vas en primer lugar | Le llevas 1 punto a Ana'), igual('empate', di(con([q('Ana', 10), yo(10)])), 'Vas en segundo lugar | Con los mismos puntos que Ana'),
      igual('catorce', di(con([...Array.from({ length: 13 }, (_, i) => q(`A${i}`, 900 - i)), yo(5)])), 'Vas en el lugar 14 | A 883 puntos de A12'), igual('décimo', lugar(10), 'décimo lugar'), igual('once', lugar(11), 'lugar 11')];
  })),
  'dice quién no ha jugado': () => [igual('0', faltanDe([]), ''), igual('1', faltanDe(['Ana']), 'Hoy no ha jugado Ana.'), igual('2', faltanDe(['Ana', 'Beto']), 'Hoy no han jugado Ana ni Beto.'), igual('3', faltanDe(['Ana', 'Beto', 'Caro']), 'Hoy no han jugado Ana, Beto ni Caro.'), igual('7', faltanDe('abcdefg'.split('')), 'Hoy no han jugado a, b y 5 más.')],
  'el inicio dice cómo vas': () => conGuardado(() => enFecha(DIA, () => {
    const e = motor(), yo = (n?: number) => q('yo', n, { yo: true }), di = (l: Fila[], p: string[] = [], amplio = true) => enInicio(tabla(e, con(l), DIA), p, amplio);
    return [igual('sin nadie', di([yo(5), q('Ana')]), ''), igual('uno jugó', di([q('Ana', 3), yo()]), '1 amigo ya jugó'), igual('dos', di([q('Ana', 3), q('Beto', 2), yo()], [], false), '2 ya jugaron'), igual('segundo', di([q('Ana', 9), yo(5), q('B', 1)]), 'Vas en segundo de\u00a03'), igual('tercero', di([q('Ana', 9), q('B', 8), yo(5)], [], false), 'En tercero'),
      igual('te pasó', di([q('Ana', 9), yo(5)], ['Ana']), 'Ana te pasó'), igual('te pasaron', di([q('Ana', 9), q('B', 8), yo(5)], ['Ana', 'B']), 'Te pasaron 2 amigos'), igual('celular', di([q('Ana', 9), yo(5)], ['Ana'], false), 'Te pasaron')];
  })),
  'al terminar dice qué cambió': () => conGuardado(() => enFecha(DIA, () => {
    const e = motor(), di = (l: Fila[], hizo: number, antes: number | null) => { const r = alTerminar(tabla(e, con(l), DIA), hizo, antes); return r && `${r.titulo} | ${r.nota} | ${r.cerca.map(c => c.n + (c.q.yo ? 'yo' : c.q.u)).join(' ')}`; };
    const M = q('Mariana', 17420), B = q('Beto', 11240), L = q('Lola', 7905), yo = (n: number) => q('yo', n, { yo: true });
    return [igual('sin nadie', di([yo(5), q('Ana')], 5, null), null), igual('sube', di([M, yo(13580), B, L], 13580, 9000), 'Subiste al segundo lugar | Pasaste a Beto. Mariana sigue arriba por 3,840 puntos. | 1Mariana 2yo 3Beto'),
      igual('entra', di([M, B, L, yo(100)], 100, null), 'Entraste en cuarto lugar | Lola va arriba por 7,805 puntos. | 2Beto 3Lola 4yo'), igual('mejora sin pasar', di([M, yo(13580), B], 13580, 12000), 'Sigues en segundo lugar | Es tu mejor marca de hoy. Mariana va arriba por 3,840 puntos. | 1Mariana 2yo 3Beto'),
      igual('no mejora', di([M, yo(13580), B], 9000, 13580), 'Sigues en segundo lugar | Te faltaron 8,420 puntos para pasar a Mariana. | 1Mariana 2yo 3Beto'), igual('primero', di([yo(18000), M, B, L], 18000, 13580), 'Subiste al primer lugar | Pasaste a Mariana. Vas en primero: le llevas 580 puntos a Mariana. | 1yo 2Mariana 3Beto'),
      igual('primero y no mejora', di([yo(18000), M], 5, 18000), 'Sigues en primer lugar | Esta vez no mejoraste tu marca, pero nadie te ha pasado. | 1yo 2Mariana')];
  })),
  'a quién sigues no brinca': () => {
    const l = [q('A', 1000), q('B', 500), q('C', 480), q('yo', 9999, { yo: true })], va = (n: number, antes = '') => aSeguir(l, n, antes);
    return [igual('empieza', va(0), 'C'), igual('va por B', va(490), 'B'), igual('apenas pasó', va(485, 'C'), 'C'), igual('a la mitad', va(590, 'C'), 'B'), igual('ya los pasó', va(601, 'C'), 'A'), igual('le pegan', va(450, 'A'), 'A'), igual('le pegan mucho', va(399, 'A'), 'B'), igual('le pegan más', va(380, 'A'), 'C'), igual('todos', va(1100, 'A'), PRIMERO), igual('casi todos', va(1050, 'A'), 'A'), igual('sin nadie', aSeguir([l[3]], 5, ''), ''), igual('quien seguías se fue', va(490, 'Zoe'), 'B')];
  },
  'solo te pasa quien iba debajo la última vez que viste la tabla': () => conGuardado(() => enFecha(DIA, () => {
    const e = motor(), va = (gente: Fila[], visto: Parameters<typeof marcas.finge>[1]) => { marcas.finge({ estado: 'lista', ...con(gente) }, visto); return marcas.pasaron(e).join(); };
    const v = (arriba: string[], sabe: string[], mas = {}) => ({ dia: DIA, tenia: true, arriba, sabe, ...mas }), l = [q('Ana', 9), q('Beto', 8), q('yo', 5, { yo: true }), q('Caro', 1)], todos = ['Ana', 'Beto', 'Caro'];
    try {
      const mal = [igual('uno', va(l, v(['Ana'], todos)), 'Beto'), igual('dos', va(l, v([], todos)), 'Ana,Beto'), igual('recién agregado', va(l, v([], ['Beto', 'Caro'])), 'Beto'), igual('no habías jugado', va(l, v([], todos, { tenia: false })), ''), igual('lo de ayer', va(l, v([], todos, { dia: AYER })), ''), igual('sin haberla visto', va(l, null), '')];
      va(l, v([], todos)); marcas.vi(e); mal.push(igual('ya la viste, pero sin sesión no hay de quién', marcas.pasaron(e), [])); return mal;
    } finally { marcas.finge(null); }
  })),
  'Sin fin dice a quién acabas de pasar': () => conGuardado(() => {
    const e = motor(), r = (ronda: number) => { e.endless.round = ronda; marcas.cuentaRonda(e); const p = marcas.marcas.pasaste; marcas.marcas.pasaste = null; return p ? `${p.quienes.join()}: ${p.dice}` : ''; }, d = (u: string, hard: number, yo = false) => q(u, undefined, { yo, sinfin: { hard, easy: 99 } });
    const empieza = (ronda: number) => { e.pendingMode = 'endless'; e.difficulty = 'hard'; startGame(e); e.gameMode = 'endless'; e.difficulty = 'hard'; e.state = GameState.PLAYING; return r(ronda); };
    try {
      marcas.finge({ estado: 'lista', ...con([d('Ana', 3), d('Beto', 3), d('Mariana', 11), d('yo', 5, true)]) }); const mal = [igual('empieza', empieza(1), ''), igual('va igual', r(3), ''), igual('pasa a dos', r(4), 'Ana,Beto: Ya vas en la ronda 4.'), igual('no lo repite', r(4), ''), igual('la tuya no cuenta', r(6), ''), igual('pasa a una', r(12), 'Mariana: Su récord en Difícil es la ronda 11.')];
      mal.push(igual('retomas en la 5', empieza(5), ''), igual('a quien ya ibas arriba no', r(6), ''), igual('otra corrida', r(12), 'Mariana: Su récord en Difícil es la ronda 11.')); empieza(1); e.juntos = {} as never; mal.push(igual('con amigos no', r(30), '')); e.juntos = null as never; e.gameMode = 'heist'; mal.push(igual('en el banco no', r(40), '')); return mal;
    } finally { marcas.finge(null); }
  }),
  'cara a cara compara lo mismo con lo mismo': () => {
    const yo = q('yo', 13580, { yo: true, sinfin: { easy: 30, hard: 14 }, banco: { normal: 1300 }, tren: { normal: 754 }, sebusca: 4 }), ana = q('Ana', 17420, { sinfin: { hard: 11, mad: 2 }, banco: { normal: 1445, easy: 900 }, sebusca: 6 }), l = compara(yo, ana), di = l.map(d => `${d.nombre}: ${d.mio} ${d.gana} ${d.suyo}, ${d.dice}`);
    return [igual('todo', di, ['Diario de hoy: 13,580 -1 17,420, Te faltan 3,840 puntos', 'Sin fin, en Difícil: Ronda 14 1 Ronda 11, Le ganas por 3 rondas', 'Se busca: Nivel 4 -1 Nivel 6, Te faltan 2 niveles', 'Banco, en Normal: 21:40 1 24:05, Le ganas por 2:25', 'Tren, en Normal: 12:34 1 –, Ana no lo ha terminado']), igual('total', marcador(l), 'Vas ganando 3 a 2'),
      igual('la suya', compara(q('yo', undefined, { sinfin: { easy: 3 } }), q('Ana', undefined, { sinfin: { hard: 2 } })).map(d => `${d.nombre} ${d.mio} ${d.suyo} ${d.dif} ${d.va}`), ['Sin fin, en Difícil – Ronda 2 hard Ir por su marca']), igual('nada', compara(q('yo'), q('Ana')), []), igual('nada que contar', marcador([]), ''),
      igual('iguales', compara(q('yo', 5), q('Ana', 5)).map(d => d.dice + marcador([d])), ['Van iguales']), igual('un nivel', compara(q('yo', undefined, { sebusca: 1 }), q('Ana', undefined, { sebusca: 2 })).map(d => d.dice + marcador([d])), ['Te falta 1 nivelTe gana 1 a 0']), igual('junta', junta({ banco: { easy: 90 }, sinfin: { easy: 2 } }, { banco: { easy: 80, mad: 7 }, sinfin: { easy: 1 }, sebusca: 3 }), { sinfin: { easy: 2 }, banco: { easy: 80, mad: 7 }, tren: {}, sebusca: 3 })];
  },
  'el intento que cruza la medianoche queda en su día': () => conGuardado(() => {
    const e = motor(); enFecha(AYER, () => { startDailyChallenge(e); e.run.time = 60 * 60; e.stats.enemiesDefeated = 300; }); const suyo = e.daily.key, r = enFecha(DIA, () => finalizeDaily(e, 'victory')), h = e.dailyProfile.current;
    const mal = [suyo !== AYER && `empezó el ${suyo}`, h.key !== AYER && `quedó en el ${h.key}`, h.bestScore !== r!.score && 'no guardó sus puntos', h.attempts !== 1 && `cuenta ${h.attempts} intentos`, e.dailyProfile.lastCompletedKey !== AYER && `la racha quedó en el ${e.dailyProfile.lastCompletedKey}`, r!.before !== null && 'el primer intento no tenía marca anterior'];
    enFecha(DIA, () => { e.runRecorded = true; restartCurrentMode(e); }); mal.push(e.daily.key !== DIA && `el siguiente intento es del ${e.daily.key}`, e.dailyProfile.current.key !== DIA && 'no abrió el día nuevo', e.dailyProfile.current.attempts !== 0 && 'el día nuevo ya trae intentos'); return mal;
  }),
};
export function revisaMarcas(prueba: Prueba) { for (const [n, f] of Object.entries(PRUEBAS)) prueba(n, () => f().filter((x): x is string => !!x)); }
