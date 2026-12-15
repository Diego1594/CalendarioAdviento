// src/screens/WelcomeScreen.js
import { CONFIG } from "../core/config.js";
import { state } from "../core/state.js";
import { router } from "../core/router.js";
import { audioManager } from "../core/audio.js";
import { FlowerAnimation } from "../components/FlowerAnimation.js";
import { WelcomeCard } from "../components/WelcomeCard.js";

export class WelcomeScreen {
  constructor() {
    this.element = null;
    this.flowerAnimation = null;
    this.welcomeCard = null;
    this.timers = [];
  }

  async render() {
    const screen = document.createElement("section");
    screen.className = "screen welcome-screen";
    screen.setAttribute("aria-label", "Bienvenida");

    const backdrop = document.createElement("div");
    backdrop.className = "welcome-backdrop";
    backdrop.innerHTML = `
      <div class="architectural-stage-placeholder" aria-hidden="true">
        <div class="arch-grid-lines"></div>
        <div class="arch-light-beam"></div>
        <div class="arch-monolith arch-monolith--left"></div>
        <div class="arch-monolith arch-monolith--right"></div>
      </div>
    `;

    const flowerLayer = document.createElement("div");
    flowerLayer.className = "welcome-flower-layer";

    const cardLayer = document.createElement("div");
    cardLayer.className = "welcome-card-layer";

    screen.appendChild(backdrop);
    screen.appendChild(flowerLayer);
    screen.appendChild(cardLayer);

    this.flowerAnimation = new FlowerAnimation({
      flowerCount: 240,
    });
    flowerLayer.appendChild(this.flowerAnimation.render());

    this.welcomeCard = new WelcomeCard({
      greeting: CONFIG.texts.welcome.greeting,
      title: CONFIG.texts.welcome.title,
      description: CONFIG.texts.welcome.description,
      ctaLabel: CONFIG.texts.welcome.ctaLabel,
      onStart: () => this.handleStart(),
    });
    cardLayer.appendChild(this.welcomeCard.render());

    this.element = screen;
    return screen;
  }

  async afterRender() {
    // Momento 1: Explosión de flores al cargar
    this.flowerAnimation.playBurst();

    // Momento 2: Fondo pasa a estado desenfocado elegante
    const blurTimer = window.setTimeout(() => {
      if (this.element) {
        this.element.classList.add("is-blurred");
      }
    }, 650);

    // Momento 3: Tarjeta central se eleva lentamente desde la parte inferior
    const cardTimer = window.setTimeout(() => {
      if (this.welcomeCard) {
        this.welcomeCard.reveal();
      }
    }, 1050);

    this.timers.push(blurTimer, cardTimer);
  }

  // Momento 4: Transición suave hacia el selector de niveles e inicio de música
  async handleStart() {
    if (!this.element) {
      return;
    }

    audioManager.play();

    this.element.classList.add("is-exiting");
    if (this.welcomeCard) {
      this.welcomeCard.dismiss();
    }

    state.set("hasSeenWelcome", true);

    await new Promise((resolve) => {
      const exitTimer = window.setTimeout(resolve, 680);
      this.timers.push(exitTimer);
    });

    router.navigate("levels");
  }

  async unmount() {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers = [];
    if (this.flowerAnimation) {
      this.flowerAnimation.destroy();
    }
  }
}
