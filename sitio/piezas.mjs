/**
 * Las piezas con las que se arman las páginas (las junta scripts/sitio.mjs). Cada una recibe la ficha de un juego
 * de sitio/juegos.mjs y regresa HTML. En las páginas se piden con {{nombre}}; los textos van [[español||english]].
 */
import qrcode from 'qrcode-generator';
import { ESCENAS } from './escenas.mjs';
import { TIPOS } from './juegos.mjs';

export const CASA = 'https://velcoregames.com';
const MESES = [['ene', 'Jan'], ['feb', 'Feb'], ['mar', 'Mar'], ['abr', 'Apr'], ['may', 'May'], ['jun', 'Jun'], ['jul', 'Jul'], ['ago', 'Aug'], ['sep', 'Sep'], ['oct', 'Oct'], ['nov', 'Nov'], ['dic', 'Dec']];

/** Un texto en los dos idiomas; el que no toca se esconde con CSS. */
export const di = (es, en = es) => (es === en ? es : `<span lang="es">${es}</span><span lang="en">${en}</span>`);
const par = t => (Array.isArray(t) ? di(...t) : t);
export const texto = html => html.replace(/\[\[([\s\S]*?)\|\|([\s\S]*?)\]\]/g, (_, es, en) => di(es, en));
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const attr = ([es, en]) => esc(`${es}|${en}`);
export const entera = u => (u.startsWith('/') ? CASA + u : u);
export const pagina = j => `/juegos/${j.id}/`;

