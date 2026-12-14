# Asset sources and licenses

## 3D characters and terrain — CC0 1.0 Universal

The ten Mint GLB files in `game/models/` were downloaded from its free character and environment collections on 2026-12-14. Each collection states: “Every model in this library is dedicated to the public domain under CC0 1.0 Universal,” including commercial use, modification, and redistribution, with no attribution or account required.

- Collection and license evidence: https://mint.gg/free-3d-models/collection/fantasy-rpg-characters/low-poly
- CC0 legal text: https://creativecommons.org/publicdomain/zero/1.0/
- `low-poly-knight.glb`: https://mint.gg/free-3d-models/download/low-poly-knight
- `low-poly-archer.glb`: https://mint.gg/free-3d-models/download/low-poly-archer
- `low-poly-wizard.glb`: https://mint.gg/free-3d-models/download/low-poly-wizard
- `low-poly-orc.glb`: https://mint.gg/free-3d-models/download/low-poly-orc
- `low-poly-skeleton.glb`: https://mint.gg/free-3d-models/download/low-poly-skeleton
- `low-poly-golem.glb`: https://mint.gg/free-3d-models/download/low-poly-golem
- `low-poly-dragon.glb`: https://mint.gg/free-3d-models/download/low-poly-dragon
- `stone-pedestal-column.glb`: https://mint.gg/free-3d-models/download/stone-pedestal-column
- `low-poly-volcano.glb`: https://mint.gg/free-3d-models/download/low-poly-volcano
- `stone-altar.glb`: https://mint.gg/free-3d-models/download/stone-altar

Environment license evidence: https://mint.gg/free-3d-models/collection/rocks-cliffs-crystals/low-poly and https://mint.gg/free-3d-models/collection/rocks-crystals-and-gems/low-poly

The original Mint GLBs are unmodified. The game normalizes their display scale, centers them over tiles, applies team lighting and material tints, and plays included idle animations.

## Floor tiles and obstacles — Kenney CC0 1.0 Universal

The three Kenney GLBs come from the CodePawl engine-tier mirror. Its metadata names Kenney as author and CC0-1.0 as license; the engine tier preserves the original geometry and needs no decoder.

- `kenney-mini-dungeon-floor-detail.glb`: **Mini Dungeon / floor-detail**, https://kenney.nl/assets/mini-dungeon
- `kenney-detail-crystal-large.glb`: **Tower Defense Kit / detail crystal large** (436 triangles), https://kenney.nl/assets/tower-defense-kit
- `kenney-castle-rocks-large.glb`: **Castle Kit / rocks large** (150 triangles), https://kenney.nl/assets/castle-kit

- Original pack: https://kenney.nl/assets/mini-dungeon
- Floor GLB: https://huggingface.co/datasets/codepawl/kenney-glb/resolve/main/engine/mini-dungeon__floor-detail/mini-dungeon__floor-detail.glb
- Crystal GLB: https://huggingface.co/datasets/codepawl/kenney-glb/resolve/main/engine/tower-defense-kit__detail-crystal-large/tower-defense-kit__detail-crystal-large.glb
- Rocks GLB: https://huggingface.co/datasets/codepawl/kenney-glb/resolve/main/engine/castle-kit__rocks-large/castle-kit__rocks-large.glb
- Mirror license and format documentation: https://huggingface.co/datasets/codepawl/kenney-glb/raw/main/README.md
- CC0 legal text: https://creativecommons.org/publicdomain/zero/1.0/

The GLBs are unmodified; the game clones and scales them and applies material tints. SHA-256 hashes for all thirteen models are recorded in `evidence/model-sha256-v4.txt`.

## Three.js — MIT

`game/vendor/three-bundle.min.js` contains Three.js 0.182.0, its GLTFLoader, and SkeletonUtils, bundled and minified locally with esbuild 0.27.2. The package license is preserved in `game/vendor/THREE-LICENSE.txt`.

- Source: https://www.npmjs.com/package/three/v/0.182.0
- Repository: https://github.com/mrdoob/three.js/tree/r182
- License: https://github.com/mrdoob/three.js/blob/r182/LICENSE

## Original work

The EMBERWARD name, setting, tactical rules, interface, terrain arrangement, visual effects, and procedural Web Audio sounds were created for this entry. No commercial game assets, levels, names, music, or characters are used.
