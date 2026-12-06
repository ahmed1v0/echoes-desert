# Chapter One asset register

The inventory covers v0.5.0 at `6b0c0e1188fb753b3f206868381f259c48428256`. It records where the bundled assets came from and how they are used. The public preview serves the compiled game and launch media. The source archive is for the private project repository. [Project asset terms](../../ASSET_RIGHTS.txt)

## Game assets

- **Fifteen models and animation files in `assets/models/`.** `tools/generate_assets.py` creates the terrain, characters and animation clips, tent, boulder, four route landmarks, and three cliff shapes with lower-detail variants. The GLBs contain their data without external buffer or image references.
- **Six textures in `assets/textures/`.** `tools/generate_assets.py` creates sand, sandstone and woven cloth procedurally. Each has a PNG and a compressed DDS variant. The game uses the same inputs on the terrain, rock and fabric materials.
- **Six sounds in `assets/audio/`.** `tools/generate_assets.py` synthesizes `desert_wind.wav`. `tools/generate_audio.py` synthesizes `valley_score.wav`, `discovery.wav`, `guide_cloth.wav`, `step_sand.wav` and `step_stone.wav`. The inputs are generated samples and tones. The runtime uses the files for ambience, score and interaction cues.
- **Arabic and English text.** `data/mission.json`, `data/mission.en.json`, `data/echoes.json`, `src/language.js` and `site/index.html` contain project-authored interface text and fictional dialogue. The CSS uses system fonts available on the player’s device.

## Launch media

`tools/capture-demo.js` captures `arch.jpg`, `ridge.jpg`, `valley.jpg` and `chapter-one.webm` from the game engine. The Arabic and English `.vtt` captions were written for these captures. The trailer uses gameplay footage and has no separate music or voice track. The public landing page serves these six files.

## v0.6.0 additions

The player and guide models were regenerated from `tools/generate_assets.py`. The existing texture inputs are reused with updated procedural materials. `tools/generate_audio.py` adds the synthesized `echo_memory.wav`, `lookout_arrival.wav` and `panel_open.wav` cues. The packaged screenshots and captioned trailer were recaptured from v0.6.0 gameplay.

## Echo soundscapes

`tools/generate_audio.py` synthesizes `memory_camp_thread.wav`, `memory_arch_shadow.wav` and `memory_ridge_stones.wav` from noise, footsteps and tones. The journal loads these clips when players choose to listen.

## Dawn art pass

`tools/generate_assets.py` creates the revised player and guide GLBs. Their original animation channels drive the new clothing and accessories. The generator also creates matching PNG and DDS sandstone textures, which provide color and relief detail in the updated shader.

`src/horse-model.js` builds the saddled horse and its gait from procedural geometry. `tools/generate_audio.py` synthesizes `horse_hoof.wav` for mounted footsteps.

## Runtime software

The bundled Three.js runtime and loaders are version 0.170.0 under the MIT License. The notice is copied into the game build and linked from the public landing page. Vite, Playwright and the Python generation tools are used in development and release tooling. [Third-party notice](../../public/THIRD_PARTY_NOTICES.txt)

## Review status

The inventory covers the assets checked into the packaged revision and traces the game audio to its synthesis scripts. The project’s asset terms document prototype use, modification and integration. Broader redistribution and a project-wide repository license remain owner decisions.
