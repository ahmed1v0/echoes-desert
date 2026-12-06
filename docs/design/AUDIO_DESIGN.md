# Audio Design

## Audio identity
Use restrained environmental sound to make the valley feel present: wind, footsteps, subtle wildlife where appropriate, guide voice and discovery cues.

The current chapter uses original synthesized cues for the Echoes, pause and settings, and arrival at the lookout. Footfalls follow mapped stone or sand and change cadence with the player’s measured speed. The existing volume controls apply to all cues.

## Audio categories
- Music.
- Ambient environment.
- Player movement and interaction effects.
- Guide/dialogue voice.
- Discovery/Echoes narrative audio.

## Requirements
- Separate master, music and effects volume.
- Provide mute.
- Avoid sudden loudness changes.
- Use positional audio where it materially improves spatial awareness.
- Respect browser autoplay policies; begin audio after a user gesture.
- Provide subtitles or text for story-critical spoken content.
- Avoid using culturally specific music without appropriate rights and context.

## Implementation guidance
Centralize audio controls and avoid duplicating audio listener/source setup. Verify that audio does not continue unexpectedly after pause, scene teardown or reload.
