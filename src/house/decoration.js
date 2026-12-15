/* =================================
   DECORACIÓN DE CASA Y JARDÍN INVERNAL (solo visual, salvo rocas grandes)
   - Setos y arbustos residenciales (0.9–1.8 m) pegados a muros perimetrales y paredes de la casa
   - Franjas estrechas de gravilla clara, lajas de paso, macizos lavanda y balizas cálidas
   - Paisaje invernal alrededor de toda la explanada blanca: montículos de nieve, rocas nevadas y muñecos de nieve
================================= */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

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
  if (geo.index) geo = geo.toNonIndexed();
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

/* ---------- geometrías procedurales de vegetación ---------- */
function geoArbustoRedondo() {
  return mergeGeometries([
    pintar(
      new THREE.IcosahedronGeometry(0.62, 1)
        .scale(1.0, 0.96, 1.0)
        .translate(0, 0.58, 0),
      0x45633a,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.46, 1).translate(0.36, 0.48, 0.2),
      0x526b45,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.44, 1).translate(-0.34, 0.45, -0.22),
      0x3b5732,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.38, 1).translate(0.08, 0.86, -0.06),
      0x4e6c42,
    ),
  ]);
}

function geoSetoAlargado() {
  return mergeGeometries([
    pintar(
      new THREE.BoxGeometry(1.65, 1.15, 0.72).translate(0, 0.575, 0),
      0x436038,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.46, 1)
        .scale(1.15, 0.85, 0.88)
        .translate(-0.52, 1.04, 0.02),
      0x526b45,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.48, 1)
        .scale(1.15, 0.9, 0.88)
        .translate(0.0, 1.08, -0.02),
      0x4b683f,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.46, 1)
        .scale(1.15, 0.85, 0.88)
        .translate(0.52, 1.03, 0.02),
      0x5c774d,
    ),
  ]);
}

function geoArbustoLavanda() {
  const partes = [
    pintar(
      new THREE.IcosahedronGeometry(0.48, 1)
        .scale(1.05, 0.78, 1.05)
        .translate(0, 0.38, 0),
      0x4c6842,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.36, 1).translate(0.28, 0.34, 0.18),
      0x58734c,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.34, 1).translate(-0.26, 0.32, -0.16),
      0x45603c,
    ),
  ];
  const espigas = [
    [0, 0.88, 0, 0x9670bd],
    [0.24, 0.8, 0.16, 0xb9a0d5],
    [-0.25, 0.82, -0.14, 0x9670bd],
    [0.14, 0.85, -0.22, 0xd5c0e8],
    [-0.18, 0.78, 0.21, 0xb9a0d5],
    [0.28, 0.74, -0.08, 0x9670bd],
    [-0.08, 0.84, 0.26, 0xd5c0e8],
  ];
  espigas.forEach(([x, y, z, col]) => {
    partes.push(
      pintar(new THREE.ConeGeometry(0.085, 0.34, 5).translate(x, y, z), col),
    );
  });
  return mergeGeometries(partes);
}

function geoCubresuelo() {
  return mergeGeometries([
    pintar(
      new THREE.IcosahedronGeometry(0.46, 1)
        .scale(1.15, 0.44, 1.1)
        .translate(0, 0.2, 0),
      0x526b45,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.34, 1)
        .scale(1.1, 0.46, 1.05)
        .translate(0.32, 0.17, 0.18),
      0x627d53,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.32, 1)
        .scale(1.05, 0.44, 1.05)
        .translate(-0.28, 0.16, -0.16),
      0x4b6440,
    ),
  ]);
}

function geoGravilla() {
  return new THREE.DodecahedronGeometry(0.042, 0).scale(1.2, 0.48, 1.05);
}

function geoLaja() {
  return new THREE.CylinderGeometry(0.36, 0.39, 0.04, 7).scale(1.1, 1, 0.82);
}

/* ---------- geometrías invernales: rocas nevadas, montículos y muñecos de nieve ---------- */
function geoRocaNevada() {
  const g = new THREE.DodecahedronGeometry(0.52, 1);
  if (g.index) g = g.toNonIndexed();
  const pos = g.attributes.position;
  const arr = new Float32Array(pos.count * 3);
  const colRoca = new THREE.Color(0x6d6973);
  const colNieve = new THREE.Color(0xf6f4fb);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const f = 0.86 + 0.2 * Math.sin(x * 5.2 + z * 3.8);
    const ny = Math.max(-0.2, y * f * 0.72);
    pos.setXYZ(i, x * f * 1.18, ny, z * f * 1.05);

    // Parte superior cubierta de nieve suave
    const tNieve = THREE.MathUtils.smoothstep(ny, 0.05, 0.22);
    cTmp.copy(colRoca).lerp(colNieve, tNieve);
    arr[i * 3] = cTmp.r;
    arr[i * 3 + 1] = cTmp.g;
    arr[i * 3 + 2] = cTmp.b;
  }
  g.computeVertexNormals();
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return g;
}

function geoMonticuloNieve() {
  const partes = [
    pintar(
      new THREE.IcosahedronGeometry(1.35, 2)
        .scale(1.45, 0.34, 1.25)
        .translate(0, 0.08, 0),
      0xf4f2fa,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.95, 2)
        .scale(1.25, 0.32, 1.15)
        .translate(0.92, 0.05, 0.38),
      0xebe7f5,
    ),
    pintar(
      new THREE.IcosahedronGeometry(0.85, 2)
        .scale(1.2, 0.3, 1.2)
        .translate(-0.85, 0.04, -0.32),
      0xf8f7fc,
    ),
  ];
  return mergeGeometries(partes);
}

