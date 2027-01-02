/**
 * Arma velcoregames.com a partir de sitio/: el inicio, el catálogo y la página de cada juego de sitio/juegos.mjs.
 *
 *   node scripts/sitio.mjs <carpeta> [cuántos juegos simular]
 *
 * scripts/build-routes.mjs lo llama al compilar. Con un número agrega juegos de mentira, para ver cómo se
 * acomoda la página cuando haya muchos; eso nunca se publica.
 */
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';
import { JUEGOS, TIPOS } from '../sitio/juegos.mjs';
import { GRUPOS } from '../sitio/modos-zafo.mjs';
import * as P from '../sitio/piezas.mjs';

const SITIO = resolve(fileURLToPath(import.meta.url), '../../sitio'), lee = f => readFile(join(SITIO, f), 'utf8');

/** Lo que cada página trae además de lo común. Un juego nuevo solo necesita entrar aquí si usa piezas de otro. */
const EXTRAS = { 'duck-heist': { codigo: ['pixel', 'atraco', 'duck-heist', 'pie'], persecucion: true }, migajas: { obrero: 'migajas-mar', obrero2: 'migajas-gente' } };
/** Partes que antes vivían en el inicio: quien llegue con ese enlace va a donde están hoy. */
const ANTES = {
  'duck-heist': ['atraco', 'edificio', 'fuga', 'tren', 'banda', 'armas', 'alerta', 'controles', 'se-busca'],
  zafo: ['me-debes-una'],
};

const ARRANCA = `try{var d=document.documentElement,m=localStorage.getItem('velcore-mode');if(m==='light'||m==='dark')d.setAttribute('data-mode',m);if(localStorage.getItem('velcore-lang')==='en'){d.setAttribute('data-lang','en');d.lang='en'}
if(/Android|iPhone|iPad/.test(navigator.userAgent)||matchMedia('(pointer: coarse)').matches&&!matchMedia('(any-pointer: fine)').matches)d.classList.add('dedo');
var u=navigator.userAgent;if(/Android/i.test(u))d.classList.add('android');else if(/iPhone|iPad|iPod/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1)d.classList.add('dedo','iphone')}catch(e){}`;

/** Juegos de mentira para probar la página con muchos. */
function simula(cuantos) {
  const t = Object.keys(TIPOS), nombres = ['Órbita', 'Lodo', 'Faro Seis', 'Mercado Negro', 'Tropel', 'Vía Libre', 'Casa Abierta', 'Marea Alta', 'Brujas S.A.', 'Kilómetro Cero', 'Panal', 'Último Tren'], fondos = [['#0d7a5f', '#ffd45e', '#10231c'], ['#a01a55', '#ffb3d1', '#2a0a18'], ['#1d4f91', '#8fd0ff', '#0a1b33'], ['#8a4a00', '#ffe8b0', '#2a1600'], ['#4b2a8f', '#d3ea4b', '#170c2e'], ['#c2501c', '#fff0c9', '#2b0f04']];
  return Array.from({ length: Math.max(0, cuantos - JUEGOS.length) }, (_, i) => {
    const [muro, acento, letra] = fondos[i % 6], nombre = `${nombres[i % 12]}${i > 11 ? ` ${Math.floor(i / 12) + 1}` : ''}`;
    return { id: `prueba-${i}`, nombre, completo: nombre, tipo: t[(i * 7 + (i >> 2)) % t.length], lema: ['Un juego de mentira para probar la página.', 'A made-up game to test the page.'], descripcion: ['Juego de mentira.', 'Made-up game.'], personas: i % 3 ? [1, 1] : [2, 6], jugar: `/juegos/prueba-${i}/`, control: i % 2 > 0, sinInternet: i % 4 > 0, ingles: i % 5 === 0, colores: { muro, acento, letra }, imagen: '/media/og-velcoregames-v13.jpg', generos: [], desde: '2026-01-01',
      cartel: `<svg viewBox="0 0 30 37" width="300" height="370" style="width:100%;height:100%"><circle cx="${8 + i % 5 * 4}" cy="${12 + i % 7 * 2}" r="${5 + i % 4 * 2}" fill="${acento}"/><path d="M0 ${24 + i % 6}L30 ${20 + i % 9}V37H0z" fill="${letra}"/></svg>`, novedades: [], preguntas: [] };
  });
}

/** El menú de un juego: sus secciones y, si tiene novedades, sus actualizaciones. Van antes de las preguntas, como en la página. */
function menuDe(j) {
  const s = (j.secciones || []).map(([a, es, en]) => [`#${a}`, es, en]);
  if (j.novedades?.length) { const i = s.findIndex(([a]) => a === '#preguntas'); s.splice(i < 0 ? s.length : i, 0, ['#novedades', 'Actualizaciones', 'Updates']); }
  return [['/juegos/', 'Juegos', 'Games'], ...s];
}

