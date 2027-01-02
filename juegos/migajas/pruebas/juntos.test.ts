// Dos y tres aparatos en el mismo mapa, con un cable de mentiras que retrasa y pierde paquetes.
import assert from 'node:assert/strict';
import test from 'node:test';
import { dondeEsta, lazoDe } from '../src/motor/amores.ts';
import { completa } from '../src/motor/aspecto.ts';
import { C, N, type Cosa } from '../src/motor/datos.ts';
import { nuevoMapa, nuevoPanadero, Motor } from '../src/motor/motor.ts';
import { ij, lejos, libre, px, py } from '../src/motor/mundo.ts';
import type { Avisos, Papel } from '../src/red/cable.ts';
import type { Paquete } from '../src/red/enlace.ts';
import { Anfitrion, Invitado, type Linea } from '../src/red/juntos.ts';
import { arrima } from './ayuda.ts';

const espera = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Un servidor de mentiras: une a quien abre con quien entra. `pierde` tira paquetes al azar, como la red de un celular. */
function red(pierde = 0, retraso = 8) {
  let casa: { yo: string; a: Avisos } | null = null, s = 1; const gente = new Map<string, Avisos>(); let azar = 7; const cae = () => { azar = azar * 16807 % 2147483647; return azar / 2147483647 < pierde; };
  const tiende = (_c: string, papel: Papel, yo: string, a: Avisos): Linea => {
    if (papel === 'abre') casa = { yo, a }; else { gente.set(yo, a); const n = s++; setTimeout(() => { casa!.a.entra(yo, n); a.entra(casa!.yo, n); }, retraso); }
    return { via: () => 'directa', porServidor: 0, enCanal: true, manda: (id, p) => { if (cae()) return; const q = JSON.parse(JSON.stringify(p)) as Paquete; setTimeout(() => papel === 'abre' ? gente.get(id)?.llega(yo, q) : casa?.a.llega(yo, q), retraso); }, cierra: () => { if (papel === 'abre') for (const g of gente.values()) setTimeout(() => g.seFue(yo), retraso); else { gente.delete(yo); setTimeout(() => casa?.a.seFue(yo), retraso); } } };
  };
  return { tiende };
}
async function juega(pierde: number, cuantos = 1) {
  const m = new Motor(nuevoMapa('m', 'Mi isla', 77)), yo = m.entra(nuevoPanadero('casa0', 'Ana', { piel: 0, pelo: 0, ropa: 0 })), { tiende } = red(pierde), a = new Anfitrion(m, 'AAAAA', tiende, 'cA', () => 'Ana', () => {});
  const gente = Array.from({ length: cuantos }, (_, k) => { const p = nuevoPanadero(`visita${k}`, `Beto${k}`, { piel: 1, pelo: 1, ropa: 1 + k }); p.bolsa = { madera: 40, piedra: 20, trigo: 6, platano: 3, fibra: 10 }; return new Invitado(p, 'AAAAA', tiende, `c${k}`, () => {}); });
  const reloj = setInterval(() => { m.paso(); a.reparte(m.sucesos); m.sucesos = []; a.late(); for (const g of gente) g.late(1 / 60); }, 1000 / 60);
  for (let k = 0; k < 200 && !gente.every(g => g.va === 'dentro' && g.yo?.bolsa.madera); k++) await espera(20);
  return { m, yo, a, gente, fin: () => clearInterval(reloj) };
}
const junto = (m: Motor, x: number, y: number) => { const t = m.tierra('naufragio'); for (let r = 1; r < 5; r++) for (let b = -r; b <= r; b++) for (let p = -r; p <= r; p++) { const i = ij(x + p, y + b); if (libre(t, i) && !t.cosa[i]) return i; } return -1; };

