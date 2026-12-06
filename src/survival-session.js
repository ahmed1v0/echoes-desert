import { createSurvivalWorld } from './survival-world.js';
import { survivalCopy } from './survival-copy.js';
import {
  canCraft, canPay, consume, craft, gather, items, needs, newSurvival, quantity, recipes, recoverAtTrailhead,
  resources, servings, skyAt, stepSurvival, survivalSpawn
} from './survival.js';
import {
  birdContact, canCook, collectMeal, cooking, harvest, hearth, hunt, lightFire, newBirds,
  prepareGame, species, startCooking, stepBirds
} from './survival-hunt.js';
import {
  animalAction, atPenGate, blocksMovement, breedAnimals, canPlace, inFootprint, livestockNames, lookoutHeight,
  newLivestock, penAnimals, placeStructure, siteDistance, sleepAtCamp, stepLivestock, storageItems,
  structures, useStorage
} from './survival-camp.js';
import { createCampScene } from './survival-camp-world.js';
import { createExpeditionScene } from './survival-expedition-world.js';
import { activeWildlife, discover, naturalShelter, newWildlife, regionAt, regions, scarePredator, sites, stepWildlife, survivalBounds } from './survival-expedition.js';
import { canStand } from './world.js';
import {
  availableTrades, barter, campRank, canTrade, milestones, sellLivestock, tendPlot, travelerPosition
} from './survival-trade.js';
import { loadSurvival, saveSurvival } from './survival-save.js';