export const cuantos = ([a, b], corto) => (a === b ? [`${a} ${corto ? '' : 'persona'}`.trim(), `${a} ${corto ? '' : 'player'}`.trim()] : corto ? [`${a} a ${b}`, `${a} to ${b}`] : [`${a} a ${b} personas`, `${a} to ${b} players`]);
export const fecha = f => { const [a, m, d] = f.split('-').map(Number); return `<time datetime="${f}">${di(`${d} ${MESES[m - 1][0]} ${a}`, `${MESES[m - 1][1]} ${d}, ${a}`)}</time>`; };
export const ic = (n, mas = '') => `<svg class="ic ${n === 'play' ? 'ic-play' : ''} ${mas}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

/** A dónde manda "Jugar". `data-cel` es la versión de celular, si el juego tiene otra: la cambia base.js. */
const aJugar = j => `href="${j.jugar}"${j.jugarCel ? ` data-cel="${j.jugarCel}"` : ''}`;
export const jugar = (j, clase = '', dice = ['Jugar ahora', 'Play now']) => `<a class="btn ${clase}" ${aJugar(j)}>${ic('play')}${par(dice)}</a>`;
const aBajar = j => (j.apk ? `href="${j.apk.url}" download` : `href="${j.instalar}"`);
/** En Android, la app; en iPhone, los pasos para ponerlo en el inicio. En la computadora no sale. */
export const instalar = (j, clase = '') => (j.instalar ? `${j.app ? `<a class="btn baja-app solo-android ${clase}" ${aBajar(j)}>${ic('baja')}<span>${di('Descargar la app', 'Get the app')}<small>${di(...['Para Android, versión', 'For Android, version'].map(t => `${t} ${j.app}${j.apk ? `, ${j.apk.pesa}` : ''}`))}</small></span></a>` : ''}<a class="btn dos solo-iphone ${clase}" href="${j.instalar}">${di('Agregar a mi inicio', 'Add to home screen')}</a>` : '');
const pasos = j => `<ol class="pasos-app solo-android">${[j.apk ? ['Descarga la app', 'Download the app'] : ['Toca el botón y elige descargar', 'Tap the button and choose download'], ['Abre el archivo que bajó', 'Open the downloaded file'], ['Toca Instalar', 'Tap Install']].map(p => `<li>${di(...p)}</li>`).join('')}</ol>`;
/** Lo primero que se ve de un juego: qué hacer en el aparato que se tiene en la mano. Sale de la clase que pone la página al abrir: nada, `android` o `iphone`. */
export const aqui = j => `<div class="aqui">
${j.soloCel ? '' : `<p class="aqui-donde solo-pc">${ic('pc')}${di('Estás en una computadora', 'You’re on a computer')}</p>`}<p class="aqui-donde solo-android">${ic('cel')}${di('Estás en un Android', 'You’re on Android')}</p><p class="aqui-donde solo-iphone">${ic('cel')}${di('Estás en un iPhone o iPad', 'You’re on an iPhone or iPad')}</p>
<div class="acciones principal${j.soloCel ? ' solo-cel' : ''}">
${j.soloCel ? '' : jugar(j, 'solo-pc', ['Jugar en esta computadora', 'Play on this computer'])}${jugar(j, 'solo-otro', ['Jugar ahora', 'Play now'])}${instalar(j)}${j.app ? jugar(j, 'dos solo-android', ['Jugar sin descargar', 'Play without downloading']) : ''}
</div>
${j.app ? pasos(j) : ''}
${j.soloCel ? conQr(j, [`${j.nombre} se juega en el celular. Apunta la cámara a este código y se abre ahí.`, `${j.nombre} is played on your phone. Point its camera at this code to open it there.`]) : `<details class="llevar solo-pc"><summary>${di('También quiero jugarlo en mi celular', 'I want it on my phone too')}</summary>${conQr(j, ['Apunta la cámara de tu celular. En Android te ofrece descargar la app.', 'Point your phone’s camera at it. On Android it offers you the app.'], pagina(j))}</details>`}
</div>`;

/** La partida que se ve sobre el cartel en el catálogo: la misma del escenario. */
const partida = j => { const e = ESCENAS[j.id] || {}, v = e.video ? `inicio/${e.video}` : e.celes?.[1] || ''; return v && !v.includes('.') ? ` data-partida="/media/${v}"` : ''; };
/* ---------- El cartel: es la portada del juego en el inicio, en el catálogo y en "Otros juegos" ---------- */
export function cartel(j, { titulo = 'h2', dice = 'lema' } = {}) {
  const { muro, acento, letra } = j.colores, renglon = dice === 'lema' ? di(...j.lema) : `${di(...TIPOS[j.tipo])}, ${di(...cuantos(j.personas))}`;
  const busca = [j.nombre, j.completo, ...j.lema, ...j.descripcion, ...TIPOS[j.tipo], ...(j.generos || []), j.palabras || ''].join(' ');
  const datos = dice === 'catalogo' ? ` data-tipo="${j.tipo}" data-con="${[j.personas[0] === 1 && 'solo', j.personas[1] > 1 && 'amigos'].filter(Boolean).join(' ')}" data-extra="${[j.control && 'control', j.sinInternet && 'sininternet', j.app && 'app', j.ingles && 'ingles'].filter(Boolean).join(' ')}" data-busca="${esc(busca)}"${partida(j)}` : dice === 'tipo' ? partida(j) : '';
  return `<article class="cartel c-${j.id}" style="--c:${muro};--a:${acento};--l:${letra}"${datos}>
  <a class="ir" href="${pagina(j)}"><span class="arte" aria-hidden="true">${j.cartel}</span><${titulo} class="pie"><b>${j.nombre}</b><small>${renglon}</small></${titulo}></a>
  <a class="jugar" ${aJugar(j)} data-di="${attr([`Jugar ${j.nombre}`, `Play ${j.nombre}`])}">${ic('play')}${j.soloCel ? `<span class="solo-pc">${di('Jugar en el celular', 'Play on your phone')}</span><span class="solo-cel">${di('Jugar', 'Play')}</span>` : di('Jugar', 'Play')}</a>${j.app ? `
  <a class="bajar solo-android" ${aBajar(j)} data-di="${attr([`Descargar la app de ${j.nombre}`, `Get the ${j.nombre} app`])}">${ic('baja')}App</a>` : ''}
