// src/game/missions.js
import {
  QUESTIONS_BANK,
  INITIAL_NOTES_BANK,
  DAY_CLOSURES_BANK,
} from "./questions.js";

export const INITIAL_NOTES = INITIAL_NOTES_BANK;
export const DAY_CLOSURES = DAY_CLOSURES_BANK;

export const MISSIONS = QUESTIONS_BANK.map((item) => ({
  id: item.id,
  number: item.number,
  level: item.level,
  category: item.category,
  zoneHint: item.zoneHint || "",
  title: item.title,
  discoveryMessage: item.discoveryMessage,
  nextClue: item.nextClue || null,
  hint: item.hint,
  placement: item.placement || null,
}));

export function getMissionsByLevel(levelNumber) {
  return MISSIONS.filter((mission) => mission.level === levelNumber).sort(
    (a, b) => a.number - b.number,
  );
}

export function getMissionById(missionId) {
  return MISSIONS.find((mission) => mission.id === missionId) || null;
}

export function getInitialNoteForDay(dayNumber) {
  return INITIAL_NOTES[dayNumber] || INITIAL_NOTES[1];
}

export function getDayClosureForDay(dayNumber) {
  return DAY_CLOSURES[dayNumber] || DAY_CLOSURES[1];
}
