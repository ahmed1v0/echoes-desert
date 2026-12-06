import { createSurvivalWorld } from './survival-world.js';
import { survivalCopy } from './survival-copy.js';
import { gather, newSurvival, recoverAtTrailhead, resources, skyAt, stepSurvival, survivalSpawn,
  tuning, updateExhaustion, waterSource } from './survival.js';
import { canPay, items, quantity } from './survival-inventory.js';
import { harvest, hearth, hunt, newBirds, species, stepBirds } from './survival-hunt.js';
import {
  blocksMovement, canPlace, inFootprint, livestockNames, lookoutHeight, newLivestock,
  placeStructure, siteDistance, sleepAtCamp, stepLivestock, structures
} from './survival-camp.js';
import { createCampScene } from './survival-camp-world.js';
import { createExpeditionScene } from './survival-expedition-world.js';
import { claimDiscoveryReward, discover, naturalShelter, newWildlife, scarePredator, sites, stepWildlife, survivalBounds } from './survival-expedition.js';
import { canStand } from './world.js';
import { tendPlot, travelerPosition } from './survival-trade.js';
import { loadSurvival, saveSurvival } from './survival-save.js';
import { survivalContact } from './survival-interaction.js';
import { createSurvivalUi } from './survival-ui.js';

const simulationStep = .1;

