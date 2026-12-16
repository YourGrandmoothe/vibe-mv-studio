<div align="center">

# vibe-mv-studio

**Turn any song into a razor-sharp 1080p60 pixel-art lyric MV — with 5 deterministic AI Director Quality Gates, reusable `320×180` pixel primitives, and a JSON-first CLI built for any AI coding agent.**

[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](./LICENSE)
[![Output: 1080p60 MP4](https://img.shields.io/badge/Output-1080p60%20MP4-f472b6.svg)](#2-minute-quick-start)
[![Model Agnostic](https://img.shields.io/badge/AI%20Agents-100%25%20Model%20Agnostic-fde68a.svg)](#one-prompt-ai-agent-workflow)
[![Local First](https://img.shields.io/badge/Pipeline-100%25%20Local%20%26%20Pure%20MP4-34d399.svg)](#cli--json-contract)

**English** | [简体中文](./README.zh-CN.md)

<br />

<img src="./docs/assets/hero_showcase.gif" alt="vibe-mv-studio multi-vibe pixel MV showcase" width="840" />

<sub><i>Four completely different visual worlds rendered by the exact same deterministic <code>320×180 × 6</code> pixel engine — zero AI video flicker, zero blurry anti-aliasing, frame-accurate beat sync.</i></sub>

</div>

---

## Showcase Gallery — One Engine, Six Distinct Visual Worlds

Most lyric-video generators lock you into one rigid template. `vibe-mv-studio` adapts **palette, camera grammar, pixel primitives, kinetic typography, and visual motifs** to each song's unique vibe:

| **Starlight Orbit** · `starlight` preset | **Daylight Paper-Tear** · `daylight-break` preset |
| :---: | :---: |
| ![Starlight Butterfly Split](./docs/assets/showcase/case_starlight_butterfly.png) | ![Daylight Torn Paper Wall](./docs/assets/showcase/case_daylight_freedom.png) |
| *Glowing destiny thread split by a butterfly into converging timelines* · [Watch Full 1080p60 Render ↗](https://www.bilibili.com/video/BV16qmmzuEqG/) | *Monochrome grid wall ripped open into radiant sunlit sky & soaring birds* |
| **Pine-Ink Lantern** · `pine-ink` preset | **Y2K 03:00 Signal** · `y2k-signal` preset |
| ![Pine-Ink Oil Lantern](./docs/assets/showcase/case_pine_ink_lantern.png) | ![Y2K Outer Space Signal](./docs/assets/showcase/case_y2k_signal_space.png) |
| *Deep pine ink-wash night lit by a warm bronze kerosene lamp* | *Riding a neon-magenta signal beam off Earth toward a ringed planet* |
| **35mm Darkroom Film** · `morning-film` preset | **Crimson Storm Noir** · `vinyl-noir` preset |
| ![35mm Filmstrip Couple](./docs/assets/showcase/case_morning_film_strip.png) | ![Crimson Storm Shattered Heart](./docs/assets/showcase/case_vinyl_noir_heart.png) |
| *Warm amber 35mm filmstrip sprockets framing backlit silhouettes* | *Shattering crystalline heart bursting with crimson rays in midnight rain* · [Watch Full 1080p60 Render ↗](https://www.bilibili.com/video/BV1remmz3Esz/) |

<details>
<summary><b>More Built-in Original Demo Previews (<i>Orbit Line</i> — 100% Royalty-Free & Reproducible Locally)</b></summary>

<br />

| Title Cover (`vibe-mv cover`) | Act 1 · Orbit Thread Awakens |
| :---: | :---: |
| ![Orbit Line Cover](./docs/assets/demo_cover.png) | ![Act 1 Orbit Rise](./docs/assets/demo_act1_orbit_rise.png) |
| **Act 3 · Butterfly Splits the Timeline** | **Act 5 · Break the Storm Clouds Open** |
| ![Act 3 Wing Split](./docs/assets/demo_act3_wing_split.png) | ![Act 5 Cloud Gate](./docs/assets/demo_act5_cloud_gate.png) |

</details>

> **Copyright & Local-First Boundary**: The gallery stills above showcase real visual outputs produced with `vibe-mv-studio` on local audio tracks. This open-source repository bundles **zero copyrighted audio, zero commercial lyrics, and zero scraping scripts** — only the 100% original royalty-free [`songs/demo_starlight/`](./songs/demo_starlight/) demo and stdlib synth beat generator.

---

## Why `vibe-mv-studio`?

Naive AI-generated lyric videos almost always fail in the exact same ways — disconnected wallpaper slideshows, cliché props unrelated to the lyrics, blurry anatomy, and rigid templates.

| Common Failure Mode | How `vibe-mv-studio` Solves It |
|---|---|
| **Random props unrelated to lyrics** | **Gate 3 (`lyricAnchor → concreteAction`)**: Every scene binds a specific lyric line to a drawable physical action, enforced by `vibe-mv audit --strict --json`. |
| **Disconnected scenic collage** | **Gate 2 (`coreMotif`)**: One evolving visual thread runs through every cut from `0s` to finale — never stock wallpapers. |
| **Blurry blocks or awkward stick figures** | **Gate 4 + `src/primitives/`**: Deterministic `320×180 × 6` integer pixel buffer with calibrated high-contrast silhouettes, motifs, and lighting. |
| **Uncaught visual bugs after long renders** | **Gate 5 (Mute-Subtitle Blind Audit)**: `vibe-mv preview --all --json` renders all keyframes in seconds so humans or vision-capable agents audit every scene *before* encoding MP4. |
| **Vendor / platform lock-in** | **100% Model-Agnostic & Local-Only**: Works with any LLM or coding agent via pure `--json` CLI contracts and outputs standard local `.mp4` + `.png` files. |

Read the full bilingual methodology in [`docs/QUALITY_GATES.md`](./docs/QUALITY_GATES.md).

---

## 2-Minute Quick Start

> **Zero system FFmpeg setup required**: `npm install` automatically pulls Remotion's bundled `ffmpeg` and `ffprobe` inside `node_modules/`.

```bash
# 1. Clone & install dependencies (Node.js >= 18.18)
git clone https://github.com/kkkhs/vibe-mv-studio.git
cd vibe-mv-studio
npm install

# 2. Verify local environment (Node, Remotion, bundled ffmpeg/ffprobe, Chromium)
npm run doctor

# 3. Run strict 5-gate quality audit on the built-in original demo
npm run audit -- --song demo_starlight --strict

# 4. Preview all 6 scene keyframes (PNG) in seconds
npm run preview -- --song demo_starlight --all

# 5. Synthesize the royalty-free demo beat & render 1080p60 MP4 + title cover
npm run render:demo
npm run cover -- --song demo_starlight --title "Orbit Line" --subtitle "Original Demo"
```

Want to scrub frames interactively in the browser?

```bash
npm run studio
```

---

## One-Prompt AI Agent Workflow

`vibe-mv-studio` is designed from day one to be **AI-Native and 100% model-agnostic**. It ships with:

- Standard Agent Skill: [`skills/vibe-mv-director/SKILL.md`](./skills/vibe-mv-director/SKILL.md) (pre-linked under `.agents/skills/` and `.claude/skills/`)
- Root Agent Protocol: [`AGENTS.md`](./AGENTS.md)
- Machine-readable `--json` output on **every CLI command**, returning structured `{ ok, errors: [{ code, sceneId, message, fixHint }] }` for autonomous self-healing loops.

Open this repository in any coding/multimodal agent (Claude Code, Codex, Gemini CLI, Cursor, Windsurf, or your own agent runtime) with a local audio + LRC file and say:

> *"Create a 50-second 1080p60 pixel-art lyric MV from `./my-song.wav` and `./my-song.lrc` using the `pine-ink` vibe preset. Follow all 5 Director Quality Gates, blind-audit every keyframe PNG, fix any weak frames, and render the final MP4 + 16:9/4:3 safe title cover."*

The agent runs the deterministic 6-step loop automatically:

```text
1. vibe-mv doctor --json
     └─▶ 2. vibe-mv init <slug> --title "..." --audio <file> --lrc <file> --vibe <preset> --json
               └─▶ 3. Lock coreMotif + lyricAnchor / concreteAction / visualCheck in storyboard.ts
                         └─▶ 4. vibe-mv audit --song <slug> --strict --json   (auto-fix until ok: true)
                                   └─▶ 5. Compose scenes with src/primitives/ → vibe-mv preview --all --json
                                          (Gate 5 mute-subtitle visual inspection & iterative polish)
                                             └─▶ 6. vibe-mv render --song <slug> --audio-check --json
                                                  + vibe-mv cover --song <slug> --title "..." --json
```

---

## CLI & `--json` Contract

Invoke via `npx vibe-mv <cmd>`, `node bin/vibe-mv.mjs <cmd>`, or `npm run <cmd> -- ...`:

| Command | Purpose | Key JSON Output Fields |
|---|---|---|
| `vibe-mv doctor [--json]` | Check Node, Remotion, bundled `ffmpeg`/`ffprobe`, Chromium, Python 3 | `{ ok, node, remotion, ffmpeg, ffprobe, chromium, python3, hints }` |
| `vibe-mv init <slug> --title "..." [options] [--json]` | Scaffold `songs/<slug>/`, optionally import/trim local audio & LRC, idempotently register in `songs/registry.ts` | `{ ok, slug, compositionId, vibePreset, audioImported, files, nextSteps }` |
| `vibe-mv align --song <slug> --audio <path> [--lrc <path>] [--start <sec>] [--end <sec>] [--bpm <num>] [--json]` | Trim/transcode local audio to 48kHz stereo WAV, extract dual-band kick/snare/climax `beats.json`, parse LRC (`**keyword**` highlight syntax) | `{ ok, song, durationSec, bpm, audioFile, kicksCount, snaresCount, lyricsCount }` |
| `vibe-mv audit --song <slug> [--strict] [--max-scene-sec 7.5] [--json]` | Enforce continuous timeline, ≤ 7.5s scenes, 100% lyric coverage, non-TODO Gate 2/3/5 fields, and pure render code | `{ ok, errors: [{ code, sceneId, message, fixHint }], warnings, stats }` |
| `vibe-mv preview --song <slug> [--scene <id\|index>] [--time <sec>] [--all] [--json]` | Render single-scene, timestamp, or full-set keyframe PNGs for Gate 5 visual inspection | `{ ok, song, compositionId, outputDir, frames: [{ filename, path, timeSec, frame, sceneId }] }` |
| `vibe-mv render --song <slug> [--audio-check] [--concurrency <n>] [--json]` | Render 1080p60 H.264 `yuv420p` CRF 16 MP4 + `ffprobe` verification + optional `head.wav`/`tail.wav` audio checks | `{ ok, videoPath, sizeBytes, media, audioCheck }` |
| `vibe-mv cover --song <slug> --title "..." [--subtitle "..."] [--keyframe <path>] [--accent <hex>] [--json]` | Render 1920×1080 high-contrast title cover PNG via local Chromium (auto `scale(1.12)` + bottom black crush eliminating subtitle ghosting, 16:9 & 4:3 safe-centered) | `{ ok, coverPath, keyframeUsed, width, height, sizeBytes }` |

---

## Reusable Pixel Primitives & 6 Built-in Vibe Presets

### `src/primitives/` — Calibrated `320×180` Building Blocks
- **`atmosphere.ts`**: `drawStarfieldAurora`, `drawDaylightSky`, `drawStormWindow`, `drawOceanShimmer`, `drawFilmSprockets`
- **`motifs.ts`**: `drawDestinyThread`, `drawMagneticArc`, `drawMirrorCracks`, `drawSpinningVinyl`, `drawGlowingPhoneBeam`, `drawTornPaperWall`, `drawWarmLanternAndFireflies`
- **`silhouettes.ts`**: `drawPortraitSilhouette`, `drawCoupleSilhouette`, `drawReachingHandCloseup`, `drawPixelButterfly`, `drawSkyBirds`

### `src/presets/vibes.ts` — 6 Plug-and-Play `VibePreset`s

| Preset ID | Visual Direction | Subtitle Motion & Underline |
|---|---|---|
| `starlight` | Aurora night sky, cyan-to-rose stardust bloom | `dreamy` · `beam` |
| `vinyl-noir` | Midnight rain, charcoal vinyl grooves, crimson & amber | `kinetic` · `double` |
| `daylight-break` | Torn monochrome wall opening into sunlit azure skies | `sharp` · `brush` |
| `y2k-signal` | Midnight cyber transmission, laser cyan & electric magenta | `glitch` · `pixel` |
| `morning-film` | Faded 35mm dawn grain, warm amber & ice blue | `cinematic` · `beam` |
| `pine-ink` | Deep pine ink-wash, bronze oil lantern & rice-paper grain | `cinematic` · `double` (`glitchScale: 0`) |

---

## Project Structure

```text
vibe-mv-studio/
├── bin/vibe-mv.mjs                  # Unified JSON-first AI-Native CLI
├── scripts/
│   ├── align_audio.py               # Pure-local audio trimmer, 48kHz WAV transcoder & beat/LRC aligner
│   └── gen_demo_beat.py             # Stdlib-only royalty-free 110 BPM demo synth generator
├── src/
│   ├── engine/                      # Deterministic 320x180x6 PixelCanvas, pixelDraw, BeatFX, RapSubtitle, MvComposition
│   ├── primitives/                  # Reusable atmosphere, motifs & high-contrast silhouette building blocks
│   ├── presets/vibes.ts             # 6 plug-and-play VibePresets
│   └── ui/                          # Generic retro UI overlays (CassetteTag, CassetteEndingCard, HeartbeatHud, RetroSmsWindow)
├── songs/
│   ├── registry.ts                  # Central Remotion composition registry
│   └── demo_starlight/              # 100% original 22s 6-scene demo MV ("Orbit Line")
├── skills/vibe-mv-director/SKILL.md # Standard Agent Skill (symlinked in .agents/skills/ & .claude/skills/)
├── docs/
│   ├── QUALITY_GATES.md             # Bilingual 5 Director Quality Gates methodology
│   └── assets/                      # Hero GIF & lightweight showcase previews
├── AGENTS.md                        # Root 6-step AI agent loop contract
└── LICENSE                          # MIT License
```

---

## Roadmap & Contributions

- [ ] Vertical `9:16` (`180×320 × 6`) aspect-ratio preset for Shorts / Reels / mobile feeds
- [ ] Optional audio stem / vocal onset helper for automatic chorus-drop detection
- [ ] Additional community `VibePreset` packs (8-bit Game Boy, retro VHS anime, neon cyber-rain)
- [ ] PRs for new reusable pixel primitives in `src/primitives/` are warmly welcome!

---

## License

Released under the [MIT License](./LICENSE).
