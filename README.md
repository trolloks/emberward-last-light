# EMBERWARD: Last Light

[![Make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Current rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/trolloks/emberward-last-light/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/trolloks/emberward-last-light/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

An original, complete, offline turn-based tactics game for desktop Chrome. Three Emberward specialists cross the Ashen Causeway to break the Gloam Regent before round ten.

## Play

```sh
node serve.ts
```

Open **http://127.0.0.1:8080**. No install, build step, external assets, or network service is needed. `game/index.html` and every module are static files under `game/`.

- **Mouse:** choose an action, hover a tile or hostile for a live forecast, then click to confirm.
- **M / A:** movement / standard attack.
- **Q / E:** the active specialist's two abilities; press a targetless ability's key twice to confirm.
- **Space:** end activation. **1 / 2 / 3:** inspect Kael, Sable, or Oren. **Esc:** return to movement.

## Tactical system

Each combatant activates once per round in initiative order; heroes receive 2 AP. Movement uses pathfinding, ranged attacks use line of sight, and seeded rolls make the reported hit forecast meaningful. Shard cover reduces incoming hit chance, Sunspikes improve range and accuracy, void fire hurts units that enter, and lumen wells heal.

- **Kael, Aegis:** Seismic Ram shoves enemies into hazards or deals collision damage; Aegis Pulse shields the squad.
- **Sable, Deadeye:** Paint Target creates a team-wide hit/damage combo; Overwatch punishes enemy movement.
- **Oren, Arcwright:** Arc Cascade chains damage to a second hostile; Warp Step repositions through blockers.

The Regent summons an honor guard at half vitality and uses Gloam Nova when heroes cluster. Victory is the Regent's defeat; the squad falling or round ten expiring ends the operation. Art, interface, names, and procedural Web Audio sounds were created for this project.

## Verify

```sh
node tests/rules.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The three JPEGs in `screenshots/` are unedited Chrome renders of this repository's game at 1280×800. `main.ts` uses only Node's standard library and the unchanged kit-provided `vendor/makefun-game.ts` to copy the game and captures and build `dossier.json`.

## License

MIT. See [LICENSE](LICENSE).
