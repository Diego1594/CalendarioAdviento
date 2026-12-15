// src/screens/MissionScreen.js
import { CONFIG } from "../core/config.js";
import { state } from "../core/state.js";
import { calendar } from "../core/calendar.js";
import { router } from "../core/router.js";
import {
  getMissionsByLevel,
  getInitialNoteForDay,
  getDayClosureForDay,
} from "../game/missions.js";
import { validateSequentialInteraction } from "../game/answers.js";
import { progression } from "../game/progression.js";
import { ProgressBar } from "../components/ProgressBar.js";
import { MissionCard } from "../components/MissionCard.js";
import { HintPanel } from "../components/HintPanel.js";
import { FlowerAnimation } from "../components/FlowerAnimation.js";

export class MissionScreen {
  constructor(params = {}) {
    this.levelNumber = params.levelNumber || 1;
    this.element = null;
    this.missionCard = null;
    this.hintPanel = null;
    this.flowerAnimation = null;
    this.house = null;
    this.isTouch = window.matchMedia("(pointer: coarse)").matches;
    this.activeCardPayload = null;
    this.isHintOpen = false;
    this._interactionLock = false;
    this._doorHintBase = "";
    this._targetInteractionHint = "";
    this._onKeyDown = this.handleGlobalKeyDown.bind(this);
  }

  async render() {
    if (!calendar.isLevelUnlocked(this.levelNumber)) {
      router.navigate("levels");
      return document.createElement("div");
    }

    document.body.classList.add("is-mission-fullscreen");

    const screen = document.createElement("section");
    screen.className = "mission-fullscreen-stage";
    screen.setAttribute("aria-label", "Exploración de jornada");

    screen.innerHTML = `
      <div class="house-walk-viewport" id="house-walk-host"></div>
      <div class="house-fallback-backdrop" id="house-fallback-host" hidden>
        <div class="fallback-message glass-panel">
          <span class="eyebrow-tag">RECORRIDO GUIADO</span>
          <p>El visor 3D no está disponible en este navegador, pero puedes avanzar paso a paso desde los controles de esta jornada.</p>
          <button type="button" class="btn-primary btn-sm" id="fallback-interact-btn" style="margin-top:0.85rem;">
            DESCUBRIR SIGUIENTE PISTA
          </button>
        </div>
      </div>

      <div class="mission-hud-overlay" id="mission-hud-root"></div>

      <div class="hud-touch-joystick" id="hud-joy-base" aria-hidden="true">
        <div class="hud-touch-knob" id="hud-joy-knob"></div>
      </div>
    `;

    const fallbackBtn = screen.querySelector("#fallback-interact-btn");
    if (fallbackBtn) {
      fallbackBtn.addEventListener("click", () => {
        const expectedId = this._getExpectedInteractableId();
        if (expectedId) {
          this.handleSceneInteract(expectedId);
        }
      });
    }

    this.element = screen;
    this.renderHud();
    return screen;
  }

  _getExpectedInteractableId() {
    const seq = progression.getDaySequenceState(this.levelNumber);
    if (!seq.noteCompleted) {
      return getInitialNoteForDay(this.levelNumber).id;
    }
    if (seq.nextAvailableMission) {
      return seq.nextAvailableMission.id;
    }
    return null;
  }

