import * as THREE from '../vendor/three-bundle.min.js';
import { COLS, ROWS } from './data.js';
import { legalTargets, reachableTiles } from './rules.js';
import { currentUnit, tileAt, unitAt } from './state.js';

const MODELS = {
  kael: 'low-poly-knight', sable: 'low-poly-archer', oren: 'low-poly-wizard',
  ravager: 'low-poly-orc', spitter: 'low-poly-skeleton', husk: 'low-poly-golem', regent: 'low-poly-dragon',
};
const TERRAIN_MODELS = {
  c: ['kenney-detail-crystal-large', .95], h: ['stone-pedestal-column', 1.0],
  r: ['kenney-castle-rocks-large', 1.05], '~': ['low-poly-volcano', .78], l: ['stone-altar', .78],
};
const TILE_COLORS = { '.': 0x23384b, c: 0x254557, h: 0x35475f, r: 0x182535, '~': 0x48284b, l: 0x19494b };
let world = null;

function tilePoint(x, y, lift = 0) {
  return new THREE.Vector3(x - (COLS - 1) / 2, tileHeight(x, y) + lift, y - (ROWS - 1) / 2);
}
function tileHeight(x, y) {
  return tileAt(x, y) === 'h' ? .52 : .2;
}
function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: .78, metalness: .08, ...options });
}
function mesh(geometry, surface, parent, x = 0, y = 0, z = 0) {
  const item = new THREE.Mesh(geometry, surface);
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

function createWorld(canvas, state) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08111d);
  scene.fog = new THREE.Fog(0x08111d, 18, 32);
  const camera = new THREE.OrthographicCamera(-9, 9, 7, -7, .1, 80);
  camera.position.set(10.5, 13.5, 11.5);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xbfe7ff, 0x182030, 2.2));
  const sun = new THREE.DirectionalLight(0xffedda, 3.4);
  sun.position.set(-5, 13, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -9; sun.shadow.camera.right = 9; sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -9;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x8d6cff, 2.1);
  rim.position.set(8, 6, -8);
  scene.add(rim);

  mesh(new THREE.BoxGeometry(11, .45, 9), material(0x0c1725), scene, 0, -.34, 0);
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const height = tileHeight(x, y);
    const surface = material(TILE_COLORS[tileAt(x, y)], { emissive: 0x000000, emissiveIntensity: 0 });
    const tile = mesh(new THREE.BoxGeometry(.96, height, .96), surface, scene, x - 4.5, height / 2, y - 3.5);
    tile.userData = { x, y, terrain: tileAt(x, y), baseColor: TILE_COLORS[tileAt(x, y)], surfaces: [] };
    tiles.push(tile);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(tile.geometry), new THREE.LineBasicMaterial({ color: 0x58718a, transparent: true, opacity: .42 }));
    edges.position.copy(tile.position);
    scene.add(edges);
  }
  const gridLabels = createGridLabels();
  scene.add(gridLabels);
  return { renderer, scene, camera, tiles, unitNodes: new Map(), assets: new Map(), mixers: [], effectNodes: new Map(), lastTime: 0, state };
}

function createGridLabels() {
  const group = new THREE.Group();
  for (let x = 0; x < COLS; x++) {
    const label = makeTextSprite(String.fromCharCode(65 + x), '#91a9c1', 48);
    label.scale.set(.42, .42, 1);
    label.position.set(x - 4.5, .22, -4.13);
    group.add(label);
  }
  for (let y = 0; y < ROWS; y++) {
    const label = makeTextSprite(String(y + 1), '#91a9c1', 48);
    label.scale.set(.35, .35, 1);
    label.position.set(-5.13, .22, y - 3.5);
    group.add(label);
  }
  return group;
}

function makeTextSprite(text, color = '#ffffff', fontSize = 42) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 80;
  const ctx = canvas.getContext('2d');
  ctx.font = `800 ${fontSize}px system-ui`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.shadowColor = '#000'; ctx.shadowBlur = 7;
  ctx.fillText(text, 128, 40);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(1.5, .47, 1);
  return sprite;
}

