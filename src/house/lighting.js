/* =================================
   ATMÓSFERA — anochecer (hora azul)
   cielo, niebla, luces, sombras, luminarias
================================= */
import * as THREE from "three";

const VERT = /* glsl */ `
    varying vec3 vDir;
    void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`;

const FRAG = /* glsl */ `
    varying vec3 vDir;
    uniform vec3 uTop, uMid, uHorizon, uGlow, uGround, uSunDir;
    float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
        c = mix(c, uTop, smoothstep(0.18, 0.75, h));
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        c += uGlow * (pow(s, 5.0) * 0.55 + pow(s, 40.0) * 0.5) * (1.0 - smoothstep(0.0, 0.45, h));
        // estrellas muy tenues arriba
        vec3 q = floor(d * 220.0);
        float st = step(0.9965, hash(q)) * smoothstep(0.30, 0.65, h) * 0.55;
        c += vec3(st);
        c = mix(c, uGround, smoothstep(0.0, -0.08, h));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }`;

function crearMaterialCielo(c) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(c.top) },
      uMid: { value: new THREE.Color(c.mid) },
      uHorizon: { value: new THREE.Color(c.horizon) },
      uGlow: { value: new THREE.Color(c.glow) },
      uGround: { value: new THREE.Color(c.ground) },
      uSunDir: { value: new THREE.Vector3(...c.sunDir) },
    },
  });
}

/**
- Crea cielo, niebla, luces y sombras. Devuelve un objeto con:
-  - update(dt, camera)          -> llamar cada frame
-  - prepararModelo(root, box)   -> sombras + luminarias de la casa
 */
