# 43 character and animation pack

43 rigged character models for DKU Online and a separate shared animation donor. The three static mascots in the in-game roster are not counted or bundled. The standalone Cozy Knitwear review GLB is an extra preview of a character already included, not a 44th character.

## Export the standalone pack

The game and the pack share [one set of models and animations](../../dku-online/src/native/npc-director/assets/). From the repository root, export to a new directory before distributing the pack.

```sh
python3 tools/native/npc_pack.py build/npc-pack
```

## What's inside
- `models/`: 43 skinned GLBs, with textures and rigs in the model files. Models are not assumed to have all animation clips embedded.
- `animations/campus-motion.glb`: shared donor rig with 10 named clips: Idle, Walk forward, Run forward, Jump takeoff, Fall, Soft landing, Sit down, Bench idle, Stand up, Idle fidget.
- `animations/gestures.json`: separate interaction gesture definitions used by the NPC director.
- `extras/cozy-knitwear-animated.glb`: corrected standalone Cozy Knitwear export with 10 embedded clips (Idle, Walk forward, Run forward, Jump takeoff, Fall, Soft landing, Sit down, Bench idle, Stand up, Idle fidget). This GLB can be previewed without retargeting.
- `cast.json`: roster, model paths, source metadata and SHA-256 digests.
- `SHA256SUMS.txt`: SHA-256 digests for the archive's assets and metadata.

## Preview and reuse
In Blender, import the extra Cozy Knitwear GLB and select an imported action to see motion immediately. The 43 roster files contain the meshes and rigs. The retargeter generates the seven supported actions for each skeleton. Eight models have corrected shoe weights, including separated shoe seams on Codex, Vintage Denim and Gemma White Hair. Kimi and Mina have revised clothing weights. The standalone Cozy Knitwear preview embeds the updated seven actions alongside the three original jump clips.

This branch includes the [updated retargeter](../../dku-online/src/native/npc-director/src/motions.mjs), [Web NPC locomotion and cadence](../../dku-online/src/native/npc-director/actors.mjs), and [conversation motion](../../dku-online/src/native/npc-director/src/conversation-motion.mjs). The seven supported NPC actions are Idle, Walk forward, Run forward, Sit down, Bench idle, Stand up, and Idle fidget. The donor retains the three jump-related source clips; the shared live NPC jump chain is not enabled.

Run `node tests/native/npc-retarget.mjs` from the repository root to check the 43 rigs, clip transitions, foot contact, and six interaction gestures.

Run `node tests/native/npc-retarget.mjs` from the repository root to check the 43 rigs, clip transitions, foot contact, and six interaction gestures.

To produce per-character Godot-ready animated assets, run from the repository root with Node 24 and fresh output folders:

```sh
node tools/native/npc-assets/decode.mjs dku-online/src/native/npc-director/assets /tmp/dku-npc-decoded
node tools/native/npc-assets/bake.mjs /tmp/dku-npc-decoded /tmp/dku-npc-baked
```

The baked tracks include the retarget fixes. Speed-matched walk/run cadence is currently a Web NPC runtime feature.

## Sources
- Main character roster and shared motion: [Chicken201 1b9fb8d](https://github.com/gongzhenao02-eng/Chicken201/tree/1b9fb8d34f2a15cc5e35d0da548399f80a87067d/dku-online/src/native/npc-director/assets), existing NPC runtime exports.
- Optional Cozy Knitwear review export: [Chicken101 ec290e8](https://github.com/gongzhenao02-eng/Chicken101/tree/ec290e83b8d24e18742699f0d1e466b03a1191ca/docs/animation-review/cozy-knitwear).
