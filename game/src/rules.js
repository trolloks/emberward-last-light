import { COLS, ROWS, UNIT_TYPES } from './data.js';
import { addFloat, addLog, checkOutcome, currentUnit, distance, getUnit, living, random, tileAt, unitAt } from './state.js';

const key = (x, y) => `${x},${y}`;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function effectiveRange(unit) {
  return unit.range + (tileAt(unit.x, unit.y) === 'h' && unit.range > 1 ? 1 : 0);
}

export function reachableTiles(state, unit, maxDistance = unit.move) {
  const found = new Map([[key(unit.x, unit.y), [{ x: unit.x, y: unit.y }]]]);
  const queue = [{ x: unit.x, y: unit.y }];
  while (queue.length) {
    const point = queue.shift();
    const path = found.get(key(point.x, point.y));
    if (path.length > maxDistance) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = point.x + dx;
      const y = point.y + dy;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS || tileAt(x, y) === 'r') continue;
      if (unitAt(state, x, y) || found.has(key(x, y))) continue;
      found.set(key(x, y), [...path, { x, y }]);
      queue.push({ x, y });
    }
  }
  return found;
}

export function lineOfSight(state, attacker, target) {
  let x0 = attacker.x;
  let y0 = attacker.y;
  const dx = Math.abs(target.x - x0);
  const dy = Math.abs(target.y - y0);
  const sx = x0 < target.x ? 1 : -1;
  const sy = y0 < target.y ? 1 : -1;
  let error = dx - dy;
  while (!(x0 === target.x && y0 === target.y)) {
    const twice = 2 * error;
    if (twice > -dy) { error -= dy; x0 += sx; }
    if (twice < dx) { error += dx; y0 += sy; }
    if (x0 === target.x && y0 === target.y) break;
    if (tileAt(x0, y0) === 'r') return false;
  }
  return true;
}

export function canTarget(state, attacker, target, range = effectiveRange(attacker)) {
  return Boolean(target?.alive && target.team !== attacker.team &&
    distance(attacker, target) <= range && lineOfSight(state, attacker, target));
}

export function attackPreview(state, attacker, target) {
  if (!canTarget(state, attacker, target)) return null;
  const high = tileAt(attacker.x, attacker.y) === 'h';
  const cover = tileAt(target.x, target.y) === 'c';
  const hit = clamp(attacker.accuracy + (high ? 15 : 0) - (cover ? 20 : 0) + (target.marked ? 20 : 0), 20, 100);
  const raw = attacker.damage + (target.marked ? 2 : 0);
  const damage = Math.max(1, raw - target.armor);
  return { hit, damage, high, cover, marked: Boolean(target.marked), shield: target.shield };
}

export function moveUnit(state, unit, x, y, options = {}) {
  if (state.busy || state.phase !== 'playing' || unit.ap < 1 || unit.id !== state.currentId) return false;
  const path = options.warp ? [{ x: unit.x, y: unit.y }, { x, y }] : reachableTiles(state, unit).get(key(x, y));
  if (!path || path.length < 2 || unitAt(state, x, y) || tileAt(x, y) === 'r') return false;
  if (options.warp && distance(unit, { x, y }) > 4) return false;
  const from = { x: unit.x, y: unit.y };
  unit.x = x;
  unit.y = y;
  unit.ap -= 1;
  state.effects.push({ type: options.warp ? 'warp' : 'move', from, to: { x, y }, life: 1 });
  addLog(state, `${unit.name} ${options.warp ? 'warps' : 'moves'} to ${String.fromCharCode(65 + x)}${y + 1}.`, 'move');
  applyTerrain(state, unit);
  if (unit.team === 'enemy') triggerOverwatch(state, unit);
  checkOutcome(state);
  return true;
}

function applyTerrain(state, unit) {
  const tile = tileAt(unit.x, unit.y);
  if (tile === '~') {
    dealDamage(state, { name: 'VOID FIRE', team: 'terrain' }, unit, 2, true);
    addLog(state, `${unit.name} crosses void fire: 2 unavoidable damage.`, 'danger');
  } else if (tile === 'l' && unit.hp < unit.maxHp) {
    const healed = Math.min(2, unit.maxHp - unit.hp);
    unit.hp += healed;
    addFloat(state, unit, `+${healed} HP`, '#73ffd1');
    addLog(state, `${unit.name} drinks from a lumen well: +${healed} HP.`, 'good');
  }
}