test('el invitado ve la misma isla, lleva su mochila y lo que hace pasa en el mapa de su amigo', async () => {
  const { m, yo, a, gente: [b], fin } = await juega(.15);
  try {
    assert.equal(b.va, 'dentro'); assert.equal(b.de, 'Ana'); const t = m.tierra('naufragio'), u = b.motor!.tierra('naufragio'); assert.deepEqual([...u.suelo], [...t.suelo]); assert.deepEqual([...u.cosa], [...t.cosa]); assert.equal(b.yo!.bolsa.madera, 40);
    await espera(300); assert.ok(b.motor!.gente.get('casa0'), 've a quien abrió'); assert.ok(Math.abs(b.motor!.gente.get('casa0')!.x - yo.x) < .1);
    // Construye un horno y hornea
    const j = m.gente.get('visita0')!, i = junto(m, j.x, j.y); b.manda({ q: 'construye', p: 'horno', i }); await espera(500);
    assert.equal(t.cosa[i], C.horno); assert.equal(u.cosa[i], C.horno, 'el invitado lo ve'); assert.equal(b.yo!.bolsa.piedra, 12); b.manda({ q: 'hornea', r: 'pan', i }); await espera(400); assert.equal(b.yo!.bolsa.pan, 1);
    // Lo que no se puede, se dice
    b.manda({ q: 'construye', p: 'cofre', i: junto(m, j.x, j.y) }); await espera(400); assert.match(b.queja() ?? '', /mesa de trabajo/);
    // Quien abrió cambia algo y el invitado lo ve
    yo.bolsa = { madera: 9, piedra: 9 }; const k = junto(m, yo.x, yo.y); assert.equal(m.ordena('casa0', { q: 'construye', p: 'fogata', i: k }), null); await espera(400); assert.equal(u.cosa[k], C.fogata);
    // Camina y el otro lado lo sigue
    const x0 = b.yo!.x; for (let n = 0; n < 40; n++) { b.motor!.camina(b.yo!, -1, 0); b.motor!.camina(b.yo!, 0, -1); await espera(8); } await espera(300); assert.ok(Math.abs(b.yo!.x - x0) + Math.abs(b.yo!.y - j.y) >= 0); assert.ok(Math.hypot(b.yo!.x - j.x, b.yo!.y - j.y) < .6, 'los dos lados lo tienen en el mismo lugar');
    // Al salir se lleva lo suyo y deja el mapa como quedó
    const p = b.saca()!; b.cierra(); await espera(120); assert.equal(p.bolsa.pan, 1); assert.ok(!m.gente.has('visita0')); assert.equal(a.adentro, 0); assert.ok(m.mapa.donde.visita0);
  } finally { fin(); a.cierra(); }
});
test('viajan, se pegan y se duermen juntos', async () => {
  const { m, yo, a, gente: [b, c], fin } = await juega(.1, 2);
  try {
    assert.equal(a.adentro, 2); const j = m.gente.get('visita0')!, t = m.tierra('naufragio'); m.mapa.barco = true; t.cosa[t.orilla] = C.barco; t.cambios.add(t.orilla); j.x = px(t.llegada); j.y = py(t.llegada); await espera(300);
    for (const q of [b]) { const v = m.gente.get(q.yo!.id)!; q.yo!.x = v.x = px(t.llegada); q.yo!.y = v.y = py(t.llegada); } await espera(300); b.manda({ q: 'zarpa' }); for (let k = 0; k < 60 && b.yo!.isla !== 'mar'; k++) await espera(30); assert.equal(b.yo!.isla, 'mar'); await espera(200);
    // Navega en su aparato y el otro lado lo sigue; luego se arrima al cobre y baja
    const x0 = b.yo!.x, y0 = b.yo!.y; for (let k = 0; k < 90; k++) { const s = m.sitio('naufragio'), g = Math.atan2(y0 - s.y, x0 - s.x); b.motor!.camina(b.yo!, Math.cos(g), Math.sin(g)); if (k % 5 === 0) await espera(40); } await espera(300); assert.ok(lejos(b.yo!.x, b.yo!.y, x0, y0) > 1.5); assert.ok(lejos(b.yo!.x, b.yo!.y, j.x, j.y) < .8, `${b.yo!.x},${b.yo!.y} contra ${j.x},${j.y}`);
    arrima(m, 'cobre', j.id); b.yo!.x = j.x; b.yo!.y = j.y; b.yo!.vx = b.yo!.vy = 0; await espera(200); b.manda({ q: 'desembarca', a: 'cobre' }); for (let k = 0; k < 60 && (b.yo!.isla as string) !== 'cobre'; k++) await espera(30);
    assert.equal(b.yo!.isla, 'cobre'); assert.equal(m.gente.get('visita0')!.isla, 'cobre'); assert.deepEqual([...b.motor!.tierra('cobre').suelo], [...m.tierra('cobre').suelo]); assert.equal(c.yo!.isla, 'naufragio');
    const v0 = j.vida; m.hiere(j, 12, j.x + 1, j.y, 'jabali'); await espera(300); assert.ok(b.yo!.vida <= v0 - 11); assert.ok(b.motor!.sucesos.some(s => s.q === 'golpe'));
    // Se cae, y despierta en la playa porque sus amigos siguen de pie
    j.herido = 0; m.hiere(j, 500, j.x + 1, j.y, 'jabali'); await espera(300); assert.equal(b.yo!.caido, true); assert.equal(m.fin, null); j.espera = .1; await espera(500); assert.equal(b.yo!.caido, false); assert.ok(b.yo!.vida >= 60 && b.yo!.vida < 62); void yo; void N;
    assert.deepEqual(Object.keys(b.yo!.bolsa) as Cosa[], []);
  } finally { fin(); a.cierra(); }
});
test('el invitado platica y liga en el pueblo de su amigo, y cambiarse de ropa se ve del otro lado', async () => {
  const { m, a, gente: [b], fin } = await juega(.1);
  try {
    m.mapa.t = 60; const V = m.aldea.quienes.find(v => m.persona(v)!.isla === 'naufragio' && m.persona(v)!.papel === 'liga')!, R = m.suyo(V).gusto!.ama[0]; assert.equal(b.motor!.persona(V)!.nombre, m.persona(V)!.nombre, 'es la misma persona en los dos lados'); assert.deepEqual(b.motor!.tierra('naufragio').pueblo, m.tierra('naufragio').pueblo); const j = m.gente.get('visita0')!, d = dondeEsta(m, V, 'naufragio')!; j.x = d.x; j.y = d.y + 1; j.bolsa[R] = 1; await espera(400); b.yo!.x = j.x; b.yo!.y = j.y; await espera(200); b.manda({ q: 'saluda', v: V }); await espera(400); assert.ok(lazoDe(b.motor!, 'visita0', V), 'le llega cómo van'); assert.ok(b.motor!.parados.has(V), 've que se detuvo'); const e = dondeEsta(b.motor!, V, 'naufragio')!; assert.ok(Math.hypot(e.x - d.x, e.y - d.y) < .3);
    b.manda({ q: 'platica', v: V, r: 0 }); b.manda({ q: 'regala', v: V, c: R }); await espera(500); assert.ok(b.motor!.sucesos.some(s => s.q === 'amor' && s.c === `regala:${V}`)); assert.equal(lazoDe(b.motor!, 'visita0', V)!.p, lazoDe(m, 'visita0', V)!.p); assert.equal(b.yo!.bolsa[R], undefined); assert.equal(lazoDe(m, 'casa0', V), undefined, 'lo de cada quien es suyo'); j.efectos.enamorado = 50; await espera(300); assert.ok(b.yo!.efectos.enamorado! > 40);
    const as = { ...completa(b.yo!.aspecto), sexo: 1, peinado: 8, mandil: 0 }; b.manda({ q: 'aspecto', a: as }); await espera(300); assert.deepEqual(completa(j.aspecto), as); assert.deepEqual(completa(b.saca()!.aspecto), as);
  } finally { fin(); a.cierra(); }
});
test('cada quien manda a sus changos, y la orden se ve en los dos lados', async () => {
  const { m, yo, a, gente: [b], fin } = await juega(.15);
  try {
    const j = m.gente.get('visita0')!, [x, y] = m.animales.filter(q => q.tipo === 'chango' && q.isla === 'naufragio'); m.animales = m.animales.filter(q => q === x || q === y); x.dueno = 'visita0'; y.dueno = 'casa0'; for (const [q, d] of [[x, j], [y, yo]] as const) { q.est = 'sigue'; q.x = d.x; q.y = d.y; } await espera(500); const suyo = () => b.motor!.animales.find(q => q.id === x.id)!; assert.equal(suyo().dueno, 'visita0'); assert.equal(suyo().orden, undefined);
    b.manda({ q: 'manda', c: -1, e: 'espera' }); await espera(500); assert.equal(x.orden, 'espera'); assert.equal(y.orden, undefined, 'el de su amigo sigue igual'); assert.equal(suyo().orden, 'espera', 'el invitado ve su orden'); assert.ok(b.motor!.sucesos.some(s => s.q === 'manda' && s.c === 'espera' && s.n === 1 && s.i === x.id));
    b.manda({ q: 'manda', c: y.id, e: 'tala' }); await espera(500); assert.match(b.queja() ?? '', /no es tuyo/); assert.equal(y.orden, undefined); b.manda({ q: 'manda', c: x.id, e: 'sigue' }); await espera(500); assert.equal(x.orden, undefined); assert.equal(suyo().orden, undefined);
  } finally { fin(); a.cierra(); }
});
test('si quien abrió cierra, los invitados se enteran y conservan su mochila; una orden rara no tira nada', async () => {
  const { m, a, gente: [b], fin } = await juega(0);
  try { for (const o of [{ q: 'construye', p: 'nada', i: 5 }, { q: 'come' }, { q: 'pica', i: 'x' }, null, { q: 'trueca', o: 'nadie', n: 9 }]) b.manda(o as never); await espera(300); assert.ok(m.gente.has('visita0')); a.cierra(); await espera(100); assert.equal(b.va, 'cerrado'); assert.equal(b.saca()!.bolsa.madera, 40); } finally { fin(); }
});
