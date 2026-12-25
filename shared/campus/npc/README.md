# Edit the campus NPCs

The editable roster is [characters.json](characters.json). Each of the 26 guides has a stable ID, a display name, a distinct model from the [43-character pack](../../../asset-packs/43%20character%20and%20animation%20pack/cast.json), a home, movement settings and a profile with a daily schedule. The build fills in default conversations. The older `npc-defaults.json` beside this file is a snapshot. Editing the generated Web pack directly will lose changes at the next build.

## Try a change without rebuilding

1. Save the following as a UTF-8 JSON file. Change the reply or the character model.
2. Open [the campus](http://127.0.0.1:8092/native/), enter the game and open **Today → Campus NPCs → Edit & import → Import NPC JSON**. You can also import the whole roster. The current browser keeps your overrides.
3. Walk up to Mei at South Gate. Press **Q → Chat**, then ask about rain.
4. Use **Download all characters** to export complete version 2 records including placement and conversations. **Export my NPCs** only includes overrides. These exports exclude player memory. In [NPC Studio](http://127.0.0.1:8092/native/npc-director/editor.html), search by guide or building and choose **Edit NPC → Personality, routine & dialogue** to edit or remove a saved override. Use the campus import for final route validation.

```json
{
  "version": 3,
  "characters": [
    {
      "id": "guide-south-gate",
      "cast": "cozy-knitwear",
      "profile": {
        "memory": true,
        "personality": {
          "en": "Warm, observant student photographer. Give one specific suggestion.",
          "zh": "热情细心的学生摄影师，喜欢给出一个具体建议。"
        },
        "replies": [
          {
            "label": {"en": "Rainy days?", "zh": "下雨呢？"},
            "keywords": ["rain", "umbrella", "下雨", "雨伞"],
            "say": {
              "en": "Try photographing the gate reflected in a puddle. Keep your lens dry!",
              "zh": "可以试试拍水洼里的校门倒影。记得别让镜头淋湿！"
            }
          }
        ]
      }
    }
  ]
}
```

A version 3 entry merges by ID. Omitted fields keep the existing values. A supplied array replaces its previous array. For a project-wide change, edit the matching entry in `characters.json` and run `Start-DKU-Web.cmd rebuild` on this machine. Browser overrides take precedence over rebuilt defaults. Reimport a full record or delete its override in Studio to use the updated default. Use **Download guide JSON** for a complete template when creating a new character. Give the copy a new ID and a different walkable home.

## Character fields

| Field | Effect |
| --- | --- |
| `id` | Stable identity for overrides and encounters. Never reuse a different person's ID. |
| `name`, `role` | Text or an object with `en` and `zh`. One language is enough. |
| `cast` | An ID from the pack. The model, rig, animation donor and gestures come from the build. Use `cozy-knitwear`, `cardigan-and-tote`, or `hoodie-and-jeans` to try Mei, Lin or Rui's look. |
| `place`, `scene`, `movement` | Guide station, initial scene and movement settings. Standard modes are `stay`, `wander` and `roam`. Movement home and waypoints use world metres `[x,y,z]`. |
| `conversations`, `lines` | Branching dialogue and direct choices. Use version 2 exports as templates. These options always run locally. |
| `profile.personality` | Notes for authors on voice and motivation. |
| `profile.interests` | First-person hobby answer, also used for local chat. |
| `profile.greeting`, `returning`, `fallback` | First and repeat greetings for the hello node, plus a local answer when no topic matches. |
| `profile.topic` | Short title for the personal branch in the standard campus tour. It opens with `interests`. |
| `profile.replies` | Up to 40 keyword groups with authored answers. Give a reply a bilingual `label` to make it selectable. The first six labels appear under the personal topic and the first two also appear as chat suggestions. |
| `profile.memory` | Set to false to disable memory for this guide. |
| `profile.schedule` | Up to 24 stops sorted by time. Each has `at` in 24-hour HH:MM format, `activity`, and optional `destination` and `speed` fields. |

## Travel and memory

Each guide has five scheduled stops, including two indoor visits. Open **Today → Campus NPCs** and select a guide by name and home station. The portrait comes from the same rig as the walking character. **Next stop** advances the campus clock to that guide’s next scheduled activity for everyone. Open **Edit & import → Route coordinates and speeds** to see the model ID, current coordinates and speeds. **Open NPC Studio** opens the selected guide directly. One game minute takes five seconds of active play. Time pauses in menus and conversations. At South Gate, use **Advance campus clock** to set the time to **10:00**. Close the menu to follow Mei to the Library. She heads back at noon, leaves for the Visitor Center at 15:15 and heads home at 17:55. Advancing the clock changes the target and the guide walks there from their current position.

Here is one stop from Mei's `profile.schedule`. Edit it in the full array to keep the other four stops.

```json
{
  "at": "10:00",
  "activity": { "en": "Reading in the Library", "zh": "在图书馆阅读" },
  "speed": 1.15,
  "destination": { "scene": "library", "x": 145, "y": 90 }
}
```

- To choose a destination, stand at a clear spot in the game and open **Today → Campus NPCs → Edit & import → Use my position as a destination**. Copy the object into `destination`. It uses **map tiles**. The separate `movement.home` and `movement.waypoints` arrays use **world metres**.
- Set `"destination": "home"` to return to the guide's post and resume local movement. An activity-only schedule keeps the usual patrol.
- Set `speed` per trip from 0.1 to 6 metres per second or omit it to use `movement.speed`. Try 2.75 for a run.

The single-player Web campus uses walkable routes and doors across 23 standard indoor scenes. A blocked route waits and retries. The special Academic Building tour and separate 31-building interior viewer use different coordinate systems and remain outside this feature.

### Route checks and crowds

Choose **Check route** in the guide editor before saving. The Web importer and Studio use the same walk mask, scene transitions and route planner. The check covers the trip from home to the activity in effect at 08:00, each scheduled leg, and the return to the first stop after midnight. Trips use the destination stop's speed. An activity without a destination does not interrupt the previous trip. The preview gives metres and nominal campus minutes. Leave a buffer for delays at doors and for guides that wander from their posts. Advancing the clock skips the intervening simulation, so a guide can be farther from a destination than the original timetable assumes.

A failed file import leaves the existing roster intact. When loading a previously saved roster, the game skips invalid records and lists the affected IDs. Choose **Edit & import → Download original saved roster** to recover the previous data and repair the reported entries. A new save keeps the original data under `dku-npc-authoring-v1.recovery` in browser storage. If the browser cannot save that backup, the new changes remain session-only.

Guides aim to keep 0.62 metres of clearance between their centres. They yield, steer around each other and use doors at least 0.45 seconds apart. Guides meeting at the same pin can stand beside one another. When multiple guides share a home, the game looks for a nearby open spot without rewriting the JSON. For predictable placement, assign separate homes and avoid marking a meeting point directly in a doorway.

### Long-term memory

Memory is local to this browser, player and guide ID. Open **Today → Campus NPCs → Memory** to view the conversation count, time and scene of the last interaction and any saved facts. Use **Forget** beside a single fact or **Clear memory** for the whole record. Keep stable guide IDs to retain encounters. Set `profile.memory` to `false` to disable recall and new records for a guide.

| Say this in chat | Ask later |
| --- | --- |
| Call me Kai | What’s my name? |
| My major is physics | What do I study? |
| I enjoy photography | What is my hobby? |
| My favorite place is the Library | What is my favorite place? |
| I prefer quiet places | Do you remember what I like? |
| 我叫小凯 | 我叫什么？ |
| 我的专业是物理 | 我的专业是什么？ |
| 我的爱好是摄影 | 你记得我的爱好吗？ |

A later statement replaces the earlier value for that fact. Use short phrases and avoid sensitive details. Recognized declarations and memory questions run locally. Each guide remembers only the listed facts and encounter details on this device.

## Local chat

Press **Q** near a guide. In the standard tour, choose **3** for their hobby, then a follow-up. Find tips under **What’s here?** Select **Chat** to type or tap a suggestion. Try “What are your plans?” or “你今天有什么安排？” for schedule information. **Listen** uses a matching device voice when installed.

Typed chat uses authored replies, memory and the schedule. Exact question labels work in both languages. Other questions use matching keywords or a fallback. The panel keeps the latest 12 exchanges and your draft until you close it. The Web campus and Studio share personal topic choices. Free typing is available in the Web campus.

## Verification

- `node tests/native/npc-life.mjs` simulates a day for the shipped roster and checks all 130 stops, 52 indoor visits, door crossings and returns home. It checks 52 bilingual replies, portrait coverage, pack identity, memory, edits during a walk, midnight rollover, imports and ten guides visiting the same Library pin at three simulation step sizes.
- `node tests/native/npc-retarget.mjs --built` tests the 43 deployed rigs, 301 clips and 258 gestures.
- With Playwright and Chromium installed and the built campus running locally, `node tests/native/npc-ui.cjs` checks the timetable, import, chat and Studio with the network disabled during chat.

## Portraits

The Web client uses a single transparent portrait sheet for the 43 animated models and two optional mascots. After changing the pack, rebuild and launch the local campus, then run `node tools/native/npc-assets/portraits.cjs` with Playwright and Chromium installed. This renders the models with the Studio shader and idle animation. Rebuild again to include the new sheet and index in the offline manifest.
