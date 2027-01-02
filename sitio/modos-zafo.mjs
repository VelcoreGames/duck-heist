/**
 * Los 45 juegos de Zafo, como salen en el juego (juegos/zafo/src/textos.ts: MODOS y comoVa). Los enseña la página de Zafo.
 * [id, nombre, color del fondo, color de la letra, mínimo de personas, máximo, cómo va, how it goes]
 */
const T = '#1b1320', B = '#fff';
export const GRUPOS = [
  [['Quédate sin cartas', 'Shed your cards'], [
    ['ultima', 'Última carta', '#fff', T, 2, 10, 'Pones una carta del mismo color o número. Gana quien se queda sin cartas, y quien acaba con más le debe un favor.', 'Play a card of the same color or number. Whoever runs out first wins, and whoever is left with the most owes them a favor.'],
    ['piedad', 'Sin piedad', '#ff4f38', T, 2, 10, 'Última carta sin compasión: las de tomar se juntan, el 7 cambia manos y con 25 cartas quedas fuera.', 'The merciless version: draw cards stack up, a 7 swaps hands, and 25 cards knock you out.'],
    ['mentirosa', 'Mentirosa', '#b79bff', T, 3, 10, 'Pones cartas tapadas y dices qué son, aunque no sea cierto. Si te cachan, te llevas el montón.', 'Play cards face down and say what they are, even if it’s a lie. Get caught and you take the pile.'],
    ['burro', 'Burro castigado', '#d2a679', T, 2, 10, 'Tiras del palo que se abrió. Si no tienes, tomas hasta que te salga. El último con cartas es el burro.', 'Follow the suit that was led. If you can’t, draw until you can. The last one holding cards is the donkey.'],
    ['presidente', 'Presidente', '#24539e', B, 3, 10, 'Tiras cartas cada vez más altas hasta quedarte sin nada. Quien sale primero manda en la siguiente mano.', 'Play higher and higher cards until you run out. Whoever gets out first is in charge of the next hand.'],
    ['conquian', 'Conquián', '#62bf72', T, 2, 3, 'Destapas tu carta y decides si te sirve. Gana quien baja 9 en números iguales o seguidas, con baraja española.', 'The Mexican ancestor of rummy: turn over your card and decide if you want it. First to lay down nine in sets and runs wins.'],
    ['rummy', 'Rummy 500', '#12708f', B, 2, 8, 'Tomas una carta, bajas números iguales o seguidas del mismo palo y tiras otra. Gana quien llegue primero a la meta.', 'Draw a card, lay down sets and runs, and discard one. The first to reach the target score wins.'],
  ]],
  [['De casino', 'Casino games'], [
    ['veintiuna', 'Veintiuna', '#157f45', B, 2, 10, 'Júntale 21 a tus cartas sin pasarte, todos contra la casa. Se apuesta con fichas de mentiras.', 'Blackjack: get to 21 without going over, everyone against the house. You bet make-believe chips.'],
    ['poker', 'Póker', '#4a4458', B, 2, 10, 'Texas Hold’em con fichas de mentiras: 2 cartas tuyas, 5 al centro y a ver quién se raja.', 'Texas Hold’em with make-believe chips: two cards for you, five in the middle, and let’s see who folds.'],
    ['siete', 'Siete y media', '#ffe8b0', T, 2, 10, 'Junta siete y media sin pasarte, con baraja española. Se apuesta con fichas de mentiras.', 'Reach seven and a half without going over, with a Spanish deck and make-believe chips.'],
    ['mayor', 'Mayor o menor', '#7f9bff', T, 2, 10, 'Sale una carta y dices si la que sigue es mayor o menor. Entre más aguantas, más ganas.', 'A card comes up and you call the next one higher or lower. The longer you last, the more you win.'],
  ]],
  [['Para la peda', 'Drinking-night games'], [
    ['piramide', 'La pirámide', '#e88a5a', T, 3, 10, 'Apréndete tus cartas. Cuando sale una igual repartes castigos, la tengas o no. Quien no te crea, que lo diga.', 'Memorize your cards. When a match comes up you hand out penalties, whether you have it or not. If someone doubts you, they say so.'],
    ['autobus', 'El autobús', '#ffdc4d', T, 2, 10, 'Adivinas el color de tu carta, si es mayor, si cae dentro y el palo. Quien más falle se sube al autobús.', 'Guess the color of your card, higher or lower, inside or out, and the suit. Whoever misses the most rides the bus.'],
    ['pirinola', 'La pirinola', '#35c4b5', T, 2, 10, 'La de siempre: toma, pon o toma todo. Gana quien se queda con más fichas.', 'The classic Mexican spinning top: take, put in, or take it all. Whoever ends up with the most chips wins.'],
    ['dudo', 'Dudo', '#7a1f3d', B, 2, 10, 'Cada quien ve solo sus dados y dice cuántos hay entre todos. Subes la cuenta o dudas.', 'Liar’s dice: you only see your own dice and bid on how many there are in all. Raise the bid or call it.'],
    ['rey', 'El Rey manda', '#4b2a8f', B, 2, 10, 'Por turnos voltean una carta y cada número es un reto para todos. El rey inventa reglas.', 'Take turns flipping a card. Every number is a dare for the whole group, and the king makes up rules.'],
    ['caballos', 'Carrera de caballos', '#b5e48c', T, 2, 10, 'Cada palo es un caballo. Apuéstale a uno y vean la carrera en todos los celulares.', 'Each suit is a horse. Bet on one and watch the race on every phone.'],
  ]],
  [['De fiesta', 'Party games'], [
    ['loteria', 'Lotería', '#ff7a8a', T, 2, 10, 'Cada quien tiene su tabla. Van saliendo las cartas, pones tus frijolitos y gritas ¡Lotería!', 'Mexican bingo: everyone gets a board, cards are called, you place your beans and shout ¡Lotería!'],
    ['bomba', 'La bomba', '#ffb68a', T, 2, 10, 'Sale un tema. Cada quien dice algo y pasa el celular antes de que explote.', 'A topic comes up. Say something that fits and pass the phone before it blows up.'],
    ['basta', '¡Basta!', '#ffea61', T, 2, 10, 'Sale una letra y cinco columnas. Llénalas antes que los demás y grita ¡Basta!', 'One letter, five categories. Fill them in before everyone else and shout ¡Basta!'],
    ['tres', 'Di 3 en 5', '#2ea3f2', T, 2, 10, 'Te sale un tema y tienes cinco segundos para decir tres cosas. Los demás dicen si alcanzaste.', 'You get a topic and five seconds to name three things. Everyone else decides whether you made it.'],
    ['dibujado', 'Teléfono dibujado', '#d7e4ff', T, 3, 10, 'Escribes algo, otra persona lo dibuja y la que sigue dice qué ve. Al final se enseña en qué acabó.', 'Write something, the next person draws it, and the one after says what they see. At the end you find out what became of it.'],
    ['papelitos', 'Papelitos', '#cc8bff', T, 4, 10, 'En equipos, con papelitos que escriben ustedes: primero explicando, luego con mímica y al final con una sola palabra.', 'In teams, with slips you write yourselves: first describing, then miming, and finally with a single word.'],
    ['piensen', 'Piensen igual', '#ffcfe0', T, 3, 10, 'Contesta lo que crees que va a poner la mayoría. Quien se queda en solitario pierde un punto.', 'Answer what you think most people will say. If yours is the only one, you lose a point.'],
    ['frase', 'La mejor respuesta', '#d3ea4b', T, 3, 10, 'Completa la frase con una de tus cartas y voten por la mejor. Cada voto es un punto.', 'Finish the sentence with one of your cards and vote for the best. Every vote is a point.'],
  ]],
  [['Para adivinar', 'Guessing games'], [
    ['impostor', 'El Impostor', '#efe6ff', T, 3, 10, 'Todos ven la misma palabra, menos una persona. Den pistas, voten y descubran quién es.', 'Everyone sees the same word except one person. Give clues, vote and find out who it is.'],
    ['lobo', 'El lobo', '#1f2a5c', B, 5, 10, 'Hay lobos escondidos en el pueblo. De noche atacan y de día platican y votan para descubrirlos.', 'There are wolves hiding in the village. They strike at night, and by day you talk and vote to find them.'],
    ['prohibida', 'Palabra prohibida', '#a01a55', B, 2, 10, 'Una persona explica palabras sin decir las prohibidas. Tiene un minuto para que le adivinen.', 'One person explains words without saying the forbidden ones. You have one minute to guess.'],
    ['mimica', 'Mímica', '#8fd0ff', T, 2, 10, 'Una persona actúa sin hablar. Tiene un minuto para que le adivinen.', 'One person acts it out without a word. You have one minute to guess.'],
    ['sintonia', 'Sintonía', '#a8f0dc', T, 2, 10, 'Una persona ve un punto entre dos extremos y da una pista. Las demás lo buscan.', 'One person sees a spot between two extremes and gives a clue. Everyone else tries to find it.'],
    ['cuento', 'Puro cuento', '#0d7a5f', B, 2, 10, 'Una persona cuenta algo, de verdad o inventado, y las demás dicen si le creen.', 'One person tells a story, true or made up, and everyone says whether they buy it.'],
  ]],
  [['Para confesar', 'Confessions'], [
    ['nunca', 'Yo nunca', '#36cc80', T, 2, 10, 'Contestan en secreto y se revela a la vez. Suma un punto quien sí lo ha hecho.', 'Never have I ever: answer in secret, reveal at once. You score a point if you have done it.'],
    ['verdad', 'Pregunta o reto', '#1fc3d0', T, 2, 10, 'En tu turno escoges pregunta o reto. Todos ven la carta en su celular.', 'On your turn, pick truth or dare. Everyone sees the card on their phone.'],
    ['probable', 'Más probable', '#ff8432', T, 3, 10, 'Cada quien vota en secreto por alguien. Suma quien coincide con la mayoría.', 'Everyone secretly votes for who is most likely to. You score if you match the majority.'],
    ['paranoia', 'Paranoia', '#3b2f63', B, 3, 10, 'Lees una pregunta en secreto y dices un nombre en voz alta. Una moneda decide si los demás la ven.', 'You read a question in secret and say a name out loud. A coin decides whether everyone gets to see it.'],
  ]],
  [['De novios', 'For couples'], [
    ['telepatia', 'Telepatía', '#7be3ea', T, 2, 2, 'Sale una pista y los dos escriben lo primero que piensan. Si pusieron lo mismo, punto para los dos.', 'You get a prompt and both write the first thing that comes to mind. Match and you both score.'],
    ['conoces', '¿Me conoces?', '#ff8fc4', T, 2, 10, 'Una persona contesta sobre sí misma y las demás le adivinan. Se van turnando.', 'One person answers about themselves and everyone else guesses what they said. Then you switch.'],
    ['fondo', 'Más a fondo', '#0f5f8a', B, 2, 10, 'Preguntas para conocerse mejor. Empiezan fáciles y cada vez van más hondo.', 'Questions to get to know each other. They start easy and go deeper as you play.'],
    ['caliente', 'Calientes', '#d4264a', B, 2, 2, 'Cartas para dos personas adultas. Cada quien escoge en secreto hasta dónde y solo se reparte lo que los dos aceptan.', 'Cards for two adults. Each of you secretly picks how far to go, and only what you both accept gets dealt.'],
    ['ardientes', 'Preguntas calientes', '#930f2c', B, 2, 2, 'Preguntas de pareja, solo para mayores de edad. Cada quien escoge en secreto hasta dónde y se juega con lo que los dos aceptan.', 'Couple questions, adults only. Each of you secretly picks how far to go, and you play with what you both accept.'],
    ['antojos', 'Antojos', '#ffb3a0', T, 2, 2, 'Salen ideas y cada quien contesta en secreto. Solo se ven las que los dos quieren. Solo para mayores de edad.', 'Ideas come up and you each answer in secret. You only see the ones you both want. Adults only.'],
  ]],
  [['Para deberse favores', 'Owing each other favors'], [
    ['clasico', 'Clásico', '#ffc42e', T, 2, 10, 'Lanzas cartas con favores, planes y retos, y se cumplen en la vida real. Dura una noche, una semana o un mes.', 'Send each other favors, plans and dares, and do them in real life. It lasts a night, a week or a month.'],
    ['turbo', 'Turbo', '#2257e8', B, 2, 10, 'Contestas en 3 minutos y cumples en 10. Se acaba cuando alguien llega a 20 puntos.', 'Answer within 3 minutes and deliver within 10. It ends when someone reaches 20 points.'],
    ['infinito', 'Infinito', '#6d3be0', B, 2, 10, 'No tiene final. Robas una carta al día y se acaba cuando ustedes digan.', 'It never ends. Draw one card a day and stop whenever you say so.'],
    ['memorama', 'Memorama con premio', '#d6c4ff', T, 2, 4, 'Encuentra los pares. Cada par es un favor que te deben.', 'Find the pairs. Every pair is a favor someone owes you.'],
  ]],
];
