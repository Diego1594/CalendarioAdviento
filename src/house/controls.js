/* =================================
   CONTROLES
   - crearOrbita: giro suave de la casa por fuera (OrbitControls)
   - crearEntrada: teclado, mouse (pointer lock) y joystick táctil para el recorrido
================================= */
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function crearOrbita(camera, dom, reduceMotion) {
  const controls = new OrbitControls(camera, dom);
  controls.enableDamping = true;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.autoRotate = !reduceMotion;
  controls.autoRotateSpeed = 0.7;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = 1.45;
  dom.style.touchAction = "pan-y"; // OrbitControls lo pone en "none"; así la página sigue haciendo scroll
  let timer = 0;
  controls.addEventListener("start", () => {
    controls.autoRotate = false;
    clearTimeout(timer);
  });
  controls.addEventListener("end", () => {
    if (reduceMotion) return;
    timer = setTimeout(() => {
      controls.autoRotate = true;
    }, 3500);
  });
  return controls;
}

const TECLAS = [
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ShiftLeft",
  "ShiftRight",
];

/**
 * @param {{dom:HTMLElement, joyBase?:HTMLElement, joyKnob?:HTMLElement, isTouch:boolean,
 *          activo:()=>boolean, onLook:(dx:number,dy:number,sens:number)=>void, onLockChange?:(locked:boolean)=>void}} o
 */
export function crearEntrada({
  dom,
  joyBase,
  joyKnob,
  isTouch,
  activo,
  onLook,
  onLockChange = () => {},
}) {
  const keys = new Set();
  const joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  let lookId = null,
    lastX = 0,
    lastY = 0,
    locked = false;

  const onKeyDown = (e) => {
    if (!activo() || !TECLAS.includes(e.code)) return;
    keys.add(e.code);
    e.preventDefault();
  };
  const onKeyUp = (e) => keys.delete(e.code);
  const onBlur = () => keys.clear();
  const onLock = () => {
    locked = document.pointerLockElement === dom;
    onLockChange(locked);
  };
  const onMouse = (e) => {
    if (activo() && locked) onLook(e.movementX, e.movementY, 0.0022);
  };

  function onDown(e) {
    if (!activo()) return;
    dom.setPointerCapture(e.pointerId);
    if (e.pointerType === "touch") {
      const r = dom.getBoundingClientRect();
      if (!joy.active && e.clientX - r.left < r.width * 0.45) {
        joy.active = true;
        joy.id = e.pointerId;
        joy.ox = e.clientX;
        joy.oy = e.clientY;
        joy.x = 0;
        joy.y = 0;
        if (joyBase) {
          joyBase.style.left = `${e.clientX}px`;
          joyBase.style.top = `${e.clientY}px`;
          joyBase.classList.add("on");
        }
        if (joyKnob) joyKnob.style.transform = "translate(-50%, -50%)";
      } else if (lookId === null) {
        lookId = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
      }
    } else {
      lookId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      if (!locked && dom.requestPointerLock) {
        try {
          const p = dom.requestPointerLock();
          if (p && p.catch) p.catch(() => {});
        } catch (_) {
          /* seguimos con arrastre */
        }
      }
    }
  }
  function onMove(e) {
    if (!activo()) return;
    if (e.pointerId === joy.id && joy.active) {
      const max = 48;
      let dx = e.clientX - joy.ox,
        dy = e.clientY - joy.oy;
      const d = Math.hypot(dx, dy);
      if (d > max) {
        dx = (dx / d) * max;
        dy = (dy / d) * max;
      }
      joy.x = dx / max;
      joy.y = dy / max;
      if (joyKnob)
        joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    } else if (e.pointerId === lookId && !locked) {
      onLook(
        e.clientX - lastX,
        e.clientY - lastY,
        e.pointerType === "touch" ? 0.005 : 0.003,
      );
      lastX = e.clientX;
      lastY = e.clientY;
    }
  }
  function onUp(e) {
    if (e.pointerId === joy.id) {
      joy.active = false;
      joy.id = null;
      joy.x = 0;
      joy.y = 0;
      if (joyBase) joyBase.classList.remove("on");
    }
    if (e.pointerId === lookId) lookId = null;
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  document.addEventListener("pointerlockchange", onLock);
  document.addEventListener("mousemove", onMouse);
  dom.addEventListener("pointerdown", onDown);
  dom.addEventListener("pointermove", onMove);
  dom.addEventListener("pointerup", onUp);
  dom.addEventListener("pointercancel", onUp);

  return {
    keys,
    joy,
    get locked() {
      return locked;
    },
    reset() {
      keys.clear();
      joy.active = false;
      joy.id = null;
      joy.x = 0;
      joy.y = 0;
      lookId = null;
      if (joyBase) joyBase.classList.remove("on");
    },
    dispose() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("pointerlockchange", onLock);
      document.removeEventListener("mousemove", onMouse);
      dom.removeEventListener("pointerdown", onDown);
      dom.removeEventListener("pointermove", onMove);
      dom.removeEventListener("pointerup", onUp);
      dom.removeEventListener("pointercancel", onUp);
    },
  };
}
