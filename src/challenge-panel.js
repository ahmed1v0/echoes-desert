import { chooseCairnStack, chooseWeaveMark, newCairn, newWeave, toggleWeavePattern, weaveMarks } from './challenges.js';
import { challengeCopy } from './challenge-copy.js';

const weaveGlyphs = ['●', '▲', '≈', '✣'];

function makeButton(label, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

function showWeave(board, status, text, finish) {
  const state = newWeave();
  const round = document.createElement('p');
  round.className = 'challenge-progress';
  const pattern = document.createElement('ol');
  pattern.id = 'weavePattern';
  pattern.className = 'weave-pattern';
  pattern.setAttribute('aria-label', text.pattern);
  const marks = document.createElement('div');
  marks.className = 'weave-marks';
  marks.setAttribute('role', 'group');
  marks.setAttribute('aria-label', text.chooseMark);
  const toggle = makeButton('', () => {
    toggleWeavePattern(state);
    status.textContent = '';
    render();
    if (state.phase === 'recall') markButtons[0].focus();
  });
  toggle.className = 'weave-toggle';
  const markButtons = weaveMarks.map((mark, index) => {
    const button = makeButton('', () => {
      const result = chooseWeaveMark(state, index);
      render();
      if (result === 'complete') finish();
      else if (result === 'next') {
        status.textContent = text.next;
        toggle.focus();
      } else if (result === 'mistake') status.textContent = text.mistake;
      else if (result === 'matched') status.textContent = text.matched(state.entered, state.patterns[state.round].length);
    });
    button.dataset.mark = mark;
    paintMark(button, index);
    return button;
  });
  marks.append(...markButtons);

  function paintMark(element, index) {
    const glyph = document.createElement('span');
    glyph.className = 'weave-glyph';
    glyph.textContent = weaveGlyphs[index];
    glyph.setAttribute('aria-hidden', 'true');
    element.append(glyph, text.marks[weaveMarks[index]]);
  }

  function render() {
    const recall = state.phase === 'recall';
    round.textContent = text.round(state.round + 1, state.patterns.length);
    pattern.replaceChildren(...state.patterns[state.round].map((index, slot) => {
      const tile = document.createElement('li');
      if (recall && slot >= state.entered) {
        tile.textContent = '—';
        tile.setAttribute('aria-label', text.emptySlot);
      } else {
        tile.dataset.mark = weaveMarks[index];
        paintMark(tile, index);
      }
      return tile;
    }));
    toggle.textContent = recall ? text.show : text.hide;
    toggle.hidden = state.phase === 'complete';
    marks.hidden = state.phase === 'complete';
    for (const button of markButtons) button.disabled = !recall;
  }

  board.replaceChildren(round, pattern, toggle, marks);
  render();
}

function showCairn(board, status, text, finish) {
  const state = newCairn();
  const moves = document.createElement('p');
  moves.className = 'challenge-progress';
  const piles = document.createElement('div');
  piles.className = 'cairn-board';
  const messages = { selected: text.selected, empty: text.empty, blocked: text.blocked };
  const buttons = text.piles.map((label, index) => {
    const button = makeButton('', () => {
      const result = chooseCairnStack(state, index);
      if (!result) return;
      render();
      if (result === 'complete') finish();
      else status.textContent = messages[result] ?? '';
    });
    button.className = 'cairn-pile';
    button.dataset.pile = String(index);
    const stones = document.createElement('span');
    stones.className = 'cairn-stones';
    stones.setAttribute('aria-hidden', 'true');
    button.append(stones, label);
    return button;
  });
  piles.append(...buttons);

  function render() {
    moves.textContent = text.moves(state.moves);
    buttons.forEach((button, index) => {
      const stack = state.stacks[index];
      const stones = stack.length ? stack.map(size => text.sizes[size - 1]).join(text.separator) : text.emptyPile;
      button.setAttribute('aria-label', `${text.piles[index]} · ${stones}`);
      button.setAttribute('aria-pressed', String(state.selected === index));
      button.disabled = state.complete;
      button.firstElementChild.replaceChildren(...stack.map(size => {
        const stone = document.createElement('span');
        stone.className = 'cairn-stone';
        stone.dataset.size = String(size);
        return stone;
      }));
    });
  }

  board.replaceChildren(moves, piles);
  render();
}

export function prepareChallenge(panel, kind, copy, onWin) {
  const text = challengeCopy[document.documentElement.lang][kind];
  const board = panel.querySelector('#challengeBoard');
  const status = panel.querySelector('#challengeStatus');
  const restart = panel.querySelector('#restartChallenge');
  const showBoard = kind === 'weave' ? showWeave : showCairn;
  panel.querySelector('#challengeTitle').textContent = copy.challengeTitles[kind];
  panel.querySelector('#challengeRules').textContent = text.rules;

  function finish() {
    const saved = onWin();
    status.textContent = saved ? text.won : `${text.won} ${copy.saveFailed}`;
    restart.textContent = copy.challengeAgain;
    restart.focus();
  }

  function reset() {
    status.textContent = '';
    restart.textContent = copy.challengeReset;
    showBoard(board, status, text, finish);
  }

  restart.onclick = reset;
  reset();
}
