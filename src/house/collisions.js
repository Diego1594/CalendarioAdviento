/* =================================
   COLISIONES
   - Paredes/muebles: triángulos del modelo en una cuadrícula espacial.
   - El jugador es un círculo (radio) con altura; se "empuja" fuera de lo que toca,
     así se desliza por las paredes y no se atasca en las esquinas.
   - Puertas/mamparas: cajas orientadas dinámicas (siguen a la hoja mientras se mueve).
   - Perímetro invisible: el exterior es solo visual.
================================= */
import * as THREE from "three";

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _n = new THREE.Vector3();
const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
const _box = new THREE.Box3();

const OFFSET = 5000;
const clave = (ix, iz) => (ix + OFFSET) * 10000 + (iz + OFFSET);

// Distancia de un punto a un triángulo proyectado en XZ (0 si está dentro). Devuelve el punto más cercano en out.
function distTri2D(px, pz, ax, az, bx, bz, cx, cz, out) {
  const d1 = (px - bx) * (az - bz) - (ax - bx) * (pz - bz);
  const d2 = (px - cx) * (bz - cz) - (bx - cx) * (pz - cz);
  const d3 = (px - ax) * (cz - az) - (cx - ax) * (pz - az);
  const neg = d1 < 0 || d2 < 0 || d3 < 0;
  const pos = d1 > 0 || d2 > 0 || d3 > 0;
  // Triángulo vertical (área 0 en planta): es un segmento, nunca "contiene" el punto
  const area = Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az));
  if (area > 1e-8 && !(neg && pos)) {
    out.x = px;
    out.z = pz;
    return 0;
  } // dentro
  let best = Infinity;
  const seg = (x1, z1, x2, z2) => {
    const ex = x2 - x1,
      ez = z2 - z1;
    const l2 = ex * ex + ez * ez;
    let t = l2 > 1e-12 ? ((px - x1) * ex + (pz - z1) * ez) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    const qx = x1 + ex * t,
      qz = z1 + ez * t;
    const d = (px - qx) ** 2 + (pz - qz) ** 2;
    if (d < best) {
      best = d;
      out.x = qx;
      out.z = qz;
    }
  };
  seg(ax, az, bx, bz);
  seg(bx, bz, cx, cz);
  seg(cx, cz, ax, az);
  return Math.sqrt(best);
}

export class Colisiones {
  constructor({
    radius = 0.3,
    height = 1.75,
    stepHeight = 0.32,
    maxDrop = 0.8,
    cell = 2,
  } = {}) {
    this.r = radius;
    this.h = height;
    this.step = stepHeight;
    this.maxDrop = maxDrop;
    this.cell = cell;
    this.tri = null; // Float32Array: 9 valores por triángulo (ax,ay,az,bx,by,bz,cx,cy,cz)
    this.nrm = null; // Float32Array: 3 por triángulo (nx,ny,nz)
    this.grid = new Map();
    this.dinamicos = [];
    this.limites = null;
    this._out = { x: 0, z: 0 };
  }

