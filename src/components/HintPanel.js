// src/components/HintPanel.js
export class HintPanel {
  constructor({ hintText, isTouch = false, isOpen = false, onClose }) {
    this.hintText = hintText;
    this.isTouch = isTouch;
    this.isOpen = isOpen;
    this.onClose = onClose;
    this.element = null;
  }

  render() {
    const panel = document.createElement("aside");
    panel.className = `hud-hint-popover hud-interactive ${this.isOpen ? "is-open" : ""}`;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Pista y controles");
    panel.hidden = !this.isOpen;

    const controlsList = this.isTouch
      ? `
        <li><strong>Izquierda:</strong> desliza para caminar</li>
        <li><strong>Derecha:</strong> desliza para mirar</li>
        <li><strong>Notas y objetos:</strong> toca sobre ellos al acercarte</li>
      `
      : `
        <li><strong>W A S D:</strong> caminar · <strong>Shift:</strong> correr</li>
        <li><strong>Ratón:</strong> clic en la escena para mirar</li>
        <li><strong>Clic / E:</strong> abrir puertas, notas y objetos</li>
        <li><strong>Esc:</strong> soltar el ratón · <strong>Q:</strong> mostrar u ocultar tarjeta</li>
      `;

    panel.innerHTML = `
      <div class="hud-hint-header">
        <span class="hud-hint-badge">ORIENTACIÓN ACTUAL</span>
        <button type="button" class="hud-icon-close" id="hud-hint-close-btn" aria-label="Cerrar orientación">✕</button>
      </div>
      <p class="hud-hint-text">${this.hintText}</p>
      <div class="hud-controls-guide">
        <span class="hud-controls-title">Controles de exploración</span>
        <ul class="hud-controls-list">
          ${controlsList}
        </ul>
      </div>
    `;

    panel.querySelector("#hud-hint-close-btn").addEventListener("click", () => {
      this.setOpen(false);
      if (typeof this.onClose === "function") {
        this.onClose();
      }
    });

    this.element = panel;
    return panel;
  }

  setOpen(open) {
    this.isOpen = Boolean(open);
    if (this.element) {
      this.element.hidden = !this.isOpen;
      this.element.classList.toggle("is-open", this.isOpen);
    }
  }
}
