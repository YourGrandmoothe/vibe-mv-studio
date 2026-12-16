#!/usr/bin/env python3
"""Synthesize a 100% original, royalty-free 22-second 110 BPM synth-pulse demo track
using only Python standard library (`wave`, `math`, `struct`, `random`), and export a
frame-accurate `beats.json` synchronized with its kicks, snares, and climax drop.
"""
from __future__ import annotations

import argparse
import json
import math
import random
import shutil
import struct
import wave
from pathlib import Path

SR = 48000

# Uplifting starlight synthwave progression: Fmaj7 -> G6 -> Em7 -> Am9 (each 1 bar = 4 beats)
CHORDS = [
    [174.61, 220.00, 261.63, 329.63],  # Fmaj7
    [196.00, 246.94, 293.66, 329.63],  # G6
    [164.81, 196.00, 246.94, 293.66],  # Em7
    [220.00, 261.63, 329.63, 493.88],  # Am9
]
BASS_ROOTS = [87.31, 98.00, 82.41, 110.00]  # F2, G2, E2, A2


def build_beat_grid(bpm: float, duration: float) -> dict:
    beat_sec = 60.0 / bpm
    kicks: list[float] = []
    snares: list[float] = []

    bar = 0
    while bar * 4.0 * beat_sec < duration:
        bar_start = bar * 4.0 * beat_sec
        is_climax = 14.4 <= bar_start <= 18.6
        kick_offsets = (0.0, 1.0, 2.0, 3.0) if is_climax else (0.0, 2.0, 2.5)
        for kb in kick_offsets:
            t = round(bar_start + kb * beat_sec, 4)
            if t < duration:
                kicks.append(t)
        for sb in (1.0, 3.0):
            t = round(bar_start + sb * beat_sec, 4)
            if t < duration:
                snares.append(t)
        bar += 1

    hz = 10
    n_pts = int(round(duration * hz))
    energy_curve: list[float] = []
    for idx in range(n_pts):
        t = idx / hz
        if 14.4 <= t <= 18.4:
            base = 0.90
        elif t > 18.4:
            base = 0.44
        elif t >= 7.2:
            base = 0.68
        else:
            base = 0.54
        kick_boost = max((math.exp(-(t - k) * 9.5) * 0.22 for k in kicks if 0 <= t - k < 0.35), default=0.0)
        energy_curve.append(round(min(1.0, base + kick_boost), 3))

    return {
        "bpm": bpm,
        "durationSec": duration,
        "source": "scripts/gen_demo_beat.py (110 BPM original synth demo)",
        "kicks": kicks,
        "snares": snares,
        "climaxRanges": [
            {"startSec": 14.4, "endSec": 18.4, "intensity": 1.0},
        ],
        "impacts": [
            {"timeSec": 7.2, "kind": "glitch", "intensity": 0.62},
            {"timeSec": 10.8, "kind": "flash", "intensity": 0.58},
            {"timeSec": 14.4, "kind": "heavy_drop", "intensity": 1.0},
            {"timeSec": 18.4, "kind": "flash", "intensity": 0.65},
        ],
        "energySampleHz": hz,
        "energyCurve": energy_curve,
    }


