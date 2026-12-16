# The 5 Director Quality Gates / 五道 AI 导演强因果质量门禁

> **Why quality gates exist**: Without structured visual direction, generative lyric videos quickly degrade into disconnected wallpapers, cliché props unrelated to the lyrics, or unreadable blurry pixels. `vibe-mv-studio` enforces **5 deterministic quality gates** — verified both automatically (`vibe-mv audit --strict --json`) and visually (`vibe-mv preview --all --json`).
>
> **核心理念**：画面永远服务于**歌词意象与情绪因果**，拒绝「套皮风格拼盘」与「无意义空镜」。所有作品需依次通过五道门禁，再进行 1080p60 全片渲染。

---

## Gate 1 — High-Imagery Segment Selection / 高意象密度选段

- **Target window**: Choose a focused **18–65s** segment with a complete emotional arc (setup → rise → climax → resolution).
- **Prefer concrete nouns & visual verbs**: Select lines rich with tangible objects, natural phenomena, or physical gestures (e.g., *magnetic poles*, *shattered glass*, *warm lantern*, *torn wall*).
- **Avoid abstract filler**: Skip long expository monologues that lack visual anchors.
- **Density rule**: At least **1 directly drawable anchor or metaphor every 4–6 seconds**.

---

## Gate 2 — Single Unifying Motif (`coreMotif`) / 唯一主线视觉母题

- **Define before coding**: Set `coreMotif` at the top level of `songs/<slug>/storyboard.ts` before writing any TSX.
- **Evolution, not collage**: Every scene must advance the same visual thread:
  `introduce → stretch/transform → conflict → climax burst → calm resolution`.
- **Deletion test**: If deleting a scene only feels like "removing a random wallpaper" instead of "breaking a link in the story", that scene is uncoupled from `coreMotif` and must be rewritten.

---

## Gate 3 — Lyric-to-Action Causality (`lyricAnchor` → `concreteAction`) / 逐句歌词-动作因果表

Every entry in `scenes[]` must define:

- `lyricAnchor`: Exact lyric line(s) covered by the scene.
- `concreteAction`: The hero prop/subject and concrete physical motion tied to `coreMotif`, explaining *why this exact visual belongs to this line*.
- `visualCheck`: What a viewer should recognize within 1 second even with subtitles hidden.

### Automated Hard Metrics (`vibe-mv audit --strict --json`)
1. Continuous scene timeline from `0s` to `durationSec` (zero gaps, zero overlaps).
2. **Single-scene cap ≤ 7.5s** (recommended **3.2–6.0s** so every 1–3 lines bring a clear visual cut or framing evolution).
3. **100% lyric coverage**: every line in `lyrics.json` sits completely within the scene timeline.
4. **Pure main canvas**: zero release dates, producer tags, or metadata clutter inside `songs/<slug>/scenes/`.

### Three Zero-Tolerance Anti-Patterns / 三大反模式禁令

| Anti-Pattern | Bad Example (Generic) | Why It Fails | Correct Approach |
|---|---|---|---|
| **Unrelated Style Clichés** | Lyric talks about *"sending one last message"*, but the scene draws floating piano keys or giant clockwork gears just to look "dramatic". | Breaks viewer immersion; steals focus from the real lyric subject. | Draw a close-up glowing phone casting a signal cone (`drawGlowingPhoneBeam`). |
| **Emotional Contradiction** | Lyric says *"a cold, withered heart"*, but the scene draws a bright warm glowing neon heart radiating cheerful ripples. | Visual directly contradicts literal meaning and mood. | Draw a cracked, muted grey silhouette or frozen shard matching the lyric tone. |
| **Scenic Wallpaper Collage** | Five consecutive abstract lines cut across unrelated city overpass → train → crosswalk → harbor → cafe shots. | Zero narrative continuity; looks like a stock-footage slideshow. | Carry the single `coreMotif` across every beat so each cut transforms the previous state. |

---

## Gate 4 — 320×180 1-Second Readability / 320×180 一秒可读性红线

A `320×180` pixel buffer scaled `6×` to 1080p rewards bold silhouettes and punishes tiny clutter:

- **1 + 1 Composition Rule**: Exactly **1 hero subject + 1 unmistakable action** per frame. Keep background contrast lower than the hero and bottom subtitle zone.
- **Scale Up Hero Props**: Key narrative objects should span **25%–45%** of canvas width or height (`src/primitives/` is calibrated to this scale).
- **Four Forbidden Drawing Traps**:
  1. **No twisted perspective anatomy** — complex contorted limbs blur into noisy blocks at 320×180.
  2. **No stick-figures or ball-on-trapezoid blobs** — always sculpt a distinct head, neck, shoulder line, and crisp rim light (`drawPortraitSilhouette`).
  3. **No sub-10px narrative props** — tiny rings, distant letters, or miniature cups are invisible; push into a close-up or replace with a bolder motif.
  4. **No noisy 1px wireframe grids** — avoid dense thin-line clutter behind subtitles.

---

## Gate 5 — Mute-Subtitle Visual Blind Audit / 遮字幕盲测自审

Before running `vibe-mv render`, generate all scene keyframes:

```bash
node bin/vibe-mv.mjs preview --song <slug> --all --json
```

Inspect every PNG while mentally (or visually) **masking out the bottom 20% subtitle safe zone**, and answer two binary questions against `visualCheck`:

1. **Subject Clarity**: Within **1 second**, is it obvious what the hero subject is and what action is happening?
2. **Lyric Association**: Without reading the subtitle, does the image naturally evoke `lyricAnchor`?

Both answers must be **YES** for every scene. If any scene fails — or shows awkward silhouettes, flat contrast, or visual clutter — refine that scene immediately and re-run `vibe-mv preview --song <slug> --scene <id> --json` before rendering the full 1080p60 MP4.
