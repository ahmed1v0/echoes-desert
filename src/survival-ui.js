import { survivalCopy } from './survival-copy.js';
import { consume, craft, craftIssue, needWarnings, needs, recipes, skyAt, tuning } from './survival.js';
import { canPay, discardStack, items, packAfter, quantity, slotsUsed, stashCapacity, waterCapacity } from './survival-inventory.js';
import { collectMeal, cookIssue, cooking, lightFire, prepareGame, startCooking } from './survival-hunt.js';
import { animalAction, atPenGate, breedAnimals, canUseStorage, livestockNames, penAnimals, siteDistance, storageItems,
  structures, useStorage } from './survival-camp.js';
import { regionAt, regions, sites } from './survival-expedition.js';
import { availableTrades, barter, campRank, canTrade, milestones, sellLivestock } from './survival-trade.js';

const $ = id => document.getElementById(id);
const packOrder = ['drink', 'food', 'tool', 'component', 'material', 'ingredient'];

export function createSurvivalUi(locale, afterAction) {
  const copy = () => survivalCopy[locale()];
  const localized = pair => pair[locale() === 'ar' ? 1 : 0];
  const name = item => localized(items[item].name);
  const costText = cost => Object.entries(cost).map(([item, count]) => `${name(item)} ×${count}`).join(' · ');
  const effectsText = effects => Object.entries(effects).map(([need, amount]) => `${copy()[need]} +${amount}`).join(' · ');
  const feedback = text => { $('survivalFeedback').textContent = text; };

  const gauges = needs.map(id => {
    const label = document.createElement('span');
    const gauge = document.createElement('meter');
    gauge.max = tuning.maxNeed;
    gauge.low = tuning.low[id] ?? tuning.sprint.stop;
    gauge.optimum = tuning.maxNeed;
    const stat = document.createElement('div');
    stat.append(label, gauge);
    return { id, stat, label, gauge };
  });
  $('survivalNeeds').replaceChildren(...gauges.map(gauge => gauge.stat));

  function hud(state, player, sneaking, saveStatus) {
    const text = copy();
    const { day, hour, temperature, kind } = skyAt(state.time);
    const minutes = Math.floor(hour * 60);
    const clock = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    setText('survivalWeather', `${text.day} ${day} · \u2066${clock}\u2069 · \u2066${temperature}°C\u2069 · ${text[kind]}`);
    setText('survivalRegion', localized(regions[regionAt(player.x, player.z)]));
    for (const { id, label, gauge } of gauges) {
      if (label.textContent !== text[id]) {
        label.textContent = text[id];
        gauge.setAttribute('aria-label', text[id]);
      }
      if (gauge.value !== Math.round(state.needs[id])) gauge.value = Math.round(state.needs[id]);
    }
    setText('survivalWarnings', needWarnings(state).slice(0, 2).map(id => text[id]).join(' · '));
    const stage = campRank(state);
    const built = type => state.buildings.some(building => building.type === type);
    const objective = !state.foundWater ? text.objective : !built('fire') && !state.meals ? text.firstFire :
      !state.meals ? text.firstMeal : !built('tent') && !built('bed') ? text.firstShelter : text.stages[stage];
    setText('objective', objective);
    setText('sneakBtn', text.sneak);
    if ($('sneakBtn').getAttribute('aria-pressed') !== String(sneaking)) $('sneakBtn').setAttribute('aria-pressed', String(sneaking));
    for (const id of ['rotate', 'place', 'cancel']) setText(id + 'Build', text[id]);
    renderSaveStatus(saveStatus);
  }

  function setText(id, value) {
    if ($(id).textContent !== value) $(id).textContent = value;
  }

  function renderSaveStatus(saveStatus) {
    const text = copy();
    setText('survivalSave', text[saveStatus]);
    setText('returnToTitle', saveStatus === 'newer' || saveStatus === 'unavailable' ? text.returnTitle : text.saveReturn);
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
        feedback('');
        action.run();
        afterAction(action.id);
      });
      entry.append(button);
    }
    return entry;
  }


  function panel(state, player, { tab, selectedAnimal, selectedBuilding, traveler, fireId, startPlacement, chooseAnimal, chooseView, cue }) {
    function buildingRows(text) {
      const rank = campRank(state);
      return Object.entries(structures).map(([type, spec]) => {
        const locked = rank < (spec.rank ?? 0);
        const issue = locked ? text.advanced : canPay(state, spec.cost) ? '' :
          type === 'fire' || type === 'tent' ? text.craftComponents : text.needMaterials;
        return row(localized(spec.name), [costText(spec.cost), issue].filter(Boolean).join(' · '), {
          id: type, label: text.build, disabled: Boolean(issue), run: () => startPlacement(type)
        });
      });
    }

    function animalRows(animal, text) {
      const kind = localized(livestockNames[animal.kind]);
      const care = animal.mode === 'wild' ? '' :
        ` · ${animal.fedUntil > state.time ? text.fed : text.hungry} · ${animal.wateredUntil > state.time ? text.watered : text.thirsty}`;
      const action = (id, label, disabled = false) => row(kind, text[animal.mode] + care, {
        id, label, disabled, run: () => {
          if (animalAction(state, animal, id)) cue('herd');
          else feedback(id === 'collect' ? text.packFull : text.actionUnavailable);
        }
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
          id: 'back-to-pen', label: text.backToPen, run: () => { chooseAnimal(undefined); }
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
          run: () => { if (breedAnimals(state, pen)) cue('herd'); else feedback(text.breedNote); }
        }),
        ...penned.map(animal => row(localized(livestockNames[animal.kind]), '#' + animal.id, {
          id: 'animal-' + animal.id, label: text.herd, run: () => { chooseAnimal(animal); }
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
          id: 'keep-' + item, label: text.keep, disabled: !canUseStorage(state, selectedBuilding, item, false),
          run: () => { if (!useStorage(state, selectedBuilding, item, false)) feedback(text.actionUnavailable); }
        }));
        if (count) rows.push(row(name(item), `${text.stored} ×${count}`, {
          id: 'take-' + item, label: text.take, disabled: !canUseStorage(state, selectedBuilding, item, true),
          run: () => { if (!useStorage(state, selectedBuilding, item, true)) feedback(text.packFull); }
        }));
      }
      return [row(text.stored, `${used}/${stashCapacity}`), ...(rows.length ? rows : [text.empty])];
    }

    function tradeRows(text) {
      if (selectedBuilding?.type !== 'market' && !traveler.open) return [row(text.trader, text.tradeClosed)];
      const offers = availableTrades(state).map(trade => {
        const receive = trade.animal ? localized(livestockNames[trade.animal]) : costText(trade.receive);
        return row(trade.once ? text.request : receive, costText(trade.cost), {
          id: trade.id, label: trade.once && state.completedRequest ? text.achieved : text.tradeAction,
          disabled: !canTrade(state, trade), run: () => {
            if (barter(state, trade, player)) { cue('gather'); feedback(text.tradeDone); }
            else feedback(text.actionUnavailable);
          }
        });
      });
      const followers = state.livestock.filter(animal => animal.mode === 'following' && siteDistance(animal, player) < 7);
      return [row(text.trader, text.tradeRumor), ...offers, ...followers.map(animal =>
        row(localized(livestockNames[animal.kind]) + ' #' + animal.id, costText({ metal: 2, rice: 2 }), {
          id: 'sell-' + animal.id, label: text.sell, run: () => {
            if (sellLivestock(state, animal.id, player)) { cue('gather'); feedback(text.tradeDone); }
            else feedback(text.packFull);
          }
        }))];
    }

    function showPanel() {
      const text = copy();
      $('survivalTitle').textContent = text.pack;
      $('closeSurvival').textContent = text.close;
      for (const button of $('survivalTabs').querySelectorAll('button')) {
        button.hidden = ['cooking', 'herd', 'stored', 'tradeMenu', 'managePack'].includes(button.dataset.view) && tab !== button.dataset.view;
        button.textContent = text[button.dataset.view];
        button.setAttribute('aria-pressed', String(button.dataset.view === tab));
      }
      const content = $('survivalContent');
      if (tab === 'inventory') {
        const contents = Object.entries(state.inventory).sort(([a], [b]) =>
          packOrder.indexOf(items[a].category) - packOrder.indexOf(items[b].category));
        const rows = contents.map(([item, count]) => {
          const { effects, description } = items[item];
          const detail = [`×${count}`, description && localized(description), effects && effectsText(effects)]
            .filter(Boolean).join(' · ');
          return row(name(item), detail, effects ? {
            id: item, label: item === 'water' ? text.drink : text.eat, run: () => {
              if (!consume(state, item)) return feedback(text.actionUnavailable);
              cue('use');
              feedback(`${name(item)} · ${effectsText(effects)}`);
            }
          } : undefined);
        });
        const used = slotsUsed(state.inventory);
        const summary = row(text.packSpace, `${used}/${state.packLimit}`, used >= state.packLimit ? {
          id: 'manage', label: text.managePack, run: () => chooseView('managePack')
        } : undefined);
        const water = quantity(state, 'waterskin') ? [row(text.carriedWater,
          `${quantity(state, 'water')}/${waterCapacity(state.inventory)} · ${effectsText(items.water.effects)}`)] : [];
        content.replaceChildren(summary, ...water, ...(rows.length ? rows : [text.empty]));
      } else if (tab === 'managePack') {
        content.replaceChildren(row(text.managePack, text.discardNote),
          ...Object.entries(state.inventory).map(([item, count]) => {
            const amount = Math.min(count, items[item].stack);
            const disabled = !packAfter(state, { [item]: amount });
            return row(name(item), disabled ? text.emptyWaterskin : `×${count}`, {
              id: 'discard-' + item, label: `${text.discard} ×${amount}`, disabled,
              run: () => {
                if (!discardStack(state, item)) return feedback(text.actionUnavailable);
                feedback(`${text.discarded} · ${name(item)} ×${amount}`);
              }
            });
          }));
      } else if (tab === 'craft') {
        const atBench = state.buildings.some(building => building.type === 'bench' && siteDistance(building, player) < 2.55);
        content.replaceChildren(...recipes.map(recipe => {
          const issue = craftIssue(state, recipe.id, atBench);
          return row(name(recipe.item), [costText(recipe.cost), issue && issue !== 'ready' && text[issue]].filter(Boolean).join(' · '), {
            id: recipe.id, label: issue === 'ready' ? text.ready : text.make, disabled: Boolean(issue), run: () => {
              if (!craft(state, recipe.id, atBench)) return feedback(text[craftIssue(state, recipe.id, atBench)]);
              cue('craft');
              feedback(`${text.crafted} · ${name(recipe.item)} ×${recipe.amount}`);
            }
          });
        }));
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
          run: () => { if (lightFire(state, fireId)) cue('fire'); else feedback(text.actionUnavailable); }
        });
        const prep = row(name('game'), `×${quantity(state, 'game')}`, {
          id: 'prepare', label: text.prepare, disabled: !quantity(state, 'game'),
          run: () => { if (prepareGame(state)) cue('craft'); else feedback(text.packFull); }
        });
        const meal = fire?.job;
        const hasRoom = meal && Boolean(packAfter(state, {}, { [meal.item]: 1 }));
        const cookingRows = meal ? [row(name(meal.item),
          meal.finish > state.time ? `${Math.ceil(meal.finish - state.time)}s · ${text.cookingWait}` :
            hasRoom ? text.mealReady : text.packFull, {
            id: 'collect', label: text.collect, disabled: meal.finish > state.time || !hasRoom,
            run: () => {
              if (!collectMeal(state, fireId)) return feedback(text.packFull);
              cue('gather');
              feedback(`${text.gathered} · ${name(meal.item)}`);
            }
          })] : cooking.map(recipe => {
          const issue = cookIssue(state, fireId, recipe);
          const details = [costText(recipe.cost), recipe.seconds + 's', issue && text[issue]].filter(Boolean).join(' · ');
          return row(name(recipe.item), details, {
            id: recipe.item, label: text.cooking, disabled: Boolean(issue), run: () => {
              if (!startCooking(state, fireId, recipe)) return feedback(text[cookIssue(state, fireId, recipe)]);
              cue('fire');
              feedback(text.cookingWait);
            }
          });
        });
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


    showPanel();
  }

  function showPlacement(description, valid) {
    $('construction').hidden = description === null;
    if (description === null) return;
    if ($('buildStatus').textContent !== description) $('buildStatus').textContent = description;
    if ($('placeBuild').disabled !== !valid) $('placeBuild').disabled = !valid;
  }

  function restoreFocus(id) {
    const replacement = [...$('survivalContent').querySelectorAll('button')].find(node =>
      node.dataset.action === id && !node.disabled);
    (replacement ?? $('survivalContent')).focus();
  }

  return {
    hud, panel, showPlacement, renderSaveStatus, restoreFocus,
    clearFeedback() { feedback(''); },
    showInjury() {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gauges[0].stat.animate([{ opacity: .5 }, { opacity: 1 }], { duration: 420 });
    },
    scrollToTop() { $('survivalContent').scrollTop = 0; },
    panelIsOpen: () => !$('survivalPanel').hidden
  };
}
