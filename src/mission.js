export function newMission() {
  return { started: false, index: 0, complete: false };
}

export function visit(state, id, order) {
  if (state.complete) return 'done';
  if (!state.started) return 'before';
  if (id === 'lookout') {
    if (state.index !== order.length) return 'wrong';
    state.complete = true;
    return 'complete';
  }

  const clueIndex = order.indexOf(id);
  if (clueIndex < 0 || clueIndex > state.index) return 'wrong';
  if (clueIndex < state.index) return 'done';
  state.index++;
  return 'found';
}
