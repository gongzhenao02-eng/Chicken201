# DKU Online ｜ Architectural survey 51

The input tree matches the V50 source export, tree `836747a012d06162ecceda156e65928564d4a786`. The game retains its protocol and save version 26. The architectural survey has its own revision number.

## What the schedule measures

View each elevation from outdoors, reading left to right. In `tools/native/fronts51.py`, F is a fixed light, S is a panel on an assumed track, and L or R denotes the side of a hand-operated leaf with a pull. A pull does not determine the swing direction. All linear dimensions are in model metres. Door positions and handings are visual estimates unless backed by the exported geometry. No image or camera metadata is required to compile the game.

| Part | Field references | Model decision |
| --- | --- | --- |
| Academic Building west | 5028, 5029 | A fixed pane between two manual pairs, with fixed end lights |
| Narrow pool approach | 5039, 5040 | One fixed left light and a pair on the right |
| East court, island, south return | 4959, 4960, 4962, 4963, 4965 | Separate survey entries for the three approaches |
| Conference west | 4123, 4127 | Offset entrance, plaque, projecting lintel and a suspended right jamb |
| Conference east | 4042, 4043 | Track, glazed sidelights and a right manual pair on the existing diagonal |
| Conference gallery | 4061, 4066 | Restore the round columns and the uninterrupted glazed wall. A stair does not establish a bank of doors |
| Innovation Building | 4979, 5019, 5004 | Separate the two ground-floor door assemblies from the original structural subdivisions. Continue the low sills in two repeated corridor bays |
| Residences | 3772, 3818, 3826, 3862, 3875, 3903 | Use different details at the stairwell, beneath cantilevers and in low red study rooms. The courtyard assignment is provisional |
| Sports and grandstand | 3705, 3720, 3727, 3638, 3642 | Independent west stairwell, north steps, ramp and recessed utility leaves |
| Service wing | 4013, 4025 | Reuse two axes in the original service wall. Building identification and bay assignments are provisional |

The 72 registry IDs include six inactive IDs. The 66 active IDs include approach points at the observatory and the pavilion. Physical openings can exist without a game link. Of 20 physical residential portals in the survey, three coincide with registry anchors 30, 64 and 65. These now share one surround per aperture. Never derive a physical total by summing camera views or counting active IDs.

The two fallback profiles preserve prior leaf counts where there is no front view. Additional references 3838, 3867, 3868, 3971, 4091, 4092, 5047 and 5054 show possible alternate views or unlocated doors. Do not create an additional bank from each photograph. Identify the wall and reconcile adjacent frames first.

## Reproduce

Run `bash tools/native/verify.sh` from the repository root with the existing Godot and Node toolchain. `python3 tests/native/portal51_check.py` can be rerun after a build. It reads the exported mesh vertices, checks the pull locations and the shifted supports and verifies the schedule. This checks model consistency. It cannot prove physical dimensions or field counts.

To capture all 128 camera positions, supply an empty absolute directory on a machine with a working display. Omit the final comma-separated argument to capture the full list.

```bash
godot --path build/native/app --resolution 1440x900 --audio-driver Dummy \
  -s "$PWD/tests/native/architecture51_album.gd" -- "$PWD/frames51" D05,NorthPool,D01,D04,Rear
```

The reference catalog, camera comparisons and photo thumbnails are private review material and are excluded from the runtime and repository.
