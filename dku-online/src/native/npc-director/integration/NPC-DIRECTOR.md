# NPC Director: placement, movement and branching dialogue

## Try it
1. Start the standalone NPC Lab. On Mac, open the extracted folder in Terminal and run `sh Start-NPC-Lab.command`. On Windows, run `Start-NPC-Lab.cmd`. Open http://127.0.0.1:4488.
2. Click **Import NPC JSON**, then choose **examples/Director - Three NPCs.json**.
3. At Academic Building choose Mei (stays), Rui (roams a route) or Lin (wanders inside a radius). The small map shows home, movement limits and current position. Pick a conversation, then click one of the player's replies to follow its branch. **End conversation** returns to the topic menu and resumes movement.
4. To add just one NPC, import **Director - One NPC.json**. To add a conversation to Mei without replacing the NPC, import **Director - Add a Conversation.json** after Mei exists. All examples are editable mock content, not authoritative campus news or directions.
5. **Edit NPC → Movement & branching dialogue (JSON)** lets you edit the two sections without editing project files. The normal authoring form still supports name, model, building, and simple one-step replies. Open the editor to export your roster as a backup.

## Three import shapes
- New or replacement NPC: `{"version":2,"npc":{…}}`.
- Roster: `{"version":2,"npcs":[…]}`. Stable NPC IDs merge; a matching ID in a roster import replaces that custom NPC. It does not touch default guides.
- Conversations only: `{"version":2,"npcId":"mei-library-guide","conversations":[…]}`. The NPC must exist. Matching conversation IDs replace those conversations; other conversations, model and movement stay unchanged.

Studio Edition v1 rosters still load. IDs, building and model references, coordinates and dialogue links are checked before changes are saved. Invalid files are rejected as a whole. Import the complete file or edit an existing NPC's two JSON fields; those fields take the bare object/array within the envelope.

## NPC fields

| Field | Meaning |
| --- | --- |
| `id` | Stable custom NPC ID; pick a new one to add another NPC. |
| `place` | Building or location ID from `integration/buildings.mjs`. |
| `cast` | Character ID from `assets/cast.json`. |
| `name`, `role` | Use `{"en":"…","zh":"…"}`. The name is required, role is optional. |
| `movement` | Optional object; `mode` and `home` are required if supplied. |
| `conversations` | An array of reusable conversation scripts; a player chooses a topic. |
| `lines` | Optional legacy simple-reply options; may be used instead of or alongside conversations. |

### Placement and movement
- `home: [x,y,z]` is a 3D spawn/standing point in the host's coordinate frame, in meters with Y up. Examples use **local demo coordinates**, not verified live-campus spawn points.
- `mode: "stay"` stays at home, with idle animation. No route is required.
- `mode: "roam"` walks from home through `waypoints: [[x,y,z],…]` in order. With `loop: true` (default) it goes home and repeats; `false` stops at the final point.
- `mode: "wander"` picks changing points on the home floor inside `radius` meters (default 3). It does not require waypoints.
- `speed` is meters per second (default 1.15); `pause` is seconds at home and between destinations (default 1). Moving pauses while the conversation is open. The reduced-motion setting disables automatic 3D movement in the web preview. The stage visually fits paths into a small area; the top-down map shows the path's relative shape. Web preview motion is horizontal; vertical scene geometry and obstacles belong to the integration.
- Set no more than 32 waypoints, with speed 0.1–6, radius 0.25–50 and pause 0–60.

### Conversations
Each conversation has `id`, `title`, `start` (the first node ID), and `nodes`.
Each node has `id`, `say` (full spoken/subtitled text), optional `hint` (short overhead bubble), optional `gesture` (`greet`, `guide`, `info`, `reminder`), and `choices`. A choice has `label` (what the player clicks) and `next` (node ID, or `null` to end). An empty `choices` list leaves the last line on screen until End conversation. Branches can rejoin or return to a previous node. Each node must be reachable from `start`. Text is plain text, never executable instructions. English strings or `{en, zh}` are accepted in conversation text fields; a missing translation falls back to the available text.

## Later integration
- Web: `src/director.mjs` exposes the data validator, conversation state machine and preview movement. `createMovement` shows straight-line behavior only. Do not drive live campus movement with it. Resolve authored home/waypoints in the actual loaded scene, project wander targets onto the walkable area, and use the host's navigation and obstacle logic. Keep NPCs clear of doors, stairs and routes. Chicken201 was not modified.
- Godot: `npc_interaction/npc_behavior.gd` consumes one validated/exported NPC record. Use `configure(record, seed)`, then `start(id, locale)`, `choose(zero_based_index)`, and `close()`. Route the returned gesture to the existing conversation modifier. Call `advance_clock(delta)` and pass approved `movement_target()` to NavigationAgent3D; call `arrived(position)` once the agent reaches it. A null target means stop/hold, including during dialogue. Put a timeout/replanning policy in the live host for unreachable targets. `tick_preview()` is just a collision-free test helper. Web and Godot use independent wander sequences within the same authored radius.
