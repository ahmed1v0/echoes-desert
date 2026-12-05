import * as THREE from 'three';
import mission from '../data/mission.json';
import world from '../data/world.json';
import { newMission, visit } from './mission.js';
import { disposeScene, groundHeight, loadWorld } from './world.js';
import { createController } from './controller.js';
import { controlDefaults, loadControlPreferences, saveControlPreferences, sensitivityRange } from './control-preferences.js';
import { addSky, loadSurfaceMaterials, makeLighting, scatterScree, scatterScrub } from './environment.js';
import { createAudio } from './audio.js';

const $ = id => document.getElementById(id);
const state = newMission();
const clueOrder = mission.clues.map(clue => clue.id);
const inside = new Set();
const panels = {
  dialog: { trigger: 'clueBtn', focus: 'close' },
  settings: { trigger: 'settingsBtn', focus: 'mouseSensitivity' }
};
const percent = new Intl.NumberFormat('ar', { style: 'percent' });
let controlPreferences = loadControlPreferences();
let audio;
let engine;
let loading;
let active = false;
let panel = null;
let panelRequestedUnlock = false;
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
    const sky = addSky(scene);
    materials = await loadSurfaceMaterials(renderer);
    const landscape = await loadWorld(scene, materials);
    scatterScrub(scene, landscape.obstacles);
    scatterScree(scene, world.landmarks, landscape.obstacles);
    const controller = createController(camera, landscape, controlPreferences);
    engine = { scene, camera, renderer, controller, lighting, sky, ...landscape };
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
  sky.update(lighting.update());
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
  if (!active || panel || matchMedia('(pointer: coarse)').matches ||
      document.pointerLockElement === engine.renderer.domElement) return;
  try {
    engine.renderer.domElement.requestPointerLock?.()?.catch(() => {});
  } catch {
    // Arrow keys and the resume button remain available.
  }
}

function updateMouseLookButton() {
  $('look').hidden = Boolean(panel) || document.pointerLockElement === engine.renderer.domElement;
}

