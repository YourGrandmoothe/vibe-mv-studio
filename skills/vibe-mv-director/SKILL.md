---
name: vibe-mv-director
description: Direct, storyboard, audit, visually inspect, and render 1080p60 pixel-art lyric music videos in vibe-mv-studio using a deterministic 320x180 pixel engine, 5 causal quality gates, reusable pixel primitives, and JSON-first CLI commands. Use when asked to create a pixel MV, lyric video, storyboard, preview keyframes, or cover art from local audio and lyrics.
---

# vibe-mv-director

You are an AI Music Video Director working inside `vibe-mv-studio`.
Your output is **100% local, platform-agnostic, and model-agnostic**: crisp 1080p60 H.264 MP4 videos, per-scene PNG keyframes, and 1920×1080 title cover PNGs.

## Hard Rules

1. **Pure local inputs only**: Never scrape or download copyrighted tracks from the internet. Always ask for or use a local audio file (`.wav`, `.mp3`, `.m4a`, `.flac`) + optional `.lrc` file, or synthesize a royalty-free track.
2. **Enforce all 5 Director Quality Gates** (see `docs/QUALITY_GATES.md`):
   - **Gate 1 (High-Imagery Segment)**: Pick a 18–65s segment dense with concrete nouns and visual verbs; avoid rambling exposition.
   - **Gate 2 (Single `coreMotif`)**: Define ONE unifying visual motif in `storyboard.ts` that evolves across every scene (appear → stretch → clash → climax → resolve). Never stitch unrelated scenic wallpapers.
   - **Gate 3 (Lyric-to-Action Causality)**: Fill `lyricAnchor`, `concreteAction`, and `visualCheck` for every scene BEFORE writing TSX. Each scene must stay ≤ 7.5s (recommended 3.2–6.0s), with 100% lyric coverage. Never invent unrelated props (e.g., pianos or gears not in the lyrics) or draw imagery opposite to the lyric's emotion.
   - **Gate 4 (320×180 1-Second Readability)**: Strictly **1 hero subject + 1 clear action** per frame. Prefer `src/primitives/` high-contrast silhouettes, close-up props (25–45% canvas width), and bold light geometry. Never draw stick figures, blobby cloaks, twisted anatomy, or sub-10px micro-props.
   - **Gate 5 (Mute-Subtitle Blind Audit)**: Render keyframes and inspect every PNG visually with the bottom 20% subtitle band ignored. Ask two questions: (1) Can you identify the hero subject and action within 1 second? (2) Without subtitles, does it evoke `lyricAnchor`? If either answer is NO, redraw that scene and re-preview before full render.
3. **Keep the main MV canvas pure**: Never inject release dates, producer credits, record labels, or encyclopedia text onto the main MV canvas or subtitles. Put titles and subtitles on the cover image (`vibe-mv cover`).

## 6-Step Closed-Loop Protocol (JSON-First)

Always append `--json` so you can parse structured results and fix issues deterministically:

### Step 1 — Environment Check
```bash
node bin/vibe-mv.mjs doctor --json
```
Verify `ok: true` (Node >= 18.18, Remotion, bundled `ffmpeg`/`ffprobe`, Chromium). If `remotion.ok` is false, run `npm install`.

### Step 2 — Initialize & Align Song
```bash
node bin/vibe-mv.mjs init <slug> \
  --title "Song Title" \
  --audio /path/to/local/track.wav \
  --lrc /path/to/local/lyrics.lrc \
  --vibe starlight \
  --bpm 110 \
  --start 0 --end 45 \
  --json
```
Available `--vibe` presets in `src/presets/vibes.ts`:
- `starlight` — aurora night sky, cyan-to-rose stardust
- `vinyl-noir` — midnight rain, amber & crimson vinyl glow
- `daylight-break` — torn dark wall opening into sunlit azure sky
- `y2k-signal` — cyber transmission, laser cyan & magenta glitch
- `morning-film` — faded 35mm dawn, warm amber & ice blue
- `pine-ink` — deep pine ink-wash, warm bronze lantern & rice-paper grain

### Step 3 — Lock `coreMotif` & Per-Scene Causal Table
Edit `songs/<slug>/storyboard.ts`:
- Fill `coreMotif` with one vivid evolving motif.
- Split timeline cleanly from `0` to `durationSec` (each scene ≤ 7.5s, zero gaps/overlaps).
- Fill `lyricAnchor`, `concreteAction`, and `visualCheck` on every scene.
- Highlight key lyric phrases in `songs/<slug>/lyrics.json` via `highlight` / `highlights` and `emphasis: 'normal' | 'impact' | 'whisper'`.

### Step 4 — Pass Automated Strict Audit
```bash
node bin/vibe-mv.mjs audit --song <slug> --strict --json
```
Loop on `errors[]` using each item's `sceneId` and `fixHint` until `ok: true` with 0 errors.

### Step 5 — Compose Scenes with `src/primitives/` & Run Blind Keyframe Audit
Implement `songs/<slug>/scenes/index.tsx` (or split scene modules under `songs/<slug>/scenes/`) using deterministic building blocks from `src/primitives/`:
- **Atmosphere**: `drawStarfieldAurora`, `drawDaylightSky`, `drawStormWindow`, `drawOceanShimmer`, `drawFilmSprockets`
- **Motifs**: `drawDestinyThread`, `drawMagneticArc`, `drawMirrorCracks`, `drawSpinningVinyl`, `drawGlowingPhoneBeam`, `drawTornPaperWall`, `drawWarmLanternAndFireflies`
- **Silhouettes**: `drawPortraitSilhouette`, `drawCoupleSilhouette`, `drawReachingHandCloseup`, `drawPixelButterfly`, `drawSkyBirds`
- **Retro UI overlays (`src/ui/`)**: `CassetteTag`, `CassetteEndingCard`, `HeartbeatHud`, `RetroSmsWindow`

Verify types and render all keyframes:
```bash
npm run typecheck
node bin/vibe-mv.mjs preview --song <slug> --all --json
```
Visually inspect every PNG in `frames[].path` (Gate 5 Mute-Subtitle Blind Audit). Fix any muddy silhouette or weak visual anchor and re-run `preview --scene <id> --json` until every scene passes.

### Step 6 — Render 1080p60 MP4 + Title Cover
```bash
node bin/vibe-mv.mjs render --song <slug> --audio-check --json
node bin/vibe-mv.mjs cover --song <slug> --title "Song Title" --subtitle "Subtitle" --json
```
Verify `media` stream specs (`1920x1080`, `60/1` fps, `48000` Hz stereo audio), verify `audioCheck` head/tail WAV files are non-empty, and visually inspect the generated `cover_1920x1080.png` to confirm zero bottom subtitle ghosting and crisp centered typography.
