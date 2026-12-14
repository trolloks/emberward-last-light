import { MISSION, TERRAIN, tileAt } from './data.js';
import { inspectTarget } from './rules.js';
import { currentUnit, getUnit, living, unitAt } from './state.js';

const $ = (id) => document.getElementById(id);
const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function compactLog(text) {
  let match = text.match(/^(\w+) hits (\w+(?: \w+)*) for (\d+)/);
  if (match) return `${match[1]} → ${match[2]} · ${match[3]} DMG`;
  match = text.match(/^(\w+) misses (\w+(?: \w+)*)/);
  if (match) return `${match[1]} → ${match[2]} · MISS`;
  match = text.match(/^(\w+) moves to ([A-J]\d+)/);
  if (match) return `${match[1]} → ${match[2]}`;
  match = text.match(/^(\w+(?: \w+)*) is shattered/);
  if (match) return `${match[1]} ✕`;
  match = text.match(/^(\w+)'s activation/);
  if (match) return `${match[1]} · 2 AP`;
  match = text.match(/^SABLE paints (\w+(?: \w+)*)/);
  if (match) return `SABLE ⌖ ${match[1]}`;
  match = text.match(/^(\w+) crosses void fire/);
  if (match) return `${match[1]} ▲ 2 DMG`;
  if (text.startsWith('KAEL projects')) return 'KAEL ◈ +3';
  if (text.startsWith('SABLE acquires')) return 'SABLE ⌖ TARGET';
  if (text.startsWith('OREN channels')) return 'OREN ϟ READY';
  if (text.startsWith('Arc cascade')) return 'OREN ϟ CHAIN';
  match = text.match(/^ROUND (\d+)/);
  if (match) return `ROUND ${match[1]}`;
  if (text.startsWith('BOSS PHASE')) return 'REGENT · PHASE II';
  if (text.startsWith('GLOAM NOVA')) return 'REGENT ϟ NOVA';
  if (text.startsWith('The Regent breaks')) return 'VICTORY';
  return text.length > 34 ? `${text.slice(0, 33)}…` : text;
}

export function renderUI(state) {
  const active = currentUnit(state);
  const selected = getUnit(state, state.selectedId) ?? active;
  const boss = getUnit(state, 'regent');
  $('round-label').textContent = `ROUND ${state.round} / ${MISSION.roundLimit}`;
  $('round-pips').innerHTML = Array.from({ length: MISSION.roundLimit }, (_, index) => `<i class="${index + 1 < state.round ? 'past' : index + 1 === state.round ? 'current' : ''}"></i>`).join('');
  $('boss-hp').textContent = `${boss?.hp ?? 0} / ${boss?.maxHp ?? 22}`;
  $('boss-meter').style.width = `${100 * (boss?.hp ?? 0) / (boss?.maxHp ?? 22)}%`;
  $('phase-label').textContent = state.phase === 'playing' ? active?.team === 'hero' ? `${active.name} · YOUR TURN` : `${active?.name ?? 'ENEMY'} · ENEMY` : state.phase.toUpperCase();

  $('turn-order').innerHTML = state.queue.map((id) => getUnit(state, id)).filter((unit) => unit?.alive).map((unit) => `
    <div class="turn-item ${unit.team} ${unit.id === state.currentId ? 'active' : ''} ${unit.acted ? 'done' : ''}">
      <span class="turn-token" style="color:${unit.color}">${unit.glyph}</span>
      <span class="turn-name">${esc(unit.name)}</span>
      <span class="turn-hp">${unit.hp} HP${unit.acted ? ' ✓' : ''}</span>
    </div>`).join('');

  $('combat-log').innerHTML = state.log.slice(0, 5).map((entry) => `<div class="log-entry ${entry.kind}">${esc(compactLog(entry.text))}</div>`).join('');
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
      index.querySelector('small').textContent = `${ability.cost} AP`;
      index.title = ability.description;
      index.disabled = !heroTurn || active.ap < ability.cost || (ability.id !== 'mark' && ability.id !== 'warp' && ability.id !== 'aegis' && active.attacked);
      index.classList.toggle('selected', state.mode === ability.id);
    }
  }
  const attack = document.querySelector('[data-mode="attack"]');
  attack.disabled = !heroTurn || active.ap < 1 || active.attacked;
  $('attack-detail').textContent = active?.attacked ? 'USED' : `1 AP · ${active?.damage ?? 0} DMG`;
  $('end-turn').disabled = !heroTurn;
}

