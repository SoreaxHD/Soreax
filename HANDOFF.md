# Handoff: LoopKid videos (state of 2026-12-19)

Read this first in a new chat, then `engine-a/README.md`. The user writes German; answer in German.

## Standing rules from the user
- **Engine A (`engine-a/`) is the engine for every LoopKid video.** Portrait 1080×1920, one white word on screen at a
  time.
- **Voice:** Adam (ElevenLabs voice `s3TPKV1kjDlVtZbl4Ksh`, model `eleven_v4`) reads the whole script, dialogue
  included, sped up AND pitched up ×1.29 (like the Schutzengel video). The user sends a script starting with
  "In this Town..."; that line is voiced (a heading like "OUROBOROS — Part 1" above it is not).
- **With every finished video**, unasked: 5 title ideas starting "In this Town…" (mark a favourite) and three short
  hashtag lines, one each for YouTube (`#shorts` …), Instagram (`#reels` …) and TikTok (`#fyp` …), 4–5 tags each,
  **without `#loopkid`**.
- **Sound effects quiet:** each about −16 to −26 dB, mix mean about −21/−22 dB (`ffmpeg -i mix.m4a -af volumedetect`).
  No breathing bed, no loud effects at the start.
- **All characters in the same blocky model style** (the LoopKid model with `model: 'auto'` or a style); no mixed looks.
  The side cast still needs variety (own hair, face, outfit each).
- **No black end screen with text.** A "TO BE CONTINUED" is said by LoopKid in the scene.
- LoopKid's hair is filled in (no bald top) when his cap is off.
- Franchise characters (Gojo, Geto, Naruto …) only when the user asks; tell them the rights holder might object.
- Render on the graphics card: `GL=gpu`, 2 workers. **Never `GL=cpu`.**
- Use full absolute paths when naming files; send finished videos with the file-send tool.
- Commit to the session's working branch only, with `git -c user.name=Claude -c user.email=noreply@anthropic.com`.
  **Ask before every push; never push without a yes.**

## Episodes (all in `engine-a/`, render = `<folder>/out.mp4`, not in git)
| Folder | Story |
|---|---|
| `radio/` | 1 Radio |
| `angel/` | 2 Schutzengel |
| `sword/` | 3 The sword in the stone (King Alden), three ElevenLabs voices |
| `loop/` | 4 The 7:12 loop (Adam) |
| `refund/` | 5 Refund (Adam) |
| `duel/` | Every sword screamed the first time someone drew it |
| `ouroboros/`, `ouroboros2/`, `ouroboros3/` | Ouroboros parts 1–3 (the serpent around the kingdom; the king calls LoopKid his little brother) |
| `gojo/` | Nobody had ever touched Satoru Gojo (Gojo and Geto) |
| `naruto/` | Naruto's thousand shadow clones search for LoopKid |
| `laptop/` | God left his laptop open: EARTH.EXE (heaven, settings sliders, deleted characters) |
| `moon/` | A health bar above the moon; the moon was a prison; EARTH — 100 HP |
| `gfx/` | 10 s graphics test (golden-hour street, varied cast, LoopKid walks out of the sun); **the template for new episodes** |

Open point on `moon/`: the observatory shots are still dark and close; offer to brighten them if the user asks.

## Making a new episode (the routine)
1. **New folder:** copy `gfx/` (the upgraded engine, see below) to `engine-a/<name>/` (node_modules come along; otherwise
   `npm install`). Empty `audio/sfx.json` to `[]`.
2. **Voice (ElevenLabs MCP):** in flow `P2XNww26qdgYZQWOMqtC` call `creative_generate_speech` (voice above,
   `eleven_v4`, `generations_count` 1) with the script, then `creative_transcribe_audio` with `connect_from` = the
   speech node id. Poll `creative_get_flow_run_status`; download `media[0].url` to `audio/n1.mp3` and
   `words_download_url` to `audio/w1.json` with `curl -L`.
3. **Timing:** in `audio/build.mjs` set `PAUSES` = `[take, word as in the transcript incl. punctuation, nth occurrence,
   seconds]` (gap inserted before that word) to give the action room. `node build.mjs` writes `audio/sections.json`
   (every sentence in unsped seconds = the time base of `shots.js`), `words.json` and `mix.m4a`.
4. **Shots:** write the episode's props in an own module (like `moonlab.js`, `godlab.js`) and `shots.js`:
   `SHOTS = [[t0, t1, factory]]`, factory returns `{ scene, cam, always: true, filter, update(lt, t), overlay(g, lt, t) }`.
   Take sentence times from `sections.json`; `DURATION` = last time + a little.
5. **Check stills:** `bash engine-a/tools/sheet.sh <folder> <comma list of unsped times> <cols>` (run from
   `engine-a`, timeout ~900 s) writes `<folder>/st/sheet.jpg`. Fix, repeat.
