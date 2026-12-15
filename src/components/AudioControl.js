// src/components/AudioControl.js
import { state } from "../core/state.js";
import { audioManager } from "../core/audio.js";

export class AudioControl {
  constructor() {
    this.button = null;
    this.unsubscribe = null;
  }

  mount(container) {
    if (!container) {
      return;
    }

    const wrapper = document.createElement("div");
    wrapper.className = "audio-control-floating";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "audio-toggle-btn";
    button.setAttribute("aria-label", "Alternar sonido ambiental");
    button.setAttribute("title", "Ambiente sonoro");
    button.innerHTML = `<span class="audio-icon">♪</span><span class="audio-text">Silencio</span>`;

    button.addEventListener("click", () => this.toggle());

    wrapper.appendChild(button);
    container.appendChild(wrapper);
    this.button = button;

    this.unsubscribe = state.subscribe(() => {
      this.syncUI();
    });

    this.syncUI();
  }

  async toggle() {
    await audioManager.toggle();
    this.syncUI();
  }

  syncUI() {
    if (!this.button) {
      return;
    }
    const active = !state.get("audioMuted") && audioManager.isPlaying;
    this.button.classList.toggle("is-active", active);
    const textEl = this.button.querySelector(".audio-text");
    if (textEl) {
      textEl.textContent = active ? "Activo" : "Silencio";
    }
  }

  destroy() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }
}
