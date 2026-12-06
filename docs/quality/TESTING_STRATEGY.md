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

## Running the M0 checks

1. Run `npm test` for mission configuration and progression.
2. Run `npm run build` and `npm run test:browser` for the desktop Edge suite. Set `ECHOES_BROWSER` to use another Chromium executable. The production checks run at 1366×768 and 1920×1080 and exercise DDS and PNG textures, persisted preferences, and retry after a failed terrain request.
3. The browser suite also uses a development-only fixture to fail the first gameplay draw, hold a model request across page exit, simulate a back/forward cache transition and test all four world boundaries. It drives the full mission with keyboard and mouse and checks for unexpected browser errors.
4. From a clean committed checkout with a fresh `dist/`, run `python tools/package_release.py`. Use an isolated checkout if an archive already exists for the same version. Verify the SHA-256, extract the archive and start `dist/` from a local static server.

The automated suite uses software WebGL. Record physical GPU and supported-browser results during M3.

The same commands cover M1 profile validation, Arabic and English menus, live pause, audio settings, saved completion and explicit chapter restart. The browser journey enters both locales through real controls.

For the desktop matrix, use Edge by default, set `ECHOES_BROWSER` to the installed Chrome executable, or install Playwright Firefox with `npx playwright-core install firefox` and set `ECHOES_BROWSER_ENGINE=firefox`. The suite also checks localized panel bounds and a framebuffer resize while paused. Run `node tools/profile-game.js` for GPU-backed performance and resource measurements.

Run `npm run test:browser -- production` for the production screens and asset checks, or `npm run test:browser -- route` for lifecycle, input, collision and complete mission checks. Run the default suite for both sets.

## Test quality
- Prefer observable user behavior over implementation-only assertions.
- Keep test runs deterministic.
- Capture console errors and relevant screenshots.
- Record browser, OS, viewport and hardware details for manual results.

## Release gate
No open critical gameplay defects. All required tests pass, and known limitations are documented.
