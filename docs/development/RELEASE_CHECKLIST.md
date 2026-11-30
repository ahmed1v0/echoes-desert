# Release Checklist

## Product
- [ ] First chapter scope frozen.
- [x] Main mission completable from fresh browser state.
- [x] Completion sequence and free exploration verified.
- [x] Controls documented in game and landing page.
- [x] Known limitations documented.

## Quality
- [x] Unit/mission tests pass.
- [x] Browser critical-path tests pass.
- [x] Clean production build succeeds.
- [ ] Tested on minimum and recommended hardware.
- [x] No critical console errors in the verified routes.
- [x] Loading, refresh, pause and focus-loss behavior verified.
- [x] Asset failure shows an Arabic retry action and a successful retry starts one game.
- [x] Extracted release ZIP starts from `dist/` and its SHA-256 sidecar matches.
- [x] Arabic and English UI reviewed in the desktop test layouts.

## Assets and legal
- [x] v0.5.0 assets and launch media traced to project sources. [Asset register](../architecture/ASSET_REGISTER.md)
- [ ] Owner decision on broader redistribution permissions recorded.
- [x] Third-party notices included.
- [x] Game music and audio traced to the project synthesis scripts.
- [ ] Repository license decision documented.
- [x] Privacy copy describes browser-local progress and the game’s absence of telemetry.

## Deployment
- [x] Production build deployed to HTTPS hosting.
- [x] Correct base path and asset URLs verified.
- [x] MIME types and caching behavior verified.
- [x] Refresh/deep-link behavior verified.
- [x] Unsupported WebGL2 message verified.
- [x] Rollback to a verified Site version documented.

The Chapter One public preview can be used for external playtesting. Complete participant feedback, the approved public feedback channel and the wider announcement before closing the public-launch milestone.

## Public communication
- [x] Trailer uses actual gameplay.
- [x] Screenshots reflect released build.
- [x] Landing page has accurate feature list and requirements.
- [x] Demo URL tested on a clean browser.
- [ ] Feedback channel tested.
- [x] The announcement draft’s feature and platform claims checked against the live preview.
- [x] Version, release notes and verified ZIP published on the private prerelease. [v0.5.0 prerelease](https://github.com/ahmed1v0/echoes-desert/releases/tag/v0.5.0)
