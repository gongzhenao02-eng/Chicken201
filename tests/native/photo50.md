# Campus photo review, V50

The exterior build is shared by the browser and Godot. Run `bash tools/native/verify.sh` at the repository root, then `node tests/pond/tasks.mjs` and `node tests/pond/path.mjs`. The internal archive number 26 is the existing client distribution format. The field survey revision is in the campus metadata under site50.

For a reproducible visual check, run the following from the repository root in a graphical session with Godot 4.8. Supply a new or empty output directory. Omit the final argument for all 115 stations. The 43 close views used 1360 × 850. The 72 wider survey views, prefixed 101 through 172, used 896 × 560.

```sh
godot4 --path build/native/app --resolution 1360x850 --audio-driver Dummy \
  -s "$PWD/tests/native/photo50_album.gd" -- "$PWD/compare50" "59-Reflection,65-Screen,45-Gate,76-Walk,26-Road,87-Tunnel"
```

## Checks by location

- 10, 58, 59, 60, 65. Compare the main entrance and separate side entrance, two side pools, and recessed upper landings. Look along the pool rim to check the wall reflections. The reflection model reconstructs the two principal facade depths. Moving actors are outside this approximation.
- 22, 39, 45, 56, 61, 71, 76. Walk the west approach, the two shaded north walks and the vehicular opening. Keep the lakeside glass return outside the six leaves on the east side.
- 26, 28, 31, 37, 79, 85. Check the planting breaks against crossings, the shoulders and the service access. The construction checks sample planted runs at quarter-metre intervals.
- 87, 88, 90, 93, 94, 97. Check the stadium passage and seats, red projecting bays, waterside soffit and lawn edge. The extra Innovation Building glass leaves are facade details only.

A fixed camera can look into a facade or over water. Its aim point does not define a playable route. Check entrances and paths with the navigation tests. The glass uses baked directional samples from the game. The real campus photos and video frames are private references and are excluded from the game, captures and source tree. Secondary dimensions, material colour and planting use visual estimates. Wider stations document coverage and do not imply every building was rebuilt in this revision.
