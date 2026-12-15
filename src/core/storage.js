// src/core/storage.js
import { CONFIG } from "./config.js";

class StorageManager {
  constructor(storageKey) {
    this.storageKey = storageKey;
  }

  save(data) {
    try {
      const payload = {
        version: CONFIG.storageVersion,
        updatedAt: new Date().toISOString(),
        data,
      };
      window.localStorage.setItem(this.storageKey, JSON.stringify(payload));
      return true;
    } catch (error) {
      console.error("[Storage] Failed to save state:", error);
      return false;
    }
  }

  load() {
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return null;
      }

      // Compatibilidad con versión anterior (v1 -> v2) sin borrar progreso previo
      if (parsed.version === 1 && parsed.data) {
        return this.migrateV1ToV2(parsed.data);
      }

      if (parsed.version !== CONFIG.storageVersion) {
        return parsed.data || null;
      }

      return parsed.data || null;
    } catch (error) {
      console.error("[Storage] Failed to load state:", error);
      return null;
    }
  }

  migrateV1ToV2(v1Data) {
    const completed = Array.isArray(v1Data.completedMissions)
      ? [...new Set(v1Data.completedMissions)]
      : [];

    const objectStates = {};
    completed.forEach((id) => {
      objectStates[id] = "completed";
    });

    const initialNotesCompleted = {
      1: completed.some((id) => id.startsWith("m1-")),
      2: completed.some((id) => id.startsWith("m2-")),
      3: completed.some((id) => id.startsWith("m3-")),
    };

    const lastCompletedByDay = {
      1: completed.filter((id) => id.startsWith("m1-")).pop() || null,
      2: completed.filter((id) => id.startsWith("m2-")).pop() || null,
      3: completed.filter((id) => id.startsWith("m3-")).pop() || null,
    };

    const dayClosuresCompleted = {
      1: completed.filter((id) => id.startsWith("m1-")).length >= 4,
      2: completed.filter((id) => id.startsWith("m2-")).length >= 4,
      3: completed.filter((id) => id.startsWith("m3-")).length >= 4,
    };

    return {
      ...v1Data,
      initialNotesCompleted,
      objectStates,
      discoveredMissions: [...completed],
      completedMissions: completed,
      lastCompletedByDay,
      dayClosuresCompleted,
      finalInvitationSeen:
        Boolean(v1Data.finalResponse) || dayClosuresCompleted[3],
    };
  }

  clear() {
    try {
      window.localStorage.removeItem(this.storageKey);
      return true;
    } catch (error) {
      console.error("[Storage] Failed to clear storage:", error);
      return false;
    }
  }
}

export const storage = new StorageManager(CONFIG.storageKey);