  /** Construye la cuadrícula. incluir(mesh) decide qué mallas cuentan. */
  construir(root, incluir = () => true) {
    const coords = [];
    const normales = [];
    root.updateMatrixWorld(true);
    root.traverse((m) => {
      if (!m.isMesh || !m.geometry || !incluir(m)) return;
      const pos = m.geometry.attributes.position;
      if (!pos) return;
      const idx = m.geometry.index;
      const n = idx ? idx.count : pos.count;
      for (let i = 0; i < n; i += 3) {
        const i0 = idx ? idx.getX(i) : i;
        const i1 = idx ? idx.getX(i + 1) : i + 1;
        const i2 = idx ? idx.getX(i + 2) : i + 2;
        _a.fromBufferAttribute(pos, i0).applyMatrix4(m.matrixWorld);
        _b.fromBufferAttribute(pos, i1).applyMatrix4(m.matrixWorld);
        _c.fromBufferAttribute(pos, i2).applyMatrix4(m.matrixWorld);
        _n.crossVectors(_q.subVectors(_b, _a), _p.subVectors(_c, _a));
        const l = _n.length();
        if (l < 1e-9) continue;
        _n.divideScalar(l);
        coords.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z);
        normales.push(_n.x, _n.y, _n.z);
      }
    });
    this.tri = new Float32Array(coords);
    this.nrm = new Float32Array(normales);
    this.grid.clear();
    const T = this.tri;
    const cs = this.cell;
    for (let t = 0, nT = this.nrm.length / 3; t < nT; t++) {
      const o = t * 9;
      const minX = Math.min(T[o], T[o + 3], T[o + 6]),
        maxX = Math.max(T[o], T[o + 3], T[o + 6]);
      const minZ = Math.min(T[o + 2], T[o + 5], T[o + 8]),
        maxZ = Math.max(T[o + 2], T[o + 5], T[o + 8]);
      for (let ix = Math.floor(minX / cs); ix <= Math.floor(maxX / cs); ix++) {
        for (
          let iz = Math.floor(minZ / cs);
          iz <= Math.floor(maxZ / cs);
          iz++
        ) {
          const k = clave(ix, iz);
          let arr = this.grid.get(k);
          if (!arr) this.grid.set(k, (arr = []));
          arr.push(t);
        }
      }
    }
    return this.nrm.length / 3;
  }

  /** Registra una hoja móvil (puerta/mampara). Su caja local sigue a la malla. */
  agregarDinamico(mesh) {
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    this.dinamicos.push({
      mesh,
      local: mesh.geometry.boundingBox.clone(),
      inv: new THREE.Matrix4(),
      centro: new THREE.Vector3(),
      radioBusqueda:
        mesh.geometry.boundingBox.getSize(new THREE.Vector3()).length() * 0.5 +
        1,
    });
  }

  quitarDinamico(mesh) {
    this.dinamicos = this.dinamicos.filter((d) => d.mesh !== mesh);
  }

  /** Llamar cada frame (tras mover puertas). */
  actualizarDinamicos() {
    for (const d of this.dinamicos) {
      d.mesh.updateWorldMatrix(true, false);
      d.inv.copy(d.mesh.matrixWorld).invert();
      _box.copy(d.local).applyMatrix4(d.mesh.matrixWorld);
      _box.getCenter(d.centro);
    }
  }

  /** Perímetro invisible (Box3 en coordenadas de mundo). */
  fijarLimites(box, margen = 0) {
    this.limites = box
      ? {
          minX: box.min.x + margen,
          maxX: box.max.x - margen,
          minZ: box.min.z + margen,
          maxZ: box.max.z - margen,
        }
      : null;
  }

  _empujar(pos) {
    const r = this.r;
    const cs = this.cell;
    const out = this._out;
    for (let it = 0; it < 4; it++) {
      let movido = false;
      const yLo = pos.feetY + this.step;
      const yHi = pos.feetY + this.h;
      const T = this.tri,
        N = this.nrm;
      for (
        let ix = Math.floor((pos.x - r) / cs);
        ix <= Math.floor((pos.x + r) / cs);
        ix++
      ) {
        for (
          let iz = Math.floor((pos.z - r) / cs);
          iz <= Math.floor((pos.z + r) / cs);
          iz++
        ) {
          const lista = this.grid.get(clave(ix, iz));
          if (!lista) continue;
          for (let k = 0; k < lista.length; k++) {
            const t = lista[k];
            const ny = N[t * 3 + 1];
            if (ny > 0.85 || ny < -0.85) continue; // suelos y techos no empujan de lado
            const o = t * 9;
            const minY = Math.min(T[o + 1], T[o + 4], T[o + 7]);
            const maxY = Math.max(T[o + 1], T[o + 4], T[o + 7]);
            if (maxY <= yLo || minY >= yHi) continue;
            const d = distTri2D(
              pos.x,
              pos.z,
              T[o],
              T[o + 2],
              T[o + 3],
              T[o + 5],
              T[o + 6],
              T[o + 8],
              out,
            );
            if (d >= r) continue;
            let nx, nz, empuje;
            if (d > 1e-5) {
              nx = (pos.x - out.x) / d;
              nz = (pos.z - out.z) / d;
              empuje = r - d + 0.001;
            } else {
              // el centro quedó dentro: salir por la normal
              const hx = N[t * 3],
                hz = N[t * 3 + 2];
              const hl = Math.hypot(hx, hz) || 1;
              const cx = (T[o] + T[o + 3] + T[o + 6]) / 3,
                cz = (T[o + 2] + T[o + 5] + T[o + 8]) / 3;
              const s = (pos.x - cx) * hx + (pos.z - cz) * hz >= 0 ? 1 : -1;
              nx = (s * hx) / hl;
              nz = (s * hz) / hl;
              empuje = r + 0.02;
            }
            pos.x += nx * empuje;
            pos.z += nz * empuje;
            movido = true;
          }
        }
      }
      if (this._empujarDinamicos(pos)) movido = true;
      if (!movido) break;
    }
  }

  _empujarDinamicos(pos) {
    let movido = false;
    const r = this.r;
    for (const d of this.dinamicos) {
      if (!d.mesh.visible) continue;
      if (
        Math.hypot(pos.x - d.centro.x, pos.z - d.centro.z) >
        d.radioBusqueda + r
      )
        continue;
      for (const h of [0.4, 1.0, 1.6]) {
        _p.set(pos.x, pos.feetY + h, pos.z).applyMatrix4(d.inv);
        _q.copy(_p).clamp(d.local.min, d.local.max);
        const dentro = _q.distanceToSquared(_p) < 1e-10;
        _q.applyMatrix4(d.mesh.matrixWorld); // punto más cercano en el mundo
        let dx, dz, dist;
        if (dentro) {
          dx = pos.x - d.centro.x;
          dz = pos.z - d.centro.z;
          dist = 0;
          const l = Math.hypot(dx, dz) || 1;
          pos.x += (dx / l) * (r + 0.05);
          pos.z += (dz / l) * (r + 0.05);
          movido = true;
          continue;
        }
        dx = pos.x - _q.x;
        dz = pos.z - _q.z;
        dist = Math.hypot(dx, dz);
        if (dist < r && dist > 1e-6) {
          pos.x += (dx / dist) * (r - dist + 0.001);
          pos.z += (dz / dist) * (r - dist + 0.001);
          movido = true;
        }
      }
    }
    return movido;
  }

  _limitar(pos) {
    const L = this.limites;
    if (!L) return;
    pos.x = Math.max(L.minX + this.r, Math.min(L.maxX - this.r, pos.x));
    pos.z = Math.max(L.minZ + this.r, Math.min(L.maxZ - this.r, pos.z));
  }

  /** Altura del suelo en (x,z): la superficie caminable más alta por debajo de desdeY y dentro de rango. */
  sueloEn(x, z, desdeY, rango = Infinity) {
    if (!this.tri) return null;
    const lista = this.grid.get(
      clave(Math.floor(x / this.cell), Math.floor(z / this.cell)),
    );
    if (!lista) return null;
    const T = this.tri,
      N = this.nrm;
    let mejor = null;
    for (let k = 0; k < lista.length; k++) {
      const t = lista[k];
      if (N[t * 3 + 1] < 0.3) continue; // solo superficies que miran hacia arriba
      const o = t * 9;
      const ax = T[o],
        az = T[o + 2],
        bx = T[o + 3],
        bz = T[o + 5],
        cx = T[o + 6],
        cz = T[o + 8];
      const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(den) < 1e-9) continue;
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / den;
      const l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / den;
      const l3 = 1 - l1 - l2;
      const e = -0.002;
      if (l1 < e || l2 < e || l3 < e) continue;
      const y = l1 * T[o + 1] + l2 * T[o + 4] + l3 * T[o + 7];
      if (y > desdeY || y < desdeY - rango) continue;
      if (mejor === null || y > mejor) mejor = y;
    }
    return mejor;
  }

  _paso(pos, sx, sz) {
    const ox = pos.x,
      oz = pos.z;
    pos.x += sx;
    pos.z += sz;
    this._empujar(pos);
    this._limitar(pos);
    const arriba = this.step + 0.02;
    const g = this.sueloEn(
      pos.x,
      pos.z,
      pos.feetY + arriba,
      arriba + this.maxDrop,
    );
    if (g === null) {
      pos.x = ox;
      pos.z = oz;
      return false;
    } // vacío: no se avanza
    pos.feetY = g;
    return true;
  }

  /** Mueve a pos {x,z,feetY} en (dx,dz) con deslizamiento. */
  mover(pos, dx, dz) {
    const len = Math.hypot(dx, dz);
    if (len < 1e-7) return;
    const n = Math.ceil(len / 0.08); // pasos cortos: sin atravesar paredes finas
    const sx = dx / n,
      sz = dz / n;
    for (let i = 0; i < n; i++) {
      if (!this._paso(pos, sx, sz)) {
        if (!this._paso(pos, sx, 0)) this._paso(pos, 0, sz); // desliza por el borde de un vacío
      }
    }
  }

  /** Saca al jugador de cualquier geometría y lo apoya en el suelo (al aparecer). */
  colocar(pos) {
    this._empujar(pos);
    this._limitar(pos);
    const g = this.sueloEn(pos.x, pos.z, pos.feetY + 1.5, 4);
    if (g !== null) pos.feetY = g;
  }
}