export function crearAtmosfera({ renderer, scene, isTouch, config = {} }) {
  const c = {
    exposure: 0.95,
    top: 0x0d1030,
    mid: 0x3a3470,
    horizon: 0xd98a78,
    glow: 0xff9a6a,
    ground: 0x1c1a2e,
    sunDir: [-0.45, 0.05, -0.89],
    fogColor: 0x4a4068,
    fogDensity: 0.01,
    hemiSky: 0x7a6bb8,
    hemiGround: 0x2c2438,
    hemiIntensity: 0.65,
    sunColor: 0xf3a2a0,
    sunIntensity: 1.0,
    envIntensity: 0.75,
    lucesActivas: isTouch ? 4 : 10,
    luzIntensidad: 14,
    luzDistancia: 9,
    luzColor: 0xffb468,
    ...config,
  };

  /* ----- renderer ----- */
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = c.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  /* ----- cielo (domo que sigue a la cámara) ----- */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    crearMaterialCielo(c),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);
  scene.background = new THREE.Color(c.fogColor);

  /* ----- reflejos: el entorno es el propio cielo del anochecer ----- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyScene = new THREE.Scene();
  skyScene.add(
    new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), crearMaterialCielo(c)),
  );
  scene.environment = pmrem.fromScene(skyScene, 0.02).texture;
  scene.environmentIntensity = c.envIntensity;
  pmrem.dispose();

  /* ----- niebla exponencial ----- */
  scene.fog = new THREE.FogExp2(c.fogColor, c.fogDensity);

  /* ----- luz ambiental + direccional suave ----- */
  const hemi = new THREE.HemisphereLight(
    c.hemiSky,
    c.hemiGround,
    c.hemiIntensity,
  );
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(c.sunColor, c.sunIntensity);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  function ajustarSol(box) {
    const centro = box.getCenter(new THREE.Vector3());
    const tam = box.getSize(new THREE.Vector3());
    const r = Math.max(tam.x, tam.z) * 0.75 + 4;
    const dir = new THREE.Vector3(...c.sunDir).normalize();
    dir.y = Math.max(dir.y, 0.35);
    dir.normalize();
    sun.target.position.copy(centro);
    sun.position.copy(centro).addScaledVector(dir, r * 2.5);
    const cam = sun.shadow.camera;
    cam.left = -r;
    cam.right = r;
    cam.top = r;
    cam.bottom = -r;
    cam.near = 1;
    cam.far = r * 6;
    cam.updateProjectionMatrix();
    sun.target.updateMatrixWorld();
  }

  /* ----- sombras del modelo ----- */
  function configurarSombras(root) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const nombre = `${o.name} ${m?.name || ""}`;
      const esVidrio = /vidrio|mampara_vidrio|glass/i.test(nombre);
      const esHoja =
        m &&
        (m.alphaTest > 0 ||
          /hoja|flor|helecho|margarita|palma_hojas|enredadera/i.test(nombre));
      const esDecoPlana =
        /^DECO_(gravilla|lajas|macizos|pastos|cubresuelos|arbustos_lavanda)/i.test(
          o.name,
        );
      o.castShadow =
        !esVidrio && !esHoja && !esDecoPlana && !(m && m.transparent);
      o.receiveShadow = !esVidrio;
    });
  }

  /* ----- luminarias: pool de PointLight asignadas a las más cercanas ----- */
  const reLuz =
    /luz|led|foco|lampara|aplique|baliza|colgante|candelabro|uplight|down/i;
  const candidatas = [];
  const pool = [];
  for (let i = 0; i < c.lucesActivas; i++) {
    const l = new THREE.PointLight(c.luzColor, 0, c.luzDistancia, 2);
    l.castShadow = false;
    scene.add(l);
    pool.push({ luz: l, cand: null, want: null, k: 0 });
  }

  function registrarLuminarias(root, limpiarPrevias = true) {
    if (limpiarPrevias) {
      candidatas.length = 0;
    }
    const box = new THREE.Box3();
    root.traverse((o) => {
      if (!o.isMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!reLuz.test(o.name) && !reLuz.test(m?.name || "")) return;
      box.setFromObject(o);
      const p = box.getCenter(new THREE.Vector3());
      const col = new THREE.Color(c.luzColor);
      const esDecoBaliza = /^DECO_Baliza/i.test(o.name);
      if (m && m.emissive && m.emissive.getHex() !== 0) col.copy(m.emissive);
      if (m && "emissiveIntensity" in m) {
        if (!m.emissive || m.emissive.getHex() === 0)
          m.emissive = new THREE.Color(c.luzColor);
        m.emissiveIntensity = esDecoBaliza ? 1.15 : 2.2;
      }
      candidatas.push({
        pos: p,
        color: col,
        escalaIntensidad: esDecoBaliza ? 0.35 : 1,
      });
    });
    return candidatas.length;
  }

  let acumulado = 1;
  function actualizarPool(dt, camPos) {
    acumulado += dt;
    if (acumulado > 0.25 && candidatas.length) {
      acumulado = 0;
      const orden = candidatas
        .map((cd) => ({ cd, d: cd.pos.distanceToSquared(camPos) }))
        .sort((a, b) => a.d - b.d);
      const libres = [];
      const elegidas = new Set(orden.slice(0, pool.length).map((x) => x.cd));
      pool.forEach((s) => {
        if (s.want && !elegidas.has(s.want)) s.want = null;
      });
      const yaUsadas = new Set(pool.map((s) => s.want).filter(Boolean));
      elegidas.forEach((cd) => {
        if (!yaUsadas.has(cd)) libres.push(cd);
      });
      pool.forEach((s) => {
        if (!s.want && libres.length) s.want = libres.pop();
      });
    }
    for (const s of pool) {
      if (s.cand !== s.want) {
        s.k -= dt * 5;
        if (s.k <= 0) {
          s.k = 0;
          s.cand = s.want;
          if (s.cand) {
            s.luz.position.copy(s.cand.pos);
            s.luz.color.copy(s.cand.color);
          }
        }
      } else if (s.cand) {
        s.k = Math.min(1, s.k + dt * 3);
      }
      const mult = s.cand ? s.cand.escalaIntensidad || 1 : 1;
      s.luz.intensity = c.luzIntensidad * mult * s.k;
    }
  }

  return {
    luces: { hemi, sun },
    update(dt, camera) {
      sky.position.copy(camera.position);
      actualizarPool(dt, camera.position);
    },
    prepararModelo(root, box) {
      ajustarSol(box);
      configurarSombras(root);
      return registrarLuminarias(root, true);
    },
    registrarLuminariasExtra(objetos = []) {
      objetos.forEach((obj) => registrarLuminarias(obj, false));
      return candidatas.length;
    },
    config: c,
  };
}
