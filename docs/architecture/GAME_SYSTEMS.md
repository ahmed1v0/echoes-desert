# Game Systems

## Runtime lifecycle
The launch screen prepares one renderer and scene in the background. Pressing Play shares the in-flight load and starts audio from the player gesture. The game shows its HUD and accepts input after the first gameplay render and animation loop setup succeed.

A failed attempt releases its rendering resources and keeps Play available. A retry starts with a fresh renderer and scene. When the browser leaves the page, the game removes its listeners, releases the live runtime and discards any startup work that finishes late. An entry in the browser's back/forward cache retains its runtime and clears held input until the page becomes active again.

## Player and camera
Movement must respect world bounds, terrain and obstacle collision. Camera behavior must avoid clipping through nearby geometry and remain usable at the lookout and in narrow passages.

The camera collision set contains stationary terrain and props. The controller reuses its last clearance when the player position and camera angles match exactly, while camera recovery continues stepping. Moving geometry requires a fresh query each frame.

## Mission
Mission progression is data-driven where possible. The current chapter documents three ordered landmark discoveries and a final lookout objective. Validate objective ordering and prevent early visits from incorrectly advancing the mission.

## Dialogue and interaction
Clues, settings, pause and the lookout ending share one modal state. They clear held input, release pointer lock, pause simulation and fade the game audio. During a modal, resize still redraws the current view. When the panel closes, fresh keyboard input works immediately. Mouse look requires a separate click.

## Audio
Music, ambient sound and effects are started from the Play gesture. Music and world effects fade when a panel opens. Interface cues pass through the same effects setting and stay audible over that fade. Master mute and focus loss apply to both paths. Missing audio files degrade to silence for those sounds. Teardown cancels pending audio downloads and closes the audio context.

## Persistence
Mouse sensitivity and sprint mode keep the existing controls storage key. The versioned player profile stores language, audio and chapter completion. A completed chapter opens in free exploration after reload. An unfinished run starts from the guide again because position and transient quest state are session-local. Restart clears chapter progress and preserves preferences.

The profile also stores discovered Echo IDs. The game validates them against the current world, and clears them when the chapter is restarted.

## Localization
`src/language.js` holds UI copy and selects the Arabic or English mission text. Stable mission IDs drive progression in either language. Changing language updates live menus, text, document language and direction without rebuilding the world.

## UI state
Main menu, gameplay HUD, dialogue, pause/settings and completion screens should have explicit mutually compatible states. Prevent overlapping panels and inaccessible focus states.

## Error handling
Unavailable or invalid required models and textures keep the Arabic launch screen usable and identify the asset in the developer console. Textures fall back to PNG when DDS is unsupported or fails to load. Scene cleanup deduplicates shared geometries, materials and textures and releases instanced meshes and shadow targets.

## Echoes

Echoes are optional interactions near red cloth and stone markers. Each site has independent position and bilingual text in `data/echoes.json`. `E` discovers or rereads nearby fragments. `J` opens the journal. Echoes never enter the mission progression state. The world reuses its sandstone and fabric materials and draws the markers in three instanced meshes.
