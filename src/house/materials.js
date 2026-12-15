/* =================================
   MATERIALES PBR
   concreto, madera, mármol, metal, vidrio, césped, follaje
================================= */
import * as THREE from "three";

/* ---------- texturas procedurales (relieve) ---------- */
function ruido(
  size,
  { escala = 8, octavas = 4, estiraX = 1, estiraY = 1, semilla = 1 } = {},
) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(size, size);
  const rnd = (x, y) => {
    let h =
      Math.imul(x, 374761393) ^
      Math.imul(y, 668265263) ^
      Math.imul(semilla, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const suave = (t) => t * t * (3 - 2 * t);
  const valor = (x, y, per) => {
    const xi = Math.floor(x),
      yi = Math.floor(y);
    const fx = suave(x - xi),
      fy = suave(y - yi);
    const a = rnd(xi % per, yi % per),
      b = rnd((xi + 1) % per, yi % per);
    const c = rnd(xi % per, (yi + 1) % per),
      d = rnd((xi + 1) % per, (yi + 1) % per);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0,
        amp = 0.5,
        tot = 0;
      for (let o = 0; o < octavas; o++) {
        const f = escala * 2 ** o;
        v +=
          amp *
          valor(
            (x / size) * f * estiraX,
            (y / size) * f * estiraY,
            Math.max(1, Math.round(f * Math.max(estiraX, estiraY))),
          );
        tot += amp;
        amp *= 0.5;
      }
      const g = Math.round((v / tot) * 255);
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

let _cache = null;
function texturas() {
  if (_cache) return _cache;
  _cache = {
    concreto: ruido(256, { escala: 6, octavas: 5, semilla: 3 }),
    madera: ruido(256, {
      escala: 3,
      octavas: 4,
      estiraX: 1,
      estiraY: 24,
      semilla: 7,
    }),
    piedra: ruido(256, { escala: 10, octavas: 3, semilla: 11 }),
    cesped: ruido(256, { escala: 24, octavas: 3, semilla: 5 }),
  };
  return _cache;
}

/* ---------- utilidades ---------- */
function aFisico(m) {
  if (m.isMeshPhysicalMaterial) return m;
  const p = new THREE.MeshPhysicalMaterial();
  const copiar = [
    "name",
    "color",
    "map",
    "normalMap",
    "roughnessMap",
    "metalnessMap",
    "aoMap",
    "emissive",
    "emissiveMap",
    "emissiveIntensity",
    "alphaMap",
    "side",
    "transparent",
    "opacity",
    "alphaTest",
    "roughness",
    "metalness",
    "vertexColors",
  ];
  copiar.forEach((k) => {
    if (m[k] === undefined) return;
    if (m[k] && m[k].isColor) p[k].copy(m[k]);
    else p[k] = m[k];
  });
  if (m.normalScale) p.normalScale.copy(m.normalScale);
  p.userData = { ...m.userData };
  m.dispose();
  return p;
}

const RE = {
  luz: /luz|led|foco|lampara|aplique|baliza|colgante|candelabro|uplight|down/i,
  vidrio: /vidrio|glass|mampara_vidrio/i,
  marco: /marco|metal|negro|baranda_metal|jaladera|laton/i,
  marmol: /marmol|piedra|panel|pilar/i,
  madera: /madera|nogal|lama|liston|wood|deck/i,
  concreto: /pared|concreto|muro|losa|techo|hormigon|cemento|escalon|escalera/i,
  cesped: /cesped|pasto|grass|nat_pasto/i,
  follaje: /hoja|flor|helecho|margarita|palma|enredadera|arbusto|hojas_glb/i,
  plantaInt: /^M_Hoja_int/i,
  maceta: /(maceta|masetero|maseta|pot|vaso|base|ceramica|jardinera)/i,
  tierraMaceta: /(tierra|sustrato|soil)/i,
};

/**
- Mejora los materiales del modelo. No cambia la geometría.
- opts: { glassOpacity, glassTransmission, maxAniso }
 */
export function mejorarMateriales(root, opts = {}) {
  const o = {
    glassOpacity: 0.22,
    glassTransmission: false,
    maxAniso: 4,
    ...opts,
  };
  const T = texturas();
  const hechos = new Map();
  const verdes = [0x2f6b35, 0x3a7a3a, 0x2a5f30, 0x4a8a3d];
  let kv = 0;

  const reGrupo =
    /^(PLANTA_BAJA|PLANTA_ALTA|ESTRUCTURA|EXTERIOR|JARDIN|MOBILIARIO|VENTANAS_Y_PUERTAS)$/i;
  const rePlanta = /^(Planta_(?!baja$|alta$)|Deco_hojas|Hoja_int|Helecho_int)/i;

  // Pre-análisis geométrico de grupos Planta_* por si maceta y hojas comparten nombres genéricos
  const macetasGeometricas = new Set();
  const tmpBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();

  root.traverse((grp) => {
    if (!grp.name || reGrupo.test(grp.name) || !rePlanta.test(grp.name)) return;
    const subMeshes = [];
    grp.traverse((child) => {
      if (!child.isMesh) return;
      tmpBox.setFromObject(child);
      if (tmpBox.isEmpty()) return;
      tmpBox.getSize(tmpSize);
      subMeshes.push({
        mesh: child,
        minY: tmpBox.min.y,
        width: Math.max(tmpSize.x, tmpSize.z),
        nombre: `${child.name} ${Array.isArray(child.material) ? child.material.map((m) => m.name).join(" ") : child.material?.name || ""}`,
      });
    });

    if (subMeshes.length >= 2) {
      const yaTieneNombreMaceta = subMeshes.some((s) =>
        RE.maceta.test(s.nombre),
      );
      if (!yaTieneNombreMaceta) {
        subMeshes.sort((a, b) => a.minY - b.minY || b.width - a.width);
        macetasGeometricas.add(subMeshes[0].mesh.uuid);
      }
    }
  });

  function clasificarPartePlanta(mesh, mat) {
    const nombre = `${mesh.name} ${mat?.name || ""}`;
    if (RE.tierraMaceta.test(nombre)) return "tierra";
    if (RE.maceta.test(nombre) || macetasGeometricas.has(mesh.uuid))
      return "maceta";
    if (RE.follaje.test(nombre) || RE.plantaInt.test(mat?.name || ""))
      return "hoja";

    for (let p = mesh; p; p = p.parent) {
      if (!p.name || reGrupo.test(p.name)) continue;
      if (RE.maceta.test(p.name)) return "maceta";
      if (rePlanta.test(p.name)) return "hoja";
    }
    return null;
  }

  function esParticulaCesped(mesh) {
    for (let p = mesh; p; p = p.parent) {
      if (p.name && /^Nat_Pasto/i.test(p.name)) return true;
    }
    return false;
  }

  function conRepeticion(tex, rx, ry) {
    const t = tex.clone();
    t.needsUpdate = true;
    t.repeat.set(rx, ry);
    return t;
  }

  function mejorar(m, mesh) {
    const rolPlanta = clasificarPartePlanta(mesh, m);
    const esBriznas = esParticulaCesped(mesh);
    const clave = `${m.uuid}|${rolPlanta || (esBriznas ? "briznas" : "normal")}`;
    if (hechos.has(clave)) return hechos.get(clave);
    const nombre = `${mesh.name} ${m.name}`;
    const p = aFisico(m);

    if (p.map) {
      p.map.colorSpace = THREE.SRGBColorSpace;
      p.map.anisotropy = o.maxAniso;
    }
    if (p.emissive && !RE.luz.test(nombre) && !p.emissiveMap) {
      p.emissive.set(0x000000);
      p.emissiveIntensity = 0;
    }

    if (rolPlanta === "maceta") {
      p.map = null;
      p.vertexColors = false;
      p.color.set(0xf2efe9);
      p.roughness = 0.4;
      p.metalness = 0;
      p.clearcoat = 0.35;
      p.clearcoatRoughness = 0.25;
      p.envMapIntensity = 1.05;
      p.transparent = false;
    } else if (rolPlanta === "tierra") {
      p.map = null;
      p.vertexColors = false;
      p.color.set(0x3b2c20);
      p.roughness = 0.95;
      p.metalness = 0;
      p.transparent = false;
    } else if (rolPlanta === "hoja") {
      p.color.set(verdes[kv++ % verdes.length]);
      p.side = THREE.DoubleSide;
      p.roughness = 0.55;
      p.metalness = 0;
      if (p.map) p.alphaTest = 0.5;
      p.transparent = false;
    } else if (RE.vidrio.test(nombre) && !/marco/i.test(nombre)) {
      p.color.set(0xdcefea);
      p.roughness = 0.03;
      p.metalness = 0;
      p.envMapIntensity = 2.2;
      p.clearcoat = 1;
      p.clearcoatRoughness = 0.02;
      p.ior = 1.5;
      p.specularIntensity = 1;
      p.side = THREE.FrontSide;
      if (o.glassTransmission) {
        p.transmission = 0.92;
        p.thickness = 0.05;
        p.transparent = false;
        p.opacity = 1;
      } else {
        p.transparent = true;
        p.opacity = o.glassOpacity;
        p.depthWrite = false;
      }
    } else if (RE.marmol.test(nombre)) {
      p.roughness = 0.14;
      p.metalness = 0.15;
      p.clearcoat = 1;
      p.clearcoatRoughness = 0.05;
      p.envMapIntensity = 1.5;
      if (!p.normalMap) {
        p.bumpMap = T.piedra;
        p.bumpScale = 0.15;
      }
    } else if (RE.madera.test(nombre)) {
      p.roughness = Math.min(p.roughness || 0.55, 0.6);
      p.metalness = 0;
      p.clearcoat = 0.15;
      p.clearcoatRoughness = 0.45;
      p.envMapIntensity = 0.7;
      if (!p.normalMap) {
        p.bumpMap = conRepeticion(T.madera, 2, 2);
        p.bumpScale = 0.7;
      }
    } else if (RE.marco.test(nombre) && !RE.concreto.test(nombre)) {
      p.metalness = 0.85;
      p.roughness = 0.34;
      p.envMapIntensity = 1.3;
    } else if (RE.concreto.test(nombre)) {
      p.roughness = 0.9;
      p.metalness = 0;
      p.envMapIntensity = 0.45;
      if (!p.normalMap) {
        p.bumpMap = conRepeticion(T.concreto, 3, 3);
        p.bumpScale = 1.1;
      }
    } else if (RE.cesped.test(nombre) || esBriznas) {
      // Césped mate natural sin brillo plástico y conservando su color/textura verde
      const esCasiBlanco =
        !p.map &&
        !p.vertexColors &&
        p.color.r > 0.75 &&
        p.color.g > 0.75 &&
        p.color.b > 0.75;
      if (esCasiBlanco) {
        p.color.set(esBriznas ? 0x3b6332 : 0x33562b);
      }
      p.roughness = 1;
      p.metalness = 0;
      p.specularIntensity = 0;
      p.clearcoat = 0;
      p.envMapIntensity = 0.18;
      if (!esBriznas) {
        p.bumpMap = conRepeticion(T.cesped, 16, 16);
        p.bumpScale = 0.9;
      } else {
        p.side = THREE.DoubleSide;
      }
      if (p.map) {
        p.map.wrapS = p.map.wrapT = THREE.RepeatWrapping;
      }
    } else if (RE.follaje.test(nombre) || p.alphaTest > 0) {
      p.side = THREE.DoubleSide;
      p.roughness = 0.6;
      p.metalness = 0;
      p.alphaTest = p.alphaTest || 0.5;
      p.transparent = false;
      p.envMapIntensity = 0.5;
    }

    if (
      RE.luz.test(nombre) &&
      "emissiveIntensity" in p &&
      p.emissive.getHex() !== 0
    ) {
      p.emissiveIntensity = 2.2;
    }
    p.needsUpdate = true;
    hechos.set(clave, p);
    return p;
  }

  root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map((m) => mejorar(m, mesh))
      : mejorar(mesh.material, mesh);
  });
  return hechos.size;
}
