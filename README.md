# Echoes of the Desert | أصداء الصحراء

A single-player, Arabic-first 3D adventure through a fictional valley inspired by Wadi Rum, Jordan. Speak to the guide, read the terrain, and find the lookout. You can keep exploring after the mission ends.

The v0.4.0 controls update adds saved mouse sensitivity and sprint settings. Opening clues or settings stops player input, and the camera returns more smoothly to its usual distance after clearing rocks.

The v0.3.0 route update gives the twin pillars, sandstone arch, and split rock distinct silhouettes and adds Arabic feedback after each discovery. The final climb turns toward the valley, and the view opens as you reach the lookout with the normal camera controls.

## Play the release

Extract the release ZIP. Its `dist/` directory contains the production game and all runtime assets. From the extracted folder, you can serve that directory over HTTP with Python.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open **http://127.0.0.1:8080** in a desktop browser with WebGL 2. Select **العب منفردًا** to enter the valley. The built game loads its models, textures, and audio locally from the same server.

## Develop and build

Use Node.js 22 LTS or later.

```sh
npm ci
npm run dev
```

Vite prints the local URL. To run the tests and preview the production build, use a separate terminal.

```sh
npm test
npm run build
npm run preview
```

The production output is in `dist/` and can be hosted by any static HTTP server. Vite's preview is for local verification. Run `python tools/package_release.py` from a clean, committed checkout after building to create the release ZIP and checksum.

## Controls

- **W A S D** to move. Hold **Shift** to sprint by default, or tap **Shift** to toggle sprint in the optional mode.
- Move the **mouse** or use the **arrow keys** to look around. Click the scene or select **استئناف النظر بالفأرة** to capture the mouse.
- Choose **الإعدادات** during play to adjust mouse sensitivity from 50% to 200%, choose a sprint mode, or restore defaults. The current browser saves these choices.
- **E** to speak to the guide when prompted.
- **Q** to reopen or close the Arabic clues after speaking to the guide.
- **Escape** releases the mouse or closes the active panel. Closing settings or clues leaves the cursor free. Press a fresh movement or look key to resume keyboard play, or click to restore mouse look.
- Reload the page to start a new mission with the saved control preferences.

## Source and assets

- `src/main.js` owns launch, frame updates, the Arabic HUD, and panels. `controller.js` handles movement, collision, animation, and camera. `control-preferences.js` validates and saves the control settings.
- `src/world.js` loads the GLB models and sets up placement and collision proxies. `environment.js` supplies materials, desert sky, shadows, haze, and instanced scrub. `audio.js` handles the Web Audio soundscape.
- `data/world.json` defines the terrain route, placement, and landmark trigger zones. `data/mission.json` contains the Arabic mission strings and landmark order.
- `assets/models/` contains the terrain, articulated player and guide, landmarks, tents, rocks, and three cliff LOD meshes. The character GLBs contain idle, walk, and run clips. The character rigs use animated node hierarchies.
- `assets/textures/` contains procedural grain maps for sand, sandstone, and fabric. The game uses mipmapped BC1 textures on compatible graphics hardware and PNG textures elsewhere.
- `assets/audio/` contains original wind, a sparse score, a positional guide cue, sand and stone footsteps, and the discovery chime.
- `ASSET_RIGHTS.txt` and `public/THIRD_PARTY_NOTICES.txt` document asset provenance and the Three.js license.

Install NumPy, SciPy, trimesh, and Pillow to regenerate the source assets. The generator overwrites its outputs. Keep the terrain height formula in `tools/generate_assets.py` and `src/world.js` in sync when editing the ground.

```sh
python -m pip install numpy scipy trimesh pillow
python tools/generate_assets.py
python tools/generate_audio.py
```

## Verification

`npm test` checks that the Arabic mission data matches the level and that the guide, landmark order, lookout, and reset rules hold. `npm run test:browser` uses an installed Edge by default. Set `ECHOES_BROWSER` to the executable path of another Chromium browser. Run the production build first. Set `ECHOES_SCREENSHOTS` to an existing directory to retain screenshots from the checks.

The frame-rate target is 60 FPS at 1080p. The v0.3.0 production configuration averaged 143.8–144.0 FPS in three 5.5-second Edge samples at 1920×1080 on an NVIDIA GeForce RTX 4050 Laptop GPU. The slowest 1% of frames averaged 123.1–132.2 FPS. Independent Jordanian cultural review and first-time Arabic playtesting remain open.
