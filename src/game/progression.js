// src/game/progression.js
import { CONFIG } from "../core/config.js";
import { state } from "../core/state.js";
import { calendar } from "../core/calendar.js";
import { getMissionsByLevel, MISSIONS } from "./missions.js";

class ProgressionService {
  getOverallProgress() {
    const completedIds = new Set(state.get("completedMissions"));
    const completedCount = MISSIONS.filter((m) =>
      completedIds.has(m.id),
    ).length;
    const total = CONFIG.totalMissions;

    return {
      completed: completedCount,
      total,
      percentage: Math.round((completedCount / total) * 100),
      isAllCompleted: completedCount >= total,
    };
  }

  getLevelProgress(levelNumber) {
    const levelMissions = getMissionsByLevel(levelNumber);
    const completedIds = new Set(state.get("completedMissions"));
    const completedCount = levelMissions.filter((m) =>
      completedIds.has(m.id),
    ).length;
    const total = levelMissions.length || CONFIG.missionsPerLevel;

    return {
      levelNumber,
      completed: completedCount,
      total,
      percentage: Math.round((completedCount / total) * 100),
      isComplete: completedCount >= total,
    };
  }

  getDaySequenceState(levelNumber) {
    const levelMissions = getMissionsByLevel(levelNumber);
    const noteCompleted = state.isInitialNoteCompleted(levelNumber);
    const completedIds = new Set(state.get("completedMissions"));

    let nextAvailableMission = null;
    if (noteCompleted) {
      nextAvailableMission =
        levelMissions.find((m) => !completedIds.has(m.id)) || null;
    }

    const isDayComplete =
      noteCompleted && !nextAvailableMission && levelMissions.length > 0;
    const closureSeen = Boolean(
      state.get("dayClosuresCompleted")?.[levelNumber],
    );

    return {
      levelNumber,
      noteCompleted,
      nextAvailableMission,
      isDayComplete,
      closureSeen,
      missions: levelMissions.map((m) => {
        let status = "locked";
        if (completedIds.has(m.id)) {
          status = "completed";
        } else if (nextAvailableMission && nextAvailableMission.id === m.id) {
          status =
            state.getObjectStatus(m.id) === "discovered"
              ? "discovered"
              : "available";
        }
        return {
          ...m,
          status,
        };
      }),
    };
  }

  getCurrentClueForDay(levelNumber) {
    const seq = this.getDaySequenceState(levelNumber);
    if (!seq.noteCompleted) {
      return "Acércate a la puerta principal y abre la nota inicial de esta jornada.";
    }
    if (!seq.nextAvailableMission) {
      return "Has completado todos los descubrimientos de esta jornada.";
    }
    const idx = seq.missions.findIndex(
      (m) => m.id === seq.nextAvailableMission.id,
    );
    if (idx === 0) {
      return null; // La pista 1 viene en la nota inicial
    }
    const previousMission = seq.missions[idx - 1];
    return previousMission?.nextClue || seq.nextAvailableMission.hint;
  }

  canAccessFinalScreen() {
    const overall = this.getOverallProgress();
    const isThirdLevelAvailable = calendar.isLevelUnlocked(3);
    return overall.isAllCompleted && isThirdLevelAvailable;
  }
}

export const progression = new ProgressionService();
