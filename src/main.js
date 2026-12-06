import * as THREE from 'three';
import world from '../data/world.json';
import echoSites from '../data/echoes.json';
import { newMission, visit } from './mission.js';
import { disposeScene, groundHeight, loadWorld } from './world.js';
import { createController } from './controller.js';
import { controlDefaults, loadControlPreferences, saveControlPreferences, sensitivityRange } from './control-preferences.js';
import { addSky, loadSurfaceMaterials, makeLighting, scatterScrub, scatterTrailEdges } from './environment.js';
import { createAudio } from './audio.js';
import { addEchoMarkers, nearbyEcho } from './echoes.js';
import { languages } from './language.js';
import { loadProfile, profileDefaults, saveProfile } from './profile.js';
import { relativeBearing } from './bearing.js';
import { campSupplyIds, campTask, campTrough, doCampAction, startCampDay } from './camp.js';
import { createHorseModel } from './horse-model.js';
import { createPetraWorld } from './petra-world.js';
import { createPetraGateway } from './petra-gateway-world.js';
import { nearbyPetraGateway, petraGateways } from './petra-gateway.js';
import { advanceRace, newRace, raceCopy, raceGates, raceLimitMs, raceObstacles, raceSpawn } from './race.js';
import { createRaceWorld } from './race-world.js';
import { survivalCopy } from './survival-copy.js';
import { expeditionProgress, hasOutfit, outfits, progressCopy } from './progression.js';
import {
  claimSurveyCache, newSurvey, petraCopy, petraSpawn, readMark, surveyCache,
  surveyMarks, surveyor, surveyTable, turnSurveyDial
} from './petra.js';

