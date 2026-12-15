// src/components/WelcomeCard.js
export class WelcomeCard {
  constructor({ greeting, title, description, ctaLabel, onStart }) {
    this.greeting = greeting;
    this.title = title;
    this.description = description;
    this.ctaLabel = ctaLabel;
    this.onStart = onStart;
    this.element = null;
  }

  render() {
    const card = document.createElement("article");
    card.className = "welcome-card";
    card.setAttribute("role", "region");
    card.setAttribute("aria-labelledby", "welcome-card-title");

    card.innerHTML = `
      <div class="welcome-card-ornament welcome-card-ornament--top" aria-hidden="true">
        <svg viewBox="0 0 120 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M10 18H46" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
          <path d="M74 18H110" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
          <circle cx="60" cy="18" r="4" fill="#9670BD"/>
          <ellipse cx="60" cy="9" rx="3" ry="5" fill="#B9A0D5" opacity="0.85"/>
          <ellipse cx="60" cy="27" rx="3" ry="5" fill="#B9A0D5" opacity="0.85"/>
          <ellipse cx="51" cy="18" rx="5" ry="3" fill="#D5C0E8" opacity="0.9"/>
          <ellipse cx="69" cy="18" rx="5" ry="3" fill="#D5C0E8" opacity="0.9"/>
        </svg>
      </div>

      <p class="welcome-greeting">${this.greeting}</p>
      <h1 id="welcome-card-title" class="welcome-title">${this.title}</h1>
      <div class="welcome-divider"></div>
      <p class="welcome-description">${this.description}</p>

      <div class="welcome-actions">
        <button type="button" class="btn-primary welcome-start-btn" id="welcome-start-btn">
          <span>${this.ctaLabel}</span>
          <span class="btn-arrow" aria-hidden="true">→</span>
        </button>
      </div>

      <div class="welcome-card-corner welcome-card-corner--bl" aria-hidden="true"></div>
      <div class="welcome-card-corner welcome-card-corner--tr" aria-hidden="true"></div>
    `;

    const button = card.querySelector("#welcome-start-btn");
    button.addEventListener("click", () => {
      if (typeof this.onStart === "function") {
        this.onStart();
      }
    });

    this.element = card;
    return card;
  }

  reveal() {
    if (this.element) {
      this.element.classList.add("is-visible");
    }
  }

  dismiss() {
    if (this.element) {
      this.element.classList.remove("is-visible");
      this.element.classList.add("is-dismissed");
    }
  }
}
