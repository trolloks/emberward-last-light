import { addLog, beginActivation, createBattle, getUnit } from './state.js';

function place(state, id, x, y, hp) {
  const unit = getUnit(state, id);
  unit.x = x;
  unit.y = y;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}

function activate(state, id, mode, hoverId) {
  for (const unit of state.units) unit.acted = false;
  const active = getUnit(state, id);
  const index = state.queue.indexOf(id);
  state.queue.slice(0, index).forEach((unitId) => { getUnit(state, unitId).acted = true; });
  beginActivation(state, active);
  active.ap = mode === 'chain' ? 2 : 1;
  state.mode = mode;
  state.hover = hoverId ? { ...pick(getUnit(state, hoverId)) } : null;
  state.busy = false;
}

function pick(unit) {
  return { x: unit.x, y: unit.y, terrain: undefined };
}

export function createDemoBattle(kind) {
  const state = createBattle();
  state.phase = 'playing';
  state.log = [];
  if (kind === 'ability') {
    state.round = 5;
    place(state, 'kael', 3, 5, 10).shield = 3;
    place(state, 'sable', 2, 4, 8);
    place(state, 'oren', 4, 3, 9);
    place(state, 'regent', 7, 3, 11).marked = 1;
    place(state, 'spitter-a', 9, 2, 5);
    place(state, 'spitter-b', 8, 4, 4);
    place(state, 'ravager-a', 6, 2, 3);
    place(state, 'ravager-b', 6, 6, 0).alive = false;
    place(state, 'husk', 8, 7, 7);
    getUnit(state, 'regent').reinforced = true;
    activate(state, 'oren', 'chain', 'regent');
    addLog(state, 'SABLE paints GLOAM REGENT: the mark is live.', 'turn');
    addLog(state, 'OREN channels Arc Cascade — two hostiles are in the chain.', 'good');
    addLog(state, 'BOSS PHASE II — honor guard has entered the field.', 'boss');
  } else if (kind === 'end') {
    state.round = 7;
    place(state, 'kael', 6, 5, 7).shield = 1;
    place(state, 'sable', 5, 4, 5);
    place(state, 'oren', 5, 6, 6);
    for (const enemy of state.units.filter((unit) => unit.team === 'enemy')) {
      enemy.alive = false;
      enemy.hp = 0;
    }
    state.kills = 8;
    state.shots = 19;
    state.hits = 15;
    state.damage = 47;
    state.phase = 'victory';
    state.winner = 'EMBERWARD';
    activate(state, 'kael', 'move', null);
    state.phase = 'victory';
    addLog(state, 'KAEL holds the line while the last void gate collapses.', 'good');
    addLog(state, 'The Regent breaks. Dawn returns to the Causeway.', 'victory');
  } else {
    state.round = 3;
    place(state, 'kael', 4, 5, 12).shield = 2;
    place(state, 'sable', 3, 4, 9);
    place(state, 'oren', 2, 5, 10).shield = 2;
    place(state, 'regent', 8, 1, 18);
    place(state, 'spitter-a', 7, 2, 6);
    place(state, 'spitter-b', 8, 5, 7);
    place(state, 'ravager-a', 6, 4, 5).marked = 1;
    place(state, 'ravager-b', 6, 6, 8);
    place(state, 'husk', 8, 7, 11);
    activate(state, 'sable', 'attack', 'ravager-a');
    addLog(state, 'SABLE acquires RAVAGER: marked target, clear sightline.', 'turn');
    addLog(state, 'KAEL projects an aegis: nearby allies gain 3 shield.', 'good');
    addLog(state, 'RAVAGER crosses void fire: 2 unavoidable damage.', 'danger');
    addLog(state, 'ROUND 3 — the void closes in.', 'round');
  }
  return state;
}
