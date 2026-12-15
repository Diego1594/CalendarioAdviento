/* =================================
   PUERTAS Y MAMPARAS INTERACTIVAS
   - Puertas abatibles: objetos "Puerta*_hoja" giran sobre su bisagra.
   - Mamparas corredizas: pares "Mampara_*_marcos" + "Mampara_*_vidrio" se deslizan.
   - Abrir/cerrar: tecla E (cerca y mirando) o clic/toque en el centro de la pantalla.
   - Las colisiones se actualizan solas: abierta = se puede cruzar.

   Ajustes por nombre (opcional):
     OVERRIDES['Puerta_hoja'] = { bisagra: 'izq'|'der', angulo: 1.5, sentido: 1|-1 }
     OVERRIDES['Mampara_PB_1'] = { distancia: 1.2, dir: 1|-1 }
================================= */
import * as THREE from "three";

export const OVERRIDES = {};

const RE_HOJA = /^Puerta.*hoja$/i;
const RE_MAMPARA = /^(Mampara_.+?)_(marcos|vidrio)$/i;
const RE_TIRADOR = /jaladera|manija|tirador|pomo/i;

const _box = new THREE.Box3();
const _v = new THREE.Vector3();

function suave(actual, objetivo, dt, k = 7) {
  return actual + (objetivo - actual) * (1 - Math.exp(-dt * k));
}