</article>`;
}

/* ---------- Lo que comparten las páginas de los juegos ---------- */
export function datos(j) {
  const l = [
    [['Personas', 'Players'], cuantos(j.personas, true)],
    [['Se juega en', 'Plays on'], j.soloCel ? ['Celular', 'Phone'] : ['PC y celular', 'PC and phone']],
    j.control && [['Con control', 'Gamepad'], ['Sí', 'Yes']],
    j.sinInternet && [['Sin internet', 'Offline'], j.jugarCel ? ['En el celular', 'On your phone'] : ['Sí', 'Yes']],
    j.app && (j.unaVersion ? [['Versión', 'Version'], j.soloCel ? [`${j.app} en navegador y app`, `${j.app} in browser and app`] : [`${j.app} en PC y Android`, `${j.app} on PC and Android`]] : [['App de Android', 'Android app'], [`Versión ${j.app}`, `Version ${j.app}`]]),
    [['Idioma', 'Language'], j.ingles ? ['Español e inglés', 'English and Spanish'] : ['Español', 'Spanish']],
    [['Precio', 'Price'], ['Gratis', 'Free']],
  ].filter(Boolean);
  // La versión lleva a lo que trae.
  const va = (k, v) => k[0] === 'Versión' && j.novedades?.length ? `<a href="#novedades">${v}</a>` : v;
  return `<dl class="datos">${l.map(([k, v]) => `<div><dt>${di(...k)}</dt><dd>${va(k, di(...v))}</dd></div>`).join('')}</dl>`;
}

export function video(j) {
  const { archivo, di: alt } = j.video;
  return `<div class="peli"><video muted loop playsinline preload="none" poster="/media/${archivo}.webp" width="1280" height="720" data-di="${attr(alt)}"><source data-src="/media/${archivo}.mp4" type="video/mp4"></video><button type="button" class="ver pausa" data-pausa aria-label="Reproducir video"><svg class="ic i-pausa" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="3.4"/></svg>${ic('play', 'i-sigue')}</button></div>`;
}

export function fotos(j) {
  if (!j.fotos?.length) return '';
  const [w, h] = j.medidaFotos || [1600, 900];
  return `<section class="tramo fotos" id="fotos" aria-labelledby="t-fotos"><div class="caja">
<h2 id="t-fotos">${di('Así se ve', 'What it looks like')}</h2>
<ul class="galeria${j.pixel ? ' en-pixel' : ''}">${j.fotos.map(([f, alt], i) => `<li><button type="button" data-foto="/media/fotos/${f}.webp" data-dice="${attr(alt)}"${i === 5 && j.fotos.length > 6 ? ` data-mas="${j.fotos.length - 6}"` : ''}><img src="/media/fotos/${f}-chica.webp"${i ? '' : ` srcset="/media/fotos/${f}-chica.webp 640w, /media/fotos/${f}.webp ${w}w" sizes="(max-width:760px) 84vw, 820px"`} width="${w}" height="${h}" loading="lazy" alt="${esc(alt[0])}" data-alt="${attr(alt)}"></button></li>`).join('')}</ul>
</div></section>`;
}

const TECLA = { ' ': ['Espacio', 'Space'], raton: ['Clic', 'Click'], derecho: ['Clic derecho', 'Right click'], rueda: ['Rueda', 'Wheel'], shift: 'Shift', tab: 'Tab', escape: 'Esc', arrowleft: '←', arrowright: '→' };
const tecla = k => `<kbd data-k="${esc(k)}">${TECLA[k] ? par(TECLA[k]) : k.toUpperCase()}</kbd>`;
const boton = b => `<kbd>${b.includes('|') ? di(...b.split('|')) : b}</kbd>`;
const lista = (l, pinta, de) => `<ul class="teclas" data-de="${de}">${l.map(([k, es, en]) => `<li><span class="t">${k.map(pinta).join('')}</span>${di(es, en)}</li>`).join('')}</ul>`;

/** El QR abre el juego en el celular. Solo sale en la computadora. */
export function qr(url) {
  const q = qrcode(0, 'M'); q.addData(entera(url)); q.make(); const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w - 1; }
  return `<svg class="qr-dibujo" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M-2-2h${n + 4}v${n + 4}h-${n + 4}z"/><path fill="#17122e" d="${d}"/></svg>`;
}
export const conQr = (j, dice = ['Apunta la cámara de tu celular y ábrelo ahí.', 'Point your phone’s camera at it to open the game there.'], url = j.jugarCel || j.jugar) => `<div class="qr">${qr(url)}<p>${di(...dice)}</p></div>`;

