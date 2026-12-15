/* =================================
   MODO RECORRIDO (primera persona)
   Usa: collisions.js (moverse sin atravesar nada) y la entrada de controls.js.
================================= */
import * as THREE from "three";

export function crearExploracion({ camera, colisiones, entrada, config }) {
  const walk = { x: 0, z: 0, feetY: 0, camY: 0, yaw: 0, pitch: 0 };
  const pos = { x: 0, z: 0, feetY: 0 };
  let spawn = { x: 0, y: 0, z: 0, yaw: 0 };

  /** Busca el Empty "Inicio" (o el centro de la casa) y lo apoya en el suelo. */
  function calcularSpawn(root) {
    const box = new THREE.Box3().setFromObject(root);
    const node = root.getObjectByName(config.spawnNodeName);
    const p = { x: 0, z: 0, feetY: 0 };
    let yaw = 0;
    if (node) {
      const w = node.getWorldPosition(new THREE.Vector3());
      const q = node.getWorldQuaternion(new THREE.Quaternion());
      const d = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
      p.x = w.x;
      p.z = w.z;
      p.feetY = w.y;
      yaw = Math.atan2(-d.x, -d.z);
    } else {
      const c = box.getCenter(new THREE.Vector3());
      p.x = c.x;
      p.z = c.z;
      p.feetY = box.min.y + 0.3;
    }
    colisiones.colocar(p);
    spawn = { x: p.x, z: p.z, y: p.feetY, yaw };
  }

  function entrar() {
    walk.x = spawn.x;
    walk.z = spawn.z;
    walk.feetY = spawn.y;
    walk.camY = spawn.y + config.eyeHeight;
    walk.yaw = spawn.yaw;
    walk.pitch = 0;
    camera.fov = 72;
    camera.updateProjectionMatrix();
  }

  function mirar(dx, dy, sens) {
    walk.yaw -= dx * sens;
    walk.pitch = Math.max(-1.2, Math.min(1.2, walk.pitch - dy * sens));
  }

  function update(dt) {
    const { keys, joy } = entrada;
    let f =
      (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) -
      (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
    let s =
      (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
      (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
    f += -joy.y;
    s += joy.x;
    const len = Math.hypot(f, s);
    if (len > 1) {
      f /= len;
      s /= len;
    }
    if (len > 0.05) {
      const run = keys.has("ShiftLeft") || keys.has("ShiftRight");
      const speed = (run ? config.runSpeed : config.walkSpeed) * dt;
      const fx = -Math.sin(walk.yaw),
        fz = -Math.cos(walk.yaw);
      const rx = Math.cos(walk.yaw),
        rz = -Math.sin(walk.yaw);
      pos.x = walk.x;
      pos.z = walk.z;
      pos.feetY = walk.feetY;
      colisiones.mover(
        pos,
        (fx * f + rx * s) * speed,
        (fz * f + rz * s) * speed,
      ); // desliza por paredes y esquinas
      walk.x = pos.x;
      walk.z = pos.z;
      walk.feetY = pos.feetY;
    }
    walk.camY +=
      (walk.feetY + config.eyeHeight - walk.camY) * Math.min(1, dt * 12);
    camera.position.set(walk.x, walk.camY, walk.z);
    camera.rotation.set(walk.pitch, walk.yaw, 0, "YXZ");
  }

  return {
    calcularSpawn,
    entrar,
    mirar,
    update,
    walk,
    get spawn() {
      return spawn;
    },
  };
}
