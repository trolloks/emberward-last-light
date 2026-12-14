import { attackUnit, canTarget, dealDamage, effectiveRange, moveUnit, reachableTiles } from './rules.js';
import { addLog, currentUnit, distance, living, checkOutcome } from './state.js';

export function performEnemyActivation(state) {
  const enemy = currentUnit(state);
  if (!enemy?.alive || enemy.team !== 'enemy' || state.phase !== 'playing') return;
  const heroes = living(state, 'hero');
  if (!heroes.length) return;
  const target = heroes.sort((a, b) => (distance(enemy, a) + a.hp * 0.08) - (distance(enemy, b) + b.hp * 0.08))[0];

  if (enemy.id === 'regent' && state.round % 3 === 0) {
    const victims = heroes.filter((hero) => distance(enemy, hero) <= 3);
    if (victims.length >= 2) {
      enemy.ap -= 2;
      enemy.attacked = true;
      addLog(state, 'GLOAM NOVA — the Regent detonates the surrounding light!', 'boss');
      state.effects.push({ type: 'nova', x: enemy.x, y: enemy.y, life: 1 });
      for (const hero of victims) dealDamage(state, enemy, hero, 2);
      checkOutcome(state);
      return;
    }
  }

  if (!canTarget(state, enemy, target)) {
    const paths = reachableTiles(state, enemy);
    const choices = [...paths.entries()].filter(([, path]) => path.length > 1);
    choices.sort(([, pathA], [, pathB]) => {
      const endA = pathA[pathA.length - 1];
      const endB = pathB[pathB.length - 1];
      const scoreA = distance(endA, target) - (canTarget(state, { ...enemy, ...endA }, target) ? 5 : 0);
      const scoreB = distance(endB, target) - (canTarget(state, { ...enemy, ...endB }, target) ? 5 : 0);
      return scoreA - scoreB || pathA.length - pathB.length;
    });
    const destination = choices[0]?.[1]?.at(-1);
    if (destination) moveUnit(state, enemy, destination.x, destination.y);
  }

  const refreshedTarget = living(state, 'hero').sort((a, b) => distance(enemy, a) - distance(enemy, b))[0];
  if (state.phase === 'playing' && enemy.alive && enemy.ap > 0 && !enemy.attacked && refreshedTarget &&
      distance(enemy, refreshedTarget) <= effectiveRange(enemy)) {
    attackUnit(state, enemy, refreshedTarget);
  }
}
