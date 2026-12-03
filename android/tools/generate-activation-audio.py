#!/usr/bin/env python3
"""Synthesize the original Okayu mechanic cues as mono PCM, without external samples."""
from math import ceil, pi, sin
from pathlib import Path
from struct import pack
import sys
import wave

RATE = 16000
# (onset, duration, start Hz, end Hz, amplitude)
CUES = {
    "mega": [(0, .18, 190, 330, .17), (.12, .24, 275, 520, .16),
             (.28, .32, 400, 780, .17), (.62, .36, 610, 600, .19),
             (.65, .34, 915, 905, .12)],
    "dynamax": [(0, .57, 90, 49, .25), (.18, .48, 123, 70, .19),
                (.39, .41, 176, 86, .14), (.63, .28, 58, 38, .27)],
    "tera": [(0, .25, 370, 505, .12), (.17, .29, 660, 800, .12),
             (.36, .32, 875, 1100, .12), (.70, .32, 1047, 1037, .16),
             (.74, .31, 1319, 1314, .13), (.78, .32, 1568, 1557, .11)],
    "z": [(0, .27, 175, 355, .13), (.16, .30, 270, 565, .14),
          (.34, .31, 400, 680, .13), (.57, .34, 540, 538, .17),
          (.61, .32, 810, 808, .10)],
}


def render(path, notes):
    samples = [0.] * ceil(max(start + length for start, length, *_ in notes) * RATE)
    for start, length, low, high, amplitude in notes:
        first = round(start * RATE)
        for index in range(min(len(samples) - first, round(length * RATE))):
            elapsed = index / RATE
            phase = 2 * pi * elapsed * (low + (high - low) * elapsed / (2 * length))
            envelope = min(1, elapsed / .018) * (1 - elapsed / length) ** 1.3
            samples[first + index] += amplitude * envelope * (sin(phase) + .18 * sin(2 * phase))
    with wave.open(str(path), "wb") as output:
        output.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        output.writeframes(b"".join(pack("<h", round(sample * 32767)) for sample in samples))


if __name__ == "__main__":
    output = Path(sys.argv[1])
    for mechanic, cue in CUES.items():
        render(output / f"activation-{mechanic}.wav", cue)
