// src/game/rewards.js
import { DAY_CLOSURES_BANK } from "./questions.js";

export const LEVEL_REWARDS = {
  1: {
    levelNumber: 1,
    title: DAY_CLOSURES_BANK[1].title,
    subtitle: DAY_CLOSURES_BANK[1].eyebrow,
    emblemSymbol: "❖",
    artifactLabel: "Jornada 01 · Cuatro hallazgos completados",
    quote: "Todo recorrido comienza con una primera pista frente al umbral.",
    narrativeFragment: DAY_CLOSURES_BANK[1].message,
  },
  2: {
    levelNumber: 2,
    title: DAY_CLOSURES_BANK[2].title,
    subtitle: DAY_CLOSURES_BANK[2].eyebrow,
    emblemSymbol: "✿",
    artifactLabel: "Jornada 02 · Cuatro hallazgos completados",
    quote: "Los detalles cobran sentido cuando se descubren paso a paso.",
    narrativeFragment: DAY_CLOSURES_BANK[2].message,
  },
  3: {
    levelNumber: 3,
    title: DAY_CLOSURES_BANK[3].title,
    subtitle: DAY_CLOSURES_BANK[3].eyebrow,
    emblemSymbol: "✦",
    artifactLabel: "Jornada 03 · Recorrido completo",
    quote: "Cada pista conducía hasta este último encuentro.",
    narrativeFragment: DAY_CLOSURES_BANK[3].message,
  },
};

export function getLevelReward(levelNumber) {
  return LEVEL_REWARDS[levelNumber] || LEVEL_REWARDS[1];
}
