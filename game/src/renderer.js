import { BOARD_X, BOARD_Y, COLS, ROWS, TERRAIN, TILE, tileAt as mapTile } from './data.js';
import { legalTargets, reachableTiles } from './rules.js';
import { currentUnit, distance, tileAt, unitAt } from './state.js';

const WIDTH = 760;
const HEIGHT = 600;

function center(x, y) {
  return { x: BOARD_X + x * TILE + TILE / 2, y: BOARD_Y + y * TILE + TILE / 2 };
}

function polygon(ctx, points, fill, stroke = null, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function drawTerrain(ctx, x, y, tile, time) {
  const px = BOARD_X + x * TILE;
  const py = BOARD_Y + y * TILE;
  const cx = px + TILE / 2;
  const cy = py + TILE / 2;
  if (tile === 'c') {
    polygon(ctx, [[px + 8, py + 49], [px + 15, py + 27], [px + 23, py + 45], [px + 31, py + 20], [px + 38, py + 49]], '#285269', '#4f8ca3');
    ctx.fillStyle = '#80bed0';
    ctx.font = '8px system-ui';
    ctx.fillText('COVER', px + 8, py + 13);
  } else if (tile === 'h') {
    polygon(ctx, [[px + 10, py + 47], [px + 30, py + 13], [px + 50, py + 47]], '#35435c', '#657a99');
    polygon(ctx, [[px + 30, py + 13], [px + 30, py + 47], [px + 50, py + 47]], '#242f45');
    ctx.strokeStyle = '#91a4c044';
    ctx.beginPath(); ctx.moveTo(px + 16, py + 42); ctx.lineTo(px + 43, py + 42); ctx.stroke();
  } else if (tile === 'r') {
    polygon(ctx, [[px + 7, py + 49], [px + 12, py + 23], [px + 29, py + 7], [px + 51, py + 22], [px + 55, py + 50]], '#0b111d', '#39475c');
    polygon(ctx, [[px + 29, py + 7], [px + 27, py + 43], [px + 51, py + 22]], '#1c2738');
    ctx.strokeStyle = '#61718a55';
    ctx.beginPath(); ctx.moveTo(px + 16, py + 25); ctx.lineTo(px + 26, py + 31); ctx.lineTo(px + 20, py + 45); ctx.stroke();
  } else if (tile === '~') {
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 29);
    glow.addColorStop(0, '#ff4fd844'); glow.addColorStop(1, '#ff4fd800');
    ctx.fillStyle = glow; ctx.fillRect(px, py, TILE, TILE);
    for (let i = 0; i < 3; i++) {
      const fx = px + 19 + i * 12;
      const sway = Math.sin(time / 260 + i * 2) * 3;
      polygon(ctx, [[fx - 6, py + 47], [fx + sway, py + 17 + i * 4], [fx + 6, py + 47]], i === 1 ? '#ff65d7aa' : '#a846c7aa');
    }
  } else if (tile === 'l') {
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 31);
    glow.addColorStop(0, '#65ffda77'); glow.addColorStop(1, '#65ffda00');
    ctx.fillStyle = glow; ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = '#73ffd1'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 13 + Math.sin(time / 400) * 2, 0, Math.PI * 2); ctx.stroke();
    polygon(ctx, [[cx, cy - 15], [cx + 8, cy], [cx, cy + 15], [cx - 8, cy]], '#9affdf');
  } else {
    const seed = (x * 31 + y * 67) % 17;
    ctx.fillStyle = '#7c91a515';
    for (let i = 0; i < 3; i++) ctx.fillRect(px + 9 + ((seed + i * 19) % 43), py + 12 + ((seed * 3 + i * 13) % 39), 2, 2);
  }
}

