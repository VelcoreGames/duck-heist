// El código de una sala: cinco letras y números que no se confunden al dictarlos. Es la misma regla que la base de datos.
const LETRAS = 'ACDEFGHJKMNPQRTUVWXY34679', LARGO = 5;
export const nuevoCodigo = () => Array.from(crypto.getRandomValues(new Uint32Array(LARGO)), n => LETRAS[n % LETRAS.length]).join('');
/** Lo que escribió la persona, como código. Vacío si no lo es. */
export const limpiaCodigo = (t: string) => { const c = t.toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === LARGO && [...c].every(l => LETRAS.includes(l)) ? c : ''; };
