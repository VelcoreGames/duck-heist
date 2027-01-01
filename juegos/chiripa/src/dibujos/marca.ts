/** La marca: los signos ¡ y !, que son las dos íes de "¡Qué chiripa!". Van sobre amarillo, con aire alrededor. */
export const AMARILLO = '#f2b632';
const TINTA = '#12302b', PUNTO = '#b43c26';
export const ABRE = `<circle cx="31" cy="21" r="10" fill="${PUNTO}"/><path fill="${TINTA}" d="M24 37h14l4 49H20z"/>`;
export const CIERRA = `<path fill="${TINTA}" d="M58 14h22l-4 49H62z"/><circle cx="69" cy="79" r="10" fill="${PUNTO}"/>`;
export const MARCA = `<g transform="rotate(7 50 50)">${ABRE}${CIERRA}</g>`;
