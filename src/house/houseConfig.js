/* =================================
   AJUSTES DE LA CASA (todo se cambia aquí)
================================= */
const BASE = import.meta.env.BASE_URL; // '/' en local, '/tu-repo/' en GitHub Pages

export const HOUSE_CONFIG = {
  modelUrl: `${BASE}models/casa.glb`,
  dracoPath: `${BASE}draco/`, // copia aquí node_modules/three/examples/jsm/libs/draco/gltf → public/draco/
  usarDemoSiFalta: true, // si no hay casa.glb, muestra una casa de prueba

  spawnNodeName: "Inicio", // Empty de Blender donde empieza el recorrido
  eyeHeight: 1.6, // altura de los ojos (m)
  radius: 0.3, // grosor del jugador al chocar
  walkSpeed: 1.8, // m/s
  runSpeed: 3.6, // m/s (Shift)
  stepHeight: 0.5, // escalón máximo (subido a 0.5m para salvar el primer peldaño de 46 cm)
  maxDrop: 0.8, // caída máxima permitida
  glassOpacity: 0.22, // 0 = invisible, 1 = opaco
  plotMargin: 12, // jardín transitable alrededor de la casa si no hay "Pasto_Plano"

  atmosfera: {}, // ej.: { exposure: 1.1, fogDensity: 0.006, luzIntensidad: 20 }

  decoracion: {
    densidadArbustos: 1,
    densidadGravilla: 1,
    activarBalizas: true,
    activarNieve: true,
    distanciaParedMin: 0.32,
    distanciaParedMax: 0.62,
    colisionRocasGrandes: true,
    colorPiedra: 0xd9d2c5,
    colorRoca: 0x8b8694,
    colorBalizaLuz: 0xffb86b,
  },

  // Objetos que NO bloquean el paso (se compara con el nombre del objeto o de sus padres)
  ignoreCollision:
    /^(Alfombra|Cortina|Cuadro|Planta|Nat_|Luz|Aplique|Baliza|Colgante|Candelabro|Uplight|Down|LED|Lampara|Farol|Deco|DECO_(?!roca_colision)|Hoja|Horizonte|Corte_|ENTORNO_|Suelo_Horizonte)/i,
  // Hojas móviles: las maneja doors.js, no entran en las colisiones fijas
  movil: /^(Puerta.*hoja|Mampara_.+_(marcos|vidrio))$/i,
};
