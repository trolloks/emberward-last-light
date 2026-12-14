import { playSound, toggleAudio } from './audio.js';
import { performEnemyActivation } from './ai.js';
import { createDemoBattle } from './demo.js';
import { setupInput } from './input.js';
import { renderBattle } from './renderer.js';
import { attackUnit, moveUnit, useAbility } from './rules.js';
import { advanceTurn, createBattle, currentUnit, getUnit, unitAt } from './state.js';
import { renderUI, setAudioLabel, showFieldManual, updateTileReadout } from './ui.js';

const canvas = document.getElementById('battlefield');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = shot ? createDemoBattle(shot) : createBattle();
let autoEndScheduled = false;

function refresh() {
  renderUI(state);
  updateTileReadout(state, state.hover);
}

function setMode(mode) {
  const unit = currentUnit(state);
  if (!unit || unit.team !== 'hero' || state.busy || state.phase !== 'playing') return;
  if ((mode === 'aegis' || mode === 'overwatch') && state.mode === mode) {
    performAbility(mode, null);
    return;
  }
  state.mode = mode;
  state.selectedId = unit.id;
  refresh();
}

function afterAction(kind) {
  playSound(kind);
  refresh();
  if (state.phase === 'victory' || state.phase === 'defeat') {
    playSound(state.phase);
    return;
  }
  const unit = currentUnit(state);
  if (unit?.team === 'hero' && unit.ap <= 0 && !autoEndScheduled) {
    autoEndScheduled = true;
    setTimeout(() => {
      autoEndScheduled = false;
      if (state.phase === 'playing' && currentUnit(state)?.id === unit.id && unit.ap <= 0) endActivation();
    }, 450);
  }
}

function performAbility(mode, target) {
  const unit = currentUnit(state);
  if (useAbility(state, unit, mode, target)) afterAction('ability');
  else refresh();
}

function handleTile(point) {
  if (state.busy || state.phase !== 'playing') return;
  const active = currentUnit(state);
  if (!active || active.team !== 'hero') return;
  const target = unitAt(state, point.x, point.y);
  if (state.mode === 'move') {
    if (target) {
      state.selectedId = target.id;
      refresh();
    } else if (moveUnit(state, active, point.x, point.y)) afterAction('move');
  } else if (state.mode === 'warp') {
    if (!target && moveUnit(state, active, point.x, point.y, { warp: true })) afterAction('ability');
  } else if (state.mode === 'aegis' || state.mode === 'overwatch') {
    performAbility(state.mode, null);
  } else if (state.mode === 'attack') {
    if (target && target.team === 'enemy') {
      if (attackUnit(state, active, target)) afterAction('attack');
    } else if (target) {
      state.selectedId = target.id;
      refresh();
    }
  } else if (target) performAbility(state.mode, target);
}

function endActivation() {
  if (state.busy || state.phase !== 'playing') return;
  state.hover = null;
  advanceTurn(state);
  playSound('turn');
  refresh();
  maybeRunEnemy();
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function maybeRunEnemy() {
  const unit = currentUnit(state);
  if (!unit || unit.team !== 'enemy' || state.phase !== 'playing' || shot) return;
  state.busy = true;
  refresh();
  await pause(450);
  state.busy = false;
  performEnemyActivation(state);
  state.busy = true;
  refresh();
  await pause(500);
  state.busy = false;
  if (state.phase === 'victory' || state.phase === 'defeat') {
    playSound(state.phase);
    refresh();
    return;
  }
  advanceTurn(state);
  refresh();
  maybeRunEnemy();
}

function deploy() {
  state = createBattle();
  state.phase = 'playing';
  document.getElementById('modal').dataset.manual = 'false';
  refresh();
  maybeRunEnemy();
}

setupInput(canvas, {
  onHover(point) {
    state.hover = point;
    updateTileReadout(state, point);
    renderUI(state);
  },
  onTile: handleTile,
  onKey(key) {
    if (document.getElementById('modal').classList.contains('visible')) {
      if (key === 'enter' || key === ' ') document.getElementById('modal-primary').click();
      return;
    }
    if (key === 'm') setMode('move');
    if (key === 'a') setMode('attack');
    if (key === 'q' || key === 'e') {
      const ability = currentUnit(state)?.abilities[key === 'q' ? 0 : 1];
      if (ability) setMode(ability.id);
    }
    if (key === ' ') endActivation();
    if (key === 'escape') setMode('move');
    if (['1', '2', '3'].includes(key)) {
      const id = ['kael', 'sable', 'oren'][Number(key) - 1];
      if (getUnit(state, id)?.alive) {
        state.selectedId = id;
        refresh();
      }
    }
  },
});

document.querySelectorAll('.action').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
document.getElementById('end-turn').addEventListener('click', endActivation);
document.getElementById('modal-primary').addEventListener('click', () => {
  if (document.getElementById('modal').dataset.manual === 'true') {
    document.getElementById('modal').dataset.manual = 'false';
    refresh();
  } else deploy();
});
document.getElementById('help-button').addEventListener('click', showFieldManual);
document.getElementById('audio-toggle').addEventListener('click', () => setAudioLabel(toggleAudio()));

function frame(time) {
  renderBattle(canvas, state, time);
  // Leave a task-queue gap even when software WebGL makes a frame expensive.
  setTimeout(() => requestAnimationFrame(frame), 40);
}

window.__EMBERWARD__ = {
  get state() { return state; },
  deploy,
  endActivation,
  setMode,
};
refresh();
requestAnimationFrame(frame);
