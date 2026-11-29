# Testing Strategy

## Test layers
1. Unit tests for pure mission, configuration and helper logic.
2. Integration tests for system interactions where useful.
3. Browser tests for real player flows.
4. Manual exploratory tests for camera, terrain, audio and visual quality.
5. Performance tests on representative hardware.

## Critical path
- Load game.
- Start experience.
- Move and control camera.
- Interact with guide.
- Receive mission clues.
- Visit landmarks in the intended order.
- Verify early visits do not advance progress.
- Complete lookout objective.
- Verify completion state.
- Continue free exploration.
- Reload and verify intended persistence behavior.

## Regression scenarios
- Dialogue open while movement keys are pressed.
- Window loses focus while a key is held.
- Resize during gameplay.
- Asset load fails.
- Audio starts before/after user gesture.
- Player approaches obstacles and world bounds.
- Camera passes near large geometry.
- Save data is missing, malformed or from an older version.

## Test quality
- Prefer observable user behavior over implementation-only assertions.
- Keep test runs deterministic.
- Capture console errors and relevant screenshots.
- Record browser, OS, viewport and hardware details for manual results.

## Release gate
No open critical gameplay defects. All required tests pass, and known limitations are documented.