export function controles(j) {
  const m = j.controles; if (!m) return '';
  const [f, w, h, alt] = m.foto || [];
  return `<section class="tramo manejo" id="controles" aria-labelledby="t-controles"><div class="caja">
<h2 id="t-controles">${di('Cómo se maneja', 'How to play')}</h2>
<div class="manejo-dos">
<div class="con-teclas solo-pc">
<h3>${di('En la computadora', 'On your computer')}</h3>
${m.control ? `<div class="cual" role="group" data-di="Teclado o control|Keyboard or gamepad"><label><input type="radio" name="manejo" value="teclado" checked><span>${di('Teclado y mouse', 'Keyboard and mouse')}</span></label><label><input type="radio" name="manejo" value="control"><span>${di('Control', 'Gamepad')}</span></label></div>` : ''}
${lista(m.teclado, tecla, 'teclado')}${m.control ? lista(m.control, boton, 'control') : ''}
<p class="suave prueba">${di('Presiona una tecla y se enciende aquí.', 'Press a key and it lights up here.')}</p>
</div>
<div class="en-cel solo-cel">
<h3>${di('En el celular', 'On your phone')}</h3>
${f ? `<div class="celular"><img src="/media/${f}" width="${w}" height="${h}" loading="lazy" alt="${esc(alt[0])}" data-alt="${attr(alt)}"></div>` : ''}
<p class="suave">${di(...m.celular)}</p>
</div>
</div></div></section>`;
}

/** Cuántas actualizaciones se ven sin desplegar las demás. */
const A_LA_VISTA = 4;
/** El lugar de actualizaciones de cada juego: sale de `novedades` en su ficha, la más nueva primero. */
export function novedades(j) {
  const n = j.novedades || [], p = j.preguntas || []; if (!n.length && !p.length) return '';
  const lista = (l, abierta) => `<ol class="nuevo">${l.map(([f, t, d], i) => (abierta && !i ? `<li>${fecha(f)}<h3>${di(...t)}</h3><p>${di(...d)}</p></li>` : `<li><details><summary>${fecha(f)}<h3>${di(...t)}</h3></summary><p>${di(...d)}</p></details></li>`)).join('')}</ol>`;
  return `<section class="tramo saber"><div class="caja">
${n.length ? `<div id="novedades"><h2>${di('Actualizaciones', 'Updates')}</h2>${j.app && j.unaVersion ? `<p class="va-en">${j.soloCel ? di(`Hoy va en la versión ${j.app}, igual en el navegador y en la app de Android.`, `Now on version ${j.app}, the same in the browser and the Android app.`) : di(`Hoy va en la versión ${j.app}, en PC y Android.`, `Now on version ${j.app}, on PC and Android.`)}</p>` : ''}${lista(n.slice(0, A_LA_VISTA), true)}${n.length > A_LA_VISTA ? `<details class="antes"><summary>${di('Ver las anteriores', 'See earlier ones')}</summary>${lista(n.slice(A_LA_VISTA))}</details>` : ''}</div>` : ''}
${p.length ? `<div id="preguntas"><h2>${di('Preguntas', 'Questions')}</h2><div class="preguntas">${p.map(([q, r]) => `<details name="preguntas"><summary>${di(...q)}</summary><p>${di(...r)}</p></details>`).join('')}</div></div>` : ''}
</div></section>`;
}

