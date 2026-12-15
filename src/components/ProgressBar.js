// src/components/ProgressBar.js
export class ProgressBar {
  constructor({ completed = 0, total = 12, label = "", compact = false }) {
    this.completed = completed;
    this.total = Math.max(1, total);
    this.label = label;
    this.compact = compact;
  }

  render() {
    const wrapper = document.createElement("div");
    wrapper.className = `progress-bar-component ${this.compact ? "progress-bar--compact" : ""}`;

    const percentage = Math.min(
      100,
      Math.round((this.completed / this.total) * 100),
    );

    wrapper.innerHTML = `
      <div class="progress-bar-header">
        <span class="progress-bar-label">${this.label}</span>
        <span class="progress-bar-percentage">${percentage}%</span>
      </div>
      <div
        class="progress-bar-track"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="${this.total}"
        aria-valuenow="${this.completed}"
      >
        <div class="progress-bar-fill" style="width: ${percentage}%"></div>
      </div>
    `;

    return wrapper;
  }
}
