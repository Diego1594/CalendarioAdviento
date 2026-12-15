// src/core/calendar.js
import { CONFIG } from "./config.js";
import { state } from "./state.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

class CalendarService {
  getStartDate() {
    return new Date(CONFIG.calendar.startDateISO);
  }

  getEffectiveNow() {
    const overrideDay = state.get("devDayOverride");
    if (CONFIG.calendar.enableDevControls && typeof overrideDay === "number") {
      const base = this.getStartDate().getTime();
      return new Date(base + (overrideDay - 1) * MS_PER_DAY + 60000);
    }
    return new Date();
  }

  getLevelUnlockDate(levelNumber) {
    const start = this.getStartDate().getTime();
    const offsetDays = Math.max(0, levelNumber - 1);
    return new Date(start + offsetDays * MS_PER_DAY);
  }

  isLevelUnlocked(levelNumber) {
    const now = this.getEffectiveNow().getTime();
    const unlockTime = this.getLevelUnlockDate(levelNumber).getTime();
    return now >= unlockTime;
  }

  getCurrentAvailableDay() {
    const now = this.getEffectiveNow().getTime();
    const start = this.getStartDate().getTime();
    if (now < start) {
      return 0;
    }
    const elapsedDays = Math.floor((now - start) / MS_PER_DAY) + 1;
    return Math.min(CONFIG.totalDays, Math.max(1, elapsedDays));
  }

  getLevelStatus(levelNumber) {
    const unlocked = this.isLevelUnlocked(levelNumber);
    const unlockDate = this.getLevelUnlockDate(levelNumber);

    return {
      levelNumber,
      unlocked,
      statusLabel: unlocked ? "DISPONIBLE" : "BLOQUEADO",
      unlockDate,
      formattedUnlockDate: this.formatDate(unlockDate),
      lockedMessage: CONFIG.texts.levels.lockedMessage,
    };
  }

  formatDate(date) {
    try {
      return new Intl.DateTimeFormat("es-PE", {
        timeZone: CONFIG.calendar.timeZone,
        day: "2-digit",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch {
      return date.toLocaleDateString();
    }
  }
}

export const calendar = new CalendarService();