/** Otros juegos: primero los del mismo tipo. */
export function otros(j, todos) {
  const l = todos.filter(o => o !== j).sort((a, b) => (b.tipo === j.tipo) - (a.tipo === j.tipo)).slice(0, 4);
  return `<section class="tramo otros" id="otros" aria-labelledby="t-otros"><div class="caja">
<div class="otros-cab"><h2 id="t-otros">${di('Otros juegos', 'More games')}</h2><a class="enlace" href="/juegos/">${di('Ver todos', 'See all')}</a></div>
<div class="carteles desliza de-${l.length}">${l.map(o => cartel(o, { titulo: 'h3', dice: 'tipo' })).join('\n')}</div>
<p class="avisa">${di(`¿Algo no funcionó en ${j.nombre}, o tienes una idea?`, `Did something break in ${j.nombre}, or do you have an idea?`)} <a class="enlace" target="_blank" rel="noopener" href="https://wa.me/5213347216023" data-wa="${attr([`Hola, jugué ${j.nombre} y quiero contarles algo:`, `Hi, I played ${j.nombre} and I’d like to tell you something:`])}">${di('Escríbenos por WhatsApp', 'Message us on WhatsApp')}</a>.</p>
</div></section>`;
}

/* ---------- El marco: cabeza, barra y pie ---------- */
const MARCA = '<a class="marca" href="/" aria-label="Velcore Games"><span class="logo"></span><span class="games">Games</span></a>';

export function barra(enlaces, j) {
  const l = enlaces.map(([h, es, en]) => `<a href="${h}">${di(es, en)}</a>`).join('\n      ');
  return `<header class="barra${j ? ' de-juego' : ''}" id="barra">
  <div class="caja">
    ${MARCA}
    <nav class="nav" aria-label="Principal">
      ${l}
    </nav>
    <div class="util">
      <div class="idioma" role="group" aria-label="Idioma / Language"><button type="button" data-setlang="es" aria-pressed="true">ES</button><button type="button" data-setlang="en" aria-pressed="false">EN</button></div>
      <button type="button" class="redondo" id="mode-btn" aria-label="Cambiar a modo claro">${ic('sun', 'i-sun')}${ic('moon', 'i-moon')}</button>
      <a class="btn chico hueso cuenta" data-cuenta href="/entrar/" hidden><span class="di">${di('Entrar', 'Sign in')}</span></a>
      ${j ? jugar(j, 'chico', ['Jugar', 'Play']) : ''}
      <button type="button" class="redondo" id="menu-btn" aria-expanded="false" aria-controls="menu" aria-label="Abrir menú">${ic('menu', 'i-menu')}${ic('close', 'i-close')}</button>
    </div>
  </div>
</header>
<nav class="menu" id="menu" aria-label="Menú" hidden>
  ${l}
  <a class="cuenta" data-cuenta href="/entrar/" hidden><span class="di">${di('Entrar', 'Sign in')}</span></a>
  ${j ? jugar(j, '', [`Jugar ${j.nombre}`, `Play ${j.nombre}`]) : ''}
</nav>`;
}

export function pie(todos, { persecucion } = {}) {
  const l = todos.slice(0, 8);
  return `${persecucion ? '<div class="persecucion" aria-hidden="true"><canvas id="c-fuga"></canvas></div>' : ''}
<footer class="pie-sitio" id="footer">
  <div class="caja">
    <div class="fila">
      ${MARCA}
      <nav class="pie-links" aria-label="Pie de página">
        ${l.map(j => `<a href="${pagina(j)}">${j.nombre}</a>`).join('\n        ')}
        <a href="/juegos/">${di('Todos los juegos', 'All games')}</a>
      </nav>
    </div>
    <div class="fila fin">
      <span>© <span id="year">${new Date().getFullYear()}</span> Velcore Games</span>
      <span class="pie-links"><a href="/#contacto">${di('Contacto', 'Contact')}</a><a href="/privacidad/">${di('Aviso de Privacidad', 'Privacy Notice')}</a><a href="https://velcore.com.mx/" target="_blank" rel="noopener">velcore.com.mx</a></span>
    </div>
  </div>
</footer>`;
}

