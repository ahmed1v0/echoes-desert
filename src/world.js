import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import world from '../data/world.json';

const urls = import.meta.glob('../assets/**/*', { eager: true, query: '?url', import: 'default' });

export function asset(path) {
  return urls[`../assets/${path}`];
}

export function groundHeight(x, z) {
  const rise = THREE.MathUtils.clamp((-z - 55) / 27, 0, 1);
  const spur = 10 * rise * rise * (3 - 2 * rise) * THREE.MathUtils.smoothstep(x, -39, -12);
  const saddle = 2.4 * Math.exp(-(((x + 8) / 5.5) ** 2) - (((z + 70) / 9) ** 2));
  const crestBank = 2.4 * Math.exp(-(((x - 1) / 11) ** 2) - (((z + 91) / 4.5) ** 2));
  const dunes = .46 * Math.sin(x * .115 + z * .038) + .23 * Math.sin(z * .23 - x * .11);
  const shoulder = 1.3 * Math.exp(-(((x + 24) / 23) ** 2) - (((z + 50) / 23) ** 2));
  const bowl = -.9 * Math.exp(-(((x - 15) / 26) ** 2) - (((z + 31) / 17) ** 2));
  return spur + saddle + crestBank + dunes + shoulder + bowl;
}

const playerRadius = .32;

export function canStand(x, z, obstacles, bounds = world.bounds) {
  const [left, right, back, front] = bounds;
  if (x < left + playerRadius || x > right - playerRadius ||
      z < back + playerRadius || z > front - playerRadius) return false;

  return !obstacles.some(({ x: cx, z: cz, radius }) =>
    (x - cx) ** 2 + (z - cz) ** 2 < (radius + playerRadius) ** 2);
}

function decorateCharacter(character, wrap, cloth) {
  character.traverse(node => {
    if (!node.isMesh) return;
    node.castShadow = node.receiveShadow = true;
    if (node.name === 'scarf_wrap') node.material = wrap;
    else if (/^(thobe|sleeve_|forearm_)/.test(node.name)) node.material = cloth;
  });
}

function createGreeting(mixer) {
  const times = [0, .27, .55, .91, 1.23];
  const armAngles = [-.015, -.85, -1.16, -.60, -.015];
  const elbowAngles = [.13, .27, .49, .24, .13];
  const rotation = angles => angles.flatMap(angle => [Math.sin(angle / 2), 0, 0, Math.cos(angle / 2)]);
  const tracks = [
    new THREE.QuaternionKeyframeTrack('arm_L.quaternion', times, rotation(armAngles)),
    new THREE.QuaternionKeyframeTrack('elbow_L.quaternion', times, rotation(elbowAngles))
  ];
  const clip = new THREE.AnimationClip('Welcome', 1.23, tracks);
  return mixer.clipAction(clip).setLoop(THREE.LoopOnce, 1);
}

function propColliders(spec, scale) {
  if (spec.colliders) return spec.colliders;
  const radius = { cliff_1: 4.9, cliff_2: 5.7, cliff_3: 6.6 }[spec.model];
  if (radius) return [[0, 0, radius * scale], [4 * scale, scale, 2.9 * scale], [-3 * scale, -.9 * scale, 2.35 * scale]];
  return [[0, 0, spec.model === 'boulder' ? scale : .36]];
}