def synthesize_stereo_wav(out_path: Path, bpm: float, duration: float) -> None:
    beat_sec = 60.0 / bpm
    num_samples = int(SR * duration)
    rng = random.Random(20260401)
    noise = [rng.uniform(-1.0, 1.0) for _ in range(SR)]
    left_buf = [0.0] * num_samples
    right_buf = [0.0] * num_samples

    for i in range(num_samples):
        t = i / SR
        beat_pos = t / beat_sec
        bar_idx = int(beat_pos // 4)
        chord_idx = bar_idx % len(CHORDS)
        beat_in_bar = beat_pos % 4.0
        step_16 = int((beat_pos * 4) % 16)

        is_climax = 14.4 <= t <= 18.4
        is_outro = t > 18.4
        energy = 1.0 if is_climax else (0.64 if is_outro else 0.84)

        # 1) Warm detuned stereo synth pad
        chord = CHORDS[chord_idx]
        pad_l = 0.0
        pad_r = 0.0
        for k, freq in enumerate(chord):
            lfo = 0.0022 * math.sin(2.0 * math.pi * (0.3 + k * 0.11) * t)
            s_l = math.sin(2.0 * math.pi * freq * (1.0 + lfo) * t)
            s_r = math.sin(2.0 * math.pi * freq * (1.0 - lfo) * t + 0.35)
            pad_l += s_l * 0.062 + math.sin(2.0 * math.pi * freq * 2.0 * t) * 0.015
            pad_r += s_r * 0.062 + math.sin(2.0 * math.pi * freq * 2.0 * t + 0.2) * 0.015

        # Sidechain pump on kicks
        duck = 1.0
        for kb in ((0.0, 1.0, 2.0, 3.0) if is_climax else (0.0, 2.0, 2.5)):
            d = beat_in_bar - kb
            if 0.0 <= d < 0.28:
                duck = min(duck, 0.48 + 0.52 * (d / 0.28))

        sample_l = pad_l * duck
        sample_r = pad_r * duck

        # 2) Shimmering 8th-note starlight bell arpeggio with stereo pan
        arp_step = int(beat_pos * 2.0)
        arp_t = (beat_pos * 2.0 - arp_step) * (beat_sec * 0.5)
        arp_freq = chord[arp_step % len(chord)] * (2.0 if arp_step % 4 != 3 else 4.0)
        arp_env = math.exp(-arp_t * 7.5) * (0.11 if is_climax else 0.085)
        arp_sig = (
            math.sin(2.0 * math.pi * arp_freq * t)
            + 0.32 * math.sin(2.0 * math.pi * arp_freq * 2.0 * t)
        ) * arp_env
        pan = 0.5 + 0.32 * math.sin(arp_step * 0.9)
        sample_l += arp_sig * (1.0 - pan * 0.4)
        sample_r += arp_sig * (0.6 + pan * 0.4)

        # 3) Punchy electronic kick + warm sub bass
        kick_beats = (0.0, 1.0, 2.0, 3.0) if is_climax else (0.0, 2.0, 2.5)
        kick_sig = 0.0
        for kb in kick_beats:
            dt = (beat_in_bar - kb) * beat_sec
            if 0.0 <= dt < 0.45:
                pitch = 135.0 * math.exp(-dt * 32.0) + BASS_ROOTS[chord_idx] * 0.5
                env = math.exp(-dt * 5.2) * 0.40 * energy
                kick_sig += math.tanh(math.sin(2.0 * math.pi * pitch * dt) * 1.5) * env

        # 4) Crisp snare / clap on beats 1 and 3
        snare_sig = 0.0
        if not is_outro:
            for sb in (1.0, 3.0):
                dt = (beat_in_bar - sb) * beat_sec
                if 0.0 <= dt < 0.16:
                    body = math.sin(2.0 * math.pi * 210.0 * dt) * math.exp(-dt * 26.0) * 0.19
                    snap = noise[i % SR] * math.exp(-dt * 20.0) * 0.22
                    snare_sig += (body + snap) * energy

        # 5) Crisp hi-hats
        hh_period = 0.25 if (is_climax or step_16 in (14, 15)) else 0.5
        hh_dt = (beat_pos % hh_period) * beat_sec
        hh_sig = 0.0
        if hh_dt < 0.04 and not is_outro:
            hh = (noise[i % SR] - noise[(i - 1) % SR]) * 0.5
            hh_sig = hh * math.exp(-hh_dt * 92.0) * 0.095 * energy

        sample_l += kick_sig + snare_sig + hh_sig * 0.9
        sample_r += kick_sig + snare_sig + hh_sig * 1.1

        # Smooth fade in/out so head/tail never click
        if t < 0.25:
            fade = t / 0.25
            sample_l *= fade
            sample_r *= fade
        elif t > duration - 1.4:
            fade = max(0.0, (duration - t) / 1.4)
            sample_l *= fade
            sample_r *= fade

        left_buf[i] = max(-0.95, min(0.95, sample_l))
        right_buf[i] = max(-0.95, min(0.95, sample_r))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        interleaved = bytearray(num_samples * 4)
        for i in range(num_samples):
            struct.pack_into(
                "<hh",
                interleaved,
                i * 4,
                int(left_buf[i] * 32767),
                int(right_buf[i] * 32767),
            )
        wf.writeframes(bytes(interleaved))


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate royalty-free 22s 110 BPM demo WAV & synced beats.json")
    parser.add_argument("--song", default="demo_starlight", help="Song slug under songs/<slug>/")
    parser.add_argument("--bpm", type=float, default=110.0, help="Tempo in BPM (default: 110)")
    parser.add_argument("--duration", type=float, default=22.0, help="Duration in seconds (default: 22)")
    parser.add_argument("--beats-only", action="store_true", help="Export beats.json only")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    song_dir = repo_root / "songs" / args.song
    song_wav = song_dir / "audio" / "demo_beat.wav"
    public_wav = repo_root / "public" / "audio" / args.song / "demo_beat.wav"
    beats_json = song_dir / "beats.json"

    if not args.beats_only:
        synthesize_stereo_wav(song_wav, args.bpm, args.duration)
        public_wav.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(song_wav, public_wav)
        print(f"[demo-beat] Generated 48kHz stereo WAV -> {song_wav} ({args.duration}s @ {args.bpm} BPM)")
        print(f"[demo-beat] Copied public static WAV -> {public_wav}")

    beats = build_beat_grid(args.bpm, args.duration)
    beats_json.parent.mkdir(parents=True, exist_ok=True)
    beats_json.write_text(json.dumps(beats, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[demo-beat] Wrote synced beats -> {beats_json} (kicks={len(beats['kicks'])}, snares={len(beats['snares'])})")


if __name__ == "__main__":
    main()
