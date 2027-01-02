import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile, cp, access } from 'node:fs/promises';
import { join } from 'node:path';
import { armaSitio } from './sitio.mjs';

const dist='dist';
const source=join(dist,'index.html');
const SITE='https://velcoregames.com';

// Cada ruta del juego recibe su propio título, descripción e imagen para redes
// (lo que se ve al compartir el enlace por WhatsApp, Facebook, etc.).
const routes=[
  {
    slug:'duck-heist',
    title:'Duck Heist: El Banco del Pan · Velcore Games',
    description:'Entra al Banco del Pan, baja seis pisos a tiros de pan y sal corriendo con el Pan Dorado antes de que lo cierren. Se juega en tu navegador, sin descargar nada.',
    image:'/media/og-duck-heist-v5.jpg',
  },
  {
    slug:'duck-heist-movil',
    title:'Duck Heist Móvil · Velcore Games',
    description:'El mismo atraco completo en tu celular, con palanca y botones: si dejas presionado el disparo, apunta solo. Juégalo en el navegador o instálalo.',
    image:'/media/og-duck-heist-movil-v2.jpg',
    app:true,
  },
];

const esc=v=>String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
function withMeta(html,{title,description,url,image,app}){
  const tags=[
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta name="theme-color" content="${app?'#1d1026':'#17122e'}" />`,
    '<link rel="icon" type="image/png" href="/media/favicon.png" />',
    // Solo Duck Heist Móvil se instala como app.
    ...(app?[
      '<link rel="manifest" href="/duck-heist-movil/manifest.webmanifest" />',
      '<link rel="apple-touch-icon" href="/duck-heist-movil/icono-v1-iphone.png" />',
      '<meta name="mobile-web-app-capable" content="yes" />',
      '<meta name="apple-mobile-web-app-capable" content="yes" />',
      '<meta name="apple-mobile-web-app-title" content="Duck Heist" />',
      '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
    ]:['<link rel="apple-touch-icon" href="/media/favicon.png" />']),
    '<meta property="og:type" content="website" />',
    '<meta property="og:locale" content="es_MX" />',
    '<meta property="og:site_name" content="Velcore Games" />',
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE}${image}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join('\n    ');
  const out=html
    .replace(/<title>[\s\S]*?<\/title>/,'')
    .replace(/<meta name="description"[^>]*>/,'')
    .replace(/<meta name="viewport"[^>]*>/,m=>`${m}\n    ${tags}`);
  if(!out.includes('<link rel="icon"'))throw new Error('No se pudieron agregar las etiquetas de la página');
  return out;
}

const rawGame=await readFile(source,'utf8');
// Red de seguridad: si una página vieja quedó guardada y pide un archivo del juego que ya
// no existe (después de publicar una versión nueva), recarga una vez con la versión actual.
const RELOAD_GUARD=`<script>addEventListener('error',function(e){var t=e.target;if(!t||!(t.tagName==='SCRIPT'||t.tagName==='LINK'))return;try{if(sessionStorage.getItem('vg_asset_reload'))return;sessionStorage.setItem('vg_asset_reload','1')}catch(_){return}location.replace(location.pathname+'?v='+Date.now()+location.hash)},true);addEventListener('load',function(){try{sessionStorage.removeItem('vg_asset_reload')}catch(_){}})</script>`;
const game=rawGame.replace('<head>',`<head>\n    ${RELOAD_GUARD}`);
// Archivos pesados del juego (JS y CSS con huella) para precargarlos desde la portada.
const gameAssets=[...rawGame.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map(m=>m[1]);
for(const route of routes){
  const dir=join(dist,route.slug);
  await mkdir(dir,{recursive:true});
  await writeFile(join(dir,'index.html'),withMeta(game,{...route,url:`${SITE}/${route.slug}`}),'utf8');
}

// La app de Duck Heist Móvil (juegos/duck-heist/movil/): manifiesto, iconos y APK, más dos archivos que dependen de esta compilación.
{
  const dir=join(dist,'duck-heist-movil'),app=JSON.parse(await readFile('juegos/duck-heist/movil/app.json','utf8'));
  await cp('juegos/duck-heist/movil/publico',dir,{recursive:true});
  const hayApk=await access(join(dir,'descargas',app.archivo)).then(()=>true,()=>false);
  // version.json: el número, los archivos con los que abre el juego (en PC y en celular son los mismos) y el APK. Así se enteran quien lo tiene abierto y la app instalada.
  const web=[...rawGame.matchAll(/<script type="module"[^>]*src="\/assets\/([^"]+)"|<link rel="stylesheet"[^>]*href="\/assets\/([^"]+)"/g)].map(m=>m[1]||m[2]).sort().join(' ');
  if(!web)throw new Error('No se encontraron los archivos con los que abre el juego');
  await writeFile(join(dir,'version.json'),JSON.stringify({version:app.nombre,web,app:hayApk?app:null})+'\n','utf8');
  // sw.js: qué guarda el celular para jugar sin internet. Cambia de versión cuando cambia la página o algún archivo.
  const archivos=(await readdir(join(dist,'assets'))).filter(a=>!a.startsWith('revision-')&&!a.endsWith('.woff')).sort().map(a=>`/assets/${a}`);
  const version=createHash('sha256').update(await readFile(join(dir,'index.html'))).update(archivos.join()).digest('hex').slice(0,12);
  const plantilla=await readFile('juegos/duck-heist/movil/publico/sw.js','utf8');
  const sw=plantilla.replace("const VERSION = 'sin-compilar';",`const VERSION = '${version}';`).replace('const ARCHIVOS = [];',`const ARCHIVOS = ${JSON.stringify(archivos)};`);
  if(!sw.includes(version)||!sw.includes(archivos[0]))throw new Error('No se pudo llenar sw.js');
  await writeFile(join(dir,'sw.js'),sw,'utf8');
}

// Sitio de Velcore Games: scripts/sitio.mjs arma con sitio/ la portada, el catálogo y la página de cada juego,
// y reemplaza la portada "/". También copia la página de "no encontrada" (sitio/404.html).
// Las rutas del juego (/duck-heist, /duck-heist-movil) ya se generaron arriba y no se tocan.
// La página de Duck Heist precarga el juego en segundo plano: al dar clic en "Jugar" ya está guardado.
const delSitio=await armaSitio(dist,{adelanta:{'duck-heist':gameAssets}});

const manifest={
  generatedAt:new Date().toISOString(),
  home:'sitio',
  routes:[...delSitio,...routes.map(route=>`/${route.slug}`)],
};
await writeFile(join(dist,'routes.json'),JSON.stringify(manifest,null,2)+'\n','utf8');

console.log('Generated game routes:',manifest.routes.join(', '));

// Un enlace a un APK anterior de Zafo, Duck Heist, Forjalma, Chiripa, Migajas o Trono Vacío baja el de ahora: aquí se pone su nombre (ver public/.htaccess).
const reglas=join(dist,'.htaccess'),apk=async r=>JSON.parse(await readFile(`juegos/${r}/app.json`,'utf8')).archivo;
await writeFile(reglas,(await readFile(reglas,'utf8')).replaceAll('@APK_ZAFO@',await apk('zafo')).replaceAll('@APK_DUCK@',await apk('duck-heist/movil')).replaceAll('@APK_FORJALMA@',await apk('forjalma')).replaceAll('@APK_CHIRIPA@',await apk('chiripa')).replaceAll('@APK_MIGAJAS@',await apk('migajas')).replaceAll('@APK_TRONO@',await apk('trono-vacio')));
