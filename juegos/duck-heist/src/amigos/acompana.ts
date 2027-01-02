// Une a tus amigos y sus marcas con el juego de quien juega solo: qué les dice de ti y dónde sale lo que llega.
import { miAspecto } from '../banda/banda';
import { playQuack } from '../game/audio';
import type { GameEngine } from '../game/types';
import type { Acciones } from '../menus/acciones';
import { enCasa, pantallaDe } from '../menus/estado';
import { marcas } from '../marcas/marcas';
import { amigos, type Oye } from './amigos';

/** A Puros jefes se le llama atraco: las versiones de antes no conocen el modo. */
const EN = { heist: 'atraco', endless: 'sinfin', daily: 'diario' } as const;

export function acompana(e: GameEngine, a: Acciones): () => void {
  const marcasFuera = marcas.prende(e, { pantalla: () => pantallaDe(e), casa: () => enCasa(e, a.desdePausa()) }), amigosFuera = amigos.prende(() => { const casa = enCasa(e, a.desdePausa()); return { haciendo: casa ? 'guarida' : e.endless.jefes && e.gameMode === 'endless' ? 'atraco' : EN[e.gameMode], aspecto: miAspecto(e), cada: casa ? 8 : 20 }; }, avisos(a, () => pantallaDe(e)));
  return () => { marcasFuera(); amigosFuera(); };
}
/** La invitación sale donde estés: en la guarida y en Con amigos ya hay una tarjeta, en otro menú va un aviso y a media partida un letrero. */
export function avisos(a: Acciones, pantalla: () => string | null): Oye {
  return {
    invita(i) { const p = pantalla(); if (!p) { amigos.avisa(i.u); return; } playQuack(); if (p !== 'guarida' && p !== 'amigos') a.avisar(`${i.u} te invita a su sala. Contéstale en Con amigos.`, 5000); },
    no(u) { if (pantalla()) a.avisar(`${u} ahora no puede.`, 3600, 'no'); },
    pide(u) { const p = pantalla(); if (p && p !== 'amigos') a.avisar(`${u} quiere agregarte. Contéstale en Con amigos.`, 4000); },
    amigos(u) { if (pantalla()) a.avisar(`${u} te aceptó. Ya son amigos.`, 4000); },
  };
}