function makeUnitLabel(unit) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 80;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(1.65, .52, 1);
  return { sprite, canvas, texture };
}

function drawUnitLabel(node, unit) {
  const ctx = node.label.canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 80);
  ctx.fillStyle = '#07101bdc'; ctx.fillRect(28, 4, 200, 67);
  ctx.font = '800 21px system-ui'; ctx.textAlign = 'center';
  ctx.fillStyle = unit.color; ctx.fillText(unit.name, 128, 28);
  ctx.fillStyle = '#14202e'; ctx.fillRect(50, 43, 156, 10);
  ctx.fillStyle = unit.hp / unit.maxHp > .35 ? '#6ce4bd' : '#ff6b7c';
  ctx.fillRect(51, 44, 154 * unit.hp / unit.maxHp, 8);
  if (unit.shield) {
    ctx.font = '800 16px system-ui'; ctx.fillStyle = '#62e6ff'; ctx.fillText(`◈${unit.shield}`, 213, 66);
  }
  node.label.texture.needsUpdate = true;
  node.labelKey = `${unit.hp}/${unit.shield}`;
}

function createUnitNode(unit, scene) {
  const group = new THREE.Group();
  scene.add(group);
  const ring = mesh(new THREE.TorusGeometry(.4, .035, 8, 32), new THREE.MeshBasicMaterial({ color: unit.color, transparent: true, opacity: .8 }), group, 0, .04, 0);
  ring.rotation.x = Math.PI / 2;
  ring.castShadow = false;
  const label = makeUnitLabel(unit);
  label.sprite.position.set(0, unit.type === 'regent' ? 2.25 : 1.75, 0);
  group.add(label.sprite);
  const active = mesh(new THREE.TorusGeometry(.53, .028, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffe18a }), group, 0, .055, 0);
  active.rotation.x = Math.PI / 2;
  active.visible = false;
  return { group, ring, active, label, labelKey: '', model: null, mixer: null };
}

function normalizedStaticModel(asset, width, height) {
  const model = asset.scene.clone(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = height === undefined ? Math.min(width / size.x, width / size.z) : Math.min(width / size.x, width / size.z, height / size.y);
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  return model;
}

function attachEnvironment() {
  for (const tile of world.tiles) {
    const { x, y, terrain } = tile.userData;
    const floor = normalizedStaticModel(world.assets.get('floor'), .94);
    floor.position.copy(tilePoint(x, y, .012));
    floor.traverse((child) => {
      if (child.isMesh) {
        child.receiveShadow = true;
        child.material = child.material.clone();
        child.material.color.setHex(0x53657c);
        tile.userData.surfaces.push(child.material);
      }
    });
    world.scene.add(floor);
    if (terrain === '.') continue;
    const [name, height] = TERRAIN_MODELS[terrain];
    const obstacle = normalizedStaticModel(world.assets.get(name), terrain === 'r' ? .95 : .86, height);
    const point = tilePoint(x, y, .015);
    obstacle.position.set(point.x + (terrain === 'r' ? 0 : .17), point.y, point.z + (terrain === 'r' ? 0 : .16));
    obstacle.rotation.y = (x * 1.7 + y * .8) % (Math.PI * 2);
    obstacle.traverse((child) => {
      if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; }
    });
    world.scene.add(obstacle);
  }
}

function attachModels(state) {
  for (const unit of state.units) {
    const node = world.unitNodes.get(unit.id);
    const asset = world.assets.get(unit.type);
    if (!node || !asset || node.model) continue;
    const model = THREE.skeletonClone(asset.scene);
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const desired = unit.type === 'regent' ? 2.15 : 1.5;
    const scale = desired / Math.max(size.x, size.y, size.z);
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    model.rotation.y = unit.team === 'hero' ? Math.PI * .2 : Math.PI * 1.2;
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          child.material = child.material.clone();
          child.material.emissive = new THREE.Color(unit.team === 'hero' ? 0x071c25 : 0x250818);
          child.material.emissiveIntensity = .18;
        }
      }
    });
    node.group.add(model);
    node.model = model;
    const clip = asset.animations.find((item) => /idle/i.test(item.name)) ?? asset.animations[0];
    if (clip) {
      node.mixer = new THREE.AnimationMixer(model);
      node.mixer.clipAction(clip).play();
      world.mixers.push(node.mixer);
    }
  }
  window.__EMBERWARD_READY__ = true;
  window.__EMBERWARD_RENDER_INFO__ = { engine: 'three.js', models: world.assets.size, tiles: world.tiles.length, orthographic: true };
}

