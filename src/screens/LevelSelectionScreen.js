// src/screens/LevelSelectionScreen.js
import { CONFIG } from "../core/config.js";
import { state } from "../core/state.js";
import { calendar } from "../core/calendar.js";
import { router } from "../core/router.js";
import { progression } from "../game/progression.js";
import { LevelCard } from "../components/LevelCard.js";
import { ProgressBar } from "../components/ProgressBar.js";

export class LevelSelectionScreen {
  constructor() {
    this.element = null;
  }

  async render() {
    const screen = document.createElement("section");
    screen.className = "screen levels-screen";
    screen.setAttribute("aria-label", "Selector de niveles");

    const overall = progression.getOverallProgress();
    const canOpenFinal = progression.canAccessFinalScreen();

    const header = document.createElement("header");
    header.className = "levels-header fade-in-up";
    header.innerHTML = `
      <div class="levels-top-bar">
        <button type="button" class="btn-ghost btn-sm" id="back-to-welcome-btn">
          ← Bienvenida
        </button>
        <span class="recipient-badge">${CONFIG.recipientName}</span>
        <button type="button" class="btn-ghost btn-sm" id="open-intro-btn">
          Prólogo
        </button>
      </div>
      <p class="eyebrow-tag">${CONFIG.appTitle}</p>
      <h1 class="display-title">${CONFIG.texts.levels.title}</h1>
      <p class="section-subtitle">${CONFIG.texts.levels.subtitle}</p>
    `;

    const progressContainer = document.createElement("div");
    progressContainer.className = "levels-overall-progress fade-in-up";
    const progressBar = new ProgressBar({
      completed: overall.completed,
      total: overall.total,
      label: `Misiones completadas: ${overall.completed}/${overall.total}`,
    });
    progressContainer.appendChild(progressBar.render());

    const cardsGrid = document.createElement("div");
    cardsGrid.className = "levels-grid";

    CONFIG.levelsMetadata.forEach((levelMeta, index) => {
      const status = calendar.getLevelStatus(levelMeta.number);
      const levelProgress = progression.getLevelProgress(levelMeta.number);

      const levelCard = new LevelCard({
        level: levelMeta,
        status,
        progress: levelProgress,
        animationDelay: index * 120,
        onEnter: (selectedLevel) => {
          state.set("activeLevelId", selectedLevel.id);
          router.navigate("mission", { levelNumber: selectedLevel.number });
        },
        onViewReward: (selectedLevel) => {
          router.navigate("reward", { levelNumber: selectedLevel.number });
        },
      });

      cardsGrid.appendChild(levelCard.render());
    });

    const epilogueBanner = document.createElement("div");
    epilogueBanner.className = `final-unlock-banner ${canOpenFinal ? "is-ready" : "is-locked"}`;
    epilogueBanner.innerHTML = `
      <div class="final-banner-content">
        <span class="eyebrow-tag">${CONFIG.texts.levels.finalCardTitle}</span>
        <p class="final-banner-text">
          ${canOpenFinal ? CONFIG.texts.levels.finalCardUnlocked : CONFIG.texts.levels.finalCardLocked}
        </p>
      </div>
      <button
        type="button"
        class="btn-primary"
        id="open-final-btn"
        ${canOpenFinal ? "" : "disabled"}
      >
        ${canOpenFinal ? "ABRIR CARTA FINAL" : "BLOQUEADO"}
      </button>
    `;

    screen.appendChild(header);
    screen.appendChild(progressContainer);
    screen.appendChild(cardsGrid);
    screen.appendChild(epilogueBanner);

    if (CONFIG.calendar.enableDevControls) {
      screen.appendChild(this.renderDevToolbar());
    }

    header
      .querySelector("#back-to-welcome-btn")
      .addEventListener("click", () => {
        router.navigate("welcome");
      });

    header.querySelector("#open-intro-btn").addEventListener("click", () => {
      router.navigate("introduction");
    });

    const finalBtn = epilogueBanner.querySelector("#open-final-btn");
    if (canOpenFinal) {
      finalBtn.addEventListener("click", () => {
        router.navigate("final");
      });
    }

    this.element = screen;
    return screen;
  }

  renderDevToolbar() {
    const bar = document.createElement("aside");
    bar.className = "dev-calendar-toolbar";
    const activeOverride = state.get("devDayOverride");

    bar.innerHTML = `
      <span class="dev-toolbar-label">Modo Desarrollo (Simulación de Fecha):</span>
      <div class="dev-toolbar-actions">
        <button type="button" class="btn-dev ${activeOverride === null ? "is-active" : ""}" data-day="real">Fecha Real</button>
        <button type="button" class="btn-dev ${activeOverride === 1 ? "is-active" : ""}" data-day="1">Día 1</button>
        <button type="button" class="btn-dev ${activeOverride === 2 ? "is-active" : ""}" data-day="2">Día 2</button>
        <button type="button" class="btn-dev ${activeOverride === 3 ? "is-active" : ""}" data-day="3">Día 3</button>
        <button type="button" class="btn-dev btn-dev--danger" data-action="reset">Reiniciar Progreso</button>
      </div>
    `;

    bar.querySelectorAll("[data-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-day");
        state.set("devDayOverride", val === "real" ? null : Number(val));
        router.navigate("levels");
      });
    });

    bar.querySelector('[data-action="reset"]').addEventListener("click", () => {
      state.resetProgress();
      router.navigate("levels");
    });

    return bar;
  }

  async unmount() {
    this.element = null;
  }
}
