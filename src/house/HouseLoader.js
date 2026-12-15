/* =================================
   CARGA DEL MODELO (.glb con Draco/Meshopt)
================================= */
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

/**
 * @param {string} url
 * @param {{dracoPath:string, onProgress?:(porcentaje:number)=>void}} opts
 * @returns {Promise<import('three').Object3D>}
 */
export function cargarCasa(url, { dracoPath, onProgress } = {}) {
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath(dracoPath);
  loader.setDRACOLoader(draco);
  loader.setMeshoptDecoder(MeshoptDecoder);
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        draco.dispose();
        resolve(gltf.scene);
      },
      (e) => {
        if (onProgress && e.lengthComputable && e.total > 0)
          onProgress(Math.round((e.loaded / e.total) * 100));
      },
      (err) => {
        draco.dispose();
        reject(err);
      },
    );
  });
}
