/* =================================
   ENTORNO EXTERIOR (solo visual, no transitable)
- Bosque en anillo: pinos, árboles de hoja ancha y arbustos (InstancedMesh).
- Casas vecinas lejanas con ventanas encendidas.
- Suelo oscuro enorme que se funde con la niebla.
   Devuelve el rectángulo del terreno para fijar el perímetro invisible.
================================= */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Generador pseudoaleatorio con semilla: el bosque es siempre igual
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pintar(geo, color) {
  if (geo.index) geo = geo.toNonIndexed(); // todas sin índice para poder fusionarlas
  const c = new THREE.Color(color);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return geo;
}

function geoPino() {
  const tronco = pintar(
    new THREE.CylinderGeometry(0.12, 0.2, 1.6, 6).translate(0, 0.8, 0),
    0x3b2a1e,
  );
  const capas = [];
  for (let i = 0; i < 4; i++) {
    const r = 1.5 - i * 0.28,
      h = 1.9 - i * 0.2;
    capas.push(
      pintar(
        new THREE.ConeGeometry(r, h, 7).translate(0, 1.5 + i * 1.05, 0),
        0x1d3b2a,
      ),
    );
  }
  return mergeGeometries([tronco, ...capas]);
}

function geoHojaAncha() {
  const tronco = pintar(
    new THREE.CylinderGeometry(0.16, 0.26, 2.4, 6).translate(0, 1.2, 0),
    0x45321f,
  );
  const copas = [
    pintar(
      new THREE.IcosahedronGeometry(1.7, 1).translate(0, 3.6, 0),
      0x2f5a30,
    ),
    pintar(
      new THREE.IcosahedronGeometry(1.2, 1).translate(0.9, 3.1, 0.4),
      0x3a6a35,
    ),
    pintar(
      new THREE.IcosahedronGeometry(1.1, 1).translate(-0.8, 3.3, -0.5),
      0x284d2c,
    ),
  ];
  return mergeGeometries([tronco, ...copas]);
}

function geoArbusto() {
  return mergeGeometries([
    pintar(
      new THREE.IcosahedronGeometry(0.7, 1).translate(0, 0.5, 0),
      0x2c4f2d,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.5, 1).translate(0.55, 0.35, 0.2),
      0x35603a,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.45, 1).translate(-0.5, 0.3, -0.2),
      0x28482a,
    ),
  ]);
}

function texturaSuelo() {
  const N = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#2a3326";
  ctx.fillRect(0, 0, N, N);
  const r = rng(7);
  for (let i = 0; i < 2600; i++) {
    const v = 30 + Math.floor(r() * 36);
    ctx.fillStyle = `rgba(${v},${v + 12},${v - 4},${0.12 + r() * 0.2})`;
    ctx.fillRect(r() * N, r() * N, 2 + r() * 5, 2 + r() * 5);
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(90, 90);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function casaVecina(r, encendida) {
  const g = new THREE.Group();
  const w = 7 + r() * 5,
    d = 6 + r() * 4,
    h = 3 + r() * 2.5;
  const paredes = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setHSL(0.08 + r() * 0.05, 0.12, 0.28 + r() * 0.12),
    roughness: 0.95,
  });
  const techo = new THREE.MeshStandardMaterial({
    color: 0x2b2326,
    roughness: 0.9,
  });
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paredes);
  cuerpo.position.y = h / 2;
  cuerpo.castShadow = cuerpo.receiveShadow = true;
  g.add(cuerpo);
  const tej = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.75, 1.8 + r(), 4),
    techo,
  );
  tej.rotation.y = Math.PI / 4;
  tej.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  tej.position.y = h + 0.9;
  g.add(tej);
  // ventanas (emisivas cálidas, algunas apagadas)
  const nVent = 3 + Math.floor(r() * 3);
  for (let i = 0; i < nVent; i++) {
    const on = encendida && r() > 0.25;
    const m = new THREE.MeshStandardMaterial({
      color: on ? 0xffd9a0 : 0x1a1d26,
      emissive: on ? 0xffb868 : 0x000000,
      emissiveIntensity: on ? 1.8 : 0,
      roughness: 0.3,
    });
    const v = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), m);
    v.position.set(-w / 2 + ((i + 0.5) / nVent) * w, h * 0.55, d / 2 + 0.02);
    g.add(v);
  }
  return g;
}

/**
- @param {THREE.Scene} scene
- @param {THREE.Box3} caja  caja de la casa (para dimensionar el terreno)
- @param {{isTouch:boolean, terreno?:THREE.Box3, zonasLibres?:Array<{minX:number,maxX:number,minZ:number,maxZ:number}>}} opts
- @returns {{terreno:THREE.Box3, objetos:THREE.Object3D[]}}
 */
