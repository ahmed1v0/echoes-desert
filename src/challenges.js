export const weaveMarks = ['sun', 'stone', 'wind', 'thread'];

export function newWeave(random = Math.random) {
  const patterns = [3, 4, 5].map(length => {
    const pattern = [Math.floor(random() * weaveMarks.length)];
    for (let index = 1; index < length; index++) {
      const mark = Math.floor(random() * (weaveMarks.length - 1));
      pattern.push(mark >= pattern[index - 1] ? mark + 1 : mark);
    }
    return pattern;
  });
  return { patterns, round: 0, entered: 0, phase: 'study' };
}

export function toggleWeavePattern(state) {
  if (state.phase === 'complete') return;
  state.phase = state.phase === 'study' ? 'recall' : 'study';
  state.entered = 0;
}

export function chooseWeaveMark(state, mark) {
  if (state.phase !== 'recall') return;
  const pattern = state.patterns[state.round];
  if (mark !== pattern[state.entered]) {
    state.entered = 0;
    return 'mistake';
  }
  state.entered++;
  if (state.entered < pattern.length) return 'matched';
  if (state.round === state.patterns.length - 1) {
    state.phase = 'complete';
    return 'complete';
  }
  state.round++;
  state.entered = 0;
  state.phase = 'study';
  return 'next';
}

export function newCairn() {
  return { stacks: [[3, 2, 1], [], []], selected: null, moves: 0, complete: false };
}

export function chooseCairnStack(state, destination) {
  const stack = state.stacks[destination];
  if (state.complete || !stack) return;
  if (state.selected === destination) {
    state.selected = null;
    return 'cancelled';
  }
  if (state.selected === null) {
    if (!stack.length) return 'empty';
    state.selected = destination;
    return 'selected';
  }

  const source = state.stacks[state.selected];
  if (stack.length && stack.at(-1) < source.at(-1)) return 'blocked';
  stack.push(source.pop());
  state.selected = null;
  state.moves++;
  if (destination === 2 && stack.length === 3) {
    state.complete = true;
    return 'complete';
  }
  return 'moved';
}
