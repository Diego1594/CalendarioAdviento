// src/components/FlowerAnimation.js
const PETAL_PALETTE = ["#9670BD", "#B9A0D5", "#D5C0E8", "#526B45"];
const CENTER_PALETTE = ["#E8E5DE", "#65452F", "#BFC0BE"];

export class FlowerAnimation {
  constructor({ flowerCount = 220, autoCleanup = true } = {}) {
    this.flowerCount = flowerCount;
    this.autoCleanup = autoCleanup;
    this.container = null;
    this.cleanupTimer = null;
  }

  render() {
    const layer = document.createElement("div");
    layer.className = "flower-burst-layer";
    layer.setAttribute("aria-hidden", "true");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.container = layer;
      return layer;
    }

    const isMobile = window.innerWidth <= 640;
    const total = isMobile ? Math.min(this.flowerCount, 130) : this.flowerCount;
    const maxRadio = Math.hypot(window.innerWidth, window.innerHeight) * 0.72;
    let maxTiempoTotal = 0;

    for (let i = 0; i < total; i += 1) {
      const flor = document.createElement("div");
      flor.className = "burst-flower";

      // Distribución radial completa desde el centro hasta más allá de los bordes
      const angulo = Math.random() * Math.PI * 2;
      const distancia =
        maxRadio * (0.12 + Math.pow(Math.random(), 0.75) * 1.15);
      const dx = Math.cos(angulo) * distancia;
      const dy = Math.sin(angulo) * distancia;

      // Variedad de tamaños para dar profundidad (medianas y muy grandes)
      const baseSize = isMobile ? 38 : 52;
      const rangeSize = isMobile ? 64 : 96;
      const tamano = Math.round(baseSize + Math.random() * rangeSize);

      const rotacion = Math.round((Math.random() - 0.5) * 720);
      const duracion = +(2.2 + Math.random() * 1.4).toFixed(2);

      // Dos oleadas: la primera explota de inmediato y la segunda la sigue para llenar todo
      const esSegundaOleada = i >= total * 0.55;
      const retraso = esSegundaOleada
        ? +(0.25 + Math.random() * 0.45).toFixed(2)
        : +(Math.random() * 0.25).toFixed(2);

      maxTiempoTotal = Math.max(maxTiempoTotal, duracion + retraso);

      flor.style.setProperty("--size", `${tamano}px`);
      flor.style.setProperty("--dx", `${dx.toFixed(1)}px`);
      flor.style.setProperty("--dy", `${dy.toFixed(1)}px`);
      flor.style.setProperty("--rot", `${rotacion}deg`);
      flor.style.setProperty("--duration", `${duracion}s`);
      flor.style.setProperty("--delay", `${retraso}s`);

      const colorPetalo =
        PETAL_PALETTE[Math.floor(Math.random() * PETAL_PALETTE.length)];
      const colorCentro =
        CENTER_PALETTE[Math.floor(Math.random() * CENTER_PALETTE.length)];
      const tipo = i % 2;

      flor.appendChild(this.createFlowerSVG(colorPetalo, colorCentro, tipo));
      layer.appendChild(flor);
    }

    this.maxDurationMs = (maxTiempoTotal + 0.25) * 1000;
    this.container = layer;
    return layer;
  }

  createFlowerSVG(colorPetalo, colorCentro, tipo) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");

    const petalos = tipo === 0 ? 5 : 6;
    for (let i = 0; i < petalos; i += 1) {
      const angulo = (360 / petalos) * i;
      const petalo = document.createElementNS(svgNS, "ellipse");
      petalo.setAttribute("cx", "50");
      petalo.setAttribute("cy", "24");
      petalo.setAttribute("rx", tipo === 0 ? "15" : "12");
      petalo.setAttribute("ry", "24");
      petalo.setAttribute("fill", colorPetalo);
      petalo.setAttribute("transform", `rotate(${angulo} 50 50)`);
      svg.appendChild(petalo);
    }

    const centro = document.createElementNS(svgNS, "circle");
    centro.setAttribute("cx", "50");
    centro.setAttribute("cy", "50");
    centro.setAttribute("r", "12");
    centro.setAttribute("fill", colorCentro);
    svg.appendChild(centro);

    return svg;
  }

  playBurst() {
    if (!this.container) {
      return;
    }

    window.requestAnimationFrame(() => {
      if (this.container) {
        this.container.classList.add("is-bursting");
      }
    });

    if (this.autoCleanup && this.maxDurationMs) {
      this.cleanupTimer = window.setTimeout(() => {
        this.destroy();
      }, this.maxDurationMs);
    }
  }

  destroy() {
    if (this.cleanupTimer) {
      window.clearTimeout(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
  }
}
