// Cómo construye la gente en cada clima: de qué son los muros, de qué color los techos, las cobijas y los tapetes.
import type { Bioma } from '../motor/biomas.ts';
import { AZULEJO, PIZARRA } from './cosas.ts';
import { hex, R, type Color, type Rampa } from './lienzo.ts';

const r = (...q: string[]): Rampa => q.map(x => hex(x)), PAJA = r('#4a3a1e', '#6f5a2e', '#987d43', '#bb9f5c', '#d9c384'), ANIL = r('#1b2230', '#2b3548', '#415066', '#5f7086', '#8b9bad'), NEVADO = r('#6f8397', '#a3b6c6', '#cfdbe4', '#e8eff3', '#fbfdfe'), TEJAMANIL = r('#2e1e17', '#4a3225', '#684936', '#87634a', '#a98563'), MUSGOSO = r('#20261a', '#333c27', '#4c5638', '#69734d', '#8c9469'), ARENOSO = r('#5f3a28', '#8a573a', '#b07a52', '#cd9c70', '#e4bf94');
/** `muro`: 1 repello con tabique, 2 sillares, 3 adobe. */
export interface Estilo { muro: number; techo: readonly Rampa[]; cobija: readonly Rampa[]; tapete: readonly Rampa[] }
export const PUEBLO: Record<Bioma, Estilo> = {
  bosque: { muro: 1, techo: [R.teja, AZULEJO], cobija: [R.verdeagua, R.rojo, R.azul], tapete: [R.azul, R.rojo] }, tropical: { muro: 1, techo: [PAJA, PAJA, AZULEJO], cobija: [R.verdeagua, R.trigo, R.rojo], tapete: [R.verdeagua, R.rojo] },
  sabana: { muro: 3, techo: [R.teja, R.teja], cobija: [R.rojo, R.morado, R.trigo], tapete: [R.rojo, R.verdeagua] }, sierra: { muro: 2, techo: [PIZARRA, PIZARRA, R.teja], cobija: [R.morado, R.hoja, R.baya], tapete: [R.morado, R.hoja] },
  sakura: { muro: 1, techo: [ANIL, ANIL, TEJAMANIL], cobija: [R.baya, R.azul, R.hueso], tapete: [R.baya, R.azul] }, otono: { muro: 1, techo: [TEJAMANIL, R.teja], cobija: [R.rojo, R.trigo, R.hoja], tapete: [R.rojo, R.trigo] },
  desierto: { muro: 3, techo: [ARENOSO, ARENOSO, AZULEJO], cobija: [R.azul, R.rojo, R.trigo], tapete: [R.rojo, R.azul] }, pantano: { muro: 2, techo: [MUSGOSO, TEJAMANIL], cobija: [R.hoja, R.morado, R.trigo], tapete: [R.hoja, R.morado] },
  nevado: { muro: 2, techo: [NEVADO], cobija: [R.rojo, R.azul, R.morado], tapete: [R.rojo, R.azul] }, volcan: { muro: 2, techo: [PIZARRA, R.teja], cobija: [R.rojo, R.morado, R.trigo], tapete: [R.rojo, R.morado] },
  ceniza: { muro: 2, techo: [PIZARRA], cobija: [R.morado], tapete: [R.morado] }, mar: { muro: 1, techo: [R.teja], cobija: [R.azul], tapete: [R.azul] },
};
/** El techo en dos tonos, para el mapa. */
export const techoPlano = (b: Bioma): [Color, Color] => { const t = PUEBLO[b].techo[0]; return [t[3], t[1]]; };