export function attackUnit(state, attacker, target, options = {}) {
  if (!options.free && (state.busy || state.phase !== 'playing' || attacker.ap < 1 || attacker.attacked || attacker.id !== state.currentId)) return false;
  const preview = attackPreview(state, attacker, target);
  if (!preview) return false;
  if (!options.free) {
    attacker.ap -= 1;
    attacker.attacked = true;
  }
  state.shots += attacker.team === 'hero' ? 1 : 0;
  state.effects.push({ type: 'shot', from: { x: attacker.x, y: attacker.y }, to: { x: target.x, y: target.y }, color: attacker.color, life: 1 });
  const roll = Math.floor(random(state) * 100) + 1;
  if (roll <= preview.hit) {
    state.hits += attacker.team === 'hero' ? 1 : 0;
    dealDamage(state, attacker, target, preview.damage);
    addLog(state, `${attacker.name} hits ${target.name} for ${preview.damage} · roll ${roll}/${preview.hit}.`, attacker.team === 'hero' ? 'good' : 'danger');
  } else {
    addFloat(state, target, 'MISS', '#b7c5d8');
    const reason = preview.cover ? 'shard cover spoiled the shot' : preview.high ? 'even high ground could not steady it' : 'the shot scattered into ash';
    addLog(state, `${attacker.name} misses ${target.name} · roll ${roll}/${preview.hit}: ${reason}.`, 'miss');
  }
  checkOutcome(state);
  return true;
}

export function dealDamage(state, attacker, target, amount, unavoidable = false) {
  const absorbed = unavoidable ? 0 : Math.min(target.shield, amount);
  target.shield -= absorbed;
  const dealt = Math.max(0, amount - absorbed);
  target.hp = Math.max(0, target.hp - dealt);
  if (attacker.team === 'hero') state.damage += dealt;
  addFloat(state, target, absorbed ? `−${dealt}  ◈${absorbed}` : `−${dealt}`, dealt ? '#ff7b88' : '#73e6ff');
  if (target.hp === 0 && target.alive) {
    target.alive = false;
    target.ap = 0;
    if (attacker.team === 'hero') state.kills += 1;
    addLog(state, `${target.name} is shattered.`, target.team === 'enemy' ? 'good' : 'danger');
  }
  if (target.id === 'regent' && target.alive && target.hp <= 11 && !target.reinforced) {
    target.reinforced = true;
    summonHonorGuard(state);
  }
}

function summonHonorGuard(state) {
  const spawns = [
    { id: 'honor-a', type: 'ravager', team: 'enemy', x: 9, y: 3 },
    { id: 'honor-b', type: 'spitter', team: 'enemy', x: 7, y: 0 },
  ];
  for (const spawn of spawns) {
    if (unitAt(state, spawn.x, spawn.y)) continue;
    const type = UNIT_TYPES[spawn.type];
    const unit = { ...spawn, ...type, maxHp: type.hp, hp: type.hp, alive: true, ap: 0, attacked: false, acted: true, shield: 0, marked: 0, overwatch: false };
    state.units.push(unit);
    state.queue.push(unit.id);
  }
  addLog(state, 'BOSS PHASE II — the Regent tears open a void gate! Honor guard arrives.', 'boss');
  state.effects.push({ type: 'nova', x: 8, y: 1, life: 1 });
}