const $ = id => document.getElementById(id);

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
  let travelerWalking = false;
  let traveler = travelerPosition(state.time);
  let sneaking = false;
  let wildlifeElapsed = 0;
  let hudElapsed = 1;
  let saveElapsed = 0;
  let saveStatus = saved.status === 'fresh' || saved.status === 'loaded' ? 'saved' : saved.status;
  let exhausted = state.needs.stamina <= 6;
  const copy = () => survivalCopy[locale()];
  const name = item => items[item][locale() === 'ar' ? 1 : 0];
  const localized = pair => pair[locale() === 'ar' ? 1 : 0];
  const costText = cost => Object.entries(cost).map(([item, count]) => `${name(item)} ×${count}`).join(' · ');

  const gauges = needs.map(id => {
    const label = document.createElement('span');
    const gauge = document.createElement('meter');
    gauge.max = 100;
    gauge.low = 25;
    gauge.optimum = 100;
    const stat = document.createElement('div');
    stat.append(label, gauge);
    return { id, stat, label, gauge };
  });
  $('survivalNeeds').replaceChildren(...gauges.map(gauge => gauge.stat));

  function hud() {
    const { day, hour, temperature, kind } = skyAt(state.time);
    const minutes = Math.floor(hour * 60);
    const clock = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    $('survivalWeather').textContent = `${copy().day} ${day} · \u2066${clock}\u2069 · \u2066${temperature}°C\u2069 · ${copy()[kind]}`;
    $('survivalRegion').textContent = localized(regions[regionAt(player.x, player.z)]);
    for (const { id, label, gauge } of gauges) {
      label.textContent = copy()[id];
      gauge.value = Math.round(state.needs[id]);
      gauge.setAttribute('aria-label', copy()[id]);
    }
    const stage = campRank(state);
    $('objective').textContent = stage === 0 ? copy().objective : copy().stages[stage];
    $('sneakBtn').textContent = copy().sneak;
    $('sneakBtn').setAttribute('aria-pressed', String(sneaking));
    for (const id of ['rotate', 'place', 'cancel']) $(id + 'Build').textContent = copy()[id];
    renderSaveStatus();
  }

  function renderSaveStatus() {
    const text = copy();
    if ($('survivalSave').textContent !== text[saveStatus]) $('survivalSave').textContent = text[saveStatus];
    $('returnToTitle').textContent = saveStatus === 'newer' || saveStatus === 'unavailable' ? text.returnTitle : text.saveReturn;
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
      renderSaveStatus();
    }
  }

  function row(title, detail, action) {
    const entry = document.createElement('div');
    entry.className = 'survival-row';
    const text = document.createElement('div');
    const heading = document.createElement('strong');
    heading.textContent = title;
    text.append(heading);
    if (detail) {
      const description = document.createElement('small');
      description.textContent = detail;
      text.append(description);
    }
    entry.append(text);
    if (action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.action = action.id;
      button.textContent = action.label;
      button.setAttribute('aria-label', `${action.label} ${title}`);
      button.disabled = action.disabled ?? false;
      button.addEventListener('click', () => {
        action.run();
        save();
        if ($('survivalPanel').hidden) return;
        render();
        hud();
        const replacement = [...$('survivalContent').querySelectorAll('button')].find(node =>
          node.dataset.action === action.id && !node.disabled);
        (replacement ?? $('survivalContent')).focus();
      });
      entry.append(button);
    }
    return entry;
  }

  function buildingRows(text) {
    const rank = campRank(state);
    return Object.entries(structures).map(([type, spec]) => row(localized(spec.name),
      rank < (spec.rank ?? 0) ? `${text.advanced} · ${costText(spec.cost)}` : costText(spec.cost), {
      id: type, label: text.build, disabled: rank < (spec.rank ?? 0) || !canPay(state, spec.cost),
      run: () => {
        placement = { type, angle: 0 };
        close();
        updatePlacement();
      }
    }));
  }

  function updatePlacement() {
    $('construction').hidden = !placement;
    if (!placement) {
      campScene.showPreview(null);
      return;
    }
    const yaw = engine.controller.viewYaw();
    const distance = 1.75 + Math.max(...structures[placement.type].size) / 2;
    placement.x = player.x - Math.sin(yaw) * distance;
    placement.z = player.z - Math.cos(yaw) * distance;
    const valid = canPlace(state, placement, player, groundIsClear, engine.groundHeight, protectedSites);
    const description = valid ? localized(structures[placement.type].name) : copy().badPlacement;
    if ($('buildStatus').textContent !== description) $('buildStatus').textContent = description;
    if ($('placeBuild').disabled !== !valid) $('placeBuild').disabled = !valid;
    campScene.showPreview(placement, valid);
  }

  function animalRows(animal, text) {
    const kind = localized(livestockNames[animal.kind]);
    const care = animal.mode === 'wild' ? '' :
      ` · ${animal.fedUntil > state.time ? text.fed : text.hungry} · ${animal.wateredUntil > state.time ? text.watered : text.thirsty}`;
    const action = (id, label, disabled = false) => row(kind, text[animal.mode] + care, {
      id, label, disabled, run: () => { if (animalAction(state, animal, id)) cue('herd'); }
    });
    if (animal.mode === 'wild') return [action('tame', text.tame, !quantity(state, 'fiber') || animal.alarmUntil > state.time)];
    const rows = [
      action('feed', text.feed, animal.fedUntil > state.time + 35 || !quantity(state, 'fiber')),
      action('water', text.waterAnimal, animal.wateredUntil > state.time + 35 || !quantity(state, 'water'))
    ];
    if (animal.mode === 'penned') rows.push(
      action('collect', text.collectAnimal, animal.produceAt > state.time || animal.fedUntil <= state.time || animal.wateredUntil <= state.time),
      action('lead', text.lead)
    );
    return rows;
  }

  function herdRows(text) {
    if (selectedAnimal) {
      const actions = animalRows(selectedAnimal, text);
      if (selectedBuilding?.type === 'pen') actions.push(row(localized(structures.pen.name), '', {
        id: 'back-to-pen', label: text.backToPen, run: () => { selectedAnimal = undefined; }
      }));
      return actions;
    }
    const pen = selectedBuilding;
    const penned = state.livestock.filter(animal => animal.pen === pen.id);
    return [
      row(localized(structures.pen.name), `${penned.length}/4 · ${text.bringNote}`, {
        id: 'pen', label: text.penAnimals, disabled: penned.length >= 4 || !atPenGate(pen, player) ||
          !state.livestock.some(animal => animal.mode === 'following' && siteDistance(animal, player) < 6),
        run: () => { if (penAnimals(state, pen, player)) cue('herd'); }
      }),
      row(text.herd, text.breedNote, {
        id: 'breed', label: text.breed, disabled: penned.length < 2 || penned.length >= 4,
        run: () => { if (breedAnimals(state, pen)) cue('herd'); }
      }),
      ...penned.map(animal => row(localized(livestockNames[animal.kind]), '#' + animal.id, {
        id: 'animal-' + animal.id, label: text.herd, run: () => { selectedAnimal = animal; }
      }))
    ];
  }

  function storageRows(text) {
    const storage = state.stashes[selectedBuilding.id] ?? {};
    const used = Object.values(storage).reduce((sum, amount) => sum + amount, 0);
    const rows = [];
    for (const item of storageItems(selectedBuilding)) {
      const count = storage[item] ?? 0;
      if (quantity(state, item)) rows.push(row(name(item), `${text.carried} ×${quantity(state, item)}`, {
        id: 'keep-' + item, label: text.keep, disabled: used >= 24,
        run: () => useStorage(state, selectedBuilding, item, false)
      }));
      if (count) rows.push(row(name(item), `${text.stored} ×${count}`, {
        id: 'take-' + item, label: text.take, disabled: item === 'water' && quantity(state, item) >= 5,
        run: () => useStorage(state, selectedBuilding, item, true)
      }));
    }
    return rows.length ? rows : [text.empty];
  }

  function tradeRows(text) {
    if (selectedBuilding?.type !== 'market' && !traveler.open) return [row(text.trader, text.tradeClosed)];
    const offers = availableTrades(state).map(trade => {
      const receive = trade.animal ? localized(livestockNames[trade.animal]) : costText(trade.receive);
      return row(trade.once ? text.request : receive, costText(trade.cost), {
        id: trade.id, label: trade.once && state.completedRequest ? text.achieved : text.tradeAction,
        disabled: !canTrade(state, trade), run: () => {
          if (barter(state, trade, player)) { cue('gather'); notify(text.tradeDone); }
        }
      });
    });
    const followers = state.livestock.filter(animal => animal.mode === 'following' && siteDistance(animal, player) < 7);
    return [row(text.trader, text.tradeRumor), ...offers, ...followers.map(animal =>
      row(localized(livestockNames[animal.kind]) + ' #' + animal.id, costText({ metal: 2, rice: 2 }), {
        id: 'sell-' + animal.id, label: text.sell, run: () => {
          if (sellLivestock(state, animal.id, player)) { cue('gather'); notify(text.tradeDone); }
        }
      }))];
  }

  function render() {
    const text = copy();
    $('survivalTitle').textContent = text.pack;
    $('closeSurvival').textContent = text.close;
    for (const button of $('survivalTabs').querySelectorAll('button')) {
      button.hidden = ['cooking', 'herd', 'stored', 'tradeMenu'].includes(button.dataset.view) && tab !== button.dataset.view;
      button.textContent = text[button.dataset.view];
      button.setAttribute('aria-pressed', String(button.dataset.view === tab));
    }
    const content = $('survivalContent');
    if (tab === 'inventory') {
      const rows = Object.entries(state.inventory).map(([item, count]) => row(name(item), `×${count}`,
        servings[item] ? { id: item, label: text.eat, run: () => { consume(state, item); cue('use'); } } : undefined));
      content.replaceChildren(...(rows.length ? rows : [text.empty]));
    } else if (tab === 'craft') {
      const atBench = state.buildings.some(building => building.type === 'bench' && siteDistance(building, player) < 2.55);
      content.replaceChildren(...recipes.map(recipe => row(name(recipe.item),
        recipe.bench && !atBench ? `${text.benchOnly} · ${costText(recipe.cost)}` : costText(recipe.cost), {
          id: recipe.item, label: quantity(state, recipe.item) && recipe.unique ? text.ready : text.make,
          disabled: (recipe.bench && !atBench) || !canCraft(state, recipe), run: () => { if (craft(state, recipe)) cue('craft'); }
        })));
    } else if (tab === 'build') {
      content.replaceChildren(...buildingRows(text));
    } else if (tab === 'herd') {
      content.replaceChildren(...herdRows(text));
    } else if (tab === 'stored') {
      content.replaceChildren(...storageRows(text));
    } else if (tab === 'tradeMenu') {
      content.replaceChildren(...tradeRows(text));
    } else if (tab === 'cooking') {
      const fire = state.fires[fireId];
      const lit = fire?.until > state.time;
      const fireRow = row(text.hearth, lit ? text.warmFire : text.coldFire, {
        id: 'light', label: text.light, disabled: lit || Boolean(fire?.job) || !quantity(state, 'wood'),
        run: () => { if (lightFire(state, fireId)) cue('fire'); }
      });
      const prep = row(name('game'), `×${quantity(state, 'game')}`, {
        id: 'prepare', label: text.prepare, disabled: !quantity(state, 'game'),
        run: () => { if (prepareGame(state)) cue('craft'); }
      });
      const meal = fire?.job;
      const cookingRows = meal ? [row(name(meal.item),
        meal.finish > state.time ? text.cookingWait : '', {
          id: 'collect', label: text.collect, disabled: meal.finish > state.time,
          run: () => { if (collectMeal(state, fireId)) cue('gather'); }
        })] : cooking.map(recipe => row(name(recipe.item), `${costText(recipe.cost)} · ${recipe.seconds}s`, {
        id: recipe.item, label: text.cooking, disabled: !canCook(state, fireId, recipe),
        run: () => { if (startCooking(state, fireId, recipe)) cue('fire'); }
      }));
      content.replaceChildren(fireRow, prep, ...cookingRows);
    } else {
      const discoveries = sites.filter(site => state.discovered.includes(site.id));
      content.replaceChildren(row(`${text.locations} · ${discoveries.length}/${sites.length}`, text.directionNote),
        ...discoveries.map(site => row(localized(site.name), localized(site.note))),
        row(text.milestones, text.settlementNote),
        ...Object.entries(milestones(state)).map(([id, done]) => row(text.objectives[id], done ? text.achieved : text.pending)),
        row(text.trailhead, text.fieldNote), row(text.hunt, text.birdNote), row(text.herd, text.herdNote));
    }
  }

  function contact() {
    const wolf = wildlife.find(animal => animal.kind === 'wolf' && animal.alarmUntil <= state.time &&
      activeWildlife(animal, state.time, skyAt(state.time).night) && siteDistance(animal, player) < 5);
    if (wolf) return { type: 'wolf', animal: wolf };
    let nearest;
    let distance = 2.55;
    for (const site of resources) {
      if ((state.gathered[site.id] ?? 0) > state.time) continue;
      const current = Math.hypot(site.x - player.x, site.z - player.z);
      if (current < distance) {
        nearest = site;
        distance = current;
      }
    }
    let target = nearest && { type: 'resource', site: nearest };
    for (const site of [hearth, ...state.buildings]) {
      const type = site.type ?? 'fire';
      if (type === 'pen' && atPenGate(site, player)) return { type, building: site };
      const current = siteDistance(site, player);
      const radius = type === 'pen' || type === 'tent' ? 3.55 : 2.5;
      if (current > radius || (target && current > distance) || type === 'lookout') continue;
      distance = current;
      target = { type, building: site };
    }
    for (const animal of state.livestock) {
      const current = siteDistance(animal, player);
      if (current >= Math.min(distance, 2.25)) continue;
      distance = current;
      target = { type: 'animal', animal };
    }
    if (siteDistance(traveler, player) < Math.min(distance, 2.75)) return { type: 'trader' };
    return target ?? birdContact(state, birds, player, engine.controller.viewYaw(), clearShot);
  }

  function clearShot(bird) {
    if (bird.height > 1.8) return true;
    const dx = bird.x - player.x;
    const dz = bird.z - player.z;
    const lengthSquared = dx ** 2 + dz ** 2;
    return !obstacles.some(obstacle => {
      const ratio = ((obstacle.x - player.x) * dx + (obstacle.z - player.z) * dz) / lengthSquared;
      return ratio > .08 && ratio < .97 &&
        Math.hypot(player.x + dx * ratio - obstacle.x, player.z + dz * ratio - obstacle.z) < obstacle.radius;
    });
  }

  const session = {
    canSprint: () => !exhausted,
    isSneaking: () => sneaking,
    toggleSneak() { sneaking = !sneaking; hud(); },
    renderLanguage: hud,
    save,
    open(view = 'inventory') {
      tab = view;
      render();
      open();
      $('survivalContent').scrollTop = 0;
    },
    rotate() {
      if (!placement) return;
      placement.angle = (placement.angle + Math.PI / 4) % (Math.PI * 2);
      updatePlacement();
    },
    cancel() { placement = undefined; updatePlacement(); },
    isBuilding: () => Boolean(placement),
    prompt() {
      if (placement) return '';
      const target = contact();
      if (!target) return '';
      const text = copy();
      if (target.type === 'resource') return target.site.item === 'water'
        ? `{input} · ${text.water}` : `{input} · ${text.gather} ${name(target.site.item)}`;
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
          notify(copy().built);
          save();
        } else notify(copy().badPlacement);
        return;
      }
      const target = contact();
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
        if (target.type === 'bed' || target.type === 'tent') notify(sleepAtCamp(state) ? copy().slept : copy().restBlocked);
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
        save();
        return;
      }
      const result = gather(state, target.site);
      notify(copy()[result]);
      if (['gathered', 'filled', 'drank'].includes(result)) cue('gather');
      world.update(state);
      hud();
      save();
    },
    step(dt, sprinting, speed, motion) {
      const climate = skyAt(state.time + dt);
      const warm = climate.temperature <= 14 && [hearth, ...state.buildings].some(site =>
        siteDistance(site, player) < 3 && state.fires[site.id]?.until > state.time);
      const sheltered = warm || naturalShelter(player) ||
        state.buildings.some(building => building.type === 'tent' && inFootprint(building, player.x, player.z));
      if (stepSurvival(state, dt, { sprinting, sheltered, climate })) {
        recoverAtTrailhead(state);
        const [x, z] = survivalSpawn;
        player.set(x, engine.groundHeight(x, z), z);
        engine.controller.stop();
        engine.controller.positionCamera(1);
        notify(copy().collapse);
        save();
      }
      if (state.needs.stamina <= 6) exhausted = true;
      else if (state.needs.stamina >= 24) exhausted = false;
      wildlifeElapsed += dt;
      if (wildlifeElapsed >= .10) {
        stepBirds(birds, wildlifeElapsed, state.time, player, speed, navigation.canStand, Math.max(climate.night, climate.storm));
        stepLivestock(state, wildlifeElapsed, player, navigation.canStand, climate.night);
        const danger = stepWildlife(wildlife, state, wildlifeElapsed, player, navigation.canStand, climate, sheltered);
        if (danger) notify(copy()[danger]);
        const site = discover(state, player);
        if (site) {
          cue('gather');
          notify(`${copy().discovered} · ${localized(site.name)}`);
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
        wildlifeElapsed = 0;
      }
      world.animate(state, birds, motion);
      expeditionScene.update(state.time, climate, player, motion);
      campScene.update(state, motion, player);
      if (placement) updatePlacement();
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
  campScene.update(state, false, player);
  if (saveStatus !== 'saved') notify(copy()[saveStatus]);
  return session;
}
