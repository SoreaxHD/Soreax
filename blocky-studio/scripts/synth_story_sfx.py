# Synthesise story-world sounds for Radio: knock on wood/metal cabinet, radio static, door swish.
import numpy as np, wave, sys
SR = 48000
out = sys.argv[1]
rng = np.random.default_rng(7)
def save(name, x):
    x = x / (np.abs(x).max() + 1e-9) * 0.9
    with wave.open(f"{out}/{name}.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
def lp(x, a):  # one-pole low-pass
    y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s += a * (v - s); y[i] = s
    return y
def knock(muffled=False):
    n = int(0.22 * SR); t = np.arange(n) / SR
    body = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t * d) * g for f, d, g in [(180, 38, 1.0), (310, 55, 0.6), (520, 80, 0.35), (95, 30, 0.5)])
    click = lp(rng.standard_normal(n), 0.35) * np.exp(-t * 400) * 1.6
    x = body + click
    if muffled: x = lp(x, 0.08) * 1.8
    return x
def seq(times, muffled=False, length=None):
    L = int((length or (times[-1] + 0.3)) * SR); x = np.zeros(L)
    for tt in times:
        k = knock(muffled) * rng.uniform(0.85, 1.0); i = int(tt * SR); x[i:i + len(k)] += k[: L - i]
    return x
save("knock", seq([0.0]))
save("knock3", seq([0.0, 0.26, 0.52]))
save("knock2", seq([0.0, 0.26]))
save("knock_back", seq([0.0, 0.26, 0.52, 1.1, 1.36], muffled=True))
# radio static: band-limited noise with crackle and a slow wobble
n = int(3.0 * SR); t = np.arange(n) / SR
noise = lp(rng.standard_normal(n), 0.5) - lp(rng.standard_normal(n), 0.03)
crackle = (rng.random(n) > 0.9985) * rng.standard_normal(n) * 6
st = (noise * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)) + lp(crackle, 0.6))
fade = np.minimum(1, np.minimum(t / 0.05, (t[-1] - t) / 0.3))
save("radio_static", st * fade)
# radio switch-on: click + short burst of static
n = int(0.6 * SR); t = np.arange(n) / SR
clk = lp(rng.standard_normal(n), 0.6) * np.exp(-t * 300)
burst = lp(rng.standard_normal(n), 0.45) * np.exp(-t * 6) * 0.35
save("radio_on", clk + burst)
# glass door swish: filtered noise swell
n = int(1.1 * SR); t = np.arange(n) / SR
env = np.sin(np.pi * np.clip(t / 1.1, 0, 1)) ** 2
save("door_swish", lp(rng.standard_normal(n), 0.12) * env)
print("ok")
