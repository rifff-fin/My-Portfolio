import { Box3, Color } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";

/*
 * Riff, the guide: "RobotExpressive" by Tomás Laulhé (CC0 1.0, modified by Don McCurdy),
 * from the three.js examples (public/models/riff.glb), recoloured in Fin orange.
 * Animations: Dance, Death, Idle, Jump, No, Punch, Running, Sitting, Standing, ThumbsUp,
 * Walking, WalkJump, Wave, Yes.
 */
const URL = "/models/riff.glb";
let pending = null;

const COLORS = { Main: "#ff7a1b", Grey: "#2a2623", Black: "#0d0c0b" };

export function loadRiff() {
  if (!pending) {
    pending = new GLTFLoader().loadAsync(URL).then((gltf) => {
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        // the face morphs go unused; dropping them spares a 3D texture upload per frame
        if (o.geometry.morphAttributes?.position) {
          o.geometry.morphAttributes = {};
          o.morphTargetInfluences = undefined;
          o.morphTargetDictionary = undefined;
        }
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (COLORS[m.name]) m.color = new Color(COLORS[m.name]);
          if (m.name === "Main") {
            m.roughness = 0.38;
            m.metalness = 0.15;
          }
        });
      });
      return gltf;
    });
    pending.catch(() => {
      pending = null; // let a later visit try again
    });
  }
  return pending;
}

/**
 * A fresh, independently animated Riff (the skinned mesh needs a real clone), with his height
 * and where his feet are, measured through the skeleton.
 */
export async function makeRiff() {
  const gltf = await loadRiff();
  const scene = clone(gltf.scene);
  scene.updateMatrixWorld(true);
  const box = new Box3().setFromObject(scene, true); // precise: through the skeleton
  const height = box.max.y - box.min.y;
  const ground = box.min.y;
  const clips = Object.fromEntries(gltf.animations.map((a) => [a.name, a]));
  let head = null;
  scene.traverse((o) => {
    if (o.isBone && /^Head/.test(o.name) && !head) head = o;
  });
  return { scene, clips, head, height, ground };
}
