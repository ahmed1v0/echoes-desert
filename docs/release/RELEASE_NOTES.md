# Release Notes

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
