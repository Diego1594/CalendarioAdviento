// src/core/audio.js
import { state } from "./state.js";

const PLAYLIST = [`${import.meta.env.BASE_URL}audio/ambient.mp3`];

class AudioManager {
  constructor(tracks = PLAYLIST) {
    this.tracks = tracks;
    this.currentIndex = 0;
    this.audio = new Audio();
    this.audio.preload = "auto";
    this.audio.volume = 0.45;
    this.isInitialized = false;

    this.audio.addEventListener("ended", () => {
      this.nextTrack();
    });

    this.audio.addEventListener("error", () => {
      // Si falla una pista, pasa a la siguiente para no detener la música
      if (this.tracks.length > 1) {
        this.nextTrack();
      }
    });
  }

  _loadTrack(index) {
    if (!this.tracks.length) return;
    this.currentIndex = (index + this.tracks.length) % this.tracks.length;
    this.audio.src = this.tracks[this.currentIndex];
  }

  async play() {
    if (!this.tracks.length) return false;

    if (!this.isInitialized) {
      this._loadTrack(0);
      this.isInitialized = true;
    }

    try {
      await this.audio.play();
      state.set("audioMuted", false);
      return true;
    } catch (err) {
      // El navegador aún espera una interacción del usuario
      return false;
    }
  }

  pause() {
    this.audio.pause();
    state.set("audioMuted", true);
  }

  async toggle() {
    if (this.audio.paused) {
      return await this.play();
    }
    this.pause();
    return false;
  }

  async nextTrack() {
    this._loadTrack(this.currentIndex + 1);
    if (!state.get("audioMuted")) {
      try {
        await this.audio.play();
      } catch (_) {}
    }
  }
}

export const audioManager = new AudioManager();
