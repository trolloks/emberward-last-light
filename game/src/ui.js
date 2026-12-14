import { MISSION, TERRAIN, tileAt } from './data.js';
import { inspectTarget } from './rules.js';
import { currentUnit, getUnit, living, unitAt } from './state.js';

const $ = (id) => document.getElementById(id);
const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export function renderUI(state) {
  const active = currentUnit(state);
  const selected = getUnit(state, state.selectedId) ?? active;
  const boss = getUnit(state, 'regent');
  $('round-label').textContent = `ROUND ${state.round} / ${MISSION.roundLimit}`;
  $('round-pips').innerHTML = Array.from({ length: MISSION.roundLimit }, (_, index) => `<i class="${index + 1 < state.round ? 'past' : index + 1 === state.round ? 'current' : ''}"></i>`).join('');
  $('boss-hp').textContent = `${boss?.hp ?? 0} / ${boss?.maxHp ?? 22}`;
  $('boss-meter').style.width = `${100 * (boss?.hp ?? 0) / (boss?.maxHp ?? 22)}%`;
  $('phase-label').textContent = state.phase === 'playing' ? active?.team === 'hero' ? `${active.name} // YOUR ACTIVATION` : `${active?.name ?? 'ENEMY'} // HOSTILE ACTIVATION` : state.phase.toUpperCase();

  $('turn-order').innerHTML = state.queue.map((id) => getUnit(state, id)).filter((unit) => unit?.alive).map((unit) => `
    <div class="turn-item ${unit.team} ${unit.id === state.currentId ? 'active' : ''} ${unit.acted ? 'done' : ''}">
      <span class="turn-token" style="color:${unit.color}">${unit.glyph}</span>
      <span class="turn-name">${esc(unit.name)}<span class="turn-role">${esc(unit.role)} · INIT ${unit.initiative}</span></span>
      <span class="turn-hp">${unit.hp} HP${unit.acted ? ' · DONE' : ''}</span>
    </div>`).join('');

  $('combat-log').innerHTML = state.log.slice(0, 8).map((entry) => `<div class="log-entry ${entry.kind}">${esc(entry.text)}</div>`).join('');
  if (selected) renderUnitCard(state, selected, active);
  renderActions(state, active);
  renderPreview(state, active);
  renderModal(state);
}

function renderUnitCard(state, unit, active) {
  $('unit-glyph').textContent = unit.glyph;
  $('unit-glyph').style.color = unit.color;
  $('unit-glyph').style.borderColor = unit.color;
  $('unit-name').textContent = unit.name;
  $('unit-role').textContent = unit.role;
  $('ap-badge').textContent = `${unit.ap} AP`;
  $('unit-hp').textContent = `${unit.hp} / ${unit.maxHp}${unit.shield ? `  ◈${unit.shield}` : ''}`;
  $('unit-meter').style.width = `${100 * unit.hp / unit.maxHp}%`;
  $('stat-move').textContent = unit.move;
  $('stat-range').textContent = unit.range;
  $('stat-damage').textContent = unit.damage;
  $('stat-hit').textContent = `${unit.accuracy}%`;
  const statuses = [];
  if (unit.armor) statuses.push(`ARMOR ${unit.armor}`);
  if (unit.shield) statuses.push(`SHIELD ${unit.shield}`);
  if (unit.marked) statuses.push('MARKED');
  if (unit.overwatch) statuses.push('OVERWATCH');
  if (unit.id !== active?.id) statuses.push('INSPECTING');
  $('status-list').innerHTML = statuses.map((status) => `<span class="status-chip">${status}</span>`).join('');
}

function renderActions(state, active) {
  const heroTurn = state.phase === 'playing' && active?.team === 'hero' && !state.busy;
  document.querySelectorAll('.action').forEach((button) => {
    button.classList.toggle('selected', button.dataset.mode === state.mode);
    button.disabled = !heroTurn || active.ap < 1;
  });
  const [one, two] = active?.abilities ?? [];
  for (const [index, ability] of [[$('ability-one'), one], [$('ability-two'), two]]) {
    index.style.display = ability ? '' : 'none';
    if (ability) {
      index.dataset.mode = ability.id;
      index.querySelector('kbd').textContent = ability.key;
      index.querySelector('strong').textContent = ability.name;
      index.querySelector('small').textContent = `${ability.cost} AP · ${ability.description}`;
      index.title = ability.description;
      index.disabled = !heroTurn || active.ap < ability.cost || (ability.id !== 'mark' && ability.id !== 'warp' && ability.id !== 'aegis' && active.attacked);
      index.classList.toggle('selected', state.mode === ability.id);
    }
  }
  const attack = document.querySelector('[data-mode="attack"]');
  attack.disabled = !heroTurn || active.ap < 1 || active.attacked;
  $('attack-detail').textContent = active?.attacked ? 'Already attacked' : `1 AP · ${active?.damage ?? 0} base damage`;
  $('end-turn').disabled = !heroTurn;
}

