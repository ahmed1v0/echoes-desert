# Gameplay and Mechanics

## Current documented mechanics
- Third-person character movement.
- Mouse/keyboard camera control.
- Saved mouse sensitivity, hold-or-toggle sprint, master/music/effects volume, mute and language.
- Clues, pause, settings and the ending pause simulation and leave the cursor free when closed.
- Guide interaction and dialogue.
- Three landmark discoveries.
- Mission progression with an ordered objective.
- An optional bearing toward the current objective. Press `F` or choose Check bearing to see the direction relative to the camera for a few seconds.
- Terrain and obstacle collision.
- Free exploration after mission completion.
- Two optional journal mini-games. Camp Weave asks players to remember three patterns. Ridge Cairn asks them to transfer a stack of stones while keeping larger stones below smaller ones.
- Camp Life starts at the trailhead with a separate morning objective. The player recovers two visible supply caches, stays with the goat as it walks to the trough, feeds it and returns to the campkeeper. Supplies and goat care can be done in either order. The next morning resets the chores and rotates through authored cache locations.

Verify these against the current source and test suite before each release.

## Proposed mechanics, in priority order

### P1 — Exploration rewards
- Optional artifacts and points of interest.
- Contextual interaction prompts.
- Environmental clues and footprints.
- Short audio or visual story fragments.

### P2 — Signature Echoes mechanic
- Discovering selected locations triggers a short audio memory.
- A journal or discovery log records unlocked fragments.
- Echoes are optional and do not block the main mission.
- Audio can be replayed from the discovery log if practical.

### Later
- Environmental puzzles.
- Wildlife behaviors.
- Day/night transitions and weather.
- Photo mode.

## Interaction rules
- Every interactable must have a clear range and feedback.
- Interactions should be keyboard accessible.
- Do not trigger duplicate interactions from key repeat.
- Close dialogue predictably and restore gameplay input.
- Do not let hidden mission state soft-lock progression.

## Save behavior
Preferences, chapter completion, discovered Echoes, mini-game wins and completed Camp Life mornings use versioned browser storage and fall back to default values if storage is unavailable. An unfinished run starts at the guide on reload. After completing the lookout chapter, Play opens free exploration. Restarting the chapter clears lookout progress, Echoes and mini-game wins. Camp Life progress continues from the last completed morning.

## Out of scope
Multiplayer, combat, crafting, survival meters and large-scale procedural quest generation.
