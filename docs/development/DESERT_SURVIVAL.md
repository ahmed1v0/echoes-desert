# Desert Survival roadmap

Desert Survival is a free-form game in the existing Wadi Rum-inspired valley. Keep the chapter, Camp Life, Petra survey, and timed ride playable from their existing entry points. The survival game has its own world state and save slot.

## 1. Audit and foundation

- Three.js 0.170 and Vite 6 serve a static, bilingual game. The authored valley is bounded at 160 × 136 metres. JSON places landmarks, route scenery and collision proxies over a GLB terrain with a matching runtime height function. Petra uses separate terrain and navigation.
- The shared controller provides camera-relative movement, keyboard and touch input, terrain following and obstacle collision. The renderer owns one animation loop with capped frame delta and explicitly pauses for panels and hidden tabs. Reuse it for survival and share the same audio mixer, asset loading, cleanup, and UI lifecycle.
- Camp Life is a chore sequence with a goat that follows the player. It has no inventory, simulation needs, building placement, economy or resumable world. The chapter profile stores preferences and completion flags. Keep the survival save separate to preserve those records.
- The current renderer uses instanced scrub, cliff LODs and adaptive resolution. Keep farms, wildlife, and resource counts bounded. Run animal decisions at a lower frequency than drawing and reuse geometry. Retain the existing handmade terrain and landmarks, which already support exploration and static hosting.
- GLB models, processed textures and WAV audio live in the local asset pipeline. Vite resolves them for the game. The landing page, public-demo generator and packaging tools rely on the static output.
- Baseline: all 17 Node tests passed and the production build succeeded. The existing Edge browser suite supplies route, controls, mobile, save and launch regression checks.

## Delivery sequence

| Phase | Playable result |
| --- | --- |
| 2. Core survival | Gather wood, stone, fiber and water. Craft a waterskin and tools. Read needs, eat, drink and recover. |
| 3. Hunting and cooking | Read bird behavior and approach quietly. Bring a harvest to a fire, process it and cook meals on a timer. |
| 4. Livestock and camp | Construct and rotate camp modules, lead sheep and goats into pens, care for them and collect produce. |
| 5. Living world | Discover regions and sites with distinct resources, alter travel plans in heat and sandstorms, and see animals and travelers change their routines. |
| 6. Trading and progression | Barter with a traveler, improve equipment and camp facilities, and pursue optional settlement milestones. |
| 7. Polish and release | Resume after reload, preserve legacy profiles, and exercise the complete loop in desktop and touch layouts. |

Rules and persistent state live in plain JavaScript modules. Three.js meshes and the interface consume that state through the existing entry point. Use modular placement on the current terrain. A voxel world or another engine would require replacing the terrain, movement and asset pipeline before players could use the new systems.

Each phase must build, pass the Node tests, and include a targeted gameplay check. Use the browser suite against the final production output, including desktop and portrait touch layouts, state recovery, and existing modes. Keep the phase notes current as mechanics land. Track real-device performance and Jordanian cultural review as release validation items.

## Core survival

Choose **Desert Survival** from the title. The trailhead has renewable resource patches and a shallow well. Draw directly from the well or use fiber to craft a waterskin and fill it. Open the field kit with **Q** or its HUD button. Sprinting costs stamina and accelerates needs. Exhaustion sends the player back to the trailhead with their pack.

## Bird hunting and cooking

Craft a sling and save stone for shots. Toggle **Sneak** with **X** or the HUD button, face a bird, and use the interaction prompt. Collect the bird after it falls and dress it at the trail hearth. Add wood, choose a recipe, and return once the meal is ready. Time advances while the player is out in the world.

## Camp construction and livestock

Open **Build** from the field kit. Point the camera at clear terrain, rotate with **R** or the on-screen control, and place with **E** or **Place**. A tent shelters the player, a mat provides a sleeping spot, and jars and chests hold supplies. A raised lookout has a walk-up ramp.

Offer fiber to a sheep or goat and guide it to a pen. Interact at the gate and bring the followers in. Provide fodder and water to collect wool or milk. Two cared-for animals of the same kind can breed when the pen has space.

## The living valley

The survival boundary uses more of the existing terrain mesh and its backdrop collision. The spring, seasonal wadi, dunes, western camps and ridge have distinct resources and shelters. The journal records eight authored discoveries and local observations.

The shared render loop supplies active elapsed time to the survival clock. It drives moving sunlight, temperature, wind and sandstorms. Shelter reduces exposure. Birds rest in storms, camels cross the eastern dunes, and wolves become active after dark. Pens protect livestock and the player can drive wolves away.

## Barter and progression

Meet the caravan traveler at the trailhead in the morning or the trading post around midday. Barter herbs, feathers, wool and other goods for supplies or livestock. Sell animals that are following you, or deliver supplies on behalf of the waterkeepers after discovering the oasis. A seed bed turns water and traded seed into a small crop.

The journal records optional camp milestones. Early discoveries and basic construction unlock a pen, jar, bench and seed bed. An established camp unlocks the lookout and trading shade. Bow and arrow crafting takes place at the bench.

## Saving and release

The versioned survival slot captures the world clock, location, needs, supplies, structures, livestock, discovery rewards, cooldowns, meals and seed beds. It saves after actions, periodically during play and on departure. A validated previous snapshot can recover a damaged current save. A save from a newer version stays available for that version.

The survival browser suite exercises the built game using real controls. It covers gathering, cooking from a hunted bird, construction, trade, herding, reload and save recovery, and the Arabic journal under a sandstorm in a portrait touch viewport. The tests use scenario saves to reach later interactions deterministically.

For v0.8.0, all 30 Node tests passed and the Vite production build succeeded. Edge passed the production survival suite. WebKit with iPhone 13 emulation also verified a storm, portrait and landscape controls, a paused clock through rotation, and the journal after resuming.

The valley and its characters are original fiction. The camp’s focus on water knowledge, animal husbandry and tent craft draws on the living heritage of southern Jordan. Independent review by Jordanian Bedouin readers and physical device performance checks remain release follow-ups. [UNESCO’s Cultural Space of the Bedu in Petra and Wadi Rum](https://ich.unesco.org/en/RL/cultural-space-of-the-bedu-in-petra-and-wadi-rum-00122)