function renderPreview(state, active) {
  const target = state.hover ? unitAt(state, state.hover.x, state.hover.y) : null;
  const preview = target && active ? inspectTarget(state, active, target) : null;
  const box = $('target-preview');
  if (!preview || target.team === active.team) {
    box.className = 'target-preview empty';
    const text = state.mode === 'move' ? 'Cyan tiles are reachable. Hover one to preview the path; click to spend 1 AP.' : state.mode === 'aegis' || state.mode === 'overwatch' ? 'This ability needs no target. Click the battlefield or press its key again to confirm.' : 'Hover a highlighted hostile to inspect hit chance, damage, cover and combos.';
    box.innerHTML = `<div class="crosshair">⌖</div><h3>${state.mode === 'move' ? 'CHOOSE A DESTINATION' : 'NO TARGET ACQUIRED'}</h3><p>${text}</p>`;
    return;
  }
  box.className = 'target-preview locked';
  const tags = [preview.high ? 'HIGH GROUND +15' : '', preview.cover ? 'TARGET IN COVER −20' : '', preview.marked ? 'MARK COMBO +20 / +2 DMG' : '', preview.shield ? `SHIELD ${preview.shield}` : '', preview.chain ? 'CHAINS 2 DAMAGE' : '', preview.push ? 'PUSH + COLLISION' : '', preview.mark ? 'MARK FOR 2 ROUNDS' : ''].filter(Boolean);
  box.innerHTML = `<div class="crosshair">⌖</div><h3>${esc(target.name)} · ${target.hp}/${target.maxHp} HP</h3>
    <div class="forecast-hit">${preview.hit}<small>% HIT</small></div>
    <div class="forecast-damage">${preview.damage ? `${preview.damage} FORECAST DAMAGE` : 'SETUP · NO DIRECT DAMAGE'}</div>
    <div class="forecast-tags">${tags.map((tag) => `<span>${tag}</span>`).join('')}</div>`;
}

function renderModal(state) {
  const modal = $('modal');
  if (!['briefing', 'victory', 'defeat'].includes(state.phase)) {
    if (modal.dataset.manual !== 'true') modal.classList.remove('visible');
    return;
  }
  modal.dataset.manual = 'false';
  modal.classList.add('visible');
  const ended = state.phase !== 'briefing';
  $('modal-kicker').textContent = ended ? state.phase === 'victory' ? 'OPERATION COMPLETE · THE CAUSEWAY IS FREE' : 'OPERATION FAILED · THE LIGHT IS LOST' : 'AN ORIGINAL TURN-BASED TACTICS GAME';
  $('modal-title').innerHTML = state.phase === 'victory' ? 'DAWN BREAKS.<br>THE EMBER ENDURES.' : state.phase === 'defeat' ? 'THE VOID PREVAILS.<br>REKINDLE THE SQUAD.' : 'THE LAST LIGHT<br>IS YOURS TO CARRY.';
  $('modal-copy').textContent = ended ? state.log[0]?.text ?? '' : 'The Gloam Regent holds the only road to dawn. Command Kael, Sable and Oren across a battlefield where every tile changes the odds.';
  $('modal-features').classList.toggle('hidden', ended);
  $('modal-stats').classList.toggle('hidden', !ended);
  if (ended) {
    const accuracy = state.shots ? Math.round(100 * state.hits / state.shots) : 0;
    $('modal-stats').innerHTML = [[state.round, 'ROUNDS'], [state.kills, 'HOSTILES SHATTERED'], [state.damage, 'DAMAGE DEALT'], [`${accuracy}%`, 'SHOT ACCURACY']].map(([value, label]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join('');
  }
  $('modal-primary').innerHTML = ended ? 'PLAY THE OPERATION AGAIN <span>↻</span>' : 'DEPLOY THE EMBERWARD <span>→</span>';
  $('modal-footnote').textContent = ended ? 'Victory: slay the Regent · Defeat: squad fallen or round 10 expired' : 'Mouse + keyboard · fully offline · procedural sound & art';
}

export function showFieldManual() {
  const modal = $('modal');
  modal.dataset.manual = 'true';
  modal.classList.add('visible');
  $('modal-kicker').textContent = 'EMBERWARD FIELD MANUAL';
  $('modal-title').innerHTML = 'POSITION. COMBINE.<br>BREAK THE GLOAM.';
  $('modal-copy').textContent = 'Each hero has 2 AP. Move for 1 AP, attack once, or combine abilities. Paint a target with Sable, then hit it with Oren’s cascade. Kael can shove foes into void fire. Cover and high ground change every forecast.';
  $('modal-features').innerHTML = '<span>M / A: MOVE & ATTACK</span><span>Q / E: SPECIALIST ABILITIES</span><span>SPACE: END ACTIVATION</span>';
  $('modal-features').classList.remove('hidden');
  $('modal-stats').classList.add('hidden');
  $('modal-primary').textContent = 'RETURN TO THE BATTLE';
  $('modal-footnote').textContent = 'Click a unit to inspect it. Only the active hero can act. Enemy activations resolve automatically.';
}

export function updateTileReadout(state, point) {
  if (!point || point.x < 0) {
    $('tile-readout').textContent = 'Hover a tile to inspect terrain';
    return;
  }
  const tile = TERRAIN[point.terrain ?? tileAt(point.x, point.y)];
  const unit = unitAt(state, point.x, point.y);
  $('tile-readout').textContent = `${String.fromCharCode(65 + point.x)}${point.y + 1} // ${tile.name.toUpperCase()} · ${tile.short}${unit ? ` // ${unit.name} ${unit.hp}/${unit.maxHp} HP` : ''}`;
}

export function setAudioLabel(enabled) {
  $('audio-toggle').textContent = enabled ? 'SOUND ON' : 'SOUND OFF';
}
