// src/components/MissionCard.js
export class MissionCard {
  constructor({
    cardData = null,
    isHintOpen = false,
    onToggleHint,
    onContinue,
    onClose,
  }) {
    this.cardData = cardData;
    this.isHintOpen = isHintOpen;
    this.onToggleHint = onToggleHint;
    this.onContinue = onContinue;
    this.onClose = onClose;
    this.element = null;
    this.isLockedAction = false;
  }

  render() {
    const wrapper = document.createElement("div");
    wrapper.className = "hud-contextual-slot";

    if (!this.cardData) {
      this.element = wrapper;
      return wrapper;
    }

    const {
      type, // 'initial_note' | 'object_discovery' | 'day_closure' | 'final_invitation'
      eyebrow,
      title,
      message,
      nextClueTitle,
      nextClueText,
      ctaLabel = "CONTINUAR",
      invitationDetails = null,
    } = this.cardData;

    const card = document.createElement("article");
    card.className = `hud-contextual-card hud-interactive is-entering hud-card--${type}`;
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-labelledby", "contextual-card-title");

    const invitationBlock =
      type === "final_invitation" && invitationDetails
        ? `
          <div class="final-invitation-plan">
            <div class="plan-detail-row">
              <span class="plan-detail-label">DÍA</span>
              <strong class="plan-detail-value">${invitationDetails.dayText}</strong>
            </div>
            <div class="plan-detail-row">
              <span class="plan-detail-label">HORA</span>
              <strong class="plan-detail-value">${invitationDetails.timeText}</strong>
            </div>
            <div class="plan-detail-row">
              <span class="plan-detail-label">LUGAR</span>
              <strong class="plan-detail-value">${invitationDetails.placeText}</strong>
            </div>
            <p class="plan-closing-line">${invitationDetails.closingLine}</p>
          </div>
        `
        : "";

    const clueBlock = nextClueText
      ? `
        <div class="hud-next-clue-box">
          <span class="hud-next-clue-label">${nextClueTitle || "PISTA PARA EL SIGUIENTE HALLAZGO"}</span>
          <p class="hud-next-clue-text">${nextClueText}</p>
        </div>
      `
      : "";

    card.innerHTML = `
      <div class="hud-card-topbar">
        <span class="mission-category-badge">${eyebrow}</span>
        <div class="hud-mission-header-actions">
          <button
            type="button"
            class="hud-help-circle-btn ${this.isHintOpen ? "is-active" : ""}"
            id="hud-help-btn"
            aria-label="Abrir pista y controles"
            aria-expanded="${this.isHintOpen ? "true" : "false"}"
            title="Pista y controles"
          >?</button>
          <button
            type="button"
            class="hud-icon-close"
            id="hud-card-close-btn"
            aria-label="Cerrar tarjeta"
            title="Cerrar tarjeta (Q)"
          >✕</button>
        </div>
      </div>

      <h2 id="contextual-card-title" class="hud-contextual-title">${title}</h2>
      <p class="hud-contextual-message">${message}</p>

      ${invitationBlock}
      ${clueBlock}

      <div class="hud-contextual-actions">
        <button type="button" class="btn-primary btn-sm" id="hud-contextual-continue-btn">
          ${ctaLabel}
        </button>
      </div>
    `;

    const helpBtn = card.querySelector("#hud-help-btn");
    helpBtn.addEventListener("click", () => {
      if (typeof this.onToggleHint === "function") {
        this.onToggleHint();
      }
    });

    const closeBtn = card.querySelector("#hud-card-close-btn");
    closeBtn.addEventListener("click", () => {
      if (typeof this.onClose === "function") {
        this.onClose();
      }
    });

    const continueBtn = card.querySelector("#hud-contextual-continue-btn");
    continueBtn.addEventListener("click", () => {
      if (this.isLockedAction) return;
      this.isLockedAction = true;
      continueBtn.disabled = true;
      if (typeof this.onContinue === "function") {
        this.onContinue();
      }
    });

    wrapper.appendChild(card);
    this.element = wrapper;
    return wrapper;
  }

  setHintActive(active) {
    this.isHintOpen = Boolean(active);
    if (!this.element) return;
    const helpBtn = this.element.querySelector("#hud-help-btn");
    if (helpBtn) {
      helpBtn.classList.toggle("is-active", this.isHintOpen);
      helpBtn.setAttribute("aria-expanded", String(this.isHintOpen));
    }
  }
}
