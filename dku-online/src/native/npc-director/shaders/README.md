# DKU Bright Anime

All 46 NPC visuals carry `asset.extras.DKU_shader_profile.id = "dku-bright-anime-v1"` and each entry in `assets/cast.json` specifies the same profile. The extra identifies the look and travels with a copied GLB. glTF has no common way to run these two engine-specific shaders; an engine must load the corresponding shader adapter. Without it, a model still displays its regular glTF material. All model mesh buffers, textures, vertex colors, skin data, and the separate animation data are unchanged.

The look has three broad light bands, bright fill, and no heavy outline, so the existing hairstyles, fabrics, and facial colors are retained. Web and native Godot have different lighting pipelines: the look is matched by intent, not pixel-identical.

## Web / Three.js r180

Anime is on by default in the standalone NPC Lab. Click the Anime/Original toggle next to Customize to compare. For integration, keep `bright-anime.mjs` with the actor loader and import the same `three` already used by your app:

```js
import { applyBrightAnime } from './shaders/bright-anime.mjs';
const look = applyBrightAnime(gltf.scene);
look.setEnabled(false); // restore the original materials for comparison
look.setEnabled(true);  // show the toon look again
// When unloading the actor, first dispose the adapter's materials and ramp:
look.dispose();
// Then dispose the original actor resources through your normal cleanup.
```

The Web preview pairs the ramp with warm-neutral key light, a bright hemisphere light and a cool-neutral fill. Reuse that lighting setup for a close match, or supply your own well-lit scene. The adapter preserves the supplied colors and textures, alpha, face culling, and skinning; normal/specular microdetail is left out of the toon material intentionally. No global tone mapping, rendering flags, or lights are changed by the adapter itself.

## Godot 4 / Compatibility

From the pack root, produce plain glTF copies into a different folder for Godot's importer:

```sh
node godot/prepare-godot-cast.mjs assets godot-cast
```

This expands Meshopt and widens quantized normals without touching your originals. It converts all 46 visuals and the separate motion GLB. Import the desired assets from `godot-cast/models` and copy `godot/npc_anime` into your Godot project at `res://npc_anime`. Call the adapter after instantiation:

```gdscript
const Anime = preload("res://npc_anime/npc_anime_material.gd")

func set_npc_look(actor: Node3D) -> void:
    Anime.apply(actor)   # Overrides materials on this actor only.
    # Anime.restore(actor) reverses the change.
```

The default shader has a diffuse level floor of 0.66, so shadows stay readable instead of going black. Use a neutral or slightly warm DirectionalLight3D with reasonable energy. For a custom grade, pass a dictionary to `Anime.apply(actor, {"shadow_floor": 0.72})`. It keeps imported base colors, textures, UV scale/offset, culling and cutouts/alpha, and does not alter mesh geometry or skinning. Alpha-hash converts to a cutout. The addon is renderer-side only. To animate in native Godot, retarget the separate motion library using your project’s animation setup; material assignment does not install a Godot NPC controller.

## Verification

- Web loader + mixer: all 46 material assignments verified, including textures, alpha, original-material toggle and restore. Motion smoke tests passed on 43 rigs with the toon materials in place.
- Godot 4.8 headless: all 46 converted models imported, their surface textures survived shader assignment, and original materials restored. This is an import and binding test, not a visual comparison.
- A live browser/native-GPU render and final in-campus light calibration were not verified here. Neither Chicken201 nor the original Character Edition was modified.
