// src/game/questions.js
export const INITIAL_NOTES_BANK = {
  1: {
    id: "note-day-1",
    day: 1,
    eyebrow: "NOTA INICIAL · JORNADA 01",
    title: "En el umbral de la casa",
    message:
      "Bienvenida al primer día de este recorrido. Antes de cruzar hacia los demás espacios, guarda esta primera clave: cada rincón de esta casa tiene algo esperando a ser descubierto en orden.",
    nextClueTitle: "Primera pista · Objeto 01",
    nextClueText:
      "Observa la arquitectura que sostiene y recibe la entrada: busca cerca de la estructura principal de acceso en la fachada.",
  },
  2: {
    id: "note-day-2",
    day: 2,
    eyebrow: "NOTA INICIAL · JORNADA 02",
    title: "Segundo amanecer en la entrada",
    message:
      "Una segunda nota te recibe hoy junto a la puerta principal. Ayer diste los primeros pasos; hoy la mirada deberá detenerse en los materiales y transiciones entre el interior y el jardín.",
    nextClueTitle: "Primera pista · Objeto 01",
    nextClueText:
      "Dirígete hacia la calidez de la madera en el interior de la sala principal.",
  },
  3: {
    id: "note-day-3",
    day: 3,
    eyebrow: "NOTA INICIAL · JORNADA 03",
    title: "El último sobre en el umbral",
    message:
      "Has llegado al tercer y último día. Esta nota abre el tramo final del recorrido por la casa y sus alrededores.",
    nextClueTitle: "Primera pista · Objeto 01",
    nextClueText:
      "Busca en lo alto de los vanos principales, donde la estructura corona el paso de la luz.",
  },
};

export const DAY_CLOSURES_BANK = {
  1: {
    day: 1,
    eyebrow: "CIERRE DE LA JORNADA 01",
    title: "Primer capítulo completado",
    message:
      "Has encontrado los cuatro objetos ocultos del primer día. Los cimientos de esta pequeña historia ya están descubiertos; mañana te aguardará una nueva nota en la puerta principal.",
  },
  2: {
    day: 2,
    eyebrow: "CIERRE DE LA JORNADA 02",
    title: "Segundo capítulo completado",
    message:
      "Los cuatro detalles de la segunda jornada han sido revelados. Solo resta el último recorrido para descubrir el desenlace completo.",
  },
  3: {
    day: 3,
    eyebrow: "CIERRE DE LA JORNADA 03",
    title: "Todos los secretos descubiertos",
    message:
      "Has completado los doce descubrimientos a lo largo de toda la casa y sus jardines.",
  },
};