const $ = id => document.getElementById(id);
const state = newMission();
const clueOrder = languages.ar.mission.clues.map(clue => clue.id);
const routeSegments = Array.from({ length: clueOrder.length + 1 }, () => document.createElement('span'));
const petraSun = new THREE.Vector3(-.26, .79, .55).normalize();
$('routeProgress').append(...routeSegments);
const landmarkPositions = new Map(world.landmarks.map(landmark => [landmark.id, landmark.position]));
const inside = new Set();
const lifetime = new AbortController();
const listenerOptions = { signal: lifetime.signal };
const panels = {
  dialog: { trigger: 'clueBtn', focus: 'close' },
  controls: { focus: 'closeControls' },
  settings: { focus: 'mouseSensitivity' },
  pause: { trigger: 'pauseBtn', focus: 'resume' },
  expedition: { focus: 'expeditionTitle' },
  racePanel: { trigger: 'pauseRace', focus: 'raceTitle' },
  profilePanel: { focus: 'profileTitle' },
  ending: { focus: 'continueExploring' },
  journal: { focus: 'closeJournal' },
  challenge: { focus: 'challengeTitle' },
  survivalPanel: { trigger: 'survivalBtn', focus: 'survivalInventory' },
  camp: { trigger: 'campBtn', focus: 'closeCamp' }
};
const volumeChannels = ['master', 'music', 'effects'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const touchDevice = matchMedia('(pointer: coarse)');
const portrait = matchMedia('(orientation: portrait)');
const touchControls = $('touchControls');
const touchButtons = touchControls.querySelectorAll('[data-key]');
const touchSprint = $('touchSprint');
const viewport = $('viewport');
const touchPresses = new Map();
let cameraTouch;
class GraphicsStartupError extends Error {}

let controlPreferences = loadControlPreferences();
let profile = loadProfile();
const launchUrl = new URL(location.href);
const launchLanguage = launchUrl.searchParams.get('lang');
if (launchLanguage === 'ar' || launchLanguage === 'en') {
  profile.locale = launchLanguage;
  saveProfile(profile);
  launchUrl.searchParams.delete('lang');
  history.replaceState(history.state, '', launchUrl);
}
let language = languages[profile.locale];
let percent = new Intl.NumberFormat(profile.locale, { style: 'percent' });
if (profile.complete) Object.assign(state, { started: true, index: clueOrder.length, complete: true });
let audio;
let engine;
let loading;
let active = false;
let panel = null;
let settingsTrigger = 'launchSettings';
let profileTrigger = 'launchProfile';
let panelRequestedUnlock = false;
let loadStatus = '';
let noticeText;
let noticeUntil = 0;
let bearingUntil = 0;
let echoPlayback;
let journalFromPause = false;
let challengeEchoId;
let challengeLoadingButton;
let camp;
let campWorld;
let campPose;
let horse;
let region = 'valley';
let petraWorld;
let valleyPose;
let survey = newSurvey();
let expeditionView = 'survey';
let dialStatus = '';
let race;
let raceWorld;
let raceFromPause = false;
let raceSeconds;
let survival;

function resize({ camera, renderer }) {
  const { clientWidth: width, clientHeight: height } = viewport;
  if (!width || !height) return;
  camera.aspect = width / height;
  camera.fov = THREE.MathUtils.lerp(61, 82, THREE.MathUtils.clamp(1 - camera.aspect, 0, .55) / .55);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

function disposeRendering({ renderer, scene, materials }) {
  renderer.setAnimationLoop(null);
  disposeScene(scene, materials ? Object.values(materials) : []);
  renderer.domElement.remove();
  renderer.dispose();
}

function disposeEngine() {
  if (!engine) return;
  const previous = engine;
  engine = undefined;
  loading = undefined;
  camp = undefined;
  campWorld = undefined;
  campPose = undefined;
  horse = undefined;
  petraWorld = undefined;
  raceWorld = undefined;
  survival = undefined;
  disposeRendering(previous);
}

function disposeAudio() {
  stopEchoPlayback();
  audio?.dispose();
  audio = undefined;
}

async function setup() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(61, innerWidth / innerHeight, .08, 280);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (error) {
    throw new GraphicsStartupError('WebGL 2 initialization failed.', { cause: error });
  }
  let materials;
  try {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const lighting = makeLighting(scene);
    const sky = addSky(scene);
    const sceneryStart = scene.children.length;
    materials = await loadSurfaceMaterials(renderer);
    if (lifetime.signal.aborted) return;
    applyOutfit(materials);
    const landscape = await loadWorld(scene, materials);
    if (lifetime.signal.aborted) return;
    scatterScrub(scene, landscape.obstacles);
    scatterTrailEdges(scene, world.trailEdges, landscape.obstacles);
    const updateWind = addEchoMarkers(scene, materials);
    const controller = createController(camera, landscape, controlPreferences);
    const mount = createHorseModel();
    const [horseX, horseZ] = world.horse.position;
    mount.root.position.set(horseX, groundHeight(horseX, horseZ), horseZ);
    mount.root.rotation.y = world.horse.rotation;
    scene.add(mount.root);
    const valleyObjects = scene.children.slice(sceneryStart).filter(object => object !== landscape.player);
    const prepared = {
      scene, camera, renderer, controller, lighting, materials, updateWind, sky, valleyObjects,
      guideNearby: false, worldTime: 0, ...landscape
    };
    resize(prepared);
    renderOpening(prepared);
    $('viewport').append(renderer.domElement);
    horse = mount;
    engine = prepared;
  } finally {
    if (engine?.renderer !== renderer) disposeRendering({ renderer, scene, materials });
  }
}

function renderOpening({ camera, renderer, scene, lighting }) {
  camera.position.set(-12.4, 11.3, 39.4);
  camera.lookAt(6, 11.8, -23);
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

function reportStartupError(error) {
  if (lifetime.signal.aborted) return;
  console.error(error instanceof Error ? error.message : String(error), error);
  showLoadStatus(error instanceof GraphicsStartupError ? 'graphicsUnavailable' : 'retry');
}

function showLoadStatus(status) {
  loadStatus = status;
  $('load').textContent = language.copy[status] ?? '';
}

function lockMouse() {
  if (!active || panel || touchDevice.matches ||
      document.pointerLockElement === engine.renderer.domElement) return;
  try {
    engine.renderer.domElement.requestPointerLock?.()?.catch(() => {});
  } catch {
    // Arrow keys and the resume button remain available.
  }
}

function updateMouseLookButton() {
  $('look').hidden = !active || Boolean(panel) || touchDevice.matches ||
    document.pointerLockElement === engine.renderer.domElement;
}

function clearTouchInput() {
  for (const [pointerId, button] of touchPresses) {
    if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
  }
  touchPresses.clear();
  if (cameraTouch && viewport.hasPointerCapture(cameraTouch.id)) {
    viewport.releasePointerCapture(cameraTouch.id);
  }
  cameraTouch = undefined;
  touchSprint.setAttribute('aria-pressed', 'false');
}

function stopInput() {
  engine?.controller.stop();
  clearTouchInput();
}

function updateTouchControls() {
  touchControls.hidden = !active || !touchDevice.matches || Boolean(panel);
}

function syncInputMode() {
  document.body.classList.toggle('touch-device', touchDevice.matches);
  document.querySelector('.touch-help').hidden = !touchDevice.matches;
  updateTouchControls();
  updateMouseLookButton();
}

function releaseMouseForPanel() {
  if (!document.pointerLockElement) return;
  panelRequestedUnlock = true;
  document.exitPointerLock?.();
}

function notify(text, duration = 3300) {
  noticeText = text;
  $('message').textContent = text(language);
  noticeUntil = performance.now() + duration;
}

function updateHud() {
  const { copy, mission } = language;
  const mounted = engine?.controller.isMounted() ?? false;
  const racing = race?.result === 'running';
  $('game').classList.toggle('mounted', mounted);
  $('dismount').hidden = !mounted || racing;
  $('interactionHint').textContent = mounted ? copy.dismount : copy.talk;
  $('touchInteract').textContent = mounted ? copy.dismount : copy.talk;
  $('touchInteract').hidden = racing;
  renderSpeedHint(mounted);
  $('campBtn').hidden = !camp;
  const campActivity = $('pauseCampActivity');
  campActivity.hidden = Boolean(survival) || region !== 'valley' || racing;
  campActivity.disabled = mounted;
  campActivity.textContent = camp ? copy.camp.leave : copy.camp.play;
  $('pauseRace').hidden = Boolean(camp) || region !== 'valley';
  $('returnToTitle').hidden = false;
  $('controlsNotes').textContent = camp ? copy.camp.log : copy.clues;
  $('progress').setAttribute('aria-label', camp ? copy.camp.inventory : copy.progressLabel);
  $('survivalStatus').hidden = !survival;
  $('survivalSave').hidden = !survival;
  $('survivalBtn').hidden = !survival;
  $('sneakBtn').hidden = !survival;
  $('journalBtn').hidden = Boolean(survival);
  $('pauseJournal').hidden = Boolean(survival);
  $('playerStats').hidden = Boolean(survival);
  document.body.classList.toggle('survival-mode', Boolean(survival));
  if (survival) {
    for (const id of ['routeProgress', 'clueBtn', 'bearingBtn', 'resetProgress', 'pauseRace']) $(id).hidden = true;
    $('controlsNotes').textContent = survivalCopy[profile.locale].pack;
    $('nextLandmark').textContent = '';
    $('progress').textContent = '';
    survival.renderLanguage();
    return;
  }
  if (racing) {
    const text = raceCopy[profile.locale];
    $('objective').textContent = text.name;
    renderRaceTimer();
    $('routeProgress').hidden = true;
    $('clueBtn').hidden = true;
    $('bearingBtn').hidden = true;
    $('resetProgress').hidden = true;
    return;
  }
  if (region === 'petra') {
    const text = petraCopy[profile.locale];
    $('objective').textContent = survey.complete ? text.complete : !survey.started ? text.guide :
      survey.opened ? text.cacheObjective : survey.marks.size === surveyMarks.length ? text.tableObjective : text.findMarks;
    $('nextLandmark').textContent = text.petra;
    $('progress').textContent = survey.started ? text.marks(survey.marks.size) : '';
    $('routeProgress').hidden = true;
    $('clueBtn').hidden = true;
    $('bearingBtn').hidden = true;
    $('resetProgress').hidden = true;
    return;
  }
  if (camp) {
    $('objective').textContent = copy.camp.task[campTask(camp)];
    $('nextLandmark').textContent = copy.camp.day(camp.day);
    $('progress').textContent = camp.started ? copy.camp.progress(camp.collected.size, campSupplyIds.length) : '';
    $('routeProgress').hidden = true;
    $('clueBtn').hidden = true;
    $('bearingBtn').hidden = camp.complete;
    $('resetProgress').hidden = true;
    return;
  }
  $('objective').textContent = state.complete ? copy.freeObjective :
    !state.started ? copy.guideObjective : state.index === clueOrder.length ? copy.lookoutObjective : copy.orderedObjective;
  $('progress').textContent = state.started ? copy.progress(state.index, clueOrder.length) : '';
  $('routeProgress').hidden = !state.started;
  routeSegments.forEach((segment, index) => {
    segment.dataset.step = state.complete || index < state.index ? 'done' : index === state.index ? 'next' : 'pending';
  });
  const next = state.started && mission.clues[state.index];
  $('nextLandmark').textContent = next ? copy.nextLandmark(next.landmark) : '';
  $('clueBtn').hidden = !state.started;
  $('bearingBtn').hidden = state.complete;
  $('resetProgress').hidden = !state.started && !profile.echoes.length;
}

function renderClues() {
  const { mission } = language;
  $('missionTitle').textContent = mission.title;
  $('intro').textContent = mission.intro;
  $('lastClue').textContent = mission.lookoutClue;
  $('gatewayHint').textContent = petraCopy[profile.locale].gatewayHint;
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

function setPanel(next, focusId = panels[next]?.focus) {
  if (next === panel) return;
  const previous = panel;
  panel = next;
  document.body.dataset.panel = panel ?? '';
  if (previous === 'journal') {
    stopEchoPlayback();
    challengeLoadingButton = undefined;
  }
  if (previous) {
    $(previous).hidden = true;
    panelTrigger(previous)?.setAttribute('aria-expanded', 'false');
  }
  $('hud').inert = Boolean(panel);
  $('launch').inert = Boolean(panel);
  updateMouseLookButton();
  updateTouchControls();
  lastFrame = undefined;
  if (panel) {
    stopInput();
    releaseMouseForPanel();
    $('prompt').textContent = '';
    bearingUntil = 0;
    $('bearing').hidden = true;
    $(panel).hidden = false;
    panelTrigger(panel)?.setAttribute('aria-expanded', 'true');
    $(focusId).focus();
    if (panel === 'pause' || panel === 'settings') audio?.panel();
    if (panel === 'pause') survival?.save();
  } else {
    (panelTrigger(previous) ?? $('pauseBtn')).focus();
  }
  syncAudioPause();
}

function panelTrigger(id) {
  if (id === 'racePanel' && !raceFromPause) return null;
  if (id === 'profilePanel') return $(profileTrigger);
  if (id === 'controls') return $(active ? 'pauseControls' : 'launchControls');
  if (id === 'journal') return $(journalFromPause ? 'pauseJournal' : 'journalBtn');
  const trigger = id === 'settings' ? settingsTrigger : panels[id].trigger;
  return trigger ? $(trigger) : null;
}

function openSettings(event) {
  settingsTrigger = event.currentTarget.id;
  $('settingsStatus').textContent = '';
  setPanel('settings');
}

function closePanel() {
  if (panel === 'profilePanel' && profileTrigger === 'pauseProfile') {
    setPanel('pause', 'pauseProfile');
    return;
  }
  if (panel === 'racePanel' && raceFromPause) {
    setPanel('pause', 'pauseRace');
    return;
  }
  if (panel === 'journal' && journalFromPause) {
    setPanel('pause', 'pauseJournal');
    return;
  }
  if (panel === 'controls' && active) {
    setPanel('pause', 'pauseControls');
    return;
  }
  if (panel === 'challenge') {
    const echoId = challengeEchoId;
    challengeEchoId = undefined;
    openJournal(echoId, 'challenge');
    return;
  }
  setPanel(panel === 'settings' && settingsTrigger === 'pauseSettings' ? 'pause' : null);
}

function openClues() {
  if (!state.started) return;
  renderClues();
  setPanel('dialog');
  $('dialog').querySelector('.clue-content').scrollTop = 0;
}

function renderJournal() {
  const { copy } = language;
  const found = echoSites.filter(site => profile.echoes.includes(site.id));
  $('echoProgress').textContent = copy.echoProgress(found.length, echoSites.length);
  $('noEchoes').hidden = found.length > 0;
  $('echoEntries').replaceChildren(...found.map(site => {
    const text = site[profile.locale];
    const entry = document.createElement('article');
    const title = document.createElement('h3');
    const fragment = document.createElement('p');
    const actions = document.createElement('div');
    const button = document.createElement('button');
    entry.className = 'echo-entry';
    title.id = `echo-title-${site.id}`;
    title.textContent = text.title;
    fragment.textContent = text.fragment;
    button.type = 'button';
    button.id = `echo-audio-${site.id}`;
    button.setAttribute('aria-labelledby', `${button.id} ${title.id}`);
    button.textContent = copy.playEchoAudio;
    button.addEventListener('click', () => toggleEchoPlayback(site.audio, button));
    actions.className = 'echo-actions';
    actions.append(button);
    if (site.challenge) {
      const play = document.createElement('button');
      const challengeTitle = copy.challengeTitles[site.challenge];
      play.type = 'button';
      play.id = `echo-challenge-${site.id}`;
      play.setAttribute('aria-haspopup', 'dialog');
      play.setAttribute('aria-controls', 'challenge');
      play.textContent = profile.completedChallenges.includes(site.id) ?
        copy.challengeReplay(challengeTitle) : copy.challengePlay(challengeTitle);
      play.addEventListener('click', () => openChallenge(site));
      actions.append(play);
    }
    entry.append(title, fragment, actions);
    return entry;
  }));
}

function openJournal(echoId, focus = 'audio') {
  if (panel !== 'challenge') journalFromPause = panel === 'pause';
  renderJournal();
  renderJournalClose();
  $('journalStatus').textContent = '';
  const button = echoId ? $(`echo-${focus}-${echoId}`) : null;
  setPanel('journal', button?.id);
  if (button) button.closest('article').scrollIntoView({ block: 'nearest' });
  else $('journalContent').scrollTop = 0;
}

function renderJournalClose() {
  $('closeJournalLabel').textContent = journalFromPause ? language.copy.back : language.copy.resume;
}

async function openChallenge(site) {
  const button = $(`echo-challenge-${site.id}`);
  if (challengeLoadingButton === button) return;
  challengeLoadingButton = button;
  button.setAttribute('aria-busy', 'true');
  $('journalStatus').textContent = '';
  try {
    const { prepareChallenge } = await import('./challenge-panel.js');
    if (challengeLoadingButton !== button || lifetime.signal.aborted) return;
    challengeEchoId = site.id;
    prepareChallenge($('challenge'), site.challenge, language.copy, () => {
      audio?.echo();
      if (profile.completedChallenges.includes(site.id)) return saveProfile(profile);
      return applyProfile({ completedChallenges: [...profile.completedChallenges, site.id] });
    });
    setPanel('challenge');
    $('challenge').querySelector('.challenge-content').scrollTop = 0;
  } catch {
    if (challengeLoadingButton === button) $('journalStatus').textContent = language.copy.challengeUnavailable;
  } finally {
    button.removeAttribute('aria-busy');
    if (challengeLoadingButton === button) challengeLoadingButton = undefined;
  }
}

function setEchoPlaybackButton(button, playing) {
  button.textContent = playing ? language.copy.stopEchoAudio : language.copy.playEchoAudio;
  button.toggleAttribute('data-playing', playing);
}

function stopEchoPlayback() {
  if (!echoPlayback) return;
  const { button, controller } = echoPlayback;
  echoPlayback = undefined;
  controller.abort();
  setEchoPlaybackButton(button, false);
}

async function toggleEchoPlayback(name, button) {
  const wasPlaying = echoPlayback?.button === button;
  stopEchoPlayback();
  const status = $('journalStatus');
  status.textContent = '';
  if (wasPlaying) return;

  const playback = { button, controller: new AbortController() };
  echoPlayback = playback;
  setEchoPlaybackButton(button, true);
  const started = await audio?.playEchoAudio(name, playback.controller.signal, () => {
    if (echoPlayback === playback) stopEchoPlayback();
  });
  if (!started && echoPlayback === playback) {
    stopEchoPlayback();
    status.textContent = language.copy.echoAudioUnavailable;
  }
}

function keepFocusInPanel(event) {
  const elements = [...$(panel).querySelectorAll('input, select, button, [tabindex="0"]')]
    .filter(element => !element.disabled && !element.closest('[hidden]'));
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
  renderSpeedHint(engine?.controller.isMounted() ?? false);
}

function renderSpeedHint(mounted) {
  const { copy } = language;
  const toggle = controlPreferences.sprintMode === 'toggle';
  $('sprintHint').textContent = mounted ? (toggle ? copy.toggleGallop : copy.holdGallop) :
    (toggle ? copy.toggleSprint : copy.holdSprint);
  touchSprint.textContent = mounted ? copy.gallop : copy.run;
}

function applyControlPreferences(next) {
  controlPreferences = next;
  engine?.controller.setControlPreferences(next);
  renderControlPreferences();
  $('settingsStatus').textContent = saveControlPreferences(next) ? '' : language.copy.saveFailed;
}

function renderAudioSettings() {
  for (const name of volumeChannels) {
    const label = percent.format(profile[name] / 100);
    $(name).value = String(profile[name]);
    $(name).setAttribute('aria-valuetext', label);
    $(`${name}Value`).value = label;
  }
  $('muted').checked = profile.muted;
}

function applyOutfit(materials) {
  const outfit = outfits[profile.outfit];
  materials.playerWrap.color.set(outfit.wrap);
  materials.playerCloth.color.set(outfit.cloth);
}

function renderProgress() {
  const text = progressCopy[profile.locale];
  const progress = expeditionProgress(profile);
  const number = new Intl.NumberFormat(profile.locale);
  const format = value => number.format(value);
  const stats = text.stats(format(progress.level), format(progress.xp), format(progress.coins));
  $('playerStats').textContent = stats;
  if (panel !== 'profilePanel') return;

  $('profileTitle').textContent = text.title;
  $('profileStats').textContent = stats;
  const discovered = profile.valleyLandmarks.length + Number(profile.treasuryDiscovered);
  const completed = Number(profile.complete) + Number(profile.surveyComplete) + Number(profile.raceBestMs !== null);
  $('profileOverview').textContent = `${text.discoveries(format(progress.regions), format(discovered))} · ${text.missions(format(completed))}`;
  $('outfitLabel').textContent = text.outfit;
  $('outfitSelect').replaceChildren(...Object.keys(outfits).map(id => {
    const unlocked = hasOutfit(id, profile);
    const option = document.createElement('option');
    option.value = id;
    option.textContent = unlocked ? text.options[id] : `${text.options[id]} · ${text.unlock[id]}`;
    option.disabled = !unlocked;
    return option;
  }));
  $('outfitSelect').value = profile.outfit;
  $('achievementsTitle').textContent = text.achievements;
  $('achievementList').replaceChildren(...Object.entries(progress.achievements).map(([id, earned]) => {
    const item = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = text.names[id];
    const description = document.createElement('span');
    description.textContent = earned ? text.earned : text.goals[id];
    item.dataset.earned = String(earned);
    item.append(title, description);
    return item;
  }));
}

function renderLanguage() {
  const { copy, direction } = language;
  document.documentElement.lang = profile.locale;
  document.documentElement.dir = direction;
  document.title = copy.title;
  $('language').value = profile.locale;
  $('alternateTitle').lang = profile.locale === 'ar' ? 'en' : 'ar';
  $('alternateTitle').dir = direction === 'rtl' ? 'ltr' : 'rtl';
  for (const element of document.querySelectorAll('[data-copy]')) element.textContent = copy[element.dataset.copy];
  for (const element of document.querySelectorAll('[data-copy-label]')) {
    element.setAttribute('aria-label', copy[element.dataset.copyLabel]);
  }
  $('playSurvival').textContent = survivalCopy[profile.locale].play;
  $('survivalBtnLabel').textContent = survivalCopy[profile.locale].pack;
  $('campBtnLabel').textContent = copy.camp.log;
  $('returnToTitle').textContent = copy.camp.title;
  $('nextCampMorning').textContent = copy.camp.next;
  $('pauseRace').textContent = raceCopy[profile.locale].name;
  const progress = progressCopy[profile.locale];
  $('launchProfile').textContent = progress.title;
  $('pauseProfile').textContent = progress.title;
  if (panel === 'expedition') renderExpedition();
  if (panel === 'racePanel') renderRacePanel();
  showLoadStatus(loadStatus);
  updateHud();
  renderClues();
  renderJournal();
  renderJournalClose();
  renderControlPreferences();
  renderAudioSettings();
  renderProgress();
  if (noticeText) $('message').textContent = noticeText(language);
}

function applyProfile(changes) {
  profile = { ...profile, ...changes };
  if (changes.locale) {
    language = languages[profile.locale];
    percent = new Intl.NumberFormat(profile.locale, { style: 'percent' });
    renderLanguage();
  } else {
    renderAudioSettings();
    audio?.setMix(profile);
    if (changes.outfit && engine) applyOutfit(engine.materials);
    renderProgress();
  }
  const saved = saveProfile(profile);
  $('settingsStatus').textContent = saved ? '' : language.copy.saveFailed;
  return saved;
}

function restartChapter() {
  if (!confirm(language.copy.confirmReset)) return;
  if (applyProfile({ complete: false, valleyLandmarks: [], echoes: [], completedChallenges: [] })) {
    location.reload();
    return;
  }
  Object.assign(state, newMission());
  inside.clear();
  updateHud();
  closePanel();
  notify(({ copy }) => copy.resetTemporary);
}

function distanceTo([x, z]) {
  return Math.hypot(engine.player.position.x - x, engine.player.position.z - z);
}

function renderExpedition() {
  const text = petraCopy[profile.locale];
  const briefing = expeditionView === 'survey' || expeditionView === 'surveyNotes';
  const puzzle = expeditionView === 'dials';
  const discovery = expeditionView === 'discovery';
  $('expeditionLocation').textContent = text.petra;
  $('expeditionTitle').textContent = discovery ? text.treasury : text.survey;
  $('expeditionCopy').textContent = discovery ? text.history :
    briefing ? `${text.intro} ${text.order}` : survey.opened ? text.unlocked :
      survey.marks.size < surveyMarks.length ? text.needMarks : text.dialHint;
  $('beginSurvey').hidden = expeditionView !== 'survey' || (survey.started && !survey.complete);
  $('beginSurvey').textContent = survey.complete ? text.replay : text.start;
  const dialsAvailable = puzzle && survey.marks.size === surveyMarks.length && !survey.opened;
  for (const button of $('expedition').querySelectorAll('[data-dial]')) {
    button.hidden = !dialsAvailable;
    button.textContent = text.names[button.dataset.dial];
  }
  $('expeditionStatus').textContent = discovery ? progressCopy[profile.locale].reward(45, 15) :
      dialsAvailable ? (dialStatus === 'reset' ? text.wrong : text.dialStep(survey.sequence)) : '';
  $('closeExpedition').textContent = text.keepExploring;
}

function openExpedition(view) {
  expeditionView = view;
  dialStatus = '';
  renderExpedition();
  setPanel('expedition', view === 'discovery' ? 'closeExpedition' : 'expeditionTitle');
}

function travel(destination) {
  if (region === destination || engine.controller.isMounted()) return;
  const { controller, player, scene, materials, guide, valleyObjects } = engine;
  if (destination === 'petra') {
    if (!petraWorld) {
      petraWorld = createPetraWorld(scene, materials, guide.getRoot());
      createPetraGateway(petraWorld.root, petraGateways.petra, petraWorld.groundHeight, materials.sandstone);
    }
    valleyPose = { position: player.position.clone(), facing: player.rotation.y, yaw: controller.viewYaw() };
    player.position.set(petraSpawn[0], petraWorld.groundHeight(...petraSpawn), petraSpawn[1]);
    player.rotation.y = Math.PI;
    petraWorld.update(survey);
  } else {
    player.position.copy(valleyPose.position);
    player.rotation.y = valleyPose.facing;
  }
  region = destination;
  const visitingPetra = region === 'petra';
  for (const object of valleyObjects) object.visible = !visitingPetra;
  petraWorld.root.visible = visitingPetra;
  engine.lighting.setDirection(visitingPetra ? petraSun : undefined);
  controller.setNavigation(visitingPetra ? petraWorld : engine);
  if (visitingPetra) controller.centerView();
  else controller.restoreView(valleyPose.yaw);
  controller.positionCamera(1);
  updateHud();
  audio?.discovery();
  notify(() => petraCopy[profile.locale][visitingPetra ? 'enteredPetra' : 'returnedToValley']);
}

function activeGateway() {
  if (survival || camp || race?.result === 'running' || engine.controller.isMounted()) return undefined;
  return nearbyPetraGateway(region, engine.player.position);
}

function petraContact() {
  if (distanceTo(surveyor) < 2.5) return { type: 'guide' };
  if (!survey.started || survey.complete) return;
  if (survey.opened && distanceTo(surveyCache) < 2.1) return { type: 'cache' };
  if (distanceTo(surveyTable) < 2.1) return { type: 'table' };
  const mark = surveyMarks.find(({ id, position }) => !survey.marks.has(id) && distanceTo(position) < 1.55);
  if (mark) return { type: 'mark', id: mark.id };
}

function interactPetra(contact) {
  if (!contact) return;
  if (contact.type === 'guide') openExpedition('survey');
  if (contact.type === 'table') openExpedition('dials');
  if (contact.type === 'mark' && readMark(survey, contact.id)) {
    notify(() => petraCopy[profile.locale].marker[contact.id], 4800);
    audio?.discovery();
  }
  if (contact.type === 'cache' && claimSurveyCache(survey)) {
    const first = !profile.surveyComplete;
    const saved = applyProfile({ surveyComplete: true, treasuryDiscovered: true });
    notify(({ copy }) => first
      ? `${petraCopy[profile.locale].cache} ${saved ? progressCopy[profile.locale].reward(70, 25) : copy.saveFailed}`
      : petraCopy[profile.locale].cache, 6200);
    audio?.arrive();
  }
  petraWorld.update(survey);
  updateHud();
}

function renderRaceTimer() {
  const text = raceCopy[profile.locale];
  raceSeconds = Math.ceil((raceLimitMs - race.elapsedMs) / 1000);
  $('progress').textContent = text.progress(race.gate);
  $('nextLandmark').textContent = text.timeLeft(raceSeconds);
}

function renderRacePanel() {
  const text = raceCopy[profile.locale];
  const labels = petraCopy[profile.locale];
  const record = new Intl.NumberFormat(profile.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const raceTime = ms => record.format(ms / 1000);
  const racing = race?.result === 'running';
  const won = !raceFromPause && race?.result === 'win';
  $('raceLocation').textContent = labels.valley;
  $('raceTitle').textContent = raceFromPause ? text.name : won ? text.win : text.timeout;
  $('raceDescription').textContent = raceFromPause ? text.instructions :
    won ? `${text.time(raceTime(race.elapsedMs))}. ${text.reward}` : text.progress(race.gate);
  $('raceRecord').textContent = profile.raceBestMs ? text.best(raceTime(profile.raceBestMs)) : '';
  $('raceAction').textContent = racing ? text.leave : raceFromPause ? text.start : text.replay;
  $('closeRace').textContent = raceFromPause ? labels.back : labels.keepExploring;
}

function openRacePanel(fromPause) {
  raceFromPause = fromPause;
  renderRacePanel();
  setPanel('racePanel');
}

function beginRace() {
  const { controller, player } = engine;
  raceWorld ??= createRaceWorld(engine.scene, engine.materials.sandstone);
  const previous = horse.root.position.clone();
  const previousFacing = horse.root.rotation.y;
  horse.root.position.set(raceSpawn[0], groundHeight(...raceSpawn), raceSpawn[1]);
  horse.root.rotation.y = Math.PI / 2;
  if (!controller.isMounted() && !controller.mount(horse.root, horse.saddleHeight)) {
    horse.root.position.copy(previous);
    horse.root.rotation.y = previousFacing;
    $('raceRecord').textContent = language.copy.mountBlocked;
    return;
  }
  player.rotation.y = horse.root.rotation.y;
  controller.setNavigation({
    groundHeight, cameraMeshes: engine.cameraMeshes, staticCameraMeshes: true,
    canStand: (x, z) => engine.canStand(x, z) &&
      raceObstacles.every(([rockX, rockZ]) => (x - rockX) ** 2 + (z - rockZ) ** 2 >= 1.6 ** 2)
  });
  controller.centerView();
  race = newRace();
  raceWorld.update(race);
  updateHud();
  setPanel(null);
  $('pauseBtn').focus();
}

function leaveRace() {
  race = undefined;
  raceWorld.update(race);
  engine.controller.setNavigation(engine);
  updateHud();
  setPanel('pause', 'pauseRace');
}

function stepRace(elapsedMs) {
  const { x, z } = engine.player.position;
  const advanced = advanceRace(race, x, z, elapsedMs);
  if (advanced) {
    raceWorld.update(race);
    audio?.discovery();
  }
  if (advanced || raceSeconds !== Math.ceil((raceLimitMs - race.elapsedMs) / 1000)) renderRaceTimer();
  if (race.result === 'running') return;
  if (race.result === 'win' && (profile.raceBestMs === null || race.elapsedMs < profile.raceBestMs)) {
    applyProfile({ raceBestMs: Math.floor(race.elapsedMs) });
    audio?.arrive();
  }
  raceWorld.update(race);
  engine.controller.setNavigation(engine);
  updateHud();
  openRacePanel(false);
}

function horseIsNearby() {
  const { x, z } = horse.root.position;
  return Math.hypot(engine.player.position.x - x, engine.player.position.z - z) < 1.9;
}

function dismountHorse() {
  if (!active || panel || !engine.controller.isMounted()) return;
  if (engine.controller.dismount()) updateHud();
  else notify(({ copy }) => copy.dismountBlocked);
}

function nearbyCampAction() {
  if (camp.started && !camp.complete) {
    if (camp.goat === 'home' && distanceTo(campTrough) < 2) return 'feed';
    for (const id of campSupplyIds) {
      if (!camp.collected.has(id) && distanceTo(camp.supplies[id]) < 1.8) return id;
    }
    const { x, z } = campWorld.goatPosition;
    if (Math.hypot(engine.player.position.x - x, engine.player.position.z - z) < 2.5) {
      if (camp.goat === 'loose') return 'goat';
      if (camp.goat === 'following') return 'following';
    }
  }
  if (distanceTo(world.guide.position) < 3.6) return 'guide';
}

async function toggleCampActivity() {
  if (panel !== 'pause' || survival || region !== 'valley' || race?.result === 'running' || engine.controller.isMounted()) return;
  const { player, controller, scene } = engine;
  if (camp) {
    camp = undefined;
    campWorld.root.visible = false;
    player.position.copy(campPose.position);
    player.rotation.y = campPose.facing;
    controller.restoreView(campPose.yaw);
    campPose = undefined;
  } else {
    const button = $('pauseCampActivity');
    button.disabled = true;
    try {
      const { createCampWorld } = await import('./camp-world.js');
      if (lifetime.signal.aborted || panel !== 'pause') return;
      campWorld ??= createCampWorld(scene);
      campPose = { position: player.position.clone(), facing: player.rotation.y, yaw: controller.viewYaw() };
      const [x, z] = world.spawn;
      player.position.set(x, groundHeight(x, z), z);
      player.rotation.y = Math.PI;
      controller.centerView();
      camp = startCampDay(Math.min(profile.campMornings + 1, Number.MAX_SAFE_INTEGER));
      campWorld.reset(camp);
      campWorld.root.visible = true;
    } catch (error) {
      console.warn('Camp Life could not load.', error);
      $('campActivityStatus').textContent = language.copy.camp.unavailable;
      return;
    } finally {
      button.disabled = false;
    }
  }
  $('campActivityStatus').textContent = '';
  controller.positionCamera(1);
  updateHud();
  closePanel();
}

function openCampChecklist() {
  if (!camp) return;
  const { copy } = language;
  const text = copy.camp;
  $('campTitle').textContent = text.day(camp.day);
  $('campSummary').textContent = camp.complete ? text.summary : text.intro;
  $('campSaveStatus').textContent = camp.saveFailed ? copy.saveFailed : '';
  const chores = campSupplyIds.map(id => [text[id], camp.collected.has(id), camp.collected.has(id) ? text.found : text.pending]);
  chores.push([text.goatName, camp.goat === 'fed', camp.goat === 'fed' ? text.fed : text.task[
    { loose: 'goat', following: 'lead', home: 'feed' }[camp.goat]]]);
  $('campChecklist').replaceChildren(...chores.map(([label, done, status]) => {
    const item = document.createElement('li');
    item.classList.toggle('done', done);
    item.textContent = `${label} · ${status}`;
    return item;
  }));
  $('nextCampMorning').hidden = !camp.complete;
  setPanel('camp');
  $('camp').querySelector('.camp-content').scrollTop = 0;
}

function nextCampDay() {
  if (!camp?.complete) return;
  camp = startCampDay(Math.min(profile.campMornings + 1, Number.MAX_SAFE_INTEGER));
  doCampAction(camp, 'guide');
  campWorld.reset(camp);
  updateHud();
  closePanel();
}

function interactWithCamp(action) {
  const result = doCampAction(camp, action);
  if (!result) return;
  if (result === 'complete') {
    camp.saveFailed = !applyProfile({ campMornings: camp.day });
    audio?.arrive();
  }
  campWorld.sync(camp);
  updateHud();
  if (action === 'guide') openCampChecklist();
  else {
    notify(({ copy }) => copy.camp.notice[result]);
    if (campSupplyIds.includes(result)) audio?.discovery();
  }
}

function campBearingTarget(text) {
  const task = campTask(camp);
  if (task === 'supplies') {
    let nearest;
    let distance = Infinity;
    for (const id of campSupplyIds) {
      if (camp.collected.has(id)) continue;
      const candidate = distanceTo(camp.supplies[id]);
      if (candidate < distance) {
        distance = candidate;
        nearest = id;
      }
    }
    return [text[nearest], camp.supplies[nearest]];
  }
  if (task === 'goat' || task === 'lead') {
    const { x, z } = campWorld.goatPosition;
    return [text.goatName, [x, z]];
  }
  if (task === 'feed') return [text.trough, campTrough];
  return [text.keeper, world.guide.position];
}

function requestBearing() {
  if (!active || panel || (camp ? camp.complete : state.complete)) return;
  const now = performance.now();
  bearingUntil = now + 6500;
  updateBearing(now);
}

function updateBearing(time) {
  const output = $('bearing');
  const hidden = time >= bearingUntil || (camp ? camp.complete : state.complete);
  if (output.hidden !== hidden) output.hidden = hidden;
  if (hidden) return;
  const { copy, mission } = language;
  const clue = mission.clues[state.index];
  const [target, position] = camp ? campBearingTarget(copy.camp) : state.started
    ? [clue?.landmark ?? copy.lookoutLocation, landmarkPositions.get(clue?.id ?? 'lookout')]
    : [copy.guideLocation, world.guide.position];
  const direction = relativeBearing(engine.player.position, position, engine.controller.viewYaw());
  const text = copy.bearingHint(target, copy.bearings[direction]);
  if (output.textContent !== text) output.textContent = text;
}

function interact() {
  if (survival) return survival.interact();
  const gateway = activeGateway();
  if (gateway) return travel(gateway.destination);
  if (region === 'petra') {
    interactPetra(petraContact());
    return;
  }
  if (race?.result === 'running') return;
  if (engine.controller.isMounted()) {
    dismountHorse();
    return;
  }
  if (camp) {
    const action = nearbyCampAction();
    if (action) {
      interactWithCamp(action);
      return;
    }
  } else if (distanceTo(world.guide.position) < 3.6) {
    state.started = true;
    audio?.guide();
    updateHud();
    openClues();
    return;
  }
  if (horseIsNearby()) {
    if (engine.controller.mount(horse.root, horse.saddleHeight)) updateHud();
    else notify(({ copy }) => copy.mountBlocked);
    return;
  }
  const echo = nearbyEcho(engine.player.position);
  if (!echo) return;
  if (!profile.echoes.includes(echo.id)) {
    applyProfile({ echoes: [...profile.echoes, echo.id] });
    notify(({ copy }) => copy.echoFound);
    audio?.echo();
    updateHud();
  }
  openJournal(echo.id);
}

function interactionPrompt(player, copy) {
  const campAction = camp && nearbyCampAction();
  if (campAction) return copy.camp.prompt[campAction];
  if (!camp && distanceTo(world.guide.position) < 3.6) return copy.guidePrompt;
  if (horseIsNearby()) return copy.mountPrompt;
  const echo = nearbyEcho(player.position);
  if (!echo) return '';
  return profile.echoes.includes(echo.id) ? copy.echoRereadPrompt : copy.echoPrompt;
}

function updateGuide(player, dt) {
  const { guide, guideGreeting } = engine;
  const character = guide.getRoot();
  const dx = player.position.x - character.position.x;
  const dz = player.position.z - character.position.z;
  const distanceSq = dx * dx + dz * dz;
  if (distanceSq < 5.5 ** 2 && !engine.guideNearby) {
    engine.guideNearby = true;
    if (!reducedMotion.matches) guideGreeting.reset().play();
  } else if (distanceSq > 7 ** 2) {
    engine.guideNearby = false;
  }
  const goal = distanceSq < 7 ** 2 ? Math.atan2(dx, dz) : -Math.PI / 4;
  const offset = goal - character.rotation.y;
  character.rotation.y += Math.atan2(Math.sin(offset), Math.cos(offset)) * (1 - Math.exp(-3.5 * dt));
  guide.update(dt);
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
      if (!profile.valleyLandmarks.includes(landmark.id)) {
        applyProfile({ valleyLandmarks: [...profile.valleyLandmarks, landmark.id] });
      }
      notify(({ mission }) => mission.clues.find(clue => clue.id === landmark.id).success, 4600);
      audio?.discovery();
    }
    if (result === 'wrong') notify(({ mission }) => mission.wrongOrder);
    if (result === 'before') notify(({ mission }) => mission.beforeGuide);
    if (result === 'complete') {
      notify(({ mission }) => mission.complete, 6500);
      audio?.arrive();
      applyProfile({ complete: true, valleyLandmarks: [...new Set([...profile.valleyLandmarks, landmark.id])] });
      setPanel('ending');
    }
    updateHud();
  }
}

let lastFrame;
const survivalSun = new THREE.Vector3();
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
  if (panel || document.hidden) return;
  const elapsed = lastFrame === undefined ? 1 / 60 : (time - lastFrame) / 1000;
  const dt = Math.min(elapsed, .05);
  lastFrame = time;
  if (dt <= 0) return;
  const { controller, renderer, scene, camera, lighting, player, updateWind } = engine;
  const allowedToSprint = survival?.canSprint() ?? true;
  const speed = controller.step(dt, allowedToSprint, survival?.isSneaking());
  const mounted = controller.isMounted();
  horse.animate(dt, mounted ? speed : 0, reducedMotion.matches);
  if (region === 'valley') {
    updateGuide(player, dt);
    if (!reducedMotion.matches) updateWind(dt);
  }
  if (camp && campWorld.update(camp, player.position, dt, !reducedMotion.matches)) interactWithCamp('arrive');
  if (!survival) engine.worldTime = (engine.worldTime + dt) % 420;
  // Visibility changes reset the timestamp. An unusually long frame is treated as a suspended render loop.
  const activeElapsed = elapsed <= 1 ? elapsed : 0;
  const climate = survival?.step(activeElapsed, allowedToSprint && controller.isSprinting() && speed > 4, speed, !reducedMotion.matches);
  if (climate) {
    const angle = Math.floor(climate.hour * 8);
    if (angle !== engine.sunTime) {
      engine.sunTime = angle;
      survivalSun.set(climate.sunX, climate.sunY, .46).normalize();
      engine.sky.direction.value.copy(survivalSun);
      lighting.setDirection(survivalSun);
    }
    audio?.setWind(climate.wind);
  }
  const night = climate?.night ?? THREE.MathUtils.smoothstep(engine.worldTime, 145, 225) *
    (1 - THREE.MathUtils.smoothstep(engine.worldTime, 330, 415));
  const storm = climate?.storm ?? 0;
  if (night !== engine.sky.night.value || storm !== engine.sky.storm.value) {
    engine.sky.night.value = night;
    engine.sky.storm.value = storm;
    lighting.setNight(night, storm);
  }
  lighting.follow(player.position);
  audio?.update(dt, speed, player.position, camera, mounted, region === 'petra');
  const { copy } = language;
  const contact = region === 'petra' ? petraContact() : undefined;
  const gateway = activeGateway();
  const hint = gateway ? petraCopy[profile.locale][region === 'petra' ? 'returnGatewayPrompt' : 'gatewayPrompt'] :
    survival ? survival.prompt() : region === 'petra' ? petraCopy[profile.locale][`${contact?.type}Prompt`] ?? '' :
    mounted ? '' : interactionPrompt(player, copy);
  const prompt = hint.replace('{input}', touchDevice.matches ? copy.touchInteract : copy.keyboardInteract);
  if ($('prompt').textContent !== prompt) $('prompt').textContent = prompt;
  if (!touchControls.hidden) {
    const sprinting = String(controller.isSprinting());
    if (touchSprint.getAttribute('aria-pressed') !== sprinting) touchSprint.setAttribute('aria-pressed', sprinting);
  }
  if (noticeUntil && time > noticeUntil) {
    $('message').textContent = '';
    noticeText = undefined;
    noticeUntil = 0;
  }
  if (race?.result === 'running') {
    stepRace(elapsed * 1000);
  } else if (region === 'petra') {
    if (!profile.treasuryDiscovered && player.position.z < -27) {
      applyProfile({ treasuryDiscovered: true });
      audio?.discovery();
      openExpedition('discovery');
      camera.position.set(0, 4.3, -12);
      camera.lookAt(5, 11.8, -44.5);
    }
  } else if (!camp && !survival) updateMission();
  if (!panel && bearingUntil) {
    updateBearing(time);
    if (time >= bearingUntil || (camp ? camp.complete : state.complete)) bearingUntil = 0;
  }
  updateResolution(renderer, elapsed);
  renderer.render(scene, camera);
}

async function start(mode = 'creative') {
  const play = $('play');
  if (play.disabled) return;
  play.disabled = true;
  $('playSurvival').disabled = true;
  $('launchProfile').disabled = true;
  $('launchSettings').disabled = true;
  $('launchControls').disabled = true;
  showLoadStatus('loading');
  const [guideX, guideZ] = world.guide.position;
  try {
    audio = createAudio([guideX, groundHeight(guideX, guideZ) + 1.2, guideZ], profile, mode === 'survival');
    if (!engine) await prepare();
    if (lifetime.signal.aborted) return;
    if (mode === 'survival') {
      const { createSurvivalSession } = await import('./survival-session.js');
      if (lifetime.signal.aborted) return;
      survival = createSurvivalSession(engine, {
        locale: () => profile.locale, notify: message => notify(() => message),
        open: () => setPanel('survivalPanel'), close: closePanel,
        cue: kind => audio?.survival(kind)
      });
    } else engine.valleyObjects.push(createPetraGateway(engine.scene, petraGateways.valley, groundHeight, engine.materials.sandstone, true));
    updateHud();
    engine.controller.positionCamera(1);
    engine.lighting.follow(engine.player.position);
    engine.renderer.render(engine.scene, engine.camera);
    engine.renderer.setAnimationLoop(frame);
    active = true;
    $('launch').hidden = true;
    $('game').hidden = false;
    updateMouseLookButton();
    updateTouchControls();
    syncAudioPause();
    if (navigator.userActivation?.isActive) lockMouse();
  } catch (error) {
    disposeAudio();
    disposeEngine();
    if (lifetime.signal.aborted) return;
    reportStartupError(error);
    play.disabled = false;
    $('playSurvival').disabled = false;
    $('launchProfile').disabled = false;
    $('launchSettings').disabled = false;
    $('launchControls').disabled = false;
  }
}

function suspend() {
  if (active) stopInput();
  if (active) survival?.save();
  lastFrame = undefined;
  stopEchoPlayback();
  audio?.setSuspended(true);
}

function syncAudioPause() {
  audio?.setPaused(Boolean(panel));
  audio?.setSuspended(document.hidden || !document.hasFocus());
}

$('play').addEventListener('click', () => start(), listenerOptions);
$('playSurvival').addEventListener('click', () => start('survival'), listenerOptions);
$('survivalBtn').addEventListener('click', () => survival?.open(), listenerOptions);
$('sneakBtn').addEventListener('click', () => survival?.toggleSneak(), listenerOptions);
$('rotateBuild').addEventListener('click', () => survival?.rotate(), listenerOptions);
$('cancelBuild').addEventListener('click', () => survival?.cancel(), listenerOptions);
$('placeBuild').addEventListener('click', interact, listenerOptions);
$('closeSurvival').addEventListener('click', closePanel, listenerOptions);
$('survivalTabs').addEventListener('click', event => {
  if (event.target.dataset.view) survival?.open(event.target.dataset.view);
}, listenerOptions);
for (const id of ['launchProfile', 'pauseProfile']) {
  $(id).addEventListener('click', () => {
    profileTrigger = id;
    setPanel('profilePanel');
    renderProgress();
  }, listenerOptions);
}
$('closeProfile').addEventListener('click', closePanel, listenerOptions);
$('outfitSelect').addEventListener('change', event => {
  const id = event.target.value;
  if (hasOutfit(id, profile)) applyProfile({ outfit: id });
}, listenerOptions);
$('look').addEventListener('click', lockMouse, listenerOptions);
viewport.addEventListener('click', lockMouse, listenerOptions);
touchDevice.addEventListener('change', () => {
  stopInput();
  if (touchDevice.matches) releaseMouseForPanel();
  syncInputMode();
}, listenerOptions);
portrait.addEventListener('change', () => {
  if (!touchDevice.matches) return;
  stopInput();
  lastFrame = undefined;
}, listenerOptions);
for (const button of touchButtons) {
  button.addEventListener('pointerdown', event => {
    if (touchControls.hidden || [...touchPresses.values()].includes(button)) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touchPresses.set(event.pointerId, button);
    engine.controller.setKey(button.dataset.key, true, 'touch');
  }, listenerOptions);
  const release = event => {
    if (touchPresses.get(event.pointerId) !== button) return;
    touchPresses.delete(event.pointerId);
    engine.controller.setKey(button.dataset.key, false, 'touch');
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, release, listenerOptions);
  }
}
$('touchInteract').addEventListener('click', () => {
  if (!touchControls.hidden) interact();
}, listenerOptions);
viewport.addEventListener('pointerdown', event => {
  if (touchControls.hidden || cameraTouch || event.pointerType !== 'touch' ||
      event.target !== engine.renderer.domElement) return;
  viewport.setPointerCapture(event.pointerId);
  cameraTouch = { id: event.pointerId, x: event.clientX, y: event.clientY };
}, listenerOptions);
viewport.addEventListener('pointermove', event => {
  if (touchControls.hidden || cameraTouch?.id !== event.pointerId) return;
  engine.controller.look(event.clientX - cameraTouch.x, event.clientY - cameraTouch.y);
  cameraTouch.x = event.clientX;
  cameraTouch.y = event.clientY;
}, listenerOptions);
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  viewport.addEventListener(type, event => {
    if (cameraTouch?.id === event.pointerId) cameraTouch = undefined;
  }, listenerOptions);
}
$('clueBtn').addEventListener('click', openClues, listenerOptions);
$('campBtn').addEventListener('click', openCampChecklist, listenerOptions);
$('closeCamp').addEventListener('click', closePanel, listenerOptions);
$('nextCampMorning').addEventListener('click', nextCampDay, listenerOptions);
$('returnToTitle').addEventListener('click', () => {
  survival?.save();
  location.reload();
}, listenerOptions);
$('bearingBtn').addEventListener('click', requestBearing, listenerOptions);
$('dismount').addEventListener('click', dismountHorse, listenerOptions);
$('close').addEventListener('click', closePanel, listenerOptions);
$('journalBtn').addEventListener('click', () => openJournal(), listenerOptions);
$('pauseJournal').addEventListener('click', () => openJournal(), listenerOptions);
$('closeJournal').addEventListener('click', closePanel, listenerOptions);
$('closeChallenge').addEventListener('click', closePanel, listenerOptions);
$('pauseBtn').addEventListener('click', () => setPanel('pause'), listenerOptions);
$('pauseCampActivity').addEventListener('click', toggleCampActivity, listenerOptions);
$('pauseRace').addEventListener('click', () => openRacePanel(true), listenerOptions);
$('closeRace').addEventListener('click', closePanel, listenerOptions);
$('raceAction').addEventListener('click', () => {
  if (race?.result === 'running') leaveRace();
  else beginRace();
}, listenerOptions);
$('closeExpedition').addEventListener('click', closePanel, listenerOptions);
$('beginSurvey').addEventListener('click', () => {
  survey = newSurvey();
  survey.started = true;
  petraWorld.update(survey);
  updateHud();
  closePanel();
}, listenerOptions);
for (const button of $('expedition').querySelectorAll('[data-dial]')) {
  button.addEventListener('click', () => {
    dialStatus = turnSurveyDial(survey, button.dataset.dial);
    petraWorld.update(survey);
    updateHud();
    renderExpedition();
    if (survey.opened) {
      audio?.discovery();
      $('closeExpedition').focus();
    }
  }, listenerOptions);
}
for (const id of ['launchControls', 'pauseControls']) {
  $(id).addEventListener('click', () => setPanel('controls'), listenerOptions);
}
$('closeControls').addEventListener('click', closePanel, listenerOptions);
$('resume').addEventListener('click', closePanel, listenerOptions);
$('continueExploring').addEventListener('click', closePanel, listenerOptions);
for (const id of ['launchSettings', 'settingsBtn', 'pauseSettings']) $(id).addEventListener('click', openSettings, listenerOptions);
$('closeSettings').addEventListener('click', closePanel, listenerOptions);
$('resetControls').addEventListener('click', () => {
  const controlsSaved = saveControlPreferences(controlDefaults);
  controlPreferences = controlDefaults;
  engine?.controller.setControlPreferences(controlDefaults);
  renderControlPreferences();
  const { master, music, effects, muted } = profileDefaults;
  applyProfile({ master, music, effects, muted });
  if (!controlsSaved) $('settingsStatus').textContent = language.copy.saveFailed;
}, listenerOptions);
$('resetProgress').addEventListener('click', restartChapter, listenerOptions);
$('language').addEventListener('change', event => applyProfile({ locale: event.target.value }), listenerOptions);
$('muted').addEventListener('change', event => applyProfile({ muted: event.target.checked }), listenerOptions);
for (const name of volumeChannels) {
  $(name).addEventListener('input', event => applyProfile({ [name]: event.target.valueAsNumber }), listenerOptions);
}
const sensitivityInput = $('mouseSensitivity');
sensitivityInput.min = sensitivityRange.min;
sensitivityInput.max = sensitivityRange.max;
sensitivityInput.step = sensitivityRange.step;
sensitivityInput.addEventListener('input', () => {
  applyControlPreferences({ ...controlPreferences, mouseSensitivity: sensitivityInput.valueAsNumber });
}, listenerOptions);
$('sprintMode').addEventListener('change', event => {
  applyControlPreferences({ ...controlPreferences, sprintMode: event.target.value });
}, listenerOptions);
renderLanguage();
syncInputMode();
const resizeObserver = new ResizeObserver(() => {
  if (!engine) return;
  resize(engine);
  if (!active) renderOpening(engine);
  else if (panel) engine.renderer.render(engine.scene, engine.camera);
});
resizeObserver.observe(viewport);
lifetime.signal.addEventListener('abort', () => resizeObserver.disconnect(), { once: true });
addEventListener('blur', suspend, listenerOptions);
addEventListener('focus', syncAudioPause, listenerOptions);
addEventListener('pagehide', event => {
  if (event.persisted) {
    suspend();
    return;
  }
  if (active) survival?.save();
  lifetime.abort();
  active = false;
  disposeAudio();
  disposeEngine();
}, listenerOptions);
addEventListener('pageshow', event => { if (event.persisted) syncAudioPause(); }, listenerOptions);
document.addEventListener('visibilitychange', () => document.hidden ? suspend() : syncAudioPause(), listenerOptions);
document.addEventListener('pointerlockchange', () => {
  if (!active) return;
  const locked = document.pointerLockElement === engine.renderer.domElement;
  const unlockedByPanel = panelRequestedUnlock;
  panelRequestedUnlock = false;
  updateMouseLookButton();
  if (locked && (panel || touchDevice.matches)) releaseMouseForPanel();
  // The panel already stopped input. Its unlock event can arrive after play resumes.
  if (!locked && !unlockedByPanel) stopInput();
}, listenerOptions);
document.addEventListener('mousemove', event => {
  if (active && !panel && document.pointerLockElement === engine.renderer.domElement) {
    engine.controller.look(event.movementX, event.movementY);
  }
}, listenerOptions);
document.addEventListener('keydown', event => {
  if (panel) {
    if (event.code === 'Tab') keepFocusInPanel(event);
    if (panel === 'challenge' && event.repeat && event.code === 'Enter') event.preventDefault();
    if (!event.repeat && (event.code === 'Escape' || ((panel === 'dialog' || panel === 'camp' || panel === 'survivalPanel') && event.code === 'KeyQ') ||
        ((panel === 'journal' || panel === 'challenge') && event.code === 'KeyJ'))) {
      event.preventDefault();
      closePanel();
    }
    return;
  }
  if (!active || event.repeat) return;
  if (survival && event.code === 'KeyX') {
    event.preventDefault();
    survival.toggleSneak();
  }
  if (survival?.isBuilding() && ['Escape', 'KeyR'].includes(event.code)) {
    event.preventDefault();
    if (event.code === 'KeyR') survival.rotate();
    else survival.cancel();
    return;
  }
  if (engine.controller.setKey(event.code, true) || ['KeyQ', 'KeyE', 'KeyJ', 'KeyP', 'KeyF', 'KeyC'].includes(event.code)) event.preventDefault();
  if (event.code === 'KeyC') engine.controller.centerView();
  if (event.code === 'KeyQ' && race?.result !== 'running') {
    if (survival) survival.open();
    else if (camp) openCampChecklist();
    else if (region === 'petra') openExpedition('surveyNotes');
    else openClues();
  }
  if (event.code === 'KeyP') setPanel('pause');
  if (event.code === 'KeyJ') survival ? survival.open('journal') : openJournal();
  if (event.code === 'KeyE') interact();
  if (event.code === 'KeyF' && !survival && region === 'valley' && race?.result !== 'running') requestBearing();
}, listenerOptions);
document.addEventListener('keyup', event => engine?.controller.setKey(event.code, false), listenerOptions);

showLoadStatus('preparing');
prepare().then(() => {
  if (!lifetime.signal.aborted && !$('play').disabled) showLoadStatus('');
}).catch(error => {
  if (!$('play').disabled) reportStartupError(error);
});

