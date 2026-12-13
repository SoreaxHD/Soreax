# Handoff: LoopKid videos (state of 2026-12-12)

Read this first in a new chat. The user writes German; answer in German.

## Decisions by the user
- **Engine A (`engine-a/`) is the engine for every LoopKid video.** See `engine-a/README.md`.
- The hero is always LoopKid, the user's own Roblox model (`engine-a/radio/LoopKid.fbx`; the originals are in
  `blocky-studio/models/loopkid_roblox/`).
- The side cast must show **variety**: every character its own hairstyle, drawn face with expressions and outfit,
  in the LoopKid model style; the little brother smaller. Two renders where everyone was the recoloured LoopKid
  (same hair, face and suit) were rejected as "kompletter Müll".
- Streets: the sunny suburb, roads a bit wider; few people in the background.
- The user records the voice and supplies the music; videos are portrait, one white word on screen at a time.

## Done
- Radio (episode 1) in Engine A with the model cast: `engine-a/radio/` (render: `engine-a/render.sh radio`).
- Radio also in the skill engine (`blocky-studio/`, project `projects/radio`), same cast idea
  (`modelStyle` with `face`, `hair`, `parts` in `projects/radio/cast.json`). Kept as the second option.
- Skill `animate-roblox-characters` saved in `.claude/skills/`; it needs Blender MCP and Roblox Studio on the
  user's own PC (not available in a cloud session).

- Schutzengel (episode 2) remade in Engine A with the model cast (`engine-a/angel/`, render `angel/out.mp4`,
  56.6 s, not in git): own STYLES for dad, mom, man, officer, mayor, girl; crowds and angels on `model: 'auto'`;
  caps, sash, life jacket, wings and halos on `headSlot` / `torsoSlot`. LoopKid stays kid-sized (0.8) in this
  episode because its shots are framed for that (in Radio he is full size).

- Das Schwert im Stein (episode 3) in Engine A: `engine-a/sword/` (render `sword/out.mp4`, 42.6 s, not in git). Script
  from the user; voices generated on ElevenLabs (narrator = the user's Schutzengel voice "Adam", LoopKid "Geno", Alden
  "Valf"; the user picked the narrator and asked for other ElevenLabs voices for the speaking roles). LoopKid full size.

## Next
1. Ask the user for feedback on the Schwert, Schutzengel and Radio renders before changing the look further.

## Rendering
- On the user's Windows PC (`E:\Soreax`): Node, ffmpeg and Playwright Chromium are installed; run `render.sh` from
  Git Bash with Node and ffmpeg on the PATH (see `engine-a/README.md`). It renders on the RTX 4060 Ti (`GL=gpu`,
  2 workers): Schutzengel in about 2 minutes. Do not use `GL=cpu` there: it pins the CPU at 100 % for 25 minutes.
- On a cloud machine: no GPU, renders run on software GL. Engine A takes about 30–40 minutes for 51 s with 4 workers.
- Use full absolute paths when naming files to the user; send finished videos with the file-send tool.
- Commit and push to the session's working branch only.
