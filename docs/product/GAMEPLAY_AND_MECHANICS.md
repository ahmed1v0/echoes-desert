# Gameplay and Mechanics

## Current documented mechanics
- Third-person character movement.
- Mouse/keyboard camera control.
- Saved mouse sensitivity and hold-or-toggle sprint settings.
- Clues and settings stop player movement and camera input. Closing either panel leaves the cursor free.
- Guide interaction and dialogue.
- Three landmark discoveries.
- Mission progression with an ordered objective.
- Terrain and obstacle collision.
- Free exploration after mission completion.

Verify these against the current source and test suite before each release.

## Proposed mechanics, in priority order

### P0 — Core usability
- Full-game pause and resume.
- Clearer first-time control instructions.
- Further polish for mission objectives and discovery feedback.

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
Control preferences use versioned browser storage and fall back to the defaults when saved values are invalid or unavailable. Reloading starts a fresh mission with the saved controls. Saving chapter completion remains a proposal for a later update.

## Out of scope
Multiplayer, combat, crafting, survival meters and large-scale procedural quest generation.
