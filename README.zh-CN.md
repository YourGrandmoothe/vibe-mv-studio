<div align="center">

# vibe-mv-studio

**把任意一首歌变成锐利丝滑的 1080p60 像素风歌词 MV —— 确定性 `320×180 × 6` 像素引擎、五道 AI 导演强因果质量门禁、高下限像素积木库与全 `--json` 闭环 CLI。**

[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](./LICENSE)
[![Output: 1080p60 MP4](https://img.shields.io/badge/Output-1080p60%20MP4-f472b6.svg)](#2-分钟快速上手)
[![Model Agnostic](https://img.shields.io/badge/AI%20Agents-100%25%20%E6%A8%A1%E5%9E%8B%E6%97%A0%E5%85%B3-fde68a.svg)](#ai-agent-一句话端到端触发)
[![Local First](https://img.shields.io/badge/Output-100%25%20%E7%BA%AF%E6%9C%AC%E5%9C%B0%E8%BE%93%E5%87%BA-34d399.svg)](#cli-命令与---json-契约一览)

[English](./README.md) | **简体中文**

<br />

<img src="./docs/assets/hero_showcase.gif" alt="vibe-mv-studio 多风格像素 MV 动态预览" width="840" />

<sub><i>同一套确定性 <code>320×180 × 6</code> 像素引擎驱动的 4 种截然不同的视觉世界 —— 零 AI 视频闪烁、零抗锯齿模糊、毫秒级真鼓点卡拍。</i></sub>

</div>

---

## 精选实测案例画廊 —— 一套引擎，六种完全不同的氛围世界

普通歌词视频模板往往千篇一律、只换文字不换魂。`vibe-mv-studio` 会围绕每首歌的情绪与歌词意象，**定制专属色盘、主线母题、运镜节奏与动态强调字幕**：

| **星轨浪漫** · `starlight` 预设 | **撕裂暗墙入晴空** · `daylight-break` 预设 |
| :---: | :---: |
| ![星轨蝴蝶分裂时间线](./docs/assets/showcase/case_starlight_butterfly.png) | ![撕纸冲进蔚蓝晴空](./docs/assets/showcase/case_daylight_freedom.png) |
| *发光命运丝线被蝴蝶振翅劈开，汇入星云光门* · [观看完整 1080p60 成片 ↗](https://www.bilibili.com/video/BV16qmmzuEqG/) | *黑白方格纸墙从正中撕裂，跃入晴空、流云与飞鸟* |
| **青黛松墨油灯** · `pine-ink` 预设 | **Y2K 凌晨三点讯号** · `y2k-signal` 预设 |
| ![青黛松墨暖光油灯](./docs/assets/showcase/case_pine_ink_lantern.png) | ![Y2K 外太空霓虹光束](./docs/assets/showcase/case_y2k_signal_space.png) |
| *温润宣纸颗粒、古铜油灯暖光与深夜追忆* | *乘着品红霓虹讯号光束冲离地球奔向土星光环* |
| **35mm 清晨暗房胶片** · `morning-film` 预设 | **绯红暴雨碎心** · `vinyl-noir` 预设 |
| ![35mm 暖金胶片齿孔](./docs/assets/showcase/case_morning_film_strip.png) | ![暴雨深夜碎裂霓虹心脏](./docs/assets/showcase/case_vinyl_noir_heart.png) |
| *复古 35mm 暖琥珀胶片齿孔框定格双人剪影* | *斜风冷雨中晶裂心脏炸开绯红射线与孤影* · [观看完整 1080p60 成片 ↗](https://www.bilibili.com/video/BV1remmz3Esz/) |

<details>
<summary><b>展开查看：仓库内置 100% 原创无版权 Demo《Orbit Line》（本地 2 分钟即可完整复现）</b></summary>

<br />

| 1920×1080 无字幕残影封面（`vibe-mv cover`） | 第 1 幕 · 星轨丝线苏醒 |
| :---: | :---: |
| ![Orbit Line 封面](./docs/assets/demo_cover.png) | ![第 1 幕 星轨苏醒](./docs/assets/demo_act1_orbit_rise.png) |
| **第 3 幕 · 蝴蝶振翅劈开时间线** | **第 5 幕 · 破开乌云迈入光门** |
| ![第 3 幕 蝴蝶劈线](./docs/assets/demo_act3_wing_split.png) | ![第 5 幕 破云光门](./docs/assets/demo_act5_cloud_gate.png) |

</details>

> **版权与纯本地边界说明**：上方画廊展示的是使用本框架基于本地音频渲染出的真实成片视觉预览；本开源仓库**绝不内置任何商业音频、商业歌词文件或第三方抓取脚本**，仅自带 100% 原创无版权 Demo [`songs/demo_starlight/`](./songs/demo_starlight/) 与纯标准库合成节拍脚本。

---

## 为什么做 `vibe-mv-studio`？（五道 AI 导演强因果质量门禁）

没有结构化约束的 AI 歌词视频，往往会反复踩中同样的坑：无关道具硬塞、空镜壁纸拼盘、人物糊成一团、渲染完 20 分钟才发现画崩了。

| 常见翻车痛点 | `vibe-mv-studio` 的解法 |
|---|---|
| **画面和歌词两张皮，硬塞无关道具** | **门禁 3（`lyricAnchor → concreteAction`）**：每幕强制绑定当句歌词的具象动作，`vibe-mv audit --strict --json` 自动卡控。 |
| **空镜风景大杂烩，毫无连续叙事** | **门禁 2（`coreMotif`）**：先定唯一贯穿全片的演化母题，每一刀转场都承接上一幕状态。 |
| **低清像素糊成色块或火柴人** | **门禁 4 + `src/primitives/`**：`320×180 × 6` 整数倍锐利缩放 + 校准好轮廓光与比例的高可读像素积木库。 |
| **全片渲染完才发现丑帧、遮挡** | **门禁 5（遮字幕盲测自审）**：先用 `vibe-mv preview --all --json` 秒级抽全幕 PNG，遮住底部字幕逐张过关后再渲染 MP4。 |
| **绑定特定大模型或特定发布平台** | **100% 模型无关 · 纯本地输出**：全命令 `--json` 结构化反馈，任意编程 Agent 开箱即用，输出标准本地 MP4 与 PNG。 |

完整中英双语导演方法论见 [`docs/QUALITY_GATES.md`](./docs/QUALITY_GATES.md)。

---

## 2 分钟快速上手

> **无需手动安装系统 FFmpeg**：执行 `npm install` 时，Remotion 会自动在 `node_modules/` 内置 `ffmpeg` 与 `ffprobe`！

```bash
# 1. 克隆仓库并安装依赖（Node.js >= 18.18）
git clone https://github.com/kkkhs/vibe-mv-studio.git
cd vibe-mv-studio
npm install

# 2. 一键环境自检（Node / Remotion / 内置 ffmpeg & ffprobe / Chromium）
npm run doctor

# 3. 对内置原创 Demo 执行严格五道门禁自动质检
npm run audit -- --song demo_starlight --strict

# 4. 秒级抽取全部 6 幕关键帧 PNG
npm run preview -- --song demo_starlight --all

# 5. 一键合成原创无版权 Demo 节拍并渲染 1080p60 MP4 与大字封面
npm run render:demo
npm run cover -- --song demo_starlight --title "Orbit Line" --subtitle "Original Demo"
```

想在浏览器里实时交互拖拽逐帧预览？运行：

```bash
npm run studio
```

---

## AI Agent 一句话端到端触发

本仓库天生为 **AI-Native 与全模型平等兼容** 设计，开箱即带：

- 标准 Agent Skill：[`skills/vibe-mv-director/SKILL.md`](./skills/vibe-mv-director/SKILL.md)（已软链至 `.agents/skills/` 与 `.claude/skills/`）
- 根目录精炼协议：[`AGENTS.md`](./AGENTS.md)
- 全命令 `--json` 结构化契约：出错自动返回 `{ code, sceneId, message, fixHint }`，让任意 Agent 自动定位并闭环修复。

在任意具备终端与视觉能力的 AI 编程工具（Claude Code、Codex、Gemini CLI、Cursor、Windsurf 或任意自建 Agent）中打开本仓库，放好本地音频与 LRC，直接说一句：

> 「用本地音频 `./my-song.wav` 和 `./my-song.lrc`，选 `pine-ink` 氛围预设，帮我按五道导演门禁制作一支 50 秒的 1080p60 像素风歌词 MV，逐张遮字幕盲测并精修关键帧，最后渲染成片和双比例安全区大字封面。」

Agent 会自动跑完 6 步确定性 `--json` 闭环：

```text
1. vibe-mv doctor --json
     └─▶ 2. vibe-mv init <slug> --title "..." --audio <本地音频> --lrc <本地LRC> --vibe <预设> --json
               └─▶ 3. 在 storyboard.ts 写齐 coreMotif 与每幕 lyricAnchor / concreteAction / visualCheck
                         └─▶ 4. vibe-mv audit --song <slug> --strict --json（循环修复直至 ok: true）
                                   └─▶ 5. 用 src/primitives/ 编写场景 → vibe-mv preview --all --json
                                          （门禁 5 遮字幕盲测目检与精修迭代）
                                             └─▶ 6. vibe-mv render --song <slug> --audio-check --json
                                                  + vibe-mv cover --song <slug> --title "..." --json
```

---

## CLI 命令与 `--json` 契约一览

统一入口为 `bin/vibe-mv.mjs`（支持 `npx vibe-mv <cmd>`、`node bin/vibe-mv.mjs <cmd>` 或 `npm run <cmd> -- ...`）：

| 命令 | 功能说明 | 核心 JSON 返回字段 |
|---|---|---|
| `vibe-mv doctor [--json]` | 检测 Node、Remotion、内置 `ffmpeg`/`ffprobe`、Chromium、Python 3 | `{ ok, node, remotion, ffmpeg, ffprobe, chromium, python3, hints }` |
| `vibe-mv init <slug> --title "..." [选项] [--json]` | 创建 `songs/<slug>/` 骨架、可选导入并裁切本地音频与 LRC、幂等注册 `songs/registry.ts` | `{ ok, slug, compositionId, vibePreset, audioImported, files, nextSteps }` |
| `vibe-mv align --song <slug> --audio <path> [--lrc <path>] [--start <sec>] [--end <sec>] [--bpm <num>] [--json]` | 纯本地裁切转码 48kHz 立体声 WAV + 双频段鼓点提取 `beats.json` + LRC 解析（支持 `**重点词**`） | `{ ok, song, durationSec, bpm, audioFile, kicksCount, snaresCount, lyricsCount }` |
| `vibe-mv audit --song <slug> [--strict] [--max-scene-sec 7.5] [--json]` | 五道门禁自动质检（时间轴连续性、单幕 ≤ 7.5s、歌词 100% 覆盖、非 TODO 因果字段、正片纯净度） | `{ ok, errors: [{ code, sceneId, message, fixHint }], warnings, stats }` |
| `vibe-mv preview --song <slug> [--scene <id\|index>] [--time <sec>] [--all] [--json]` | 秒级抽取单幕、指定时间点或全幕关键帧 PNG，供门禁 5 遮字幕盲测 | `{ ok, song, compositionId, outputDir, frames: [{ filename, path, timeSec, frame, sceneId }] }` |
| `vibe-mv render --song <slug> [--audio-check] [--concurrency <n>] [--json]` | 渲染 1080p60 H.264 `yuv420p` CRF 16 MP4 + 自动 `ffprobe` 核验 + 可选抽取首尾 `head.wav`/`tail.wav` | `{ ok, videoPath, sizeBytes, media, audioCheck }` |
| `vibe-mv cover --song <slug> --title "..." [--subtitle "..."] [--keyframe <path>] [--accent <hex>] [--json]` | 本机 Chromium 渲染 1920×1080 高点击大字封面（自动 `scale(1.12)` + 底部纯黑压暗消字幕残影，居中适配 16:9 / 4:3 安全区） | `{ ok, coverPath, keyframeUsed, width, height, sizeBytes }` |

---

## 高可读像素积木库与 6 套内置 Vibe 预设

### `src/primitives/` 像素元件积木库（专为 320×180 一秒可读性校准）
- **`atmosphere.ts`**：`drawStarfieldAurora`（星夜极光幕布）、`drawDaylightSky`（晴空流云日出光）、`drawStormWindow`（暴雨斜雨与窗玻璃水痕）、`drawOceanShimmer`（海面波光反射）、`drawFilmSprockets`（35mm 胶片齿孔框）
- **`motifs.ts`**：`drawDestinyThread`（发光命运丝线）、`drawMagneticArc`（双极磁力弧）、`drawMirrorCracks`（破碎镜面裂纹）、`drawSpinningVinyl`（旋转黑胶与唱针）、`drawGlowingPhoneBeam`（发光手机与讯号光束）、`drawTornPaperWall`（撕裂纸墙边界）、`drawWarmLanternAndFireflies`（暖光油灯与萤火粒子）
- **`silhouettes.ts`**：`drawPortraitSilhouette`（头肩正/背影）、`drawCoupleSilhouette`（双人剪影）、`drawReachingHandCloseup`（伸手特写）、`drawPixelButterfly`（振翅蝴蝶）、`drawSkyBirds`（晴空飞鸟群）

### `src/presets/vibes.ts` 6 套即插即用 `VibePreset`

| 预设 ID | 视觉氛围定位 | 字幕动效与下划线 |
|---|---|---|
| `starlight` | 星夜极光浪漫，青粉星尘辉光 | `dreamy` · `beam` |
| `vinyl-noir` | 深夜雨巷黑胶，琥珀暖金与绯红反光 | `kinetic` · `double` |
| `daylight-break` | 撕裂暗墙冲入蔚蓝晴空与日出金光 | `sharp` · `brush` |
| `y2k-signal` | 午夜电子讯号，激光青与霓虹品红 | `glitch` · `pixel` |
| `morning-film` | 褪色 35mm 清晨胶片，暖琥珀与冰蓝对冲 | `cinematic` · `beam` |
| `pine-ink` | 青黛松墨与古铜暖光油灯，温润宣纸颗粒 | `cinematic` · `double`（`glitchScale: 0`） |

---

## 项目结构

```text
vibe-mv-studio/
├── bin/vibe-mv.mjs                  # 统一 AI-Native CLI（全命令支持 --json）
├── scripts/
│   ├── align_audio.py               # 纯本地音频裁切、48kHz WAV 转码与鼓点/LRC 对齐
│   └── gen_demo_beat.py             # 纯 Python 标准库 110 BPM 无版权 Demo 合成脚本
├── src/
│   ├── engine/                      # 320×180×6 确定性像素引擎、BeatFX、动态强调字幕与合成容器
│   ├── primitives/                  # 氛围、核心母题与高对比剪影像素积木库
│   ├── presets/vibes.ts             # 6 套开箱即用 Vibe 预设
│   └── ui/                          # 通用复古 UI 组件（胶片角标、磁带封底、心电波、消息弹窗）
├── songs/
│   ├── registry.ts                  # 统一歌曲注册表（init 幂等自动注册）
│   └── demo_starlight/              # 100% 原创 22s 6 幕像素 Demo（《Orbit Line》）
├── skills/vibe-mv-director/SKILL.md # 标准 Agent Skill（已软链至 .agents/skills/ 与 .claude/skills/）
├── docs/
│   ├── QUALITY_GATES.md             # 中英双语五道质量门禁方法论
│   └── assets/                      # 动态首屏 GIF 与轻量 960×540 案例展示图
├── AGENTS.md                        # 根目录 6 步 Agent 端到端闭环契约
└── LICENSE                          # MIT 开源协议
```

---

## Roadmap & 欢迎共建

- [ ] 竖屏 `9:16`（`180×320 × 6`）短视频画幅预设
- [ ] 自动高潮段落检测与人声能量辅助切片
- [ ] 更多社区 `VibePreset` 氛围包（复古掌机 8-bit、VHS 怀旧动漫、赛博霓虹雨夜）
- [ ] 欢迎提交 PR 贡献更多高可读像素积木至 `src/primitives/`！

---

## 开源协议

基于 [MIT License](./LICENSE) 开源。
