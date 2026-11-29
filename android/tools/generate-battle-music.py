#!/usr/bin/env python3
"""Render Okayu's original offline arena loop from note patterns (requires ffmpeg)."""
import array
import math
import random
import subprocess
from pathlib import Path

RATE = 32000
BEAT = 60 / 128
STEP = BEAT / 4
LENGTH = round(128 * STEP * RATE)
mix = [0.] * LENGTH
tau = 2 * math.pi

def note(start, length, pitch, gain, voice):
    freq = 440 * 2 ** ((pitch - 69) / 12)
    frames = round(length * STEP * RATE)
    for frame in range(frames):
        t = frame / RATE
        phase = tau * freq * t
        envelope = min(1, t / .014, (frames - frame) / RATE / .078)
        if voice == "lead":
            tone = .70 * math.sin(phase) + .18 * math.sin(2 * phase) + .09 * math.sin(3 * phase)
            tone *= math.exp(-t * 1.6)
        elif voice == "bass":
            tone = .9 * math.sin(phase) + .16 * math.sin(2 * phase)
            tone *= math.exp(-t * 3.4)
        else:
            tone = .65 * math.sin(phase) + .25 * math.sin(phase * 1.003)
        mix[(round(start * STEP * RATE) + frame) % LENGTH] += gain * envelope * tone

def percussion(start, voice, gain):
    randomizer = random.Random(510 + start)
    previous = 0.
    for i in range(round((.24 if voice == "kick" else .10) * RATE)):
        t = i / RATE
        noise = randomizer.uniform(-1, 1)
        if voice == "kick":
            tone = math.sin(tau * (53 * t + 2.6 * (1 - math.exp(-22 * t)))) * math.exp(-18 * t)
        else:
            tone = (noise - previous * .75) * math.exp(-t * (45 if voice == "hat" else 26))
        previous = noise
        mix[(round(start * STEP * RATE) + i) % LENGTH] += gain * tone

chords = [(50, 57, 60, 65), (46, 53, 57, 62), (48, 55, 58, 64), (45, 52, 55, 61),
          (50, 57, 60, 65), (53, 57, 60, 67), (46, 53, 57, 62), (45, 52, 55, 61)]
melody = [(69, 65, 67, 72), (74, 69, 65, 70), (67, 72, 76, 74), (73, 69, 67, 64),
          (77, 74, 72, 69), (72, 67, 69, 76), (74, 70, 65, 69), (73, 76, 67, 69)]

for bar, (chord, phrase) in enumerate(zip(chords, melody)):
    base = 16 * bar
    for pitch in chord[1:]:
        note(base, 15.5, pitch, .035, "pad")
    for beat, offset in zip((0, 3, 6, 8, 11, 14), (0, 12, 0, 0, 7, 12)):
        note(base + beat, 1.8, chord[0] - 12 + offset, .13, "bass")
    for beat, length, pitch in zip((2, 5, 9, 12), (2.6, 1.7, 2.5, 3.4), phrase):
        note(base + beat, length, pitch, .13, "lead")
        note(base + beat + 2, length, pitch, .025, "lead")
    for beat in (0, 6, 8, 14):
        percussion(base + beat, "kick", .18)
    for beat in (4, 12):
        percussion(base + beat, "snare", .095)
    for beat in range(0, 16, 2):
        percussion(base + beat, "hat", .04 if beat % 4 else .022)

pcm = array.array("h", (round(math.tanh(x * 1.65) * 26400) for x in mix))
output = Path(__file__).resolve().parents[1] / "app/src/main/assets/android/okayu-arena.ogg"
subprocess.run(
    ["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1",
     "-i", "-", "-c:a", "libvorbis", "-q:a", "4", str(output)],
    input=pcm.tobytes(), check=True,
)
