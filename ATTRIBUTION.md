# Asset sources and licenses

## 3D characters — CC0 1.0 Universal

The seven GLB files in `game/models/` were downloaded from Mint's free low-poly fantasy RPG character collection on 2026-12-14. The collection states: “Every model in this library is dedicated to the public domain under CC0 1.0 Universal,” including commercial use, modification, and redistribution, with no attribution or account required.

- Collection and license evidence: https://mint.gg/free-3d-models/collection/fantasy-rpg-characters/low-poly
- CC0 legal text: https://creativecommons.org/publicdomain/zero/1.0/
- `low-poly-knight.glb`: https://mint.gg/free-3d-models/download/low-poly-knight
- `low-poly-archer.glb`: https://mint.gg/free-3d-models/download/low-poly-archer
- `low-poly-wizard.glb`: https://mint.gg/free-3d-models/download/low-poly-wizard
- `low-poly-orc.glb`: https://mint.gg/free-3d-models/download/low-poly-orc
- `low-poly-skeleton.glb`: https://mint.gg/free-3d-models/download/low-poly-skeleton
- `low-poly-golem.glb`: https://mint.gg/free-3d-models/download/low-poly-golem
- `low-poly-dragon.glb`: https://mint.gg/free-3d-models/download/low-poly-dragon

The original GLBs are unmodified. The game normalizes their display scale, centers them over tiles, applies team lighting, and plays included idle animations. Their SHA-256 hashes are recorded in `evidence/model-sha256-v2.txt`.

## Three.js — MIT

`game/vendor/three-bundle.min.js` contains Three.js 0.182.0, its GLTFLoader, and SkeletonUtils, bundled and minified locally with esbuild 0.27.2. The package license is preserved in `game/vendor/THREE-LICENSE.txt`.

- Source: https://www.npmjs.com/package/three/v/0.182.0
- Repository: https://github.com/mrdoob/three.js/tree/r182
- License: https://github.com/mrdoob/three.js/blob/r182/LICENSE

## Original work

The EMBERWARD name, setting, tactical rules, interface, terrain meshes, visual effects, and procedural Web Audio sounds were created for this entry. No commercial game assets, levels, names, music, or characters are used.
