// src/screens/RewardScreen.js
import { CONFIG } from "../core/config.js";
import { router } from "../core/router.js";
import { getLevelReward } from "../game/rewards.js";
import { progression } from "../game/progression.js";
import { FlowerAnimation } from "../components/FlowerAnimation.js";

export class RewardScreen {
  constructor(params = {}) {
    this.levelNumber = params.levelNumber || 1;
    this.flowerAnimation = null;
  }

  async render() {
    const levelMeta = CONFIG.levelsMetadata.find(
      (l) => l.number === this.levelNumber,
    );
    const reward = getLevelReward(this.levelNumber);
    const canGoFinal = progression.canAccessFinalScreen();

    const screen = document.createElement("section");
    screen.className = "screen reward-screen";
    screen.setAttribute("aria-label", "Recompensa de capítulo");

    const flowerLayer = document.createElement("div");
    flowerLayer.className = "reward-flower-layer";
    this.flowerAnimation = new FlowerAnimation({
      petalCount: 22,
      flowerCount: 6,
    });
    flowerLayer.appendChild(this.flowerAnimation.render());

    const card = document.createElement("article");
    card.className = "reward-card glass-panel fade-in-up";
    card.innerHTML = `
      <span class="eyebrow-tag">${levelMeta.fullTitle} · COMPLETADO</span>
      <h1 class="display-title">${reward.title}</h1>
      <p class="reward-subtitle">${reward.subtitle}</p>
      <div class="reward-illustration-box">
        <div class="reward-emblem" aria-hidden="true">${reward.emblemSymbol}</div>
        <span class="reward-artifact-label">${reward.artifactLabel}</span>
      </div>
      <blockquote class="reward-quote">“${reward.quote}”</blockquote>
      <p class="reward-narrative">${reward.narrativeFragment}</p>
      <div class="reward-actions">
        <button type="button" class="btn-primary" id="reward-continue-btn">
          ${canGoFinal ? "DESCUBRIR INVITACIÓN FINAL" : "VOLVER AL CALENDARIO"}
        </button>
      </div>
    `;

    card.querySelector("#reward-continue-btn").addEventListener("click", () => {
      router.navigate(canGoFinal ? "final" : "levels");
    });

    screen.appendChild(flowerLayer);
    screen.appendChild(card);

    return screen;
  }

  async afterRender() {
    if (this.flowerAnimation) {
      this.flowerAnimation.playBurst();
    }
  }

  async unmount() {
    if (this.flowerAnimation) {
      this.flowerAnimation.destroy();
    }
  }
}
