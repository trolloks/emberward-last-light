# Focused implementation research

## Applied

- **Three.js r182 official docs — OrthographicCamera**  
  https://threejs.org/docs/pages/OrthographicCamera.html  
  High trust: official, version-matched API. Used a fixed orthographic frustum for equal-size tactical tiles.

- **Three.js r182 official docs — GLTFLoader**  
  https://threejs.org/docs/pages/GLTFLoader.html  
  High trust. Used `loadAsync` for local GLBs. Chose uncompressed/engine-tier assets, avoiding decoder downloads and network dependencies.

- **Three.js r182 official docs — Raycaster**  
  https://threejs.org/docs/pages/Raycaster.html  
  High trust. Used NDC pointer coordinates and camera raycasts for reliable isometric tile input.

- **Official interactive orthographic example**  
  https://github.com/mrdoob/three.js/blob/dev/examples/webgl_interactive_cubes_ortho.html  
  High trust. Validated aspect-aware framing and emissive hover feedback. No source copied.

- **Three.js performance/playability references**  
  https://threejs.org/manual/pages/game.html and https://github.com/0xDarkMatter/claude-mods/blob/main/skills/threejs-ops/SKILL.md  
  Official manual plus third-party skill. Applied pinned dependencies, `SkeletonUtils.clone`, reduced shadow resolution, and measured frame pacing. The third-party skill was reviewed, not installed: its CDN decoder setup conflicts with this offline build.

## Rejected / not needed

- https://github.com/internet-development/skill-create-tactics-threejs-sprite — sprite pipeline; does not fit the requested real 3D models. Not installed.
- https://github.com/chongdashu/threejs-tactics-game — useful feature checklist, but the full source is paid/unavailable. No code or assets used.
- https://github.com/0xheycat/isometric-game-skills — broad 2D/Canvas toolkit; unnecessary for this Three.js renderer. Not installed.

## Asset research

Mint and Kenney/CC0 sources were selected for characters, floor tiles, and obstacles. Exact downloads, licenses, and modifications are in `ATTRIBUTION.md`; hashes are in `evidence/model-sha256-v4.txt`.

## Measured application

Chrome exposed timer starvation under software WebGL. Viewport resizing is now cached, rendering leaves a task-queue gap, shadows use 1024px maps, and two repeated obstacle assets were replaced by 436/150-triangle CC0 models. The real input/AI playtest passes after these changes.