export function useAbility(state, unit, abilityId, target) {
  const ability = unit.abilities.find((item) => item.id === abilityId);
  if (!ability || state.busy || state.phase !== 'playing' || unit.id !== state.currentId || unit.ap < ability.cost) return false;
  if (abilityId === 'aegis') {
    for (const ally of living(state, 'hero').filter((item) => distance(unit, item) <= 2)) {
      const gained = Math.min(3, 5 - ally.shield);
      ally.shield += gained;
      addFloat(state, ally, `+${gained} ◈`, '#62e6ff');
    }
    addLog(state, 'KAEL projects an aegis: nearby allies gain 3 shield.', 'good');
  } else if (abilityId === 'overwatch') {
    unit.overwatch = true;
    addLog(state, 'SABLE holds a lethal sightline. Overwatch armed.', 'turn');
  } else if (abilityId === 'ram') {
    if (!canTarget(state, unit, target, 1)) return false;
    dealDamage(state, unit, target, Math.max(1, 4 - target.armor));
    const dx = Math.sign(target.x - unit.x);
    const dy = Math.sign(target.y - unit.y);
    const nx = target.x + dx;
    const ny = target.y + dy;
    if (target.alive && nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && tileAt(nx, ny) !== 'r' && !unitAt(state, nx, ny)) {
      target.x = nx;
      target.y = ny;
      applyTerrain(state, target);
      addLog(state, `Seismic ram shoves ${target.name} into ${String.fromCharCode(65 + nx)}${ny + 1}.`, 'good');
    } else if (target.alive) {
      dealDamage(state, unit, target, 2);
      addLog(state, `${target.name} collides with the barricade: +2 damage.`, 'good');
    }
    unit.attacked = true;
  } else if (abilityId === 'mark') {
    if (!canTarget(state, unit, target, 5)) return false;
    target.marked = 2;
    addFloat(state, target, 'MARKED', '#ffd166');
    addLog(state, `SABLE paints ${target.name}: +20% hit and +2 damage through next round.`, 'turn');
  } else if (abilityId === 'chain') {
    if (!canTarget(state, unit, target, 4)) return false;
    dealDamage(state, unit, target, Math.max(1, 4 + (target.marked ? 2 : 0) - target.armor));
    const second = living(state, 'enemy').filter((foe) => foe.id !== target.id && distance(target, foe) <= 2)
      .sort((a, b) => distance(target, a) - distance(target, b))[0];
    if (second) {
      dealDamage(state, unit, second, Math.max(1, 2 - second.armor));
      state.effects.push({ type: 'chain', from: { x: target.x, y: target.y }, to: { x: second.x, y: second.y }, color: '#c69cff', life: 1 });
      addLog(state, `Arc cascade chains from ${target.name} to ${second.name} for 2.`, 'good');
    }
    unit.attacked = true;
  } else if (abilityId === 'warp') {
    const moved = moveUnit(state, unit, target.x, target.y, { warp: true });
    if (!moved) return false;
    state.effects.push({ type: 'ability', x: unit.x, y: unit.y, color: unit.color, life: 1 });
    return true;
  } else return false;
  unit.ap -= ability.cost;
  state.effects.push({ type: 'ability', x: unit.x, y: unit.y, color: unit.color, life: 1 });
  checkOutcome(state);
  return true;
}

function triggerOverwatch(state, enemy) {
  for (const hero of living(state, 'hero').filter((unit) => unit.overwatch)) {
    if (canTarget(state, hero, enemy)) {
      hero.overwatch = false;
      addLog(state, `OVERWATCH — SABLE catches ${enemy.name} crossing her sightline!`, 'turn');
      attackUnit(state, hero, enemy, { free: true, reaction: true });
      if (!enemy.alive) break;
    }
  }
}

export function legalTargets(state, unit = currentUnit(state)) {
  if (!unit) return [];
  if (state.mode === 'attack') return living(state, unit.team === 'hero' ? 'enemy' : 'hero').filter((target) => canTarget(state, unit, target));
  const ability = unit.abilities.find((item) => item.id === state.mode);
  if (!ability) return [];
  if (ability.id === 'warp') return [];
  return living(state, unit.team === 'hero' ? 'enemy' : 'hero').filter((target) => canTarget(state, unit, target, ability.range));
}

export function inspectTarget(state, unit, target) {
  if (!unit || !target) return null;
  if (state.mode === 'attack') return attackPreview(state, unit, target);
  if (state.mode === 'chain') return { hit: 100, damage: Math.max(1, 4 + (target.marked ? 2 : 0) - target.armor), chain: 2, marked: Boolean(target.marked) };
  if (state.mode === 'ram') return { hit: 100, damage: Math.max(1, 4 - target.armor), push: true };
  if (state.mode === 'mark') return { hit: 100, damage: 0, mark: true };
  return null;
}

export function getCombatUnit(state, id) {
  return getUnit(state, id);
}
