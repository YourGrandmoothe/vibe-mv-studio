<div align="center">

# vibe-mv-studio

**给本地音频和 LRC 歌词，用代码自动渲染一支 1080p 60fps 的像素风歌词 MV。**

[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](./LICENSE)
[![1080p60 MP4](https://img.shields.io/badge/Output-1080p60%20MP4-f472b6.svg)](#快速上手)
[![Any Coding Agent](https://img.shields.io/badge/Agent-不挑模型-fde68a.svg)](#换成自己的歌)
[![Local Only](https://img.shields.io/badge/Privacy-纯本地运行-34d399.svg)](#快速上手)

[English](./README.md) | **简体中文**

<br />

<img src="./docs/assets/hero_showcase.gif" alt="vibe-mv-studio 像素风 MV 预览" width="840" />

<sub><i>同样一套像素画布渲染出来的 4 种风格——不是 AI 视频抽卡，纯代码逐帧画，不闪不糊，鼓点踩得准。</i></sub>

</div>

---

## 这是个什么项目？

一个 Agent Skill，加上一份很薄的 Remotion 像素渲染模板。装个 Skill，或 clone 下来 `npm install`，把一首本地音频和歌词交给 Claude Code / Codex / Cursor，说一句话就能出 1080p60 像素 MV。

画面用代码在 320×180（`16:9` 横屏 → 1920×1080）或 180×320（`9:16` 竖屏 → 1080×1920）画布上逐帧绘制，再整数放大 6 倍。音频、歌词和输出都留在本地，不需要媒体服务 API Key。内置六种配色和字幕风格，也有星空、雨窗、海面、油灯等绘图函数。

做下来最有用的几件事：

- 先读完全曲歌词，了解背景，定主题、色盘和人物穿搭，再选片段画分镜。
- 默认画有肤色、头发、五官和分层穿搭的彩色小人，每幕安排具体动作。只有歌词明确写影子或背光才局部用剪影。
- 尽量一句切一幕，最多两句；通常每幕不超过 4.8 秒。一句确实很长时可标记例外，最多 6.5 秒。
- 先抽截图，遮住底部字幕，看一秒能否认出主体、动作和歌词意象，修好再渲整片。

## 实际做出来的效果

下面这些图都是用这套工具拿本地音频实际跑出来的，风格完全按每首歌自己的情绪走：

| **星夜轨迹** · `starlight` | **撕开旧墙见晴空** · `daylight-break` |
| :---: | :---: |
| ![星轨蝴蝶](./docs/assets/showcase/case_starlight_butterfly.png) | ![撕纸入晴空](./docs/assets/showcase/case_daylight_freedom.png) |
| 发光丝线被蝴蝶劈开，汇向星云光门 · [看完整成片 ↗](https://www.bilibili.com/video/BV16qmmzuEqG/) | 黑白方格墙从中间撕开，直接撞进晴空和飞鸟 |
| **老屋油灯** · `pine-ink` | **凌晨三点信号** · `y2k-signal` |
| ![青黛油灯](./docs/assets/showcase/case_pine_ink_lantern.png) | ![外太空霓虹光束](./docs/assets/showcase/case_y2k_signal_space.png) |
| 深松绿底色配一盏暖黄煤油灯，偏复古怀旧叙事 | 踩着品红光束冲离地球奔向土星 |
| **35mm 胶片回忆** · `morning-film` | **暴雨碎心** · `vinyl-noir` |
| ![胶片双人剪影](./docs/assets/showcase/case_morning_film_strip.png) | ![暴雨红光碎心](./docs/assets/showcase/case_vinyl_noir_heart.png) |
| 暖色调胶片齿孔框，像翻旧底片一样过回忆 | 斜雨暗夜里碎裂的红光心脏 · [看完整成片 ↗](https://www.bilibili.com/video/BV1remmz3Esz/) |

<details>
<summary><b>查看仓库内置的原创 Demo《Orbit Line》（仓库自带，拉下来直接就能跑）</b></summary>

<br />

| 自动生成的封面 | 第 1 幕 · 丝线亮起 |
| :---: | :---: |
| ![Orbit Line 封面](./docs/assets/demo_cover.png) | ![第 1 幕](./docs/assets/demo_act1_orbit_rise.png) |
| **第 3 幕 · 蝴蝶切开时间线** | **第 5 幕 · 推开云层后的光门** |
| ![第 3 幕](./docs/assets/demo_act3_wing_split.png) | ![第 5 幕](./docs/assets/demo_act5_cloud_gate.png) |

</details>

> 说明：上面画廊只是成品截图展示。**这个开源仓库里不包含任何商业歌曲的音频或歌词文件**，只自带一首完全原创合成的 22 秒 Demo（`songs/demo_starlight/`），克隆下来两分钟就能跑通全流程。

---

## 快速上手

直接装 Skill：

```bash
npx skills add kkkhs/vibe-mv-studio
```

也可以把 `skills/vibe-mv-director` 复制到你的 Agent Skill 目录。Skill 是操作说明，渲染仍需要本地仓库、Node.js 和 Chromium。仓库的 `.agents/skills/` 与 `.claude/skills/` 已链接同一份说明。

想先看看结果，直接跑自带的 22 秒原创 Demo：

```bash
git clone https://github.com/kkkhs/vibe-mv-studio.git
cd vibe-mv-studio
npm install
npm run demo:render
```

视频在 `songs/demo_starlight/renders/demo_starlight_1080p60.mp4`。`npm run studio` 可以打开 Remotion 预览。

## 换成自己的歌

跟 Agent 说：“用这份 Skill 给我的本地音频和 LRC 做一支像素 MV，先读懂全曲，画彩色人物，一两句切镜，先给我看关键帧。”

Agent 建好 `songs/my_song/storyboard.ts` 和场景后，在 `songs/registry.ts` 注册 composition。对齐脚本负责音频裁切、48kHz WAV、鼓点和 LRC；分镜与场景由 Agent 写。预览和渲染直接用 Remotion：

```bash
python3 scripts/align_audio.py --song my_song --audio /path/song.wav --lrc /path/song.lrc --bpm 110 --json
node scripts/audit_storyboard.mjs --song my_song --strict --json
npm run typecheck
npx remotion still src/index.ts MySongMV songs/my_song/renders/check.png --frame=90
npx remotion render src/index.ts MySongMV songs/my_song/renders/song_1080p60.mp4 --codec=h264 --pixel-format=yuv420p --crf=16
node scripts/make_cover.mjs --frame songs/my_song/renders/check.png --title "Song title" --subtitle "Pixel MV" --out songs/my_song/renders/cover.png --json
```

对齐时可加 `--start` / `--end` 选段。整首歌词仍要先通读。审计通过不能代替看图，人物造型和两句歌词是否适合放在一起需要自己判断。

## 文件放在哪

- `skills/vibe-mv-director/SKILL.md`：给 Agent 的完整操作说明。
- `src/engine/pixelCharacter.ts`：彩色人物、表情、动作和手持道具。
- `src/primitives/` 和 `src/presets/vibes.ts`：背景、物件和六套风格。
- `src/presets/aspects.ts`：`16:9`（320×180）与 `9:16`（180×320）画幅预设。
- `scripts/`：对齐、分镜审计、封面，以及原创 Demo 鼓点生成。
- `docs/QUALITY_GATES.md`：出片前的检查清单。

[MIT](./LICENSE)
