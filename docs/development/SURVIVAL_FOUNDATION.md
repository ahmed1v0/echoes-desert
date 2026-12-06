# Phase 1 survival foundation

## Baseline and scope

The starting revision is `e896fed` on `codex/chapter-one-polish`. All 30 Node tests passed and the Vite production build succeeded. The existing Edge survival suite launched the built game and passed gathering, crafting, fire placement, reload and backup recovery, barter, bird cooking, herding, and the Arabic journal in a portrait touch viewport. The mode already runs on the shared Three.js renderer and controller. The authored valley uses GLB terrain and collision proxies, and the static build serves the existing models, textures and Web Audio effects. Arabic and English share the same keyboard, mouse and touch interaction entry points.

The existing survival loop can gather, cook, place structures and resume a separate versioned save. A few foundation gaps affect how those systems fit together. The pack is an unbounded quantity map, hunger and thirst do not affect stamina recovery, wells never run dry, and building a fire bypasses crafting. The session mixes gameplay, interaction selection and DOM rendering. The shared frame loop advances a legacy timer even during Survival.

## Design

- Keep the quantity map as the save representation. A data-driven catalog defines stack sizes, equipment limits and food effects. Check both the input and output of a transaction before changing a pack. Preserve quantities from older saves and make existing camp storage useful for freeing space.
- Keep the existing elapsed-time lifecycle. Centralize survival tuning, use one game clock per active mode and share health rules across exposure, wildlife and rest. Warn about needs when they affect play.
- Use the same contact for the prompt and interaction. Highlight visible resource targets, give wells a small renewable supply, and show carried water and its hydration benefit in the field kit.
- Extend field recipes with a gathering tool, campfire kit and shelter cover. Consume kits only on successful placement. Cook a date-and-flour flatbread in a placed fire using gathered ingredients and carried water.
- Move survival presentation behind the existing session boundary. Keep the renderer, movement, placement geometry, asset pipeline and static deployment. Preserve version-one camps and world state through a validated migration.

## Play and persistence

New packs fit 20 stacks. Open the field kit to check stack usage or see how much a serving of food or water restores. A waterskin holds five servings. A full pack leaves a harvest or meal available for a later visit. Chests take provisions, tools, and building supplies, while water jars take water.

The title offers Desert Survival and Creative. Creative contains the existing Wadi Rum chapter, horse ride, Camp Life activity and Petra survey. Petra travel uses a hidden passage marked by small cairns in the valley and a return passage near the Siq entrance. Returning restores the player's valley position and preserves the active survey.

The shared frame loop drives one survival clock in fixed tenth-second steps. The simulation pauses for menus and hidden tabs, and skips isolated frame gaps longer than a second. Needs, water refills, cooking and daylight all use that clock. Cooking continues when the player returns to the world.

Version 2 stores water reserves, stamina exhaustion, capacity, and uncollected discovery rewards. Version 1 camps migrate in place when the player next saves. A pack that already exceeded 20 stacks retains its supplies and enough slots to hold them. Saves remain local to the current browser.

## Acceptance

Run the domain tests, production build, existing browser regressions and a fresh production game with no prepared save. Walk to resources, fill and drink from the waterskin, make a gathering tool and fire, place the fire, cook and eat, place a shelter, then save and reload. Check inventory amounts, water supply, cooked meals, needs, clock, player position and the identity and orientation of the structures.

For v0.9.0, all 41 Node tests and the Vite production build passed. Edge completed the fresh run, including the visibility pause, reload and backup recovery. The production survival suite also passed hunting, barter, herding, and the Arabic journal and low-water warning in a portrait touch viewport.