async function loadModels(state) {
  const loader = new THREE.GLTFLoader();
  try {
    await Promise.all(Object.entries(MODELS).map(async ([type, name]) => {
      const asset = await loader.loadAsync(new URL(`../models/${name}.glb`, import.meta.url).href);
      world.assets.set(type, { scene: asset.scene, animations: asset.animations });
    }));
    const terrainNames = [...Object.values(TERRAIN_MODELS).map(([name]) => name), 'kenney-mini-dungeon-floor-detail'];
    await Promise.all(terrainNames.map(async (name) => {
      const asset = await loader.loadAsync(new URL(`../models/${name}.glb`, import.meta.url).href);
      world.assets.set(name === 'kenney-mini-dungeon-floor-detail' ? 'floor' : name, { scene: asset.scene, animations: asset.animations });
    }));
    attachEnvironment();
    attachModels(state);
  } catch (error) {
    window.__EMBERWARD_ERROR__ = String(error);
    console.error('Model loading failed', error);
  }
}

function updateUnits(state, time) {
  const seen = new Set();
  for (const unit of state.units) {
    if (!world.unitNodes.has(unit.id)) world.unitNodes.set(unit.id, createUnitNode(unit, world.scene));
    const node = world.unitNodes.get(unit.id);
    seen.add(unit.id);
    node.group.visible = unit.alive;
    if (!unit.alive) continue;
    const point = tilePoint(unit.x, unit.y, .025);
    node.group.position.copy(point);
    if (node.labelKey !== `${unit.hp}/${unit.shield}`) drawUnitLabel(node, unit);
    node.active.visible = state.currentId === unit.id && state.phase === 'playing';
    node.active.rotation.z = time / 900;
    node.active.scale.setScalar(1 + Math.sin(time / 170) * .06);
    node.ring.material.color.set(unit.marked ? 0xffd166 : unit.color);
    node.ring.scale.setScalar(unit.marked ? 1.15 + Math.sin(time / 130) * .08 : 1);
    if (node.mixer) node.mixer.update(.016);
  }
  for (const [id, node] of world.unitNodes) if (!seen.has(id)) { world.scene.remove(node.group); world.unitNodes.delete(id); }
}

function updateTiles(state, time) {
  const active = currentUnit(state);
  const reachable = active?.team === 'hero' && state.mode === 'move' && state.phase === 'playing' ? reachableTiles(state, active) : new Map();
  const targets = new Set(legalTargets(state, active).map((unit) => `${unit.x},${unit.y}`));
  for (const tile of world.tiles) {
    const { x, y, baseColor } = tile.userData;
    tile.material.color.setHex(baseColor);
    tile.material.emissive.setHex(0x000000);
    tile.material.emissiveIntensity = 0;
    if (reachable.has(`${x},${y}`) && !(active.x === x && active.y === y)) {
      tile.material.emissive.setHex(0x29c9e8);
      tile.material.emissiveIntensity = .28;
    }
    if (targets.has(`${x},${y}`)) {
      tile.material.emissive.setHex(state.mode === 'mark' ? 0xffc847 : 0xff385f);
      tile.material.emissiveIntensity = .48 + Math.sin(time / 180) * .12;
    }
    if (state.mode === 'warp' && active && !unitAt(state, x, y) && Math.abs(active.x - x) + Math.abs(active.y - y) <= 4 && tileAt(x, y) !== 'r') {
      tile.material.emissive.setHex(0x9b68ff);
      tile.material.emissiveIntensity = .35;
    }
    if (state.hover?.x === x && state.hover?.y === y) {
      tile.material.emissive.setHex(0xb9edff);
      tile.material.emissiveIntensity = .55;
    }
    for (const surface of tile.userData.surfaces) {
      surface.emissive.copy(tile.material.emissive);
      surface.emissiveIntensity = tile.material.emissiveIntensity;
    }
  }
  updatePath(state, reachable);
}