  renderHud() {
    if (!this.element) return;
    const hudRoot = this.element.querySelector("#mission-hud-root");
    if (!hudRoot) return;

    const levelMeta = CONFIG.levelsMetadata.find(
      (l) => l.number === this.levelNumber,
    );
    const levelProgress = progression.getLevelProgress(this.levelNumber);
    const seq = progression.getDaySequenceState(this.levelNumber);

    hudRoot.innerHTML = "";

    // 1. Panel de progreso discreto (sin revelar nombres ni ubicaciones futuras)
    const topDock = document.createElement("header");
    topDock.className = "hud-top-dock hud-interactive";

    const topRow = document.createElement("div");
    topRow.className = "hud-top-row";
    topRow.innerHTML = `
      <button type="button" class="hud-pill-btn" id="hud-back-levels-btn">← Jornadas</button>
      <span class="hud-level-code">${levelMeta.code}</span>
      <button type="button" class="hud-pill-btn" id="hud-camera-toggle-btn" title="Alternar vista interior / exterior">
        Vista exterior
      </button>
    `;

    const progressHolder = document.createElement("div");
    progressHolder.className = "hud-progress-holder";
    const progressBar = new ProgressBar({
      completed: levelProgress.completed,
      total: levelProgress.total,
      label: `${levelProgress.completed} de ${levelProgress.total} descubrimientos`,
      compact: true,
    });
    progressHolder.appendChild(progressBar.render());

    // Indicadores anónimos de los 4 pasos de la jornada
    const stepsRow = document.createElement("div");
    stepsRow.className = "hud-sequence-dots";
    seq.missions.forEach((m, idx) => {
      const dot = document.createElement("div");
      dot.className = `hud-seq-step is-${m.status}`;
      dot.innerHTML = `
        <span class="hud-seq-index">0${idx + 1}</span>
        <span class="hud-seq-state">${
          m.status === "completed"
            ? "Descubierto"
            : m.status === "available" || m.status === "discovered"
              ? "En búsqueda"
              : "Oculto"
        }</span>
      `;
      stepsRow.appendChild(dot);
    });

    topDock.appendChild(topRow);
    topDock.appendChild(progressHolder);
    topDock.appendChild(stepsRow);

    // 2. Tarjeta contextual activa + botón "?" de pista/controles
    const missionCluster = document.createElement("div");
    missionCluster.className = "hud-mission-cluster";

    if (!this.activeCardPayload) {
      const floatingHelpRow = document.createElement("div");
      floatingHelpRow.className = "hud-floating-clue-bar hud-interactive";
      floatingHelpRow.innerHTML = `
        <span class="hud-active-objective-label">
          ${
            !seq.noteCompleted
              ? "Acércate a la nota en la puerta principal"
              : seq.isDayComplete
                ? "Jornada completada"
                : "Explora la casa siguiendo la pista actual"
          }
        </span>
        <button
          type="button"
          class="hud-help-circle-btn ${this.isHintOpen ? "is-active" : ""}"
          id="hud-standalone-help-btn"
          aria-label="Ver pista y controles"
          title="Pista y controles"
        >?</button>
      `;
      floatingHelpRow
        .querySelector("#hud-standalone-help-btn")
        .addEventListener("click", () => {
          this._toggleHintPanel();
        });
      missionCluster.appendChild(floatingHelpRow);
    } else {
      this.missionCard = new MissionCard({
        cardData: this.activeCardPayload,
        isHintOpen: this.isHintOpen,
        onToggleHint: () => this._toggleHintPanel(),
        onContinue: () => this.handleCardContinue(),
        onClose: () => this.closeContextualCard(),
      });
      missionCluster.appendChild(this.missionCard.render());
    }

    const currentClue =
      progression.getCurrentClueForDay(this.levelNumber) ||
      getInitialNoteForDay(this.levelNumber).nextClueText;

    this.hintPanel = new HintPanel({
      hintText: currentClue,
      isTouch: this.isTouch,
      isOpen: this.isHintOpen,
      onClose: () => {
        this.isHintOpen = false;
        if (this.missionCard) this.missionCard.setHintActive(false);
        const standaloneBtn = this.element?.querySelector(
          "#hud-standalone-help-btn",
        );
        if (standaloneBtn) standaloneBtn.classList.remove("is-active");
      },
    });
    missionCluster.appendChild(this.hintPanel.render());

    // 3. Avisos discretos inferiores de la casa
    const bottomHints = document.createElement("div");
    bottomHints.className = "hud-bottom-hints";
    bottomHints.innerHTML = `
      <div class="hud-door-hint" id="hud-door-hint" hidden></div>
      <div class="hud-controls-hint" id="hud-controls-hint"></div>
    `;

    hudRoot.appendChild(topDock);
    hudRoot.appendChild(missionCluster);
    hudRoot.appendChild(bottomHints);

    topRow
      .querySelector("#hud-back-levels-btn")
      .addEventListener("click", () => {
        router.navigate("levels");
      });

    const camBtn = topRow.querySelector("#hud-camera-toggle-btn");
    camBtn.addEventListener("click", () => {
      if (!this.house || !this.house.ready) return;
      if (this.house.mode === "walk") {
        this.house.leaveExploration();
        camBtn.textContent = "Entrar a la casa";
      } else {
        this.house.enterExploration();
        camBtn.textContent = "Vista exterior";
      }
    });

    this._renderBottomDoorHint();
  }

