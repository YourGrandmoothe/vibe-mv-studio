# 出片前检查 / Before rendering

1. **先读懂歌 / Understand the song**：通读全曲及背景，定情绪主题、色盘、人设穿搭。背景未知时说明理解依据。正片只表现情绪与行动，不贴百科、年份、厂牌、技术说明或占位文字。
2. **贯穿主线 / Keep one motif**：必填 `coreMotif`、`castNotes`，新歌用 `qualityProfile: 'v3'`。每幕让母题发生可见变化，不能只在文字里声称有关联。
3. **切镜与动作 / Cuts and actions**：尽量一句一幕，最多两句，每幕 ≤4.8s；只有单句长歌词可标记 `longLineException: true`，≤6.5s。时间轴从零连续覆盖全片，不能相邻两幕重复 `characterAction`。每幕必填原文 `lyricAnchor`、`concreteAction`、`visualCheck`。
4. **彩色人物 / Colored people**：使用 `src/engine/pixelCharacter.ts` 画肤色、头发、五官、分层穿搭和生活动作。拒绝无五官黑影与反复站桩。只有歌词明确写影子或背光时局部标记 `allowSilhouette: true`，累计时长 ≤15%。
5. **看图再出片 / Inspect before rendering**：严格审计零错零警，类型检查通过。逐幕用原生 `npx remotion still` 抽图，遮底部 20%（竖屏 `9:16` 遮底部约 30%），一秒内看清主体、动作、歌词关联和母题；修好再渲 1080p60 MP4。听审音频首尾、鼓点与字幕同步；封面可用 `make_cover.mjs` 自动识别横竖屏（或传 `--aspect 9:16`），横屏压黑底部 84%–100%、竖屏渐变压黑底部 68%–100% 清理字幕。

```bash
node scripts/audit_storyboard.mjs --song demo_starlight --strict --json
npm run typecheck
npx remotion still src/index.ts DemoStarlightMV /tmp/check.png --frame=90
```

脚本检查声明、时间轴与通用元数据文本，无法判断人物是否画好或两句歌词是否有关联。必须逐幕检查截图。对齐、抽图、渲染、封面命令见 [Skill](../skills/vibe-mv-director/SKILL.md)。
