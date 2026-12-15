// src/core/config.js
export const CONFIG = {
  appTitle: "ADVENT CALENDAR",
  recipientName: "Anel Franchesca Puñes Meza",
  totalDays: 3,
  totalLevels: 3,
  missionsPerLevel: 4,
  totalMissions: 12,
  storageKey: "advent_calendar_anel_v1",
  storageVersion: 2,

  calendar: {
    startDateISO: "2026-12-15T00:00:00-05:00",
    timeZone: "America/Lima",
    enableDevControls: false,
  },

  palette: {
    dominant: {
      warmWhite: "#E8E5DE",
      pearlGray: "#BFC0BE",
    },
    secondary: {
      walnut: "#65452F",
      beigeStone: "#AAA08F",
      naturalGreen: "#526B45",
    },
    accent: {
      violet: "#9670BD",
      lavender: "#B9A0D5",
      lilac: "#D5C0E8",
    },
  },

  texts: {
    welcome: {
      greeting: "Bienvenida, Anel Franchesca Puñes Meza",
      title: "ADVENT CALENDAR",
      description:
        "Durante los próximos tres días tendrás una pequeña aventura por descubrir. Explorarás rincones de esta casa y sus alrededores siguiendo pistas hasta encontrar cada secreto escondido.",
      ctaLabel: "COMENZAR",
    },
    introduction: {
      eyebrow: "PRÓLOGO ARQUITECTÓNICO",
      title: "Tres días, tres recorridos por revelar",
      paragraphs: [
        "Cada espacio guarda intención en su luz, en sus proporciones y en los pequeños detalles que esperan ser descubiertos sin prisa.",
        "Al entrar en cada jornada, acércate a la entrada principal para leer su nota inicial y sigue las pistas distribuidas por la casa y el jardín.",
      ],
      ctaLabel: "IR AL CALENDARIO",
    },
    levels: {
      title: "Tu aventura comienza aquí",
      subtitle:
        "Tres capítulos, doce descubrimientos y una historia por revelar.",
      lockedMessage:
        "Este capítulo todavía guarda su secreto. Vuelve mañana para descubrirlo.",
      enterButtonLabel: "ENTRAR A LA JORNADA",
      finalCardTitle: "EPÍLOGO — LA INVITACIÓN FINAL",
      finalCardLocked:
        "Completa los doce descubrimientos de las tres jornadas para revelar el desenlace.",
      finalCardUnlocked:
        "Has descubierto cada pieza de este recorrido. Tu invitación final está lista.",
    },
    finalInvitation: {
      eyebrow: "CIERRE DE LA JORNADA 03 · INVITACIÓN FINAL",
      heading: "Para Anel Franchesca Puñes Meza",
      leadParagraph:
        "Y después de todas estas pequeñas pistas, llegó el momento de descubrir la última sorpresa.",
      dayText: "[Mañana]",
      timeText: "[a las 3:00 pm]",
      placeText: "[en OpenPlaza]",
      closingLine: "Te espero ahí. Tengo algo más preparado.",
      secondaryNote:
        "Espero que al recorrer esto hayas podido encontrar un poquito de todo lo bonito que quería compartir contigo.",
    },
    finalLetter: {
      eyebrow: "DESENLACE · JORNADA 03",
      heading: "Para Anel Franchesca Puñes Meza",
      paragraphs: [
        "Has recorrido los tres días y encontrado cada detalle escondido en la casa y sus jardines.",
      ],
    },
  },

  levelsMetadata: [
    {
      id: "level-1",
      number: 1,
      code: "JORNADA 01",
      title: "EL COMIENZO",
      fullTitle: "JORNADA 01 — EL COMIENZO",
      description:
        "Todo comienza frente a la entrada principal. Encuentra la primera nota y sigue el rastro inicial.",
      accentTone: "violet",
    },
    {
      id: "level-2",
      number: 2,
      code: "JORNADA 02",
      title: "LOS DETALLES",
      fullTitle: "JORNADA 02 — LOS DETALLES",
      description:
        "Una nueva nota aguarda en el umbral para guiarte hacia cuatro rincones más reservados.",
      accentTone: "lavender",
    },
    {
      id: "level-3",
      number: 3,
      code: "JORNADA 03",
      title: "EL ÚLTIMO PLANO",
      fullTitle: "JORNADA 03 — EL ÚLTIMO PLANO",
      description:
        "El recorrido final comienza en la puerta principal y conduce hacia la última sorpresa.",
      accentTone: "lilac",
    },
  ],
};
