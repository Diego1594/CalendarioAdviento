/* Casa de prueba: solo se usa si falta public/models/casa.glb */
import * as THREE from "three";
import { OVERRIDES } from "./doors.js";

export function buildDemoHouse() {
  const g = new THREE.Group();
  g.name = "casa_demo";
  const std = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
  const wall = std(0xf2ede8);
  const floor = std(0xd8c9b8);
  const wood = std(0x8a6a4f);
  const lav = std(0xb7a0c9);
  const lamp = std(0xfff2d6, { emissive: 0xffd9a0, emissiveIntensity: 2 });
  const add = (w, h, d, x, y, z, m, name) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.name = name;
    g.add(mesh);
  };
  const W = 8,
    D = 6,
    H = 2.6,
    t = 0.15;
  add(40, 0.1, 40, 0, -0.08, 0, std(0xc9d6bf), "Suelo_exterior");
  add(W, 0.1, D, 0, -0.05, 0, floor, "Piso");
  add(W + 0.3, 0.15, D + 0.3, 0, H + 0.075, 0, lav, "Techo");
  add(W, H, t, 0, H / 2, -D / 2, wall, "Muro_atras");
  add(t, H, D, -W / 2, H / 2, 0, wall, "Muro_izq");
  add(t, H, D, W / 2, H / 2, 0, wall, "Muro_der");
  const seg = (W - 1) / 2;
  add(seg, H, t, -(0.5 + seg / 2), H / 2, D / 2, wall, "Muro_frente_A");
  add(seg, H, t, 0.5 + seg / 2, H / 2, D / 2, wall, "Muro_frente_B");
  add(1, H - 2.1, t, 0, 2.1 + (H - 2.1) / 2, D / 2, wall, "Dintel");
  add(t, H, 3.2, 1.5, H / 2, -1.4, wall, "Division_A");
  add(t, H, 1.8, 1.5, H / 2, 2.1, wall, "Division_B");
  add(t, H - 2.1, 1, 1.5, 2.1 + (H - 2.1) / 2, 0.7, wall, "Division_dintel");
  add(2, 0.45, 0.9, -2.5, 0.225, -2.2, lav, "Sofa");
  add(0.9, 0.4, 0.6, -2.5, 0.2, -0.8, wood, "Mesa_centro");
  add(1.4, 0.75, 0.8, 3.5, 0.375, -1, wood, "Mesa_comedor");
  add(2, 0.5, 1.5, 3.2, 0.25, 2, lav, "Cama");
  add(0.2, 0.2, 0.2, -3.5, 1.2, -2.8, lamp, "Luz_lampara");
  add(0.2, 0.2, 0.2, 3.2, 1.4, 0.5, lamp, "Luz_lampara_2");
  // Puerta abatible en la división (hueco x=1.5, z de -0.5 a 0.5... bisagra en z mínimo)
  add(0.06, 2.1, 0.96, 1.5, 1.05, 0.7, wood, "Puerta_hoja");
  add(0.04, 0.04, 0.12, 1.5 + 0.06, 1.0, 1.1, lamp, "Puerta_jaladera");
  // Mampara corrediza en el frente (vidrio + marco)
  const vidrio = new THREE.MeshPhysicalMaterial({
    color: 0xdcefea,
    transparent: true,
    opacity: 0.25,
    roughness: 0.05,
  });
  add(1.0, 2.0, 0.04, 0, 1.0, D / 2 - 0.5, vidrio, "Mampara_PB_1_vidrio");
  add(
    1.04,
    0.06,
    0.06,
    0,
    2.0,
    D / 2 - 0.5,
    std(0x222222),
    "Mampara_PB_1_marcos",
  );
  OVERRIDES.Mampara_PB_1 = { distancia: 1.0 }; // solo para la casa de prueba
  const inicio = new THREE.Object3D();
  inicio.name = "Inicio";
  inicio.position.set(0, 0, 5.2);
  g.add(inicio);
  return g;
}