export function createSurvivalSession(engine, { locale, notify, open, close, cue }) {
  const saved = loadSurvival();
  const state = saved.data?.state ?? newSurvival();
  const world = createSurvivalWorld(engine.scene);
  const campScene = createCampScene(world.group, world.makeHearth);
  const player = engine.player.position;
  const obstacles = [...engine.obstacles, ...engine.backdropObstacles];
  const groundIsClear = (x, z) => canStand(x, z, obstacles, survivalBounds);
  const birds = newBirds().filter(bird => groundIsClear(bird.x, bird.z));
  const wildlife = newWildlife().filter(animal => groundIsClear(animal.x, animal.z));
  const expeditionScene = createExpeditionScene(world.group, wildlife);
  if (!saved.data) state.livestock = newLivestock().filter(animal => groundIsClear(animal.x, animal.z));
  for (const bird of birds) {
    const past = saved.data?.birds.find(value => value.id === bird.id);
    if (!past) continue;
    for (const key of ['x', 'z', 'facing', 'height', 'mode', 'changedAt', 'returnAt']) bird[key] = past[key];
  }
  for (const animal of wildlife) {
    const past = saved.data?.wildlife.find(value => value.id === animal.id);
    if (!past) continue;
    for (const key of ['x', 'z', 'facing', 'alarmUntil']) animal[key] = past[key];
  }
  const protectedSites = [...resources, ...sites, hearth, { x: 0, z: 22 }, { x: 3, z: 19 }, { x: 5.2, z: 22.5 }];
  const navigation = {
    cameraMeshes: engine.cameraMeshes,
    staticCameraMeshes: true,
    canStand: (x, z) => groundIsClear(x, z) && !state.buildings.some(building => blocksMovement(building, x, z)),
    groundHeight: (x, z) => engine.groundHeight(x, z) + lookoutHeight(state.buildings, x, z)
  };
  engine.controller.setNavigation(navigation);
  if (saved.data) {
    const { x, z, yaw, facing } = saved.data.pose;
    if (navigation.canStand(x, z)) player.set(x, navigation.groundHeight(x, z), z);
    engine.player.rotation.y = facing;
    engine.controller.restoreView(yaw);
  }
  let tab = 'inventory';
  let fireId = hearth.id;
  let selectedAnimal;
  let selectedBuilding;
  let placement;
  let target;
  let climate = skyAt(state.time);
  let travelerWalking = false;
  let traveler = travelerPosition(state.time);
  let sneaking = false;
  let simulationElapsed = 0;
  let hudElapsed = 1;
  let saveElapsed = 0;
  let saveStatus = saved.status === 'fresh' || saved.status === 'loaded' ? 'saved' : saved.status;
  const copy = () => survivalCopy[locale()];
  const name = item => localized(items[item].name);
  const localized = pair => pair[locale() === 'ar' ? 1 : 0];

  const ui = createSurvivalUi(locale, id => {
    updateExhaustion(state);
    save();
    if (!ui.panelIsOpen()) return;
    render();
    hud();
    ui.restoreFocus(id);
  });

  function hud() {
    ui.hud(state, player, sneaking, saveStatus);
  }

  function render() {
    ui.panel(state, player, {
      tab, selectedAnimal, selectedBuilding, traveler, fireId, cue,
      chooseView: view => session.open(view),
      chooseAnimal: animal => { selectedAnimal = animal; },
      startPlacement: type => {
        placement = { type, angle: 0 };
        close();
        refreshTarget();
        updatePlacement();
      }
    });
  }

  function save() {
    if (saved.status === 'newer') return;
    saveElapsed = 0;
    const pose = {
      x: player.x, z: player.z, yaw: engine.controller.viewYaw() % (Math.PI * 2),
      facing: engine.player.rotation.y % (Math.PI * 2)
    };
    const ok = saveSurvival({ state, pose, birds, wildlife });
    const next = ok ? 'saved' : 'unavailable';
    if (next !== saveStatus) {
      saveStatus = next;
      ui.renderSaveStatus(saveStatus);
    }
  }


  function updatePlacement() {
    if (!placement) {
      ui.showPlacement(null);
      campScene.showPreview(null);
      return;
    }
    const yaw = engine.controller.viewYaw();
    const distance = 1.75 + Math.max(...structures[placement.type].size) / 2;
    placement.x = player.x - Math.sin(yaw) * distance;
    placement.z = player.z - Math.cos(yaw) * distance;
    const valid = canPlace(state, placement, player, groundIsClear, engine.groundHeight, protectedSites);
    const description = valid ? localized(structures[placement.type].name) : copy().badPlacement;
    ui.showPlacement(description, valid);
    campScene.showPreview(placement, valid);
  }


  function refreshTarget() {
    target = placement ? null : survivalContact(state, player, {
      wildlife, birds, traveler, night: climate.night, yaw: engine.controller.viewYaw(), obstacles
    });
    world.highlight(target?.site);
    return target;
  }

  function simulate(dt, sprinting, speed, motion) {
    climate = skyAt(state.time + dt);
    const warm = climate.temperature <= tuning.exposure.cold &&
      (isWarm(hearth) || state.buildings.some(isWarm));
    const sheltered = warm || naturalShelter(player) ||
      state.buildings.some(building => building.type === 'tent' && inFootprint(building, player.x, player.z));
    stepSurvival(state, dt, { sprinting: sprinting && !state.exhausted, sheltered, climate });
    stepBirds(birds, dt, state.time, player, speed, navigation.canStand, Math.max(climate.night, climate.storm));
    stepLivestock(state, dt, player, navigation.canStand, climate.night);
    const danger = stepWildlife(wildlife, state, dt, player, navigation.canStand, climate, sheltered);
    if (state.needs.health === 0) {
      recoverAtTrailhead(state);
      const [x, z] = survivalSpawn;
      player.set(x, engine.groundHeight(x, z), z);
      engine.controller.stop();
      engine.controller.positionCamera(1);
      notify(copy().collapse);
      save();
    } else if (danger) {
      notify(copy()[danger]);
      if (danger === 'wolfBite' || danger === 'snakeBite') ui.showInjury();
    }
    const site = discover(state, player);
    const reward = !site && state.pendingRewards.length && claimDiscoveryReward(state, player);
    if (site || reward) {
      cue('gather');
      const message = site ? `${copy().discovered} · ${localized(site.name)}` : copy().gathered;
      notify(site && state.pendingRewards.includes(site.id) ? `${message} · ${copy().rewardWaiting}` : message);
      save();
    }

    traveler = travelerPosition(state.time);
    const guide = engine.guide.getRoot();
    guide.position.set(traveler.x, engine.groundHeight(traveler.x, traveler.z), traveler.z);
    if (traveler.moving && siteDistance(traveler, player) > 7) guide.rotation.y = traveler.yaw;
    const walking = traveler.moving && motion;
    if (engine.guideWalk && walking !== travelerWalking) {
      const next = walking ? engine.guideWalk : engine.guideIdle;
      const previous = walking ? engine.guideIdle : engine.guideWalk;
      previous.fadeOut(.18);
      next.reset().fadeIn(.18).play();
      travelerWalking = walking;
    }

    function isWarm(site) {
      return state.fires[site.id]?.until > state.time && siteDistance(site, player) < 3;
    }
  }

  const session = {
    canSprint: () => !state.exhausted,
    isSneaking: () => sneaking,
    toggleSneak() { sneaking = !sneaking; hud(); },
    renderLanguage: hud,
    save,
    open(view = 'inventory') {
      tab = view;
      ui.clearFeedback();
      render();
      open();
      ui.scrollToTop();
    },
    rotate() {
      if (!placement) return;
      placement.angle = (placement.angle + Math.PI / 4) % (Math.PI * 2);
      updatePlacement();
    },
    cancel() { placement = undefined; updatePlacement(); refreshTarget(); },
    isBuilding: () => Boolean(placement),
    prompt() {
      if (placement) return '';
      if (!target) return '';
      const text = copy();
      if (target.type === 'resource') {
        if (target.site.item !== 'water') return `{input} · ${text.gather} ${name(target.site.item)}`;
        const reserve = waterSource(state, target.site.id);
        return reserve.remaining ? `{input} · ${text.water} · ${reserve.remaining} ${text.servings}` :
          `{input} · ${text.drySource} · ${Math.ceil(reserve.refillsAt - state.time)}s`;
      }
      if (target.type === 'animal') return `{input} · ${localized(livestockNames[target.animal.kind])}`;
      if (target.type === 'wolf') return `{input} · ${text.repel}`;
      if (target.type === 'trader') return `{input} · ${text.trader}`;
      if (target.type === 'plot') return `{input} · ${text.farm}`;
      if (target.building) {
        const title = target.building.id === hearth.id ? text.hearth : localized(structures[target.type].name);
        const meal = state.fires[target.building.id]?.job;
        return `{input} · ${title}${meal?.finish <= state.time ? ' · ' + text.mealReady : ''}`;
      }
      return `{input} · ${text[target.type]} ${species[target.bird.kind][locale() === 'ar' ? 1 : 0]}`;
    },
    interact() {
      if (placement) {
        updatePlacement();
        const placed = placeStructure(state, placement, player, groundIsClear, engine.groundHeight, protectedSites);
        if (placed) {
          session.cancel();
          cue('craft');
          notify(`${copy().built} · ${localized(structures[placed.type].name)}`);
          save();
        } else notify(canPay(state, structures[placement.type].cost) ? copy().badPlacement : copy().needMaterials);
        return;
      }
      const target = refreshTarget();
      if (!target) return;
      if (target.type === 'wolf') {
        scarePredator(target.animal, state.time);
        cue('hunt');
        notify(copy().predatorScared);
        save();
        return;
      }
      if (target.type === 'trader' || target.type === 'market') {
        selectedBuilding = target.building;
        session.open('tradeMenu');
        return;
      }
      if (target.type === 'plot') {
        const result = tendPlot(state, target.building);
        notify(copy()[result]);
        if (result === 'crop' || result === 'planted') cue('gather');
        save();
        return;
      }
      if (target.type === 'fire') {
        fireId = target.building.id;
        session.open('cooking');
        return;
      }
      if (target.building || target.animal) {
        selectedBuilding = target.building;
        selectedAnimal = target.animal;
        if (target.type === 'bed' || target.type === 'tent') {
          notify(sleepAtCamp(state) ? copy().slept : copy().restBlocked);
          climate = skyAt(state.time);
          updateExhaustion(state);
        }
        else session.open(target.type === 'animal' || target.type === 'pen' ? 'herd' :
          target.type === 'bench' ? 'craft' : 'stored');
        hud();
        save();
        return;
      }
      if (target.type === 'hunt') {
        if (hunt(state, target.bird)) { cue('hunt'); notify(copy().hunted); }
        save();
        return;
      }
      if (target.type === 'harvest') {
        if (harvest(state, target.bird)) { cue('gather'); notify(copy().gathered); }
        else notify(copy().packFull);
        save();
        return;
      }
      const item = target.site.item;
      const previous = quantity(state, item);
      const result = gather(state, target.site);
      const added = quantity(state, item) - previous;
      notify(added > 0 ? `${copy()[result]} · ${name(item)} ×${added}` : copy()[result]);
      if (['gathered', 'filled', 'drank'].includes(result)) {
        updateExhaustion(state);
        cue('gather');
        save();
      }
      world.update(state);
      refreshTarget();
      hud();
    },
    step(dt, sprinting, speed, motion) {
      simulationElapsed += dt;
      if (simulationElapsed >= simulationStep) {
        while (simulationElapsed >= simulationStep) {
          simulate(simulationStep, sprinting, speed, motion);
          simulationElapsed -= simulationStep;
        }
        refreshTarget();
        if (placement) updatePlacement();
      }
      world.animate(state, birds, motion);
      expeditionScene.update(state.time, climate, player, motion);
      campScene.update(state, motion, player);
      hudElapsed += dt;
      if (hudElapsed >= .2) {
        hudElapsed = 0;
        hud();
        world.update(state);
      }
      saveElapsed += dt;
      if (saveElapsed >= 12) save();
      return climate;
    }
  };
  world.animate(state, birds, false);
  world.update(state);
  refreshTarget();
  campScene.update(state, false, player);
  if (saveStatus !== 'saved') notify(copy()[saveStatus]);
  return session;
}
