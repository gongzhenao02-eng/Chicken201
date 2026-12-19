# Conversation and interaction motion

In the standalone NPC Lab, **Say hello** plays a wave, **Show me the way** plays a point, **What’s here?** plays a small explanatory hand gesture, and **Any reminders?** adds a nod and hand accent. The NPC turns toward the viewer at the start of an interaction and settles into a listening pose. **Listen** reads through an installed voice; the speaking loop starts only when the device begins speech, then it returns to listening. Word-boundary events add a light head accent where supported. **End conversation** clears the cue. Reduced-motion browsers skip the added movement.

The upper-body gesture layer works over the separate original idle/walk/run/sit clips. It does not overwrite lower-body motion or move feet. In the standalone preview, initiating a conversation while the NPC is demonstrating walk/run returns it to idle. The three mascot GLBs have no skeleton; they use a gentle whole-body reaction in the browser, not humanoid gestures. The supplied characters have no jaw or viseme controls; this gives speech-timed body performance, not lipsync. The directional gesture in the preview is illustrative; the existing map marker identifies the actual destination.

## Web

`createConversationLayer({actor,rigRoot,reference,data,mascot})` is exported by `src/conversation-motion.mjs`. Read `assets/gestures.json` once. `reference` is a stable Node / Group with +Y up and +Z toward the person the actor faces. Keep the host responsible for proximity and actor facing. Every animation tick:

```js
layer.restore();              // remove the previous frame’s procedural offsets
animationMixer.update(dt);    // play the original base motion
layer.apply(dt, reducedMotion, amount); // defaults to full strength
```

Use `layer.begin(intent)`, `layer.speaking(true|false)`, `layer.emphasis()` for optional audio word boundaries, and `layer.close()` on conversation exit, distance loss, or scene change. The shared runtime does not grab input, modify movement controls, or automatically play audio.

## Godot 4

Use the included converter if your imports require expanded Meshopt GLBs. Copy `godot/npc_interaction/` and `assets/gestures.json` into your project. Attach one modifier as a direct child of each NPC’s `Skeleton3D` (tested in Godot 4.8):

```gdscript
const Gesture = preload("res://npc_interaction/conversation_gesture.gd")

func install_gesture_layer(actor: Node3D, skeleton: Skeleton3D):
    var layer := Gesture.new()
    skeleton.add_child(layer)
    var json = JSON.parse_string(FileAccess.get_file_as_string("res://assets/gestures.json"))
    layer.configure(json, actor) # The supplied actors face +X by default.
    return layer
```

The host invokes `begin("greet" | "guide" | "info" | "reminder")`, `speaking(true)` when voice begins, `speaking(false)` when it ends or is cancelled, and `clear()` on conversation close. Set `enabled = false` for reduced-motion settings. The modifier runs after the base AnimationPlayer. It does not include native voice plumbing, retargeted base AnimationPlayer setup, or a mascot adapter; those stay with the game host. Place, rotate, and gate the NPC through the existing interaction system instead of adding new interaction listeners that might compete for player input.

No changes have been pushed to Chicken201.