/* ---------- Datos para los buscadores ---------- */
export const ORG = { '@type': 'Organization', '@id': `${CASA}/#org`, name: 'Velcore Games', url: `${CASA}/`, logo: `${CASA}/media/velcore-simbolo.webp`, description: 'Estudio de videojuegos de Velcore. Juegos que abren directo en el navegador.', email: 'contacto@velcore.com.mx', parentOrganization: { '@type': 'Organization', name: 'Velcore', url: 'https://velcore.com.mx/' } };
export const fichaLd = j => ({
  '@type': ['VideoGame', 'WebApplication'], '@id': `${CASA}${pagina(j)}#juego`, name: j.completo, url: CASA + pagina(j), image: entera(j.imagen), description: j.descripcion[0], genre: j.generos,
  gamePlatform: [...(j.soloCel ? [] : ['Navegador web en PC']), 'Navegador web en celular', ...(j.app ? ['Android'] : [])], operatingSystem: 'Web', applicationCategory: 'GameApplication', ...(j.unaVersion ? { softwareVersion: j.app } : {}),
  playMode: [j.personas[0] === 1 && 'SinglePlayer', j.personas[1] > 1 && (j.personas[0] === 1 ? 'CoOp' : 'MultiPlayer')].filter(Boolean),
  numberOfPlayers: { '@type': 'QuantitativeValue', minValue: j.personas[0], maxValue: j.personas[1] }, inLanguage: j.ingles ? ['es-MX', 'en'] : 'es-MX',
  offers: { '@type': 'Offer', price: 0, priceCurrency: 'MXN' }, ...(j.fotos?.length ? { screenshot: j.fotos.slice(0, 3).map(f => `${CASA}/media/fotos/${f[0]}.webp`) } : {}), publisher: { '@id': `${CASA}/#org` }, author: { '@id': `${CASA}/#org` },
});
export const migas = l => ({ '@type': 'BreadcrumbList', itemListElement: l.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item: CASA + item })) });

