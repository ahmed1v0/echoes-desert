# Milestones and Acceptance Criteria

## M0 — Stabilization
**Deliverables:** regression fixes, verified production build, loading/error handling and updated tests.

**Status:** Implemented and verified in desktop Edge with software WebGL. The mission, camera, collision and control checks ran alongside startup failure recovery, navigation cleanup and an extracted release ZIP smoke test. Hardware profiling and additional browsers are part of M3.

Acceptance:
- Start screen loads from production output.
- Guide interaction and all three landmark discoveries work.
- Early landmark visits do not bypass mission order.
- Lookout completion works.
- Dialogue and focus loss do not leave movement stuck.
- Required asset or initial gameplay render failure leaves Play available for retry.
- Page exit releases rendering resources, including when an attempt is still loading assets.
- No uncaught runtime errors in the critical path.
- Release packaging produces a usable artifact.

## M1 — Gameplay polish
**Deliverables:** onboarding, pause/settings, audio controls, local persistence, localization and ending.

**Status:** Implemented in the Chapter One release branch. The Edge suite covers Arabic and English UI, invalid and unavailable storage, pause and audio preferences, and the complete chapter with resettable saved completion.

Acceptance:
- New player can find control instructions.
- Pause reliably stops gameplay updates/input.
- Audio sliders and mute work and persist.
- Reload restores intended saved state safely.
- Arabic and English screens fit supported desktop viewports.
- Completion state is unambiguous.

## M2 — World enhancement
**Deliverables:** optional discovery prototype and environmental storytelling.

**Status:** Implemented in the Chapter One release branch. The camp, arch and ridge each have an optional Echo. The guide faces nearby players, named landmark objectives clarify the route, and stone and cloth markers reuse existing materials.

Acceptance:
- Optional content never blocks the main mission.
- Each discovery gives clear feedback.
- Echoes can be replayed or reviewed if the design promises this.
- Added assets pass rights and performance review.

## M3 — QA
**Deliverables:** automated and manual test evidence.

**Status:** The full route and recovery checks passed in Edge, Chrome and Playwright Firefox on Windows. Integrated and discrete WebGL hardware were profiled on a single host, including a ten-minute resource check. Independent playtesting and a separate local cultural review remain pending.

Acceptance:
- Critical mission flow passes on target browsers.
- Minimum and recommended hardware profiles documented.
- Arabic copy reviewed.
- External playtest findings triaged.
- No open P0 defects.

## M4 — Public distribution
**Deliverables:** hosted demo, release package, landing page, trailer and privacy/rights review.

**Status:** The v0.5.0 preview is live over HTTPS. An anonymous Edge session verified the public version, trailer and captions, direct game loading, refresh, guide interaction and the WebGL 2 fallback. The private prerelease contains the verified ZIP and checksum from the deployed revision. [Public preview](https://echoes-desert-chapter-one.glazedpuppy9.chatgpt.site/) · [Private prerelease](https://github.com/ahmed1v0/echoes-desert/releases/tag/v0.5.0)

Acceptance:
- Public URL serves the correct version.
- Refresh and deep-link behavior work.
- All assets load from production hosting.
- No secrets are exposed.
- License/attribution documents are present.

## M5 — Public launch
**Deliverables:** announcement, independent playtest results and a feedback process.

**Status:** The bilingual announcement, 32-second gameplay trailer and screenshot gallery are ready. Player invitations and the independent review brief are available. Participant findings, cultural review and a public feedback channel remain open before the wider announcement. [Review packet](../quality/CHAPTER_ONE_REVIEW_PACKET.md)

Acceptance:
- The public preview runs from the verified HTTPS link.
- The trailer, screenshots and announcement match the game.
- Independent players complete the test packet and their findings are triaged.
- The public feedback channel works and is ready to share.