function geoMunecoNieve() {
  const piezas = [];
  const blancoNieve = 0xfaf8ff;
  const blancoSombra = 0xeae5f5;
  const carbon = 0x26232c;
  const zanahoria = 0xe67329;
  const bufanda = 0x8e63b8;
  const sombrero = 0x2d2836;
  const cintaSombrero = 0xb9a0d5;
  const rama = 0x5c4230;

  // 1. Tres esferas del cuerpo (base, torso, cabeza)
  piezas.push(
    pintar(
      new THREE.SphereGeometry(0.46, 14, 12)
        .scale(1.04, 0.92, 1.04)
        .translate(0, 0.38, 0),
      blancoSombra,
    ),
    pintar(
      new THREE.SphereGeometry(0.34, 14, 12)
        .scale(1.02, 0.94, 1.02)
        .translate(0, 0.94, 0),
      blancoNieve,
    ),
    pintar(
      new THREE.SphereGeometry(0.24, 14, 12).translate(0, 1.4, 0),
      blancoNieve,
    ),
  );

  // 2. Montículo pequeño de nieve en la base para integrarlo al suelo
  piezas.push(
    pintar(
      new THREE.IcosahedronGeometry(0.68, 1)
        .scale(1.2, 0.22, 1.2)
        .translate(0, 0.05, 0),
      blancoSombra,
    ),
  );

  // 3. Bufanda lavanda alrededor del cuello + caída frontal
  piezas.push(
    pintar(
      new THREE.TorusGeometry(0.23, 0.052, 8, 18)
        .rotateX(Math.PI * 0.5)
        .translate(0, 1.19, 0),
      bufanda,
    ),
    pintar(
      new THREE.BoxGeometry(0.09, 0.34, 0.045)
        .rotateZ(-0.12)
        .translate(0.11, 1.02, 0.22),
      bufanda,
    ),
  );

  // 4. Sombrero de copa elegante con cinta lila
  piezas.push(
    pintar(
      new THREE.CylinderGeometry(0.32, 0.32, 0.03, 16).translate(0, 1.6, 0),
      sombrero,
    ),
    pintar(
      new THREE.CylinderGeometry(0.19, 0.2, 0.26, 16).translate(0, 1.74, 0),
      sombrero,
    ),
    pintar(
      new THREE.CylinderGeometry(0.203, 0.203, 0.05, 16).translate(0, 1.64, 0),
      cintaSombrero,
    ),
  );

  // 5. Nariz de zanahoria (apuntando hacia +Z)
  piezas.push(
    pintar(
      new THREE.ConeGeometry(0.038, 0.22, 8)
        .rotateX(Math.PI * 0.5)
        .translate(0, 1.4, 0.31),
      zanahoria,
    ),
  );

  // 6. Ojos, sonrisa y botones de carbón
  const puntosCarbon = [
    [-0.08, 1.46, 0.21, 0.025],
    [0.08, 1.46, 0.21, 0.025],
    [-0.07, 1.33, 0.22, 0.016],
    [-0.025, 1.31, 0.23, 0.016],
    [0.025, 1.31, 0.23, 0.016],
    [0.07, 1.33, 0.22, 0.016],
    [0, 1.02, 0.33, 0.028],
    [0, 0.89, 0.34, 0.028],
    [0, 0.76, 0.31, 0.028],
  ];
  puntosCarbon.forEach(([x, y, z, rad]) => {
    piezas.push(
      pintar(new THREE.SphereGeometry(rad, 7, 6).translate(x, y, z), carbon),
    );
  });

  // 7. Brazos de rama
  piezas.push(
    pintar(
      new THREE.CylinderGeometry(0.016, 0.026, 0.54, 6)
        .rotateZ(-0.95)
        .translate(0.48, 1.06, 0.02),
      rama,
    ),
    pintar(
      new THREE.CylinderGeometry(0.016, 0.026, 0.54, 6)
        .rotateZ(0.95)
        .translate(-0.48, 1.06, 0.02),
      rama,
    ),
  );

  return mergeGeometries(piezas);
}

function geoPastoOrnamental() {
  const hojas = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const tilt = 0.28 + (i % 3) * 0.12;
    const h = 0.65 + (i % 2) * 0.2;
    const b = new THREE.ConeGeometry(0.028, h, 4);
    b.translate(0, h * 0.5, 0);
    b.rotateZ(tilt);
    b.rotateY(a);
    hojas.push(pintar(b, i % 2 === 0 ? 0x5c784b : 0x769162));
  }
  return mergeGeometries(hojas);
}

function geoMacizoFlores() {
  const piezas = [
    pintar(
      new THREE.IcosahedronGeometry(0.3, 1)
        .scale(1.2, 0.45, 1.2)
        .translate(0, 0.13, 0),
      0x4e6942,
    ),
  ];
  const tonos = [0x9670bd, 0xb9a0d5, 0xd5c0e8, 0x8962b2];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const rad = 0.12 + (i % 3) * 0.07;
    const y = 0.25 + (i % 2) * 0.08;
    piezas.push(
      pintar(
        new THREE.DodecahedronGeometry(0.072, 0).translate(
          Math.cos(a) * rad,
          y,
          Math.sin(a) * rad,
        ),
        tonos[i % tonos.length],
      ),
    );
  }
  return mergeGeometries(piezas);
}

