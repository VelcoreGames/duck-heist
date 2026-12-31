/**
 * Los juegos de Velcore Games. De aquí salen el inicio, el catálogo con su buscador, la página de cada juego,
 * las novedades, el mapa del sitio y los datos para Google. Para agregar un juego basta con su ficha:
 *
 *   - Con `pagina: true` usa además sitio/paginas/<id>.html (y, si existen, sitio/estilo/<id>.css y sitio/codigo/<id>.js).
 *   - Sin eso, su página se arma sola con lo que dice la ficha.
 *
 * `palabras` son otras maneras de buscarlo en el catálogo: no se ven, solo las usa el buscador.
 * Cada texto va en los dos idiomas: ['español', 'english']. No inventes datos: todos salen del código de cada juego.
 * `app` es la versión de la app de Android. Si vive en este repositorio, sale de su app.json para que la página nunca diga otra; con
 * `unaVersion`, el juego en la PC y la app llevan el mismo número.
 * El orden de la lista es el orden en que se enseñan. Cuando haya más de ocho, los que llevan `destacado` van grandes en el inicio.
 */

import { readFileSync } from 'node:fs';
import { logo as logoZafo } from '../juegos/zafo/herramientas/logo.mjs';

const version = carpeta => JSON.parse(readFileSync(new URL(`../juegos/${carpeta}/app.json`, import.meta.url), 'utf8')).nombre;

/** Los tipos de juego. Agrega aquí el que haga falta; en los filtros solo salen los que tienen algún juego. */
export const TIPOS = {
  accion: ['Acción', 'Action'],
  cartas: ['Cartas', 'Cards'],
  supervivencia: ['Supervivencia', 'Survival'],
  rpg: ['RPG', 'RPG'],
};

