# Asset Pipeline

## Asset types
- GLB/glTF 3D models and animation clips.
- Textures and material inputs.
- Music, ambience and sound effects.
- Fonts and UI resources.

## Existing tooling
The repository documents Python scripts for generating assets/audio and a release packaging tool. Verify each tool's inputs, outputs, licenses and reproducibility before relying on it in release automation.

## Asset requirements
- Consistent art direction and scale.
- Reasonable polygon and texture budgets.
- Correct pivots, orientation and ground alignment.
- Optimized GLB files and compressed textures where appropriate.
- Animation clips named and documented consistently.
- No missing external dependencies.
- No unlicensed third-party assets.

## Import validation
For each asset, verify:
1. It loads in the production build.
2. Materials and textures resolve.
3. Scale and orientation are correct.
4. Animation clips play as intended.
5. Collision is appropriate for gameplay.
6. GPU resources are not duplicated unnecessarily.

## Rights and attribution
Maintain an asset register with asset name, source/creator, license or written permission, required attribution, modifications and intended distribution. Review the existing asset-rights documentation before public release. Do not infer commercial rights from the fact that an asset can be generated or downloaded.

The v0.5.0 register records the generated models, textures, audio, launch captures and runtime notice. [Chapter One asset register](ASSET_REGISTER.md)