/* ---------- El inicio ---------- */
/** Hasta ocho juegos caben todos en grande. Con más, van grandes los destacados y el resto en repisas por tipo. */
export const CABEN = 8;
const principales = todos => (todos.length <= CABEN ? todos : todos.filter(j => j.destacado).slice(0, CABEN));
/** El escenario del inicio: cada juego llena la pantalla con su partida, y abajo se escoge cuál. Lo mueve codigo/inicio.js. */
export function escenario(todos) {
  const l = principales(todos), cel = f => (f.endsWith('.webp') ? `<img src="/media/${f}" width="520" height="1125" loading="lazy" alt="">` : `<video muted loop playsinline preload="none" poster="/media/${f}.webp" width="440" height="880" data-src="/media/${f}.mp4"></video>`);
  const medio = (j, e) => (e.video ? `<video class="llena" muted loop playsinline preload="none" poster="/media/inicio/${e.video}.webp" width="1280" height="720" data-src="/media/inicio/${e.video}.mp4"></video>` : e.celes ? `<div class="celes">${e.celes.map(c => `<span>${cel(c)}</span>`).join('')}</div>` : `<div class="suelto c-${j.id}" style="--c:${j.colores.muro}"><span class="arte">${j.cartel}</span></div>`);
  return `<div class="escenas" id="escenas">${l.map((j, n) => { const e = ESCENAS[j.id] || { fondo: j.colores.letra, tinta: '#fff' };
    return `<article class="escena e-${j.id}${e.video ? ' con-video' : ''}${e.clara ? ' clara' : ''}${n ? '' : ' va'}" id="e-${j.id}" role="tabpanel" aria-labelledby="p-${j.id}" style="--f:${e.fondo};--g:${e.luz || e.fondo};--te:${e.tinta};--a:${j.colores.acento};--l:${j.colores.letra}">
<div class="medio" aria-hidden="true">${medio(j, e)}</div>
<div class="caja"><div class="dice"><h2>${e.titulo || e.logo ? `<span class="sr">${j.nombre}</span><span class="titulo" aria-hidden="true">${e.titulo || j.logo}</span>` : j.nombre}</h2>
<p class="lema">${di(...j.lema)}</p>
<p class="que">${[cuantos(j.personas), j.soloCel ? ['En tu celular', 'On your phone'] : ['PC y celular', 'PC and phone'], j.sinInternet && !j.jugarCel && ['También sin internet', 'Offline too']].filter(Boolean).map(x => `<span>${di(...x)}</span>`).join('')}</p>
<div class="acciones"><a class="btn jugar-ya" ${aJugar(j)} data-juego="${j.id}">${ic('play')}${j.soloCel ? `<span class="solo-pc">${di('Jugar en el celular', 'Play on your phone')}</span><span class="solo-cel">${di('Jugar', 'Play')}</span>` : di('Jugar', 'Play')}</a><a class="btn mas" href="${pagina(j)}">${di('Conocerlo', 'Take a look')}</a></div></div></div>
</article>`; }).join('\n')}</div>
<div class="escoge"><div class="caja"><div class="fichas" id="fichas" role="tablist" aria-label="Juegos / Games">${l.map((j, n) => `<button type="button" role="tab" class="ficha c-${j.id}" id="p-${j.id}" aria-controls="e-${j.id}" aria-selected="${!n}" tabindex="${n ? -1 : 0}" style="--c:${j.colores.muro}"><span class="mini c-${j.id}" aria-hidden="true"><span class="arte">${j.cartel}</span></span><b>${j.nombre}</b><i aria-hidden="true"></i></button>`).join('')}</div>
<button type="button" class="redondo para" id="para" hidden><svg class="ic i-pausa" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="3.4"/></svg>${ic('play', 'i-sigue')}</button></div></div>`;
}
/** Con quién se juega: las preguntas que de verdad separan unos juegos de otros. */
const CON = [['solo', ['Yo solo', 'Just me'], j => j.personas[0] === 1], ['amigos', ['Con más gente', 'With others'], j => j.personas[1] > 1], ['mando', ['Con control', 'With a gamepad'], j => j.control], ['aire', ['Sin internet', 'Offline'], j => j.sinInternet]];
export function pared(todos) {
  const grandes = principales(todos), resto = todos.filter(j => !grandes.includes(j));
  const repisas = Object.keys(TIPOS).map(t => [t, resto.filter(j => j.tipo === t)]).filter(([, l]) => l.length).sort((a, b) => b[1].length - a[1].length);
  const con = CON.filter(([, , f]) => { const n = grandes.filter(f).length; return n && n < grandes.length; });
  return `<div class="pared-cab"><h2 id="t-pared">${di('¿Cómo vas a jugar?', 'How are you playing?')}</h2><div class="con" id="con" role="group" aria-labelledby="t-pared" hidden><button type="button" data-con="" aria-pressed="true">${di('Ver todos', 'See all')}</button>${con.map(([k, t]) => `<button type="button" data-con="${k}" aria-pressed="false">${di(...t)}</button>`).join('')}</div></div>
<div class="carteles desliza de-${grandes.length}" id="juegos">${grandes.map(j => cartel(j, { titulo: 'h3' }).replace('<article ', `<article data-va="${CON.filter(([, , f]) => f(j)).map(([k]) => k).join(' ')}" `)).join('\n')}</div>
${repisas.map(([t, l]) => { const n = todos.filter(j => j.tipo === t).length; return `<section class="repisa" aria-labelledby="r-${t}"><div class="repisa-cab"><h2 id="r-${t}">${di(...TIPOS[t])}</h2><a class="enlace" href="/juegos/?tipo=${t}">${n === 1 ? di('Verlo', 'See it') : di(`Ver los ${n}`, `See all ${n}`)}</a></div><div class="carteles desliza">${l.slice(0, 6).map(j => cartel(j, { titulo: 'h3', dice: 'tipo' })).join('\n')}</div></section>`; }).join('\n')}${resto.length ? `
<p class="todos"><a class="btn" href="/juegos/">${di(`Ver los ${todos.length} juegos`, `See all ${todos.length} games`)}</a></p>` : ''}`;
}
/** La pared toma la luz del juego que se señala. */
export const luces = todos => { const l = principales(todos); return l.map((j, i) => `:is(.pared,.catalogo):has(.c-${j.id}:is(:hover,:focus-within)){--luz:${j.colores.luz || j.colores.muro};--foco:${Math.round((i + .5) / l.length * 100)}%}`).join('\n'); };

