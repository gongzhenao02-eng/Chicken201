# Campus NPC review

The shipped Web roster completed all 130 scheduled stops, including 52 indoor visits across 23 scenes. Imports now check the complete journey, including doors, travel time and the overnight leg.

## Changes in the local Web build

| Finding | Change | Check |
| --- | --- | --- |
| Studio could show a different person from the one being edited. Several guides also share a first name. | The directory combines the shipped roster and saved overrides by ID. A portrait, home station and direct Studio link identify the selected person. The classic preview remains available. | Open Mei at South Gate, search for Mei, then verify the selected model, greeting and editor record. |
| The timetable put coordinates, model IDs and speeds alongside every activity. | The day view highlights the current activity and shows where the guide is going. **Edit & import** holds the technical details, file controls and position copier. | Switch guides, advance to the next stop and verify the highlighted activity. |
| A profile import could restore an older position while walking. | Edits with unchanged movement settings preserve the current position. If stops change, the guide plans again from that position. | Change a guide's interests during a walk and check the next movement step. |
| A switch of player profiles could retain patrol state. | Reloading a player resets the patrol, clock and save timer before applying saved locations. Malformed location coordinates fall back to home. | Check encounter isolation between guest and another profile. |
| The clock formatted a date and searched every schedule every frame. | Reuse the formatted minute and each guide's target until the minute changes. Local patrols pause during conversations. | Simulate a full day and separately check the midnight boundary and clock jumps. |
| A failed model request could leave an invisible guide indefinitely while nearby. | Retry loading the model after 15 seconds. Failed motion and gesture requests can be attempted on subsequent loads. | Reviewed the retry path in `actors.mjs`. A prolonged asset outage still needs a dedicated browser test. |
| Switching languages could erase Studio's speech bubble and interrupt dialogue. | Translation targets action buttons and preserves the active speech bubble. | Switch from English to Chinese during a conversation, then edit and save the guide. |
| Switching between choices and chat discarded a draft. | Keep the draft and up to 12 turns until the player closes the conversation. Each guide has two personal questions in English and Chinese. | Disconnect the browser after loading the campus, select a topic, send messages and switch tabs. |

## Follow-up fixes

### Movement

[Local avoidance](../dku-online/src/native/npc-director/src/crowd.mjs) indexes walkers by scene and nearby cells. Guides yield or step aside and look for a short local path when other guides block the way. The navigation graph stays unchanged. A shared doorway has a 0.45 second gap between transfers. Meeting points use nearby standing places. The renderer prioritizes the current conversation partner and nearest interactive guide among the seven visible models.

In the 0.1 second full-day simulation, seven pairs previously came within 0.55 m. The closest pair passed within 0.007 m. With avoidance enabled the closest pair stayed 0.624 m apart. Ten guides assigned to the same Library destination reached it and returned home at simulation steps of 0.06, 0.10 and 0.12 seconds. Their routes stayed on the walk mask.

A pin describes a meeting area. Standing places can extend several metres around a crowded pin. When there is no open space, a guide can wait or miss a tight departure. Ten copies of a guide with identical home coordinates also spawned at distinct walkable positions. The movement tests cover NPCs interacting with one another. They do not add collision to the human-controlled player.

### Authoring and recovery

[Journey validation](../dku-online/src/native/npc-director/src/journey.mjs) measures every scheduled trip on the same graph and walk mask used by the Web game. Studio exposes **Check route** and validates before saving. Invalid imports leave the previous roster untouched. Startup skips damaged records individually and offers the original local roster for repair. The estimated travel times are for an unobstructed walk. Crowds, patrol detours and player clock jumps can add time.

### Memory

[Memory](../dku-online/src/native/npc-director/src/memory.mjs) stores a nickname, subject, hobby, favorite place, study preference, encounter count and last conversation time and scene. Each player's record is keyed by guide. The **Memory** view supports selective deletion and reset. Recognized memory statements and recall work offline. See the [examples](../shared/campus/npc/README.md#long-term-memory).

## Optimization plan

| Priority | Proposed change | How to decide whether to keep it |
| --- | --- | --- |
| 1 | Benchmark busy doors with 26, 50 and 100 guides. Log wait times, missed departures, path searches and 95th-percentile frame time on desktop and mobile. | Establish a baseline on real devices. Compare changes against the same routes, camera and time step. Keep the full-day and simultaneous arrival tests green. |
| 2 | Move large roster checks into a Web Worker and show validation progress. Reuse paths for identical legs and invalidate them when the map changes. | Measure main-thread stalls during a 200-guide import. Target no validation task longer than 50 ms on the main thread. Require the same rejected IDs and trip estimates as the synchronous validator. |
| 3 | Give frequently used entrances explicit waiting positions and compare alternate doors when a queue forms. | Measure the longest wait on opposing flows through a busy entrance. Preserve the separation and speed checks and verify nobody is routed through walls. |
| 4 | Add a map preview of the selected trip in Studio, with transfer markers, time available and expected arrival time. | An author should be able to identify and correct an impossible trip without opening the game. Compare the preview with the simulator on a representative indoor trip and a midnight return. |
| 5 | Evaluate shared schedules separately for Godot and multiplayer. | Godot currently accepts versions 1 and 2. Before enabling multiplayer, define server ownership of positions, shared clock behavior and reconnect rules. Test two clients across a door transition. Player memories should stay private. |

## Verification scope

- The built Web verification suite passed, including 413 navigation checks and the offline resource list. The asset checks covered 43 uploaded rigs, 301 clips and 258 gesture checks.
- [NPC life tests](../tests/native/npc-life.mjs) exercise the full day, profile edits, saved memory, malformed imports, bilingual replies and portrait coverage.
- [Browser tests](../tests/native/npc-ui.cjs) use a fresh Chromium profile and disable the network during chat. Desktop and phone-sized viewports were checked. Physical mobile devices, multiplayer and a Godot playthrough were outside this run.
- [Editing instructions](../shared/campus/npc/README.md) cover the JSON format, offline dialogue, test commands and portrait generation.
