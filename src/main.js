import * as THREE from 'three';
import mission from '../data/mission.json';
import world from '../data/world.json';
import { newMission, visit } from './mission.js';
import { disposeScene, groundHeight, loadWorld } from './world.js';
import { createController } from './controller.js';
import { addSky, loadSurfaceMaterials, makeLighting, scatterScree, scatterScrub } from './environment.js';
import { createAudio } from './audio.js';

const $ = id => document.getElementById(id);
const state = newMission();
const clueOrder = mission.clues.map(clue => clue.id);
const inside = new Set();
let audio;
let engine;
let loading;
let active = false;
let dialog = false;
let noticeUntil = 0;

function resize() {
  if (!engine) return;
  const { camera, renderer } = engine;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}

async function setup() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(61, innerWidth / innerHeight, .08, 280);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  let materials;
  try {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    const lighting = makeLighting(scene);
    addSky(scene);
    materials = await loadSurfaceMaterials(renderer);
    const landscape = await loadWorld(scene, materials);
    scatterScrub(scene, landscape.obstacles);
    scatterScree(scene, world.landmarks, landscape.obstacles);
    const controller = createController(camera, landscape);
    engine = { scene, camera, renderer, controller, lighting, ...landscape };
    $('viewport').append(renderer.domElement);
    resize();
    renderOpening();
  } catch (error) {
    engine = undefined;
    disposeScene(scene);
    materials?.dispose();
    renderer.domElement.remove();
    renderer.dispose();
    throw error;
  }
}

function renderOpening() {
  const { camera, renderer, scene, lighting } = engine;
  camera.position.set(-5, 13, 39);
  camera.lookAt(8, 8, -39);
  lighting.follow(new THREE.Vector3(0, 0, 5));
  renderer.render(scene, camera);
}

function prepare() {
  if (!loading) loading = setup().catch(error => {
    loading = undefined;
    throw error;
  });
  return loading;
}

function lockMouse() {
  if (!active || dialog || document.pointerLockElement === engine.renderer.domElement) return;
  try {
    engine.renderer.domElement.requestPointerLock?.()?.catch(() => {});
  } catch {
    // Arrow keys and the resume button remain available.
  }
}

function updateMouseLookButton() {
  $('look').hidden = dialog || document.pointerLockElement === engine.renderer.domElement;
}

function notify(message, duration = 3300) {
  $('message').textContent = message;
  noticeUntil = performance.now() + duration;
}

function updateHud() {
  $('objective').textContent = state.complete ? 'اكتملت المهمة — استكشف الوادي' :
    !state.started ? 'تحدّث إلى الدليل' : state.index === clueOrder.length ? 'اصعد إلى المطلّ' : 'اتبع وصف الدليل بالترتيب';
  $('progress').textContent = state.started ? `المعالم: ⁦${state.index} / ${clueOrder.length}⁩` : '';
  $('clueBtn').hidden = !state.started;
}

function renderClues() {
  $('clues').replaceChildren(...mission.clues.map((clue, index) => {
    const item = document.createElement('li');
    const label = document.createElement('strong');
    label.textContent = (index < state.index ? '✓ ' : '') + clue.label;
    const description = document.createElement('span');
    description.textContent = clue.text;
    item.append(label, description);
    item.classList.toggle('done', index < state.index);
    return item;
  }));
}

function showDialog(open) {
  if (!state.started || dialog === open) return;
  dialog = open;
  $('dialog').hidden = !open;
  $('hud').inert = open;
  $('clueBtn').setAttribute('aria-expanded', String(open));
  updateMouseLookButton();
  if (open) {
    engine.controller.stop();
    if (document.pointerLockElement) document.exitPointerLock?.();
    renderClues();
    $('close').focus();
  } else {
    $('clueBtn').focus();
  }
}

function distanceTo([x, z]) {
  return Math.hypot(engine.player.position.x - x, engine.player.position.z - z);
}

function updateMission() {
  for (const landmark of world.landmarks) {
    if (distanceTo(landmark.position) > landmark.radius) {
      inside.delete(landmark.id);
      continue;
    }
    if (inside.has(landmark.id)) continue;
    inside.add(landmark.id);
    const result = visit(state, landmark.id, clueOrder);
    if (result === 'found') {
      notify(mission.clues.find(clue => clue.id === landmark.id).success, 4600);
      audio?.discovery();
    }
    if (result === 'wrong') notify(mission.wrongOrder);
    if (result === 'before') notify(mission.beforeGuide);
    if (result === 'complete') {
      notify(mission.complete, 6500);
      audio?.discovery();
    }
    updateHud();
  }
}

let lastFrame;
let sampleTime = 0;
let sampleFrames = 0;
let quality = 1;

