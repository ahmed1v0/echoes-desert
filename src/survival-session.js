import { createSurvivalWorld } from './survival-world.js';
import { survivalCopy } from './survival-copy.js';
import {
  canCraft, consume, craft, gather, items, needs, newSurvival, quantity, recipes, recoverAtTrailhead,
  resources, servings, skyAt, stepSurvival, survivalSpawn
} from './survival.js';
import {
  birdContact, canCook, collectMeal, cooking, harvest, hearth, hunt, lightFire, newBirds,
  prepareGame, species, startCooking, stepBirds
} from './survival-hunt.js';

const $ = id => document.getElementById(id);

export function createSurvivalSession(engine, { locale, notify, open, cue }) {
  const state = newSurvival();
  const world = createSurvivalWorld(engine.scene);
  const player = engine.player.position;
  const birds = newBirds().filter(bird => engine.canStand(bird.x, bird.z));
  let tab = 'inventory';
  let fireId = hearth.id;
  let sneaking = false;
  let wildlifeElapsed = 0;
  let hudElapsed = 1;
  const copy = () => survivalCopy[locale()];
  const name = item => items[item][locale() === 'ar' ? 1 : 0];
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
    const { day, hour, temperature } = skyAt(state.time);
    const minutes = Math.floor(hour * 60);
    $('survivalWeather').textContent = `${copy().day} ${day} · ${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')} · ${temperature}°C`;
    for (const { id, label, gauge } of gauges) {
      label.textContent = copy()[id];
      gauge.value = Math.round(state.needs[id]);
      gauge.setAttribute('aria-label', copy()[id]);
    }
    $('objective').textContent = quantity(state, 'waterskin') ? copy().ongoing : copy().objective;
    $('sneakBtn').textContent = copy().sneak;
    $('sneakBtn').setAttribute('aria-pressed', String(sneaking));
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

  function render() {
    const text = copy();
    $('survivalTitle').textContent = text.pack;
    $('closeSurvival').textContent = text.close;
    for (const button of $('survivalTabs').querySelectorAll('button')) {
      button.hidden = button.dataset.view === 'cooking' && tab !== 'cooking';
      button.textContent = text[button.dataset.view];
      button.setAttribute('aria-pressed', String(button.dataset.view === tab));
    }
    const content = $('survivalContent');
    if (tab === 'inventory') {
      const rows = Object.entries(state.inventory).map(([item, count]) => row(name(item), `×${count}`,
        servings[item] ? { id: item, label: text.eat, run: () => { consume(state, item); cue('use'); } } : undefined));
      content.replaceChildren(...(rows.length ? rows : [text.empty]));
    } else if (tab === 'craft') {
      content.replaceChildren(...recipes.map(recipe => row(name(recipe.item), costText(recipe.cost), {
        id: recipe.item, label: quantity(state, recipe.item) && recipe.unique ? text.ready : text.make,
        disabled: !canCraft(state, recipe), run: () => { if (craft(state, recipe)) cue('craft'); }
      })));
    } else if (tab === 'cooking') {
      const fire = state.fires[fireId];
      const lit = fire?.until > state.time;
      const fireRow = row(text.hearth, lit ? text.warmFire : text.coldFire, {
        id: 'light', label: text.light, disabled: lit || Boolean(fire?.job) || !quantity(state, 'wood'),
        run: () => { if (lightFire(state, fireId)) cue('craft'); }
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
        run: () => { if (startCooking(state, fireId, recipe)) cue('craft'); }
      }));
      content.replaceChildren(fireRow, prep, ...cookingRows);
    } else {
      content.replaceChildren(row(text.trailhead, text.fieldNote), row(text.hunt, text.birdNote));
    }
  }

  function contact() {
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
    if (nearest) return { type: 'resource', site: nearest };
    if (Math.hypot(hearth.x - player.x, hearth.z - player.z) <= distance) return { type: 'hearth', id: hearth.id };
    return birdContact(state, birds, player, engine.controller.viewYaw(), clearShot);
  }

  function clearShot(bird) {
    if (bird.height > 1.8) return true;
    const dx = bird.x - player.x;
    const dz = bird.z - player.z;
    const lengthSquared = dx ** 2 + dz ** 2;
    return !engine.obstacles.some(obstacle => {
      const ratio = ((obstacle.x - player.x) * dx + (obstacle.z - player.z) * dz) / lengthSquared;
      return ratio > .08 && ratio < .97 &&
        Math.hypot(player.x + dx * ratio - obstacle.x, player.z + dz * ratio - obstacle.z) < obstacle.radius;
    });
  }

  const session = {
    canSprint: () => state.needs.stamina > 6,
    isSneaking: () => sneaking,
    toggleSneak() { sneaking = !sneaking; hud(); },
    renderLanguage: hud,
    open(view = 'inventory') { tab = view; render(); open(); },
    prompt() {
      const target = contact();
      if (!target) return '';
      const text = copy();
      if (target.type === 'resource') return target.site.item === 'water'
        ? `{input} · ${text.water}` : `{input} · ${text.gather} ${name(target.site.item)}`;
      if (target.type === 'hearth') return `{input} · ${text.hearth}`;
      return `{input} · ${text[target.type]} ${species[target.bird.kind][locale() === 'ar' ? 1 : 0]}`;
    },
    interact() {
      const target = contact();
      if (!target) return;
      if (target.type === 'hearth') {
        fireId = target.id;
        session.open('cooking');
        return;
      }
      if (target.type === 'hunt') {
        if (hunt(state, target.bird)) { cue('hunt'); notify(copy().hunted); }
        return;
      }
      if (target.type === 'harvest') {
        if (harvest(state, target.bird)) { cue('gather'); notify(copy().gathered); }
        return;
      }
      const result = gather(state, target.site);
      notify(copy()[result]);
      if (['gathered', 'filled', 'drank'].includes(result)) cue('gather');
      world.update(state);
      hud();
    },
    step(dt, sprinting, speed, motion) {
      if (stepSurvival(state, dt, { sprinting })) {
        recoverAtTrailhead(state);
        const [x, z] = survivalSpawn;
        player.set(x, engine.groundHeight(x, z), z);
        engine.controller.stop();
        engine.controller.positionCamera(1);
        notify(copy().collapse);
      }
      const { night } = skyAt(state.time);
      wildlifeElapsed += dt;
      if (wildlifeElapsed >= .10) {
        stepBirds(birds, wildlifeElapsed, state.time, player, speed, engine.canStand, night);
        wildlifeElapsed = 0;
      }
      world.animate(state, birds, motion);
      hudElapsed += dt;
      if (hudElapsed >= .2) {
        hudElapsed = 0;
        hud();
        world.update(state);
      }
      return night;
    }
  };
  world.animate(state, birds, false);
  return session;
}
