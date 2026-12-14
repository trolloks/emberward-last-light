# EMBERWARD: Last Light

[![Competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/trolloks/emberward-last-light/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/trolloks/emberward-last-light/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

Original offline squad tactics in an isometric Three.js battlefield. Three heroes, individual initiative, 2 AP per activation, terrain, combo abilities, a staged boss, and a ten-round limit.

## Play

```sh
node serve.ts
```

Open **http://127.0.0.1:8080** in desktop Chrome. No install, build, account, or external network request is needed.

**Mouse** selects and confirms. **M** move · **A** attack · **Q/E** abilities · **Space** end · **Esc** cancel.

## Tactics

- **Kael:** shove into hazards; shield allies.
- **Sable:** mark for team combos; shoot on overwatch.
- **Oren:** chain lightning; warp through blockers.
- Cover lowers hit chance. High ground improves aim and range. Fire damages. Lumen heals.

Kill the Gloam Regent to win. Lose the squad or exceed round ten and the operation ends.

## Verify

```sh
node tests/rules.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The three 1280×800 JPEGs are unedited Chrome renders. `main.ts` uses Node standard library and the unchanged `vendor/makefun-game.ts` to write the static game, screenshots, and deterministic dossier.

## Assets

Seven CC0 character models and three CC0 terrain models from Mint; three CC0 Kenney floor/obstacle models; Three.js 0.182.0 under MIT. Exact download URLs, licenses, and modifications are in [ATTRIBUTION.md](ATTRIBUTION.md). Terrain arrangement, effects, UI, names, rules, and procedural audio are original.

MIT — see [LICENSE](LICENSE).