/* ---------- detección de muros perimetrales y paredes de la casa ---------- */
function extraerSegmentosMuros(model, houseBox) {
  const reMuro = /(^|_)(Muro|Cerco|Pared|Barda|Tapia|Perimetro)/i;
  const reIgnorar =
    /^(Pasto|Nat_|Planta|Puerta|Mampara|Ventana|Vidrio|Escalon|Loseta|Corte_|Cuadro|Alfombra)/i;
  const murosPerimetrales = [];
  const paredesCasa = [];
  const box = new THREE.Box3();
  const size = new THREE.Vector3();

  const nucleoCasa = new THREE.Box3(
    new THREE.Vector3(-7.2, houseBox.min.y, -7.2),
    new THREE.Vector3(7.2, houseBox.max.y, 6.2),
  );

  model.traverse((obj) => {
    if (!obj.isMesh || !obj.visible) return;
    if (reIgnorar.test(obj.name)) return;

    box.setFromObject(obj);
    if (box.isEmpty()) return;
    box.getSize(size);

    if (box.min.y > houseBox.min.y + 0.9) return;
    if (size.y < 0.75) return;
    if (size.x > 4.5 && size.z > 4.5) return;

    let nombreCompleto = obj.name || "";
    for (let p = obj.parent; p && p !== model; p = p.parent) {
      if (p.name) nombreCompleto += ` ${p.name}`;
    }

    const tieneNombreMuro = reMuro.test(nombreCompleto);
    const esDelgadoYAlto =
      Math.min(size.x, size.z) <= 1.2 && Math.max(size.x, size.z) >= 1.2;

    if (!tieneNombreMuro && !esDelgadoYAlto) return;

    const centro = box.getCenter(new THREE.Vector3());
    const fueraDeCasa =
      centro.x < nucleoCasa.min.x - 0.3 ||
      centro.x > nucleoCasa.max.x + 0.3 ||
      centro.z < nucleoCasa.min.z - 0.3 ||
      centro.z > nucleoCasa.max.z + 0.3;

    if (fueraDeCasa) {
      murosPerimetrales.push(box.clone());
    } else {
      paredesCasa.push(box.clone());
    }
  });

  if (paredesCasa.length === 0) {
    const y0 = houseBox.min.y;
    const y1 = houseBox.min.y + 2.8;
    paredesCasa.push(
      new THREE.Box3(
        new THREE.Vector3(-7, y0, -7),
        new THREE.Vector3(7, y1, -6.7),
      ),
      new THREE.Box3(
        new THREE.Vector3(-7, y0, 4.2),
        new THREE.Vector3(7, y1, 4.5),
      ),
      new THREE.Box3(
        new THREE.Vector3(-7, y0, -7),
        new THREE.Vector3(-6.7, y1, 4.5),
      ),
      new THREE.Box3(
        new THREE.Vector3(6.7, y0, -7),
        new THREE.Vector3(7, y1, 4.5),
      ),
    );
  }

  return { murosPerimetrales, paredesCasa, nucleoCasa };
}

function construirZonasExcluidas(model, houseBox) {
  const zonas = [];
  const reAcceso =
    /^(Puerta.*hoja|Mampara_PB|Loseta_escalon|Escalon_|Escalera)/i;
  const box = new THREE.Box3();

  model.traverse((obj) => {
    if (!obj.name || !reAcceso.test(obj.name)) return;
    box.setFromObject(obj);
    if (box.isEmpty()) return;
    if (box.min.y > houseBox.min.y + 2.8) return;
    zonas.push({
      minX: box.min.x - 1.25,
      maxX: box.max.x + 1.25,
      minZ: box.min.z - 1.45,
      maxZ: box.max.z + 1.45,
    });
  });

  // Paso libre garantizado en fachada frontal: puerta principal y camino de entrada
  zonas.push({
    minX: -0.6,
    maxX: 3.5,
    minZ: 3.5,
    maxZ: 9.5,
  });

  // Paso libre al pie de la escalera flotante exterior
  zonas.push({
    minX: -7.7,
    maxX: -5.1,
    minZ: -3.5,
    maxZ: 2.4,
  });

  return zonas;
}

function estaEnZonaExcluida(x, z, zonas) {
  for (let i = 0; i < zonas.length; i++) {
    const r = zonas[i];
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return true;
    }
  }
  return false;
}

function distanciaACajaXZ(x, z, box) {
  const dx = Math.max(box.min.x - x, 0, x - box.max.x);
  const dz = Math.max(box.min.z - z, 0, z - box.max.z);
  return Math.hypot(dx, dz);
}

/**
 * Genera decoración de casa, jardín y entorno invernal nevado.
 * @param {THREE.Scene} scene
 * @param {THREE.Object3D} model
 * @param {{ isTouch?: boolean, terreno?: THREE.Box3, config?: object }} opts
 * @returns {{ objetos: THREE.Object3D[], zonasLibres: Array<{minX:number,maxX:number,minZ:number,maxZ:number}> }}
 */
