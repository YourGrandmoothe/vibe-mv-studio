# AGENTS.md — AI-Native Workflow Contract for `vibe-mv-studio`

This repository is designed so **any coding or multimodal AI agent** (regardless of model vendor or runtime) can direct, audit, visually inspect, and render 1080p60 pixel-art lyric music videos locally through deterministic JSON-first CLI commands.

## Core Principles

- **100% Local & Model-Agnostic**: No external API keys, no media scraping, no publishing-platform coupling. All outputs stay on local disk (`songs/<slug>/renders/`).
- **Deterministic Pixel Engine**: `320×180` logical `PixelBuffer` integer-scaled `6×` to `1920×1080` @ 60fps (`src/engine/`). Never use `Math.random()` inside render code — use `mulberry32` or `hash2d`.
- **High-Floor Pixel Primitives**: Compose scenes using reusable 320×180 building blocks in `src/primitives/` (`atmosphere`, `motifs`, `silhouettes`) and 6 ready-to-use `VibePreset` themes in `src/presets/vibes.ts`.
- **5 Director Quality Gates**: Every song must pass `docs/QUALITY_GATES.md` before final rendering.

## 6-Step End-to-End Closed Loop

Execute these commands in order. Always pass `--json` to parse structured feedback:

1. **Check environment**:
   ```bash
   node bin/vibe-mv.mjs doctor --json
   ```
2. **Initialize song & align local audio/LRC**:
   ```bash
   node bin/vibe-mv.mjs init <slug> --title "Title" --audio <local_audio> [--lrc <local_lrc>] --vibe <preset> --bpm <num> --json
   ```
3. **Author `coreMotif` & per-scene causal fields** in `songs/<slug>/storyboard.ts`:
   - `coreMotif`: single visual motif evolving across every scene.
   - Each scene (≤ 7.5s): `lyricAnchor`, `concreteAction`, `visualCheck`.
4. **Pass strict automated audit** (iterate until `ok: true` with 0 errors):
   ```bash
   node bin/vibe-mv.mjs audit --song <slug> --strict --json
   ```
5. **Implement scenes with `src/primitives/` & run Mute-Subtitle Blind Audit**:
   ```bash
   npm run typecheck
   node bin/vibe-mv.mjs preview --song <slug> --all --json
   ```
   Inspect every PNG path returned in `frames[]`. Ignore the bottom 20% subtitle area: if any scene fails 1-second subject clarity or lyric association, refine the drawing and re-run `preview --scene <id> --json`.
6. **Render 1080p60 MP4 + clean 1920×1080 cover**:
   ```bash
   node bin/vibe-mv.mjs render --song <slug> --audio-check --json
   node bin/vibe-mv.mjs cover --song <slug> --title "Title" --subtitle "Subtitle" --json
   ```

## Repository Map

- `src/engine/` — `PixelCanvas`, `pixelDraw`, `BeatFX`, `RapSubtitle`, `MvComposition`, `types`
- `src/primitives/` — `atmosphere.ts`, `motifs.ts`, `silhouettes.ts`
- `src/presets/vibes.ts` — 6 curated `VibePreset` themes
- `src/ui/` — `CassetteTag`, `CassetteEndingCard`, `HeartbeatHud`, `RetroSmsWindow`
- `bin/vibe-mv.mjs` — Unified JSON-first CLI (`doctor`, `init`, `align`, `audit`, `preview`, `render`, `cover`)
- `skills/vibe-mv-director/SKILL.md` — Full Agent Skill instructions (also symlinked under `.agents/skills/` and `.claude/skills/`)
- `songs/registry.ts` — Central composition registry (`init` registers new songs idempotently)
- `docs/QUALITY_GATES.md` — Detailed bilingual guide to the 5 Director Quality Gates
