# DKU Online · Campus NPCs

For V93 Web, start with the [character editing and local chat guide](../shared/campus/npc/README.md) and [editable roster](../shared/campus/npc/characters.json). It covers the uploaded character pack, schedules, memory, offline dialogue and optional DeepSeek chat.

## Original V55 release notes

NPC-only candidate for Chicken201 V55, based on c9d9fad58. It does not deploy or update the network room or Social UI.

## Web
Extract the web ZIP, run `node Start-DKU.cjs`, and open the printed URL (normally http://127.0.0.1:4173/native/). Pick English or Chinese and enter the campus. Walk toward Mei at South Gate. Use the configured interaction key (shown by the game, normally Q) or the touch Interact control. Select a floating reply (or a topic first if there are several). Movement and gameplay actions pause during dialogue. Press Esc or end the conversation to restore normal control without repositioning. **Listen** uses a matching installed local browser voice if available; the subtitles and short overhead cue work without one. **Mark on map** uses the original campus route, and **End conversation** restores player movement.

For a JSON import, open **Today → Campus NPCs**. Download a guide's record to edit in place, or change its ID to add another. That page also exports custom NPCs and opens the full Studio Editor for authoring. Studio and the Web campus share the same origin and browser storage. Import exact campus placements in the campus pane; Studio's standalone examples have local test coordinates and aren't validated campus coordinates.

## Godot
Extract the project ZIP. Run Godot 4.8 or import its `project.godot`. The same guide data works, including locally imported JSON through **Today → Campus NPCs**. That build uses subtitles and overhead captions; the Listen control is Web-only. The native build uses the approved cast, bright materials and embedded retargeted locomotion; models marked mascot are static.

## Formats
- Whole roster: `{"version":2,"npcs":[…]}`
- Single NPC: `{"version":2,"npc":{…}}`
- Conversation update: `{"version":2,"npcId":"guide-south-gate","conversations":[…]}`

Each record names its `id`, `place`, `cast`, name and role; optional `scene` (defaults to campus), a movement profile, and bilingual dialogue. For new roaming NPCs, use real game coordinates, in world meters [x,y,z]; placement height is snapped to the rendered ground. Keep route segments walkable. Use more waypoints rather than relying on a line through an obstacle. Wander rejects blocked samples. Conversations have a starting node and independent nodes with text, caption, gesture and player choices pointing to later nodes. Set a choice's `next` to `null` to end. The Web ZIP includes the full Editor and standalone Director documentation.

NPCs are local companions, not multiplayer characters. This adds 26 outdoors guide stations including outdoor areas, not interior guides in every room. Designers can add interior scene records using the same schema after checking the room's coordinate frame and walk mask. For near ties the original interaction wins over the new guide; the new guides are suppressed during online sessions, portrait/gallery views and laps. No location guidance or hours are inferred for real-life visits.
