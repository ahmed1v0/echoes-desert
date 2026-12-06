# Product and Engineering Backlog

Items are **Planned** unless listed under verification status. Reprioritize based on audit and playtest evidence.

| ID | Priority | Item | Acceptance criteria |
|---|---|---|---|
| ED-001 | P0 | Gate movement during dialogue | No movement while dialogue is open; held keys cleared |
| ED-002 | P0 | Verify controller/camera edge cases | No stuck input, camera clipping or critical route traps |
| ED-003 | P0 | Asset loading failure handling | Clear error state and safe retry/exit |
| ED-004 | P0 | Production build verification | Build and packaged release run from clean output |
| ED-005 | P1 | Pause menu | Pause/resume works without duplicate loops |
| ED-006 | P1 | Audio settings | Master/music/effects controls persist |
| ED-007 | P1 | Local persistence | Versioned settings and completion state restore safely |
| ED-008 | P1 | Mission ending | Lookout triggers a clear completion sequence |
| ED-009 | P1 | English localization | All first-chapter UI and mission content translated |
| ED-010 | P1 | First-time onboarding | Controls and objective understandable without external help |
| ED-011 | P2 | Optional discoveries | Discoveries provide immediate feedback and can be revisited |
| ED-012 | P2 | Echoes mechanic prototype | Discovery can trigger an optional story fragment |
| ED-013 | P1 | Hardware profiling | Minimum/recommended profiles measured and documented |
| ED-014 | P1 | External playtest | Findings recorded and critical blockers resolved |
| ED-015 | P2 | Public landing page | Clear description, trailer/screenshots and playable link |

## Verification status

- **ED-001 and ED-002 verified in M0.** The browser suite covers panel and focus transitions, held keys, mouse look, camera clipping, world bounds and the complete route.
- **ED-003 verified in M0.** Edge recovers from a failed required model request and failed first gameplay render. The suite also tests teardown during an in-flight model load and returning from a simulated back/forward cache transition.
- **ED-004 verified in M0.** Vite production output passes browser smoke tests. The release ZIP and SHA-256 were checked in an isolated directory, then the extracted static build was started in Edge.
- **ED-005 through ED-010 implemented in M1.** Launch controls, pause, audio mixing, resettable chapter completion, Arabic and English menus, and the lookout ending are covered by the unit and browser checks.
- **ED-011 and ED-012 implemented in M2.** Three optional fictional memories have discoverable markers, a bilingual journal and saved discovery. The chapter can be completed with undiscovered Echoes.
- **ED-013 verified on one Windows laptop.** Integrated and discrete profiles were measured in isolation, and the ten-minute resource results are recorded. Broader minimum hardware validation remains open.
- **ED-014 pending external participants.** The Chapter One test packet is ready in the playtesting plan.
- **ED-015 implemented and verified.** The v0.5.0 landing page is public, with a trailer, captions, screenshots and a direct play link.

## Priority definitions
- P0: release blocker or core reliability.
- P1: required for a credible first public demo.
- P2: valuable follow-up or expansion.

## Backlog hygiene
Every item should have an owner, status, acceptance criteria and test evidence when work begins. Split tasks that cannot be completed and reviewed independently.