export async function loadWorld(scene, materials) {
  const loader = new GLTFLoader();
  const placements = [...world.props, ...world.landmarks, world.guide];
  const names = [...new Set(['terrain', 'bedouin_player', ...placements.flatMap(({ model }) =>
    model.startsWith('cliff_') ? [model, `${model}_lod`] : [model])])];
  const models = new Map();
  try {
    const results = await Promise.allSettled(names.map(async name => {
      try {
        models.set(name, await loader.loadAsync(asset(`models/${name}.glb`)));
      } catch (error) {
        throw new Error(`Unable to load model ${name}.glb.`, { cause: error });
      }
    }));
    const failure = results.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
  } catch (error) {
    models.forEach(model => disposeScene(model.scene));
    throw error;
  }

  const obstacles = [];
  const backdropObstacles = [];
  const cameraMeshes = [];
  const terrain = models.get('terrain').scene;
  scene.add(terrain);
  terrain.traverse(node => {
    if (!node.isMesh) return;
    node.receiveShadow = true;
    node.material = materials.ground;
    cameraMeshes.push(node);
  });

  let guide;
  let guideGreeting;
  let guideIdle;
  let guideWalk;
  for (const spec of placements) {
    const { scene: template, animations } = models.get(spec.model);
    const detail = template.clone(true);
    const [x, z] = spec.position;
    const scale = spec.scale ?? 1;
    const rotation = spec.rotation ?? 0;
    const lowerDetail = models.get(`${spec.model}_lod`)?.scene.clone(true);
    const isSandstone = spec !== world.guide && spec.model !== 'trail_tent';
    for (const level of [detail, lowerDetail]) {
      level?.traverse(node => {
        if (!node.isMesh) return;
        node.castShadow = !spec.backdrop;
        node.receiveShadow = true;
        if (isSandstone) {
          if (!node.geometry.hasAttribute('normal')) node.geometry.computeVertexNormals();
          node.material = spec.backdrop ? materials.distantRock : materials.sandstone;
        } else if (spec.model === 'trail_tent' && node.name.startsWith('woven_bay_')) {
          if (!node.geometry.hasAttribute('normal')) node.geometry.computeVertexNormals();
          node.material = materials.tentCloth;
        }
        if (level === detail && spec !== world.guide && !spec.backdrop) cameraMeshes.push(node);
      });
    }
    let object = detail;
    if (lowerDetail) {
      object = new THREE.LOD();
      object.addLevel(detail, 0);
      object.addLevel(lowerDetail, spec.backdrop ? 0 : 62, .12);
      lowerDetail.visible = false;
    }
    let footing = 0;
    if (spec.model.startsWith('cliff_')) footing = scale * (spec.backdrop ? .78 : .46);
    if (spec.model === 'boulder') footing = scale * .19;
    object.position.set(x, groundHeight(x, z) - footing, z);
    object.scale.setScalar(scale);
    object.rotation.y = rotation;
    scene.add(object);
    for (const [dx, dz, radius] of propColliders(spec, scale)) {
      (spec.backdrop ? backdropObstacles : obstacles).push({
        x: x + dx * Math.cos(rotation) + dz * Math.sin(rotation),
        z: z - dx * Math.sin(rotation) + dz * Math.cos(rotation),
        radius
      });
    }
    if (spec === world.guide) {
      decorateCharacter(object, materials.guideWrap, materials.guideCloth);
      object.rotation.y = -Math.PI / 4;
      guide = new THREE.AnimationMixer(object);
      guideIdle = guide.clipAction(THREE.AnimationClip.findByName(animations, 'Idle')).play();
      const walk = THREE.AnimationClip.findByName(animations, 'Walk');
      if (walk) guideWalk = guide.clipAction(walk);
      guideGreeting = createGreeting(guide);
    }
  }

  const { scene: player, animations } = models.get('bedouin_player');
  const [x, z] = world.spawn;
  player.position.set(x, groundHeight(x, z), z);
  player.rotation.y = Math.PI;
  decorateCharacter(player, materials.playerWrap, materials.playerCloth);
  scene.add(player);
  scene.updateMatrixWorld(true);
  return {
    player, animations, guide, guideGreeting, guideIdle, guideWalk, obstacles, backdropObstacles, cameraMeshes, staticCameraMeshes: true, terrain,
    groundHeight, canStand: (x, z) => canStand(x, z, obstacles)
  };
}

export function disposeScene(scene, extraMaterials = []) {
  const resources = new Set();
  const materials = new Set(extraMaterials);
  scene.traverse(node => {
    if (node.isLight && node.shadow) resources.add(node.shadow);
    if (!node.isMesh) return;
    if (node.isInstancedMesh) resources.add(node);
    resources.add(node.geometry);
    for (const material of [node.material].flat()) materials.add(material);
  });
  for (const material of materials) {
    resources.add(material);
    for (const value of Object.values(material)) {
      if (value?.isTexture) resources.add(value);
    }
  }
  for (const resource of resources) resource.dispose();
}

