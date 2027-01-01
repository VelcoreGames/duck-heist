/** La marca: un piso de cuatro mosaicos con un trébol de la suerte, una hoja en cada uno. No lleva letras. */
const HOJA = 'M0 0C-5-9-18.500-13-18.500-25.500-18.500-34-12.500-38.500-7-38.500-3-38.500-.5-36 0-32.500.5-36 3-38.500 7-38.500 12.500-38.500 18.500-34 18.500-25.500 18.500-13 5-9 0 0Z';
const MOSAICOS: [number, number, string, number][] = [[4, 4, '#146350', -45], [52, 4, '#f2b632', 45], [4, 52, '#ef94ac', -135], [52, 52, '#2b3f94', 135]];
export const MARCA = MOSAICOS.map(([x, y, c, g]) => `<path fill="${c}" d="M${x} ${y}h44v44H${x}z"/><path fill="#fffdf3" d="${HOJA}" transform="translate(${x < 50 ? 46 : 54} ${y < 50 ? 46 : 54}) rotate(${g})"/>`).join('');
