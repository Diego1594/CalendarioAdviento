// src/components/LevelCard.js
export class LevelCard {
  constructor({
    level,
    status,
    progress,
    animationDelay = 0,
    onEnter,
    onViewReward,
  }) {
    this.level = level;
    this.status = status;
    this.progress = progress;
    this.animationDelay = animationDelay;
    this.onEnter = onEnter;
    this.onViewReward = onViewReward;
  }

  render() {
    const card = document.createElement("article");
    const isUnlocked = this.status.unlocked;
    const isComplete = this.progress.isComplete;

    card.className = `level-card level-card--${this.level.accentTone} ${
      isUnlocked ? "is-unlocked" : "is-locked"
    } ${isComplete ? "is-completed" : ""}`;
    card.style.animationDelay = `${this.animationDelay}ms`;

    const percentage = Math.round(
      (this.progress.completed / this.progress.total) * 100,
    );

    card.innerHTML = `
      <div class="level-card-header">
        <span class="level-code">${this.level.code}</span>
        <span class="level-status-pill ${isUnlocked ? "status-available" : "status-locked"}">
          ${isComplete ? "COMPLETADO" : this.status.statusLabel}
        </span>
      </div>

      <h2 class="level-card-title">${this.level.fullTitle}</h2>
      <p class="level-card-description">${this.level.description}</p>

      <div class="level-card-progress">
        <div class="level-progress-meta">
          <span>Progreso</span>
          <strong>${this.progress.completed}/${this.progress.total} misiones</strong>
        </div>
        <div class="level-mini-track">
          <div class="level-mini-fill" style="width: ${percentage}%"></div>
        </div>
      </div>

      <div class="level-card-footer">
        ${
          isUnlocked
            ? `
              <button type="button" class="btn-primary level-enter-btn">
                ENTRAR AL NIVEL
              </button>
              ${
                isComplete
                  ? `<button type="button" class="btn-ghost btn-sm level-reward-btn">Ver recompensa</button>`
                  : ""
              }
            `
            : `
              <div class="level-locked-notice">
                <span class="lock-icon" aria-hidden="true">❖</span>
                <p>${this.status.lockedMessage}</p>
                <small class="unlock-date-hint">Apertura: ${this.status.formattedUnlockDate}</small>
              </div>
            `
        }
      </div>
    `;

    if (isUnlocked) {
      const enterBtn = card.querySelector(".level-enter-btn");
      enterBtn.addEventListener("click", () => {
        if (typeof this.onEnter === "function") {
          this.onEnter(this.level);
        }
      });

      const rewardBtn = card.querySelector(".level-reward-btn");
      if (rewardBtn && typeof this.onViewReward === "function") {
        rewardBtn.addEventListener("click", () => {
          this.onViewReward(this.level);
        });
      }
    }

    return card;
  }
}
