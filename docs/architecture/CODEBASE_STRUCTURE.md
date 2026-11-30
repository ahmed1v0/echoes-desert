# Codebase Structure

This is a conceptual map based on the documented repository layout. Check the actual tree before moving or renaming files.

## Main areas
- `src/main.js`: application entry point and runtime orchestration.
- `src/controller.js`: player input, movement, camera and animation control.
- `src/control-preferences.js`: versioned mouse sensitivity and sprint preferences.
- `src/profile.js`: versioned language, audio and chapter completion.
- `src/language.js`: Arabic and English UI text and mission selection.
- `src/world.js`: world asset loading, terrain, placements and collision setup.
- `src/environment.js`: environment, lighting and materials.
- `src/echoes.js`: scene markers and nearby Echo selection.
- `src/audio.js`: music, effects and positional audio.
- `src/mission.js`: mission state and progression.
- `src/style.css`: menus, HUD and visual styling.
- `data/world.json`: world layout/configuration.
- `data/mission.json`: mission content and objectives.
- `data/mission.en.json`: English mission text keyed to the same landmark IDs.
- `data/echoes.json`: optional locations and bilingual narrative fragments.
- `assets/`: models, textures and audio.
- `tools/`: asset generation, tests and release tooling.

## Dependency direction
- Entry point coordinates systems; it should not become the home for all gameplay rules.
- Mission logic should not own Three.js rendering details.
- World loading should expose clear data and runtime objects rather than leaking loader internals.
- UI should display state and forward user actions to the appropriate system.
- Audio should expose small control methods rather than being managed ad hoc by every feature.

## Change guidance
Before extracting or merging modules, identify the actual coupling and tests. Prefer small changes with a clear reason. Update this document when the real structure changes.
