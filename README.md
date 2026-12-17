<div align="center">

# vibe-mv-studio

**Turn a local audio track and an LRC file into a crisp 1080p 60fps pixel-art lyric video — coded in Remotion, built to work smoothly with any AI coding agent.**

[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](./LICENSE)
[![Output: 1080p60 MP4](https://img.shields.io/badge/Output-1080p60%20MP4-f472b6.svg)](#quick-start)
[![Model Agnostic](https://img.shields.io/badge/Agents-Any%20Model-fde68a.svg)](#use-your-own-song)
[![Local Only](https://img.shields.io/badge/Privacy-100%25%20Local-34d399.svg)](#quick-start)

**English** | [简体中文](./README.zh-CN.md)

<br />

<img src="./docs/assets/hero_showcase.gif" alt="vibe-mv-studio pixel MV showcase" width="840" />

<sub><i>Four very different looks rendered with the same pixel canvas — pure code instead of video diffusion, so nothing flickers, edges stay razor sharp, and every cut lands on the beat.</i></sub>

</div>

---

## What is this?

An Agent Skill and a small Remotion pixel rendering template. Install the Skill, or clone the repo and run `npm install`. Give Claude Code, Codex or Cursor local audio and lyrics, then ask it to make a 1080p60 pixel MV.

Code draws each frame on a 320×180 (`16:9` → 1920×1080) or 180×320 (`9:16` → 1080×1920) canvas and scales it by 6. Audio, lyrics and renders stay on your disk. No media API keys are needed. Six palettes and subtitle styles are included, along with drawing helpers for skies, rain, water and props.

What helped most while making videos:

- Read the entire song and its background before choosing a theme, palette, cast and excerpt.
- Draw colored people with skin, hair, facial features and layered clothing. Give each scene a concrete action. Use silhouettes only when the lyric explicitly describes shadows or backlighting.
- Cut after one lyric line when possible, and always after two. Keep scenes within 4.8 seconds; an explicitly marked single long line may last up to 6.5 seconds.
- Extract screenshots before rendering. Hide the bottom subtitle area and check whether the subject, action and lyric image are clear within a second.

## Real Outputs

All stills below were rendered with `vibe-mv-studio` from local tracks, each matched to its own mood and lyrics:

| **Starlight Orbit** · `starlight` | **Torn Paper into Blue Sky** · `daylight-break` |
| :---: | :---: |
| ![Starlight Butterfly](./docs/assets/showcase/case_starlight_butterfly.png) | ![Daylight Torn Paper](./docs/assets/showcase/case_daylight_freedom.png) |
| A glowing thread split by a butterfly into converging timelines · [Watch full 1080p60 render ↗](https://www.bilibili.com/video/BV16qmmzuEqG/) | A monochrome grid wall ripped open straight into blue sky and birds |
| **Warm Oil Lantern** · `pine-ink` | **03:00 Outer-Space Signal** · `y2k-signal` |
| ![Pine-Ink Oil Lantern](./docs/assets/showcase/case_pine_ink_lantern.png) | ![Y2K Signal Space](./docs/assets/showcase/case_y2k_signal_space.png) |
| Deep pine wash lit by a single warm kerosene lamp | Riding a neon-magenta beam off Earth toward Saturn |
| **35mm Filmstrip** · `morning-film` | **Midnight Rain & Crimson Glass** · `vinyl-noir` |
| ![35mm Filmstrip Couple](./docs/assets/showcase/case_morning_film_strip.png) | ![Crimson Storm Shattered Heart](./docs/assets/showcase/case_vinyl_noir_heart.png) |
| Warm amber 35mm sprockets framing silhouettes like old negatives | A shattering heart bursting with red light in slanted rain · [Watch full 1080p60 render ↗](https://www.bilibili.com/video/BV1remmz3Esz/) |

<details>
<summary><b>Built-in Original Demo (<i>Orbit Line</i> — 100% royalty-free, runs right out of the box)</b></summary>

<br />

| Generated Cover  | Act 1 · Thread Awakens |
| :---: | :---: |
| ![Orbit Line Cover](./docs/assets/demo_cover.png) | ![Act 1](./docs/assets/demo_act1_orbit_rise.png) |
| **Act 3 · Butterfly Splits the Timeline** | **Act 5 · Stepping Through the Clouds** |
| ![Act 3](./docs/assets/demo_act3_wing_split.png) | ![Act 5](./docs/assets/demo_act5_cloud_gate.png) |

</details>

> **Note**: The gallery above is visual preview only. This repo contains **no copyrighted audio, no commercial lyrics, and no scrapers** — only the original 22-second royalty-free demo in `songs/demo_starlight/` with a Python stdlib synth beat script.

---

## Quick Start

Install the Skill:

```bash
npx skills add kkkhs/vibe-mv-studio
```

Or copy `skills/vibe-mv-director` into your Agent's Skill directory. Rendering needs the local repo, Node.js and Chromium. The `.agents/skills/` and `.claude/skills/` entries link to the same instructions.

Try the included 22-second original demo:

```bash
git clone https://github.com/kkkhs/vibe-mv-studio.git
cd vibe-mv-studio
npm install
npm run demo:render
```

The video is saved to `songs/demo_starlight/renders/demo_starlight_1080p60.mp4`. Use `npm run studio` for interactive previews.

## Use your own song

Ask your Agent: “Use this Skill to make a pixel MV from my local audio and LRC. Read the whole song first, draw colored characters, cut every one or two lines, and show me keyframes before rendering.”

Create the storyboard and scenes under `songs/my_song/`, then register the composition in `songs/registry.ts`. The alignment script trims audio, writes 48kHz WAV, extracts beats and parses LRC. The Agent writes the scenes. Use Remotion directly for stills and video:

```bash
python3 scripts/align_audio.py --song my_song --audio /path/song.wav --lrc /path/song.lrc --bpm 110 --json
node scripts/audit_storyboard.mjs --song my_song --strict --json
npm run typecheck
npx remotion still src/index.ts MySongMV songs/my_song/renders/check.png --frame=90
npx remotion render src/index.ts MySongMV songs/my_song/renders/song_1080p60.mp4 --codec=h264 --pixel-format=yuv420p --crf=16
node scripts/make_cover.mjs --frame songs/my_song/renders/check.png --title "Song title" --subtitle "Pixel MV" --out songs/my_song/renders/cover.png --json
```

Add `--start` / `--end` to alignment when using an excerpt. Read the full lyrics first. A passing audit does not replace visual inspection or judgment about whether two lines belong together.

## Files

- `skills/vibe-mv-director/SKILL.md`: Agent instructions.
- `src/engine/pixelCharacter.ts`: colored people, expressions, poses and props.
- `src/primitives/` and `src/presets/vibes.ts`: backgrounds, objects and six styles.
- `src/presets/aspects.ts`: `16:9` (320×180) and `9:16` (180×320) aspect-ratio presets.
- `scripts/`: alignment, storyboard audit, cover and original demo beat generation.
- `docs/QUALITY_GATES.md`: checks before rendering.

[MIT](./LICENSE)
