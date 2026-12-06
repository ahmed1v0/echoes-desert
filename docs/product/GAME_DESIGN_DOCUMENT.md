# Game Design Document

## Status
This document describes the intended first public chapter. Existing implementation details must be verified against the repository before being treated as shipped.

## High concept
A short, single-player 3D exploration adventure in a fictional valley inspired by Wadi Rum. The player follows a guide, discovers three major landmarks and reaches a valley lookout.

## Core loop
1. Observe the environment and identify a direction or clue.
2. Explore the terrain.
3. Approach and discover a landmark or object.
4. Receive contextual feedback, a clue or story fragment.
5. Use discoveries to progress toward the lookout.
6. Reach the destination and receive a clear chapter ending.
7. Continue exploring freely.

## Chapter One scope
- Arabic-first opening and controls.
- A guide character who introduces the journey.
- Three existing landmark objectives: twin pillars, sandstone arch and split rock.
- A route to a valley lookout.
- A clear completion state and post-completion exploration.
- Desktop keyboard and mouse support.

## Proposed polish
- Main menu and full-game pause. The existing settings panel pauses player and camera input.
- Master, music and effects volume.
- Better first-time control onboarding.
- Completion sequence with a panoramic reveal.
- Save chapter completion and new preferences locally. Mouse sensitivity and sprint mode already persist.
- Optional discoveries and the Echoes narrative mechanic.
- English localization.

## Player experience principles
- The next objective should always be understandable.
- Avoid excessive HUD clutter.
- Exploration should not be blocked by unclear collision or invisible boundaries.
- Dialogue must pause or safely gate player movement.
- Feedback for discoveries should be immediate and readable.
- The player should be able to resume free exploration after completion.

## Camera and controls
Current documented control scheme: keyboard movement and mouse camera control, with additional keyboard camera controls covered by browser tests. Confirm exact bindings in the live build and publish them in the in-game help panel.

## Progression
Mission progression is linear for the first chapter. Optional collectibles should not block main progression.

## Content boundaries
Use fictional characters, inscriptions and events. Do not present invented folklore or historical claims as authentic Jordanian history. Obtain appropriate review for culturally specific material.

## Open questions
- Final chapter title and target playtime.
- Whether English voice-over is needed or subtitles are sufficient.
- Exact completion cinematic and audio cue.
- Which discoveries are mandatory versus optional.
