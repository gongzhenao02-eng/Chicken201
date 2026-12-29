# DKU Online · Web118

## Run locally

Build from the repository root as described in [the project README](../README.md). Run `node dku-online/server.mjs` and open the loopback address it prints. The main entry is DKU OS at `/native/`. Use `/index.html?view=desktop` for the South Gate gesture entry.

## Routes

- [The Web118 change guide](../docs/Web118-tablet-merge.md) maps each earlier app to its current destination and identifies the files needed for a merge.
- `/native/?app=explore`, `/native/?app=messages`, `/native/?app=projects` and `/native/?app=profile` open the same screens as the launcher. Old Social, Profile and Rooms bookmarks are translated automatically.
- `/hub/index.html` is the lightweight standalone service desk. Inside the tablet, each section uses the app toolbar.
- `/world.html` retains the standalone overhead and model preview for older tools. `/forum/` is the Camp Market.

## Asset provenance and checks
Three.js and the GLB loader are pinned to r180 and vendored under MIT; see `vendor/THREE-LICENSE.txt`. The entry scenes do not need the GLB to load. The model and map in Campus World are at `assets/dku-campus.glb` and `assets/campus-map.jpg`.

Four-direction entry routing, World-to-Profile, local Social and Profile interactions, and original Forum search were tested in Chromium at 390×844 touch and 1440×900 desktop. The Windows shortcut was not run in this environment.

## Detail and landscape update
The world model includes the cumulative architecture passes and the upgraded campus canopy. The app bundles a Meshopt-compressed GLB and its decoder, and loads them only after you choose **3D preview**. An eye-level view of Academic Avenue is available in the campus stops. Its lawn, bordering granite walks, Library and Community Center façades, and tree rows are modeled. The model includes 2,066 upgraded trees with 42 shared canopy meshes; 2,054 placements are GPU-instanced. There are 24 authored facade texture maps in eight finish families, and geometry refinements across 28 building groups and four ancillary structures. See Campus Reference Review for the photo-confidence notes and any approximate façades.

Open **review/index.html** in the extracted package or visit **http://127.0.0.1:4173/review/** for isolated views of each named building or major structure and the source-confidence audit. The detailed campus pass retains the original model's footprints.



## Steel Tower, Anime Lawn, and Paving
The South Gate Tower keeps its silhouette but now uses satin brushed stainless, with panel seams, arch lining and steel base fittings. The Blender source packs the brushed metal image maps. The web preview adds a procedural sky reflection without fetching external assets.

The public 3D model shows the continuous campus lawn. The two Homeward grass meshes, their material, and their texture from the private prototype are omitted from the downloadable model.

The South Gate forecourt, campus streets, and Academic Avenue granite walks use authored color, normal and roughness image maps, not just shader colors. Existing forecourt markings and pavement shapes are preserved. The home screen images are renders of the updated Blender scene.

## South Gate fabrication details
The tower shell and height are unchanged. A new pass adds machined arch trim, flush fasteners and individually laid granite plinth blocks. The South Gate reflecting pool, raised stainless world map and campus marker were modeled using DKU’s Phase 2 photographs and admissions photo as visual reference. The exact pool dimensions, sign, and fabrication hardware are approximations, not a survey. Made with Natural Earth, public-domain 1:110m geographic data: https://www.naturalearthdata.com/about/terms-of-use/.
