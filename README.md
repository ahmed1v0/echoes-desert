# Echoes of the Desert | أصداء الصحراء

An Arabic-first 3D game set in a fictional valley inspired by southern Jordan. Choose **Desert Survival** to gather water, hunt and cook, raise livestock and build a Bedouin camp. Choose **Creative** for the Wadi Rum missions, Echoes and the hidden passage to Petra.

## Desert Survival

Select **Desert Survival** to start or resume a run. At the trailhead, gather fiber for a waterskin and make a stone hatchet to bring back more wood and stone. Fill your waterskin at a well, then drink from the pack. Water sources show how much they hold and refill after a short wait.

- Use **E** or **Interact** to act on the prompt. Press **Q** or tap **Field kit** to open your pack. **J** opens the journal and **X** toggles quiet movement.
- Make a campfire kit in **Craft**, then place it in **Build**. Light it with wood and cook flatbread with gathered dates, flour, and carried water. Make a woven cover to build a shelter.
- Face open ground, then press **R** to rotate a structure and **E** to place it, or use the on-screen controls. Use a chest to make room in your pack. Rest in shelter when tired, and keep food and water up so stamina recovers faster.
- Visit the caravan traveler at the trailhead in the morning or at the trading post around midday. Barter supplies, buy and sell livestock, and trade for seeds.
- Survival saves automatically in the current browser. Use **Save and return to title** from the pause menu when leaving. The game can recover a previous valid snapshot if the current one is damaged.

[Phase 1 survival foundation](docs/development/SURVIVAL_FOUNDATION.md)

## Creative

Chapter One is playable in Arabic and English. Red cloth and stone markers lead to three optional Echoes, which can be reread or heard in the journal. The camp and ridge Echoes unlock their own mini-games. The lookout ends the chapter and offers free exploration.

The guide's notes hint at a hidden passage off the main route. Interact with it on foot to reach Petra. Use the return passage near the Siq entrance to return to the valley. Follow the Siq to discover the Treasury, then help the surveyor read three marks, align the survey board, and find the pottery replica. **Q** recalls the survey clues. Petra uses a compressed fictional route based on the [Siq](https://www.visitpetra.jo/en/Location/25) and [Treasury](https://visitpetra.jo/en/Location/2). The survey and its replica are original game content.

Choose **Wadi Rum Timed Ride** from the valley pause menu to race the camp horse. Follow the lit gates in order, steer around rocks, and finish within 45 seconds. A finish earns the race ribbon and records your best time in this browser.

Open **Explorer profile** from the title or pause menu to see your level, XP, coins, discoveries, achievements, and unlocked outfits. Rewards come from discoveries and first completions. Replaying a solved survey or improving a race time keeps its original reward.

Choose **Camp Life** from Creative’s valley pause menu to play a morning at the camp. Speak to the campkeeper, find the missing waterskin and provisions chest, and walk with the loose goat to its trough. Feed the goat and return the supplies to finish the morning. **Leave Camp Life** returns you to the point where you started the activity. The game saves the number of mornings completed in this browser.

## Play Echoes of the Desert

[Play on GitHub Pages](https://ahmed1v0.github.io/echoes-desert/). The landing page includes the original Chapter One trailer and launches the game in Arabic or English.

Build this checkout locally with Vite and serve `dist/` over HTTP with Python.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open **http://127.0.0.1:8080** in a browser with WebGL 2. Select **البقاء في الصحراء** or **Desert Survival** to enter the valley. The built game loads its models, textures, and audio locally from the same server.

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
- Press **C** to center the camera behind the character.
- On a touchscreen, use the on-screen arrows to move, drag the scene to look around, and tap **Interact**. Both portrait and landscape support play.
- Open **Settings** to switch languages, adjust sensitivity, choose a sprint mode, or change master, music and effects volume. The current browser saves these choices.
- **E** to speak to the guide or open a nearby Echo. Choose its listen button to hear the memory. Echo audio follows the effects volume and mute settings.
- In Creative, approach the saddled horse beside the camp and press **E** to mount. Ride with **W A S D**, use **Shift** to gallop, and press **E** again to dismount on clear ground.
- **Q** opens the guide’s clues or the Camp Life chores, depending on the mode. **J** opens the Echoes journal. **P** opens the pause menu.
- **F** shows a brief bearing toward the current objective. It updates as you turn.
- **Escape** releases the mouse or closes the active panel. Press a fresh movement or look key when a panel closes, or click to restore mouse look.
- Play **Camp Weave** or **Ridge Cairn** from the journal after finding the matching Echo. Mini-game wins, chapter completion and discovered Echoes are saved in this browser. Restart the chapter from Settings to clear progress and keep preferences.

## Source and assets

- `src/main.js` owns launch, frame updates, the HUD and panels. `controller.js` handles movement, collision, animation and camera. `control-preferences.js` and `profile.js` validate browser saves.
- `src/world.js` loads the GLB models and sets up placement and collision proxies. `environment.js` supplies materials, desert sky, shadows, haze, and instanced scrub. `audio.js` handles the Web Audio soundscape.
- The `src/survival-*.js` modules provide camp placement, wildlife, weather, trade, save validation, presentation and input context for Desert Survival.
- `data/world.json` defines the route, placements and landmark zones. Mission files provide equivalent Arabic and English clues. `data/echoes.json` contains optional discovery locations and both translations.
- `assets/models/` contains the terrain, articulated player and guide, landmarks, tents, rocks, and three cliff LOD meshes. The character GLBs contain idle, walk, and run clips. The character rigs use animated node hierarchies.
- `assets/textures/` contains procedural grain maps for sand, sandstone, and fabric. The game uses mipmapped BC1 textures on compatible graphics hardware and PNG textures elsewhere.
- `assets/audio/` contains original wind, score, sand and stone footsteps, and cues for the guide, landmark discoveries, panels and the lookout. The journal has three original Echo soundscapes.
- `ASSET_RIGHTS.txt` and `public/THIRD_PARTY_NOTICES.txt` document asset provenance and the Three.js license.

Install NumPy, SciPy, trimesh, and Pillow to regenerate the source assets. The generator overwrites its outputs. Keep the terrain height formula in `tools/generate_assets.py` and `src/world.js` in sync when editing the ground.

```sh
python -m pip install numpy scipy trimesh pillow
python tools/generate_assets.py
python tools/generate_audio.py
```

## Verification

`npm test` checks mission and survival rules, placement, livestock, trade and both save formats. Run `npm run build` before `npm run test:browser` and `npm run test:survival`. The browser suites use installed Edge by default. Set `ECHOES_BROWSER` to another Chromium executable. The adventure suite also accepts `ECHOES_BROWSER_ENGINE=firefox` for a Playwright Firefox installation. Set `ECHOES_SURVIVAL_SCREENSHOTS` to keep survival screenshots.

Performance measurements cover integrated and discrete GPUs, startup and retained resources. Independent Jordanian cultural review and first-time external playtesting remain open. [Performance testing](docs/quality/PERFORMANCE_TESTING.md)
