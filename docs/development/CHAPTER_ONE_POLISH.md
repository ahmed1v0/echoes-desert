# Chapter One polish audit and roadmap

## Phase 1 · Audit

The current game is a short Arabic-first third-person walk through a fictional valley inspired by Wadi Rum. The player talks to the guide, reads the rock formations, discovers three landmarks in order, and reaches the lookout on foot. Red cloth marks three optional Echoes. Exploration continues after the ending, and the same browser retains preferences, completed chapters and discovered Echoes. The planned work keeps those commitments. [Vision](../product/VISION.md) · [Game design](../product/GAME_DESIGN_DOCUMENT.md) · [Visual direction](../design/VISUAL_DIRECTION.md)

The clean `d208510` checkout uses Three.js 0.170, Vite 6.4, WebGL2, ES modules, GLB and Web Audio. `main.js` coordinates startup, input, overlays, state and the frame. `world.js` loads GLBs, shares model geometry, derives collision circles from the world data, and disposes a scene. `environment.js` supplies image-based grain, procedural sky, PCF shadows, and instanced ground detail. `controller.js` owns the damped movement, camera ray and GLB action fades. Mission order is independent of localized text. The application is shipped as static files and the repository holds the original asset generators. [Runtime systems](../architecture/GAME_SYSTEMS.md) · [Asset register](../architecture/ASSET_REGISTER.md)

Five unit tests, `npm run build`, and the complete `npm run test:browser` route passed before changes. Edge 158 covered both texture paths, restart and saved settings, delayed pointer unlock, all world edges, rock collision, out-of-order landmarks, the lookout, and free exploration. The Arabic interface was captured at 1366×768 and 1920×1080 and English at 1024×640. The baseline bundle was 171.81 kB gzip. Existing isolated measurements on one laptop give 105.1–135.6 average FPS on Intel UHD at 1366×768 and 144 FPS on an RTX 4050 Laptop GPU at 1920×1080. The 1% lows and methodology are recorded for comparison. [Performance baseline](../quality/PERFORMANCE_TESTING.md)

### Priorities from the inspection

1. **Landmark readability and navigation.** The arch and pillars have distinct geometry. Similar banding, hues, and background pillars compete with those forms, especially when a player looks obliquely across the valley. The HUD names the next landmark and the notes describe it, so a player who has lost their bearing gets little additional help. Keep observation as the core activity and give the player a directional hint they can request.
2. **Locomotion and interactions.** Motion is damped and the current camera already retracts at rocks. Collision resolves X before Z even when Z is the dominant component. That can bias sliding near a corner. Walk and run animations clip between fixed rates and their cadence is independent of actual speed. The guide turns toward the player and otherwise idles. Preserve the proven camera, movement keys, sensitivity and sprint modes while improving how they react near obstacles and at different speeds.
3. **Interface hierarchy.** The main menu shows real scenery and the modal keyboard behavior is tested. In the captured guide scene, objective text, four equally styled commands and the persistent key strip all compete for attention. Settings actions can scroll below the fold at 1366×768. Keep the existing modal contract and move supporting commands out of the primary reading path.
4. **Acoustic identity.** The game has licensed-in-project procedural wind, score, footfalls and cues, along with a working mix and mute. Footfall material is chosen from world height. Discovery and the ending reuse one short sound and opening a panel attenuates all cues. Match the footsteps to actual route surfaces and give important events distinct sounds at consistent levels.
5. **Depth and finish.** The landform and skin tones need stronger differentiation from close rock to distant silhouettes. The character silhouettes still read as segmented shapes at close range. Add authored shape and material detail compatible with the existing animated nodes. Keep broad quiet views and place small detail at decisions, guide interaction, and the outlook.

## Creative direction

