import { DEPLOYMENT, MAP, MISSION, UNIT_TYPES } from './data.js';

export function unitAt(state, x, y) {
  return state.units.find((unit) => unit.alive && unit.x === x && unit.y === y);
}

export function getUnit(state, id) {
  return state.units.find((unit) => unit.id === id);
}

export function currentUnit(state) {
  return getUnit(state, state.currentId);
}

export function tileAt(x, y) {
  return MAP[y]?.[x] ?? 'r';
}

export function distance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function living(state, team) {
  return state.units.filter((unit) => unit.alive && (!team || unit.team === team));
}

export function createBattle() {
  const units = DEPLOYMENT.map((spawn) => {
    const type = UNIT_TYPES[spawn.type];
    return {
      ...spawn, ...type, maxHp: type.hp, hp: type.hp, alive: true, ap: 0,
      attacked: false, acted: false, shield: 0, marked: 0, overwatch: false,
      reinforced: false,
    };
  });
  const queue = [...units].sort((a, b) => b.initiative - a.initiative).map((unit) => unit.id);
  const state = {
    units, queue, currentId: queue[0], round: 1, phase: 'briefing',
    selectedId: queue[0], mode: 'move', hover: null, busy: false,
    log: [], floats: [], effects: [], rngSeed: 0xdecafbad,
    kills: 0, shots: 0, hits: 0, damage: 0, startedAt: Date.now(),
    mission: MISSION, winner: null,
  };
  beginActivation(state, currentUnit(state));
  addLog(state, 'The last light flickers. Your squad is ready.', 'system');
  return state;
}

export function beginActivation(state, unit) {
  if (!unit) return;
  unit.ap = 2;
  unit.attacked = false;
  state.currentId = unit.id;
  state.selectedId = unit.id;
  state.mode = 'move';
  if (unit.team === 'hero') addLog(state, `${unit.name}'s activation — 2 AP ready.`, 'turn');
}

export function advanceTurn(state) {
  const active = currentUnit(state);
  if (active) {
    active.ap = 0;
    active.acted = true;
    active.overwatch = active.overwatch && active.team === 'hero';
  }
  let next = state.queue.map((id) => getUnit(state, id)).find((unit) => unit?.alive && !unit.acted);
  if (!next) {
    state.round += 1;
    if (state.round > MISSION.roundLimit) {
      finishBattle(state, 'defeat', 'The tenth round ends. The last light is lost.');
      return;
    }
    for (const unit of living(state)) {
      unit.acted = false;
      if (unit.marked > 0) unit.marked -= 1;
      unit.shield = Math.max(0, unit.shield - 1);
    }
    addLog(state, `ROUND ${state.round} — the void closes in.`, 'round');
    next = state.queue.map((id) => getUnit(state, id)).find((unit) => unit?.alive);
  }
  if (next) beginActivation(state, next);
}

export function addLog(state, text, kind = 'info') {
  state.log.unshift({ text, kind, round: state.round });
  state.log.length = Math.min(state.log.length, 18);
}

export function addFloat(state, unit, text, color = '#ffffff') {
  state.floats.push({ x: unit.x, y: unit.y, text, color, life: 1 });
}

export function random(state) {
  state.rngSeed |= 0;
  state.rngSeed = (state.rngSeed + 0x6d2b79f5) | 0;
  let value = state.rngSeed;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

export function checkOutcome(state) {
  const boss = getUnit(state, 'regent');
  if (!boss?.alive) {
    finishBattle(state, 'victory', 'The Regent breaks. Dawn returns to the Causeway.');
    return true;
  }
  if (living(state, 'hero').length === 0) {
    finishBattle(state, 'defeat', 'Every ember is extinguished. The Causeway remains in shadow.');
    return true;
  }
  return false;
}

export function finishBattle(state, phase, message) {
  if (state.phase === 'victory' || state.phase === 'defeat') return;
  state.phase = phase;
  state.winner = phase === 'victory' ? 'EMBERWARD' : 'GLOAM';
  state.busy = false;
  addLog(state, message, phase);
}