function drawOverlays(ctx, state, time) {
  const unit = currentUnit(state);
  if (!unit || unit.team !== 'hero' || state.phase !== 'playing') return;
  if (state.mode === 'move') {
    for (const [key, path] of reachableTiles(state, unit)) {
      if (path.length < 2) continue;
      const [x, y] = key.split(',').map(Number);
      ctx.fillStyle = '#37d9f113';
      ctx.fillRect(BOARD_X + x * TILE + 3, BOARD_Y + y * TILE + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = '#47dff044';
      ctx.lineWidth = 1;
      ctx.strokeRect(BOARD_X + x * TILE + 5, BOARD_Y + y * TILE + 5, TILE - 10, TILE - 10);
    }
  } else if (state.mode === 'warp') {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (distance(unit, { x, y }) <= 4 && !unitAt(state, x, y) && tileAt(x, y) !== 'r') {
        ctx.strokeStyle = '#c69cff88';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(BOARD_X + x * TILE + 5, BOARD_Y + y * TILE + 5, TILE - 10, TILE - 10);
      }
    }
    ctx.setLineDash([]);
  } else {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (distance(unit, { x, y }) <= (unit.abilities.find((a) => a.id === state.mode)?.range ?? unit.range + 1)) {
        ctx.strokeStyle = '#ff718022';
        ctx.strokeRect(BOARD_X + x * TILE + 4, BOARD_Y + y * TILE + 4, TILE - 8, TILE - 8);
      }
    }
  }
  const targets = legalTargets(state, unit);
  for (const target of targets) {
    const px = BOARD_X + target.x * TILE;
    const py = BOARD_Y + target.y * TILE;
    ctx.strokeStyle = state.mode === 'mark' ? '#ffd166' : '#ff7180';
    ctx.lineWidth = 2;
    const s = 12;
    const p = 5;
    ctx.beginPath();
    ctx.moveTo(px + p, py + p + s); ctx.lineTo(px + p, py + p); ctx.lineTo(px + p + s, py + p);
    ctx.moveTo(px + TILE - p - s, py + p); ctx.lineTo(px + TILE - p, py + p); ctx.lineTo(px + TILE - p, py + p + s);
    ctx.moveTo(px + p, py + TILE - p - s); ctx.lineTo(px + p, py + TILE - p); ctx.lineTo(px + p + s, py + TILE - p);
    ctx.stroke();
  }
  if (state.hover && state.mode === 'move') {
    const path = reachableTiles(state, unit).get(`${state.hover.x},${state.hover.y}`);
    if (path?.length > 1) {
      ctx.strokeStyle = '#8bf3ff'; ctx.lineWidth = 3; ctx.setLineDash([5, 5]);
      ctx.beginPath();
      path.forEach((point, index) => {
        const c = center(point.x, point.y);
        if (index) ctx.lineTo(c.x, c.y); else ctx.moveTo(c.x, c.y);
      });
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
}

function drawUnit(ctx, unit, state, time) {
  if (!unit.alive) return;
  const { x, y } = center(unit.x, unit.y);
  const active = state.currentId === unit.id && state.phase === 'playing';
  const boss = unit.type === 'regent';
  const radius = boss ? 25 : 20;
  ctx.save();
  ctx.shadowColor = '#000a'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#080d16aa';
  ctx.beginPath(); ctx.ellipse(x, y + 18, radius, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'transparent';
  if (active) {
    ctx.strokeStyle = unit.color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(x, y, radius + 9 + Math.sin(time / 180) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    polygon(ctx, [[x - 5, y - 39], [x + 5, y - 39], [x, y - 33]], unit.color);
  }
  if (boss) {
    const aura = ctx.createRadialGradient(x, y, 6, x, y, 40);
    aura.addColorStop(0, '#ff4fd833'); aura.addColorStop(1, '#ff4fd800');
    ctx.fillStyle = aura; ctx.fillRect(x - 42, y - 42, 84, 84);
  }
  const dark = unit.team === 'hero' ? '#132a3b' : '#35182e';
  ctx.fillStyle = dark;
  ctx.strokeStyle = unit.color;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (unit.type === 'kael') {
    polygon(ctx, [[x, y - 15], [x + 13, y - 9], [x + 10, y + 9], [x, y + 16], [x - 10, y + 9], [x - 13, y - 9]], '#62e6ff33', unit.color, 2);
    ctx.fillStyle = unit.color; ctx.fillRect(x - 2, y - 10, 4, 19);
  } else if (unit.type === 'sable') {
    polygon(ctx, [[x, y - 16], [x + 12, y + 13], [x, y + 8], [x - 12, y + 13]], '#ffd1662c', unit.color, 2);
    ctx.beginPath(); ctx.arc(x + 2, y - 1, 10, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 2, y - 11); ctx.lineTo(x + 2, y + 10); ctx.stroke();
  } else if (unit.type === 'oren') {
    polygon(ctx, [[x, y - 16], [x + 11, y], [x, y + 16], [x - 11, y]], '#c69cff33', unit.color, 2);
    ctx.beginPath(); ctx.moveTo(x + 12, y - 15); ctx.lineTo(x + 7, y + 15); ctx.stroke();
    ctx.fillStyle = unit.color; ctx.beginPath(); ctx.arc(x + 12, y - 15, 3, 0, Math.PI * 2); ctx.fill();
  } else if (unit.type === 'spitter') {
    polygon(ctx, [[x - 15, y + 11], [x - 7, y - 12], [x, y - 5], [x + 9, y - 16], [x + 14, y + 12]], '#ff967144', unit.color, 2);
    ctx.fillStyle = unit.color; ctx.fillRect(x - 1, y - 5, 16, 4);
  } else if (unit.type === 'regent') {
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4 + time / 5000;
      polygon(ctx, [[x + Math.cos(angle) * 15, y + Math.sin(angle) * 15], [x + Math.cos(angle - .12) * 31, y + Math.sin(angle - .12) * 31], [x + Math.cos(angle + .12) * 31, y + Math.sin(angle + .12) * 31]], unit.color);
    }
    polygon(ctx, [[x, y - 16], [x + 13, y - 4], [x + 8, y + 15], [x - 8, y + 15], [x - 13, y - 4]], '#5c1a55', unit.color, 2);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y - 2, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    const points = [];
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const r = i % 2 ? 12 : 20;
      points.push([x + Math.cos(angle) * r, y + Math.sin(angle) * r]);
    }
    polygon(ctx, points, '#ff6b752c', unit.color, 2);
    ctx.fillStyle = unit.color; ctx.beginPath(); ctx.arc(x - 5, y - 2, 2, 0, Math.PI * 2); ctx.arc(x + 5, y - 2, 2, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = '#07101bdd'; ctx.fillRect(x - 23, y - 32, 46, 6);
  ctx.fillStyle = unit.hp / unit.maxHp > .5 ? '#61e6ae' : unit.hp / unit.maxHp > .25 ? '#ffd166' : '#ff6577';
  ctx.fillRect(x - 22, y - 31, 44 * (unit.hp / unit.maxHp), 4);
  if (unit.shield > 0) {
    ctx.fillStyle = '#6deaff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(`◈${unit.shield}`, x + 20, y - 24);
  }
  if (unit.marked > 0) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, radius + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText('MARKED', x, y + 38);
  }
  if (unit.overwatch) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText('WATCHING', x, y + 38);
  }
  ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'center';
  ctx.fillStyle = '#e9f3ff'; ctx.fillText(unit.name, x, y + 31);
  ctx.restore();
}

function drawEffects(ctx, state) {
  for (const effect of state.effects) {
    ctx.globalAlpha = Math.max(0, effect.life);
    if (effect.from && effect.to) {
      const from = center(effect.from.x, effect.from.y);
      const to = center(effect.to.x, effect.to.y);
      ctx.strokeStyle = effect.color ?? '#8bf3ff';
      ctx.lineWidth = effect.type === 'chain' ? 4 : 2;
      ctx.setLineDash(effect.type === 'chain' ? [3, 5] : []);
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
      ctx.setLineDash([]);
    } else if (effect.x !== undefined) {
      const c = center(effect.x, effect.y);
      ctx.strokeStyle = effect.color ?? '#ff4fd8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(c.x, c.y, (1 - effect.life) * 90 + 10, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  for (const float of state.floats) {
    const c = center(float.x, float.y);
    ctx.globalAlpha = Math.max(0, float.life);
    ctx.fillStyle = float.color;
    ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 5;
    ctx.fillText(float.text, c.x, c.y - 36 - (1 - float.life) * 35);
  }
  ctx.shadowColor = 'transparent'; ctx.globalAlpha = 1;
}

export function renderBattle(canvas, state, time = 0) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== WIDTH * dpr || canvas.height !== HEIGHT * dpr) {
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  bg.addColorStop(0, '#0a1320'); bg.addColorStop(1, '#080c16');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = '#8da5bd'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
  for (let x = 0; x < COLS; x++) ctx.fillText(String.fromCharCode(65 + x), BOARD_X + x * TILE + TILE / 2, BOARD_Y - 15);
  ctx.textAlign = 'right';
  for (let y = 0; y < ROWS; y++) ctx.fillText(String(y + 1), BOARD_X - 14, BOARD_Y + y * TILE + TILE / 2 + 3);

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const tile = mapTile(x, y);
    const px = BOARD_X + x * TILE;
    const py = BOARD_Y + y * TILE;
    ctx.fillStyle = TERRAIN[tile].color;
    ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
    const sheen = ctx.createLinearGradient(px, py, px + TILE, py + TILE);
    sheen.addColorStop(0, (x + y) % 2 ? '#ffffff08' : '#ffffff04'); sheen.addColorStop(1, '#00000018');
    ctx.fillStyle = sheen; ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
    ctx.strokeStyle = '#52708a42'; ctx.lineWidth = 1; ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
    drawTerrain(ctx, x, y, tile, time);
  }
  drawOverlays(ctx, state, time);
  if (state.hover && state.hover.x >= 0) {
    ctx.strokeStyle = '#e4f6ff'; ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X + state.hover.x * TILE + 2, BOARD_Y + state.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  for (const unit of state.units) drawUnit(ctx, unit, state, time);
  drawEffects(ctx, state);

  ctx.textAlign = 'left'; ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = '#6f849c';
  ctx.fillText('ASHEN CAUSEWAY // GRID 10×8 // ALL TERRAIN LIVE', BOARD_X, HEIGHT - 17);
  state.floats.forEach((float) => { float.life -= .012; });
  state.effects.forEach((effect) => { effect.life -= .025; });
  state.floats = state.floats.filter((float) => float.life > 0);
  state.effects = state.effects.filter((effect) => effect.life > 0);
}