Use amber light on exposed sandstone, cooler lavender-blue shade, soft dusty distance, and subdued linen and stone colors. Preserve rust-red fabric as the cue for optional memories. Let strata vary by place and fade into the distance. Keep the guide’s silhouette recognizable against the camp and use the natural bend and shadows to disclose the final view as the player walks. The interface should read like a small field guide with one objective and a separate space for deliberate review. New art and sound are developed from the repository’s generators and shaders under the existing project asset terms. [Captured v0.5.0 view](https://github.com/ahmed1v0/echoes-desert/blob/6b0c0e1188fb753b3f206868381f259c48428256/site/media/valley.jpg) · [Project asset terms](../../ASSET_RIGHTS.txt)

## Implementation gates

### Phase 2 · Art direction

**Implemented.** Revised sun and sky, distinct distant rock, textured sandstone and sand, stable instanced material coordinates, and two regenerated character models. The updated character files add about 15 kB combined. Reviewed the launch, arch, split rock, bend and crest and ran both production texture paths.

- **Objective and changes.** Give the foreground and background different lighting, reduce repetitive rock bands, introduce more even atmospheric depth, and improve materials and character details. Correct instanced coordinates in world-space materials.
- **Files and systems.** `src/environment.js`, `src/world.js`, `src/main.js`, `tools/generate_assets.py` and generated character GLBs.
- **Exit check.** Compare camp, arch, ridge and lookout at the same poses. Both texture paths start in production, silhouettes remain readable, and the original character animation channels play.

### Phase 3 · Gameplay

**Implemented.** Tap `F` for a six-and-a-half second bearing relative to the camera. The target updates with mission progress and the reading follows camera turns. Movement brakes sooner and prioritizes the dominant axis when sliding near obstacles. Six unit tests, the production build, and the complete Edge route passed.

- **Objective and changes.** Add a voluntary bearing toward the current task. Keep observation and ordered discoveries intact. Make acceleration and collision sliding respond to the intended movement without adjusting the key layout.
- **Files and systems.** `src/controller.js`, `src/mission.js`, `src/main.js`, `src/language.js`, `index.html` and gameplay tests.
- **Exit check.** The bearing helps at the camp, on the route, and at the crest. It does not move the camera or advance the mission. Test slide behavior, camera recovery, both sprint modes and the existing checkpoint ordering.

### Phase 4 · UI and UX

**Implemented.** Live-world launch with an actual preparation status, a route card with progress segments, distinct secondary commands and less persistent help once the guide has been reached. The guide and settings have scrollable content and persistent actions. Reviewed Arabic and English captures, including the compact guide view, and verified keyboard access, reduced motion and the complete route.

- **Objective and changes.** Give Play and the objective distinct hierarchy, make progress legible at a glance, and keep panel actions available while the content scrolls. Use the existing focus, modal pause and settings contracts.
- **Files and systems.** `index.html`, `src/style.css`, `src/language.js`, `src/main.js` and the browser layout checks.
- **Exit check.** Open every existing panel by keyboard, navigate settings without losing actions, verify large and smaller desktop layouts in Arabic and English, and confirm focus restoration and reduced-motion rendering.

### Phase 5 · Animation and game feel

**Implemented.** Walk and run playback track measured movement and share stride phase when changing gait. The guide acknowledges a nearby player with an authored arm gesture, and the Echo flags move in the wind. Verified the animated joint and flags in Edge, their reduced-motion behavior, and the full route through pauses and focus changes.

- **Objective and changes.** Tie walk and run cadence to distance, preserve the movement phase across transitions, add a readable guide gesture, and give the valley restrained wind motion. Use no input-dependent camera shake.
- **Files and systems.** `src/controller.js`, `src/world.js`, `src/environment.js` or `src/echoes.js`, and the character exporter where clips change.
- **Exit check.** Observe start, stop, walk, run, sliding, guide interaction and panel freeze. Keep the view usable and honor reduced motion for decorative movement.

### Phase 6 · Audio

**Implemented.** The footsteps follow mapped stone patches and change cadence with speed. Three new synthesized cues mark an Echo, overlay entry and the final arrival. Panel transitions fade world audio while the effects and master settings still apply to foreground cues. Seven unit tests and the build passed, and the complete Edge route observed all three new cues playing at the expected interactions.

- **Objective and changes.** Ground footsteps in trail material, improve movement cadence, distinguish interaction from completion, and keep the existing saved master, music, effects and mute controls.
- **Files and systems.** `src/audio.js`, `tools/generate_audio.py`, generated cues and data for trail surfaces.
- **Exit check.** Hear and verify the new cues during a full walk. A panel quiets world audio, and mute, blur and teardown work through browser compatibility paths.

### Phase 7 · Level and world design

**Implemented.** Five authored trail edges define the camp, pillars, shaded arch, split-rock wash and final bend. Exposed rock shading uses the same surfaces as the new footstep sounds. Cliffs and boulders sit into the terrain. The full browser route covers all three optional Echoes, arrival without finding every Echo, and continued exploration after the ending.

- **Objective and changes.** Compose the camp, pillars, arch, split rock and crest as distinct spaces. Concentrate low-profile detail on choices and landmarks. Use clear paths and keep the crest reveal on foot.
- **Files and systems.** `data/world.json`, `src/world.js`, `src/environment.js` and `src/echoes.js`.
- **Exit check.** Walk the complete route and approach the Echoes from multiple directions. Existing colliders, lookout progress and camera paths remain usable.

### Phase 8 · Technical quality

**Implemented.** A fixed lookout view reused its camera clearance across 209 integrated-GPU frames and 216 discrete-GPU frames. Direct camera tests verify fresh queries after position, yaw or pitch changes, smooth recovery between queries, and immediate response to moving obstacles. Paired route samples held native resolution with similar frame rates. [Measurements](../quality/PERFORMANCE_TESTING.md)

- **Objective and changes.** Compare the same route scenes under production builds. Fix measured hot paths or resource inconsistencies and keep the static runtime dependency footprint.
- **Files and systems.** `src/main.js`, relevant hot-path modules, `tools/profile-game.js` and the performance evidence.
- **Exit check.** Compare frame times, startup, resolution and renderer resources against the v0.5.0 measurements. Investigate regressions and recheck startup retry and teardown.

### Phase 9 · Final polish

**Implemented.** The v0.6.0 HUD keeps discovery messages below the objective controls, including at 960×600. Three gameplay stills and a 33.7-second trailer show the revised world. All eight unit tests and the production build passed. Edge, Chrome and Firefox passed the production smoke checks and keyboard playthrough from the guide to the lookout, optional Echoes, and free exploration. The assembled demo passed the bilingual landing, caption, direct game link, guide interaction, reload and WebGL 2 fallback checks. [Release notes](../release/RELEASE_NOTES.md)

- **Objective and changes.** Verify the final build and playable package from first launch to free exploration. Capture release views and record the technical and playtest limits accurately.
- **Files and systems.** Test tools, release notes, build metadata, and any fixes found in the final run.
- **Exit check.** Pass unit tests, production build, full browser route and the packaged demo smoke test. Check both locales, unsupported WebGL2, asset recovery, input and the final view. Independent player observations and cultural review remain distinct from automated results.
