# Optimized production plan — first playable chapter

## Product goal
A 5–10 minute, Arabic-first, third-person browser adventure about reading the landscape. One guide, one mission, three ordered landmarks and one rewarding lookout. The game remains controllable after completion. No online services, accounts, combat, vehicles, multiplayer, crafting, inventory, real-world navigation or whole-country map in v0.1. Future chapters may reuse this mission schema.

## Design decisions (proposed)
- A stylized low-poly look, fictionalized compact Wadi Rum valley, daylight, warm sandstone, contrast between silhouettes, ambient wind. Fictional clothing details require local cultural review before release.
- World footprint ~180 x 147 m, accessible bounds 160 x 136 m, route ~125 m before detours. Intended walking speed 3.8 m/s, sprint 6.3 m/s; target 5–10 minutes includes reading, orientation and optional exploration (not measured). Lookout height 8 m.
- Controls: WASD, mouse look with click-to-capture fallback, arrow-key camera fallback, E near guide, Q for clue panel, Shift optional sprint, Escape release mouse. Clue panel occupies one side, not full-screen, and allows keyboard exploration. No map or waypoint arrows. A short HUD counter reports 0–3, never the next location.
- Three.js with glTF/GLB, Vite, data-driven mission definitions, no physics engine for first terrain. Use collision proxies with axis-separated movement and dt cap; camera is smoothed and pulled inward near blockers. Prefer browser-local assets and no external request after dependencies are built.
- Accessibility: semantic buttons, visible focus, clear Arabic RTL text, high contrast, keyboard alternative, text feedback alongside color, no compulsory sound. Test 1366×768 and 1920×1080, Chrome/Edge/Firefox. Motion sensitivity settings and key remapping can follow after prototype.

## Milestones and exit gates
| Gate | Deliverable | Exit criteria |
| --- | --- | --- |
| M0 — world blockout | World layout and mission JSON, graybox asset silhouettes | Route traversable; landmarks recognizable from intended approach; no route overlaps or unintended barriers |
| M1 — movement vertical slice | Single-button launch, 3D terrain, character, camera, collision, keyboard | Walk and turn, camera keeps avatar framed, no falling through ground, no sticking keys on blur, mouse capture fallback works |
| M2 — complete mission | Guide dialogue, re-readable clues, order validation, lookout | Wrong-order visit does not advance; correct route completes once; backtracking and continued exploration work; fresh launch resets |
| M3 — art/audio pass | Refined silhouettes, sandstone strata, character clothing, sky, ground and wind | All three silhouettes remain readable in lighting; asset attribution complete; cultural review performed; no fabricated archaeology |
| M4 — release QA | Browser build, test matrix, user observation | Three fresh Arabic-speaking testers can finish without markers; at least two target browser sizes; no blocking bug; performance targets measured |

Prioritize mission clarity and camera before increasing model fidelity. Stop adding features until M4 passes.

## Proposed performance acceptance budgets (targets, not measured)
- 60 fps target at 1080p on typical discrete GPU; 30 fps minimum on agreed integrated-GPU laptop at 1366×768. Measure median and 1% low, not only average.
- <= 15 MB compressed initial game payload including runtime, <= 100k visible triangles, <= 150 draw calls in typical gameplay, <= 1024 px typical textures. Cap device pixel ratio to 1.5; lower render scale/shadows first if targets fail.
- Opening UI appears immediately; click-to-world target under 5 seconds on a typical broadband connection or local host. Provide loading/error feedback without extra navigation. Measure cold cache.

## Manual QA checklist
- [ ] Opening has one actionable button, no navigation bars; game shows Arabic RTL and short prompts at both layouts.
- [ ] Launch enters terrain; click scene if pointer lock is denied; mouse and arrows look around; WASD and Shift work; focus loss clears all input.
- [ ] Character is grounded on flat and rising terrain; rocks and bounds block movement; arch center is passable; camera does not enter major rock formations.
- [ ] Guide is reachable; E outside interaction range does nothing; E close opens clues. Q reopens and closes. Walk with panel open using WASD and arrows.
- [ ] Before guide, landmark triggers do not advance. After guide, enter arch first, then return to pillars. Revisit arch and split; early lookout must fail. Counter never exceeds 3. Completed markers remain complete on return.
- [ ] Lookout completes only after all three; message appears once; walk and look afterward; reload resets state.
- [ ] Visual review for landmark distinction, sightlines, horizon, character proportion and culturally appropriate clothing/Arabic. Have a local reviewer check the dialect and presentation.
- [ ] Record tester completion times and confusion points. Improve silhouette/wording before adding any navigation aids.

## Asset roadmap after prototype
P0: polish player/guide with skinned rigs, natural walking cycles, proper UVs and authentic garment references. P0: improve rock silhouettes and stratification; preserve landmark collision dimensions and IDs. P1: tileable PBR maps, instanced rock scatter, optional footsteps and Arabic voice recordings with consent. P2: LODs, further environments and new missions (e.g. Petra, Dana, Ajloun) only after first chapter passes testing.