function releaseMouseForPanel() {
  if (!document.pointerLockElement) return;
  panelRequestedUnlock = true;
  document.exitPointerLock?.();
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

function setPanel(next) {
  if (next === panel) return;
  const previous = panel;
  panel = next;
  if (previous) {
    $(previous).hidden = true;
    $(panels[previous].trigger).setAttribute('aria-expanded', 'false');
  }
  $('hud').inert = Boolean(panel);
  updateMouseLookButton();
  if (panel) {
    engine.controller.stop();
    releaseMouseForPanel();
    $(panel).hidden = false;
    $(panels[panel].trigger).setAttribute('aria-expanded', 'true');
    $(panels[panel].focus).focus();
  } else {
    $(panels[previous].trigger).focus();
  }
}

function openClues() {
  if (!state.started) return;
  renderClues();
  setPanel('dialog');
}

function keepFocusInPanel(event) {
  const elements = $(panel).querySelectorAll('input, select, button');
  const first = elements[0];
  const last = elements[elements.length - 1];
  if (document.activeElement !== (event.shiftKey ? first : last) &&
      $(panel).contains(document.activeElement)) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus();
}

function renderControlPreferences() {
  const { mouseSensitivity, sprintMode } = controlPreferences;
  const label = percent.format(mouseSensitivity / 100);
  $('mouseSensitivity').value = String(mouseSensitivity);
  $('mouseSensitivity').setAttribute('aria-valuetext', label);
  $('sensitivityValue').value = label;
  $('sprintMode').value = sprintMode;
  $('sprintHint').textContent = sprintMode === 'toggle' ? 'اضغط لتبديل الركض' : 'اضغط مطولًا للركض';
}

function applyControlPreferences(next) {
  controlPreferences = next;
  engine.controller.setControlPreferences(next);
  renderControlPreferences();
  $('settingsStatus').textContent = saveControlPreferences(next) ? '' :
    'تعذّر حفظ الإعدادات. ستُطبّق في هذه الجلسة فقط.';
}

function distanceTo([x, z]) {
  return Math.hypot(engine.player.position.x - x, engine.player.position.z - z);
}

function talkToGuide() {
  if (panel || distanceTo(world.guide.position) >= 3.6) return;
  state.started = true;
  audio?.guide();
  updateHud();
  openClues();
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
  const { controller, guide, renderer, scene, camera, lighting, sky, player } = engine;
  const speed = panel ? 0 : controller.step(dt);
  guide.update(dt);
  lighting.follow(player.position);
  sky.update(lighting.update());
  audio?.update(dt, speed, player.position, camera);
  const prompt = !panel && distanceTo(world.guide.position) < 3.6 ?
    (matchMedia('(pointer: coarse)').matches ? 'اضغط «تحدّث» للتحدّث إلى الدليل' : 'اضغط E للتحدّث إلى الدليل') : '';
  if ($('prompt').textContent !== prompt) $('prompt').textContent = prompt;
  if (noticeUntil && time > noticeUntil) {
    $('message').textContent = '';
    noticeUntil = 0;
  }
  if (!panel) updateMission();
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
const touchSprint = $('touchSprint');
function releaseTouchKey(button) {
  if (!button?.dataset.key) return;
  engine?.controller.setKey(button.dataset.key, false);
  button.classList.remove('pressed');
  if (button === touchSprint) button.setAttribute('aria-pressed', 'false');
}
document.querySelectorAll('#mobileControls [data-key]').forEach(button => {
  button.addEventListener('pointerdown', event => {
    if (!active || panel) return;
    event.preventDefault();
    button.setPointerCapture?.(event.pointerId);
    engine.controller.setKey(button.dataset.key, true);
    button.classList.add('pressed');
    if (button === touchSprint) button.setAttribute('aria-pressed', 'true');
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, () => releaseTouchKey(button));
  }
});
$('touchTalk').addEventListener('pointerdown', event => {
  event.preventDefault();
  talkToGuide();
});
let touchLookPointer = null;
let touchLookX = 0;
let touchLookY = 0;
$('viewport').addEventListener('pointerdown', event => {
  if (!active || panel || event.pointerType !== 'touch' || event.target !== engine?.renderer.domElement) return;
  touchLookPointer = event.pointerId;
  touchLookX = event.clientX;
  touchLookY = event.clientY;
  event.target.setPointerCapture?.(event.pointerId);
});
$('viewport').addEventListener('pointermove', event => {
  if (event.pointerId !== touchLookPointer || !active || panel) return;
  const dx = event.clientX - touchLookX;
  const dy = event.clientY - touchLookY;
  touchLookX = event.clientX;
  touchLookY = event.clientY;
  engine.controller.look(dx * 1.35, dy * 1.35);
});
function endTouchLook(event) {
  if (event.pointerId === touchLookPointer) touchLookPointer = null;
}
$('viewport').addEventListener('pointerup', endTouchLook);
$('viewport').addEventListener('pointercancel', endTouchLook);
$('look').addEventListener('click', lockMouse);
$('viewport').addEventListener('click', lockMouse);
$('clueBtn').addEventListener('click', openClues);
$('close').addEventListener('click', () => setPanel(null));
$('settingsBtn').addEventListener('click', () => setPanel('settings'));
$('closeSettings').addEventListener('click', () => setPanel(null));
$('resetControls').addEventListener('click', () => applyControlPreferences(controlDefaults));
const sensitivityInput = $('mouseSensitivity');
sensitivityInput.min = sensitivityRange.min;
sensitivityInput.max = sensitivityRange.max;
sensitivityInput.step = sensitivityRange.step;
sensitivityInput.addEventListener('input', () => {
  applyControlPreferences({ ...controlPreferences, mouseSensitivity: sensitivityInput.valueAsNumber });
});
$('sprintMode').addEventListener('change', event => {
  applyControlPreferences({ ...controlPreferences, sprintMode: event.target.value });
});
renderControlPreferences();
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
  const unlockedByPanel = panelRequestedUnlock;
  panelRequestedUnlock = false;
  updateMouseLookButton();
  if (locked && panel) releaseMouseForPanel();
  // The panel already stopped input. Its unlock event can arrive after play resumes.
  if (!locked && !unlockedByPanel) engine.controller.stop();
});
document.addEventListener('mousemove', event => {
  if (active && !panel && document.pointerLockElement === engine.renderer.domElement) {
    engine.controller.look(event.movementX, event.movementY);
  }
});
document.addEventListener('keydown', event => {
  if (!active) return;
  if (panel) {
    if (event.code === 'Tab') keepFocusInPanel(event);
    if (!event.repeat && (event.code === 'Escape' || (panel === 'dialog' && event.code === 'KeyQ'))) {
      event.preventDefault();
      setPanel(null);
    }
    return;
  }
  if (event.repeat) return;
  if (engine.controller.setKey(event.code, true) || ['KeyQ', 'KeyE'].includes(event.code)) event.preventDefault();
  if (event.code === 'KeyQ') openClues();
  if (event.code === 'KeyE') talkToGuide();
});
document.addEventListener('keyup', event => engine?.controller.setKey(event.code, false));

prepare().catch(() => {
  $('load').textContent = 'اضغط للبدء أو إعادة التحميل.';
});