  _toggleHintPanel() {
    this.isHintOpen = !this.isHintOpen;
    if (this.isHintOpen && this.house) {
      this.house.releasePointerLock();
    }
    if (this.hintPanel) {
      this.hintPanel.setOpen(this.isHintOpen);
    }
    if (this.missionCard) {
      this.missionCard.setHintActive(this.isHintOpen);
    }
    const standaloneBtn = this.element?.querySelector(
      "#hud-standalone-help-btn",
    );
    if (standaloneBtn) {
      standaloneBtn.classList.toggle("is-active", this.isHintOpen);
    }
  }

  _renderBottomDoorHint() {
    const doorHintEl = this.element?.querySelector("#hud-door-hint");
    if (!doorHintEl) return;
    const text = this._targetInteractionHint || this._doorHintBase;
    doorHintEl.textContent = text || "";
    doorHintEl.hidden = !text;
  }

  async afterRender() {
    window.addEventListener("keydown", this._onKeyDown);

    const walkHost = this.element.querySelector("#house-walk-host");
    const fallbackHost = this.element.querySelector("#house-fallback-host");
    const joyBase = this.element.querySelector("#hud-joy-base");
    const joyKnob = this.element.querySelector("#hud-joy-knob");
    const controlsHintEl = this.element.querySelector("#hud-controls-hint");

    this.house = router.getHouseScene();
    if (!this.house) {
      if (fallbackHost) fallbackHost.hidden = false;
      return;
    }

    this.house.updateCallbacks({
      walkHost,
      joyBase,
      joyKnob,
      onDoorHint: (text) => {
        this._doorHintBase = text || "";
        this._renderBottomDoorHint();
      },
      onControlsHint: (text) => {
        if (!controlsHintEl) return;
        controlsHintEl.textContent = text || "";
      },
      onObjetivoCercano: (id) => {
        this._handleSceneProximityOrGaze(id);
      },
      onObjetivoMirado: (id) => {
        this._handleSceneProximityOrGaze(id);
      },
      onObjetivoInteractuado: (id) => {
        this.handleSceneInteract(id);
      },
      onError: () => {
        if (fallbackHost) fallbackHost.hidden = false;
      },
    });

    const loaded = await this.house.load();
    if (!loaded || this.house.failed) {
      if (fallbackHost) fallbackHost.hidden = false;
      return;
    }

    this._registerDayPropsInHouse();
    this.house.start();
    // Inicia frente a la puerta principal sin tarjeta automática abierta
    this.house.enterExploration();
    this._syncHousePropsVisibility();
  }

  _registerDayPropsInHouse() {
    if (!this.house) return;
    const initialNote = getInitialNoteForDay(this.levelNumber);
    const levelMissions = getMissionsByLevel(this.levelNumber);

    const items = [
      {
        id: initialNote.id,
        isMainDoorNote: true,
        radio: 2.6,
        estado: state.isInitialNoteCompleted(this.levelNumber)
          ? "completed"
          : "available",
      },
      ...levelMissions.map((m) => ({
        id: m.id,
        placement: m.placement,
        radio: 2.35,
        estado: "locked",
      })),
    ];

    this.house.registrarObjetivos(items);
  }

