# DKU Online motion sounds

The 45 mono 24 kHz WAV files here are original sound effects for the 1228 Web playtest. The starting material consists of three project-specific sound-effects generations using OpenAI Sound (shoe contacts, wheel and drivetrain mechanisms, and surface friction). They contain no soundtrack, speech, or sample-library extracts. All timing, editing, filtering, loop joins, resonances, room reflections and mixing were done locally. No third-party song or game audio is required.

The six variants for each of stone, turf, wood and hall provide 24 footsteps. The remaining 21 files cover skateboard, kick scooter and bicycle. The optional `tools/native/foley122_mix.py` documents how these masters were made using the three takes, named `shoes.wav`, `rolling.wav` and `traction.wav` on the editing machine. The build uses the checked-in masters directly and never contacts a generation service.

`tools/native/foley122.py` makes seven offline PCM banks with short silent guard intervals, indexes the cues in seconds and adds the ground-material mask. The source descriptor is `dku-online/src/native87/foley-data122.mjs`. The legacy shared travel protocol and sound IDs stay unchanged.