function updateResolution(renderer, elapsed) {
  if (elapsed > .25 || document.hidden) return;
  sampleTime += elapsed;
  sampleFrames++;
  if (sampleTime < 2.5) return;
  const fps = sampleFrames / sampleTime;
  const next = THREE.MathUtils.clamp(quality + (fps < 48 ? -.14 : fps >= 59 ? .06 : 0), .62, 1);
  sampleFrames = sampleTime = 0;
  if (next === quality) return;
  quality = next;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * quality);
}

function frame(time) {
  const elapsed = lastFrame === undefined ? 1 / 60 : (time - lastFrame) / 1000;
  const dt = Math.min(elapsed, .05);
  lastFrame = time;
  if (dt <= 0) return;
  const { controller, guide, renderer, scene, camera, lighting, player } = engine;
  const speed = dialog ? 0 : controller.step(dt);
  guide.update(dt);
  lighting.follow(player.position);
  audio?.update(dt, speed, player.position, camera);
  const prompt = !dialog && distanceTo(world.guide.position) < 3.6 ? 'اضغط E للتحدّث إلى الدليل' : '';
  if ($('prompt').textContent !== prompt) $('prompt').textContent = prompt;
  if (noticeUntil && time > noticeUntil) {
    $('message').textContent = '';
    noticeUntil = 0;
  }
  if (!dialog) updateMission();
  updateResolution(renderer, elapsed);
  renderer.render(scene, camera);
}

async function start() {
  $('play').disabled = true;
  $('load').textContent = 'جارٍ تحميل الوادي…';
  const [guideX, guideZ] = world.guide.position;
  try {
    audio = createAudio([guideX, groundHeight(guideX, guideZ) + 1.2, guideZ]);
    if (!engine) await prepare();
    active = true;
    $('launch').hidden = true;
    $('game').hidden = false;
    $('look').hidden = false;
    $('missionTitle').textContent = mission.title;
    $('intro').textContent = mission.intro;
    $('lastClue').textContent = mission.lookoutClue;
    updateHud();
    engine.controller.positionCamera(1);
    engine.lighting.follow(engine.player.position);
    engine.renderer.render(engine.scene, engine.camera);
    engine.renderer.setAnimationLoop(frame);
    if (navigator.userActivation?.isActive) lockMouse();
  } catch (error) {
    console.error(error);
    audio?.dispose();
    audio = undefined;
    $('load').textContent = 'تعذّر تحميل اللعبة. حاول مجددًا.';
    $('play').disabled = false;
  }
}

function suspend() {
  if (!active) return;
  engine.controller.stop();
  audio?.mute(true);
}

function resume() {
  if (active && !document.hidden) audio?.mute(false);
}

$('play').addEventListener('click', start);
$('look').addEventListener('click', lockMouse);
$('viewport').addEventListener('click', lockMouse);
$('clueBtn').addEventListener('click', () => showDialog(!dialog));
$('close').addEventListener('click', () => showDialog(false));
addEventListener('resize', () => {
  resize();
  if (engine && !active) renderOpening();
});
addEventListener('blur', suspend);
addEventListener('focus', resume);
addEventListener('pagehide', event => {
  if (event.persisted) {
    suspend();
    return;
  }
  audio?.dispose();
  if (!engine) return;
  engine.renderer.setAnimationLoop(null);
  disposeScene(engine.scene);
  engine.renderer.dispose();
});
addEventListener('pageshow', event => { if (event.persisted) resume(); });
document.addEventListener('visibilitychange', () => document.hidden ? suspend() : resume());
document.addEventListener('pointerlockchange', () => {
  if (!active) return;
  const locked = document.pointerLockElement === engine.renderer.domElement;
  updateMouseLookButton();
  if (locked && dialog) document.exitPointerLock?.();
  if (!locked) engine.controller.stop();
});
document.addEventListener('mousemove', event => {
  if (active && !dialog && document.pointerLockElement === engine.renderer.domElement) {
    engine.controller.look(event.movementX, event.movementY);
  }
});
document.addEventListener('keydown', event => {
  if (!active || event.repeat) return;
  if (dialog) {
    if (event.code === 'KeyQ' || event.code === 'Escape') {
      event.preventDefault();
      showDialog(false);
    }
    return;
  }
  if (engine.controller.setKey(event.code, true) || ['KeyQ', 'KeyE'].includes(event.code)) event.preventDefault();
  if (event.code === 'KeyQ') showDialog(true);
  if (event.code === 'KeyE' && distanceTo(world.guide.position) < 3.6) {
    state.started = true;
    audio?.guide();
    updateHud();
    showDialog(true);
  }
});
document.addEventListener('keyup', event => engine?.controller.setKey(event.code, false));

prepare().catch(() => {
  $('load').textContent = 'اضغط للبدء أو إعادة التحميل.';
});