export const JUEGOS = [
  {
    id: 'duck-heist',
    nombre: 'Duck Heist',
    completo: 'Duck Heist: El Banco del Pan',
    tipo: 'accion',
    lema: ['Asalta un banco a tiros de pan.', 'Rob a bank with bread guns.'],
    descripcion: ['Atraco de acción para una a cuatro personas: baja seis pisos del Banco del Pan, llévate el Pan Dorado y sal corriendo antes de que cierren. En PC y celular, sin descargar nada.', 'A co-op action heist for one to four players: fight down six floors of the Bread Bank, grab the Golden Bread and run before the doors close. On PC and phone, nothing to download.'],
    personas: [1, 4],
    jugar: '/duck-heist',
    jugarCel: '/duck-heist-movil',
    instalar: '/duck-heist-movil/?instalar',
    app: version('duck-heist/movil'),
    control: true,
    sinInternet: true,
    destacado: true,
    pagina: true,
    desde: '2026-11-25',
    colores: { muro: '#4a1626', acento: '#ffc23a', letra: '#3a1d1a' },
    cartel: '<img class="logo-dh px" src="/media/dh-logo-v3.png" width="564" height="84" alt=""><img class="pollo px" src="/media/pato-frente-v4.png" width="176" height="232" alt="">',
    imagen: '/media/og-duck-heist-v4.jpg',
    generos: ['Roguelite', 'Acción', 'Cooperativo'],
    palabras: 'pato patos pollito banco robo robar asalto disparos balazos armas tren pixel multijugador ducks chick robbery shooter guns',
    secciones: [['edificio', 'El banco', 'The bank'], ['tren', 'El tren', 'The train'], ['banda', 'La banda', 'The crew'], ['armas', 'Armas', 'Weapons'], ['amigos', 'Con amigos', 'With friends'], ['controles', 'Controles', 'Controls']],
    video: { archivo: 'dh-partida-v2', di: ['Partida real de Duck Heist: el pollito sale corriendo del banco con el Pan Dorado', 'Real Duck Heist footage: the chick runs out of the bank with the Golden Bread'] },
    fotos: [
      ['duck-heist/gran-jefe-v1', ['El Gran Jefe del Banco cuida el Pan Dorado', 'The Big Boss of the Bank guards the Golden Bread']],
      ['duck-heist/entrada-v1', ['La entrada del banco, donde empieza todo', 'The bank entrance, where it all begins']],
      ['duck-heist/panaderia-v1', ['Una pelea en la panadería subterránea', 'A fight in the underground bakery']],
      ['duck-heist/boveda-v1', ['La bóveda de alta seguridad', 'The high-security vault']],
      ['duck-heist/chef-campana-v1', ['Chef Campana y sus campanas de plata', 'Chef Cloche and his silver cloches']],
      ['duck-heist/entre-tres-v1', ['Un atraco entre tres', 'A heist for three']],
      ['duck-heist/vagon-comedor-v1', ['El vagón comedor del tren del pan', 'The dining car of the bread train']],
      ['duck-heist/tienda-v1', ['La tienda, para gastar migajas', 'The shop, where crumbs get spent']],
      ['duck-heist/gran-auditor-v1', ['El Gran Auditor saca cuentas a balazos', 'The Grand Auditor settles accounts with bullets']],
    ],
    controles: {
      teclado: [
        [['w', 'a', 's', 'd'], 'Moverte', 'Move'], [['raton'], 'Disparar a donde apuntas', 'Shoot where you aim'], [['shift'], 'Esquivar', 'Dodge'], [[' '], 'Usar objeto', 'Use item'],
        [['e'], 'Abrir y tomar', 'Open and pick up'], [['rueda'], 'Cambiar de arma', 'Switch weapon'], [['tab'], 'Ver lo que llevas', 'See what you carry'], [['escape'], 'Pausa', 'Pause'],
      ],
      control: [
        [['Palanca izquierda|Left stick'], 'Moverte', 'Move'], [['Palanca derecha|Right stick'], 'Apuntar', 'Aim'], [['RT'], 'Disparar', 'Shoot'], [['B'], 'Esquivar', 'Dodge'],
        [['A'], 'Abrir y tomar', 'Open and pick up'], [['Y'], 'Usar objeto', 'Use item'], [['LB', 'RB'], 'Cambiar de arma', 'Switch weapon'], [['Start'], 'Pausa', 'Pause'],
      ],
      celular: ['Palanca a la izquierda, botones a la derecha. Si dejas presionado el disparo, apunta solo.', 'Stick on the left, buttons on the right. Hold the fire button and it aims for you.'],
      foto: ['dh-movil-v2.webp', 1688, 780, ['Duck Heist en un celular, con la palanca a la izquierda y los botones de disparo, esquivar y objeto a la derecha', 'Duck Heist on a phone, with the stick on the left and the fire, dodge and item buttons on the right']],
    },
    novedades: [
      ['2026-12-31', ['La Rosca de Reyes', 'The Kings’ Day bread'], ['Del 2 al 10 de enero hay rebanadas de rosca escondidas en el banco y en el tren. Junta doce y te ganas una ropa que no se vende.', 'From January 2 to 10, slices of rosca are hidden in the bank and on the train. Collect twelve and you win an outfit that’s not for sale.']],
      ['2026-12-31', ['El tren del pan', 'The bread train'], ['Un segundo atraco, con cuatro vagones, cuatro jefes y la salida por los techos.', 'A second heist, with four cars, four bosses and a getaway over the roofs.']],
      ['2026-12-31', ['Lista de amigos', 'Friends list'], ['Agrega a tus amigos por su usuario e invítalos a tu sala con un toque.', 'Add friends by username and invite them to your room with one tap.']],
      ['2026-12-31', ['App de Android 1.1', 'Android app 1.1'], ['La primera se cerraba al abrir. Esta ya abre: instálala encima y listo.', 'The first one closed on launch. This one opens: install it right over the old one.']],
      ['2026-12-30', ['Se busca', 'Wanted'], ['Diez niveles para quien ya escapó, cada uno con una regla más dura.', 'Ten levels for those who already got away, each with a tougher rule.']],
    ],
    preguntas: [
      [['¿Cuesta algo?', 'Does it cost anything?'], ['No. Las monedas para los disfraces se ganan jugando.', 'No. You earn the coins for outfits by playing.']],
      [['¿Necesito una cuenta?', 'Do I need an account?'], ['No, puedes entrar como invitado. La cuenta sirve para guardar tu progreso en la nube, seguir en otro aparato y tener lista de amigos.', 'No, you can play as a guest. An account saves your progress in the cloud, lets you pick up on another device and gives you a friends list.']],
      [['¿Mis amigos y yo podemos jugar desde aparatos distintos?', 'Can my friends and I play on different devices?'], ['Sí. Juegan de dos a cuatro, unos en computadora y otros en celular, cada quien en el suyo.', 'Yes. Two to four of you, some on computers and some on phones, each on your own.']],
      [['¿Funciona sin internet?', 'Does it work offline?'], ['En el celular, sí: lo abres una vez y queda guardado. Para jugar con amigos hace falta conexión.', 'On your phone, yes: open it once and it stays saved. Playing with friends needs a connection.']],
      [['¿En qué idioma está?', 'What language is it in?'], ['En español.', 'The game is in Spanish.']],
    ],
  },
  {
    id: 'zafo',
    nombre: 'Zafo',
    completo: 'Zafo',
    tipo: 'cartas',
    lema: ['26 juegos de cartas, cada quien en su celular.', '26 card games, each player on their own phone.'],
    descripcion: ['Zafo junta 26 juegos de cartas para tu pareja o tus amigos: póker, lotería, El Impostor, retos y favores que se cumplen de verdad. De 2 a 10 personas, sin correo y sin descargar nada.', 'Zafo packs 26 card games for couples or friends: poker, lotería, The Impostor, dares and favors you really have to do. For 2 to 10 people, no email and nothing to download.'],
    personas: [2, 10],
    jugar: '/zafo/',
    instalar: '/zafo/?instalar',
    app: version('zafo'),
    unaVersion: true,
    icono: '/media/zafo/icono-v3.svg',
    logo: logoZafo('fila', { extra: ' role="img" aria-label="Zafo"' }),
    destacado: true,
    pagina: true,
    desde: '2026-12-27',
    colores: { muro: '#241631', acento: '#ffc42e', letra: '#1b1320' },
    cartel: logoZafo('cuadro', { extra: ' class="logo-zafo"' }),
    imagen: '/zafo/enlace-v3.jpg',
    generos: ['Juego de cartas', 'Juego social'],
    palabras: 'baraja naipes casino blackjack veintiuna fiesta reunión pareja novios verdad reto preguntas mímica me debes una party deck truth dare couple',
    secciones: [['como', 'Cómo se juega', 'How it works'], ['juegos', 'Los 26 juegos', 'The 26 games'], ['instalar', 'En tu celular', 'On your phone'], ['novedades', 'Novedades', 'What’s new'], ['preguntas', 'Preguntas', 'Questions']],
    novedades: [
      ['2026-12-31', ['Versión 1.5, con logo nuevo', 'Version 1.5, with a new logo'], ['Cuatro cartas, y la última se zafa. Desde hoy el juego y la app de Android llevan el mismo número de versión.', 'Four cards, and the last one slips away. From today the game and the Android app share one version number.']],
      ['2026-12-31', ['Diez juegos con baraja', 'Ten games with a deck'], ['Póker, Veintiuna, Lotería, Mentirosa, Burro castigado y otros cinco, con baraja inglesa y española.', 'Poker, Blackjack, Lotería, Liar, Burro castigado and five more, with French and Spanish decks.']],
      ['2026-12-31', ['Ahora se llama Zafo', 'It’s called Zafo now'], ['Antes era Me Debes Una. Tus salas siguen donde estaban.', 'It used to be Me Debes Una. Your rooms are still where you left them.']],
      ['2026-12-31', ['App de Android 1.4', 'Android app 1.4'], ['La anterior se cerraba al abrir en algunos celulares. Esta ya abre.', 'The previous one closed on launch on some phones. This one opens.']],
    ],
    preguntas: [
      [['¿Todos tienen que instalar algo?', 'Does everyone have to install something?'], ['No. Una persona crea la sala y las demás entran con el código o escaneando el QR. Abre en el navegador de cualquier celular.', 'No. One person creates the room and everyone else joins with the code or by scanning the QR. It opens in any phone’s browser.']],
      [['¿Pide correo o cuenta?', 'Does it ask for an email or an account?'], ['No. Con el nombre que escribas es suficiente.', 'No. Any name you type is enough.']],
      [['¿Cuántas personas pueden jugar?', 'How many people can play?'], ['De 2 a 10 por sala. Cuatro juegos piden mínimo tres personas y Calientes es solo para dos.', 'From 2 to 10 per room. Four games need at least three people, and Calientes is just for two.']],
      [['¿Se apuesta dinero?', 'Is there real money involved?'], ['No. Las fichas son de mentiras y no valen nada fuera del juego.', 'No. The chips are make-believe and worth nothing outside the game.']],
      [['¿Qué pasa con la sala cuando terminamos?', 'What happens to the room when we’re done?'], ['Cualquiera de la sala puede borrarla. Si nadie lo hace, se borra sola después de unos 30 días.', 'Anyone in the room can delete it. If nobody does, it’s deleted on its own after about 30 days.']],
      [['¿En qué idioma están las cartas?', 'What language are the cards in?'], ['En español.', 'The cards are in Spanish.']],
    ],
  },
  {
    id: 'retumbo',
    nombre: 'RETUMBO',
    completo: 'RETUMBO',
    tipo: 'supervivencia',
    lema: ['Sobrevive en una isla que te escucha.', 'Survive on an island that listens to you.'],
    descripcion: ['Supervivencia en primera persona donde el sonido se ve: escucha antes de moverte, toca la ocarina para hacer amigos y prende un fuego antes de que anochezca. Gratis, en PC y celular.', 'First-person survival where sound can be seen: listen before you move, play the ocarina to make friends and light a fire before nightfall. Free, on PC and phone.'],
    personas: [1, 1],
    jugar: 'https://retumbo.velcoregames.com/',
    instalar: 'https://retumbo.velcoregames.com/?instalar',
    app: '1.1',
    control: true,
    sinInternet: true,
    ingles: true,
    enObra: true,
    destacado: true,
    pagina: true,
    desde: '2026-12-28',
    colores: { muro: '#17324a', acento: '#ffc46b', letra: '#14110e' },
    cartel: '<img src="/media/ret-cartel-v2.webp" width="720" height="1040" alt=""><svg class="nombre"><use href="#m-ret"/></svg>',
    imagen: 'https://retumbo.velcoregames.com/enlace-v1.jpg',
    generos: ['Supervivencia', 'Aventura'],
    palabras: 'selva jungla playa sobrevivir construir explorar criaturas mundo abierto 3d primera persona jungle survive crafting build open world creatures',
    secciones: [['cancion', 'Su canción', 'Its song'], ['dia', 'Día y noche', 'Day and night'], ['criaturas', 'Criaturas', 'Creatures'], ['mundos', 'Mundos', 'Worlds'], ['controles', 'Controles', 'Controls']],
    video: { archivo: 'retumbo-partida-v2', di: ['RETUMBO en movimiento: una cascada al atardecer, el pulso que enciende a un Murgo de noche y una fogata', 'RETUMBO in motion: a waterfall at sunset, the pulse lighting up a Murgo at night, and a campfire'] },
    medidaFotos: [1280, 720],
    fotos: [
      ['retumbo/fogata-v1', ['Una fogata, un Cuito y toda la noche por delante', 'A campfire, a Cuito and the whole night ahead']],
      ['retumbo/cascada-v1', ['Un Tamborón toma el sol junto a la cascada', 'A Tamborón basking by the waterfall']],
      ['retumbo/pulso-v1', ['El pulso enseña qué hay cerca y a cuántos metros', 'The pulse shows what is near and how far']],
      ['retumbo/ceiba-v1', ['La ceiba, en medio de la selva', 'The ceiba, deep in the jungle']],
      ['retumbo/pradera-v1', ['Un Cuito te sale al paso en la pradera', 'A Cuito crosses your path in the meadow']],
      ['retumbo/playa-v1', ['La playa donde despiertas', 'The beach where you wake up']],
    ],
    controles: {
      teclado: [
        [['w', 'a', 's', 'd'], 'Caminar', 'Walk'], [['shift'], 'Correr', 'Run'], [[' '], 'Brincar', 'Jump'], [['c'], 'Agacharte', 'Crouch'],
        [['q'], 'Escuchar', 'Listen'], [['e'], 'Tomar y usar', 'Pick up and use'], [['raton'], 'Pegar', 'Hit'], [['derecho'], 'Cubrirte', 'Block'],
        [['f'], 'Llamar a tu compañía', 'Call your companion'], [['1–5'], 'Notas de la ocarina', 'Ocarina notes'], [['tab'], 'Morral', 'Bag'], [['m'], 'Mapa', 'Map'],
      ],
      control: [
        [['Palanca izquierda|Left stick'], 'Caminar', 'Walk'], [['Palanca derecha|Right stick'], 'Mirar', 'Look'], [['R3'], 'Escuchar', 'Listen'], [['A'], 'Brincar', 'Jump'],
        [['B'], 'Agacharte', 'Crouch'], [['X'], 'Tomar y usar', 'Pick up and use'], [['RT'], 'Pegar', 'Hit'], [['LT'], 'Cubrirte', 'Block'], [['Y'], 'Morral', 'Bag'],
      ],
      celular: ['Palanca a la izquierda para caminar. Desliza el dedo del lado derecho para mirar y usa los botones para lo demás.', 'Stick on the left to walk. Drag on the right side to look around, and use the buttons for everything else.'],
      foto: ['retumbo-cel-v1.webp', 1688, 780, ['RETUMBO en un celular, con la palanca a la izquierda y los botones a la derecha', 'RETUMBO on a phone, with the stick on the left and the buttons on the right']],
    },
    novedades: [
      ['2026-12-31', ['La selva se rehízo', 'The jungle was rebuilt'], ['Versión 0.9: árboles, agua, nubes y luz nuevos, y pasto que el viento acuesta.', 'Version 0.9: new trees, water, clouds and light, and grass that bends in the wind.']],
      ['2026-12-31', ['Un mundo sin orilla', 'A world without edges'], ['Versión 0.8: cada partida es un mundo distinto que puedes compartir con su semilla.', 'Version 0.8: every game is a different world you can share with its seed.']],
      ['2026-12-31', ['Todo suena de verdad', 'Real sounds everywhere'], ['Versión 0.7: pasos, criaturas, ocarina, mar y aves salen de grabaciones.', 'Version 0.7: footsteps, creatures, ocarina, sea and birds all come from recordings.']],
    ],
    preguntas: [
      [['¿Ya está terminado?', 'Is it finished?'], ['Todavía no. Está en construcción y ya se juega el principio: haces tu lanza, prendes el fuego, consigues compañía y subes al risco.', 'Not yet. It’s in the works, and the beginning is ready to play: make your spear, light the fire, find a companion and climb the cliff.']],
      [['¿Cuesta algo o pide cuenta?', 'Does it cost anything or need an account?'], ['Ninguna de las dos cosas.', 'Neither.']],
      [['¿Dónde se guardan mis partidas?', 'Where are my games saved?'], ['En el aparato donde juegas. Caben doce.', 'On the device you play on. There’s room for twelve.']],
      [['¿Mi celular lo aguanta?', 'Will my phone run it?'], ['El juego empieza con una calidad que le quede a tu aparato y la puedes cambiar en los ajustes.', 'The game starts at a quality level that suits your device, and you can change it in settings.']],
      [['¿Funciona sin internet?', 'Does it work offline?'], ['Sí. Ábrelo una vez con conexión y queda guardado.', 'Yes. Open it once while connected and it stays saved.']],
    ],
  },
  {
    id: 'forjalma',
    nombre: 'Forjalma',
    completo: 'Forjalma: Crónicas del Acero Vivo',
    tipo: 'rpg',
    lema: ['Doma armas vivas y mira en qué se convierten.', 'Tame living weapons and see what they become.'],
    descripcion: ['RPG de pixel art con combates por turnos: doma armas vivas, hazlas evolucionar y vence a los tres Maestros de Forja. Seis zonas y un final, gratis en PC y celular.', 'A pixel art RPG with turn-based battles: tame living weapons, make them evolve and beat the three Forge Masters. Six zones and an ending, free on PC and phone.'],
    personas: [1, 1],
    jugar: '/forjalma/',
    control: true,
    sinInternet: true,
    destacado: true,
    pagina: true,
    desde: '2026-12-31',
    colores: { muro: '#6c2448', acento: '#ffc23c', letra: '#2a0f18' },
    cartel: '<img class="px" src="/media/forj-cartel-v2.webp" width="660" height="960" alt="">',
    imagen: '/forjalma/enlace-v1.jpg',
    generos: ['RPG', 'Combate por turnos'],
    palabras: 'espada espadas elementos evolucionar coleccionar rol estrategia aventura historia pixel sword swords collect evolve strategy story adventure',
    secciones: [['fragua', 'La fragua', 'The forge'], ['elementos', 'Elementos', 'Elements'], ['mapa', 'Las seis zonas', 'The six zones'], ['maestros', 'Los Maestros', 'The Masters'], ['controles', 'Controles', 'Controls']],
    video: { archivo: 'forjalma-partida-v3', di: ['Partida real de Forjalma: camina por la pradera, doma una guadaña salvaje, una espada evoluciona y dos armas pelean contra las del Maestro Ignar', 'Real Forjalma footage: walking through the meadow, taming a wild scythe, a sword evolving, and two weapons fighting those of Master Ignar'] },
    medidaFotos: [1280, 720],
    fotos: [
      ['forjalma/aurelio-v2', ['El duelo con el Gran Maestro Aurelio', 'The duel with Grand Master Aurelio']],
      ['forjalma/salvaje-v2', ['Un arma salvaje sale de la hierba alta', 'A wild weapon jumps out of the tall grass']],
      ['forjalma/evoluciona-v2', ['Una espada cambia de forma', 'A sword changes shape']],
      ['forjalma/ignar-v2', ['Dos contra dos frente al Maestro Ignar', 'Two on two against Master Ignar']],
      ['forjalma/silvana-v2', ['La prueba de la Maestra Silvana', 'Master Silvana’s trial']],
      ['forjalma/ruinas-v2', ['Hierba alta en las Ruinas Heladas', 'Tall grass in the Ruinas Heladas']],
    ],
    pixel: true,
    controles: {
      teclado: [
        [['w', 'a', 's', 'd'], 'Caminar', 'Walk'], [['shift'], 'Correr', 'Run'], [['z'], 'Hablar y aceptar', 'Talk and accept'], [['x'], 'Volver y abrir el menú', 'Go back and open the menu'],
        [['m'], 'Silenciar', 'Mute'], [['f'], 'Pantalla completa', 'Full screen'], [['raton'], 'Caminar hasta ahí', 'Walk there'],
      ],
      control: [
        [['Palanca o cruceta|Stick or D-pad'], 'Caminar', 'Walk'], [['A'], 'Hablar y aceptar', 'Talk and accept'], [['B'], 'Volver, o correr si lo mantienes', 'Go back, or hold to run'], [['Start'], 'Menú', 'Menu'],
      ],
      celular: ['Cruceta a la izquierda y botones A, B y Menú a la derecha. También puedes tocar el suelo y tu personaje camina hasta ahí.', 'D-pad on the left and A, B and Menu buttons on the right. You can also tap the ground and your character walks there.'],
      foto: ['forjalma-cel-v2.webp', 1688, 780, ['Forjalma en un celular, con la cruceta a la izquierda y los botones a la derecha', 'Forjalma on a phone, with the D-pad on the left and the buttons on the right']],
    },
    novedades: [
      ['2026-12-31', ['Kael, encargos y nombres', 'Kael, side jobs and names'], ['Un rival con su propia historia te espera en cada zona, ocho personas piden ayuda y ya puedes ponerles nombre a tus armas.', 'A rival with his own story waits in every zone, eight people need a hand, and you can now name your weapons.']],
      ['2026-12-31', ['Duelo del día', 'Daily duel'], ['Un reto nuevo cada día. También ya se juega sin internet, con control y con copias de tu partida.', 'A new challenge every day. You can also play offline, with a gamepad, and back up your game.']],
      ['2026-12-31', ['Ya salió Forjalma', 'Forjalma is out'], ['Completo desde el primer día: seis zonas, tres Maestros y un final.', 'Complete from day one: six zones, three Masters and an ending.']],
    ],
    preguntas: [
      [['¿Está completo?', 'Is it complete?'], ['Sí, con sus seis zonas y su final.', 'Yes, with all six zones and an ending.']],
      [['¿Cuesta algo o pide cuenta?', 'Does it cost anything or need an account?'], ['No cuesta y no pide cuenta. Si quieres guardar tu partida en la nube, sirve la misma cuenta de Duck Heist.', 'It’s free and needs no account. If you want your game saved in the cloud, your Duck Heist account works here too.']],
      [['¿Puedo llevar mi partida a otro aparato?', 'Can I move my game to another device?'], ['Sí: con la cuenta, o sacándola a un archivo desde Opciones, en “Partida y copias”.', 'Yes: with an account, or by saving it to a file from Options (“Partida y copias”).']],
      [['¿Funciona sin internet?', 'Does it work offline?'], ['Sí. Después de abrirlo una vez queda guardado en tu aparato.', 'Yes. After you open it once, it stays saved on your device.']],
      [['¿En qué idioma está?', 'What language is it in?'], ['En español.', 'The game is in Spanish.']],
    ],
  },
];