/** `adelanta`: archivos que la página de un juego baja con calma. `entero`: el código sin apretar, para las pruebas. */
export async function armaSitio(salida, { simular = 0, adelanta = {}, entero = false } = {}) {
  const todos = [...JUEGOS, ...simula(simular)], ids = todos.map(j => j.id);
  if (new Set(ids).size !== ids.length) throw new Error('Hay dos juegos con el mismo id en sitio/juegos.mjs');
  await mkdir(join(salida, 'media'), { recursive: true });
  await cp(join(SITIO, 'media'), join(salida, 'media'), { recursive: true, force: true });
  for (const f of ['404.html', 'robots.txt']) await cp(join(SITIO, f), join(salida, f));

  // La cuenta, para los juegos: siempre en la misma dirección.
  await writeFile(join(salida, 'cuenta.js'), (await transform(`${await lee('codigo/cuenta-velcore.js')}\nglobalThis.VelcoreCuenta = VelcoreCuenta;`, { minify: !entero, target: 'es2022', charset: 'utf8' })).code);

  const hechos = {};
  /** Junta archivos de sitio/codigo en uno solo y lo guarda con la huella de su contenido, para que el navegador lo recuerde un año. */
  const codigo = async (nombre, archivos) => hechos[nombre] ??= (async () => {
    const { code } = await transform((await Promise.all(archivos.map(a => lee(`codigo/${a}.js`)))).join('\n'), { minify: !entero, target: 'es2022', charset: 'utf8' });
    const f = `${nombre}-${createHash('sha256').update(code).digest('base64url').slice(0, 8)}.js`;
    await writeFile(join(salida, 'media', f), code); return `/media/${f}`;
  })();
  /** Un obrero: corre en otro hilo, trae adentro lo que use del juego y la página lo baja solo si lo necesita. */
  const obrero = async nombre => { const { outputFiles: [{ contents }] } = await build({ entryPoints: [join(SITIO, `codigo/${nombre}.js`)], bundle: true, minify: !entero, format: 'iife', target: 'es2022', charset: 'utf8', write: false, logLevel: 'error' }), f = `${nombre}-${createHash('sha256').update(contents).digest('base64url').slice(0, 8)}.js`; await writeFile(join(salida, 'media', f), contents); return `/media/${f}`; };
  /** Cada archivo se revisa solo: una llave de menos en uno descompone todo lo que va después. */
  const hojas = {}, hoja = a => hojas[a] ??= lee(`estilo/${a}.css`).then(async t => { const { code, warnings } = await transform(t, { loader: 'css', minify: true, target: 'es2022', charset: 'utf8' }); if (warnings.length) throw new Error(`sitio/estilo/${a}.css:${warnings[0].location?.line} ${warnings[0].text}`); return code.trim(); });
  const estilo = async archivos => (await Promise.all(archivos.map(hoja))).join('\n');
  const dibujos = await lee('paginas/dibujos.html');

  async function pagina({ ruta, titulo, descripcion, imagen, ld, plantilla, piezas = {}, css, masCss, js, nombre, nav, juego, persecucion, aviso, cabeza = '', antes, oculta }) {
    const html = P.texto((await lee(`paginas/${plantilla}.html`)).replace(/\{\{([\w-]+)\}\}/g, (_, k) => { if (!(k in piezas)) throw new Error(`paginas/${plantilla}.html pide {{${k}}} y no existe`); return piezas[k]; }));
    const css1 = await estilo([...css, 'cuenta', 'pie']) + (masCss || ''), scripts = [await codigo('velcore', ['base', 'escena', 'comun', 'cuenta-velcore', 'cuenta']), ...(js.length ? [await codigo(nombre, js)] : [])], url = P.CASA + ruta;
    const doc = `<!DOCTYPE html>
<html lang="es" data-mode="dark" data-lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title data-di="${P.esc(titulo.join('|'))}">${P.esc(titulo[0])}</title>
<meta name="description" content="${P.esc(descripcion)}">
<link rel="canonical" href="${url}">
${oculta ? '<meta name="robots" content="noindex">\n<meta name="referrer" content="no-referrer">\n' : ''}<meta name="theme-color" content="#2a2450">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_MX">
<meta property="og:site_name" content="Velcore Games">
<meta property="og:title" content="${P.esc(titulo[0])}">
<meta property="og:description" content="${P.esc(descripcion)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${P.entera(imagen)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${juego?.icono ? `<link rel="icon" type="image/svg+xml" href="${juego.icono}">` : '<link rel="icon" type="image/png" href="/media/favicon.png">'}
<link rel="apple-touch-icon" href="/media/favicon.png">
<script>${antes ? `var a=${JSON.stringify(antes)}[location.hash.slice(1)];if(a)location.replace(a);\n` : ''}${ARRANCA}</script>
<link rel="preload" as="font" type="font/woff2" href="/media/fuentes/sora-latin-800-normal.woff2" crossorigin>
${cabeza}${scripts.map(s => `<script defer src="${s}"></script>`).join('\n')}
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>
<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/juegos/*\\\\?*"}}]},"eagerness":"moderate"}]}</script>
<style>${css1}</style>
</head>
<body>
<a class="saltar" href="#contenido">${P.di('Saltar al contenido', 'Skip to content')}</a>
${dibujos.trim()}
${P.barra(nav, juego)}
<main id="contenido">
${html.trim()}
</main>
${P.pie(todos, { persecucion })}
${juego ? `<div class="fijo" id="fijo">${P.jugar(juego, '', [`Jugar ${juego.nombre}`, `Play ${juego.nombre}`])}</div>` : ''}${aviso ? (await lee('paginas/aviso.html')).trim() : ''}
</body>
</html>
`;
    const falta = doc.match(/\{\{[\w-]+\}\}|\[\[|\]\]/); if (falta) throw new Error(`${ruta}: quedó sin resolver ${falta[0]}`);
    await mkdir(join(salida, ruta), { recursive: true }); await writeFile(join(salida, ruta, 'index.html'), doc);
    return ruta;
  }

  const nombres = JUEGOS.map(j => j.nombre), y = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`;
  const rutas = [];
  rutas.push(await pagina({
    ruta: '/', plantilla: 'inicio', nombre: 'inicio', titulo: ['Velcore Games | Juegos que abren con un clic', 'Velcore Games | Games that open with one click'],
    descripcion: `Velcore Games hace juegos que abren directo en el navegador, gratis y sin descargar nada: ${y(nombres.slice(0, 5))}.`, imagen: '/media/og-velcoregames-v13.jpg',
    ld: [P.ORG, { '@type': 'WebSite', '@id': `${P.CASA}/#sitio`, name: 'Velcore Games', url: `${P.CASA}/`, inLanguage: ['es-MX', 'en'], publisher: { '@id': `${P.CASA}/#org` } }, { '@type': 'ItemList', name: 'Juegos', itemListElement: todos.map((j, i) => ({ '@type': 'ListItem', position: i + 1, name: j.nombre, url: P.CASA + P.pagina(j) })) }],
    piezas: { escenario: P.escenario(todos), pared: P.pared(todos), reciente: P.reciente(todos) }, css: ['base', 'carteles', 'inicio', 'estudio', 'aviso'], masCss: `\n${P.luces(todos)}`, js: ['pixel', 'inicio', 'pie'],
    nav: [['/juegos/', 'Juegos', 'Games'], ['#nuevo', 'Lo nuevo', 'What’s new'], ['#estudio', 'Estudio', 'Studio'], ['#contacto', 'Contacto', 'Contact']], persecucion: true, aviso: true,
    antes: Object.fromEntries(JUEGOS.flatMap(j => [[j.id, P.pagina(j)], ...(ANTES[j.id] || []).map(a => [a, a === 'me-debes-una' ? P.pagina(j) : `${P.pagina(j)}#${a}`])])),
  }));

  rutas.push(await pagina({
    ruta: '/juegos/', plantilla: 'juegos', nombre: 'catalogo', titulo: ['Todos los juegos | Velcore Games', 'All games | Velcore Games'],
    descripcion: `Los ${todos.length} juegos de Velcore Games: busca por nombre o por tipo, y encuentra los que se juegan con amigos, con control o sin internet.`, imagen: '/media/og-velcoregames-v13.jpg',
    ld: [P.ORG, { '@type': 'CollectionPage', name: 'Todos los juegos', url: `${P.CASA}/juegos/`, isPartOf: { '@id': `${P.CASA}/#sitio` } }, P.migas([['Velcore Games', '/'], ['Juegos', '/juegos/']])],
    piezas: { filtros: P.filtros(todos), total: P.di(`${todos.length} juegos`, `${todos.length} games`), muchos: todos.length > P.CABEN ? 'muchos' : `de-${todos.length}`, lista: todos.map(j => P.cartel(j, { dice: 'catalogo' })).join('\n') },
    css: ['base', 'carteles', 'catalogo'], masCss: `\n${P.luces(todos)}`, js: ['catalogo'], nav: [['/', 'Inicio', 'Home'], ['/#nuevo', 'Lo nuevo', 'What’s new'], ['/#estudio', 'Estudio', 'Studio'], ['/#contacto', 'Contacto', 'Contact']],
  }));

  const nav = [['/', 'Inicio', 'Home'], ['/juegos/', 'Juegos', 'Games'], ['/#contacto', 'Contacto', 'Contact']];
  rutas.push(await pagina({
    ruta: '/privacidad/', plantilla: 'privacidad', nombre: 'privacidad', titulo: ['Aviso de Privacidad | Velcore Games', 'Privacy Notice | Velcore Games'], descripcion: 'Qué datos guardan los juegos de Velcore Games, para qué se usan y cómo pedir que se borren.', imagen: '/media/og-velcoregames-v13.jpg',
    ld: [P.ORG, P.migas([['Velcore Games', '/'], ['Aviso de Privacidad', '/privacidad/']])], piezas: { texto: (await lee('paginas/aviso.html')).match(/<div class="aviso-body">[\s\S]*?\n  <\/div>/)[0] }, css: ['base', 'aviso'], js: [], nav,
  }));
  // La puerta de la cuenta. No sale en los buscadores ni en el mapa del sitio.
  await pagina({
    ruta: '/entrar/', plantilla: 'entrar', nombre: 'entrar', titulo: ['Tu cuenta | Velcore Games', 'Your account | Velcore Games'], descripcion: 'Entra con Google y guarda tus partidas de Velcore Games.', imagen: '/media/og-velcoregames-v13.jpg',
    ld: [P.ORG], css: ['base'], js: ['entrar'], nav, oculta: true,
  });

  for (const j of todos) {
    const propia = j.pagina && existsSync(join(SITIO, `paginas/${j.id}.html`)), mio = (c, e) => existsSync(join(SITIO, `${c}/${j.id}.${e}`)) ? [j.id] : [], extra = EXTRAS[j.id] || {}, { muro, acento, letra } = j.colores;
    if (j.pagina && !propia) throw new Error(`Falta sitio/paginas/${j.id}.html`);
    rutas.push(await pagina({
      ruta: P.pagina(j), plantilla: propia ? j.id : 'juego', nombre: j.id, titulo: [`${j.completo} | Velcore Games`, `${j.completo} | Velcore Games`], descripcion: j.descripcion[0], imagen: j.imagen,
      ld: [P.ORG, P.fichaLd(j), P.migas([['Velcore Games', '/'], ['Juegos', '/juegos/'], [j.nombre, P.pagina(j)]])], juego: j, persecucion: extra.persecucion,
      piezas: { id: j.id, nombre: j.nombre, lema: P.di(...j.lema), descripcion: P.di(...j.descripcion), arte: j.cartel, logo: j.logo || '', colores: `--c:${muro};--a:${acento};--l:${letra}`, jugar: P.jugar(j), instalar: P.instalar(j), aqui: P.aqui(j), datos: P.datos(j), video: j.video ? P.video(j) : '', videogrande: j.video ? `<section class="tramo"><div class="caja">${P.video(j)}</div></section>` : '', fotos: P.fotos(j), controles: P.controles(j), novedades: P.novedades(j), otros: P.otros(j, todos), conqr: P.conQr(j), qrinstalar: j.instalar ? P.conQr(j, ['Apunta la cámara de tu celular para instalarlo.', 'Point your phone’s camera at it to install the game.'], j.instalar) : '', modos: j.id === 'zafo' ? P.modos(GRUPOS) : '', obrero: extra.obrero ? await obrero(extra.obrero) : '', obrero2: extra.obrero2 ? await obrero(extra.obrero2) : '' },
      css: ['base', 'carteles', 'juego', ...mio('estilo', 'css')], js: extra.codigo || mio('codigo', 'js'), nav: menuDe(j),
      cabeza: (adelanta[j.id] || []).map(a => `<link rel="prefetch" href="${a}"${a.endsWith('.js') ? ' as="script" crossorigin' : ' as="style"'}>\n`).join(''),
    }));
  }

  const propias = JUEGOS.flatMap(j => [j.jugar, j.jugarCel]).filter(u => u?.startsWith('/'));
  await writeFile(join(salida, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...rutas, ...propias].map(r => `  <url><loc>${P.CASA}${r}</loc></url>`).join('\n')}\n</urlset>\n`);
  return rutas;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , salida, simular] = process.argv; if (!salida) throw new Error('Falta la carpeta de salida');
  console.log((await armaSitio(resolve(salida), { simular: +simular || 0 })).join('\n'));
}
