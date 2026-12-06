import { createSurvivalWorld } from './survival-world.js';
import { survivalCopy } from './survival-copy.js';
import {
  canCraft, consume, craft, gather, items, needs, newSurvival, quantity, recipes, recoverAtTrailhead,
  resources, servings, skyAt, stepSurvival, survivalSpawn
} from './survival.js';

const $ = id => document.getElementById(id);

export function createSurvivalSession(engine, { locale, notify, open, cue }) {
  const state = newSurvival();
  const world = createSurvivalWorld(engine.scene);
  const player = engine.player.position;
  let tab = 'inventory';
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
    } else {
      content.replaceChildren(row(text.trailhead, text.fieldNote));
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
    return nearest;
  }

  return {
    canSprint: () => state.needs.stamina > 6,
    renderLanguage: hud,
    open(view = 'inventory') { tab = view; render(); open(); },
    prompt() {
      const site = contact();
      if (!site) return '';
      return site.item === 'water' ? `{input} · ${copy().water}` : `{input} · ${copy().gather} ${name(site.item)}`;
    },
    interact() {
      const site = contact();
      if (!site) return;
      const result = gather(state, site);
      notify(survivalCopy[locale()][result]);
      if (['gathered', 'filled', 'drank'].includes(result)) cue('gather');
      world.update(state);
      hud();
    },
    step(dt, sprinting) {
      if (stepSurvival(state, dt, { sprinting })) {
        recoverAtTrailhead(state);
        const [x, z] = survivalSpawn;
        player.set(x, engine.groundHeight(x, z), z);
        engine.controller.stop();
        engine.controller.positionCamera(1);
        notify(copy().collapse);
      }
      hudElapsed += dt;
      if (hudElapsed >= .2) {
        hudElapsed = 0;
        hud();
        world.update(state);
      }
      return skyAt(state.time).night;
    }
  };
}
