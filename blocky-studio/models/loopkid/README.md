# LoopKid 3D parts (exported from the video engine)

LoopKid is the mascot of the user's LoopKid channel. These files are exported from the blocky video engine
(`scripts/model-export/run.mjs projects/radio/cast.json loopkid models/loopkid`), so they match the videos exactly.

| File | What it is | Origin |
|---|---|---|
| `loopkid_head.glb` | head with face (white skin, big shiny eyes, small smile) plus the cap | bottom of the head (the chin) |
| `loopkid_cap.glb` | only the cap: rounded lime-green aviator cap with a centre seam, brown goggles with orange lenses on the forehead, dark green ear flaps | same as the head (the chin) |
| `loopkid_katana_drawn.glb` | one drawn katana: black grip with white diamond wrap, black round guard, slightly curved steel blade | middle of the grip (where the hand holds it); blade points along -Z (glTF) |
| `loopkid_katanas.glb` | the two sheathed katanas he wears at his left hip | body coordinates (feet at 0) |
| `loopkid_full.glb` | the whole blocky video character in rest pose (reference only, not a Roblox rig) | between the feet |

Units: 1 glTF unit = 1 Roblox stud. The head is 1.2 studs tall and 1.2 wide, like a standard Roblox head.

## For animating LoopKid in Blender with `animate-roblox-characters`

The rig must be an authentic Roblox R15 character from Roblox Studio (the user's avatar wearing the LoopKid clothes:
black vest over a white shirt, black tie, white sleeves with black cuffs, dark trousers, white boots). The user does not
have LoopKid's head and cap as Roblox items, so:

- Animate the real R15 rig as the skill requires. The animation moves only joints; the head's look does not change it.
- For the preview GIF only, import `loopkid_cap.glb` (or `loopkid_head.glb` to replace the visible head mesh) and
  parent it to the Head part/bone so it follows the animation. Keep it in an export-excluded collection, and scale it
  to the rig's head (1 stud = the rig's verified `scene_units_per_stud`).
- For a sword attack, import `loopkid_katana_drawn.glb`, parent it to the right hand (RightHand), with the grip in the
  fist and the blade pointing forward out of the hand. Also keep it out of the animation export.
