export const COLS = 10;
export const ROWS = 8;
export const TILE = 62;
export const BOARD_X = 70;
export const BOARD_Y = 50;

export const TERRAIN = {
  '.': { name: 'Ashfield', short: 'Open ground', blocked: false, color: '#172536' },
  c: { name: 'Shard cover', short: '−20% incoming hit', blocked: false, color: '#1b3040' },
  h: { name: 'Sunspike', short: '+15% hit · +1 range', blocked: false, color: '#263349' },
  r: { name: 'Obsidian', short: 'Blocks movement & sight', blocked: true, color: '#101a29' },
  '~': { name: 'Void fire', short: '2 damage on entry', blocked: false, color: '#342039' },
  l: { name: 'Lumen well', short: 'Restore 2 HP on entry', blocked: false, color: '#15363b' },
};

export const MAP = [
  '....h.....',
  '..c..r..c.',
  '.~...h...~',
  '....c.....',
  '.r...~..r.',
  '..h.....c.',
  '...c..r...',
  '.....l....',
];

export function tileAt(x, y) {
  return MAP[y]?.[x] ?? 'r';
}

export const UNIT_TYPES = {
  kael: {
    name: 'KAEL', role: 'AEGIS', glyph: 'K', color: '#62e6ff', hp: 15, move: 3, range: 1,
    damage: 4, accuracy: 90, armor: 1, initiative: 8,
    abilities: [
      { id: 'ram', name: 'SEISMIC RAM', key: 'Q', cost: 1, range: 1, description: '4 damage · shove 1 tile · collision +2' },
      { id: 'aegis', name: 'AEGIS PULSE', key: 'E', cost: 2, range: 2, description: 'Allies in 2 tiles gain 3 shield' },
    ],
  },
  sable: {
    name: 'SABLE', role: 'DEADEYE', glyph: 'S', color: '#ffd166', hp: 10, move: 3, range: 5,
    damage: 4, accuracy: 80, armor: 0, initiative: 12,
    abilities: [
      { id: 'mark', name: 'PAINT TARGET', key: 'Q', cost: 1, range: 5, description: 'Mark: +20% hit & +2 damage from allies' },
      { id: 'overwatch', name: 'OVERWATCH', key: 'E', cost: 2, range: 0, description: 'Reaction shot when a foe moves in range' },
    ],
  },
  oren: {
    name: 'OREN', role: 'ARCWRIGHT', glyph: 'O', color: '#c69cff', hp: 11, move: 3, range: 4,
    damage: 3, accuracy: 85, armor: 0, initiative: 10,
    abilities: [
      { id: 'chain', name: 'ARC CASCADE', key: 'Q', cost: 2, range: 4, description: '4 damage, chains 2 to a nearby second foe' },
      { id: 'warp', name: 'WARP STEP', key: 'E', cost: 1, range: 4, description: 'Teleport up to 4 tiles, ignoring blockers' },
    ],
  },
  ravager: {
    name: 'RAVAGER', role: 'MELEE', glyph: 'R', color: '#ff6b75', hp: 8, move: 3, range: 1,
    damage: 3, accuracy: 80, armor: 0, initiative: 9, abilities: [],
  },
  spitter: {
    name: 'NEEDLER', role: 'RANGED', glyph: 'N', color: '#ff9671', hp: 7, move: 2, range: 4,
    damage: 2, accuracy: 75, armor: 0, initiative: 11, abilities: [],
  },
  husk: {
    name: 'HUSK', role: 'ARMORED', glyph: 'H', color: '#e0588b', hp: 11, move: 2, range: 1,
    damage: 3, accuracy: 85, armor: 1, initiative: 6, abilities: [],
  },
  regent: {
    name: 'GLOAM REGENT', role: 'BOSS', glyph: 'G', color: '#ff4fd8', hp: 22, move: 2, range: 3,
    damage: 4, accuracy: 85, armor: 1, initiative: 7, abilities: [],
  },
};

const hero = (id, type, x, y) => ({ id, type, team: 'hero', x, y });
const foe = (id, type, x, y) => ({ id, type, team: 'enemy', x, y });

export const DEPLOYMENT = [
  hero('kael', 'kael', 1, 6),
  hero('sable', 'sable', 1, 7),
  hero('oren', 'oren', 2, 6),
  foe('regent', 'regent', 8, 1),
  foe('spitter-a', 'spitter', 7, 2),
  foe('spitter-b', 'spitter', 8, 5),
  foe('ravager-a', 'ravager', 6, 1),
  foe('ravager-b', 'ravager', 6, 6),
  foe('husk', 'husk', 8, 7),
];

export const MISSION = {
  title: 'THE ASHEN CAUSEWAY',
  briefing: 'Cross the dead skybridge. Break the Regent before the tenth round extinguishes the last light.',
  objective: 'SLAY THE GLOAM REGENT',
  roundLimit: 10,
};
