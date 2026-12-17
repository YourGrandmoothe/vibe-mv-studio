---
name: vibe-mv-director
description: Make local 1080p60 pixel music videos from audio and lyrics with Remotion; read the whole song, storyboard, draw, inspect and render.
---

# Pixel MV workflow

This repository is an Agent Skill and a small local Remotion template. Render 320×180 (16:9, 1920×1080) or 180×320 (9:16, 1080×1920) deterministic pixel frames at integer 6× scale, 60fps. Use `mulberry32` or `hash2d`, never `Math.random()` in rendering. Keep audio and renders on local disk.

## Step 0: understand the whole song

Read every lyric before editing. Learn the creative background from user-provided material; if it is missing, ask or clearly state your interpretation. Decide the emotional theme, palette, character appearance and one evolving `coreMotif`. Put that understanding into atmosphere and actions, never encyclopedia text on the video.

## Author and check

1. Align local audio and LRC with `scripts/align_audio.py`. Read the whole song even if rendering an excerpt.
2. Create `songs/<slug>/storyboard.ts`, scenes and registry entry. Set `qualityProfile: 'v3'`, `coreMotif`, `castNotes`, and optional `characterCast`. For vertical videos, set `aspectRatio: '9:16'` with `width: 1080, height: 1920` (or use `ASPECT_PRESETS['9:16']` from `src/presets/aspects.ts`) and read `logicalWidth`/`logicalHeight` from `SceneRenderProps`. Every scene needs `characterAction`, exact `lyricAnchor`, `concreteAction` and `visualCheck`.
3. Prefer one lyric line per scene, at most two. Keep a continuous timeline and scenes ≤4.8s. `longLineException: true` permits only a single long lyric, ≤6.5s. Never repeat adjacent character actions or combine unrelated images.
4. Draw colored characters using `src/engine/pixelCharacter.ts`: skin, hair, eyes, layered clothing, expression and a specific everyday action. Avoid faceless black figures and repetitive standing. Only literal shadow/backlight lyrics permit local `allowSilhouette: true`; keep their combined duration ≤15%.
5. Run strict audit and typecheck. Extract every scene's keyframe using native Remotion still. Hide the bottom 20% subtitle area in 16:9 (or bottom ~30% in 9:16): identify subject, action, lyric association and motif within a second. Refine and repeat until all scenes read clearly.
6. Render the MP4 using native Remotion and create a clean cover (`make_cover.mjs` auto-detects `9:16` portrait PNG keyframes or accepts `--aspect 9:16`). Listen to the result for clipped audio and synchronization. Keep credits, dates, labels, placeholder text and technical captions off the main video.

```bash
python3 scripts/align_audio.py --song my_song --audio /path/song.wav --lrc /path/song.lrc --bpm 110 --json
node scripts/audit_storyboard.mjs --song my_song --strict --json
npm run typecheck
npx remotion still src/index.ts MySongMV songs/my_song/renders/check.png --frame=90
npx remotion render src/index.ts MySongMV songs/my_song/renders/song_1080p60.mp4 --codec=h264 --pixel-format=yuv420p --crf=16
node scripts/make_cover.mjs --frame songs/my_song/renders/check.png --title "Song title" --subtitle "Pixel MV" --out songs/my_song/renders/cover.png --json
```

For the included demo: `npm run demo:render`. No external media services are required. Audio and render folders are ignored by Git. The audit can check timing and declared actions, but cannot prove visual quality or semantic association; inspect the PNGs yourself.