6. **Sound effects:** `audio/sfx.json` = `[[name, unsped time, dB], …]`; `fx/<name>` = `audio/fx/*.wav` (bell blink
   boom cave cave2 cheer cracking eye gasp gasp2 glow heart hit hush march murmur poof1 poofs portal portalbig quake
   rain ring rip roar shatter stinger whisper wings); other names from `blocky-studio/sfx/` (bell_pop click
   clock_tick door_swish knock* money pop_b pop_c pop_soft radio_on radio_static riser riser_burst riser_fear
   transition whoosh_air whoosh_quick whoosh_short loading_* …). Rebuild, check the loudness.
7. **Render:** from `engine-a` in Git Bash: `GL=gpu ./render.sh <folder> 2` (background, 5–10 min). Contact sheet:
   `ffmpeg -i out.mp4 -vf "fps=1/2.6,scale=216:-1,tile=9x3" -frames:v 1 st/v/contact.jpg` (make `st/v` first).
8. Send `out.mp4`, titles and hashtags.

PATH for Git Bash: `/c/Program Files/nodejs` and
`/c/Users/SoRea/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin`.

## The graphics upgrade (gfx/, 2026-12-19; the user approved all of it)
- `main.js`: renders 1.5× and scales down, GTAO contact shadows, image-based fill light in every scene, 4K sun shadows,
  a colour-grade shader (no flat orange wash). `?v=old` renders the old look, `?night=1` the gfx test by moonlight;
  `render.mjs` passes extra page params from `Q=` (e.g. `Q=night=1 node render.mjs stills …`).
- Side cast: `person({...})` in `cast.js` (not `randomPerson`). Each gets its own drawn face (`face: <id>`, `faces.js`:
  eyes, brows, glasses, blush; `beard: 1` stubble, `2` full, `3` moustache, `4` goatee, `beardColor`), height `h`,
  build `wide`, hair incl. `ponytail`, `bun`, `afro`, `hat: 'beanie' | 'cap'`, `headphones`, `backpack`, `skirt`,
  `print` on the shirt (`stripes`, `star`, `heart`, `bolt`, `smile`, `plaid`, `hoodie`, `number:7`, `text:TOWN`) and
  props in the hands (`holdR`/`holdL`: `phone`, `cup`, `bag`, `paper`). `clothes.inner` must stay close to `top`
  (it colours the sleeve cuffs too).
- Side characters get a smooth head: the model head has LoopKid's eye creases, which showed as "invisible glasses"
  on every drawn face. LoopKid keeps his own head and face. No 3D beard blocks (`addBeard`/`addStubble`) on model
  characters: draw beards into the face.
- Model characters have elbows, knees and a chest: `ch.foreL/foreR/shinL/shinR/chest`; poses `stand(ch, t, k,
  'phone'|'cup'|'paper'|'pockets')`, `talk`, `wave`, `shrug`, `walk2` (knees), `lookAt(ch, point, amount)`.
  Bone slots: `ch.handL/handR` (props follow the hand), `ch.chestSlot` (prints).
- `ambient.js`: `dust`, `birds`, `leaves` (push their update into `scene.userData.tick`), `night(scene, {lamps})` for
  night scenes (moon key + rim + warm lamp pools) and `faceFill(scene)` so faces never go black.
- Camera: `cam.userData.aperture`/`maxblur`/`focus` per frame (rack focus, focus pulls); portraits for close-ups.
- Portrait framing: the model head is big; a medium close-up needs ~7 units distance at fov 30, a group of two ~12.

## Engine notes learned the hard way
- `SPEED` 1.29: shot times are unsped seconds; a still at video time = unsped / 1.29.
- `main.js` calls `update(lt, t)` then `life(ch, t)`, which adds noise to the pose: reset poses every frame.
  Expressions: `ch.expr = 'angry' | 'confused' | 'grin' | 'happy' | 'neutral' | 'scared' | 'shock' | 'shy' | 'smile' |
  'smirk' | 'talk' | 'worried'`.
- Bloom threshold 0.88: keep bright unlit (`toneMapped: false`) things at about `#d2d2d2`, or they blow out.
  Sprites in the sky or as UI need `fog: false`.
- Model characters: props are never children of an arm (scaled groups); place them at the hand point
  `wpos(arm, 0, -1.8, 0.35)`. Arm `rotation.x` negative = forward/up, head `rotation.x` negative = look up. Recolour a
  model arm by cloning its mesh material with `map = null`. LoopKid preset `LKO` in `ninja.js`; crowds
  `randomPerson(seed)`; beards `addBeard` in `world.js`.
- `buildTown(scene, { night })` puts parked cars at x ±2.55: hide them near the camera (`userData.car`), they block
  low shots. Interiors need a strong hemisphere light, or they render black.
- Screen inserts (laptop, recorder): keep the camera far enough back (fov 50, distance ≥ ~4.9) or the UI is cropped.
- `render.mjs` prints page warnings as "PAGE warning"; use them to debug positions.
