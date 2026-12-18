# 出片前检查 / Before rendering

0. **开工 / Pre-flight**：先检查 `package.json` 的 name 为 `vibe-mv-studio`、`src/engine/`、`scripts/align_audio.py`、`node_modules/`。装 Skill 只是装说明；缺模板先 `git clone https://github.com/kkkhs/vibe-mv-studio.git && cd vibe-mv-studio && npm install`。禁止缺模板时用 `ffmpeg -loop 1` 糊弄，禁止只交 PNG/封面。
1. **纯动画 / Animation only**：所有 MV 使用像素、插画、漫画或手绘赛璐璐动画。禁止写实真人照片、真人摄影人物；生图提示词也必须明确画出来的人物。
2. **整首读完 / Read the whole song**：先读全曲歌词、背景与叙事弧线，再定情绪、人物和一个会变化的 `coreMotif`。背景缺失时说明自己的理解。支持全曲制作，无总时长硬上限。
3. **按歌选风格 / Choose per song**：复古轻快用 `PixelCanvas`；高反差强节奏用黑白红 `ComicStage` + VHS；都市雨夜、怀旧叙事用 90s 手绘 `CinemaArtStage` + 2.5D 运镜。人物脸型、穿搭与动作随歌曲设计，避免每首都是同款小人。不限模型、生图供应商或发布平台。
4. **分镜 / Storyboard**：新歌用 `qualityProfile: 'v4'`，填 `castNotes`、`visualStyle`、`fullSong`。每幕填 `cameraShot`、原文 `lyricAnchor`、`characterAction`、`concreteAction`、`visualCheck`。尽量一句一幕，最多两句，常规 ≤4.8s；单句长词标记 `longLineException: true` 可至 6.5s。没有重叠歌词的前奏/间奏/桥段/尾奏，标记同一例外并在 `lyricAnchor` 或 `beatNote` 写明依据，可至 12s。时间轴连续覆盖全片，相邻动作不能重复，连续三幕同景别会报警。
5. **画面 / Pictures**：像素人物有肤色、头发、五官和分层穿搭。只有字面影子/背光歌词允许 `allowSilhouette`，累计 ≤15%。漫画用分格改变构图；赛璐璐保持人物连续，独立前景层配合底图运镜。单张底图推拉不等于人物动画。主片不贴制作标签、年份、占位或技术说明。
6. **横竖屏 / Both aspects**：`16:9` 为 1920×1080，`9:16` 为 1080×1920，均为 60fps。像素逻辑画布分别为 320×180、180×320，整数 6 倍。Stage 读取 Remotion 尺寸；横屏 Cinema 保持 2.35:1 黑边，竖屏缩窄黑边，字幕留底部安全区。竖屏底图应专门构图，避免横图裁掉人物。
7. **验收 / Review**：严格审计无错无警，类型检查通过。逐幕用原生 Remotion still 抽图，遮横屏底部 20% / 竖屏约 30%，一秒内认出主体、动作、歌词关联和母题。检查运镜端点不露边、叠化、章节卡和长句字幕不越界，再渲 MP4 和封面。听首尾音频与字幕同步。

```bash
npm run audit:song -- --song demo_starlight --strict
npm run audit:song -- --song demo_starlight --strict --v4
npm run typecheck
npx remotion still src/index.ts DemoStarlightMV /tmp/check.png --frame=90
```

v3 默认规则继续有效。脚本验证声明和时间轴，不能判断动画质量或歌词关联；实际看图与听审仍需完成。完整制作命令见 [Skill](../skills/vibe-mv-director/SKILL.md)。

## 单图与无歌词输入 / Reference image and no lyrics

用户的单张图片只作角色、配色或氛围参考，最多用于一幕开场定格。无生图工具自动用 `PixelCanvas` / `ComicStage` 编写逐帧多幕动画；有生图工具先生成画风一致、景别构图不同的多幕纯动画底图，再用 `CinemaArtStage`，配独立运动层与人物动作。

没有 LRC 时先询问歌词文本/LRC 或核对歌词，不编歌词。用户选择纯音乐/无字幕 MV 时，不传 `--lrc` 做音频对齐，设 `instrumental: true`、`lyrics: []`，审计加 `--instrumental`，按 `beats.json` 的节拍与能量分段。至少三幕（不足 6s 除外），时间轴、动作和 v4 景别检查仍有效。

至少四幕时，有底图却只用一个唯一 `artAsset` 会失败；至少六幕时，同图连续三幕或累计超过 35% 会失败。至少三幕的场景代码须使用场景身份、switch/对象映射或 `scene.artAsset` 分派。

## 真实成片 / Verify delivery

必须用 `npx remotion render` 输出真实 MP4，再运行以下命令通过后才能交付：

```bash
npm run verify:render -- --video songs/demo_starlight/renders/demo_starlight_1080p60.mp4 --audio songs/demo_starlight/audio/demo_beat.wav --json
```

校验文件、视频和音频轨、时长匹配，以及 10%/30%/50%/70%/90% 五点画面差异。默认至少 5s，最大 MAD 至少 2.5；`--allow-silent` 仅用于明确无音轨的作品。此检查能拦静图导出，不能证明动作或叙事质量，仍需看图和听审。横竖屏规则与 v3 兼容不变。
