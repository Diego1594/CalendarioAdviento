// src/core/router.js
class Router {
  constructor() {
    this.container = null;
    this.routes = {};
    this.currentScreen = null;
    this.currentRouteName = null;
    this.isTransitioning = false;
    this.houseScene = null;
  }

  init(container, routes) {
    this.container = container;
    this.routes = routes;
  }

  setHouseScene(houseInstance) {
    this.houseScene = houseInstance;
  }

  getHouseScene() {
    return this.houseScene;
  }

  disposeHouseScene() {
    if (this.houseScene && typeof this.houseScene.dispose === "function") {
      this.houseScene.dispose();
    }
    this.houseScene = null;
  }

  async navigate(routeName, params = {}) {
    if (!this.container || !this.routes[routeName] || this.isTransitioning) {
      return;
    }

    this.isTransitioning = true;

    try {
      if (
        this.currentScreen &&
        typeof this.currentScreen.unmount === "function"
      ) {
        await this.currentScreen.unmount();
      }

      this.container.innerHTML = "";

      const ScreenClass = this.routes[routeName];
      const screenInstance = new ScreenClass(params);
      this.currentScreen = screenInstance;
      this.currentRouteName = routeName;

      const screenElement = await screenInstance.render();
      if (screenElement instanceof HTMLElement) {
        this.container.appendChild(screenElement);
      }

      if (typeof screenInstance.afterRender === "function") {
        await screenInstance.afterRender();
      }

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error(`[Router] Error navigating to "${routeName}":`, error);
    } finally {
      this.isTransitioning = false;
    }
  }

  getCurrentRoute() {
    return this.currentRouteName;
  }
}

export const router = new Router();
