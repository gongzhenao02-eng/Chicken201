# NPC Studio

Open the standalone Lab, pick a location, and choose one of these:
- **Add NPC** for a new character. Name them, enter a role or purpose, and choose their model.
- **Copy guide** to start with the location’s four default answers and gestures. The default guide stays unchanged.
- **Edit NPC** once you select a custom character. Update their name, role, location, model, or any dialogue option.

For each dialogue option, write the **button label** the player clicks, **what the NPC says**, and optionally a **short overhead bubble**. Pick Wave, Point, Explain, or Nod. Use **Add dialogue option** as needed. One language is enough; the second can be filled in later. **Save and preview** switches directly to that NPC, including when you chose another location.

There is no one-character-per-building limit. A building can have its original guide, a club host, and a separate volunteer, for example. Choose between them with the NPC dropdown. Browser storage is local to this browser and URL. Use **Export NPCs** to back up or share your work; **Import NPCs** merges by ID and never overwrites the shipped guides. Try importing `examples/custom-npcs.json` for two sample Academic Building characters. Defaults can still be edited through their separate **Customize** form.

## For later game integration

`src/authoring.mjs` exports the validated data store; any exported pack is a small versioned JSON object. Custom NPC IDs are independent of location IDs. A location is a directory assignment, not a world spawn position. Give custom NPCs authored, collision-checked spawn positions when you integrate them, and use the host's existing proximity and interaction handler. This build does not install an editor in native Godot or change Chicken201.

The revised gesture data avoids wrist-only rotations. Hands follow the forearms while elbow movement supplies the accents. A palm-direction guard limits excess wrist flex during active gestures and restores the original pose afterward. The Web and Godot adapters use the same updated data. This does not introduce finger tracking or lip sync.
