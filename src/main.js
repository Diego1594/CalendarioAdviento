// src/main.js
import "./styles/variables.css";
import "./styles/global.css";
import "./styles/welcome.css";
import "./styles/calendar.css";
import "./styles/missions.css";
import "./styles/animations.css";

import { CONFIG } from "./core/config.js";
import { state } from "./core/state.js";
import { storage } from "./core/storage.js";
import { router } from "./core/router.js";
import { HouseScene } from "./house/HouseScene.js";
import { WelcomeScreen } from "./screens/WelcomeScreen.js";
import { IntroductionScreen } from "./screens/IntroductionScreen.js";
import { LevelSelectionScreen } from "./screens/LevelSelectionScreen.js";
import { MissionScreen } from "./screens/MissionScreen.js";
import { RewardScreen } from "./screens/RewardScreen.js";
import { FinalScreen } from "./screens/FinalScreen.js";
import { AudioControl } from "./components/AudioControl.js";

function getOrCreateHouseScene() {
  const existing = router.getHouseScene();
  if (existing) {
    return existing;
  }

  let preloadHost = document.getElementById("house-preload-host");
  if (!preloadHost) {
    preloadHost = document.createElement("div");
    preloadHost.id = "house-preload-host";
    preloadHost.setAttribute("aria-hidden", "true");
    document.body.appendChild(preloadHost);
  }

  const house = new HouseScene({
    showHost: preloadHost,
  });
  router.setHouseScene(house);
  return house;
}

function bootstrapApp() {
  const rootElement = document.getElementById("app");

  if (!rootElement) {
    return;
  }

  document.title = `${CONFIG.appTitle} — ${CONFIG.recipientName}`;

  const savedProgress = storage.load();
  if (savedProgress) {
    state.hydrate(savedProgress);
  }

  state.subscribe((currentState) => {
    storage.save(currentState);
  });

  const audioControl = new AudioControl();
  const audioContainer = document.createElement("div");
  audioContainer.id = "global-audio-mount";
  document.body.appendChild(audioContainer);
  audioControl.mount(audioContainer);

  getOrCreateHouseScene();

  window.addEventListener("beforeunload", () => {
    router.disposeHouseScene();
  });

  router.init(rootElement, {
    welcome: WelcomeScreen,
    introduction: IntroductionScreen,
    levels: LevelSelectionScreen,
    mission: MissionScreen,
    reward: RewardScreen,
    final: FinalScreen,
  });

  const initialRoute = state.get("hasSeenWelcome") ? "levels" : "welcome";
  router.navigate(initialRoute, { replace: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrapApp);
} else {
  bootstrapApp();
}