function renderPreview(state, active) {
  const target = state.hover ? unitAt(state, state.hover.x, state.hover.y) : null;
  const preview = target && active ? inspectTarget(state, active, target) : null;
  const box = $('target-preview');
  if (!preview || target.team === active.team) {
    box.className = 'target-preview empty';
    const text = state.mode === 'move' ? 'CYAN = REACHABLE' : state.mode === 'aegis' || state.mode === 'overwatch' ? 'CLICK BOARD TO CONFIRM' : 'HOVER A HOSTILE';
    box.innerHTML = `<div class="crosshair">⌖</div><h3>${state.mode === 'move' ? 'CHOOSE A TILE' : 'NO TARGET'}</h3><p>${text}</p>`;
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
  $('modal-kicker').textContent = ended ? state.phase === 'victory' ? 'VICTORY' : 'DEFEAT' : 'TURN-BASED TACTICS';
  $('modal-title').innerHTML = state.phase === 'victory' ? 'DAWN BREAKS.' : state.phase === 'defeat' ? 'LIGHT LOST.' : 'BREAK<br>THE REGENT.';
  $('modal-copy').textContent = ended ? state.phase === 'victory' ? 'The Causeway is free.' : 'Rekindle. Retry.' : '3 heroes. 10 rounds. One road to dawn.';
  $('modal-features').classList.toggle('hidden', ended);
  $('modal-stats').classList.toggle('hidden', !ended);
  if (ended) {
    const accuracy = state.shots ? Math.round(100 * state.hits / state.shots) : 0;
    $('modal-stats').innerHTML = [[state.round, 'ROUNDS'], [state.kills, 'KILLS'], [state.damage, 'DAMAGE'], [`${accuracy}%`, 'ACCURACY']].map(([value, label]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join('');
  }
  $('modal-primary').innerHTML = ended ? 'PLAY AGAIN <span>↻</span>' : 'DEPLOY <span>→</span>';
  $('modal-footnote').textContent = ended ? `${state.round} ROUNDS · ${state.kills} KILLS` : 'M / A · Q / E · SPACE';
}

export function showFieldManual() {
  const modal = $('modal');
  modal.dataset.manual = 'true';
  modal.classList.add('visible');
  $('modal-kicker').textContent = 'CONTROLS';
  $('modal-title').innerHTML = '2 AP.<br>MAKE THEM COUNT.';
  $('modal-copy').textContent = 'M move · A attack · Q/E abilities · Space end';
  $('modal-features').innerHTML = '<span>MARK → CASCADE</span><span>RAM → FIRE</span><span>HIGH = +15 HIT</span>';
  $('modal-features').classList.remove('hidden');
  $('modal-stats').classList.add('hidden');
  $('modal-primary').textContent = 'BACK';
  $('modal-footnote').textContent = 'CC0 MODELS · MINT';
}

export function updateTileReadout(state, point) {
  if (!point || point.x < 0) {
    $('tile-readout').textContent = 'Hover a tile to inspect terrain';
    return;
  }
  const tile = TERRAIN[point.terrain ?? tileAt(point.x, point.y)];
  const unit = unitAt(state, point.x, point.y);
  $('tile-readout').textContent = `${String.fromCharCode(65 + point.x)}${point.y + 1} · ${tile.name.toUpperCase()}${unit ? ` · ${unit.name} ${unit.hp}/${unit.maxHp}` : ''}`;
}

export function setAudioLabel(enabled) {
  $('audio-toggle').textContent = enabled ? 'SOUND ON' : 'SOUND OFF';
}
