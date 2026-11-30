# Game Systems

## Runtime lifecycle
The launch screen prepares one renderer and scene in the background. Pressing Play shares the in-flight load and starts audio from the player gesture. The game shows its HUD and accepts input after the first gameplay render and animation loop setup succeed.

A failed attempt releases its rendering resources and keeps Play available. A retry starts with a fresh renderer and scene. When the browser leaves the page, the game removes its listeners, releases the live runtime and discards any startup work that finishes late. An entry in the browser's back/forward cache retains its runtime and clears held input until the page becomes active again.

## Player and camera
Movement must respect world bounds, terrain and obstacle collision. Camera behavior must avoid clipping through nearby geometry and remain usable at the lookout and in narrow passages.

## Mission
Mission progression is data-driven where possible. The current chapter documents three ordered landmark discoveries and a final lookout objective. Validate objective ordering and prevent early visits from incorrectly advancing the mission.

## Dialogue and interaction
Clues and settings clear held movement and sprint and stop player and camera input. When the panel closes, fresh keyboard input works immediately. Mouse look requires a separate click.

## Audio
Music, ambient sound and effects are started from the Play gesture. Missing audio files degrade to silence for those sounds. Teardown cancels pending audio downloads and closes the audio context. Volume controls are planned.

## Persistence
Mouse sensitivity and sprint mode use versioned browser storage with validated defaults. Mission state starts fresh on reload. Saving chapter completion is planned.

## UI state
Main menu, gameplay HUD, dialogue, pause/settings and completion screens should have explicit mutually compatible states. Prevent overlapping panels and inaccessible focus states.

## Error handling
Unavailable or invalid required models and textures keep the Arabic launch screen usable and identify the asset in the developer console. Textures fall back to PNG when DDS is unsupported or fails to load. Scene cleanup deduplicates shared geometries, materials and textures and releases instanced meshes and shadow targets.