export function crearDecoracion(
  scene,
  model,
  { isTouch = false, terreno = null, config = {} } = {},
) {
  const decoCfg = {
    densidadArbustos: 1,
    densidadGravilla: 1,
    activarBalizas: true,
    activarNieve: true,
    distanciaParedMin: 0.3,
    distanciaParedMax: 0.6,
    colisionRocasGrandes: true,
    colorPiedra: 0xd9d2c5,
    colorRoca: 0x8b8694,
    colorBalizaLuz: 0xffb86b,
    ...(config.decoracion || config || {}),
  };

  const r = rng(12122026);
  const objetos = [];
  const houseBox = new THREE.Box3().setFromObject(model);
  const yBase = houseBox.min.y;

  const plot = terreno
    ? terreno.clone()
    : houseBox.clone().expandByVector(new THREE.Vector3(14, 0, 14));

  const { murosPerimetrales, paredesCasa, nucleoCasa } = extraerSegmentosMuros(
    model,
    houseBox,
  );
  const zonasExcluidas = construirZonasExcluidas(model, houseBox);

  const zonasLibres = [
    {
      minX: plot.min.x - 1.5,
      maxX: plot.max.x + 1.5,
      minZ: plot.min.z - 1.5,
      maxZ: plot.max.z + 1.5,
    },
  ];

  const factorDispositivo = isTouch ? 0.34 : 1;
  const maxTotalInstancias = isTouch ? 1000 : 3000;
  let totalInstancias = 0;

  function registrarInstanced(
    geo,
    mat,
    matrices,
    colores,
    nombre,
    castShadow = false,
  ) {
    if (!matrices.length) {
      geo.dispose();
      mat.dispose();
      return null;
    }
    const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
    const col = new THREE.Color();
    for (let i = 0; i < matrices.length; i++) {
      mesh.setMatrixAt(i, matrices[i]);
      if (colores && colores[i]) {
        col.copy(colores[i]);
        mesh.setColorAt(i, col);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = !isTouch && castShadow;
    mesh.receiveShadow = true;
    mesh.name = nombre;
    mesh.frustumCulled = false;
    scene.add(mesh);
    objetos.push(mesh);
    totalInstancias += matrices.length;
    return mesh;
  }

  /* =========================================================
     A) ARBUSTOS Y SETOS EN MUROS PERIMETRALES Y PAREDES DE LA CASA
  ========================================================= */
  const puntosArbustos = [];
  const houseCenter = nucleoCasa.getCenter(new THREE.Vector3());
  const pasoBase =
    (isTouch ? 1.15 : 0.92) / Math.max(0.5, decoCfg.densidadArbustos);

  function sembrarHileraMuro(mBox, esPerimetral) {
    const sx = mBox.max.x - mBox.min.x;
    const sz = mBox.max.z - mBox.min.z;
    const largo = Math.max(sx, sz);
    const horizontal = sx >= sz;
    const mCentro = mBox.getCenter(new THREE.Vector3());

    const normales = [];
    if (esPerimetral) {
      normales.push(-1, 1);
    } else {
      if (horizontal) {
        normales.push(mCentro.z >= houseCenter.z ? 1 : -1);
      } else {
        normales.push(mCentro.x >= houseCenter.x ? 1 : -1);
      }
    }

    const numFilas = isTouch ? 2 : 3;

    normales.forEach((signo) => {
      for (let fila = 0; fila < numFilas; fila++) {
        const distFila =
          fila === 0
            ? decoCfg.distanciaParedMin +
              r() * (decoCfg.distanciaParedMax - decoCfg.distanciaParedMin)
            : fila === 1
              ? 0.95 + r() * 0.35
              : 1.42 + r() * 0.35;

        const pasoFila = fila === 2 ? pasoBase * 0.85 : pasoBase;
        const nPasos = Math.max(1, Math.floor(largo / pasoFila));

        for (let i = 0; i <= nPasos; i++) {
          const t = nPasos === 0 ? 0.5 : i / nPasos;
          const jitterLong =
            (r() - 0.5) * 0.28 + (fila % 2 === 1 ? pasoFila * 0.35 : 0);

          const baseX = horizontal
            ? THREE.MathUtils.lerp(mBox.min.x + 0.35, mBox.max.x - 0.35, t) +
              jitterLong
            : (signo > 0 ? mBox.max.x : mBox.min.x) + signo * distFila;
          const baseZ = horizontal
            ? (signo > 0 ? mBox.max.z : mBox.min.z) + signo * distFila
            : THREE.MathUtils.lerp(mBox.min.z + 0.35, mBox.max.z - 0.35, t) +
              jitterLong;

          if (
            baseX > nucleoCasa.min.x + 0.35 &&
            baseX < nucleoCasa.max.x - 0.35 &&
            baseZ > nucleoCasa.min.z + 0.35 &&
            baseZ < nucleoCasa.max.z - 0.35
          ) {
            continue;
          }

          if (baseX < plot.min.x + 0.45 || baseX > plot.max.x - 0.45) continue;
          if (baseZ < plot.min.z + 0.45 || baseZ > plot.max.z - 0.45) continue;
          if (estaEnZonaExcluida(baseX, baseZ, zonasExcluidas)) continue;

          const sepMin = fila === 2 ? 0.68 : 0.82;
          let muyCerca = false;
          for (let k = 0; k < puntosArbustos.length; k++) {
            const prev = puntosArbustos[k];
            if (Math.hypot(prev.x - baseX, prev.z - baseZ) < sepMin) {
              muyCerca = true;
              break;
            }
          }
          if (muyCerca) continue;

          let tipo;
          if (fila === 0) {
            tipo = r() < 0.58 ? 1 : 0;
          } else if (fila === 1) {
            tipo = r() < 0.52 ? 2 : 0;
          } else {
            tipo = r() < 0.82 ? 3 : 2;
          }

          const escala = 0.85 + r() * 0.4;
          const rotBase = horizontal
            ? signo > 0
              ? 0
              : Math.PI
            : signo > 0
              ? Math.PI * 0.5
              : -Math.PI * 0.5;
          const rotY =
            tipo === 1 ? rotBase + (r() - 0.5) * 0.22 : r() * Math.PI * 2;

          puntosArbustos.push({
            x: baseX,
            z: baseZ,
            tipo,
            rotY,
            escala,
            tono: r(),
          });
        }
      }
    });
  }

  murosPerimetrales.forEach((mBox) => sembrarHileraMuro(mBox, true));
  paredesCasa.forEach((mBox) => sembrarHileraMuro(mBox, false));

  const bucketsArbustos = [[], [], [], []];
  const coloresArbustos = [[], [], [], []];
  const mTmp = new THREE.Matrix4();
  const qTmp = new THREE.Quaternion();
  const pTmp = new THREE.Vector3();
  const sTmp = new THREE.Vector3();
  const axisY = new THREE.Vector3(0, 1, 0);

  puntosArbustos.slice(0, isTouch ? 240 : 660).forEach((pt) => {
    qTmp.setFromAxisAngle(axisY, pt.rotY);
    pTmp.set(pt.x, yBase - 0.015, pt.z);
    sTmp.set(
      pt.escala * (0.92 + pt.tono * 0.16),
      pt.escala * (0.9 + (1 - pt.tono) * 0.2),
      pt.escala * (0.92 + (1 - pt.tono) * 0.16),
    );
    mTmp.compose(pTmp, qTmp, sTmp);
    bucketsArbustos[pt.tipo].push(mTmp.clone());

    const c = new THREE.Color().setHSL(0, 0, 0.82 + pt.tono * 0.26);
    coloresArbustos[pt.tipo].push(c);
  });

  const matFollaje = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    metalness: 0,
    flatShading: true,
  });

  registrarInstanced(
    geoArbustoRedondo(),
    matFollaje.clone(),
    bucketsArbustos[0],
    coloresArbustos[0],
    "DECO_arbustos_redondos",
    true,
  );
  registrarInstanced(
    geoSetoAlargado(),
    matFollaje.clone(),
    bucketsArbustos[1],
    coloresArbustos[1],
    "DECO_setos_perimetrales",
    true,
  );
  registrarInstanced(
    geoArbustoLavanda(),
    matFollaje.clone(),
    bucketsArbustos[2],
    coloresArbustos[2],
    "DECO_arbustos_lavanda",
    false,
  );
  registrarInstanced(
    geoCubresuelo(),
    matFollaje.clone(),
    bucketsArbustos[3],
    coloresArbustos[3],
    "DECO_cubresuelos",
    false,
  );

  /* =========================================================
     B) FRANJAS DE GRAVILLA, LAJAS, MACIZOS DE FLORES Y PASTOS
  ========================================================= */
  const targetGravilla = Math.min(
    isTouch ? 260 : 820,
    Math.round(820 * factorDispositivo * decoCfg.densidadGravilla),
  );
  const matGravilla = [];
  const colGravilla = [];

  let intentos = 0;
  while (
    matGravilla.length < targetGravilla &&
    intentos++ < targetGravilla * 12
  ) {
    const enCamino = r() < 0.65;
    let gx, gz;
    if (enCamino) {
      const ladoIzq = r() < 0.5;
      gx = ladoIzq ? -0.68 + r() * 0.55 : 2.98 + r() * 0.58;
      gz = 4.4 + r() * 2.5;
    } else {
      const pared = paredesCasa[Math.floor(r() * paredesCasa.length)];
      const horizontal = pared.max.x - pared.min.x >= pared.max.z - pared.min.z;
      const banda = 0.25 + r() * 0.45;
      if (horizontal) {
        const signo =
          pared.getCenter(new THREE.Vector3()).z >= houseCenter.z ? 1 : -1;
        gx = THREE.MathUtils.lerp(pared.min.x, pared.max.x, r());
        gz = (signo > 0 ? pared.max.z : pared.min.z) + signo * banda;
      } else {
        const signo =
          pared.getCenter(new THREE.Vector3()).x >= houseCenter.x ? 1 : -1;
        gx = (signo > 0 ? pared.max.x : pared.min.x) + signo * banda;
        gz = THREE.MathUtils.lerp(pared.min.z, pared.max.z, r());
      }
    }

    if (
      gx > nucleoCasa.min.x + 0.3 &&
      gx < nucleoCasa.max.x - 0.3 &&
      gz > nucleoCasa.min.z + 0.3 &&
      gz < nucleoCasa.max.z - 0.3
    ) {
      continue;
    }
    if (estaEnZonaExcluida(gx, gz, zonasExcluidas)) continue;

    qTmp.setFromEuler(new THREE.Euler(r() * 0.4, r() * Math.PI * 2, r() * 0.4));
    pTmp.set(gx, yBase + 0.004, gz);
    const sc = 0.65 + r() * 0.85;
    sTmp.set(sc, sc * 0.65, sc);
    mTmp.compose(pTmp, qTmp, sTmp);
    matGravilla.push(mTmp.clone());

    const c = new THREE.Color(decoCfg.colorPiedra).offsetHSL(
      0,
      0,
      (r() - 0.5) * 0.12,
    );
    colGravilla.push(c);
  }

  registrarInstanced(
    geoGravilla(),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0,
      flatShading: true,
    }),
    matGravilla,
    colGravilla,
    "DECO_gravilla_clara",
    false,
  );

  // Lajas de paso en senderos secundarios
  const senderos = [
    [
      [4.5, 5.1],
      [5.2, 3.6],
      [5.5, 2.0],
      [5.4, 0.3],
      [5.1, -1.4],
      [4.6, -3.1],
    ],
    [
      [-3.8, 5.2],
      [-4.9, 3.8],
      [-5.5, 2.2],
      [-5.2, -1.2],
      [-4.5, -2.9],
    ],
  ];

  const matLajas = [];
  const colLajas = [];
  senderos.forEach((ruta) => {
    ruta.forEach(([lx, lz]) => {
      if (
        lx < plot.min.x + 0.8 ||
        lx > plot.max.x - 0.8 ||
        lz < plot.min.z + 0.8 ||
        lz > plot.max.z - 0.8
      ) {
        return;
      }
      if (estaEnZonaExcluida(lx, lz, zonasExcluidas)) return;
      qTmp.setFromAxisAngle(axisY, r() * Math.PI);
      pTmp.set(lx, yBase + 0.005, lz);
      const sc = 0.88 + r() * 0.22;
      sTmp.set(sc, 1, sc);
      mTmp.compose(pTmp, qTmp, sTmp);
      matLajas.push(mTmp.clone());
      colLajas.push(
        new THREE.Color(0xc8bfb0).offsetHSL(0, 0, (r() - 0.5) * 0.08),
      );
    });
  });

  registrarInstanced(
    geoLaja(),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0,
    }),
    matLajas,
    colLajas,
    "DECO_lajas_paso",
    false,
  );

  // Macizos de flores lavanda/lila y pastos ornamentales
  const matFlores = [];
  const matPastos = [];
  const puntosMacizos = [
    [-2.4, 5.8],
    [-2.9, 5.2],
    [4.1, 5.8],
    [4.6, 5.1],
    [5.6, 1.4],
    [5.8, -1.8],
    [-5.3, 1.6],
    [-5.5, -2.0],
    [2.4, -6.1],
    [-2.2, -6.0],
  ];

  puntosMacizos.forEach(([mx, mz]) => {
    const subCount = isTouch ? 2 : 4;
    for (let j = 0; j < subCount; j++) {
      const fx = mx + (r() - 0.5) * 1.1;
      const fz = mz + (r() - 0.5) * 1.1;
      if (
        fx < plot.min.x + 0.6 ||
        fx > plot.max.x - 0.6 ||
        fz < plot.min.z + 0.6 ||
        fz > plot.max.z - 0.6
      ) {
        continue;
      }
      if (estaEnZonaExcluida(fx, fz, zonasExcluidas)) continue;
      if (distanciaACajaXZ(fx, fz, nucleoCasa) < 0.35) continue;

      qTmp.setFromAxisAngle(axisY, r() * Math.PI * 2);
      pTmp.set(fx, yBase - 0.005, fz);
      const sc = 0.85 + r() * 0.4;
      sTmp.set(sc, sc, sc);
      mTmp.compose(pTmp, qTmp, sTmp);

      if (j % 2 === 0) {
        matFlores.push(mTmp.clone());
      } else {
        matPastos.push(mTmp.clone());
      }
    }
  });

  registrarInstanced(
    geoMacizoFlores(),
    matFollaje.clone(),
    matFlores,
    null,
    "DECO_macizos_lavanda",
    false,
  );

  registrarInstanced(
    geoPastoOrnamental(),
    matFollaje.clone(),
    matPastos,
    null,
    "DECO_pastos_ornamentales",
    false,
  );

  /* =========================================================
     C) PAISAJE INVERNAL ALREDEDOR DE TODA LA EXPLANADA BLANCA
        - Montículos de nieve
        - Grupos de rocas nevadas (con colisión en las grandes)
        - Muñecos de nieve mirando hacia la casa / el recorrido
  ========================================================= */
  const matMonticulos = [];
  const colMonticulos = [];
  const matRocas = [];
  const colRocas = [];
  const rocasColisionables = [];
  const matMunecos = [];
  const colMunecos = [];
  const puntosOcupadosInvernales = [];

  if (decoCfg.activarNieve) {
    // 1. Montículos de nieve distribuidos en anillos suaves por toda la explanada blanca alrededor de la casa
    const targetMonticulos = isTouch ? 36 : 95;
    let intentosMont = 0;

    while (
      matMonticulos.length < targetMonticulos &&
      intentosMont++ < targetMonticulos * 18
    ) {
      const mx = THREE.MathUtils.lerp(plot.min.x + 1.4, plot.max.x - 1.4, r());
      const mz = THREE.MathUtils.lerp(plot.min.z + 1.4, plot.max.z - 1.4, r());

      // Dejar despejada la casa y la franja inmediata de 1.8 m alrededor de ella
      if (
        mx > nucleoCasa.min.x - 1.9 &&
        mx < nucleoCasa.max.x + 1.9 &&
        mz > nucleoCasa.min.z - 1.9 &&
        mz < nucleoCasa.max.z + 1.9
      ) {
        continue;
      }
      if (estaEnZonaExcluida(mx, mz, zonasExcluidas)) continue;

      let muyCerca = false;
      for (let i = 0; i < puntosOcupadosInvernales.length; i++) {
        const pt = puntosOcupadosInvernales[i];
        if (Math.hypot(pt.x - mx, pt.z - mz) < 2.2) {
          muyCerca = true;
          break;
        }
      }
      if (muyCerca) continue;

      const sc = 0.8 + r() * 0.95;
      qTmp.setFromAxisAngle(axisY, r() * Math.PI * 2);
      pTmp.set(mx, yBase - 0.02, mz);
      sTmp.set(
        sc * (0.9 + r() * 0.35),
        sc * (0.75 + r() * 0.45),
        sc * (0.9 + r() * 0.35),
      );
      mTmp.compose(pTmp, qTmp, sTmp);
      matMonticulos.push(mTmp.clone());
      colMonticulos.push(
        new THREE.Color(0xf6f4fc).offsetHSL(0.72, 0.04, (r() - 0.5) * 0.04),
      );
      puntosOcupadosInvernales.push({ x: mx, z: mz, r: 1.5 * sc });
    }

    registrarInstanced(
      geoMonticuloNieve(),
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0,
        flatShading: true,
      }),
      matMonticulos,
      colMonticulos,
      "DECO_monticulos_nieve",
      false,
    );

    // 2. Grupos de rocas nevadas repartidos por todo el perímetro y jardín blanco
    const gruposRocas = [
      { x: -3.4, z: 6.8, count: 4, maxScale: 1.35 },
      { x: 5.5, z: 6.2, count: 4, maxScale: 1.3 },
      { x: 6.8, z: -3.6, count: 5, maxScale: 1.45 },
      { x: -6.2, z: -4.4, count: 4, maxScale: 1.35 },
      { x: 0.4, z: -7.6, count: 4, maxScale: 1.25 },
      { x: -11.5, z: 10.5, count: 5, maxScale: 1.6 },
      { x: 11.2, z: 10.8, count: 5, maxScale: 1.55 },
      { x: -12.0, z: -10.5, count: 5, maxScale: 1.65 },
      { x: 11.8, z: -10.2, count: 5, maxScale: 1.55 },
      { x: -11.8, z: 1.2, count: 4, maxScale: 1.4 },
      { x: 11.6, z: 1.8, count: 4, maxScale: 1.4 },
      { x: -4.8, z: 12.2, count: 4, maxScale: 1.35 },
      { x: 6.4, z: 12.0, count: 4, maxScale: 1.35 },
    ];

    gruposRocas.forEach((grp) => {
      for (let i = 0; i < grp.count; i++) {
        const a = (i / grp.count) * Math.PI * 2 + r() * 0.65;
        const dist = i === 0 ? 0 : 0.55 + r() * 0.95;
        const rx = grp.x + Math.cos(a) * dist;
        const rz = grp.z + Math.sin(a) * dist;

        if (
          rx < plot.min.x + 0.9 ||
          rx > plot.max.x - 0.9 ||
          rz < plot.min.z + 0.9 ||
          rz > plot.max.z - 0.9
        ) {
          continue;
        }
        if (
          rx > nucleoCasa.min.x - 0.8 &&
          rx < nucleoCasa.max.x + 0.8 &&
          rz > nucleoCasa.min.z - 0.8 &&
          rz < nucleoCasa.max.z + 0.8
        ) {
          continue;
        }
        if (estaEnZonaExcluida(rx, rz, zonasExcluidas)) continue;

        const sc = i === 0 ? grp.maxScale : 0.55 + r() * 0.5;
        qTmp.setFromEuler(
          new THREE.Euler(r() * 0.18, r() * Math.PI * 2, r() * 0.18),
        );
        pTmp.set(rx, yBase + 0.05 * sc, rz);
        sTmp.set(sc * (0.9 + r() * 0.25), sc * 0.85, sc * (0.9 + r() * 0.25));
        mTmp.compose(pTmp, qTmp, sTmp);
        matRocas.push(mTmp.clone());
        colRocas.push(
          new THREE.Color(0xffffff).offsetHSL(0, 0, (r() - 0.5) * 0.08),
        );
        puntosOcupadosInvernales.push({ x: rx, z: rz, r: 0.9 * sc });

        if (decoCfg.colisionRocasGrandes && sc >= 1.1) {
          const colBoxMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.85 * sc, 0.7 * sc, 0.85 * sc),
            new THREE.MeshBasicMaterial({ visible: false }),
          );
          colBoxMesh.position.set(rx, yBase + 0.35 * sc, rz);
          colBoxMesh.name = `DECO_roca_colision_${rocasColisionables.length + 1}`;
          scene.add(colBoxMesh);
          objetos.push(colBoxMesh);
          rocasColisionables.push(colBoxMesh);
        }
      }
    });

    registrarInstanced(
      geoRocaNevada(),
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.86,
        metalness: 0,
        flatShading: true,
      }),
      matRocas,
      colRocas,
      "DECO_rocas_nevadas",
      true,
    );

    // 3. Muñecos de nieve repartidos por el jardín frontal, laterales y fondo
    const ubicacionesMunecos = [
      { x: -2.4, z: 8.6, scale: 1.05 }, // Izquierda del camino frontal (bien visible al llegar)
      { x: 4.8, z: 8.2, scale: 0.95 }, // Derecha del camino frontal
      { x: -8.6, z: 6.4, scale: 1.12 }, // Jardín frontal izquierdo
      { x: 9.2, z: 4.2, scale: 1.0 }, // Jardín lateral derecho
      { x: -9.4, z: -2.6, scale: 0.92 }, // Jardín lateral izquierdo
      { x: 8.8, z: -7.8, scale: 1.08 }, // Jardín posterior derecho
      { x: -6.8, z: -9.6, scale: 0.98 }, // Jardín posterior izquierdo
      { x: 1.6, z: -10.4, scale: 1.04 }, // Fondo central
    ];

    ubicacionesMunecos.slice(0, isTouch ? 4 : 8).forEach((mn) => {
      const mx = mn.x + (r() - 0.5) * 0.8;
      const mz = mn.z + (r() - 0.5) * 0.8;
      if (
        mx < plot.min.x + 1.0 ||
        mx > plot.max.x - 1.0 ||
        mz < plot.min.z + 1.0 ||
        mz > plot.max.z - 1.0
      ) {
        return;
      }
      if (estaEnZonaExcluida(mx, mz, zonasExcluidas)) return;

      // Orientar ligeramente hacia la entrada de la casa (x ~ 1.5, z ~ 6.5)
      const angleToFront = Math.atan2(1.5 - mx, 6.8 - mz) + (r() - 0.5) * 0.65;
      qTmp.setFromAxisAngle(axisY, angleToFront);
      pTmp.set(mx, yBase - 0.01, mz);
      const sc = mn.scale * (0.94 + r() * 0.14);
      sTmp.set(sc, sc, sc);
      mTmp.compose(pTmp, qTmp, sTmp);
      matMunecos.push(mTmp.clone());
      colMunecos.push(new THREE.Color(0xffffff));

      // Colisión suave para que el jugador no atraviese los muñecos de nieve
      const colSnowman = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42 * sc, 0.48 * sc, 1.65 * sc, 8),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      colSnowman.position.set(mx, yBase + 0.82 * sc, mz);
      colSnowman.name = `DECO_roca_colision_muneco_${matMunecos.length}`;
      scene.add(colSnowman);
      objetos.push(colSnowman);
    });

    registrarInstanced(
      geoMunecoNieve(),
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.72,
        metalness: 0,
        flatShading: false,
      }),
      matMunecos,
      colMunecos,
      "DECO_munecos_nieve",
      true,
    );
  }

  /* =========================================================
     D) BALIZAS BAJAS DE LUZ CÁLIDA MUY SUAVE
  ========================================================= */
  if (decoCfg.activarBalizas) {
    const posicionesBalizas = [
      [-0.35, 6.4],
      [3.25, 6.4],
      [-0.35, 4.9],
      [3.25, 4.9],
      [4.75, 4.4],
      [5.15, -0.4],
      [-4.95, 3.2],
      [-4.85, -1.8],
    ];

    const posteMat = new THREE.MeshStandardMaterial({
      color: 0x2c2725,
      roughness: 0.65,
      metalness: 0.6,
    });

    const difusorMat = new THREE.MeshStandardMaterial({
      color: 0xffeed2,
      emissive: new THREE.Color(decoCfg.colorBalizaLuz),
      emissiveIntensity: 0.75,
      roughness: 0.6,
    });

    const posteGeo = new THREE.CylinderGeometry(0.034, 0.04, 0.38, 10);
    const difusorGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.065, 10);
    const tapaGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10);

    posicionesBalizas.slice(0, isTouch ? 4 : 8).forEach(([bx, bz], idx) => {
      if (
        bx < plot.min.x + 0.6 ||
        bx > plot.max.x - 0.6 ||
        bz < plot.min.z + 0.6 ||
        bz > plot.max.z - 0.6
      ) {
        return;
      }
      if (estaEnZonaExcluida(bx, bz, zonasExcluidas)) return;

      const baliza = new THREE.Group();
      baliza.name = `DECO_Baliza_jardin_${idx + 1}`;
      baliza.position.set(bx, yBase, bz);

      const poste = new THREE.Mesh(posteGeo, posteMat);
      poste.position.y = 0.19;
      poste.castShadow = !isTouch;
      poste.receiveShadow = true;

      const difusor = new THREE.Mesh(difusorGeo, difusorMat);
      difusor.name = `DECO_Baliza_luz_${idx + 1}`;
      difusor.position.y = 0.41;

      const tapa = new THREE.Mesh(tapaGeo, posteMat);
      tapa.position.y = 0.45;

      baliza.add(poste, difusor, tapa);
      scene.add(baliza);
      objetos.push(baliza);
    });
  }

  void maxTotalInstancias;
  void totalInstancias;

  return { objetos, zonasLibres };
}