/** Lo último de cada juego. Si varios cambiaron el mismo día, el que salió ese día va primero. */
export function reciente(todos) {
  const l = todos.filter(j => j.novedades?.length).map(j => [j, ...j.novedades[0]]).sort((a, b) => b[1].localeCompare(a[1]) || (b[0].desde === b[1]) - (a[0].desde === a[1])).slice(0, 6); if (!l.length) return '';
  return `<section class="reciente" id="nuevo" aria-labelledby="t-nuevo"><div class="caja">
<h2 id="t-nuevo">${di('Lo nuevo', 'What’s new')}</h2>
<ul>${l.map(([j, f, t, d]) => `<li><a href="${pagina(j)}#novedades"><span class="mini c-${j.id}" style="--c:${j.colores.muro}" aria-hidden="true"><span class="arte">${j.cartel}</span></span><span><small>${j.nombre}, ${fecha(f)}</small><b>${di(...t)}</b><p>${di(...d)}</p></span></a></li>`).join('')}</ul>
</div></section>`;
}

/* ---------- El catálogo ---------- */
const FILTROS = [
  ['con', ['¿Quiénes juegan?', 'Who’s playing?'], [['solo', ['Yo solo', 'Just me']], ['amigos', ['Con más gente', 'With others']]]],
  ['extra', ['Que tenga', 'Must have'], [['control', ['Con control', 'With a gamepad']], ['sininternet', ['Sin internet', 'Offline']], ['app', ['App de Android', 'Android app']], ['ingles', ['En inglés', 'In English']]]],
  ['tipo', ['Tipo', 'Type'], Object.entries(TIPOS)],
];
/** Solo salen las opciones que separan unos juegos de otros. El tipo, cuando alguno ya tiene más de un juego. */
export function filtros(todos) {
  const tiene = { con: { solo: j => j.personas[0] === 1, amigos: j => j.personas[1] > 1 }, extra: { control: j => j.control, sininternet: j => j.sinInternet, app: j => j.app, ingles: j => j.ingles } };
  return FILTROS.map(([g, titulo, l]) => {
    const van = l.map(([v, t]) => [v, t, todos.filter(tiene[g]?.[v] || (j => j.tipo === v)).length]).filter(([, , n]) => n && n < todos.length);
    return van.length && (g !== 'tipo' || van.some(([, , n]) => n > 1)) ? `<fieldset><legend>${di(...titulo)}</legend>${van.map(([v, t, n]) => `<button type="button" class="ficha-f" data-g="${g}" data-v="${v}" aria-pressed="false">${di(...t)}<span class="n">${n}</span></button>`).join('')}</fieldset>` : '';
  }).join('');
}

/* ---------- Zafo: sus juegos por grupo ---------- */
export const modos = grupos => grupos.map(([titulo, l]) => `<div><h3>${di(...titulo)}</h3><ul>${l.map(([id, nombre, f, letra, min, max, es, en]) => `<li><button type="button" data-id="${id}" data-gente="${min}-${max}" data-como="${attr([es, en])}" style="--f:${f};--l:${letra}" aria-pressed="false"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="/media/zafo/iconos-v2.svg#${id}"/></svg>${nombre}</button></li>`).join('')}</ul></div>`).join('');
