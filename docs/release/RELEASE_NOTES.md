# Release Notes

## v0.9.0 — Survival foundation

- Gather with a stone hatchet, carry water from renewable wells, and cook gathered ingredients at your own fire. The pack tracks stack capacity, and recipes make the campfire kit and shelter cover needed for placement.
- Hunger and thirst reduce stamina recovery, and the field kit shows how much food and drink restore. Version-one survival saves migrate with their existing supplies and structures.
- Choose between Desert Survival and Creative. Creative keeps the missions and Camp Life as an optional activity. Discover the hidden passage to Petra and return through the same route.

## v0.8.0 — Desert Survival

- Start or resume a free-form survival game in an expanded Wadi Rum-inspired valley. Gather supplies, hunt birds, cook at a fire, and shelter from heat, cold and sandstorms.
- Place and rotate camp structures, herd sheep and goats, grow crops, trade with a traveler and work toward a settlement.
- Discover eight locations and keep their notes in the bilingual field journal. Survival saves are stored separately from the existing adventure profile.
- Play the original story, Petra survey, horse ride and Camp Life alongside the new survival mode. [Survival guide and development notes](../development/DESERT_SURVIVAL.md)

## v0.6.0 — Chapter One polish

- Follow a more distinct trail from the camp to the shaded arch and split-rock wash. Layered sandstone, cooler distant cliffs and grounded rocks frame the valley reveal at the existing lookout.
- Press `F` for an optional bearing. Movement stops and reverses sooner, and the player’s stride follows their speed.
- Track landmarks in a smaller HUD. Panel actions stay visible as the guide’s clues and settings scroll. Settings and clues stop input until the panel closes, and mouse look resumes on a fresh click.
- The guide greets nearby players, the Echo flags react to the wind, and footstep sounds follow the terrain. Echo discovery, panel entry and the lookout have distinct audio cues.
- The desktop build retains saved preferences and Echoes, works in both languages, and supports exploration after the ending.

The v0.6.0 package serves a static WebGL 2 game. The public preview continues to serve v0.5.0. [Phase notes](../development/CHAPTER_ONE_POLISH.md) · [Performance testing](../quality/PERFORMANCE_TESTING.md)

## v0.5.0 — Chapter One demo
- The launch screen shows the controls, and the game can be played in Arabic or English.
- Pause with `P` or the HUD button. Master volume, music, sound effects and mute are saved with the language preference.
- Reaching the lookout shows the Chapter One ending. Continue in free exploration or restart the chapter in settings. Completion stays saved in the same browser.
- Red cloth and stone markers lead to three optional memories. Read them with `E` and revisit them in the bilingual journal with `J`. The next landmark is named in the HUD, and the guide turns toward nearby players.
- The demo includes a bilingual landing page, a captioned gameplay trailer, actual screenshots and a clear WebGL 2 message for browsers that cannot start the game.
- If the valley fails to load or the game fails to start, the Arabic launch screen keeps Play available so players can retry.
- Leaving the game during loading releases the unfinished session. Returning through the browser's back/forward cache preserves the session and clears held movement.

The desktop route was verified in Edge, Chrome and the Playwright Firefox build on Windows. Desktop keyboard, mouse and WebGL 2 are required. Preferences and progress are stored in the same browser. [Play the v0.5.0 preview](https://echoes-desert-chapter-one.glazedpuppy9.chatgpt.site/)

## v0.4.0
- Added an Arabic settings panel with saved mouse sensitivity, hold-or-toggle sprint, and a reset to defaults.
- Opening clues or settings stops held movement, sprint, and camera input. Players can use fresh keyboard input after closing a panel and click to resume mouse look.
- Fresh movement and sprint inputs survive a delayed mouse-unlock notification from the browser.
- The camera retracts near rocks and eases back to its usual distance once the obstruction clears.
- The private release ZIP contains the source, runtime assets, and static desktop WebGL build.

## v0.3.0
The route update improved the lookout approach, landmark silhouettes, and Arabic discovery feedback. [v0.3.0 release](https://github.com/ahmed1v0/echoes-desert/releases/tag/v0.3.0)
