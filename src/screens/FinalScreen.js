// src/screens/FinalScreen.js
import { CONFIG } from "../core/config.js";
import { router } from "../core/router.js";
import { progression } from "../game/progression.js";
import { FlowerAnimation } from "../components/FlowerAnimation.js";

export class FinalScreen {
  constructor() {
    this.flowerAnimation = null;
  }

  async render() {
    if (!progression.canAccessFinalScreen()) {
      router.navigate("levels");
      return document.createElement("div");
    }

    const { finalInvitation, finalLetter } = CONFIG.texts;

    const screen = document.createElement("section");
    screen.className = "screen final-screen";
    screen.setAttribute("aria-label", "Invitación final");

    const flowerLayer = document.createElement("div");
    flowerLayer.className = "final-flower-layer";
    this.flowerAnimation = new FlowerAnimation({
      flowerCount: 160,
      autoCleanup: true,
    });
    flowerLayer.appendChild(this.flowerAnimation.render());

    const letterCard = document.createElement("article");
    letterCard.className = "final-letter-card fade-in-up";

    const paragraphsHTML = finalLetter.paragraphs
      .map((p) => `<p class="letter-paragraph">${p}</p>`)
      .join("");

    letterCard.innerHTML = `
      <div class="final-topbar">
        <button type="button" class="btn-ghost btn-sm" id="final-back-btn">
          ← Jornadas
        </button>
        <span class="eyebrow-tag">${finalInvitation.eyebrow}</span>
      </div>

      <h1 class="display-title letter-heading">${finalInvitation.heading}</h1>
      <div class="letter-divider"></div>

      <div class="letter-body">
        ${paragraphsHTML}
        <p class="letter-paragraph">${finalInvitation.leadParagraph}</p>
      </div>

      <div class="invitation-box">
        <div class="final-invitation-plan">
          <div class="plan-detail-row">
            <span class="plan-detail-label">DÍA</span>
            <strong class="plan-detail-value">${finalInvitation.dayText}</strong>
          </div>
          <div class="plan-detail-row">
            <span class="plan-detail-label">HORA</span>
            <strong class="plan-detail-value">${finalInvitation.timeText}</strong>
          </div>
          <div class="plan-detail-row">
            <span class="plan-detail-label">LUGAR</span>
            <strong class="plan-detail-value">${finalInvitation.placeText}</strong>
          </div>
          <p class="plan-closing-line">${finalInvitation.closingLine}</p>
        </div>
        <p class="invitation-secondary-note">${finalInvitation.secondaryNote}</p>
      </div>
    `;

    letterCard
      .querySelector("#final-back-btn")
      .addEventListener("click", () => {
        router.navigate("levels");
      });

    screen.appendChild(flowerLayer);
    screen.appendChild(letterCard);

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
