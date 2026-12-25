# Edit the campus NPCs

The editable roster is [characters.json](characters.json). Each of the 26 guides has a stable ID, a display name, a distinct model from the [43-character pack](../../../asset-packs/43%20character%20and%20animation%20pack/cast.json), a home, movement settings and a profile with a daily schedule. The build fills in default conversations. The older `npc-defaults.json` beside this file is a snapshot. Editing the generated Web pack directly will lose changes at the next build.

## Try a change without rebuilding

1. Save the following as a UTF-8 JSON file. Change the two replies or the character model.
2. Open [the campus](http://127.0.0.1:8092/native/), enter the game and open **Today → Campus NPCs → Import NPC JSON**. You can also import the whole roster. The current browser keeps your overrides.
3. Walk up to Mei at South Gate. Press **Q → Chat**, then ask about rain. This example turns off online generation for Mei. The same keyboard controls and authored choices work with the API off.
4. Use **Download all characters** to export complete version 2 records including placement and conversations. **Export my NPCs** only includes overrides. These exports exclude player memory and credentials. In [NPC Studio](http://127.0.0.1:8092/native/npc-director/editor.html), choose a building and **Edit guide → Personality, routine & dialogue** to edit or remove a saved override. Use the campus import for final route validation.

```json
{
  "version": 3,
  "characters": [
    {
      "id": "guide-south-gate",
      "cast": "cozy-knitwear",
      "profile": {
        "ai": false,
        "memory": true,
        "personality": {
          "en": "Warm, observant student photographer. Give one specific suggestion.",
          "zh": "热情细心的学生摄影师，喜欢给出一个具体建议。"
        },
        "replies": [
          {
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
| `profile.personality` | Style and motivation for generated dialogue. |
| `profile.interests` | First-person hobby answer, also used for local chat. |
| `profile.greeting`, `returning`, `fallback` | First and repeat greetings for the hello node, plus a local answer when no topic matches. |
| `profile.replies` | In order of priority, up to 40 keyword groups with authored answers. Matching is case-insensitive. The matching answer also provides context for online chat. |
| `profile.ai`, `memory` | Each defaults to true. Set either to false to disable it for this person. |
| `profile.schedule` | Up to 24 stops sorted by time. Each has `at` in 24-hour HH:MM format, `activity`, and optional `destination` and `speed` fields. |

## Travel and memory

Each guide has five scheduled stops, including two indoor visits. Open **Today → Campus NPCs** and select a guide to see their current position, model, departure times, destinations and speeds. One game minute takes five seconds of active play. Time pauses in menus and conversations. At South Gate, use **Advance campus clock** to set the time to **10:00**. Close the menu to follow Mei to the Library. She heads back at noon, leaves for the Visitor Center at 15:15 and heads home at 17:55. Advancing the clock changes the target and the guide walks there from their current position.

Here is one stop from Mei's `profile.schedule`. Edit it in the full array to keep the other four stops.

```json
{
  "at": "10:00",
  "activity": { "en": "Reading in the Library", "zh": "在图书馆阅读" },
  "speed": 1.15,
  "destination": { "scene": "library", "x": 145, "y": 90 }
}
```

- To choose a destination, stand at a clear spot in the game and open **Today → Campus NPCs → Use my position as a destination**. Copy the object into `destination`. It uses **map tiles**. The separate `movement.home` and `movement.waypoints` arrays use **world metres**.
- Set `"destination": "home"` to return to the guide's post and resume local movement. An activity-only schedule keeps the usual patrol.
- Set `speed` per trip from 0.1 to 6 metres per second or omit it to use `movement.speed`. Try 2.75 for a run.

The single-player Web campus uses walkable routes and doors across 23 standard indoor scenes. A blocked route waits and retries. The special Academic Building tour and separate 31-building interior viewer use different coordinate systems and remain outside this feature.

Memory is local to the browser and player. It records encounter counts and an explicit quiet or group study preference. Try “I prefer quiet places” and then “Do you remember what I like?” It does not store full transcripts. Future changes to the roster should keep existing IDs to retain encounters.

## DeepSeek and offline use

The local Web launcher uses [npc_server.py](../../../tools/native/npc_server.py). On this PC the launcher reads a private file path outside the project. On another machine, point `DKU_DEEPSEEK_KEY_FILE` at a private file containing a single key, or set `DEEPSEEK_API_KEY` in the server environment. Keep keys out of all character files, chat and browser code. Start the built site with `python tools/native/npc_server.py` from the repository root. The server is bound to 127.0.0.1 on port 8092.

**DeepSeek on** sends only typed submissions, up to two previous online exchanges in that conversation, and a short character card including relevant memory and campus context. Click the switch to choose **Offline** before sending anything. This setting persists on this browser. Ordinary dialogue choices, walking, scheduling and memory do not use tokens. **Listen** uses existing device voices when available.

The local proxy accepts at most six provider requests per rolling minute and 60 per server run. It allows one simultaneous request, caps output at 140 tokens and waits one minute after a provider failure. No automatic retries. Turning chat off or closing the conversation ignores late answers. A request already sent may still be billed. Offline chat uses authored subjects and keyword matching. It cannot generate arbitrary new answers. The free-text feature runs in the Web campus. The standalone Studio previews authored dialogue. Godot and multiplayer do not use this local chat service.

## Verification

- `node tests/native/npc-life.mjs` simulates a day for the shipped roster and checks all 130 stops, 52 indoor visits, door crossings and returns home. It also checks pack identity, memory, imports and fallback responses against a built Web campus.
- `node tests/native/npc-retarget.mjs --built` tests the 43 deployed rigs, 301 clips and 258 gestures.
- `python tests/native/npc_server_test.py` checks the server without reading a real key or calling DeepSeek.
