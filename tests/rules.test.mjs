import assert from 'node:assert/strict';
import { performEnemyActivation } from '../game/src/ai.js';
import { attackPreview, attackUnit, moveUnit, reachableTiles, useAbility } from '../game/src/rules.js';
import { advanceTurn, createBattle, currentUnit, getUnit } from '../game/src/state.js';

function playing() {
  const state = createBattle();
  state.phase = 'playing';
  return state;
}
function activate(state, id) {
  const unit = getUnit(state, id);
  state.currentId = id;
  state.selectedId = id;
  unit.ap = 2;
  unit.attacked = false;
  return unit;
}

{
  const state = playing();
  const kael = activate(state, 'kael');
  assert.ok(reachableTiles(state, kael).has('1,5'));
  assert.equal(moveUnit(state, kael, 1, 5), true);
  assert.equal(kael.ap, 1);
  assert.deepEqual([kael.x, kael.y], [1, 5]);
}

{
  const state = playing();
  const sable = activate(state, 'sable');
  const target = getUnit(state, 'ravager-a');
  sable.x = 4; sable.y = 4;
  target.x = 6; target.y = 4;
  const base = attackPreview(state, sable, target);
  target.marked = 1;
  const marked = attackPreview(state, sable, target);
  assert.equal(marked.hit, Math.min(100, base.hit + 20));
  assert.equal(marked.damage, base.damage + 2);
  assert.equal(attackUnit(state, sable, target), true);
  assert.equal(sable.attacked, true);
  assert.equal(attackUnit(state, sable, target), false);
}

{
  const state = playing();
  const oren = activate(state, 'oren');
  const boss = getUnit(state, 'regent');
  const second = getUnit(state, 'spitter-a');
  oren.x = 4; oren.y = 3;
  boss.x = 7; boss.y = 3;
  second.x = 8; second.y = 2;
  const bossHp = boss.hp;
  const secondHp = second.hp;
  assert.equal(useAbility(state, oren, 'chain', boss), true);
  assert.ok(boss.hp < bossHp);
  assert.ok(second.hp < secondHp);
  assert.equal(oren.ap, 0);
}

{
  const state = playing();
  const oren = activate(state, 'oren');
  assert.equal(useAbility(state, oren, 'warp', { x: 4, y: 6 }), true);
  assert.equal(oren.ap, 1, 'warp costs exactly one AP');
  assert.deepEqual([oren.x, oren.y], [4, 6]);
}

{
  const state = playing();
  const kael = activate(state, 'kael');
  const ravager = getUnit(state, 'ravager-b');
  kael.x = 5; kael.y = 6;
  ravager.x = 6; ravager.y = 6;
  const hp = ravager.hp;
  assert.equal(useAbility(state, kael, 'ram', ravager), true);
  assert.ok(ravager.hp < hp);
  assert.equal(kael.attacked, true);
}

{
  const state = playing();
  const oren = activate(state, 'oren');
  const boss = getUnit(state, 'regent');
  oren.x = 4; oren.y = 3; boss.x = 7; boss.y = 3; boss.marked = 1;
  assert.equal(useAbility(state, oren, 'chain', boss), true);
  assert.equal(boss.hp, 17, 'mark adds two damage to Arc Cascade after boss armor');
}

{
  const state = playing();
  const kael = activate(state, 'kael');
  getUnit(state, 'oren').shield = 4;
  useAbility(state, kael, 'aegis', null);
  assert.equal(getUnit(state, 'oren').shield, 5);
  assert.equal(state.floats[2].text, '+1 ◈', 'shield popup reports the actual gain');
}

{
  const state = playing();
  const boss = getUnit(state, 'regent');
  boss.hp = 1;
  const sable = activate(state, 'sable');
  sable.x = 7; sable.y = 1;
  sable.accuracy = 100;
  assert.equal(attackUnit(state, sable, boss), true);
  assert.equal(state.phase, 'victory');
}

{
  const state = playing();
  const enemy = activate(state, 'ravager-a');
  const before = enemy.ap;
  performEnemyActivation(state);
  assert.ok(enemy.ap < before || enemy.attacked, 'enemy spends its activation');
}

{
  const state = playing();
  for (let index = 0; index < 10; index++) {
    for (const unit of state.units) if (unit.alive) unit.acted = true;
    advanceTurn(state);
  }
  assert.equal(state.phase, 'defeat', 'round limit ends the map');
}

console.log('EMBERWARD rules: 10 scenarios passed');
