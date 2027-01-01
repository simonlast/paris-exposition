#!/usr/bin/env python3
"""Makes public/sounds from the recordings named in research/sources/materials.json.

    python3 tools/sounds.py [name ...]

Needs ffmpeg and numpy. Every recording is a Public Domain Mark one of the radio aporee sound map, kept by
the Internet Archive. Birds and the city are not in here: they were cut by hand (see their sources).
A loop comes out with half a second at both ends that repeats the other end, as the player expects.
"""
import json
import os
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request

import numpy as np

RATE = 44100
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# item: which recording. start, long: the calm part of it, in seconds. low, high: what lies outside these is
# taken away. hum: a mains hum and its overtones to take out. beats: a loop may only end on such a period.
RECIPES = {
    "leaves": dict(item="aporee_45007_51137", start=184, long=40, low=110, high=6500),
    "air": dict(item="aporee_45007_51137", start=138, long=40, low=90, high=900),
    "river": dict(item="aporee_56670_64826", start=44, long=44, low=170, high=7000),
    "quay": dict(item="aporee_32331_37168", start=26, long=44, low=150, high=7000),
    "fountain": dict(item="aporee_13655_15925", start=20, long=44, low=130, high=9000),
    "basin": dict(item="aporee_71370_83263", start=263, long=44, low=250, high=9000),
    "hall": dict(item="aporee_70285_81897", start=36, long=40, low=130, high=1800, hum=50),
    "room": dict(item="aporee_15480_18029", start=108, long=40, low=130, high=1400, hum=50),
    "clock": dict(item="aporee_52813_60333", start=1.5, long=18.8, low=500, high=9000, beats=2.0),
    "bell": dict(item="aporee_66422_76798", start=24, long=24, low=150, high=1600, once=True),
}


def fetched(item):
    kept = os.path.join(tempfile.gettempdir(), f"{item}.mp3")
    if not os.path.exists(kept):
        with urllib.request.urlopen(f"https://archive.org/metadata/{item}", timeout=60) as answer:
            files = [f for f in json.load(answer)["files"] if f["name"].endswith(".mp3")]
        first = sorted(files, key=lambda f: f.get("source") != "original")[0]["name"]
        urllib.request.urlretrieve(f"https://archive.org/download/{item}/{urllib.parse.quote(first)}", kept)
    return kept


def heard(path, start, long):
    asked = ["ffmpeg", "-v", "error", "-ss", str(start), "-t", str(long), "-i", path]
    raw = subprocess.run([*asked, "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(raw.stdout, np.float32).reshape(-1, 2).astype(float)


def toned(x, low, high, hum=None):
    """Without what lies below `low` and above `high`, with soft shoulders, and without a hum."""
    n = len(x)
    f = np.maximum(np.fft.rfftfreq(2 * n, 1 / RATE), 1e-3)
    keep = 1 / np.sqrt(1 + (low / f) ** 8) / np.sqrt(1 + (f / high) ** 4)
    if hum:
        for k in range(1, 41):
            keep *= 1 - np.exp(-(((f - k * hum) / 1.6) ** 2))
    return np.stack([np.fft.irfft(np.fft.rfft(c, 2 * n) * keep)[:n] for c in x.T], 1)


def looped(x, blend, beat=None):
    """Its end fades into its start, and half a second more on both sides repeats the other end."""
    n, k = len(x), int(blend * RATE)
    size = n - k
    if beat:
        # The ticks have to go on evenly over the seam.
        loud = np.convolve(np.abs(x).sum(1), np.ones(200) / 200, "same")
        whole = round((size / RATE) / beat) - 1
        sizes = range(int((whole * beat - 0.12) * RATE), int((whole * beat + 0.12) * RATE), 20)
        head = loud[: 2 * RATE]
        size = max(sizes, key=lambda s: np.corrcoef(head, loud[s : s + len(head)])[0, 1])
    t = np.linspace(0, np.pi / 2, k)[:, None]
    loop = x[:size].copy()
    loop[:k] = x[:k] * np.sin(t) + x[size : size + k] * np.cos(t)
    half = RATE // 2
    return np.concatenate([loop[-half:], loop, loop[:half]])


def made(name, item, start, long, low, high, hum=None, beats=None, once=False):
    # What is cut off at both ends is where the filter has not settled.
    pad = 1.0
    x = toned(heard(fetched(item), start - pad, long + 2 * pad), low, high, hum)[int(pad * RATE) :][: int(long * RATE)]
    if once:
        t = np.arange(len(x))[:, None] / len(x)
        x = x * np.sin(np.pi * t) ** 1.2
    else:
        x = looped(x, 0.05 if beats else 3, beats)
    x *= 0.25 / np.abs(x).max()
    to = os.path.join(HERE, "public/sounds", f"{name}.mp3")
    with tempfile.NamedTemporaryFile(suffix=".wav") as plain:
        write = ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-"]
        subprocess.run([*write, plain.name], input=x.astype("<f4").tobytes(), check=True)
        # All equally loud, so that the mix alone says how loud each one is. A clock is mostly silence between
        # its ticks, and a measure of loudness leaves silence out.
        told = subprocess.run(
            ["ffmpeg", "-hide_banner", "-i", plain.name, "-af", "ebur128", "-f", "null", "-"],
            capture_output=True, text=True,
        ).stderr
        loud = float(told.rsplit("I:", 1)[1].split()[0])
        gain = -24 - loud
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", plain.name, "-af", f"volume={gain:.2f}dB,alimiter=limit=0.7:level=0",
             "-map_metadata", "-1", "-b:a", "96k", to],
            check=True,
        )
    print(f"{name}: {len(x) / RATE:.2f} s, {gain:+.1f} dB, {os.path.getsize(to) // 1000} kB")


if __name__ == "__main__":
    for name in sys.argv[1:] or RECIPES:
        made(name, **RECIPES[name])