export const QUESTIONS_BANK = [
  // JORNADA 01 — 4 OBJETOS SECUENCIALES
  {
    id: "m1-1",
    number: 1,
    level: 1,
    category: "ARQUITECTURA",
    zoneHint: "Entrada principal / Estructura de fachada",
    title: "Primer hallazgo en el acceso",
    discoveryMessage:
      "Has encontrado el primer elemento oculto junto a la estructura de acceso. Como una columna armada antes del vaciado, toda obra comienza por un soporte firme.",
    nextClue:
      "Alza la mirada hacia el interior donde la luz natural desciende desde la cubierta.",
    hint: "Camina hacia el espacio central iluminado desde arriba por el tragaluz o lucernario.",
    placement: {
      zone: "front_entrance",
      anchorNames: ["Inicio", "Puerta_Principal", "Entrada"],
      offset: { x: 1.35, y: 0.95, z: -0.85 },
      visualType: "envelope_prism",
    },
  },
  {
    id: "m1-2",
    number: 2,
    level: 1,
    category: "OBSERVACIÓN",
    zoneHint: "Interior central bajo luz cenital",
    title: "Reflejo bajo el lucernario",
    discoveryMessage:
      "La luz cenital revela las texturas silenciosas del interior. Has descubierto el segundo secreto de esta jornada.",
    nextClue:
      "Busca donde los peldaños conectan el nivel inferior con la planta alta.",
    hint: "Acércate al arranque de la escalera interior.",
    placement: {
      zone: "interior_skylight",
      anchorNames: ["Lucernario", "Sala", "Living"],
      offset: { x: -1.6, y: 0.85, z: 1.2 },
      visualType: "crystal_totem",
    },
  },
  {
    id: "m1-3",
    number: 3,
    level: 1,
    category: "ACERTIJOS",
    zoneHint: "Escalera y circulación vertical",
    title: "Compás entre niveles",
    discoveryMessage:
      "Huella y contrahuella marcan el ritmo del ascenso. Has desbloqueado la tercera pieza del primer día.",
    nextClue:
      "Sal hacia el jardín delantero, cerca de la vegetación que bordea la fachada.",
    hint: "Explora el jardín exterior frente a la casa.",
    placement: {
      zone: "stairs_hall",
      anchorNames: ["Escalera", "Escaleras", "Pasillo"],
      offset: { x: 0.9, y: 1.15, z: -1.4 },
      visualType: "architect_seal",
    },
  },
  {
    id: "m1-4",
    number: 4,
    level: 1,
    category: "RECUERDOS",
    zoneHint: "Jardín delantero",
    title: "Primera nota entre el jardín",
    discoveryMessage:
      "A veces uno conoce personas sin tener una razón especial, sin planearlo demasiado, y de pronto descubre que hablar con ellas se vuelve algo que espera con una sonrisa.",
    nextClue: null,
    hint: "Recorre el perímetro verde del jardín delantero.",
    placement: {
      zone: "front_garden",
      anchorNames: ["Pasto_Plano", "Cesped", "Jardin"],
      offset: { x: -3.2, y: 0.65, z: 3.6 },
      visualType: "floral_medallion",
    },
  },

  // JORNADA 02 — 4 OBJETOS SECUENCIALES
  {
    id: "m2-1",
    number: 1,
    level: 2,
    category: "ARQUITECTURA",
    zoneHint: "Interior · Revestimiento de madera",
    title: "Veta cálida de nogal",
    discoveryMessage:
      "Entre superficies claras, la madera oscura aporta calidez y equilibrio visual. Primer hallazgo de la segunda jornada.",
    nextClue: "Sigue el recorrido hacia el descanso intermedio de la escalera.",
    hint: "Sube o observa los primeros peldaños de la escalera.",
    placement: {
      zone: "interior_wood",
      anchorNames: ["Comedor", "Sala", "Muro_Madera"],
      offset: { x: 2.2, y: 0.95, z: -1.9 },
      visualType: "architect_seal",
    },
  },
  {
    id: "m2-2",
    number: 2,
    level: 2,
    category: "OBSERVACIÓN",
    zoneHint: "Tramo medio de escalera",
    title: "El descanso del peldaño",
    discoveryMessage:
      "Cada huella sostiene el paso con serenidad. Has encontrado el segundo objeto de hoy.",
    nextClue:
      "Acércate a los grandes ventanales que conectan la casa con la terraza.",
    hint: "Busca junto a las mamparas o ventanales hacia el exterior.",
    placement: {
      zone: "stairs_mid",
      anchorNames: ["Escalera", "Escaleras"],
      offset: { x: -1.1, y: 2.1, z: -2.1 },
      visualType: "crystal_totem",
    },
  },
  {
    id: "m2-3",
    number: 3,
    level: 2,
    category: "ACERTIJOS",
    zoneHint: "Terraza y ventanales",
    title: "El umbral transparente",
    discoveryMessage:
      "El vidrio divide el clima sin interrumpir la vista del paisaje. Tercer objeto descubierto.",
    nextClue:
      "Rodea la casa hacia el jardín lateral donde la sombra y la vegetación se encuentran.",
    hint: "Camina por el costado exterior de la residencia.",
    placement: {
      zone: "terrace_window",
      anchorNames: ["Terraza", "Mampara", "Ventanal"],
      offset: { x: 3.4, y: 0.9, z: 1.5 },
      visualType: "envelope_prism",
    },
  },
  {
    id: "m2-4",
    number: 4,
    level: 2,
    category: "RECUERDOS",
    zoneHint: "Jardín lateral",
    title: "Segunda nota en el sendero lateral",
    discoveryMessage:
      "Aquella vez que me contaste sobre esa danza y, de alguna manera, terminaron llegándome unas fotos tuyas bailándola. Me dio mucha gracia aquella situación. Son detalles pequeños, sí, pero creo que justamente esos son los que hacen que un recuerdo tenga valor",
    nextClue: null,
    hint: "Explora el jardín lateral junto al muro exterior.",
    placement: {
      zone: "side_garden",
      anchorNames: ["Pasto_Plano", "Cesped"],
      offset: { x: 4.5, y: 0.7, z: -2.4 },
      visualType: "floral_medallion",
    },
  },

  // JORNADA 03 — 4 OBJETOS SECUENCIALES
  {
    id: "m3-1",
    number: 1,
    level: 3,
    category: "ARQUITECTURA",
    zoneHint: "Vano y dintel superior",
    title: "Lo que corona el vano",
    discoveryMessage:
      "Todo vano abierto requiere un dintel que distribuya las cargas con elegancia. Primer hallazgo del día final.",
    nextClue:
      "Explora las habitaciones superiores donde el espacio se vuelve más íntimo.",
    hint: "Sube al segundo nivel y recorre los ambientes interiores.",
    placement: {
      zone: "upper_hall",
      anchorNames: ["Dormitorio", "Habitacion", "Pasillo_Alta"],
      offset: { x: -1.8, y: 3.6, z: -1.2 },
      visualType: "architect_seal",
    },
  },
  {
    id: "m3-2",
    number: 2,
    level: 3,
    category: "OBSERVACIÓN",
    zoneHint: "Habitación / Mirador interior",
    title: "Perspectiva del plano alto",
    discoveryMessage:
      "Desde la altura se comprende la proporción completa de la casa. Segundo objeto encontrado.",
    nextClue:
      "Sal hacia los caminos exteriores y acércate a los árboles del terreno.",
    hint: "Recorre el sendero exterior hacia la zona arbolada.",
    placement: {
      zone: "upper_room",
      anchorNames: ["Dormitorio", "Balcon", "Terraza_Alta"],
      offset: { x: 2.1, y: 3.55, z: 1.4 },
      visualType: "crystal_totem",
    },
  },
  {
    id: "m3-3",
    number: 3,
    level: 3,
    category: "ACERTIJOS",
    zoneHint: "Caminos exteriores y bosque",
    title: "Sendero entre la vegetación",
    discoveryMessage:
      "Más allá de los muros, el recorrido continúa entre la naturaleza. Penúltimo secreto revelado.",
    nextClue:
      "Regresa cerca de la terraza posterior o rincón tranquilo del jardín para el último descubrimiento.",
    hint: "Busca en el rincón más sereno del jardín exterior.",
    placement: {
      zone: "exterior_path_trees",
      anchorNames: ["Arbol", "Bosque", "Pasto_Plano"],
      offset: { x: -4.6, y: 0.8, z: -3.2 },
      visualType: "envelope_prism",
    },
  },
  {
    id: "m3-4",
    number: 4,
    level: 3,
    category: "RECUERDOS",
    zoneHint: "Rincón final del jardín",
    title: "La última pieza del recorrido",
    discoveryMessage:
      "Hay algo bonito en pensar en todos esos lugares que todavía no conocemos, en las calles que aún no hemos recorrido y en las pequeñas experiencias que podrían convertirse en nuevas historias. Pero más allá de los objetos escondidos, quería regalarte algo que tuviera un poquito de significado",
    nextClue: null,
    hint: "Explora el jardín posterior junto a la terraza.",
    placement: {
      zone: "back_garden_finale",
      anchorNames: ["Terraza", "Pasto_Plano"],
      offset: { x: 3.8, y: 0.75, z: -4.2 },
      visualType: "floral_medallion",
    },
  },
];