let pathLine = null;
function updatePath(state, reachable) {
  if (pathLine) { world.scene.remove(pathLine); pathLine.geometry.dispose(); pathLine = null; }
  const path = state.hover ? reachable.get(`${state.hover.x},${state.hover.y}`) : null;
  if (!path || path.length < 2) return;
  const points = path.map((point) => tilePoint(point.x, point.y, .12));
  pathLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0x8bf3ff, linewidth: 3 }));
  world.scene.add(pathLine);
}

function updateEffects(state) {
  for (const effect of state.effects) {
    if (!world.effectNodes.has(effect)) {
      let node;
      if (effect.from && effect.to) {
        const points = [tilePoint(effect.from.x, effect.from.y, 1), tilePoint(effect.to.x, effect.to.y, .8)];
        node = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: effect.color ?? '#8bf3ff', transparent: true }));
      } else {
        node = new THREE.Mesh(new THREE.TorusGeometry(.45, .035, 8, 40), new THREE.MeshBasicMaterial({ color: effect.color ?? '#ff4fd8', transparent: true }));
        node.rotation.x = Math.PI / 2;
        const point = tilePoint(effect.x, effect.y, .2);
        node.position.copy(point);
      }
      world.scene.add(node);
      world.effectNodes.set(effect, node);
    }
    const node = world.effectNodes.get(effect);
    node.material.opacity = Math.max(0, effect.life);
    if (effect.x !== undefined) node.scale.setScalar(1 + (1 - effect.life) * 3);
  }
  for (const float of state.floats) {
    if (!world.effectNodes.has(float)) {
      const node = makeTextSprite(float.text, float.color, 40);
      world.scene.add(node);
      world.effectNodes.set(float, node);
    }
    const node = world.effectNodes.get(float);
    node.position.copy(tilePoint(float.x, float.y, 1.35 + (1 - float.life) * .8));
    node.material.opacity = Math.max(0, float.life);
  }
}

function resize() {
  const canvas = world.renderer.domElement;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const aspect = width / height;
  if (world.viewport?.width === width && world.viewport?.height === height && world.viewport?.aspect === aspect) return;
  world.viewport = { width, height, aspect };
  world.renderer.setSize(width, height, false);
  world.camera.left = -5.35 * aspect;
  world.camera.right = 5.35 * aspect;
  world.camera.top = 5.35;
  world.camera.bottom = -5.35;
  world.camera.updateProjectionMatrix();
}

export function renderBattle(canvas, state, time = 0) {
  if (!world) {
    world = createWorld(canvas, state);
    loadModels(state);
  }
  world.state = state;
  if (world.lastTime && time - world.lastTime < 33) return;
  world.lastTime = time;
  resize();
  updateTiles(state, time);
  updateUnits(state, time);
  updateEffects(state);
  world.renderer.render(world.scene, world.camera);
  for (const [object, node] of world.effectNodes) {
    if (object.life <= .03) { world.scene.remove(node); world.effectNodes.delete(object); }
  }
  state.floats.forEach((float) => { float.life -= .012; });
  state.effects.forEach((effect) => { effect.life -= .025; });
  state.floats = state.floats.filter((float) => float.life > 0);
  state.effects = state.effects.filter((effect) => effect.life > 0);
}

export function tileToScreen(canvas, x, y) {
  if (!world) return null;
  const point = tilePoint(x, y, .1).project(world.camera);
  const rect = canvas.getBoundingClientRect();
  return { x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2 };
}

export function screenToTile(canvas, event) {
  if (!world) return null;
  const rect = canvas.getBoundingClientRect();
  const pointer = new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(pointer, world.camera);
  const hit = raycaster.intersectObjects(world.tiles, false)[0];
  return hit ? { ...hit.object.userData } : null;
}