  _syncHousePropsVisibility() {
    if (!this.house) return;
    const initialNote = getInitialNoteForDay(this.levelNumber);
    const seq = progression.getDaySequenceState(this.levelNumber);

    const visibilityMap = {
      [initialNote.id]: seq.noteCompleted ? "completed" : "available",
    };

    seq.missions.forEach((m) => {
      visibilityMap[m.id] =
        m.status === "available" || m.status === "discovered"
          ? "available"
          : "locked";
    });

    this.house.configurarEstadosObjetivos(visibilityMap);
  }

  _handleSceneProximityOrGaze(id) {
    if (!id) {
      this._targetInteractionHint = "";
      this._renderBottomDoorHint();
      return;
    }

    const expectedId = this._getExpectedInteractableId();
    if (id !== expectedId) {
      this._targetInteractionHint = "";
      this._renderBottomDoorHint();
      return;
    }

    const isNote = id.startsWith("note-day-");
    this._targetInteractionHint = this.isTouch
      ? isNote
        ? "Toca la nota en la puerta principal para leerla"
        : "Toca el detalle iluminado para descubrirlo"
      : isNote
        ? "Presiona E o haz clic sobre la nota de la puerta principal"
        : "Presiona E o haz clic para descubrir este objeto";
    this._renderBottomDoorHint();
  }

  handleSceneInteract(interactedId) {
    if (this._interactionLock || this.activeCardPayload) {
      return;
    }

    const expectedId = this._getExpectedInteractableId();
    const validation = validateSequentialInteraction(expectedId, interactedId);
    if (!validation.isValid) {
      return;
    }

    this._interactionLock = true;
    this._targetInteractionHint = "";
    this._renderBottomDoorHint();

    if (this.house) {
      this.house.enfocarObjetivo(interactedId);
      this.house.releasePointerLock();
    }

    const initialNote = getInitialNoteForDay(this.levelNumber);
    if (interactedId === initialNote.id) {
      this.activeCardPayload = {
        type: "initial_note",
        targetId: initialNote.id,
        eyebrow: initialNote.eyebrow,
        title: initialNote.title,
        message: initialNote.message,
        nextClueTitle: initialNote.nextClueTitle,
        nextClueText: initialNote.nextClueText,
        ctaLabel: "COMENZAR BÚSQUEDA",
      };
      this.renderHud();
      this._interactionLock = false;
      return;
    }

    const levelMissions = getMissionsByLevel(this.levelNumber);
    const missionIndex = levelMissions.findIndex((m) => m.id === interactedId);
    const mission = levelMissions[missionIndex];

    if (!mission) {
      this._interactionLock = false;
      return;
    }

    state.discoverObject(mission.id);

    const isLastOfDay = missionIndex === levelMissions.length - 1;
    this.activeCardPayload = {
      type: "object_discovery",
      targetId: mission.id,
      missionIndex,
      isLastOfDay,
      eyebrow: `JORNADA 0${this.levelNumber} · HALLAZGO 0${mission.number} · ${mission.category}`,
      title: mission.title,
      message: mission.discoveryMessage,
      nextClueTitle: isLastOfDay
        ? "Último hallazgo de la jornada"
        : `Pista · Objeto 0${mission.number + 1}`,
      nextClueText: isLastOfDay
        ? "Has encontrado los cuatro elementos ocultos de hoy."
        : mission.nextClue,
      ctaLabel: isLastOfDay ? "VER CIERRE DE JORNADA" : "CONTINUAR RECORRIDO",
    };

    this.renderHud();
    this._interactionLock = false;
  }