export function crearPuertas({
  root,
  camera,
  dom,
  colisiones,
  onHint = () => {},
  isTouch,
}) {
  const items = [];
  root.updateMatrixWorld(true);
  const centro = new THREE.Box3()
    .setFromObject(root)
    .getCenter(new THREE.Vector3());

  /* ---------- Puertas abatibles ---------- */
  const hojas = [];
  root.traverse((o) => {
    if (o.isMesh && RE_HOJA.test(o.name)) hojas.push(o);
  });

  for (const hoja of hojas) {
    const cfg = OVERRIDES[hoja.name] || {};
    _box.setFromObject(hoja);
    const size = _box.getSize(new THREE.Vector3());
    const c = _box.getCenter(new THREE.Vector3());
    const alongX = size.x >= size.z; // eje largo horizontal
    const ejeLargo = alongX ? "x" : "z";

    // Tirador pegado a la hoja → la bisagra queda en el lado opuesto
    let tirador = null;
    root.traverse((o) => {
      if (!o.isMesh || o === hoja || !RE_TIRADOR.test(o.name)) return;
      const b = new THREE.Box3()
        .setFromObject(o)
        .getCenter(new THREE.Vector3());
      if (_box.clone().expandByScalar(0.15).containsPoint(b)) tirador = b;
    });
    let lado = -1; // -1 = extremo mínimo, +1 = máximo
    if (cfg.bisagra) lado = cfg.bisagra === "der" ? 1 : -1;
    else if (tirador) lado = tirador[ejeLargo] > c[ejeLargo] ? -1 : 1;

    const pivote = new THREE.Group();
    pivote.name = `pivote_${hoja.name}`;
    // Bisagra: extremo del eje largo (lado -1 = mínimo, +1 = máximo), a la altura del suelo de la hoja
    pivote.position.set(
      alongX ? (lado < 0 ? _box.min.x : _box.max.x) : c.x,
      _box.min.y,
      alongX ? c.z : lado < 0 ? _box.min.z : _box.max.z,
    );

    const padre = hoja.parent;
    padre.add(pivote);
    pivote.position.copy(padre.worldToLocal(pivote.position.clone()));
    pivote.updateMatrixWorld(true);
    pivote.attach(hoja);
    const adjuntos = [];
    root.traverse((o) => {
      if (o.isMesh && o !== hoja && RE_TIRADOR.test(o.name)) {
        const b = new THREE.Box3()
          .setFromObject(o)
          .getCenter(new THREE.Vector3());
        if (_box.clone().expandByScalar(0.15).containsPoint(b))
          adjuntos.push(o);
      }
    });
    adjuntos.forEach((a) => pivote.attach(a));

    // ¿hacia qué lado gira? Hacia el interior de la casa (si no se define sentido)
    const mundo = pivote.getWorldPosition(new THREE.Vector3());
    let sentido = cfg.sentido;
    if (!sentido) {
      const haciaCentro = alongX
        ? Math.sign(centro.z - mundo.z)
        : Math.sign(centro.x - mundo.x);
      // giro +Y desplaza el extremo libre hacia -Z si el libre está en +X, etc.
      const libre = alongX ? (lado < 0 ? 1 : -1) : lado < 0 ? 1 : -1;
      sentido = alongX
        ? haciaCentro * libre > 0
          ? -1
          : 1
        : haciaCentro * libre > 0
          ? 1
          : -1;
    }
    items.push({
      tipo: "puerta",
      nombre: hoja.name,
      pivote,
      malla: hoja,
      extras: adjuntos,
      t: 0,
      objetivo: 0,
      max: (cfg.angulo ?? 1.45) * sentido,
      mundo,
    });
    colisiones.agregarDinamico(hoja);
  }

  /* ---------- Mamparas corredizas ---------- */
  const grupos = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = RE_MAMPARA.exec(o.name);
    if (!m) return;
    if (!grupos.has(m[1])) grupos.set(m[1], []);
    grupos.get(m[1]).push(o);
  });
  for (const [nombre, mallas] of grupos) {
    const cfg = OVERRIDES[nombre] || {};
    const caja = new THREE.Box3();
    mallas.forEach((m) => caja.expandByObject(m));
    const size = caja.getSize(new THREE.Vector3());
    const c = caja.getCenter(new THREE.Vector3());
    const alongX = size.x >= size.z;
    const eje = new THREE.Vector3(alongX ? 1 : 0, 0, alongX ? 0 : 1);
    const perp = new THREE.Vector3(alongX ? 0 : 1, 0, alongX ? 1 : 0);
    const ancho = alongX ? size.x : size.z;
    const fuera = alongX
      ? Math.sign(c.z - centro.z) || 1
      : Math.sign(c.x - centro.x) || 1;
    const dir =
      cfg.dir ?? (alongX ? (c.x > centro.x ? 1 : -1) : c.z > centro.z ? 1 : -1);
    const distancia = cfg.distancia ?? ancho * 0.5;
    const profundidad = (alongX ? size.z : size.x) * 1.1 + 0.05;
    const grupo = new THREE.Group();
    grupo.name = `desliza_${nombre}`;
    const padre = mallas[0].parent;
    padre.add(grupo);
    mallas.forEach((m) => grupo.attach(m));
    const base = grupo.position.clone();
    // Mueve a lo largo del riel y un poco hacia adentro para no chocar con la hoja vecina
    const desp = eje
      .clone()
      .multiplyScalar(dir * distancia)
      .addScaledVector(perp, -fuera * profundidad);
    items.push({
      tipo: "mampara",
      nombre,
      grupo,
      base,
      desp,
      mallas,
      t: 0,
      objetivo: 0,
      mundo: c.clone(),
    });
    // Solo el marco y el vidrio bloquean: colisionan mientras estén cerradas
    mallas.forEach((m) => colisiones.agregarDinamico(m));
  }

  /* ---------- Interacción ---------- */
  const ray = new THREE.Raycaster();
  const objetosClic = [];
  items.forEach((it) => {
    if (it.tipo === "puerta") objetosClic.push(it.malla, ...it.extras);
    else objetosClic.push(...it.mallas);
  });
  const dueno = new Map();
  items.forEach((it) => {
    (it.tipo === "puerta" ? [it.malla, ...it.extras] : it.mallas).forEach((m) =>
      dueno.set(m, it),
    );
  });

  const DIST = 2.6;
  let cercano = null;

  function masCercano() {
    let mejor = null,
      md = DIST;
    const dir = camera.getWorldDirection(new THREE.Vector3());
    for (const it of items) {
      const pos =
        it.tipo === "puerta"
          ? it.pivote.getWorldPosition(_v)
          : _v.copy(it.mundo).add(it.grupo.position).sub(it.base);
      const dx = pos.x - camera.position.x,
        dz = pos.z - camera.position.z;
      const d = Math.hypot(dx, dz);
      if (d > md + 1) continue;
      const hacia = (dx * dir.x + dz * dir.z) / (d || 1);
      const dEfectiva = d - (it.tipo === "mampara" ? 1.0 : 0.3);
      if (hacia > 0.2 && dEfectiva < md) {
        md = dEfectiva;
        mejor = it;
      }
    }
    return mejor;
  }

  function alternar(it) {
    if (!it) return;
    it.objetivo = it.objetivo ? 0 : 1;
  }

  function clicCentro() {
    ray.setFromCamera(new THREE.Vector2(0, 0), camera);
    ray.far = DIST + 0.8;
    const hits = ray.intersectObjects(objetosClic, false);
    if (hits.length) alternar(dueno.get(hits[0].object));
  }

  function alPulsar(e) {
    if (e.code === "KeyE") alternar(cercano);
  }
  window.addEventListener("keydown", alPulsar);

  function alClic(e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (!document.pointerLockElement && e.pointerType !== "touch") return; // con mouse, solo si ya está mirando
    if (e.pointerType === "touch") {
      const r = dom.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = -((e.clientY - r.top) / r.height) * 2 + 1;
      ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
      ray.far = DIST + 0.8;
      const hits = ray.intersectObjects(objetosClic, false);
      if (hits.length) alternar(dueno.get(hits[0].object));
      return;
    }
    clicCentro();
  }
  dom.addEventListener("pointerdown", alClic);

  /* ---------- Cuadro a cuadro ---------- */
  function update(dt, activo) {
    for (const it of items) {
      it.t = suave(it.t, it.objetivo, dt);
      if (Math.abs(it.t - it.objetivo) < 0.002) it.t = it.objetivo;
      if (it.tipo === "puerta") {
        it.pivote.rotation.y = it.t * it.max;
      } else {
        it.grupo.position.copy(it.base).addScaledVector(it.desp, it.t);
      }
      it.abierto = it.t > 0.55;
    }
    // Una hoja casi abierta deja pasar; mientras se mueve sigue colisionando donde está
    colisiones.actualizarDinamicos();
    if (!activo) {
      onHint("");
      return;
    }
    cercano = masCercano();
    onHint(
      cercano
        ? `${isTouch ? "Toca" : "Presiona E para"} ${cercano.objetivo ? "cerrar" : "abrir"} ${cercano.tipo === "puerta" ? "la puerta" : "la mampara"}`
        : "",
    );
  }

  return {
    items,
    update,
    get cercano() {
      return cercano;
    },
    alternar,
    abrirTodas() {
      items.forEach((i) => {
        i.objetivo = 1;
      });
    },
    dispose() {
      window.removeEventListener("keydown", alPulsar);
      dom.removeEventListener("pointerdown", alClic);
    },
  };
}
