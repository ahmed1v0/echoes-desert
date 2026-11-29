import * as THREE from 'three';
import mission from '../data/mission.json';
import world from '../data/world.json';
import { newMission, visit } from './mission.js';
import { asset, disposeScene, loadWorld } from './world.js';
import { createController } from './controller.js';

const $ = id => document.getElementById(id);
const state = newMission();
const clueOrder = mission.clues.map(clue => clue.id);
const inside = new Set();
const wind = new Audio(asset('audio/desert_wind.wav'));
wind.loop = true;
wind.volume = .28;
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
  try {
    scene.background = new THREE.Color('#e9b996');
    scene.fog = new THREE.FogExp2('#e7b393', .009);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    scene.add(new THREE.HemisphereLight('#fff0dc', '#926044', 2));
    const sun = new THREE.DirectionalLight('#ffe0b1', 3.1);
    sun.position.set(-28, 55, 25);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 60, bottom: -60, near: 1, far: 150 });
    sun.target.position.set(0, 0, -26);
    scene.add(sun, sun.target);
    const landscape = await loadWorld(scene);
    const controller = createController(camera, landscape);
    engine = { scene, camera, renderer, controller, ...landscape };
    $('viewport').append(renderer.domElement);
    resize();
    renderOpening();
  } catch (error) {
    engine = undefined;
    disposeScene(scene);
    renderer.domElement.remove();
    renderer.dispose();
    throw error;
  }
}

function renderOpening() {
  const { camera, renderer, scene } = engine;
  camera.position.set(-13, 8, 35);
  camera.lookAt(3, 7, -38);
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

function notify(message, duration = 3300) {
  $('message').textContent = message;
  noticeUntil = performance.now() + duration;
}

function updateHud() {
  $('objective').textContent = state.complete ? 'اكتملت المهمة — استكشف الوادي' :
    !state.started ? 'تحدّث إلى الدليل' : state.index === clueOrder.length ? 'اعثر على المطلّ' : 'اتبع وصف الدليل بالترتيب';
  $('progress').textContent = state.started ? `المعالم: ${state.index} / ${clueOrder.length}` : '';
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
  if (!state.started) return;
  dialog = open;
  $('dialog').hidden = !open;
  $('clueBtn').setAttribute('aria-expanded', String(open));
  $('look').hidden = open || document.pointerLockElement === engine.renderer.domElement;
  if (open) {
    document.exitPointerLock?.();
    renderClues();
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
    if (result === 'found') notify(mission.clues.find(clue => clue.id === landmark.id).success);
    if (result === 'wrong') notify(mission.wrongOrder);
    if (result === 'before') notify(mission.beforeGuide);
    if (result === 'complete') notify(mission.complete, 6500);
    updateHud();
    if (dialog) renderClues();
  }
}

let lastFrame;
function frame(time) {
  const dt = lastFrame === undefined ? 1 / 60 : Math.min((time - lastFrame) / 1000, .05);
  lastFrame = time;
  if (dt <= 0) return;
  const { controller, guide, renderer, scene, camera } = engine;
  controller.step(dt);
  guide.update(dt);
  const prompt = distanceTo(world.guide.position) < 3.6 ? 'اضغط E للتحدّث إلى الدليل' : '';
  if ($('prompt').textContent !== prompt) $('prompt').textContent = prompt;
  if (noticeUntil && time > noticeUntil) {
    $('message').textContent = '';
    noticeUntil = 0;
  }
  updateMission();
  renderer.render(scene, camera);
}

async function start() {
  $('play').disabled = true;
  $('load').textContent = 'جارٍ تحميل الوادي…';
  wind.play().catch(() => {});
  try {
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
    engine.renderer.render(engine.scene, engine.camera);
    engine.renderer.setAnimationLoop(frame);
    if (navigator.userActivation?.isActive) lockMouse();
  } catch (error) {
    console.error(error);
    wind.pause();
    $('load').textContent = 'تعذّر تحميل اللعبة. حاول مجددًا.';
    $('play').disabled = false;
  }
}

function suspend() {
  if (!active) return;
  engine.controller.stop();
  wind.pause();
}

function resume() {
  if (active && !document.hidden) wind.play().catch(() => {});
}

$('play').addEventListener('click', start);
$('look').addEventListener('click', lockMouse);
$('viewport').addEventListener('click', lockMouse);
$('clueBtn').addEventListener('click', () => showDialog(!dialog));
$('close').addEventListener('click', () => {
  showDialog(false);
  $('clueBtn').focus();
});
addEventListener('resize', () => {
  resize();
  if (engine && !active) renderOpening();
});
addEventListener('blur', suspend);
addEventListener('focus', resume);
document.addEventListener('visibilitychange', () => document.hidden ? suspend() : resume());
document.addEventListener('pointerlockchange', () => {
  if (!active) return;
  const locked = document.pointerLockElement === engine.renderer.domElement;
  $('look').hidden = locked || dialog;
  if (!locked && !dialog) engine.controller.stop();
});
document.addEventListener('mousemove', event => {
  if (active && document.pointerLockElement === engine.renderer.domElement) {
    engine.controller.look(event.movementX, event.movementY);
  }
});
document.addEventListener('keydown', event => {
  if (!active) return;
  if (engine.controller.setKey(event.code, true) || ['KeyQ', 'KeyE'].includes(event.code)) event.preventDefault();
  if (event.repeat) return;
  if (event.code === 'KeyQ') showDialog(!dialog);
  if (event.code === 'Escape' && dialog) showDialog(false);
  if (event.code === 'KeyE' && distanceTo(world.guide.position) < 3.6) {
    state.started = true;
    updateHud();
    showDialog(true);
  }
});
document.addEventListener('keyup', event => engine?.controller.setKey(event.code, false));

prepare().catch(() => {
  $('load').textContent = 'اضغط للبدء أو إعادة التحميل.';
});

