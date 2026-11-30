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
Preferences and chapter completion use versioned browser storage and fall back to default values if storage is unavailable. After completing the chapter, Play opens free exploration. An unfinished mission starts at the guide on reload. Restart the chapter from settings to clear progress while keeping preferences.

## Out of scope
Multiplayer, combat, crafting, survival meters and large-scale procedural quest generation.
