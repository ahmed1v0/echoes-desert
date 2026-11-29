# Echoes of the Desert | أصداء الصحراء
A small original, stylized Wadi Rum-inspired desktop browser prototype and reusable asset kit. All coordinates are fictional, not real hiking directions. No external model, texture, sound recording or photograph is included.

## Quick start
Install Node.js 20+ (22 recommended), extract this folder, and run:

```sh
npm install
npm run dev
```
Open the localhost URL printed by Vite. Click **العب منفردًا**. If mouse capture is unavailable after asynchronous loading, click the scene or **استئناف النظر بالفأرة**. Arrow keys also turn the camera. Walk toward the nearby guide, press E, then read the clues. Q toggles the clues; you can walk with WASD and turn using arrows while clues are visible. Shift runs. Escape releases the mouse. Refresh resets the mission. No waypoint arrows, map or pins are rendered in game.

`npm test` checks the pure mission state machine without dependencies. `npm run build` creates `dist/`; serve that folder via HTTP, not file://. Three.js and Vite must be installed from npm; they are not included. The source package is not a standalone executable.

## Asset catalog
All GLB models are original procedural low-poly meshes, Y-up, meters, base origin at ground level. Character front is +Z. Characters have articulated transform hierarchies, not skinned meshes. Both include Idle, Walk and Run animation clips; only the guide's Idle is used. Terrain includes a smooth ramp to an 8 m plateau. Model materials are embedded flat PBR colors. PNG swatches are optional references for further material development, not applied in the prototype and not supplied with UV mappings or normal maps. Audio is an original synthesized wind loop, mono 22.05 kHz PCM, 8 seconds, no voice acting.

| File | Use |
| --- | --- |
| bedouin_player.glb | Player with light clothing, headscarf and agal |
| bedouin_guide.glb | Guide with darker clothing and staff |
| terrain.glb | 180 x 147 m terrain mesh |
| twin_pillars.glb | Landmark 1, uneven standing stones |
| sandstone_arch.glb | Landmark 2, walk-through arch |
| split_boulder.glb | Landmark 3, pair of fractured rocks |
| lookout_cairn.glb | Fictional lookout marker |
| cliff_1/2/3.glb | Reusable cliff variations |
| boulder.glb | Scatter prop |
| trail_tent.glb | Trailhead shelter |
| sand.png / sandstone.png / woven_cloth.png | 256 px procedural color swatches |
| desert_wind.wav | Ambient loop |

The GLBs can be imported into Blender and Three.js GLTFLoader. Use `data/world.json` for scene placement and simple circle collider proxies; use `data/mission.json` for Arabic strings. The terrain formula is duplicated in the generator and game, so change both when editing the terrain. Procedural regeneration: `pip install numpy trimesh pillow` then `python tools/generate_assets.py`. The generator overwrites the model, swatch and audio files. `tools/mission.test.js` includes the mission regression test.

## Status and limitations
- Verified GLB header/length, decoded meshes with trimesh, checked animated target nodes, and ran mission state-machine tests and JavaScript syntax checks.
- npm dependencies were unavailable in the local cache; no browser render, performance benchmark, end-to-end walk-through, or native-speaker/cultural review has been performed. Run the manual checks in PLAN.md before describing this as a finished playable release.
- Geometry is deliberately basic and stylized; there is no motion capture, skinning, photogrammetry, true terrain physics, baked texture set or precise geological survey. Collision is approximate (height function and circles). Camera obstruction avoidance is conservative and not a full 3D physics solution. Initial mouse capture may need a second click. Audio autoplay may be restricted by the browser.
- The story, route and characters are fictional. Wadi Rum context: https://whc.unesco.org/en/list/1377/ . Three.js implementation reference: https://threejs.org/manual/pages/game.html . UNESCO images and text are not redistributed.
