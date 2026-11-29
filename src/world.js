import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import world from '../data/world.json';

const urls = import.meta.glob('../assets/**/*', { eager: true, query: '?url', import: 'default' });

export function asset(path) {
  return urls[`../assets/${path}`];
}

export function groundHeight(x, z) {
  const rise = THREE.MathUtils.clamp((-z - 55) / 24, 0, 1);
  return 8 * rise * rise * (3 - 2 * rise) + .17 * Math.sin(x * .16) * Math.sin(z * .13);
}

const playerRadius = .32;

export function canStand(x, z, obstacles) {
  const [left, right, back, front] = world.bounds;
  if (x < left + playerRadius || x > right - playerRadius ||
      z < back + playerRadius || z > front - playerRadius) return false;

  return !obstacles.some(({ x: cx, z: cz, radius }) =>
    (x - cx) ** 2 + (z - cz) ** 2 < (radius + playerRadius) ** 2);
}

export async function loadWorld(scene) {
  const loader = new GLTFLoader();
  const placements = [...world.props, ...world.landmarks, world.guide];
  const names = [...new Set(['terrain', 'bedouin_player', ...placements.map(spec => spec.model)])];
  const models = new Map();
  try {
    const results = await Promise.allSettled(names.map(async name => {
      models.set(name, await loader.loadAsync(asset(`models/${name}.glb`)));
    }));
    const failure = results.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
  } catch (error) {
    models.forEach(model => disposeScene(model.scene));
    throw error;
  }

  const obstacles = [];
  const cameraMeshes = [];
  const terrain = models.get('terrain').scene;
  scene.add(terrain);
  terrain.traverse(node => {
    if (!node.isMesh) return;
    node.receiveShadow = true;
    cameraMeshes.push(node);
  });

  let guide;
  for (const spec of placements) {
    const { scene: template, animations } = models.get(spec.model);
    const object = template.clone(true);
    const [x, z] = spec.position;
    const scale = spec.scale ?? 1;
    object.position.set(x, groundHeight(x, z), z);
    object.scale.setScalar(scale);
    scene.add(object);
    object.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = node.receiveShadow = true;
      if (spec !== world.guide) cameraMeshes.push(node);
    });
    const colliders = spec.colliders ?? (
      spec.model.startsWith('cliff') ? [[0, 0, 6 * scale], [4 * scale, scale, 3 * scale]] :
      spec.model === 'boulder' ? [[0, 0, scale]] : [[0, 0, .36]]
    );
    for (const [dx, dz, radius] of colliders) obstacles.push({ x: x + dx, z: z + dz, radius });
    if (spec === world.guide) {
      object.rotation.y = -Math.PI / 4;
      guide = new THREE.AnimationMixer(object);
      guide.clipAction(THREE.AnimationClip.findByName(animations, 'Idle')).play();
    }
  }

  const { scene: player, animations } = models.get('bedouin_player');
  const [x, z] = world.spawn;
  player.position.set(x, groundHeight(x, z), z);
  player.rotation.y = Math.PI;
  player.traverse(node => {
    if (node.isMesh) node.castShadow = node.receiveShadow = true;
  });
  scene.add(player);
  scene.updateMatrixWorld(true);
  return { player, animations, guide, obstacles, cameraMeshes, terrain };
}

export function disposeScene(scene) {
  const resources = new Set();
  scene.traverse(node => {
    if (!node.isMesh) return;
    resources.add(node.geometry);
    for (const material of [node.material].flat()) {
      resources.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) resources.add(value);
      }
    }
  });
  for (const resource of resources) resource.dispose();
}