export function crearEntorno(
  scene,
  caja,
  { isTouch = false, terreno = null, zonasLibres = [] } = {},
) {
  const objetos = [];
  const r = rng(2024);
  const centro = caja.getCenter(new THREE.Vector3());
  const sizeCasa = caja.getSize(new THREE.Vector3());

  // Terreno transitable (perímetro invisible): la casa + un margen de jardín
  const plot = terreno
    ? terreno.clone()
    : caja.clone().expandByVector(new THREE.Vector3(10, 0, 10));
  plot.min.y = caja.min.y;
  plot.max.y = caja.max.y;
  const plotC = plot.getCenter(new THREE.Vector3());
  const plotS = plot.getSize(new THREE.Vector3());
  const yBase = caja.min.y;

  // Suelo exterior enorme, bajo el césped de la casa
  const suelo = new THREE.Mesh(
    new THREE.CircleGeometry(420, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      map: texturaSuelo(),
      roughness: 1,
      metalness: 0,
      color: 0x9aa58f,
    }),
  );
  suelo.position.set(plotC.x, yBase - 0.06, plotC.z);
  suelo.receiveShadow = true;
  suelo.name = "ENTORNO_suelo";
  scene.add(suelo);
  objetos.push(suelo);

  // Dentro del rectángulo del terreno o zonas decoradas no se planta bosque (+ margen)
  const margen = 4.5;
  const dentro = (x, z) => {
    if (
      x > plot.min.x - margen &&
      x < plot.max.x + margen &&
      z > plot.min.z - margen &&
      z < plot.max.z + margen
    ) {
      return true;
    }
    for (let i = 0; i < zonasLibres.length; i++) {
      const zl = zonasLibres[i];
      if (
        x > zl.minX - 2 &&
        x < zl.maxX + 2 &&
        z > zl.minZ - 2 &&
        z < zl.maxZ + 2
      ) {
        return true;
      }
    }
    return false;
  };

  // Reparte N instancias en anillos alrededor del terreno
  function repartir(n, rMin, rMax, escala) {
    const pts = [];
    let intentos = 0;
    const R0 = Math.hypot(plotS.x, plotS.z) * 0.5;
    while (pts.length < n && intentos++ < n * 20) {
      const a = r() * Math.PI * 2;
      const rad = R0 + rMin + Math.pow(r(), 0.7) * (rMax - rMin);
      const x = plotC.x + Math.cos(a) * rad;
      const z = plotC.z + Math.sin(a) * rad;
      if (dentro(x, z)) continue;
      pts.push({
        x,
        z,
        s: escala[0] + r() * (escala[1] - escala[0]),
        ry: r() * Math.PI * 2,
        t: r(),
      });
    }
    return pts;
  }

  function instanciar(geo, puntos, nombre, mat) {
    const mesh = new THREE.InstancedMesh(geo, mat, puntos.length);
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      p = new THREE.Vector3(),
      s = new THREE.Vector3();
    const col = new THREE.Color();
    puntos.forEach((pt, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), pt.ry);
      p.set(pt.x, yBase - 0.06, pt.z);
      s.set(pt.s * (0.85 + pt.t * 0.3), pt.s, pt.s * (0.85 + (1 - pt.t) * 0.3));
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
      col.setHSL(0, 0, 0.75 + pt.t * 0.35); // variación de tono por árbol
      mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = !isTouch;
    mesh.receiveShadow = true;
    mesh.name = nombre;
    mesh.frustumCulled = false;
    scene.add(mesh);
    objetos.push(mesh);
    return mesh;
  }

  const matArbol = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0,
    flatShading: true,
  });
  const k = isTouch ? 0.4 : 1;
  instanciar(
    geoPino(),
    repartir(Math.round(380 * k), 14, 160, [2.4, 4.6]),
    "ENTORNO_pinos",
    matArbol,
  );
  instanciar(
    geoHojaAncha(),
    repartir(Math.round(260 * k), 12, 150, [1.6, 2.8]),
    "ENTORNO_arboles",
    matArbol,
  );
  instanciar(
    geoArbusto(),
    repartir(Math.round(260 * k), 8, 90, [0.9, 1.9]),
    "ENTORNO_arbustos",
    matArbol,
  );
  // línea de bosque lejano denso para tapar el horizonte
  instanciar(
    geoPino(),
    repartir(Math.round(500 * k), 160, 300, [5, 9]),
    "ENTORNO_bosque_lejano",
    matArbol,
  );

  // Casas vecinas, a lo lejos y fuera del terreno
  const nCasas = isTouch ? 4 : 7;
  for (let i = 0; i < nCasas; i++) {
    const a = (i / nCasas) * Math.PI * 2 + r() * 0.5;
    const rad = 70 + r() * 60;
    const c = casaVecina(r, true);
    c.position.set(
      plotC.x + Math.cos(a) * rad,
      yBase - 0.06,
      plotC.z + Math.sin(a) * rad,
    );
    c.rotation.y = -a + Math.PI / 2 + (r() - 0.5) * 0.6; // ventanas hacia la casa
    c.scale.setScalar(1.2 + r() * 0.8);
    c.name = `ENTORNO_vecina_${i}`;
    scene.add(c);
    objetos.push(c);
  }

  void centro;
  void sizeCasa;
  return { terreno: plot, objetos };
}
