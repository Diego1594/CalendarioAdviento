// src/core/state.js
class Store {
  constructor() {
    this.state = {
      hasSeenWelcome: false,
      hasSeenIntro: false,
      activeLevelId: null,
      activeMissionId: null,
      // Notas iniciales de cada jornada { 1: boolean, 2: boolean, 3: boolean }
      initialNotesCompleted: {
        1: false,
        2: false,
        3: false,
      },
      // Estados secuenciales por objeto: 'locked' | 'available' | 'discovered' | 'completed'
      objectStates: {},
      discoveredMissions: [],
      completedMissions: [],
      lastCompletedByDay: {
        1: null,
        2: null,
        3: null,
      },
      dayClosuresCompleted: {
        1: false,
        2: false,
        3: false,
      },
      finalInvitationSeen: false,
      missionAnswers: {},
      unlockedRewards: [],
      hintsUsed: {},
      finalResponse: null,
      audioMuted: true,
      devDayOverride: null,
      hudExpanded: false,
      hudHintOpen: false,
    };
    this.listeners = new Set();
  }

  getState() {
    return structuredClone(this.state);
  }

  get(key) {
    return this.state[key];
  }

  set(key, value) {
    this.state = {
      ...this.state,
      [key]: value,
    };
    this.notify();
  }

  update(partialState) {
    this.state = {
      ...this.state,
      ...partialState,
    };
    this.notify();
  }

  hydrate(persistedState) {
    if (!persistedState || typeof persistedState !== "object") {
      return;
    }

    const mergedInitialNotes = {
      1: false,
      2: false,
      3: false,
      ...(persistedState.initialNotesCompleted || {}),
    };

    const mergedLastCompleted = {
      1: null,
      2: null,
      3: null,
      ...(persistedState.lastCompletedByDay || {}),
    };

    const mergedDayClosures = {
      1: false,
      2: false,
      3: false,
      ...(persistedState.dayClosuresCompleted || {}),
    };

    this.state = {
      ...this.state,
      ...persistedState,
      initialNotesCompleted: mergedInitialNotes,
      lastCompletedByDay: mergedLastCompleted,
      dayClosuresCompleted: mergedDayClosures,
      objectStates: { ...(persistedState.objectStates || {}) },
      discoveredMissions: Array.isArray(persistedState.discoveredMissions)
        ? [...new Set(persistedState.discoveredMissions)]
        : [],
      completedMissions: Array.isArray(persistedState.completedMissions)
        ? [...new Set(persistedState.completedMissions)]
        : [],
    };
  }

  isInitialNoteCompleted(dayNumber) {
    return Boolean(this.state.initialNotesCompleted?.[dayNumber]);
  }

  completeInitialNote(dayNumber, firstObjectId = null) {
    if (this.isInitialNoteCompleted(dayNumber)) {
      return false;
    }

    const updatedNotes = {
      ...this.state.initialNotesCompleted,
      [dayNumber]: true,
    };

    const updatedStates = { ...this.state.objectStates };
    if (
      firstObjectId &&
      (!updatedStates[firstObjectId] ||
        updatedStates[firstObjectId] === "locked")
    ) {
      updatedStates[firstObjectId] = "available";
    }

    this.update({
      initialNotesCompleted: updatedNotes,
      objectStates: updatedStates,
    });
    return true;
  }

  getObjectStatus(objectId) {
    return this.state.objectStates?.[objectId] || "locked";
  }

  discoverObject(objectId) {
    const currentStatus = this.getObjectStatus(objectId);
    if (currentStatus === "completed" || currentStatus === "discovered") {
      return false;
    }
    if (currentStatus !== "available") {
      return false;
    }

    const discovered = new Set(this.state.discoveredMissions);
    discovered.add(objectId);

    this.update({
      discoveredMissions: Array.from(discovered),
      objectStates: {
        ...this.state.objectStates,
        [objectId]: "discovered",
      },
    });
    return true;
  }

  completeSequentialObject(dayNumber, objectId, nextObjectId = null) {
    if (this.isMissionCompleted(objectId)) {
      return false;
    }

    const currentStatus = this.getObjectStatus(objectId);
    if (currentStatus !== "available" && currentStatus !== "discovered") {
      return false;
    }

    const discovered = new Set(this.state.discoveredMissions);
    discovered.add(objectId);

    const completed = new Set(this.state.completedMissions);
    completed.add(objectId);

    const updatedStates = {
      ...this.state.objectStates,
      [objectId]: "completed",
    };

    if (nextObjectId && updatedStates[nextObjectId] !== "completed") {
      updatedStates[nextObjectId] = "available";
    }

    this.update({
      discoveredMissions: Array.from(discovered),
      completedMissions: Array.from(completed),
      objectStates: updatedStates,
      lastCompletedByDay: {
        ...this.state.lastCompletedByDay,
        [dayNumber]: objectId,
      },
    });
    return true;
  }

  completeDayClosure(dayNumber) {
    if (this.state.dayClosuresCompleted?.[dayNumber]) {
      return false;
    }
    const rewards = new Set(this.state.unlockedRewards);
    rewards.add(dayNumber);

    this.update({
      dayClosuresCompleted: {
        ...this.state.dayClosuresCompleted,
        [dayNumber]: true,
      },
      unlockedRewards: Array.from(rewards),
    });
    return true;
  }

  completeMission(missionId, answerValue = null) {
    const completed = new Set(this.state.completedMissions);
    completed.add(missionId);

    const updatedAnswers = { ...this.state.missionAnswers };
    if (answerValue !== null) {
      updatedAnswers[missionId] = answerValue;
    }

    this.update({
      completedMissions: Array.from(completed),
      missionAnswers: updatedAnswers,
    });
  }

  isMissionCompleted(missionId) {
    return this.state.completedMissions.includes(missionId);
  }

  unlockReward(levelId) {
    const rewards = new Set(this.state.unlockedRewards);
    rewards.add(levelId);
    this.set("unlockedRewards", Array.from(rewards));
  }

  registerHintUsage(missionId) {
    const currentCount = this.state.hintsUsed[missionId] || 0;
    this.set("hintsUsed", {
      ...this.state.hintsUsed,
      [missionId]: currentCount + 1,
    });
  }

  resetProgress() {
    this.state = {
      hasSeenWelcome: false,
      hasSeenIntro: false,
      activeLevelId: null,
      activeMissionId: null,
      initialNotesCompleted: { 1: false, 2: false, 3: false },
      objectStates: {},
      discoveredMissions: [],
      completedMissions: [],
      lastCompletedByDay: { 1: null, 2: null, 3: null },
      dayClosuresCompleted: { 1: false, 2: false, 3: false },
      finalInvitationSeen: false,
      missionAnswers: {},
      unlockedRewards: [],
      hintsUsed: {},
      finalResponse: null,
      audioMuted: this.state.audioMuted,
      devDayOverride: this.state.devDayOverride,
      hudExpanded: false,
      hudHintOpen: false,
    };
    this.notify();
  }

  subscribe(listener) {
    if (typeof listener === "function") {
      this.listeners.add(listener);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  notify() {
    const snapshot = this.getState();
    this.listeners.forEach((listener) => {
      try {
        listener(snapshot);
      } catch (error) {
        console.error("[Store] Listener error:", error);
      }
    });
  }
}

export const state = new Store();
