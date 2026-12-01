# World and Environment

## Setting
A fictional desert valley inspired by Wadi Rum, Jordan. The environment should evoke the region without claiming to be a geographically exact reconstruction.

## Existing documented locations
- Starting area and guide.
- Twin pillars.
- Sandstone arch.
- Split rock.
- Valley lookout.
- Connecting desert routes and surrounding terrain.

## World design principles
- Use landmarks as navigation anchors.
- Create readable silhouettes and visual contrast between routes.
- Keep the playable area compact and intentionally composed.
- Use terrain, rock formations and lighting to guide attention without excessive UI markers.
- Preserve walkable routes and test collision around every critical landmark.
- Use distant scenery to communicate scale without making it appear reachable if it is not.

## Proposed future areas
1. Abandoned camp: environmental clues and a narrative introduction.
2. Hidden canyon: narrow passages and optional exploration.
3. Forgotten ruins: fictional structures and inscriptions.
4. Expanded lookout: a strong visual and narrative payoff.

These are concepts, not committed release scope.

## Environmental storytelling
Use props, wear, footprints, lighting, sound and spatial composition to suggest what happened. Keep historical and cultural references accurate and reviewed.

## World configuration
Prefer data-driven placement and mission configuration where the current architecture supports it. Document coordinate conventions, terrain height assumptions, collision radii and landmark identifiers alongside their implementation when they become stable.

`data/world.json` defines route edges at the camp, pillars, shaded arch, split-rock wash and final bend. The renderer scatters low stone detail along those authored edges. Exposed rock on the trail and the footstep material use the same mapped patches. Cliffs and boulders are seated into the ground so they read as part of the valley. The final approach keeps the center of the walkable path and the overlook clear.

## Quality checks
- No critical path blocked by collision.
- No visible asset gaps or accidental floating props.
- Landmark visibility is clear from intended approach routes.
- Terrain transitions do not cause character or camera clipping.
- World bounds are understandable and do not trap the player.
