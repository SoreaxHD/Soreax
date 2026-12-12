"""Writes story.json for the radio episode. Run: python projects/radio/make_story.py"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
RADIO = [-4, 3.5, -8.8]


def yaw_to(frm, to):
    return round(math.degrees(math.atan2(to[0] - frm[0], to[1] - frm[1])))


def push(pos, target, k=0.1, fov=47, ease="linear", shake=None):
    """a slow push-in: the camera moves k of the way toward its target over the shot"""
    p1 = [pos[i] + (target[i] - pos[i]) * k for i in range(3)]
    c = {"fov": fov, "keys": [{"u": 0, "pos": pos, "target": target}, {"u": 1, "pos": p1, "target": target, "ease": ease}]}
    if shake:
        c["shake"] = shake
    return c


def move(p0, t0, p1, t1, fov=47, ease="easeOutQuad"):
    return {"fov": fov, "keys": [{"u": 0, "pos": p0, "target": t0}, {"u": 1, "pos": p1, "target": t1, "ease": ease}]}


def A(ch, pos, yaw=None, faces=("neutralTalk",), clips=(), **kw):
    a = {"character": ch, "pos": pos, "faces": []}
    if yaw is not None:
        a["yaw"] = yaw
    for i, f in enumerate(faces):
        a["faces"].append({"f": 0, "v": f} if i == 0 else ({"word": f[0], "v": f[1]} if isinstance(f, tuple) else {"f": 0, "v": f}))
    if clips:
        a["clips"] = [dict(c) for c in clips]
    a.update(kw)
    return a


BED = dict(set="bedroom", look="BEDROOM_NIGHT")
ARC = dict(set="arcade", look="ARCADE_NEON")
STREET = dict(set="suburb", look="SUBURB_DAY")
FRONT = dict(set="arcadeFront", look="DAY_SUN")
PULLED = {"claw": {"pulled": 1}}
WALK = [{"clip": "walk", "at": -100}]
DOPPEL = A("loopkid", [0, -21.3], 0, ("blank",), blink=False)

shots = []


def S(id, cue, base, actors, camera, **kw):
    s = {"id": id, "cue": cue, **base, "actors": actors, "camera": camera}
    s.update(kw)
    shots.append(s)


# 1 In this town,
S("town", 0, STREET, [A("mom", [-4, -14], 160), A("neighbour", [3, -22], 200),
                       A("walker1", [8.5, -26], 180, ("dotSmile",), clips=WALK, to=[8.5, -28]),
                       A("walker2", [-8.5, -34], 0, ("neutralTalk",), clips=WALK, to=[-8.5, -32]),
                       A("walker3", [9.2, -42], 0, ("happyArcs",), clips=WALK, to=[9.2, -40]),
                       A("walker4", [-9.0, -20], 180, ("blank",), clips=WALK, to=[-9.0, -22])],
  push([4, 9, 16], [-6, 4, -30], 0.08),
  shadow={"focus": [-2, 0, -20], "extent": 50}, sound="whoosh")
# 2 the radio plays the one song
S("radio_intro", 3, dict(BED, setParams={"radioOn": True}), [], push([-1.4, 4.6, -4.3], RADIO, 0.18), shadow={"focus": [-4, 2, -8], "extent": 8})
# 3 you'll hear tomorrow.
S("listen", 9, dict(BED), [A("loopkid", [-1.0, -8.0], -90, ("happyArcs",))],
  push([-3.4, 4.7, -4.4], [-1.0, 4.2, -8.0], 0.1), shadow={"focus": [-2, 2, -8], "extent": 10})
# 4 Most people use it to figure out who they'll
S("people", 12, STREET, [A("neighbour", [-2, -8], 30, ("smug",)), A("bro", [10, -40], 180),
                         A("walker1", [-8.5, -22], 0, ("neutralTalk",), clips=WALK, to=[-8.5, -19]),
                         A("walker3", [8.8, -30], 180, ("dotSmile",), clips=WALK, to=[8.8, -33]),
                         A("walker2", [7.5, -16], 180, ("blank",), clips=WALK, to=[7.5, -19])],
  push([6, 5.5, 6], [-3, 4.2, -10], 0.1),
  shadow={"focus": [-2, 0, -12], "extent": 30})
# 5 spend the day with.
S("meet", 21, STREET, [A("neighbour", [-3.5, -8], 40, ("bigHappy",), clips=[{"clip": "wave", "word": 21}]),
                       A("mom", [0.5, -8], -40, ("laugh",), clips=[{"clip": "wave", "word": 22}])],
  push([-1.5, 4.6, 6], [-1.5, 4.0, -8], 0.1), shadow={"focus": [-1.5, 0, -8], "extent": 16})
# 6 My dad heard his wedding song the night before
S("dad_radio", 25, dict(BED, setParams={"radioOn": True}), [A("dad", [-1.0, -8.0], -90, ("neutralTalk", (29, "happyArcs")))],
  push([-4.6, 4.8, -3.3], [-1.0, 3.9, -8.0], 0.12), shadow={"focus": [-2, 2, -8], "extent": 10})
# 7 he met my mom.
S("dad_mom", 34, STREET, [A("dad", [-3, -9], 50, ("bigHappy",)), A("mom", [0, -9], -50, ("happyArcs",))],
  push([-1.5, 4.5, 4], [-1.5, 4.2, -9], 0.12), shadow={"focus": [-1.5, 0, -9], "extent": 16})
# 8 Last Friday,
S("friday", 38, dict(BED, setParams={"radioOn": False}), [A("loopkid", [0.5, -3], None, ("neutralTalk",), clips=[{"clip": "walk", "at": -100}], to=[-1.0, -7.4])],
  move([7, 6.5, 8], [-2, 3.4, -5], [6.2, 6.2, 6.8], [-2, 3.4, -6.5]), shadow={"focus": [-2, 0, -4], "extent": 18})
# 9 I turned on my radio
S("turn_on", 40, dict(BED, setParams={"radioOn": False}), [A("loopkid", [-1.0, -8.0], -90, ("neutralTalk",), clips=[{"clip": "reachForward", "word": 41}])],
  push([0.8, 5.0, -6.0], [-4.0, 3.4, -8.8], 0.1), shadow={"focus": [-2, 2, -8], "extent": 10})
# 10 and heard my little brother singing happy birthday.
S("radio_on", 45, dict(BED, setParams={"radioOn": True}), [], push([-2.0, 4.3, -5.0], RADIO, 0.22), shadow={"focus": [-4, 2, -8], "extent": 8}, sound="hit")
# 11 Singing it to me.
S("face_shock", 53, dict(BED, setParams={"radioOn": True}), [A("loopkid", [-1.0, -8.0], -90, ("hollowShock",))],
  push([-4.0, 4.6, -6.6], [-1.0, 4.4, -8.0], 0.12), shadow={"focus": [-2, 2, -8], "extent": 10})
# 12 My birthday was six months away.
S("six_months", 57, dict(BED, setParams={"radioOn": True}), [A("loopkid", [-1.0, -8.0], -35, ("worried",))],
  push([-3.8, 5.0, -3.4], [-1.0, 4.0, -8.0], 0.1), shadow={"focus": [-2, 2, -6], "extent": 12})
# 13 And then I heard him say,
S("radio_say", 63, dict(BED, setParams={"radioOn": True}), [], push([-3.0, 3.9, -6.4], [-4, 3.3, -8.8], 0.3), shadow={"focus": [-4, 2, -8], "extent": 8})
# 14 I know you're in there, bro.
S("face_scared", 69, dict(BED, setParams={"radioOn": True}), [A("loopkid", [-1.0, -8.0], -90, ("nervous",))],
  push([-3.6, 4.6, -7.0], [-1.0, 4.4, -8.0], 0.15), shadow={"focus": [-2, 2, -8], "extent": 10})
# 15 You gotta get out.
S("radio_out", 75, dict(BED, setParams={"radioOn": True}), [A("loopkid", [-1.0, -8.0], -90, ("scream",))],
  push([-3.4, 4.6, -4.8], [-1.0, 4.2, -8.0], 0.15, shake=[{"f0": 0, "f1": 14, "ampDeg": [0.3, 0.6], "mode": "alt", "bursts": 1}]),
  shadow={"focus": [-2, 2, -8], "extent": 10}, sound="hit")
# 16 The next morning,
S("morning", 79, STREET, [A("bro", [-2, -6], None, ("neutralTalk",), clips=[{"clip": "walk", "at": -100}], to=[-2, -20])],
  move([2, 5, 6], [-2, 3.5, -10], [1.5, 5, 2], [-2, 3.5, -22]), shadow={"focus": [-2, 0, -12], "extent": 24}, sound="whoosh")
# 17 I followed him to the arcade.
S("follow", 82, FRONT, [A("bro", [1, -4], None, ("neutralTalk",), clips=[{"clip": "walk", "at": -100}], to=[0.5, -10]),
                        A("loopkid", [-3, 3], None, ("worried",), clips=[{"clip": "walk", "at": -95}], to=[-2.5, -2])],
  push([-1, 5.5, 16], [0, 6.5, -12], 0.12), shadow={"focus": [0, 0, -6], "extent": 28})
# 18 He walked right past the games
S("past_games", 88, ARC, [A("bro", [0, 6], None, ("neutralTalk",), clips=[{"clip": "walk", "at": -100}], to=[-0.5, -9])],
  move([5, 5.0, 12], [0, 3.4, 4], [4, 4.8, -1], [-0.5, 3.4, -9], ease="linear"), shadow={"focus": [0, 0, -2], "extent": 24})
# 19 and knocked on the back of a broken claw machine.
S("claw_knock", 94, ARC, [A("bro", [-4.2, -15.8], 90, ("neutralTalk",), clips=[{"clip": "knock3", "word": 95}])],
  push([2.5, 4.2, -9.5], [-2.6, 3.0, -15.6], 0.12), shadow={"focus": [-1, 0, -15], "extent": 12})
# 20 Three knocks,
S("knock3", 104, ARC, [A("bro", [-4.2, -15.8], 90, ("deadpan",), clips=[{"clip": "knock3", "word": 104}])],
  push([1.5, 5.2, -10.2], [-3.0, 2.6, -15.8], 0.12), shadow={"focus": [-2, 0, -15], "extent": 8})
# 21 a pause, two more.
S("knock2", 106, ARC, [A("bro", [-4.2, -15.8], 90, ("deadpan",), clips=[{"clip": "knock2", "word": 108}])],
  push([-8.4, 4.2, -11.2], [-2.6, 2.8, -16.0], 0.1), shadow={"focus": [-2, 0, -15], "extent": 8})
# 22 That was our secret knock.
S("secret", 110, ARC, [A("loopkid", [-7.4, -10.8], yaw_to([-7.4, -10.8], [-2, -15.8]), ("hollowShock",))],
  push([-4.4, 4.8, -13.6], [-7.4, 4.4, -10.8], 0.12), shadow={"focus": [-6, 0, -11], "extent": 10})
# 23 And something inside knocked back.
S("knock_back", 115, ARC, [A("bro", [-4.2, -15.8], 90, ("deadpan", (118, "scream")), clips=[{"clip": "flinch", "word": 118}])],
  push([3.0, 4.2, -8.6], [-2.6, 3.0, -15.6], 0.14, shake=[{"f0": 24, "f1": 40, "ampDeg": [0.4, 0.8], "mode": "alt", "bursts": 3}]),
  shadow={"focus": [-1, 0, -15], "extent": 12}, sound="hit")
# 24 We pulled the machine away from the wall.
S("pull", 120, dict(ARC, setParams={"clawAnim": [6, 38, 0, 1]}),
  [A("bro", [-0.6, -12.7], 180, ("grittedAngry",), clips=[{"clip": "pullBack", "word": 120}], path=[{"f": 6, "pos": [-0.6, -12.7]}, {"f": 38, "pos": [0.6, -8.5]}]),
   A("loopkid", [1.6, -13.2], 200, ("grittedAngry",), clips=[{"clip": "pullBack", "word": 120}], path=[{"f": 6, "pos": [1.6, -13.2]}, {"f": 38, "pos": [2.9, -9.0]}])],
  push([11.5, 6.2, -5.5], [0.6, 3.8, -11.6], 0.08), shadow={"focus": [0, 0, -12], "extent": 14})
# 25 Behind it was a glass panel.
S("panel", 128, dict(ARC, setParams=PULLED), [DOPPEL, A("loopkid", [2.8, -15.9], 195, ("hollowShock",)), A("bro", [4.8, -15.0], 210, ("worried",))],
  push([-2.6, 4.5, -10.2], [0.8, 3.3, -19.5], 0.12), shadow={"focus": [0, 0, -17], "extent": 14}, sound="whoosh")
# 26 On the other side,
S("ots", 134, dict(ARC, setParams=PULLED), [DOPPEL, A("loopkid", [-3.0, -15.0], 165, ("worried",))],
  push([-1.2, 5.4, -11.0], [0.4, 3.4, -21.0], 0.12), shadow={"focus": [0, 0, -18], "extent": 12})
# 27 I saw myself, wearing the same clothes I had on that morning.
S("myself", 138, dict(ARC, setParams=PULLED), [A("loopkid", [0, -21.3], 0, ("blank",), blink=False)],
  move([0, 4.6, -16.0], [0, 4.4, -21.3], [0, 3.4, -15.2], [0, 2.4, -21.3]), shadow={"focus": [0, 0, -20], "extent": 8})
# 28 Used birthday candles lined up on the floor.
S("candles", 150, dict(ARC, setParams=PULLED), [], move([2.4, 1.6, -17.0], [0, 0.4, -22], [-1.6, 1.8, -17.2], [0, 0.4, -22]), shadow={"focus": [0, 0, -21], "extent": 8})
# 29 Hundreds of them.
S("hundreds", 158, dict(ARC, setParams=PULLED), [], push([0, 6.4, -16.4], [0, 0, -22.5], 0.1), shadow={"focus": [0, 0, -21], "extent": 8})
# 30 My brother grabbed my sleeve.
S("sleeve", 161, dict(ARC, setParams=PULLED), [DOPPEL, A("loopkid", [-0.8, -15.4], 180, ("worried",)), A("bro", [1.6, -15.0], -110, ("nervous",), clips=[{"clip": "reachForward", "word": 163}])],
  push([1.8, 5.0, -24.6], [0.4, 4.0, -15.0], 0.1), shadow={"focus": [1.5, 0, -15], "extent": 10})
# 31 Don't touch the glass, he said.
S("dont_touch", 166, dict(ARC, setParams=PULLED), [A("bro", [1.6, -15.0], 200, ("angryTalk",), talk=[166, 169])],
  push([1.0, 3.7, -20.4], [1.6, 3.0, -15.0], 0.12), shadow={"focus": [1.5, 0, -15], "extent": 8})
# 32 That's how the first one got behind us.
S("first_one", 172, dict(ARC, setParams=PULLED), [A("loopkid", [0, -21.3], 0, ("blank", (177, "smug")), blink=False)],
  push([0.8, 4.6, -15.4], [0, 4.4, -21.3], 0.18), shadow={"focus": [0, 0, -20], "extent": 8})
# 33 The arcade door opened.
S("door", 180, dict(ARC, setParams={"claw": {"pulled": 1}, "doorAnim": [8, 30, 0, 0.8]}), [],
  push([2.5, 4.6, 2.0], [9, 4.0, 14], 0.1), shadow={"focus": [8, 0, 10], "extent": 14}, sound="whoosh")
# 34 My brother looked toward the entrance and whispered,
S("look_door", 184, dict(ARC, setParams={"claw": {"pulled": 1}, "doorOpen": 0.8}), [A("bro", [1.6, -15.0], 180, ("worried",), clips=[{"clip": "lookLeft", "word": 186}])],
  push([1.2, 3.7, -20.6], [1.6, 3.0, -15.0], 0.12), shadow={"focus": [1.5, 0, -15], "extent": 8})
# 35 that's you from yesterday.
S("yesterday", 192, dict(ARC, setParams={"claw": {"pulled": 1}, "doorOpen": 0.8}),
  [A("loopkid", [9, 13.0], 180, ("blank",), clips=[{"clip": "walk", "at": -100}], to=[8.6, 10.6], blink=False)],
  push([4.0, 4.2, -2.0], [8.8, 4.0, 12.0], 0.15), shadow={"focus": [8, 0, 10], "extent": 14})
# 36 Hide.
S("hide", 196, dict(ARC, setParams={"claw": {"pulled": 1}, "doorOpen": 0.8}),
  [A("loopkid", [-5.6, -3.0], 60, ("scream",), clips=[{"clip": "duck", "word": 196}]), A("bro", [-7.4, -0.6], 70, ("nervous",), clips=[{"clip": "duck", "at": 2}])],
  push([-0.4, 4.8, 4.6], [-6.5, 3.0, -2.3], 0.1), shadow={"focus": [-6, 0, -2], "extent": 10}, sound="hit")

# sound effects: the user's pack for punctuation (sfx/usage.md), synthesised knocks, radio static and door for the world
W = lambda t, w, **k: dict(type=t, word=w, **k)
T = lambda t, at=0, **k: dict(type=t, at=at, **k)
SFX = {
    "radio_intro": [W("bell_pop", 4)],
    "listen": [W("pop_soft", 11)],
    "people": [T("transition")],
    "meet": [W("pop_c", 21), W("whoosh_quick", 22)],
    "dad_radio": [T("transition"), W("pop_b", 29)],
    "dad_mom": [W("pop_soft_in", 35)],
    "friday": [T("transition"), T("clock_tick", 0, dur="shot", gain=-8)],
    "turn_on": [W("click", 41), W("radio_on", 42, gain=-4)],
    "radio_on": [T("radio_static", 0, dur="shot", gain=-16)],
    "face_shock": [W("pop_soft", 53)],
    "six_months": [W("clock_tick", 60, gain=-8)],
    "radio_say": [T("radio_static", 0, dur="shot", gain=-13)],
    "face_scared": [T("radio_static", 0, dur="shot", gain=-16)],
    "radio_out": [T("radio_static", 0, dur="shot", gain=-12), W("riser_fear", 78, lead=7.15, gain=-6)],
    "morning": [T("transition")],
    "follow": [W("pop_b", 87)],
    "past_games": [W("whoosh_quick", 89)],
    "claw_knock": [W("knock", 95, gain=-3)],
    "knock3": [W("knock3", 105, gain=-3)],
    "knock2": [W("knock2", 108, gain=-3)],
    "secret": [W("pop_soft", 113)],
    "knock_back": [W("knock_back", 118, gain=-1)],
    "pull": [W("whoosh_air", 121), W("loading_soft", 123, gain=-6)],
    "panel": [W("riser", 132, lead=1.84, gain=-4), W("camera_shutter", 132, gain=-4)],
    "myself": [W("pop_b", 140)],
    "candles": [W("bell_pop", 152)],
    "hundreds": [W("pop_c", 158)],
    "sleeve": [W("whoosh_quick", 163)],
    "dont_touch": [W("pop_soft", 167)],
    "door": [W("riser_burst", 182, lead=2.31, gain=-4), W("door_swish", 182, gain=-4)],
    "yesterday": [W("camera_shutter", 193, gain=-4)],
    "hide": [W("whoosh_air", 196)],
}
for sh in shots:
    if sh["id"] in SFX: sh["sfx"] = SFX[sh["id"]]

story = {"audio": "audio/radio.wav", "names": [], "sfx": [], "endHoldFrames": 32, "shots": shots}
json.dump(story, open(os.path.join(HERE, "story.json"), "w"), indent=1)
print(f"{len(shots)} shots")
