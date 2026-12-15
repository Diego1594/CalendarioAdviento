/* =================================
   HouseScene — el director de la casa 3D
   Es el único archivo que conoce a los demás módulos de src/house/.
   Las pantallas solo usan esta clase.
================================= */
import * as THREE from "three";
import { HOUSE_CONFIG } from "./houseConfig.js";
import { cargarCasa } from "./HouseLoader.js";
import { mejorarMateriales } from "./materials.js";
import { crearAtmosfera } from "./lighting.js";
import { crearEntorno } from "./environment.js";
import { crearDecoracion } from "./decoration.js";
import { crearPuertas } from "./doors.js";
import { Colisiones } from "./collisions.js";
import { crearOrbita, crearEntrada } from "./controls.js";
import { crearExploracion } from "./exploration.js";
import { buildDemoHouse } from "./demoHouse.js";

export class HouseScene {
  constructor(opts) {
    this.o = opts;
    this.cfg = { ...HOUSE_CONFIG, ...(opts.config || {}) };
    this.mode = "showcase";
    this.ready = false;
    this.failed = false;
    this._loadPromise = null;
    this.model = null;
    this.puertas = null;
    this._decoracionObjetos = [];
    this.isTouch = window.matchMedia("(pointer: coarse)").matches;
    this.reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    this._pendingExplore = false;
    this._saved = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
    this._clock = new THREE.Clock();

    // Sistema de nodos interactivos 3D (nota inicial y 12 objetos ocultos)
    this._objetivos = new Map();
    this._objetivosLista = [];
    this._marcados = new Set();
    this._objetivosGroup = new THREE.Group();
    this._objetivosGroup.name = "Advent_Interactive_Props";
    this._miradoActual = null;
    this._cercanoActual = null;
    this._cameraTransition = null;

    this._raycaster = new THREE.Raycaster();
    this._pointerNDC = new THREE.Vector2();
    this._tmpVecA = new THREE.Vector3();
    this._tmpVecB = new THREE.Vector3();
    this._tmpDir = new THREE.Vector3();
    this._tmpBox = new THREE.Box3();
    this._houseBox = new THREE.Box3();
    this._mainDoorAnchor = new THREE.Vector3();

    const { showHost } = opts;
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isTouch,
      powerPreference: "high-performance",
    });
    const r = this.renderer;
    r.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, this.isTouch ? 1.5 : 2),
    );
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.dom = r.domElement;
    if (showHost) {
      showHost.appendChild(this.dom);
    }

    this.scene = new THREE.Scene();
    this.scene.add(this._objetivosGroup);
    this.camera = new THREE.PerspectiveCamera(45, 4 / 3, 0.08, 1500);
    this.camera.rotation.order = "YXZ";

    this.atm = crearAtmosfera({
      renderer: r,
      scene: this.scene,
      isTouch: this.isTouch,
      config: this.cfg.atmosfera,
    });
    this.colis = new Colisiones({
      radius: this.cfg.radius,
      height: this.cfg.eyeHeight + 0.15,
      stepHeight: this.cfg.stepHeight,
      maxDrop: this.cfg.maxDrop,
    });
    this.orbita = crearOrbita(this.camera, this.dom, this.reduceMotion);
    this.exploracion = null;
    this.entrada = crearEntrada({
      dom: this.dom,
      joyBase: opts.joyBase,
      joyKnob: opts.joyKnob,
      isTouch: this.isTouch,
      activo: () => this.mode === "walk" && !this._hayInputActivo() && !this._cameraTransition,
      onLook: (dx, dy, s) =>
        this.exploracion && !this._cameraTransition && this.exploracion.mirar(dx, dy, s),
      onLockChange: () => {
        this._textoControles();
        if (this.o.onLockChange) this.o.onLockChange(this.entrada.locked);
      },
    });
    this.exploracion = crearExploracion({
      camera: this.camera,
      colisiones: this.colis,
      entrada: this.entrada,
      config: this.cfg,
    });

    this._onInteractClick = this._handleScenePointerInteract.bind(this);
    this._onInteractKey = this._handleSceneKeyInteract.bind(this);
    this.dom.addEventListener("pointerup", this._onInteractClick);
    window.addEventListener("keydown", this._onInteractKey);

    this._ro = new ResizeObserver(() => this.resize());
    if (showHost) this._ro.observe(showHost);
    if (opts.walkHost) this._ro.observe(opts.walkHost);
    this._onWinResize = () => this.resize();
    window.addEventListener("resize", this._onWinResize);
  }

  _hayInputActivo() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  updateCallbacks(callbacks = {}) {
    Object.assign(this.o, callbacks);
    if (callbacks.walkHost && this._ro) {
      this._ro.observe(callbacks.walkHost);
    }
    if (callbacks.showHost && this._ro) {
      this._ro.observe(callbacks.showHost);
    }
    if (callbacks.joyBase && callbacks.joyKnob && this.entrada?.rebindJoystick) {
      this.entrada.rebindJoystick(callbacks.joyBase, callbacks.joyKnob);
    }
  }

  /* ---------- carga ---------- */
  async load() {
    if (this.ready) return true;
    if (this._loadPromise) return this._loadPromise;

    this._loadPromise = (async () => {
      const { onStatus = () => {}, onError = () => {} } = this.o;
      try {
        onStatus("Cargando la casa…");
        let root;
        let demo = false;
        try {
          root = await cargarCasa(this.cfg.modelUrl, {
            dracoPath: this.cfg.dracoPath,
            onProgress: (p) => onStatus(`Cargando la casa… ${p} %`),
          });
        } catch (err) {
          if (!this.cfg.usarDemoSiFalta) throw err;
          console.warn(
            `[casa] No pude cargar ${this.cfg.modelUrl}; uso la casa de prueba.`,
            err,
          );
          root = buildDemoHouse();
          demo = true;
        }
        this._montarModelo(root);
        onStatus(demo ? "Modelo de prueba · agrega public/models/casa.glb" : "");
        this.ready = true;
        this.failed = false;
        this.resize();
        if (this.o.onReady) this.o.onReady();
        if (this._pendingExplore) {
          this._pendingExplore = false;
          this.enterExploration();
        }
        return true;
      } catch (err) {
        console.error("[casa] No se pudo iniciar el visor 3D:", err);
        this.failed = true;
        onError(err);
        return false;
      }
    })();

    return this._loadPromise;
  }

  _montarModelo(root) {
    const cfg = this.cfg;
    this.model = root;

    // Ocultar objetos "Corte_*" antes de materiales y colisiones
    root.traverse((obj) => {
      if (obj.name && /^Corte_/i.test(obj.name)) {
        obj.visible = false;
      }
    });

    this.scene.add(root);
    this.scene.updateMatrixWorld(true);

    mejorarMateriales(root, {
      glassOpacity: cfg.glassOpacity,
      maxAniso: Math.min(4, this.renderer.capabilities.getMaxAnisotropy()),
    });
    const box = new THREE.Box3().setFromObject(root);
    this._houseBox.copy(box);
    this.atm.prepararModelo(root, box);

    const pasto =
      root.getObjectByName("Pasto_Plano") || root.getObjectByName("Cesped");
    const terreno = pasto
      ? new THREE.Box3().setFromObject(pasto)
      : box
          .clone()
          .expandByVector(new THREE.Vector3(cfg.plotMargin, 0, cfg.plotMargin));

    const decoracion = crearDecoracion(this.scene, root, {
      isTouch: this.isTouch,
      terreno,
      config: cfg.decoracion,
    });
    this._decoracionObjetos = decoracion.objetos || [];
    if (this.atm.registrarLuminariasExtra) {
      this.atm.registrarLuminariasExtra(this._decoracionObjetos);
    }

    const entorno = crearEntorno(this.scene, box, {
      isTouch: this.isTouch,
      terreno,
      zonasLibres: decoracion.zonasLibres,
    });

    this.puertas = crearPuertas({
      root,
      camera: this.camera,
      dom: this.dom,
      colisiones: this.colis,
      onHint: (t) => this.o.onDoorHint && this.o.onDoorHint(t),
      isTouch: this.isTouch,
    });
    this.colis.construir(this.scene, (m) => this._incluirEnColision(m));
    this.colis.fijarLimites(entorno.terreno);
    this.colis.actualizarDinamicos();

    this.exploracion.calcularSpawn(root);
    this._calcularAnclaPuertaPrincipal(root, box);
    this._encuadrar(root);
    this._resolverObjetivosEnEscena();
  }

  _calcularAnclaPuertaPrincipal(root, houseBox) {
    const candidates = [
      root.getObjectByName("Puerta_Principal"),
      root.getObjectByName("Puerta_Entrada"),
      root.getObjectByName("Entrada"),
      root.getObjectByName(this.cfg.spawnNodeName)
    ].filter(Boolean);

    let doorObj = candidates[0] || null;
    if (!doorObj) {
      root.traverse((child) => {
        if (!doorObj && child.name && /^Puerta/i.test(child.name)) {
          doorObj = child;
        }
      });
    }

    if (doorObj) {
      const b = new THREE.Box3().setFromObject(doorObj);
      if (!b.isEmpty()) {
        b.getCenter(this._mainDoorAnchor);
        this._mainDoorAnchor.y = b.min.y + 1.05;
        return;
      }
      doorObj.getWorldPosition(this._mainDoorAnchor);
      this._mainDoorAnchor.y += 1.05;
      return;
    }

    const center = houseBox.getCenter(new THREE.Vector3());
    this._mainDoorAnchor.set(center.x, houseBox.min.y + 1.05, houseBox.max.z - 0.35);
  }

  _incluirEnColision(mesh) {
    if (!mesh.visible || mesh.userData.sinColision || mesh.isInstancedMesh)
      return false;
    for (let o = mesh; o; o = o.parent) {
      if (!o.name) continue;
      if (o.name === "Advent_Interactive_Props") return false;
      if (this.cfg.movil.test(o.name) || this.cfg.ignoreCollision.test(o.name))
        return false;
    }
    mesh.geometry.computeBoundingBox();
    const s = mesh.geometry.boundingBox.getSize(new THREE.Vector3());
    return (
      Math.max(s.x, s.y, s.z) *
        Math.max(mesh.scale.x, mesh.scale.y, mesh.scale.z) >=
      0.15
    );
  }

  _encuadrar(root) {
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const dist = Math.max(size.length() * 0.85, 5);
    this.orbita.target.set(c.x, box.min.y + size.y * 0.4, c.z);
    this.camera.position.set(
      c.x + dist * 0.7,
      c.y + dist * 0.45,
      c.z + dist * 0.7,
    );
    this.orbita.minDistance = this.orbita.maxDistance = dist;
    this.orbita.update();
  }

  /* ---------- interfaz Casa <-> Juego ---------- */
  registrarObjetivos(lista = []) {
    this._objetivosLista = Array.isArray(lista) ? [...lista] : [];
    this._limpiarObjetivos();
    this._objetivos.clear();
    this._miradoActual = null;
    this._cercanoActual = null;
    if (this.model) {
      this._resolverObjetivosEnEscena();
    }
  }

  _limpiarObjetivos() {
    while (this._objetivosGroup.children.length > 0) {
      const child = this._objetivosGroup.children[0];
      this._objetivosGroup.remove(child);
      child.traverse((n) => {
        if (n.geometry) n.geometry.dispose();
        if (n.material) {
          if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose());
          else n.material.dispose();
        }
      });
    }
  }

  _resolverAnclaDeObjetivo(def) {
    if (def.isMainDoorNote) {
      return this._mainDoorAnchor.clone().add(new THREE.Vector3(0.42, 0.05, 0.25));
    }

    const placement = def.placement || {};
    const anchorNames = placement.anchorNames || (def.nombreObjeto ? [def.nombreObjeto] : []);
    let found = null;

    for (const name of anchorNames) {
      const exact = this.model.getObjectByName(name);
      if (exact) {
        found = exact;
        break;
      }
      this.model.traverse((child) => {
        if (!found && child.name && child.name.toLowerCase().includes(name.toLowerCase())) {
          found = child;
        }
      });
      if (found) break;
    }

    const basePos = new THREE.Vector3();
    if (found) {
      this._tmpBox.setFromObject(found);
      if (!this._tmpBox.isEmpty()) {
        this._tmpBox.getCenter(basePos);
        basePos.y = this._tmpBox.min.y;
      } else {
        found.getWorldPosition(basePos);
      }
    } else {
      this._houseBox.getCenter(basePos);
      basePos.y = this._houseBox.min.y;
    }

    const offset = placement.offset || { x: 0, y: 0.85, z: 0 };
    basePos.x += offset.x || 0;
    basePos.y += offset.y || 0.85;
    basePos.z += offset.z || 0;

    return basePos;
  }

  _crearMallaDecorativa(visualType = "envelope_prism") {
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xfaf8f5,
      emissive: 0x9670bd,
      emissiveIntensity: 0.32,
      roughness: 0.35,
      metalness: 0.18
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: 0x9670bd,
      emissive: 0xb9a0d5,
      emissiveIntensity: 0.48,
      roughness: 0.28,
      metalness: 0.35
    });

    let mainMesh;
    if (visualType === "envelope_prism" || visualType === "main_door_note") {
      const geo = new THREE.BoxGeometry(0.26, 0.18, 0.024);
      mainMesh = new THREE.Mesh(geo, bodyMat);
      const sealGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.03, 18);
      const seal = new THREE.Mesh(sealGeo, accentMat);
      seal.rotation.x = Math.PI / 2;
      mainMesh.add(seal);
    } else if (visualType === "floral_medallion") {
      const geo = new THREE.TorusKnotGeometry(0.11, 0.028, 48, 8, 2, 3);
      mainMesh = new THREE.Mesh(geo, accentMat);
    } else if (visualType === "architect_seal") {
      const geo = new THREE.DodecahedronGeometry(0.14, 0);
      mainMesh = new THREE.Mesh(geo, bodyMat);
    } else {
      const geo = new THREE.OctahedronGeometry(0.15, 0);
      mainMesh = new THREE.Mesh(geo, accentMat);
    }

    mainMesh.name = "Prop_Core";
    group.add(mainMesh);

    const pointLight = new THREE.PointLight(0xb9a0d5, 0.85, 2.4, 2);
    pointLight.position.set(0, 0.15, 0);
    group.add(pointLight);

    const ringGeo = new THREE.RingGeometry(0.17, 0.21, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x9670bd,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.18;
    group.add(ring);

    return { group, mainMesh, pointLight, ring };
  }

  _resolverObjetivosEnEscena() {
    if (!this.model) return;
    this._objetivosLista.forEach((def) => {
      if (!def || !def.id) return;

      const worldPos = this._resolverAnclaDeObjetivo(def);
      const visual = this._crearMallaDecorativa(
        def.isMainDoorNote ? "main_door_note" : def.placement?.visualType
      );
      visual.group.position.copy(worldPos);
      visual.group.userData.objetivoId = def.id;
      visual.group.traverse((c) => {
        c.userData.objetivoId = def.id;
      });

      const isInitiallyVisible = this._marcados.has(def.id) || def.estado === "available";
      visual.group.visible = isInitiallyVisible;
      this._objetivosGroup.add(visual.group);

      this._objetivos.set(def.id, {
        id: def.id,
        def,
        group: visual.group,
        mainMesh: visual.mainMesh,
        pointLight: visual.pointLight,
        ring: visual.ring,
        baseY: worldPos.y,
        radio: typeof def.radio === "number" ? def.radio : 2.35,
        estado: isInitiallyVisible ? "available" : "locked"
      });
    });
  }

  marcar(id, activo = true) {
    if (activo) {
      this._marcados.add(id);
    } else {
      this._marcados.delete(id);
    }
    const entry = this._objetivos.get(id);
    if (entry) {
      entry.estado = activo ? "available" : "locked";
      entry.group.visible = Boolean(activo);
    }
  }

  configurarEstadosObjetivos(mapaEstados = {}) {
    Object.entries(mapaEstados).forEach(([id, estado]) => {
      const visible = estado === "available";
      this.marcar(id, visible);
    });
  }

  enfocarEntradaPrincipal() {
    if (!this.model) return false;
    const doorPos = this._mainDoorAnchor.clone();
    const spawnPos = this.exploracion?.walk?.pos
      ? this.exploracion.walk.pos.clone()
      : new THREE.Vector3(doorPos.x, this._houseBox.min.y + this.cfg.eyeHeight, doorPos.z + 2.8);

    const frontPos = new THREE.Vector3(doorPos.x, spawnPos.y, doorPos.z + 2.4);
    this.camera.position.copy(frontPos);
    if (this.exploracion?.walk?.pos) {
      this.exploracion.walk.pos.copy(frontPos);
    }

    const lookDir = doorPos.clone().sub(frontPos).normalize();
    const targetYaw = Math.atan2(-lookDir.x, -lookDir.z);
    const targetPitch = Math.asin(Math.max(-0.5, Math.min(0.5, lookDir.y)));

    this.camera.rotation.set(targetPitch, targetYaw, 0, "YXZ");
    if (this.exploracion?.sincronizar) {
      this.exploracion.sincronizar();
    }
    return true;
  }

  enfocarObjetivo(id) {
    const entry = this._objetivos.get(id);
    if (!entry) return false;

    const targetPos = entry.group.position.clone();
    const camPos = this.camera.position.clone();
    const dir = targetPos.sub(camPos).normalize();
    const targetYaw = Math.atan2(-dir.x, -dir.z);
    const targetPitch = Math.asin(Math.max(-0.6, Math.min(0.6, dir.y)));

    this._cameraTransition = {
      elapsed: 0,
      duration: 0.48,
      startYaw: this.camera.rotation.y,
      startPitch: this.camera.rotation.x,
      endYaw: targetYaw,
      endPitch: targetPitch
    };
    return true;
  }

  teletransportar(nombreNodo) {
    if (!this.model || !nombreNodo) return false;
    const nodo = this.model.getObjectByName(nombreNodo);
    if (!nodo) return false;

    const pos = new THREE.Vector3();
    nodo.getWorldPosition(pos);
    this.camera.position.set(pos.x, pos.y + this.cfg.eyeHeight, pos.z);
    if (this.exploracion?.walk?.pos) {
      this.exploracion.walk.pos.copy(this.camera.position);
    }
    if (this.exploracion?.sincronizar) {
      this.exploracion.sincronizar();
    }
    return true;
  }

  _handleScenePointerInteract(event) {
    if (this.mode !== "walk" || !this.ready || this._hayInputActivo()) return;
    if (this._objetivos.size === 0) return;

    const rect = this.dom.getBoundingClientRect();
    if (document.pointerLockElement === this.dom) {
      this._pointerNDC.set(0, 0);
    } else {
      this._pointerNDC.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this._pointerNDC.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    this._raycaster.setFromCamera(this._pointerNDC, this.camera);
    this._raycaster.far = 4.5;

    const visibleGroups = [];
    this._objetivos.forEach((entry) => {
      if (entry.group.visible && entry.estado === "available") {
        visibleGroups.push(entry.group);
      }
    });

    if (visibleGroups.length === 0) return;

    const hits = this._raycaster.intersectObjects(visibleGroups, true);
    if (hits.length > 0) {
      const hitObjId = hits[0].object.userData.objetivoId;
      if (hitObjId && this.o.onObjetivoInteractuado) {
        this.o.onObjetivoInteractuado(hitObjId);
      }
    }
  }

  _handleSceneKeyInteract(event) {
    if (event.code !== "KeyE" || this.mode !== "walk" || !this.ready || this._hayInputActivo()) {
      return;
    }
    const candidato = this._miradoActual || this._cercanoActual;
    if (candidato && this.o.onObjetivoInteractuado) {
      this.o.onObjetivoInteractuado(candidato);
    }
  }

  _actualizarObjetivos(dt, elapsed) {
    if (this._objetivos.size === 0) return;

    this.camera.getWorldPosition(this._tmpVecA);
    this.camera.getWorldDirection(this._tmpDir);

    let mejorCercano = null;
    let menorDist = Infinity;
    let mejorMirado = null;
    let mejorDot = 0.9;

    this._objetivos.forEach((entry) => {
      if (!entry.group.visible || entry.estado !== "available") return;

      entry.group.position.y = entry.baseY + Math.sin(elapsed * 2.2) * 0.045;
      entry.mainMesh.rotation.y = elapsed * 0.9;
      if (entry.pointLight) {
        entry.pointLight.intensity = 0.78 + Math.sin(elapsed * 3.1) * 0.22;
      }
      if (entry.ring) {
        const pulse = 1 + Math.sin(elapsed * 3.2) * 0.12;
        entry.ring.scale.set(pulse, pulse, 1);
      }

      const targetCenter = entry.group.getWorldPosition(this._tmpVecB);
      const dist = this._tmpVecA.distanceTo(targetCenter);

      if (dist <= entry.radio && dist < menorDist) {
        menorDist = dist;
        mejorCercano = entry.id;
      }

      if (dist <= Math.max(entry.radio * 1.8, 4.2)) {
        const toTarget = targetCenter.clone().sub(this._tmpVecA).normalize();
        const dot = this._tmpDir.dot(toTarget);
        if (dot > mejorDot) {
          mejorDot = dot;
          mejorMirado = entry.id;
        }
      }
    });

    if (mejorCercano !== this._cercanoActual) {
      this._cercanoActual = mejorCercano;
      if (this.o.onObjetivoCercano) {
        this.o.onObjetivoCercano(mejorCercano);
      }
    }

    if (mejorMirado !== this._miradoActual) {
      this._miradoActual = mejorMirado;
      if (this.o.onObjetivoMirado) {
        this.o.onObjetivoMirado(mejorMirado);
      }
    }
  }

  _actualizarTransicionCamara(dt) {
    if (!this._cameraTransition) return;
    const tr = this._cameraTransition;
    tr.elapsed += dt;
    const t = Math.min(1, tr.elapsed / tr.duration);
    const ease = 1 - Math.pow(1 - t, 3);

    this.camera.rotation.y = THREE.MathUtils.lerp(tr.startYaw, tr.endYaw, ease);
    this.camera.rotation.x = THREE.MathUtils.lerp(tr.startPitch, tr.endPitch, ease);

    if (this.exploracion?.sincronizar) {
      this.exploracion.sincronizar();
    }

    if (t >= 1) {
      this._cameraTransition = null;
    }
  }

  /* ---------- modos ---------- */
  enterExploration() {
    if (!this.ready) {
      this._pendingExplore = true;
      return false;
    }
    if (this.mode === "walk") return true;
    this._saved.pos.copy(this.camera.position);
    this._saved.target.copy(this.orbita.target);
    this.mode = "walk";
    this.orbita.enabled = false;
    this.dom.style.touchAction = "none";
    if (this.o.walkHost) {
      this.o.walkHost.appendChild(this.dom);
    }
    this.entrada.reset();
    this.exploracion.entrar();
    this.enfocarEntradaPrincipal();
    this.resize();
    this._textoControles();
    if (this.o.onModeChange) this.o.onModeChange("walk");
    return true;
  }

  leaveExploration() {
    if (this.mode !== "walk") return;
    this.releasePointerLock();
    this.mode = "showcase";
    this.entrada.reset();
    this.orbita.enabled = true;
    this.dom.style.touchAction = "pan-y";
    if (this.o.showHost) {
      this.o.showHost.appendChild(this.dom);
    }
    this.camera.fov = 45;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this._saved.pos);
    this.orbita.target.copy(this._saved.target);
    this.orbita.update();
    if (this.o.onDoorHint) this.o.onDoorHint("");
    if (this.o.onControlsHint) this.o.onControlsHint("");
    this.resize();
    if (this.o.onModeChange) this.o.onModeChange("showcase");
  }

  requestPointerLock() {
    if (this.isTouch || this.mode !== "walk") return;
    if (document.pointerLockElement !== this.dom && this.dom.requestPointerLock) {
      this.dom.requestPointerLock();
    }
  }

  releasePointerLock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  _textoControles() {
    if (this.mode !== "walk" || !this.o.onControlsHint) return;
    if (this.isTouch)
      this.o.onControlsHint("Izquierda: caminar · Derecha: mirar · Toca los objetos brillantes");
    else
      this.o.onControlsHint(
        this.entrada.locked
          ? "W A S D caminar · E o clic interactúa · Q tarjeta · Esc suelta el ratón"
          : "Haz clic en la casa para mirar · W A S D caminar · E o clic interactúa",
      );
  }

  /* ---------- bucle ---------- */
  start() {
    this._clock.getDelta();
    this.renderer.setAnimationLoop(() => this._frame());
    this.resize();
  }

  stop() {
    this.releasePointerLock();
    if (this.entrada?.reset) this.entrada.reset();
    this.renderer.setAnimationLoop(null);
  }

  _frame() {
    const dt = Math.min(this._clock.getDelta(), 0.05);
    if (document.hidden || !this.ready) return;
    if (this.mode === "walk") {
      if (this.puertas) this.puertas.update(dt, true);
      if (!this._cameraTransition) {
        this.exploracion.update(dt);
      }
      this._actualizarTransicionCamara(dt);
      this._actualizarObjetivos(dt, this._clock.elapsedTime);
    } else {
      if (this.puertas) this.puertas.update(dt, false);
      this.orbita.update();
    }
    this.atm.update(dt, this.camera);
    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    const h = this.mode === "walk" ? this.o.walkHost : this.o.showHost;
    if (!h) return;
    const w = h.clientWidth;
    const ht = h.clientHeight;
    if (!w || !ht) return;
    this.renderer.setSize(w, ht, false);
    this.camera.aspect = w / ht;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.stop();
    this._limpiarObjetivos();
    this._decoracionObjetos.forEach((obj) => {
      this.scene.remove(obj);
      obj.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        const m = o.material;
        if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
      });
    });
    this._decoracionObjetos = [];
    this.dom.removeEventListener("pointerup", this._onInteractClick);
    window.removeEventListener("keydown", this._onInteractKey);
    this._ro.disconnect();
    window.removeEventListener("resize", this._onWinResize);
    this.entrada.dispose();
    if (this.puertas) this.puertas.dispose();
    this.orbita.dispose();
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const m = o.material;
      if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
    });
    this.renderer.dispose();
    this.dom.remove();
  }

  get debug() {
    return {
      colisiones: this.colis,
      puertas: this.puertas,
      walk: this.exploracion.walk,
      mode: this.mode,
      ready: this.ready,
    };
  }
}