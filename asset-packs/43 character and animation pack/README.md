# 43 character and animation pack

43 rigged character models for DKU Online and a separate shared animation donor. The three static mascots in the in-game roster are not counted or bundled. The standalone Cozy Knitwear review GLB is an extra preview of a character already included, not a 44th character.

## What's inside
- `models/`: 43 skinned GLBs, with textures and rigs in the model files. Models are not assumed to have all animation clips embedded.
- `animations/campus-motion.glb`: shared donor rig with 10 named clips: Idle, Walk forward, Run forward, Jump takeoff, Fall, Soft landing, Sit down, Bench idle, Stand up, Idle fidget.
- `animations/gestures.json`: separate interaction gesture definitions used by the NPC director.
- `extras/cozy-knitwear-animated.glb`: corrected standalone Cozy Knitwear export with 10 embedded clips (Idle, Walk forward, Run forward, Jump takeoff, Fall, Soft landing, Sit down, Bench idle, Stand up, Idle fidget). This GLB can be previewed without retargeting.
- `cast.json`: roster, model paths, source metadata and SHA-256 digests.
- `SHA256SUMS.txt`: SHA-256 digests for the archive's assets and metadata.

## Preview and reuse
In Blender, import the extra Cozy Knitwear GLB and select an imported action to see motion immediately. To use the other models, import their GLB and use the donor animations separately. Use the existing DKU Online per-rig retargeting rather than assuming the bind poses match; see [motions.mjs](https://github.com/gongzhenao02-eng/Chicken201/blob/1b9fb8d34f2a15cc5e35d0da548399f80a87067d/dku-online/src/native/npc-director/src/motions.mjs). No runtime files were changed by publishing this pack.

## Sources
- Main character roster and shared motion: [Chicken201 1b9fb8d](https://github.com/gongzhenao02-eng/Chicken201/tree/1b9fb8d34f2a15cc5e35d0da548399f80a87067d/dku-online/src/native/npc-director/assets), existing NPC runtime exports.
- Optional Cozy Knitwear review export: [Chicken101 ec290e8](https://github.com/gongzhenao02-eng/Chicken101/tree/ec290e83b8d24e18742699f0d1e466b03a1191ca/docs/animation-review/cozy-knitwear).
