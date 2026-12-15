// src/screens/IntroductionScreen.js
import { CONFIG } from "../core/config.js";
import { state } from "../core/state.js";
import { router } from "../core/router.js";

export class IntroductionScreen {
  constructor() {
    this.element = null;
  }

  async render() {
    const screen = document.createElement("section");
    screen.className = "screen introduction-screen fade-in-up";
    screen.setAttribute("aria-label", "Introducción");

    const { eyebrow, title, paragraphs, ctaLabel } = CONFIG.texts.introduction;

    const paragraphsHTML = paragraphs
      .map((text) => `<p class="intro-paragraph">${text}</p>`)
      .join("");

    screen.innerHTML = `
      <div class="intro-container glass-panel">
        <span class="eyebrow-tag">${eyebrow}</span>
        <h1 class="display-title">${title}</h1>
        <div class="intro-divider"></div>
        <div class="intro-body">
          ${paragraphsHTML}
        </div>
        <p class="intro-preload-status" id="intro-preload-status" aria-live="polite"></p>
        <div class="intro-actions">
          <button type="button" class="btn-primary" id="intro-continue-btn">
            ${ctaLabel}
          </button>
        </div>
      </div>
    `;

    const continueBtn = screen.querySelector("#intro-continue-btn");
    continueBtn.addEventListener("click", () => {
      state.set("hasSeenIntro", true);
      router.navigate("levels");
    });

    this.element = screen;
    return screen;
  }

  async afterRender() {
    const house = router.getHouseScene();
    const statusEl = this.element?.querySelector("#intro-preload-status");
    if (house) {
      house.updateCallbacks({
        onStatus: (text) => {
          if (statusEl) statusEl.textContent = text;
        },
      });
      house.load();
    }
  }

  async unmount() {
    this.element = null;
  }
}