  handleCardContinue() {
    if (!this.activeCardPayload) return;
    const payload = this.activeCardPayload;
    const levelMissions = getMissionsByLevel(this.levelNumber);

    if (payload.type === "initial_note") {
      const firstMission = levelMissions[0] || null;
      state.completeInitialNote(
        this.levelNumber,
        firstMission ? firstMission.id : null,
      );
      this.activeCardPayload = null;
      this._syncHousePropsVisibility();
      this.renderHud();
      if (this.house) this.house.requestPointerLock();
      return;
    }

    if (payload.type === "object_discovery") {
      const nextMission = levelMissions[payload.missionIndex + 1] || null;
      state.completeSequentialObject(
        this.levelNumber,
        payload.targetId,
        nextMission ? nextMission.id : null,
      );
      this._syncHousePropsVisibility();

      if (payload.isLastOfDay) {
        const closure = getDayClosureForDay(this.levelNumber);
        state.completeDayClosure(this.levelNumber);

        if (this.levelNumber === 3 && progression.canAccessFinalScreen()) {
          this._triggerFinalInvitationCard();
          return;
        }

        this.activeCardPayload = {
          type: "day_closure",
          eyebrow: closure.eyebrow,
          title: closure.title,
          message: closure.message,
          ctaLabel: "VOLVER A LAS JORNADAS",
        };
        this.renderHud();
        return;
      }

      this.activeCardPayload = null;
      this.renderHud();
      if (this.house) this.house.requestPointerLock();
      return;
    }

    if (payload.type === "day_closure") {
      this.activeCardPayload = null;
      router.navigate("levels");
      return;
    }

    if (payload.type === "final_invitation") {
      state.set("finalInvitationSeen", true);
      this.activeCardPayload = null;
      router.navigate("final");
    }
  }

  _triggerFinalInvitationCard() {
    const { finalInvitation } = CONFIG.texts;

    if (this.element && !this.flowerAnimation) {
      this.flowerAnimation = new FlowerAnimation({
        flowerCount: 140,
        autoCleanup: true,
      });
      this.element.appendChild(this.flowerAnimation.render());
      this.flowerAnimation.playBurst();
    }

    this.activeCardPayload = {
      type: "final_invitation",
      eyebrow: finalInvitation.eyebrow,
      title: finalInvitation.heading,
      message: finalInvitation.leadParagraph,
      invitationDetails: {
        dayText: finalInvitation.dayText,
        timeText: finalInvitation.timeText,
        placeText: finalInvitation.placeText,
        closingLine: finalInvitation.closingLine,
      },
      ctaLabel: "GUARDAR INVITACIÓN",
    };

    this.renderHud();
  }

  closeContextualCard() {
    if (!this.activeCardPayload) return;
    // Si cierra una tarjeta de descubrimiento sin haber pulsado continuar, consolida el avance para no perderlo
    if (
      this.activeCardPayload.type === "initial_note" ||
      this.activeCardPayload.type === "object_discovery"
    ) {
      this.handleCardContinue();
      return;
    }
    this.activeCardPayload = null;
    this.renderHud();
    if (this.house) {
      this.house.requestPointerLock();
    }
  }

  handleGlobalKeyDown(event) {
    const activeEl = document.activeElement;
    const isTyping =
      activeEl &&
      (activeEl.tagName === "INPUT" ||
        activeEl.tagName === "TEXTAREA" ||
        activeEl.isContentEditable);

    if (isTyping) return;

    if (event.code === "KeyQ") {
      event.preventDefault();
      if (this.activeCardPayload) {
        this.closeContextualCard();
      } else {
        this._toggleHintPanel();
      }
    }
  }

  async unmount() {
    window.removeEventListener("keydown", this._onKeyDown);
    document.body.classList.remove("is-mission-fullscreen");

    if (this.flowerAnimation) {
      this.flowerAnimation.destroy();
      this.flowerAnimation = null;
    }

    if (this.house) {
      if (this.house.mode === "walk") {
        this.house.leaveExploration();
      }
      this.house.stop();
      const preloadHost = document.getElementById("house-preload-host");
      if (preloadHost && this.house.dom) {
        preloadHost.appendChild(this.house.dom);
      }
    }

    this.element = null;
  }
}
